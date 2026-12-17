const test = require("node:test"),
  assert = require("node:assert/strict"),
  vm = require("node:vm"),
  fs = require("node:fs");
function fixture() {
  let now = 1000,
    tick,
    renders = 0,
    cleared = 0;
  const node = () => ({
    innerHTML: "",
    append() {},
    addEventListener() {},
    querySelectorAll: () => [],
    querySelector: () => ({ value: "" }),
  });
  const window = {
    document: { createElement: node },
    EmulatorExercises: { create: () => ({ describe: (id) => ({ title: id }) }) },
  };
  vm.runInNewContext(fs.readFileSync("assets/network/pages/full-practical-mock.js", "utf8"), {
    window,
    setInterval: (fn) => ((tick = fn), 1),
    clearInterval: () => cleared++,
  });
  const practice = {
    openTask() {},
    questionInfo: () => ({ text: "가상 문제" }),
    inspect: () => [{ label: "일부 불충족", ok: false }],
    unmount() {},
  };
  const full = window.FullPracticalMock.create({
    esc: String,
    data: require("../assets/network/data/emulator-tasks.js"),
    createPractice: () => practice,
    now: () => now,
    onRender: () => renders++,
  });
  const click = (action, index = "") =>
    full.handleClick({ dataset: { fullAction: action, fullIndex: index } });
  const gate = { inert: false },
    clock = { textContent: "" },
    host = {
      querySelector: (selector) =>
        selector === ".full-question-slot"
          ? { append() {} }
          : selector === "#full-time"
            ? clock
            : gate,
    };
  return {
    full,
    click,
    host,
    gate,
    clock,
    setNow(value) {
      now = value;
    },
    tick() {
      tick();
    },
    get renders() {
      return renders;
    },
    get cleared() {
      return cleared;
    },
  };
}
test("종합시험은18문항·80분이며 문항 이동이 시작 시간을 재설정하지 않는다", () => {
  const f = fixture();
  f.click("start");
  f.full.mount(f.host);
  assert.equal(f.full.questionInfo().options.length, 18);
  assert.match(f.full.render(), /80:00/);
  f.setNow(61000);
  f.click("next");
  f.full.mount(f.host);
  assert.match(f.full.render(), /79:00/);
  assert.match(f.full.questionInfo().title, /^2\/18/);
  f.full.go(500);
  assert.match(f.full.questionInfo().title, /^2\/18/);
});
test("80분 만료는 자동 제출·입력 잠금을 하고 미응답을 오답 처리한다", () => {
  const f = fixture();
  f.click("start");
  f.full.mount(f.host);
  f.setNow(4801001);
  f.tick();
  f.full.mount(f.host);
  assert.match(f.full.render(), /제출 완료/);
  assert.match(f.full.render(), /0\.0 \/ 100점/);
  assert.equal(f.gate.inert, true);
  assert.ok(f.cleared > 0);
  assert.equal(f.full.hasWork(), false);
});
test("제출 후 문항 이동은 가능하고 새 시험은 제출·타이머를 초기화한다", () => {
  const f = fixture();
  f.click("start");
  f.click("submit");
  f.click("question", "17");
  assert.match(f.full.questionInfo().title, /^18\/18/);
  f.click("restart");
  f.full.mount(f.host);
  assert.match(f.full.questionInfo().title, /^1\/18/);
  assert.match(f.full.render(), /80:00/);
  f.full.unmount();
  assert.ok(f.cleared > 0);
});
