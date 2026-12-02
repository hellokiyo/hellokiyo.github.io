const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const data = require("../assets/network/data/practical-study.js");
test("실기 시작 카드와 전체 예제의 모든 진입 버튼이 실제 과제를 연다", () => {
  const window = {},
    main = { innerHTML: "" };
  vm.runInNewContext(fs.readFileSync("assets/network/pages/practical-page.js", "utf8"), { window });
  const page = window.PracticalPage.create({
    data,
    main,
    getState: () => ({}),
    persist() {},
    esc: String,
    C: { daysUntil: () => 22, localDate: () => "2026-11-27" },
  });
  page.render("router-ip");
  assert.ok(
    main.innerHTML.includes(data.tasks.find((task) => task.id === "router-ip").steps[0].title),
  );
  page.render("unknown-task");
  assert.ok(main.innerHTML.includes("실기, 하나씩 해봐요"));
  page.render();
  const ids = [
    ...new Set(
      [...main.innerHTML.matchAll(/data-practical-task="([^"]+)"/g)].map((match) => match[1]),
    ),
  ];
  assert.equal(ids.length, data.tasks.length);
  for (const id of ids) {
    const task = data.tasks.find((item) => item.id === id);
    assert.ok(task, `unknown task ${id}`);
    assert.equal(page.handleClick({ dataset: { practicalTask: id } }), true);
    assert.ok(main.innerHTML.includes(task.steps[0].title));
    page.render();
  }
});
