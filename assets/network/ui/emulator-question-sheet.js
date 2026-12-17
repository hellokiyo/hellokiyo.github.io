/* 떠 있는 시험지의 DOM·드래그·별도 창만 관리합니다. 답안/장비 상태는 소유하지 않습니다.
   텍스트로만 출력하며 외부 전송·저장은 없습니다. 페이지 이탈 시 resize 리스너와 창을 해제합니다. */
(function (root) {
  "use strict";
  function create() {
    let panel = null,
      popup = null,
      question = { title: "문제지", text: "" },
      drag = null;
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
      }
      if (popup && !popup.closed) {
        // 사용자가 분리창을 다른 주소로 옮겼다면 더 이상 조작하지 않습니다.
        try {
          const heading = popup.document.querySelector("h1"),
            body = popup.document.querySelector("pre");
          if (!heading || !body) {
            popup = null;
            return;
          }
          popup.document.title = `문제지 · ${value.title}`;
          heading.textContent = value.title;
          body.textContent = value.text;
        } catch {
          popup = null;
        }
      }
    }
    function detach() {
      if (!popup || popup.closed) {
        popup = root.open(
          "about:blank",
          "exam-question-sheet",
          "popup,width=440,height=660,resizable=yes,scrollbars=yes",
        );
        if (!popup) {
          panel.querySelector("[role=status]").textContent =
            "팝업이 차단되어 이 떠 있는 문제지를 계속 사용합니다.";
          return;
        }
        popup.document.open();
        popup.document.write(
          '<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>문제지</title><style>body{margin:24px;color:#222;background:white;font:15px/1.8 system-ui,sans-serif}h1{font-size:18px}pre{font:inherit;white-space:pre-wrap;overflow-wrap:anywhere}small{color:#666}@media print{small{display:none}}</style><h1></h1><small>실습 창 옆에 두세요. 문제를 바꾸면 이 창도 갱신됩니다.</small><pre></pre></html>',
        );
        popup.document.close();
      }
      update(question);
      popup?.focus();
    }
    function close() {
      panel?.remove();
      panel = null;
      drag = null;
      root.removeEventListener("resize", clamp);
      if (popup && !popup.closed) popup.close();
      popup = null;
    }
    function open(value) {
      if (!panel) {
        panel = root.document.createElement("section");
        panel.className = "emu-floating-sheet";
        panel.setAttribute("role", "region");
        panel.setAttribute("aria-label", "떠 있는 실기 문제지");
        panel.innerHTML =
          '<header tabindex="0" aria-label="문제지 이동: 드래그 또는 방향키"><h2></h2><span>잡아서 이동</span><div><button type="button" data-sheet="detach">새 창으로 분리 ↗</button><button type="button" data-sheet="collapse" aria-expanded="true">접기</button><button type="button" data-sheet="close" aria-label="떠 있는 문제지 닫기">×</button></div></header><div class="emu-sheet-body"><pre></pre></div><p role="status"></p>';
        root.document.body.append(panel);
        const header = panel.querySelector("header");
        panel.addEventListener("click", (event) => {
          const action = event.target.closest("[data-sheet]")?.dataset.sheet;
          if (action === "close") close();
          else if (action === "detach") detach();
          else if (action === "collapse") {
            const body = panel.querySelector(".emu-sheet-body");
            body.hidden = !body.hidden;
            event.target.textContent = body.hidden ? "펼치기" : "접기";
            event.target.setAttribute("aria-expanded", String(!body.hidden));
          }
        });
        header.addEventListener("pointerdown", (event) => {
          if (event.target.closest("button") || event.button !== 0) return;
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
      }
      update(value);
      clamp();
      panel.querySelector("header").focus({ preventScroll: true });
    }
    return { open, update, close };
  }
  root.EmulatorQuestionSheet = { create };
})(typeof window !== "undefined" ? window : globalThis);
