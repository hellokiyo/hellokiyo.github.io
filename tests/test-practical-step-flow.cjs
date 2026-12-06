const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  vm = require("node:vm");
const D = require("../assets/network/data/practical-study.js");
function setup() {
  const window = {},
    nodes = {},
    state = {};
  let saves = 0;
  const main = {
    innerHTML: "",
    querySelector: (id) =>
      nodes[id] || (nodes[id] = { value: "", textContent: "", disabled: false, focus() {} }),
  };
  vm.runInNewContext(fs.readFileSync("assets/network/pages/practical-page.js", "utf8"), { window });
  const page = window.PracticalPage.create({
    data: D,
    main,
    getState: () => state,
    persist: () => saves++,
    esc: (value) =>
      String(value).replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;"),
    C: { daysUntil: () => 19 },
  });
  const submit = (value) => {
    main.querySelector("#practical-command").value = value;
    page.handleSubmit({
      target: { id: "practical-command-form" },
      submitter: { dataset: { practicalAdvance: "true" } },
      preventDefault() {},
    });
  };
  return { page, main, state, submit, saves: () => saves };
}
test("한 번 확인으로 정답만 다음으로 이동하고 이전 입력은 복원한다", () => {
  const f = setup();
  f.page.handleClick({ dataset: { practicalTask: "router-ip" } });
  f.submit("end");
  assert.match(f.main.innerHTML, /1 \/ 8/);
  assert.deepEqual(Array.from(f.state.practicalStudy.completed), []);
  f.submit("en");
  assert.match(f.main.innerHTML, /2 \/ 8/);
  f.page.handleClick({ dataset: { practicalStep: "0" } });
  assert.ok(f.main.innerHTML.includes('value="en"'));
  f.submit("en");
  assert.match(f.main.innerHTML, /2 \/ 8/);
});
test("확인하고 완료는 마지막 정답을 검증하고 한 번만 기록한다", () => {
  const f = setup();
  f.page.handleClick({ dataset: { practicalTask: "router-ip" } });
  const steps = D.tasks.find((task) => task.id === "router-ip").steps;
  for (let i = 0; i < steps.length - 1; i++) f.submit(steps[i].command);
  assert.deepEqual(Array.from(f.state.practicalStudy.completed), []);
  f.submit("잘못된 명령");
  assert.deepEqual(Array.from(f.state.practicalStudy.completed), []);
  f.submit(steps.at(-1).command);
  assert.equal(f.state.practicalStudy.resume, null);
  assert.deepEqual(Array.from(f.state.practicalStudy.completed), ["router-ip"]);
  f.submit(steps.at(-1).command);
  assert.equal(f.state.practicalStudy.resume, null);
});

test("실기 위치는 화면 복귀 후 복원되고 잘못된 단계는 정제한다", () => {
  const f = setup();
  f.page.render("router-ip");
  f.submit("en");
  f.page.render();
  f.page.render("router-ip");
  assert.match(f.main.innerHTML, /2 \/ 8/);
  assert.deepEqual(D.clean({ resume: { taskId: "router-ip", index: 999 } }).resume, null);
  assert.deepEqual(D.clean({ resume: { taskId: "unknown", index: 0 } }).resume, null);
});

test("처음부터 연습은 진행 위치만 되돌리고 완료 기록을 유지한다", () => {
  const f = setup();
  f.state.practicalStudy = { completed: ["ipv4"] };
  f.page.render("router-ip");
  f.submit("enable");
  f.page.handleClick({ dataset: {}, hasAttribute: (name) => name === "data-practical-restart" });
  assert.match(f.main.innerHTML, /1 \/ 8/);
  assert.equal(f.state.practicalStudy.resume.index, 0);
  assert.deepEqual(Array.from(f.state.practicalStudy.completed), ["ipv4"]);
});
