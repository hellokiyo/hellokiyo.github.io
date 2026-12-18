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
  vm.runInNewContext(fs.readFileSync("assets/network/data/mock-stations.js", "utf8"), { window });
  vm.runInNewContext(fs.readFileSync("assets/network/pages/full-practical-mock.js", "utf8"), {
    window,
    setInterval: (fn) => ((tick = fn), 1),
    clearInterval: () => cleared++,
  });
  vm.runInNewContext(fs.readFileSync("assets/network/data/mock-variants.js", "utf8"), { window });
  vm.runInNewContext(fs.readFileSync("assets/network/data/emulator-exercises.js", "utf8"), {
    window,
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

test("순서형 시험에서 이전 단계 잠금과 분리 문제지 이동 제한 및 시간 초과 처리", () => {
  const f = fixture();
  f.click("staged");
  f.full.mount(f.host);
  assert.match(f.full.render(), /10:00/);
  f.full.go(3);
  assert.match(f.full.questionInfo().title, /^1\/18/);
  f.click("submit");
  f.click("cancel");
  assert.equal(f.full.questionInfo().options.length, 1);
  f.click("submit");
  f.click("confirm");
  f.full.mount(f.host);
  assert.equal(f.full.questionInfo().options.length, 14);
  f.full.go(0);
  assert.match(f.full.questionInfo().title, /^2\/18/);
  f.click("open");
  f.click("save");
  assert.match(f.full.render(), /50:00/);
  f.setNow(3001001);
  f.tick();
  assert.equal(f.full.questionInfo().options.length, 3);
  assert.match(f.full.render(), /20:00/);
  f.setNow(4201001);
  f.tick();
  assert.equal(f.full.questionInfo().options.length, 18);
  assert.equal(f.full.hasWork(), false);
});

test("단답형은 위치와 항목 표기를 구분하고 누락·중복·추가 답안을 거절한다", () => {
  const window = {};
  vm.runInNewContext(fs.readFileSync("assets/network/data/mock-stations.js", "utf8"), { window });
  const stations = window.MockStations.create();
  function accepts(layout, value) {
    const item = stations.find((station) => station.layout === layout);
    item.node = { querySelectorAll: () => [{ value }] };
    return window.MockStations.inspect(item).every((check) => check.ok);
  }
  assert.ok(accepts("route", "B: 서버, A: 라우터"));
  assert.ok(accepts("route", "게이트웨이, 원격 서버"));
  assert.ok(!accepts("route", "서버, 라우터"));
  assert.ok(!accepts("route", "A: 라우터, A: 서버"));
  assert.ok(!accepts("route", "라우터, 서버, 서버"));
  assert.ok(!accepts("route", "라우터"));
  assert.ok(accepts("command", "ARP  -g"));
  assert.ok(!accepts("linux", "-USER, -type, -name"));
});

test("모든 순서형 문항에 기본 포함 여섯 구성이 있고 장비와 채점 목표가 일치한다", () => {
  const window = {};
  for (const name of ["mock-stations", "mock-variants", "emulator-exercises"]) {
    vm.runInNewContext(fs.readFileSync("assets/network/data/" + name + ".js", "utf8"), { window });
  }
  const data = require("../assets/network/data/emulator-tasks.js");
  const seen = Array.from({ length: 18 }, () => new Set());
  for (let version = 0; version <= 5; version++) {
    const items = [{}, ...window.MockStations.create(), {}, {}, {}];
    window.MockVariants.prepare(items, data, version);
    items.forEach((item, index) => {
      seen[index].add(item.prompt);
      if (item.target)
        assert.deepEqual(
          Object.values(item.target),
          Array.from(item.fields, (field) => field.answer),
        );
      if (item.task) assert.ok(item.prompt.includes("ROUTER " + item.task.device));
    });
  }
  seen.forEach((set, index) => assert.equal(set.size, 6, "문항 " + (index + 1)));
});
