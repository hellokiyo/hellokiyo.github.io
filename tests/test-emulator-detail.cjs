const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  vm = require("node:vm");
const engine = require("../assets/network/domain/practical-lab.js"),
  Win = require("../assets/network/ui/lab-windows.js");
function setup() {
  let applied = null;
  const nodes = {};
  const main = { querySelector: (key) => nodes[key] || null };
  const win = Win.create({ esc: String, engine, onApply: (value) => (applied = value) });
  const put = (id, value) => (nodes[id] = { value, checked: !!value });
  const fill = (id, value) => value.split(".").forEach((v, i) => put(`#lab-${id}-${i}`, v));
  const click = (action) => win.handleClick({ dataset: { winAction: action } }, main);
  const submit = (id) => win.handleSubmit({ target: { id }, preventDefault() {} }, main);
  return {
    win,
    main,
    nodes,
    put,
    fill,
    click,
    submit,
    get applied() {
      return applied;
    },
  };
}
test("고급 추가 게이트웨이는 고급·프로토콜·상위 적용을 모두 거쳐야 반영된다", () => {
  const f = setup();
  f.click("properties");
  f.click("ipv4");
  f.put("#win-ip-manual", true);
  f.put("#win-dns-manual", true);
  for (const [id, value] of Object.entries({
    ip: "172.16.150.115",
    mask: "255.255.252.0",
    gateway: "192.168.100.254",
    dns: "200.100.100.200",
    dns2: "201.100.100.201",
  }))
    f.fill(id, value);
  f.click("advanced");
  f.click("add-gateways");
  f.fill("entry-address", "192.168.100.253");
  f.put("#entry-auto-metric", true);
  f.put("#entry-metric", "");
  assert.equal(f.submit("win-entry-form"), "render");
  assert.equal(f.applied, null);
  f.click("advanced-ok");
  f.submit("lab-windows-form");
  assert.equal(f.applied, null);
  f.click("commit-close");
  assert.equal(f.applied.gateway2, "192.168.100.253");
  assert.equal(f.applied.dns2, "201.100.100.201");
  f.click("properties");
  f.click("ipv4");
  f.click("advanced");
  f.click("add-gateways");
  f.fill("entry-address", "192.168.100.252");
  f.submit("win-entry-form");
  f.click("advanced-cancel");
  f.submit("lab-windows-form");
  f.click("commit-close");
  assert.equal(f.applied.gateways.length, 2);
});
test("IPv6는 올바른 주소·접두사를 검증하고 취소는 IPv4를 바꾸지 않는다", () => {
  const f = setup();
  f.click("properties");
  f.win.handleClick({ dataset: { winComponent: "ipv6" } }, f.main);
  f.click("ipv4");
  f.put("#win-ip6-manual", true);
  f.put("#win-dns6-manual", false);
  f.put("#lab-ip6", "2001:db8::1");
  f.put("#lab-prefix6", "129");
  f.put("#lab-gateway6", "");
  f.put("#lab-dns6", "");
  f.put("#lab-dns62", "");
  f.put("#win-error", "");
  assert.equal(f.submit("lab-ipv6-form"), "error");
  f.put("#lab-prefix6", "64");
  assert.equal(f.submit("lab-ipv6-form"), "render");
  f.click("apply");
  assert.equal(f.applied.ip6, "2001:db8::1");
  assert.equal(f.applied.ip, "");
});
test("풀이 자료는 모든 유형에서 원문 연속 구간을 보존한다", () => {
  const window = {};
  vm.runInNewContext(fs.readFileSync("assets/network/data/emulator-solutions.js", "utf8"), {
    window,
  });
  const raw = fs
    .readFileSync("docs/study/practical-user-notes.txt", "utf8")
    .replaceAll("\r\n", "\n");
  const source = window.EmulatorSolutions;
  assert.equal(Object.keys(source.router).length, 17);
  assert.equal(Object.keys(source.windows).length, 2);
  for (const note of [...Object.values(source.router), ...Object.values(source.windows)])
    assert.ok(raw.includes(note.text), note.title);
  assert.ok(source.router.ip.text.includes("6) exit"));
  assert.ok(source.router.ip.text.includes("7) exit"));
});

test("IPv6 단일 끝 콜론·빈 범위·삼중 콜론은 저장하지 않는다", () => {
  const f = setup();
  f.click("properties");
  f.win.handleClick({ dataset: { winComponent: "ipv6" } }, f.main);
  f.click("ipv4");
  f.put("#win-ip6-manual", true);
  f.put("#lab-prefix6", "64");
  f.put("#win-error", "");
  for (const address of [":1:2:3:4:5:6:7:8", "1:2:3:4:5:6:7:8:", "2001:db8:::1", "fe80::1%"]) {
    f.put("#lab-ip6", address);
    assert.equal(f.submit("lab-ipv6-form"), "error", address);
    assert.equal(f.applied, null);
  }
});
test("수동 메트릭 빈값은 확인을 막고 입력 후에만 반영한다", () => {
  const f = setup();
  f.click("properties");
  f.click("ipv4");
  f.click("advanced");
  f.put("#adv-auto-metric", false);
  f.put("#adv-metric", "");
  f.put("#win-error", "");
  assert.equal(f.click("advanced-ok"), "error");
  assert.equal(f.applied, null);
  f.put("#adv-metric", "5");
  assert.equal(f.click("advanced-ok"), true);
  f.submit("lab-windows-form");
  f.click("commit-close");
  assert.equal(f.applied.metric, "5");
  assert.equal(f.applied.autoMetric, false);
});
test("고급 창에서 마지막 수동 IP를 제거하면 이전 주소를 되살리지 않는다", () => {
  const f = setup();
  f.click("properties");
  f.click("ipv4");
  f.put("#win-ip-manual", true);
  f.fill("ip", "172.16.150.115");
  f.fill("mask", "255.255.252.0");
  f.click("advanced");
  f.win.handleClick({ dataset: { winListIndex: "0", winListKind: "ips" } }, f.main);
  f.click("remove-ips");
  f.click("advanced-ok");
  assert.ok(f.win.render().includes('id="lab-ip-0"'));
  for (const id of ["ip", "mask"]) for (let i = 0; i < 4; i++) delete f.nodes[`#lab-${id}-${i}`];
  f.put("#win-error", "");
  assert.equal(f.submit("lab-windows-form"), "error");
  assert.equal(f.applied, null);
});
