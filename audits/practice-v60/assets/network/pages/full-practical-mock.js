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
    const phases = [
      { name: "케이블 제작", first: 0, last: 0, minutes: 10 },
      { name: "서버 설정 · 단답 · 선택", first: 1, last: 14, minutes: 50 },
      { name: "라우터 콘솔", first: 15, last: 17, minutes: 20 },
    ];
    let version = "0",
      bench = null;
    let staged = false,
      phase = 0,
      opened = false,
      confirming = false;
    const allowed = (i) =>
      !!items[i] && (submitted || !staged || (i >= phases[phase].first && i <= phases[phase].last));
    function advance(expired = false) {
      if (phase === 2) {
        submit();
        return;
      }
      phase++;
      current = phases[phase].first;
      opened = false;
      confirming = false;
      deadline = (expired ? deadline : now()) + phases[phase].minutes * 60000;
    }
    function expire() {
      if (!started || submitted || remaining()) return false;
      while (!submitted && !remaining()) {
        if (staged) advance(true);
        else submit();
      }
      return true;
    }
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
      bench = null;
      items = [];
      current = 0;
      started = false;
      submitted = false;
      deadline = 0;
      results = [];
    }
    function build(useStages = false) {
      reset();
      staged = useStages;
      phase = 0;
      opened = false;
      confirming = false;
      const routerIndices = [...data.router.keys()];
      for (let i = routerIndices.length - 1; !staged && i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [routerIndices[i], routerIndices[j]] = [routerIndices[j], routerIndices[i]];
      }
      items = [
        { kind: "cable", title: "UTP 케이블", points: 6.5 },
        ...routerIndices.slice(0, 3).map((index) => ({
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
      if (staged) {
        const routers = items.slice(1, 4);
        items = [
          {
            ...items[0],
            prompt:
              "자료실 스위치와 출입 단말을 연결합니다. 양 끝은 T568B로 통일하세요. 1번 핀부터 8번 핀까지 배열합니다.",
          },
          ...root.MockStations.create(),
          ...routers,
        ];
        root.MockVariants.prepare(items, data, version);
      }
      started = true;
      deadline = now() + (staged ? 10 : 80) * 60 * 1000;
    }
    function ensureNode(item) {
      // 세 문항은 같은 장비와 콘솔을 공유한다. 문제 탭을 바꿔도 장비는 바꾸지 않는다.
      if (item.task) {
        if (!bench) {
          const node = root.document.createElement("div");
          node.className = "full-practice-question";
          bench = { node, practice: createPractice(node) };
        }
        Object.assign(item, bench);
        item.practice.openTask({ examTask: item.task, number: current - 14 });
        return;
      }
      if (item.node) return;
      item.node = root.document.createElement("div");
      item.node.className = "full-practice-question";
      if (item.windowsId || ["router", "windows"].includes(item.kind)) {
        item.practice = createPractice(item.node);
        item.practice.openTask(
          item.kind === "router"
            ? { routerIndex: item.index }
            : item.windowsId
              ? { windowsId: item.windowsId, station: item }
              : { windowsId: item.id },
        );
      } else if (item.kind === "station") root.MockStations.mount(item, esc);
      else if (item.kind === "cable") {
        item.node.innerHTML = `<h3>UTP 케이블 제작</h3><p>${staged ? esc(item.prompt) : "T568B 직결 케이블의 핀1~8 순서를 정하세요."} 색을 끌어다 놓거나 선택 목록을 사용하세요.</p><div class="full-wire-palette">${[
          ...colors,
        ]
          .sort()
          .map((color) => `<span draggable="true" data-wire-color="${color}">${color}</span>`)
          .join("")}</div><div class="full-wire-slots">${colors
          .map(
            (_, index) =>
              `<label>핀${index + 1}<select aria-label="핀${index + 1} 색"><option value="">선택</option>${[
                ...colors,
              ]
                .sort()
                .map((color) => `<option>${color}</option>`)
                .join("")}</select></label>`,
          )
          .join(
            "",
          )}</div><p>브라우저는 순서만 확인합니다. 실제 절단·압착·도통을 재현하지 않습니다.</p>`;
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
      if (expire()) {
        onRender();
        return;
      }
      if (started) {
        const item = items[current];
        ensureNode(item);
        if (!staged || opened || submitted || item.kind !== "station")
          host.querySelector(".full-question-slot").append(item.node);
        if (item.task) {
          const output = host.querySelector("#emu-console");
          if (output) output.scrollTop = output.scrollHeight;
        }
        const gate = host.querySelector(".full-answer-gate");
        gate.inert = submitted;
      }
      stop();
      if (started && !submitted)
        timer = setInterval(() => {
          const clock = host?.querySelector("#full-time");
          if (clock) clock.textContent = timeText();
          const progress = host?.querySelector("progress");
          if (staged && progress) progress.value = remaining();
          if (expire()) {
            onRender();
          }
        }, 1000);
    }
    function render() {
      if (!started)
        return `<section class="full-mock-intro"><h2>실기 모의고사 · 80분</h2><p>1번 케이블 10분 → 2~15번 작업·단답 50분 → 라우터 3문항 20분</p><p>단계를 마치면 이전 단계의 답안이 잠깁니다. 단계별 남은 시간은 이월되지 않습니다. 케이블 6.5점, 나머지 각 5.5점입니다.</p><label class="mock-version">문제 구성 <select id="mock-version"><option value="0">기본 문제</option>${[1, 2, 3, 4, 5].map((n) => '<option value="' + n + '">변형 ' + n + "</option>").join("")}<option value="mix">문제 섞기 · 문항별 무작위</option></select></label>${button("staged", "순서대로 시험 시작")} ${button("start", "기존 자유 연습 · 18문항")}<p>합격루틴 자체 제작 · 브라우저 가상 실습</p></section>`;
      const item = items[current],
        stage = phases[phase];
      const consoleStage = staged && phase === 2 && !submitted;
      const preview = staged && !submitted && !opened && item.kind === "station";
      const nav = items
        .map((q, i) => {
          if (staged && !submitted && (phase === 2) !== i >= 15) return "";
          return `<button type="button" data-full-action="question" data-full-index="${i}" ${allowed(i) ? "" : "disabled"} aria-current="${i === current ? "step" : "false"}" data-saved="${!!q.saved}" title="${esc(q.title)}">${staged && i >= 15 ? (submitted ? "R" : "문제 ") + (i - 14) : i + 1}${submitted ? (results[i].ok ? " ✓" : " ×") : q.saved ? " ✓" : ""}</button>`;
        })
        .join("");
      const endLabel =
        staged && phase < 2 ? (phase === 0 ? "케이블 제출" : "2~15번 제출") : "전체 답안 제출";
      return `<section class="full-mock${consoleStage ? " router-stage" : ""}"><header><strong id="full-time">${submitted ? "제출 완료" : timeText()}</strong><h2>${staged ? (version === "mix" ? "섞기" : version === "0" ? "기본" : "변형 " + version) + " · " : ""}${staged && !submitted ? stage.name : "종합 모의고사"} · ${staged && !submitted ? (phase === 2 ? current - 14 + "/3" : current + 1 + "/15") : current + 1 + "/18"}</h2>${submitted ? button("restart", "다시 풀기") + button("choose", "문제 구성 변경") : consoleStage ? "" : button("submit", endLabel)}</header><nav aria-label="모의고사 문항">${nav}${consoleStage ? button("submit", "답안 제출") : ""}</nav>
      ${confirming && !submitted ? `<aside role="alert">이 단계의 답안이 잠깁니다. 미응답도 채점합니다. ${button("confirm", "제출 확정")} ${button("cancel", "계속 풀기")}</aside>` : ""}
      ${staged && !submitted ? `<progress aria-label="단계 남은 시간" max="${stage.minutes * 60}" value="${remaining()}"></progress><p>${consoleStage ? "문제 번호와 장비는 따로 선택합니다. 각 장비에서 저장을 마친 뒤 제출하세요." : item.layout ? "답안 저장 / 닫기를 누르면 문제지로 돌아갑니다." : "Windows 설정은 확인·적용·마침까지 진행하세요."}</p>` : ""}
      ${preview ? `<article class="station-preview"><h3>문제 ${current + 1} · ${esc(item.title)}</h3><p>${esc(item.prompt)}</p><section><div><b>${item.layout ? "풀이 방식" : "작업 항목"}</b>${item.layout ? "<p>" + (item.type === "match" ? "카드 배치" : item.type === "multi" ? "복수 선택" : "단답형 · 한 줄 입력") + "</p>" : item.fields.map((f) => `<p>${esc(f.label)}</p>`).join("")}</div><div><b>완료 기준</b><p>${item.windowsId ? "관리 도구에서 대상 항목을 우클릭하고 설정을 적용하세요. 확인 또는 마침을 누른 값만 채점합니다." : item.type === "multi" ? "해당하는 항목을 모두 선택하세요." : "모든 항목을 채운 뒤 답안을 저장하세요."}</p>${button("open", "풀이 시작")}</div></section></article>` : ""}
      ${staged && !submitted && item.windowsId && opened ? button("save", "답안 저장 / 닫기") : ""}
      ${submitted ? `<section role="status"><h3>자체 환산 ${results.reduce((sum, result) => sum + result.earned, 0).toFixed(1)} / 100점</h3><p>공식 시험 점수·합격 보장이 아닙니다. 번호를 눌러 문항별 결과를 확인하세요.</p><p>${results[current].ok ? "정답" : "오답"} · ${results[current].earned}/${items[current].points}점</p>${results[current].checks.map((check) => `<p>${check.ok ? "✓" : "×"} ${esc(check.label)}</p>`).join("")}${items[current].explanation ? `<p>${esc(items[current].explanation)}</p>` : ""}</section>` : ""}<div class="full-answer-gate" ${preview ? "hidden" : ""}><div class="full-question-slot"></div>${staged && opened && item.layout && !submitted ? '<div class="station-submit">' + button("save", "답안 저장 / 닫기") + "</div>" : ""}</div><footer>${allowed(current - 1) ? button("previous", "← 이전 문제") : ""}${allowed(current + 1) ? button("next", "다음 문제 →") : ""}<small>이동해도 답안은 유지됩니다. 새로고침하면 초기화됩니다.</small></footer></section>`;
    }
    function submit() {
      if (submitted || !started) return;
      results = items.map((item) => {
        let checks;
        if (item.task)
          checks = bench?.practice.inspect(item.task) || [{ label: "라우터 미응답", ok: false }];
        else if (item.practice) checks = item.practice.inspect();
        else if (item.kind === "station") checks = root.MockStations.inspect(item);
        else if (item.kind === "cable")
          checks = [
            {
              label: "핀 순서 · " + (item.pins || colors).join(" → "),
              ok: (item.pins || colors).every(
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
      if (expire()) {
        onRender();
        return;
      }
      if (Number.isInteger(index) && allowed(index)) {
        current = index;
        opened = false;
        confirming = false;
        onRender();
      }
    }
    function handleClick(target) {
      if (expire()) {
        onRender();
        return true;
      }
      const action = target.dataset.fullAction;
      if (action) {
        if (action === "choose" && submitted) {
          reset();
          onRender();
          return true;
        }
        if (action === "staged") version = host?.querySelector("#mock-version")?.value || "0";
        if (action === "staged" || action === "start" || action === "restart")
          build(action === "staged" || (action === "restart" && staged));
        else if (action === "submit" && !submitted) {
          if (staged) confirming = true;
          else submit();
        } else if (action === "confirm" && confirming && !submitted) {
          if (phase === 0) items[current].saved = true;
          advance();
        } else if (action === "cancel") confirming = false;
        else if (action === "open") opened = true;
        else if (action === "save") {
          items[current].saved = true;
          opened = false;
        } else if (["previous", "next", "question"].includes(action)) {
          go(
            action === "question"
              ? +target.dataset.fullIndex
              : current + (action === "next" ? 1 : -1),
          );
          return true;
        }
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
      if (expire()) {
        event.preventDefault?.();
        onRender();
        return true;
      }
      return !submitted && (items[current]?.practice?.[method]?.(event) || false);
    }
    function questionInfo() {
      const item = items[current];
      if (!started)
        return { title: "18문항 · 80분", text: "종합 모의고사 시작을 누르세요.", options: [] };
      const inner = item.practice?.questionInfo();
      return {
        title: `${current + 1}/18 · ${item.title}`,
        text:
          (item.windowsId || item.task ? item.prompt : inner?.text) ||
          (item.fields
            ? [item.prompt, ...item.fields.map((f) => f.label)].join("\n")
            : item.prompt) ||
          "T568B 다이렉트 케이블의 핀1~8 색 순서를 완성하세요.",
        selectedId: `full:${current}`,
        options: items
          .map((q, i) => ({ id: `full:${i}`, label: `${i + 1}. ${q.title}` }))
          .filter((_, i) => allowed(i)),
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
