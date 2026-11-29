const test = require("node:test"),
  assert = require("node:assert/strict"),
  vm = require("node:vm"),
  fs = require("node:fs");
test("실기 사전 검색은 상세 내용까지 찾고 빈 결과와 검색 해제를 복구한다", () => {
  const lessons = [
    { id: "dns", title: "DNS", summary: "영역", steps: ["SOA 갱신 주기"] },
    { id: "router", title: "라우터", summary: "IP", steps: ["enable"] },
  ];
  const cards = lessons.map((item) => ({ dataset: { practicalNote: item.id }, hidden: false }));
  const nodes = {
    "#practical-note-count": { textContent: "" },
    "#practical-note-empty": { hidden: true },
  };
  const window = { PracticalNotes: { lessons } },
    main = { querySelectorAll: () => cards, querySelector: (id) => nodes[id] };
  vm.runInNewContext(fs.readFileSync("assets/network/pages/practical-notes-page.js", "utf8"), {
    window,
  });
  const page = window.PracticalNotesPage.create({ main, esc: String });
  const search = (value) => page.handleInput({ target: { id: "practical-note-search", value } });
  search(" soa ");
  assert.deepEqual(
    cards.map((card) => card.hidden),
    [false, true],
  );
  search("없는설정");
  assert.equal(nodes["#practical-note-empty"].hidden, false);
  search("");
  assert.deepEqual(
    cards.map((card) => card.hidden),
    [false, false],
  );
  assert.equal(nodes["#practical-note-count"].textContent, "2개 유형");
});
