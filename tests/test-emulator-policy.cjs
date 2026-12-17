const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  vm = require("node:vm");
function setup() {
  const window = {};
  for (const file of [
    "data/emulator-exercises.js",
    "ui/emulator-policy.js",
    "ui/emulator-server.js",
  ])
    vm.runInNewContext(fs.readFileSync(`assets/network/${file}`, "utf8"), { window });
  const exercises = window.EmulatorExercises.create(() => 0.5),
    policy = window.EmulatorPolicy.create({ esc: String, exercises });
  const nodes = { "#policy-error": { textContent: "" } },
    main = { querySelector: (id) => nodes[id] };
  const click = (action, value = "") =>
    policy.handleClick({ dataset: { policyAction: action, policyValue: value } }, main);
  const submit = () =>
    policy.handleSubmit(
      { target: { getAttribute: () => "policy-form" }, preventDefault() {} },
      main,
    );
  const put = (value) => (nodes["#policy-value"] = { type: "number", value: String(value) });
  const set = (key, value) => {
    click("edit", key);
    put(value);
    return submit();
  };
  return { window, exercises, policy, main, nodes, click, submit, put, set };
}
test("암호 정책은 범위·기간 관계를 검사하고 취소가 반영되지 않는다", () => {
  const f = setup();
  f.set("minAge", 10);
  f.set("maxAge", 20);
  assert.equal(f.set("minAge", 21), "error");
  f.click("cancel");
  assert.equal(f.policy.inspect()[0].ok, true);
  f.click("edit", "maxAge");
  f.put(30);
  f.click("cancel");
  assert.equal(f.policy.inspect()[1].ok, true);
});
test("잠금 임계값 제안은 확인·외부 확인 후 반영되고 변형값도 같은 기준으로 채점한다", () => {
  const f = setup();
  f.exercises.shuffle("policy");
  const t = f.exercises.get("policy");
  f.set("minAge", t.minAge);
  f.set("maxAge", t.maxAge);
  f.set("threshold", t.threshold);
  assert.match(f.policy.render(), /제안 값 변경/);
  assert.equal(f.policy.inspect()[2].ok, false);
  f.submit();
  f.submit();
  f.set("duration", t.duration);
  f.set("reset", t.reset);
  assert.ok(f.policy.inspect().every((r) => r.ok));
  f.exercises.restore("policy");
  assert.equal(f.policy.inspect()[2].ok, false);
});
test("서비스 중지는 즉시, 시작 유형은 적용 시 반영하며 사용 안 함에서는 시작되지 않는다", () => {
  const f = setup();
  f.policy.activate("services");
  f.click("service-edit", "Telnet");
  f.click("stop");
  f.nodes["#policy-startup"] = { value: "disabled" };
  f.click("cancel");
  assert.equal(f.policy.inspect()[0].ok, true);
  assert.equal(f.policy.inspect()[1].ok, false);
  f.click("service-edit", "Telnet");
  f.click("apply");
  assert.ok(f.policy.inspect().every((r) => r.ok));
  f.click("start");
  assert.equal(f.policy.inspect()[0].ok, true);
  f.exercises.shuffle("services");
  f.policy.clear("services");
  const t = f.exercises.get("services");
  assert.notEqual(t.service, "Telnet");
  f.click("service-edit", t.service);
  f.click("stop");
  f.nodes["#policy-startup"] = { value: "disabled" };
  f.submit();
  assert.ok(f.policy.inspect().every((r) => r.ok));
});
test("DHCP 변형은 같은 서브넷·제외 범위·예약 범위를 유지하고 고정 원문으로 복원된다", () => {
  const f = setup();
  for (let i = 0; i < 20; i++) {
    const t = f.exercises.shuffle("dhcp");
    assert.equal(
      t.start.split(".").slice(0, 3).join("."),
      t.gateway.split(".").slice(0, 3).join("."),
    );
    assert.ok(+t.excludeEnd.split(".").at(-1) < +t.reservationIp.split(".").at(-1));
    assert.ok(+t.reservationIp.split(".").at(-1) < +t.end.split(".").at(-1));
    assert.match(
      f.exercises.describe("dhcp").lines.join(" "),
      new RegExp(t.start.replaceAll(".", "\\.")),
    );
  }
  f.exercises.restore("dhcp");
  assert.equal(f.exercises.get("dhcp").start, "192.168.106.1");
});
test("변형 웹사이트 지문과 채점은 같은 목표값을 사용하고 고정 정답을 오인하지 않는다", () => {
  const f = setup(),
    t = f.exercises.shuffle("web"),
    server = f.window.EmulatorServer.create({ esc: String, exercises: f.exercises });
  let fields = [];
  const main = { querySelectorAll: () => fields, querySelector: () => ({ textContent: "" }) };
  const fill = (values) =>
    (fields = Object.entries(values).map(([name, value]) => ({ name, value, type: "text" })));
  const click = (action) => server.handleClick({ dataset: { serverAction: action } }, main);
  const submit = () =>
    server.handleSubmit(
      { target: { getAttribute: () => "server-form" }, preventDefault() {} },
      main,
    );
  server.selectExercise("web");
  click("site-new");
  fill({ name: t.name, path: t.path, ip: t.ip, port: String(t.port), host: t.host });
  submit();
  click("rule-allow");
  fill({ ip: t.ruleIp, prefix: String(t.prefix) });
  submit();
  assert.ok(server.inspect().every((r) => r.ok));
  f.exercises.restore("web");
  assert.ok(server.inspect().some((r) => !r.ok));
});

test("라우터 설정 10유형의 변형 명령은 실행·저장 후 변형 규칙을 만족하며 원문은 보존된다", () => {
  const f = setup();
  const tasks = require("../assets/network/data/emulator-tasks.js");
  const engine = require("../assets/network/domain/practical-lab.js");
  const original = JSON.stringify(tasks.router);
  for (const source of tasks.router.filter((task) => !task.rule.show)) {
    const task = f.window.EmulatorExercises.routerVariant(source, () => 0.5);
    let state = engine.initial();
    for (const command of [
      "enable",
      "configure terminal",
      ...task.commands,
      "end",
      "copy running-config startup-config",
      "",
    ]) {
      const result = engine.run(state, command);
      assert.ok(!result.errorKind, `${task.id}: ${command} ${result.output}`);
      state = result.state;
    }
    assert.ok(
      tasks.inspect(task, state, [], true).every((r) => r.ok),
      task.id,
    );
  }
  assert.equal(JSON.stringify(tasks.router), original);
});

test("기본 게이트웨이 오류는 상태를 바꾸지 않고 변경·삭제는 미저장으로 구분된다", () => {
  const engine = require("../assets/network/domain/practical-lab.js");
  let state = engine.initial();
  const run = (command) => {
    const result = engine.run(state, command);
    state = result.state;
    return result;
  };
  run("en");
  run("conf t");
  run("ip default-gateway 192.168.0.10");
  run("end");
  run("copy r s");
  run("");
  assert.equal(engine.sameConfig(state.startup, state.running), true);
  run("conf t");
  assert.equal(run("ip default-gateway 999.1.1.1").errorKind, "invalid-value");
  assert.equal(engine.sameConfig(state.startup, state.running), true);
  run("ip default-gateway 192.168.0.11");
  assert.equal(engine.sameConfig(state.startup, state.running), false);
  run("no ip default-gateway");
  assert.equal(state.running.defaultGateway, undefined);
  run("end");
  assert.doesNotMatch(run("show running-config").output, /ip default-gateway/);
});
