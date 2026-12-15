const test = require("node:test"),
  assert = require("node:assert/strict");
const engine = require("../assets/network/domain/practical-lab.js"),
  data = require("../assets/network/data/emulator-tasks.js");
for (const task of data.router)
  test(`제공 라우터 과제 · ${task.title} · 저장까지 판정`, () => {
    let state = engine.initial();
    const commands = [
      "enable",
      ...(task.rule.show ? [] : ["configure terminal"]),
      ...task.commands,
      ...(task.rule.show ? [] : ["end"]),
      "copy r s",
      "",
    ];
    for (const command of commands) {
      const result = engine.run(state, command);
      assert.equal(result.errorKind, null, `${command}: ${result.output}`);
      state = result.state;
    }
    assert.ok(data.inspect(task, state, [task.rule.show], true).every((row) => row.ok));
    assert.ok(!data.inspect(task, state, [task.rule.show], false).every((row) => row.ok));
    const before = JSON.stringify(state.startup);
    const result = engine.run(state, "no shoutdown");
    assert.ok(result.errorKind);
    assert.equal(JSON.stringify(result.state.startup), before);
  });
test("대역폭·클럭·타임아웃 변경은 저장 여부에 반영된다", () => {
  let state = engine.initial();
  for (const command of [
    "en",
    "conf t",
    "int s2/0",
    "bandwidth 2048",
    "clock rate 72000",
    "end",
    "copy r s",
    "",
  ]) {
    state = engine.run(state, command).state;
  }
  assert.ok(engine.sameConfig(state.startup, state.running));
  for (const command of ["conf t", "int s2/0", "bandwidth 4096"]) {
    state = engine.run(state, command).state;
  }
  assert.ok(!engine.sameConfig(state.startup, state.running));
});
