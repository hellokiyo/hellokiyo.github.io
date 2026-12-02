/* 해시 경로와 브라우저 뒤로가기 정책. 페이지 렌더러는 create의 콜백으로 주입합니다. */
(function (root) {
  "use strict";
  const MARK = "passRoutineNav";
  function create(win, render, { onBoundary = () => {}, now = () => Date.now() } = {}) {
    let last = null,
      returning = false,
      armedAt = null;
    const hash = () => win.location.hash || "#dashboard";
    const mark = (home) => ({
      ...win.history.state,
      [MARK]: home ? "home" : "page",
      passRoutineNavVersion: 2,
    });
    function refresh() {
      returning = false;
      const next = hash();
      if (next !== last) {
        last = next;
        render();
      }
    }
    function init() {
      const target = hash();
      if (win.history.state?.passRoutineNavVersion !== 2) {
        // 현재 문서 안에 경계를 둡니다. 외부 방문기록을 읽거나 수정하지 않습니다.
        win.history.replaceState({ ...mark(true), [MARK]: "boundary" }, "", "#dashboard");
        win.history.pushState(mark(true), "", "#dashboard");
        if (target !== "#dashboard") win.history.pushState(mark(false), "", target);
      }
      win.addEventListener("popstate", () => {
        if (win.history.state?.[MARK] !== "boundary") return refresh();
        // 첫 실수는 홈으로 복귀. 의도적인 연속 뒤로가기는 허용해 가두지 않습니다.
        if (armedAt !== null && now() - armedAt < 2000) {
          armedAt = null;
          win.history.back();
        } else {
          armedAt = now();
          win.history.forward();
          onBoundary();
        }
      });
      win.addEventListener("hashchange", refresh);
      refresh();
    }
    function go(target) {
      if (typeof target !== "string" || !/^#[a-z]+(?:\/[a-z0-9-]+)?$/.test(target)) return;
      if (target === hash()) return;
      armedAt = null;
      if (target === "#dashboard" && win.history.state?.[MARK] === "page") {
        if (!returning) {
          returning = true;
          win.history.back();
        }
        return;
      }
      if (hash() === "#dashboard" && win.history.state?.[MARK] === "home")
        win.history.pushState(mark(false), "", target);
      else win.history.replaceState(mark(target === "#dashboard"), "", target);
      refresh();
    }
    return { init, go };
  }
  const api = { create };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.AppNavigation = api;
})(typeof window !== "undefined" ? window : globalThis);
