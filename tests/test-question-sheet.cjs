const test = require("node:test"),
  assert = require("node:assert/strict"),
  vm = require("node:vm"),
  fs = require("node:fs");
function fixture() {
  const nodes = {},
    messages = [],
    listeners = {};
  const node = () => ({
    textContent: "",
    handlers: {},
    addEventListener(type, handler) {
      this.handlers[type] = handler;
    },
    replaceChildren(...children) {
      this.children = children;
    },
  });
  const document = { querySelector: (key) => (nodes[key] ||= node()), createElement: node };
  const opener = { postMessage: (...args) => messages.push(args) };
  const window = {
    opener,
    addEventListener: (type, handler) => (listeners[type] = handler),
    print() {},
  };
  vm.runInNewContext(fs.readFileSync("assets/network/ui/question-sheet.js", "utf8"), {
    window,
    document,
    location: { protocol: "http:", origin: "http://127.0.0.1:4213" },
  });
  const send = (source, origin, data) => listeners.message({ source, origin, data });
  return { nodes, document, messages, opener, send };
}
test("분리 문제지는 실제 opener와 같은 출처 메시지만 표시한다", () => {
  const f = fixture(),
    data = {
      type: "exam-sheet-content",
      title: "문제",
      text: "<img src=x>",
      options: [{ id: "router:0", label: "라우터1" }],
      selectedId: "router:0",
    };
  f.send({}, "http://127.0.0.1:4213", data);
  assert.equal(f.nodes["#sheet-question"], undefined);
  f.send(f.opener, "https://example.com", data);
  assert.equal(f.nodes["#sheet-question"], undefined);
  f.send(f.opener, "http://127.0.0.1:4213", data);
  assert.equal(f.nodes["#sheet-question"].textContent, "<img src=x>");
  assert.equal(f.nodes["#sheet-question"].innerHTML, undefined);
});
test("분리 문제지의 다음·직접 선택은 허용된 문제ID만 부모에게 전달한다", () => {
  const f = fixture();
  f.send(f.opener, "http://127.0.0.1:4213", {
    type: "exam-sheet-content",
    title: "첫 문제",
    text: "지문",
    options: [
      { id: "windows:dns", label: "DNS" },
      { id: "router:0", label: "IP" },
    ],
    selectedId: "windows:dns",
  });
  f.nodes["#sheet-next"].handlers.click();
  assert.equal(f.messages.at(-1)[0].id, "router:0");
  const before = f.messages.length;
  f.nodes["#sheet-select"].handlers.change({ target: { value: "unknown" } });
  assert.equal(f.messages.length, before);
});
