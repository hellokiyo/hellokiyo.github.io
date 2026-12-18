/* 독립 문제지: 이 창을 연 실습창의 동일 출처 메시지만 텍스트로 표시합니다.
   저장·서버 요청·외부 동기화는 하지 않습니다. file://는 source를 확인하고 null 출처만 허용합니다. */
(function () {
  "use strict";
  const origin = location.protocol === "file:" ? "*" : location.origin;
  let options = [],
    selectedId = "";
  function navigate(id) {
    if (options.some((item) => item.id === id))
      window.opener?.postMessage({ type: "exam-sheet-navigate", id }, origin);
  }
  function move(offset) {
    const index = options.findIndex((item) => item.id === selectedId);
    if (options[index + offset]) navigate(options[index + offset].id);
  }
  window.addEventListener("message", (event) => {
    if (event.source !== window.opener || event.origin !== location.origin) return;
    const value = event.data;
    if (
      value?.type !== "exam-sheet-content" ||
      typeof value.title !== "string" ||
      typeof value.text !== "string"
    )
      return;
    document.querySelector("h1").textContent = value.title.slice(0, 300);
    document.querySelector("#sheet-question").textContent = value.text.slice(0, 20000);
    document.querySelector("#sheet-status").textContent =
      "실습 창과 연결됨 · 문제를 바꾸면 자동 갱신됩니다.";
    document.title = `문제지 · ${value.title.slice(0, 100)}`;
    options = Array.isArray(value.options)
      ? value.options
          .filter((item) => typeof item.id === "string" && typeof item.label === "string")
          .slice(0, 100)
      : [];
    selectedId = value.selectedId;
    document.querySelector("#sheet-select").replaceChildren(
      ...options.map((item) => {
        const option = document.createElement("option");
        option.value = item.id;
        option.textContent = item.label;
        option.selected = item.id === selectedId;
        return option;
      }),
    );
    const index = options.findIndex((item) => item.id === selectedId);
    document.querySelector("#sheet-previous").disabled = index <= 0;
    document.querySelector("#sheet-next").disabled = index < 0 || index === options.length - 1;
  });
  document.querySelector("#sheet-print").addEventListener("click", () => window.print());
  document
    .querySelector("#sheet-select")
    .addEventListener("change", (event) => navigate(event.target.value));
  document.querySelector("#sheet-previous").addEventListener("click", () => move(-1));
  document.querySelector("#sheet-next").addEventListener("click", () => move(1));
  window.opener?.postMessage({ type: "exam-sheet-ready" }, origin);
})();
