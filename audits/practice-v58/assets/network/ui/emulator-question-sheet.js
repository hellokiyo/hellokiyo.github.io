/* 떠 있는 시험지의 DOM·드래그·별도 창만 관리합니다. 답안/장비 상태는 소유하지 않습니다.
   텍스트로만 출력하며 외부 전송·저장은 없습니다. 페이지 이탈 시 resize 리스너와 창을 해제합니다. */
(function (root) {
  "use strict";
  function create({ onNavigate = () => {} } = {}) {
    let panel = null,
      popup = null,
      question = { title: "문제지", text: "" },
      drag = null,
      awaitingPopup = false;
    const messageOrigin = root.location.protocol === "file:" ? "*" : root.location.origin;
    function sendQuestion() {
      if (popup && !popup.closed)
        popup.postMessage({ type: "exam-sheet-content", ...question }, messageOrigin);
    }
    function receiveReady(event) {
      if (
        event.source === popup &&
        event.origin === root.location.origin &&
        event.data?.type === "exam-sheet-navigate"
      ) {
        navigate(event.data.id);
        return;
      }
      if (
        !popup &&
        awaitingPopup &&
        event.origin === root.location.origin &&
        event.data?.type === "exam-sheet-ready"
      ) {
        try {
          if (
            event.source.location.href ===
            new URL("assets/network/ui/question-sheet.html", root.document.baseURI).href
          )
            popup = event.source;
        } catch {
          return;
        }
      }
      if (
        event.source !== popup ||
        event.origin !== root.location.origin ||
        event.data?.type !== "exam-sheet-ready"
      )
        return;
      sendQuestion();
      if (panel)
        panel.querySelector("[role=status]").textContent =
          "문제지를 새 창으로 분리했습니다. 문제를 바꾸면 함께 갱신됩니다.";
    }
    function navigate(id) {
      if (question.options?.some((option) => option.id === id)) onNavigate(id);
    }
    function moveQuestion(direction) {
      const options = question.options || [],
        index = options.findIndex((option) => option.id === question.selectedId);
      if (options[index + direction]) navigate(options[index + direction].id);
    }
    function position(left, top) {
      if (!panel) return;
      panel.style.right = "auto";
      panel.style.left = `${Math.max(0, Math.min(left, root.innerWidth - panel.offsetWidth))}px`;
      panel.style.top = `${Math.max(0, Math.min(top, root.innerHeight - Math.min(panel.offsetHeight, 90)))}px`;
    }
    function clamp() {
      if (panel) {
        const rect = panel.getBoundingClientRect();
        position(rect.left, rect.top);
      }
    }
    function update(value) {
      question = value;
      if (panel) {
        panel.querySelector("h2").textContent = value.title;
        panel.querySelector("pre").textContent = value.text;
        const select = panel.querySelector("select");
        select.replaceChildren(
          ...(value.options || []).map((item) => {
            const option = root.document.createElement("option");
            option.value = item.id;
            option.textContent = item.label;
            option.selected = item.id === value.selectedId;
            return option;
          }),
        );
      }
      sendQuestion();
    }
    function detach(event) {
      if (popup && !popup.closed) {
        event.preventDefault();
        sendQuestion();
        popup.focus();
        return;
      }
      popup = null;
      awaitingPopup = true;
      panel.querySelector("[role=status]").textContent =
        "새 창 연결을 기다리는 중입니다. 열리지 않으면 떠 있는 문제지를 계속 사용하세요.";
      // 이름 있는 링크의 기본 탐색을 사용합니다. 브라우저 팝업 권한을 변경하지 않습니다.
    }
    function close() {
      panel?.remove();
      panel = null;
      drag = null;
      root.removeEventListener("resize", clamp);
      root.removeEventListener("message", receiveReady);
      if (popup && !popup.closed) popup.close();
      popup = null;
      awaitingPopup = false;
    }
    function open(value) {
      if (!panel) {
        panel = root.document.createElement("section");
        panel.className = "emu-floating-sheet";
        panel.setAttribute("role", "region");
        panel.setAttribute("aria-label", "떠 있는 실기 문제지");
        panel.innerHTML =
          '<header tabindex="0" aria-label="문제지 이동: 드래그 또는 방향키"><h2></h2><span>잡아서 이동</span><div><a data-sheet="detach" href="assets/network/ui/question-sheet.html" target="exam-question-sheet">새 창으로 분리 ↗</a><button type="button" data-sheet="collapse" aria-expanded="true">접기</button><button type="button" data-sheet="close" aria-label="떠 있는 문제지 닫기">×</button></div></header><nav class="emu-sheet-navigation" aria-label="문제 선택"><button type="button" data-sheet="previous">이전</button><label>문제 선택<select aria-label="문제 선택"></select></label><button type="button" data-sheet="next">다음</button></nav><div class="emu-sheet-body"><pre></pre></div><p role="status"></p>';
        root.document.body.append(panel);
        const header = panel.querySelector("header");
        panel.addEventListener("click", (event) => {
          const action = event.target.closest("[data-sheet]")?.dataset.sheet;
          if (action === "close") close();
          else if (action === "detach") detach(event);
          else if (action === "previous") moveQuestion(-1);
          else if (action === "next") moveQuestion(1);
          else if (action === "collapse") {
            const body = panel.querySelector(".emu-sheet-body");
            body.hidden = !body.hidden;
            event.target.textContent = body.hidden ? "펼치기" : "접기";
            event.target.setAttribute("aria-expanded", String(!body.hidden));
          }
        });
        panel
          .querySelector("select")
          .addEventListener("change", (event) => navigate(event.target.value));
        header.addEventListener("pointerdown", (event) => {
          if (event.target.closest("button, a") || event.button !== 0) return;
          const rect = panel.getBoundingClientRect();
          drag = { x: event.clientX - rect.left, y: event.clientY - rect.top };
          header.setPointerCapture(event.pointerId);
          event.preventDefault();
        });
        header.addEventListener("pointermove", (event) => {
          if (drag) position(event.clientX - drag.x, event.clientY - drag.y);
        });
        header.addEventListener("pointerup", () => {
          drag = null;
        });
        header.addEventListener("pointercancel", () => {
          drag = null;
        });
        header.addEventListener("keydown", (event) => {
          if (
            event.target !== header ||
            !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)
          )
            return;
          const rect = panel.getBoundingClientRect();
          position(
            rect.left + (event.key === "ArrowLeft" ? -20 : event.key === "ArrowRight" ? 20 : 0),
            rect.top + (event.key === "ArrowUp" ? -20 : event.key === "ArrowDown" ? 20 : 0),
          );
          event.preventDefault();
        });
        root.addEventListener("resize", clamp);
        root.addEventListener("message", receiveReady);
      }
      update(value);
      clamp();
      panel.querySelector("header").focus({ preventScroll: true });
    }
    return { open, update, close };
  }
  root.EmulatorQuestionSheet = { create };
})(typeof window !== "undefined" ? window : globalThis);
