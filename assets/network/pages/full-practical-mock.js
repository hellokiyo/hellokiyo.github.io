/* 자체18문항·80분 종합 연습. 장비 조작은 기존 EmulatorPage의 독립 인스턴스를 사용합니다.
   문항 DOM/상태는 이동해도 보존하며, 종료 시 타이머/하위 인스턴스를 정리합니다. 서버 저장 없음. */
(function (root) {
  "use strict";
  const colors = ["흰주", "주", "흰초", "파", "흰파", "초", "흰갈", "갈"];
  const shortQuestions = [
    {
      title: "Linux 권한",
      prompt:
        "owner에게 읽기·쓰기·실행, group과 other에게 읽기·실행 권한을 줍니다. chmod 뒤에 넣을 3자리 숫자를 입력하세요.",
      answers: ["755"],
      explanation: "rwx=7, r-x=5이므로755입니다.",
    },
    {
      title: "Linux 현재 경로",
      prompt: "현재 작업 디렉터리의 절대 경로를 표시하는 명령어를 입력하세요.",
      answers: ["pwd"],
      explanation: "pwd는 현재 경로를 표시합니다.",
    },
    {
      title: "TCP/IP DNS",
      prompt: "도메인 이름을 IP주소로 바꾸는 서비스의 이름을 입력하세요.",
      answers: ["dns", "domain name system"],
      explanation: "DNS는 이름 해석 서비스입니다.",
    },
    {
      title: "네트워크 장비",
      prompt: "서로 다른 IP 네트워크 사이에서 패킷의 경로를 결정하는 장비는 무엇인가요?",
      answers: ["라우터", "router"],
      explanation: "라우터가 네트워크 간 전달 경로를 결정합니다.",
    },
    {
      title: "서브넷 마스크",
      prompt: "IPv4 /26의 서브넷 마스크를 점으로 구분한 십진수로 입력하세요.",
      answers: ["255.255.255.192"],
      explanation: "마지막 옥텟11000000은192입니다.",
    },
    {
      title: "보안 프로토콜",
      prompt: "평문 Telnet 대신 원격 셸 접속을 암호화하는 프로토콜의 약어를 입력하세요.",
      answers: ["ssh", "secure shell"],
      explanation: "SSH는 원격 셸 통신을 암호화합니다.",
    },
  ];
  function create({ esc, createPractice, data, onRender, now = Date.now }) {
    let items = [],
      current = 0,
      started = false,
      submitted = false,
      deadline = 0,
      timer = null,
      host = null,
      results = [];
    const button = (action, text, index = "") =>
      `<button type="button" data-full-action="${action}" data-full-index="${index}">${text}</button>`;
    function stop() {
      if (timer) clearInterval(timer);
      timer = null;
    }
    function remaining() {
      return Math.max(0, Math.ceil((deadline - now()) / 1000));
    }
    function timeText() {
      const seconds = remaining();
      return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
    }
    function reset() {
      stop();
      for (const item of items) item.practice?.unmount();
      items = [];
      current = 0;
      started = false;
      submitted = false;
      deadline = 0;
      results = [];
    }
    function build() {
      reset();
      const routerIndices = [...data.router.keys()];
      for (let i = routerIndices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [routerIndices[i], routerIndices[j]] = [routerIndices[j], routerIndices[i]];
      }
      items = [
        { kind: "cable", title: "UTP 케이블", points: 6.5 },
        ...routerIndices
          .slice(0, 3)
          .map((index) => ({
            kind: "router",
            index,
            title: `라우터 · ${data.router[index].title}`,
            points: 5.5,
          })),
        ...["network", "dns", "dhcp", "ftp", "web", "users", "policy", "services"].map((id) => ({
          kind: "windows",
          id,
          title: root.EmulatorExercises.create().describe(id).title,
          points: 5.5,
        })),
        ...shortQuestions.map((question) => ({ ...question, kind: "short", points: 5.5 })),
      ];
      started = true;
      deadline = now() + 80 * 60 * 1000;
    }
    function ensureNode(item) {
      if (item.node) return;
      item.node = root.document.createElement("div");
      item.node.className = "full-practice-question";
      if (["router", "windows"].includes(item.kind)) {
        item.practice = createPractice(item.node);
        item.practice.openTask(
          item.kind === "router" ? { routerIndex: item.index } : { windowsId: item.id },
        );
      } else if (item.kind === "cable") {
        item.node.innerHTML = `<h3>UTP 다이렉트 케이블 · T568B</h3><p>핀1~8의 색 순서를 정하세요. 양 끝을 동일하게 만든다고 가정합니다. 색을 끌어다 놓거나 선택 목록을 사용하세요.</p><div class="full-wire-palette">${colors.map((color) => `<span draggable="true" data-wire-color="${color}">${color}</span>`).join("")}</div><div class="full-wire-slots">${colors.map((_, index) => `<label>핀${index + 1}<select aria-label="핀${index + 1} 색"><option value="">선택</option>${colors.map((color) => `<option>${color}</option>`).join("")}</select></label>`).join("")}</div><p>브라우저는 순서만 확인합니다. 실제 절단·압착·도통을 재현하지 않습니다.</p>`;
        item.node.addEventListener("dragstart", (event) => {
          const color = event.target.dataset.wireColor;
          if (color) event.dataTransfer.setData("text/plain", color);
        });
        item.node.addEventListener("dragover", (event) => {
          if (event.target.closest(".full-wire-slots")) event.preventDefault();
        });
        item.node.addEventListener("drop", (event) => {
          const label = event.target.closest(".full-wire-slots label"),
            color = event.dataTransfer.getData("text/plain");
          if (label && colors.includes(color)) {
            event.preventDefault();
            label.querySelector("select").value = color;
          }
        });
      } else
        item.node.innerHTML = `<h3>${esc(item.title)}</h3><p>${esc(item.prompt)}</p><label>답안<input class="full-short-answer" aria-label="단답형 답안" autocomplete="off"></label>`;
    }
    function mount(container) {
      host = container;
      if (started) {
        const item = items[current];
        ensureNode(item);
        host.querySelector(".full-question-slot").append(item.node);
        const gate = host.querySelector(".full-answer-gate");
        gate.inert = submitted;
      }
      stop();
      if (started && !submitted)
        timer = setInterval(() => {
          const clock = host?.querySelector("#full-time");
          if (clock) clock.textContent = timeText();
          if (!remaining()) {
            submit();
            onRender();
          }
        }, 1000);
    }
    function render() {
      if (!started)
        return `<section class="full-mock-intro"><h2>종합 모의고사 · 18문항 / 80분</h2><p>케이블1 · 라우터3 · Windows8 · 리눅스2 · 네트워크3 · 보안1</p><p>자체 제작 연습입니다. 실제 시험의 세부 문항 구성·공식 채점 프로그램을 복제한 것이 아닙니다.</p><p>연습 배점: 케이블6.5점, 나머지 각5.5점, 합계100점. 문항별 조건을 모두 충족하면 해당 점수를 줍니다.</p>${button("start", "80분 모의고사 시작")}</section>`;
      return `<section class="full-mock"><header><h2>종합 모의고사 · ${current + 1}/18</h2><strong id="full-time">${submitted ? "제출 완료" : timeText()}</strong>${!submitted ? button("submit", "전체 답안 제출") : button("restart", "새 모의고사")}</header><nav aria-label="모의고사 문항">${items.map((item, i) => `<button type="button" data-full-action="question" data-full-index="${i}" aria-current="${i === current ? "step" : "false"}" title="${esc(item.title)}">${i + 1}${submitted ? (results[i].ok ? " ✓" : " ×") : ""}</button>`).join("")}</nav>${submitted ? `<section role="status"><h3>자체 환산 ${results.reduce((sum, result) => sum + result.earned, 0).toFixed(1)} / 100점</h3><p>공식 시험 점수·합격 보장이 아닙니다. 번호를 눌러 문항별 결과를 확인하세요.</p><p>${results[current].ok ? "정답" : "오답"} · ${results[current].earned}/${items[current].points}점</p>${results[current].checks.map((check) => `<p>${check.ok ? "✓" : "×"} ${esc(check.label)}</p>`).join("")}${items[current].explanation ? `<p>${esc(items[current].explanation)}</p>` : ""}</section>` : ""}<div class="full-answer-gate"><div class="full-question-slot"></div></div><footer>${current ? button("previous", "← 이전 문제") : ""}${current < 17 ? button("next", "다음 문제 →") : ""}<small>이동해도 답안은 유지됩니다. 새로고침하면 초기화됩니다.</small></footer></section>`;
    }
    function submit() {
      if (submitted || !started) return;
      results = items.map((item) => {
        let checks;
        if (item.practice) checks = item.practice.inspect();
        else if (item.kind === "cable")
          checks = [
            {
              label: "T568B 핀1~8 순서",
              ok: colors.every(
                (color, i) => item.node?.querySelectorAll("select")[i]?.value === color,
              ),
            },
          ];
        else if (item.kind === "short") {
          const answer = item.node?.querySelector("input")?.value.trim().toLowerCase() || "";
          checks = [
            {
              label: `내 답: ${answer || "미응답"} · 정답: ${item.answers[0]}`,
              ok: item.answers.includes(answer),
            },
          ];
        } else checks = [{ label: "미응답", ok: false }];
        const ok = checks.length > 0 && checks.every((check) => check.ok);
        return { checks, ok, earned: ok ? item.points : 0 };
      });
      submitted = true;
      stop();
    }
    function go(index) {
      if (Number.isInteger(index) && items[index]) {
        current = index;
        onRender();
      }
    }
    function handleClick(target) {
      const action = target.dataset.fullAction;
      if (action) {
        if (action === "start" || action === "restart") build();
        else if (action === "submit") submit();
        else if (action === "question") {
          const index = +target.dataset.fullIndex;
          if (Number.isInteger(index) && items[index]) current = index;
        } else if (action === "previous") current = Math.max(0, current - 1);
        else if (action === "next") current = Math.min(17, current + 1);
        onRender();
        return true;
      }
      if (submitted) return true;
      // 문제 안의 프로그램 선택·초기화·개별 채점은 종합시험에서 관리합니다.
      if (
        target.dataset.emuMode ||
        target.dataset.emuExercise ||
        target.dataset.emuRouterExercise ||
        target.hasAttribute?.("data-emu-reset") ||
        target.hasAttribute?.("data-emu-submit")
      )
        return true;
      return items[current]?.practice?.handleClick(target) || false;
    }
    function dispatch(method, event) {
      return !submitted && (items[current]?.practice?.[method]?.(event) || false);
    }
    function questionInfo() {
      const item = items[current];
      if (!started)
        return { title: "18문항 · 80분", text: "종합 모의고사 시작을 누르세요.", options: [] };
      const inner = item.practice?.questionInfo();
      return {
        title: `${current + 1}/18 · ${item.title}`,
        text: inner?.text || item.prompt || "T568B 다이렉트 케이블의 핀1~8 색 순서를 완성하세요.",
        selectedId: `full:${current}`,
        options: items.map((q, i) => ({ id: `full:${i}`, label: `${i + 1}. ${q.title}` })),
      };
    }
    return {
      render,
      mount,
      handleClick,
      handleChange: (event) => dispatch("handleChange", event),
      handleInput: (event) => dispatch("handleInput", event),
      handleSubmit: (event) => dispatch("handleSubmit", event),
      handleContextMenu: (event) => dispatch("handleContextMenu", event),
      questionInfo,
      go,
      reset,
      hasWork: () => started && !submitted,
      unmount() {
        stop();
        items.forEach((item) => item.practice?.unmount());
      },
    };
  }
  root.FullPracticalMock = { create };
})(typeof window !== "undefined" ? window : globalThis);
