/* 실기 에뮬레이터 런처·시험형 라우터·Windows 작업 공간.
   장비 상태는 메모리만 사용하고 OS/서버/외부 프로그램은 실행하지 않습니다.
   타이머는 unmount에서 해제하며 재진입 시 남은 시간은 deadline으로 계산합니다. */
(function (root) {
  "use strict";
  function create({ main, esc, engine, data, enabled = true, allowFullMock = true }) {
    const device = () => ({
      router: engine.initial(),
      history: [],
      recall: [],
      commands: [],
      copied: false,
    });
    let examTask = null,
      examNumber = 0;
    let devices = Array.from({ length: 4 }, device),
      selectedDevice = 1,
      mode = "launcher",
      taskIndex = 0,
      tool = "",
      results = null;
    let deadline = 0,
      timer = null,
      submitted = false,
      resetPending = false;
    let network = {},
      dirty = false;
    const windows = root.LabWindows.create({
      esc,
      engine,
      onApply(value) {
        network = value;
        results = null;
      },
    });
    let station = null;
    const defaults = root.EmulatorExercises.create();
    const exercises = {
      ...defaults,
      get: (id) => (station?.windowsId === id ? station.target : defaults.get(id)),
      describe: (id) =>
        station?.windowsId === id
          ? { title: station.title, lines: [station.prompt], variant: true }
          : defaults.describe(id),
      get exam() {
        return !!station;
      },
    };
    const labSettings=root.LabSettings?.create(esc);
    const toolTitle=()=>tools.flatMap(group=>group[1]).find(([id])=>id===tool)?.[1];
    const dns = root.EmulatorDNS.create({ esc, engine, getTarget: () => exercises.get("dns") });
    let routerVariants = {};
    const questionSheet = root.EmulatorQuestionSheet.create({ onNavigate: navigateQuestion });
    const server = root.EmulatorServer.create({ esc, exercises });
    const policy = root.EmulatorPolicy.create({ esc, exercises });
    let problemDeck = [];
    const fullMock = allowFullMock
      ? root.FullPracticalMock.create({
          esc,
          data,
          createPractice: (childMain) =>
            create({ main: childMain, esc, engine, data, enabled, allowFullMock: false }),
          onRender: render,
        })
      : null;
    const serverTools = ["dhcp", "iis", "users", "policy", "services"];
    const serviceController = () => (["policy", "services"].includes(tool) ? policy : server);
    let problemPlacement = "side",
      problemCollapsed = false,
      pickerOpen = true;
    const tools = [
      [
        "컴퓨터",
        [
          ["network", "네트워크 속성"],
          ["registry", "레지스트리 편집기"],
          ["permissions", "폴더 권한"],
          ["printers", "프린터 및 팩스"],
        ],
      ],
      [
        "제어판",
        [
          ["system", "시스템 등록정보"],
          ["internet", "인터넷 옵션"],
          ["programs", "프로그램 및 기능 (Windows Server)"],
        ],
      ],
      [
        "관리도구",
        [
          ["dhcp", "DHCP"],
          ["dns", "DNS"],
          ["hyperv", "Hyper-V"],
          ["wins", "WINS"],
          ["shares", "공유 폴더"],
          ["disk", "디스크 관리자"],
          ["rras", "라우팅 및 원격 액세스"],
          ["policy", "로컬 보안 정책"],
          ["users", "로컬 사용자 및 그룹 (Windows Server)"],
          ["services", "서비스 관리자 (Windows Server)"],
          ["events", "이벤트 관리자"],
          ["iis", "인터넷 정보 서비스 관리자"],
          ["remote", "원격 데스크톱 서비스"],
          ["schedule", "작업 스케줄러"],
        ],
      ],
    ];
    function stopTimer() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    }
    function clock() {
      return Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    }
    function timeText() {
      const value = clock();
      return `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
    }
    function startTimer() {
      stopTimer();
      if (mode !== "mock" || submitted) return;
      if (!deadline) deadline = Date.now() + 20 * 60 * 1000;
      timer = setInterval(() => {
        const node = main.querySelector("#emu-time");
        if (node) node.textContent = timeText();
        if (!clock()) {
          submitted = true;
          stopTimer();
          grade();
          render();
        }
      }, 1000);
    }
    const activeTask = () =>
      mode === "mock"
        ? data.router[taskIndex]
        : routerVariants[taskIndex] || data.router[taskIndex];
    const routeButton = (id, text) =>
      `<button type="button" data-emu-mode="${id}">${text}</button>`;
    function launcher() {
      return `<div class="emu-launcher"><h2>실기 연습실</h2><p>연습할 프로그램을 선택하세요.</p><div class="emu-programs">${[
        ["windows", "Windows 실습용", "TCP/IP · DNS · DHCP · IIS · 사용자 · 정책/서비스"],
        ["router", "Router Emulator", "17개 유형 · 명령 입력과 저장"],
        ["fullmock", "종합 모의고사", "1번 케이블 → 2~15번 → 라우터 3문항"],
        ["mock", "라우터 모의고사", "3문제 · 20분 연습"],
      ]
        .map(
          ([id, title, sub]) =>
            `<button type="button" data-emu-mode="${id}"><span class="emu-program-icon" aria-hidden="true">${id === "windows" ? "▦" : id === "router" ? ">_" : "▤"}</span><strong>${title}</strong><small>${sub}</small><b>열기 →</b></button>`,
        )
        .join(
          "",
        )}</div><a class="button secondary" href="#lab/cable">UTP 케이블 제작 →</a><details><summary>연습 범위와 공식 프로그램</summary><p>첨부 자료를 바탕으로 만든 자체 브라우저 모형입니다. 공식 EXE/MSI를 실행하는 것이 아니며, 실제 Windows·네트워크 설정은 바뀌지 않습니다. Windows는 제공하신 IPv4·DNS·DHCP·IIS·사용자·정책·서비스 문제를 구현했습니다.</p>${Object.entries(
        data.sources,
      )
        .map(
          ([key, url]) =>
            `<a href="${url}" target="_blank" rel="noopener">공식 ${key} 프로그램 안내 ↗</a>`,
        )
        .join(" · ")}</details></div>`;
    }
    function resultPanel() {
      return results
        ? `<section class="emu-results" role="status"><h3>설정 확인 · ${results.filter((r) => r.ok).length}/${results.length}조건</h3>${results.map((result) => `<p class="${result.ok ? "emu-pass" : "emu-fail"}">${result.ok ? "✓" : "×"} ${esc(result.label)}</p>`).join("")}<small>자체 예제 조건 확인입니다. 공식 시험 점수가 아닙니다.</small></section>`
        : "";
    }
    function authoredSolution(kind, id) {
      const source = root.EmulatorSolutions?.[kind]?.[id];
      if (!source) return "";
      return `<details class="emu-help emu-authored-help"><summary>풀이해설 · 내가 작성한 원문</summary><h3>${esc(source.title)}</h3><small>고정 문제의 원문입니다. 값 섞기에서는 현재 지문의 값을 사용하세요.</small><pre class="emu-user-solution">${esc(source.text)}</pre><details class="emu-corrections"><summary>별도 보정 메모 (원문은 위에 그대로 유지)</summary><p>명령 오타: conft t → conf t (configure terminal), banwidth → bandwidth, no shoutdown → no shutdown. 저장 명령의 정확한 전체 표기는 copy running-config startup-config입니다. VTY·console의 프롬프트는 config-line이며 저장은 관리자 모드에서 합니다. exit는 한 단계씩 나가고, end는 config-if/config-line을 포함한 설정 모드에서 곧바로 관리자 EXEC 모드 Router#로 돌아갑니다. 따라서 exit 두 번과 end 한 번 모두 가능합니다. 메모의 “무조건 login”은 모든 과제에 일반화하지 않고 해당 문제의 조건을 따릅니다. IPv4 이진수의 자리값은 왼쪽부터128·64·32·16·8·4·2·1입니다. ${id === "dns" ? "영역 생성은 기본값으로 다음을 누르되 영역 이름을 입력하고 마침까지 진행합니다. 그 뒤 영역 속성의 SOA 탭을 설정하세요. A와 CNAME 추가는 제공 캡처를 따라 별도 창에서 합니다." : ""}</p></details></details>`;
    }
    // 렌더할 때 새 입력란에만 연결한다. Enter는 기본 폼 제출을 이용한다.
    function bindConsole(input) {
      const device = devices[selectedDevice - 1];
      let cursor = device.recall.length,
        draft = "";
      input.onkeydown = (event) => {
        if (event.isComposing || event.altKey || event.metaKey) return;
        const key = event.key;
        if (event.ctrlKey) {
          const action = key.toLowerCase();
          if (
            action === "z" &&
            ["config", "interface", "line", "dhcp"].includes(device.router.mode)
          ) {
            event.preventDefault();
            input.value = "end";
            input.form.requestSubmit();
          } else if (action === "c" && input.selectionStart === input.selectionEnd) {
            event.preventDefault();
            if (device.router.pending) {
              input.value = "\u0003";
              input.form.requestSubmit();
            } else input.value = "";
          }
          return;
        }
        if (device.router.pending) return;
        if (key === "ArrowUp" || key === "ArrowDown") {
          event.preventDefault();
          if (cursor === device.recall.length) draft = input.value;
          cursor = Math.max(
            0,
            Math.min(device.recall.length, cursor + (key === "ArrowUp" ? -1 : 1)),
          );
          input.value = device.recall[cursor] ?? draft;
          input.setSelectionRange(input.value.length, input.value.length);
          return;
        }
        // 빈 입력·Shift+Tab은 브라우저의 포커스 이동을 유지한다.
        if (key !== "?" && !(key === "Tab" && !event.shiftKey && input.value.trim())) return;
        event.preventDefault();
        let help = engine.run(device.router, input.value + "?").output;
        if (key === "Tab" && help === "<interface>") {
          const prefix = input.value.split(/\s+/).at(-1).toLowerCase();
          help =
            Object.keys(device.router.running.interfaces)
              .filter((name) => name.toLowerCase().startsWith(prefix))
              .join("\n") || help;
        }
        if (key === "Tab" && /^[a-z][a-z0-9/-]*$/i.test(help)) {
          input.value = input.value.replace(/[^\s]*$/, help + " ");
          return;
        }
        const output = main.querySelector("#emu-console");
        output.textContent +=
          "\n" + engine.prompt(device.router) + " " + input.value + "?\n" + help;
        output.scrollTop = output.scrollHeight;
      };
    }
    function routerExamView() {
      const current = devices[selectedDevice - 1];
      const status = current.router.pending
        ? "저장 확인 대기"
        : current.copied && engine.sameConfig(current.router.startup, current.router.running)
          ? "저장됨"
          : "미저장";
      const log =
        current.history.join("\n") ||
        "Training IOS · Virtual router " +
          selectedDevice +
          "\nInterfaces: FastEthernet0/0, Serial2/0\nConsole ready.\n";
      return `<div class="emu-exam-layout"><div>
        <section class="emu-problem"><strong>[ 문제 ${examNumber} ]　ROUTER ${examTask.device}</strong>
        <p>${esc(examTask.prompt)}</p><small>작업을 마친 후 해당 장비의 startup-config에 저장하세요.</small></section>
        <section class="emu-router-window"><header class="emu-console-title">Router ${selectedDevice}<span>${status}</span></header>
        <pre class="emu-terminal" id="emu-console" aria-live="polite">${esc(log)}</pre>
        <form id="emu-router-form" class="emu-prompt"><label for="emu-command">${esc(engine.prompt(current.router))}</label><input id="emu-command" aria-label="라우터 명령" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="180"><button type="submit">실행</button></form></section>
        </div><aside class="emu-exam-info"><h3>라우터 선택</h3><nav aria-label="라우터 선택">${[1, 2, 3, 4].map((number) => `<button type="button" data-emu-device="${number}" aria-pressed="${number === selectedDevice}" ${number > 2 ? "disabled" : ""}>▱ ROUTER ${number}</button>`).join("")}</nav>
        <p>1번과 2번 장비를 사용합니다. 문제를 바꿔도 접속한 장비와 설정은 유지됩니다.</p><p>Tab 자동완성 · ↑↓ 명령 기록 · ? 도움말 · Ctrl+Z 설정 종료</p><p>파일 이름을 물으면 Enter로 저장을 확정하세요. 새로고침하면 실습이 초기화됩니다.</p></aside></div>`;
    }
    function routerView() {
      if (examTask) return routerExamView();
      const task = activeTask(),
        current = devices[selectedDevice - 1],
        locked = mode === "mock" && submitted;
      return `<div class="emu-exam-tabs">${(mode === "mock" ? data.router.slice(0, 3) : [task]).map((item, i) => `<button type="button" data-emu-question="${mode === "mock" ? i : taskIndex}" aria-pressed="${item.id === task.id}">문제 ${mode === "mock" ? i + 1 : taskIndex + 1}</button>`).join("")}<button type="button" class="emu-submit" data-emu-submit>답안 제출</button></div>
        ${mode !== "mock" ? `<label class="emu-task-select">문제 유형<select id="emu-task-select">${data.router.map((item, i) => `<option value="${i}" ${i === taskIndex ? "selected" : ""}>${i + 1}. ${esc(item.title)}</option>`).join("")}</select></label>` : ""}
        <div class="emu-exam-layout"><div><section class="emu-problem"><strong>[ 문제 ${taskIndex + 1} ] · ROUTER ${task.device} ${task.variant ? "· 자체 변형" : "· 고정 문제"}</strong>${mode !== "mock" ? `<div class="emu-exercise-controls"><button type="button" data-emu-router-exercise="fixed">고정 문제 복원 · 장비 초기화</button><button type="button" data-emu-router-exercise="values" ${task.rule.show ? "disabled" : ""}>값 섞기 · 장비 초기화</button><button type="button" data-emu-router-exercise="question">문제 섞기</button>${task.rule.show ? "<small>조회 명령 문제는 바꿀 설정값이 없습니다.</small>" : ""}</div>` : ""}<p>${esc(task.variant || !allowFullMock ? task.prompt : root.EmulatorSolutions?.router?.[task.id]?.text.split(/\n(?:1[).]|en\s*$)/m)[0] || task.prompt)}</p><small>완료된 설정은 copy running-config startup-config로 저장하시오. 저장 파일명 질문에서 Enter를 누르세요.</small></section><section class="emu-router-window"><header class="emu-console-title">Router ${selectedDevice}<span>${engine.sameConfig(current.router.startup, current.router.running) ? "저장됨" : "미저장"}</span></header><pre class="emu-terminal" id="emu-console" aria-live="polite">${esc(current.history.join("\n") || "Router training console\n가상 장비 준비 완료. ? 로 현재 모드 명령을 확인하세요.")}</pre><form id="emu-router-form" class="emu-prompt"><label for="emu-command">${esc(engine.prompt(current.router))}</label><input id="emu-command" aria-label="라우터 명령" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="180" ${locked ? "disabled" : ""}><button type="submit" ${locked ? "disabled" : ""}>실행</button></form></section>${mode !== "mock" || submitted ? authoredSolution("router", task.id) : ""}${resultPanel()}</div><aside class="emu-exam-info"><h3>연습 정보</h3><p>모드: ${mode === "mock" ? "시간 제한 모의고사" : "유형별 연습"}</p>${mode === "mock" ? `<p>남은 시간 <strong id="emu-time">${timeText()}</strong></p>` : ""}<nav aria-label="라우터 선택">${[1, 2, 3, 4].map((number) => `<button type="button" data-emu-device="${number}" aria-pressed="${selectedDevice === number}">▱ ROUTER ${number}</button>`).join("")}</nav><p>문제에서 지정한 ROUTER ${task.device}에서 작업하세요. 다른 장비의 설정은 별도로 유지됩니다.</p><p>설정은 이 탭의 메모리에만 남습니다. 새로고침하면 초기화됩니다.</p>${mode === "mock" && submitted ? "<strong>제출 완료 · 처음부터 다시 시작하려면 실습 초기화를 누르세요.</strong>" : ""}</aside></div>`;
    }
    function windowsView() {
      pickerOpen = main.querySelector(".emu-tool-picker")?.open ?? pickerOpen;
      const picker=`<div class="emu-windows-grid"><details class="emu-tool-picker" ${pickerOpen ? "open" : ""}><summary class="emu-title">실습용 프로그램 목록 · 접기/펼치기</summary><div class="emu-tool-list">${tools.map(([group, items]) => `<h3>${group}</h3>${items.map(([id, label]) => `<button type="button" data-emu-tool="${id}" aria-pressed="${tool === id}"><i aria-hidden="true"></i>${label}${!["network", "dns", ...serverTools].includes(id) ? "<small>자유 실습</small>" : ""}</button>`).join("")}`).join("")}</div></details>`;
      if(labSettings?.has(tool))return `${picker}<div class="emu-windows-surface">${labSettings.render(toolTitle())}</div></div>`;
      const extra = serverTools.includes(tool);
      const exerciseInfo = exercises.describe(
        tool === "iis" ? server.exerciseId() : tool || "network",
      );
      const problem = extra
        ? ["policy", "services"].includes(tool)
          ? exerciseInfo
          : server.problem()
        : exerciseInfo.variant
          ? exerciseInfo
          : null;
      const text =
        tool === "dns"
          ? "icqa.or.kr 영역에 SOA(주 서버 ns.icqa.or.kr, 책임자 admin.icqa.or.kr, Serial 10, Refresh 15분, Retry 10분, Expire 1일, Minimum 1시간)를 설정하시오. www A 192.168.100.20, ftp CNAME www를 추가하시오."
          : "IP 10101100.00010000.10010110.01110011 / 22bit, 기본 게이트웨이 192.168.100.254, DNS 200.100.100.200, 추가 게이트웨이 192.168.100.253, 보조 DNS 201.100.100.201을 설정하시오.";
      const question = `<aside class="emu-problem emu-problem-dock ${problemCollapsed ? "is-collapsed" : ""}" aria-label="실습 문제"><header><strong>${esc(problem?.title || (tool === "dns" ? "DNS 문제" : "TCP/IP 문제"))}</strong><div><button type="button" data-emu-problem="collapse" aria-expanded="${!problemCollapsed}">${problemCollapsed ? "문제 펼치기" : "문제 접기"}</button><button type="button" data-emu-problem="place">${problemPlacement === "side" ? "위로 배치" : "옆에 고정"}</button></div></header><div ${problemCollapsed ? "hidden" : ""}>${tool ? `<p class="emu-exercise-controls"><small>${exerciseInfo.variant ? "자체 변형 문제" : "고정 문제"}</small><button type="button" data-emu-exercise="fixed">고정 문제 복원 · 답안 초기화</button><button type="button" data-emu-exercise="values">값 섞기 · 답안 초기화</button><button type="button" data-emu-exercise="question">문제 섞기</button></p>` : ""}${problem ? `<ol>${problem.lines.map((line) => `<li>${esc(line)}</li>`).join("")}</ol>` : `<p>${esc(root.EmulatorSolutions?.windows?.[tool]?.text.split("===")[0] || text)}</p>`}${tool === "network" && !station ? "<small>게이트웨이는 지문대로 입력합니다. 실제 통신 가능을 뜻하지 않습니다.</small>" : ""}</div></aside>`;
      return `${picker}<div class="emu-windows-surface">${tool ? `<div class="emu-workspace emu-problem-${problemPlacement}">${question}<div class="emu-work-area">${extra ? serviceController().render() : tool === "dns" ? dns.render() : windows.render()}<div class="emu-actions"><button type="button" data-emu-submit>답안 확인</button><button type="button" data-emu-tool="close">창 닫기</button></div>${resultPanel()}${authoredSolution("windows", tool)}</div></div>` : '<div class="emu-empty"><span aria-hidden="true">▦</span><h2>실습할 항목을 선택하세요</h2><p>네트워크 속성 · DNS · DHCP · IIS(FTP/웹) · 로컬 사용자 및 그룹 · 보안 정책 · 서비스를 연습할 수 있습니다.</p></div>'}</div></div>`;
    }
    function grade() {
      if (mode === "windows") {
        results = serverTools.includes(tool)
          ? serviceController().inspect()
          : tool === "dns"
            ? dns.inspect()
            : Object.entries(exercises.get("network"))
                .filter(([key]) => key !== "variant")
                .map(([key, value]) => ({
                  label: `${key} · ${value}`,
                  ok:
                    network[key] === value &&
                    (key.startsWith("dns") ? network.dnsMode : network.ipMode) === "manual",
                }));
      } else {
        results = (mode === "mock" ? data.router.slice(0, 3) : [activeTask()]).flatMap((task) => {
          const value = devices[task.device - 1];
          return data
            .inspect(task, value.router, value.commands, value.copied)
            .map((result) => ({ ...result, label: `${task.title} · ${result.label}` }));
        });
      }
    }
    function render(request) {
      if (request) {
        const next =
          request === "ipv4"
            ? "windows"
            : request === "router-ip"
              ? "router"
              : ["launcher", "windows", "router", "mock", "dns", "fullmock"].includes(request)
                ? request
                : "launcher";
        if (["router", "mock", "windows", "launcher", "fullmock"].includes(next)) {
          if (mode !== next) {
            results = null;
            submitted = false;
            deadline = 0;
            if (next === "mock") {
              devices = Array.from({ length: 4 }, device);
              taskIndex = 0;
              selectedDevice = 1;
            }
          }
          mode = next === "fullmock" && !allowFullMock ? "launcher" : next;
          if (mode === "mock") taskIndex = Math.min(taskIndex, 2);
        }
        if (request === "dns") {
          mode = "windows";
          tool = "dns";
        }
        if (request === "ipv4") tool = "network";
      }
      stopTimer();
      if (mode !== "fullmock") fullMock?.unmount();
      if (mode === "mock" && !deadline) deadline = Date.now() + 20 * 60 * 1000;
      if (!enabled) {
        main.innerHTML = '<h1>네트워크관리사 2급 전용 연습실</h1><a href="#exams">시험 선택</a>';
        return;
      }
      main.innerHTML = `<div class="emu-page"><header class="emu-app-header"><div><span>브라우저 실기 연습 · 자체 모형</span><h1>${mode === "launcher" ? "실기 프로그램" : mode === "windows" ? "Windows 실습용 에뮬레이터" : mode === "fullmock" ? "종합 모의고사 · 15문항 + 라우터 3" : mode === "mock" ? "라우터 모의고사" : "Router Emulator"}</h1></div><div>${mode !== "launcher" ? routeButton("launcher", "프로그램 선택") + `<button type="button" data-emu-sheet>문제지 띄우기 ▣</button>` : ""}<button type="button" data-emu-reset>${resetPending ? "정말 초기화" : "실습 초기화"}</button>${resetPending ? '<button type="button" data-emu-cancel-reset>취소</button>' : ""}</div></header>${resetPending ? '<p role="alert">현재 가상 장비와 답안이 초기화됩니다. 개인 학습 기록은 유지합니다. 다시 눌러 확인하세요.</p>' : ""}${mode === "launcher" ? launcher() : mode === "windows" ? windowsView() : mode === "fullmock" ? `<div class="full-mock-host">${fullMock.render()}</div>` : routerView()}<footer class="emu-taskbar"><span>▦</span><span>Windows 10 스타일 · 실제 OS는 변경되지 않습니다.</span><a href="#lab/cable">UTP 제작</a></footer></div>`;
      if (mode === "fullmock") fullMock.mount(main.querySelector(".full-mock-host"));
      if (mode === "router" || mode === "mock") {
        const input = main.querySelector?.("#emu-command");
        if (input) bindConsole(input);
      }
      if (examTask) {
        const output = main.querySelector("#emu-console");
        output.scrollTop = output.scrollHeight;
      }
      const popup = main.querySelector?.(".win-entry-dialog, .dns-subdialog, .server-dialog");
      popup?.querySelector?.("input:not(:disabled), button")?.focus?.({ preventScroll: true });
      if (mode === "launcher") questionSheet.close();
      else questionSheet.update(questionInfo());
      startTimer();
    }
    function questionOptions() {
      if (mode === "fullmock") return fullMock.questionInfo().options;
      if (mode === "mock")
        return data.router
          .slice(0, 3)
          .map((task, i) => ({ id: `mock:${i}`, label: `${i + 1}. ${task.title}` }));
      return [
        ...["network", "dns", "dhcp", "ftp", "web", "users", "policy", "services"].map((id) => ({
          id: `windows:${id}`,
          label: `Windows · ${exercises.describe(id).title}`,
        })),
        ...data.router.map((task, i) => ({
          id: `router:${i}`,
          label: `라우터 ${i + 1}. ${task.title}`,
        })),
      ];
    }
    function navigateQuestion(id) {
      if (!questionOptions().some((option) => option.id === id)) return;
      const [kind, value] = id.split(":");
      if (kind === "full") {
        fullMock.go(+value);
        return;
      }
      if (kind === "windows") {
        mode = "windows";
        tool = ["ftp", "web"].includes(value) ? "iis" : value;
        if (["policy", "services"].includes(value)) policy.activate(value);
        else if (serverTools.includes(tool)) server.selectExercise(value);
      } else {
        mode = kind === "mock" ? "mock" : "router";
        taskIndex = +value;
        selectedDevice = activeTask().device;
      }
      results = null;
      render();
    }
    function questionInfo() {
      if (mode === "fullmock") return fullMock.questionInfo();
      if (mode !== "windows") {
        const task = activeTask();
        return {
          options: questionOptions(),
          selectedId: `${mode === "mock" ? "mock" : "router"}:${taskIndex}`,
          title: `문제 ${taskIndex + 1} · ROUTER ${task.device} · ${task.variant ? "변형" : "고정"}`,
          text:
            (task.variant || !allowFullMock
              ? task.prompt
              : root.EmulatorSolutions?.router?.[task.id]?.text.split(/\n(?:1[).]|en\s*$)/m)[0] ||
                task.prompt) + "\n\n완료된 설정은 startup-config에 저장하시오.",
        };
      }
      if(labSettings?.has(tool))return {title:toolTitle(),text:"자유 실습 · 트리에서 속성을 열고 설정을 변경해 보세요.",options:questionOptions()};
      const id = tool === "iis" ? server.exerciseId() : tool || "network";
      const info = exercises.describe(id);
      const authored = !info.variant && root.EmulatorSolutions?.windows?.[id]?.text.split("===")[0];
      return {
        options: questionOptions(),
        selectedId: `windows:${id}`,
        title: `${info.title} · ${info.variant ? "변형" : "고정"}`,
        text: authored || info.lines.map((line, i) => `${i + 1}. ${line}`).join("\n\n"),
      };
    }
    function handleClick(target) {
      if (target.hasAttribute?.("data-emu-sheet")) {
        questionSheet.open(questionInfo());
        return true;
      }
      if (
        mode === "fullmock" &&
        !target.dataset.emuMode &&
        !target.hasAttribute?.("data-emu-reset") &&
        !target.hasAttribute?.("data-emu-cancel-reset")
      )
        return fullMock.handleClick(target);
      if (target.dataset.emuRouterExercise && mode === "router") {
        const kind = target.dataset.emuRouterExercise;
        if (kind === "question") {
          const next = Math.floor(Math.random() * (data.router.length - 1));
          taskIndex = next >= taskIndex ? next + 1 : next;
        } else {
          if (kind === "values" && !activeTask().rule.show)
            routerVariants[taskIndex] = root.EmulatorExercises.routerVariant(
              data.router[taskIndex],
            );
          else delete routerVariants[taskIndex];
          devices[activeTask().device - 1] = device();
        }
        selectedDevice = activeTask().device;
        results = null;
        render();
        return true;
      }
      if (target.dataset.emuExercise && mode === "windows" && tool) {
        const kind = target.dataset.emuExercise;
        let id = ["iis", "dhcp", "users"].includes(tool) ? server.exerciseId() : tool;
        if (kind === "question") {
          if (!problemDeck.length)
            problemDeck = [
              "network",
              "dns",
              "dhcp",
              "ftp",
              "web",
              "users",
              "policy",
              "services",
            ].filter((item) => item !== id);
          for (let i = problemDeck.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [problemDeck[i], problemDeck[j]] = [problemDeck[j], problemDeck[i]];
          }
          id = problemDeck.pop();
          tool = ["ftp", "web"].includes(id) ? "iis" : id;
          if (["policy", "services"].includes(id)) policy.activate(id);
          else if (!["network", "dns"].includes(id)) server.selectExercise(id);
        } else {
          if (kind === "values") exercises.shuffle(id);
          else exercises.restore(id);
          if (id === "network") {
            windows.reset();
            network = {};
          } else if (id === "dns") dns.reset();
          else if (["policy", "services"].includes(id)) policy.clear(id);
          else server.clearCurrent();
        }
        results = null;
        render();
        return true;
      }
      if (target.dataset.emuProblem) {
        if (target.dataset.emuProblem === "collapse") problemCollapsed = !problemCollapsed;
        else problemPlacement = problemPlacement === "side" ? "top" : "side";
        // 문제 패널만 갱신하여 편집 중인 폼의 미확정 값을 보존합니다.
        const dock = main.querySelector(".emu-problem-dock");
        dock.classList.toggle("is-collapsed", problemCollapsed);
        dock.querySelector(":scope > div").hidden = problemCollapsed;
        const collapse = dock.querySelector('[data-emu-problem="collapse"]');
        collapse.textContent = problemCollapsed ? "문제 펼치기" : "문제 접기";
        collapse.setAttribute("aria-expanded", String(!problemCollapsed));
        dock.querySelector('[data-emu-problem="place"]').textContent =
          problemPlacement === "side" ? "위로 배치" : "옆에 고정";
        const workspace = main.querySelector(".emu-workspace");
        workspace.classList.toggle("emu-problem-side", problemPlacement === "side");
        workspace.classList.toggle("emu-problem-top", problemPlacement === "top");
        return true;
      }
      if (target.dataset.emuMode) {
        render(target.dataset.emuMode);
        return true;
      }
      if (target.hasAttribute?.("data-emu-reset")) {
        if (!resetPending) {
          resetPending = true;
          render();
          return true;
        }
        fullMock?.reset();
        devices = Array.from({ length: 4 }, device);
        windows.reset();
        dns.reset();
        server.reset();
        policy.reset();labSettings?.reset();
        exercises.reset();
        problemDeck = [];
        routerVariants = {};
        if (serverTools.includes(tool)) serviceController().activate(tool);
        network = {};
        dirty = false;
        results = null;
        deadline = 0;
        submitted = false;
        resetPending = false;
        render();
        return true;
      }
      if (target.hasAttribute?.("data-emu-cancel-reset")) {
        resetPending = false;
        render();
        return true;
      }
      if (target.dataset.emuQuestion !== undefined) {
        const value = +target.dataset.emuQuestion;
        if (
          Number.isInteger(value) &&
          value >= 0 &&
          value < (mode === "mock" ? 3 : data.router.length)
        ) {
          taskIndex = value;
          results = null;
          render();
        }
        return true;
      }
      if (target.dataset.emuDevice) {
        const number = +target.dataset.emuDevice;
        if (number >= 1 && number <= (examTask ? 2 : 4)) {
          selectedDevice = number;
          render();
          if (examTask) main.querySelector("#emu-command").focus({ preventScroll: true });
        }
        return true;
      }
      if(mode==="windows"&&labSettings?.has(tool)&&target.dataset.labSetting!==undefined){
        const action=target.dataset.labSetting;
        if(action==="close")tool="";
        else if(labSettings.handle(action,main)===false)return true;
        if(["apply","ok","reset"].includes(action))dirty=true;
        render();return true;
      }
      if (target.dataset.emuTool) {
        const id = target.dataset.emuTool;
        if(labSettings?.has(id)){tool=id;labSettings.select(tool);results=null;render();}
        else if (["network", "dns", ...serverTools].includes(id)) {
          if (serverTools.includes(id))
            (["policy", "services"].includes(id) ? policy : server).activate(id);
          tool = id;
          results = null;
          render();
        } else if (id === "close") {
          tool = "";
          results = null;
          render();
        } else {
          const notice = main.querySelector(".emu-windows-surface");
          notice.innerHTML =
            '<section class="emu-empty" role="status"><h2>아직 준비 중인 항목입니다</h2><p>현재 네트워크 속성·DNS를 연습할 수 있습니다. 이 항목은 공식 프로그램에서 확인하세요.</p></section>';
        }
        return true;
      }
      if (target.hasAttribute?.("data-emu-submit")) {
        if (mode === "mock") {
          submitted = true;
          stopTimer();
        }
        grade();
        render();
        return true;
      }
      if (mode === "windows") {
        if (serverTools.includes(tool)) {
          const action = serviceController().handleClick(target, main);
          if (action) {
            if (action === "error") return true;
            if (action === "close") tool = "";
            dirty = true;
            results = null;
            render();
            return true;
          }
          return false;
        }
        const dnsAction = dns.handleClick(target, main);
        const windowsAction = dnsAction ? false : windows.handleClick(target, main);
        if (dnsAction || windowsAction) {
          if (
            ["error", "notice"].includes(dnsAction) ||
            ["error", "notice"].includes(windowsAction)
          )
            return true;
          if (dnsAction === "close") tool = "";
          results = null;
          render();
          return true;
        }
      }
      return false;
    }
    function handleChange(event) {
      if (mode === "fullmock") return fullMock.handleChange(event);
      if (event.target.id === "emu-task-select") {
        const next = +event.target.value;
        if (Number.isInteger(next) && data.router[next]) {
          taskIndex = next;
          selectedDevice = activeTask().device;
          results = null;
          render();
        }
        return true;
      }
      if (mode === "windows" && tool === "dns") {
        if (dns.handleChange?.(event, main)) {
          dirty = true;
          render();
          return true;
        }
        return false;
      }
      const changed = mode === "windows" && tool === "network" && windows.handleChange(event, main);
      if (changed) {
        if (changed === "notice") return true;
        dirty = true;
        render();
        return true;
      }
      return false;
    }
    function handleSubmit(event) {
      if (mode === "fullmock") return fullMock.handleSubmit(event);
      if (event.target.id === "emu-router-form") {
        event.preventDefault();
        if (mode === "mock" && submitted) return true;
        const current = devices[selectedDevice - 1],
          raw = main.querySelector("#emu-command").value.slice(0, 180),
          before = engine.prompt(current.router);
        dirty = true;
        const result = engine.run(current.router, raw);
        const verb = raw.trim().split(/\s+/)[0].toLowerCase();
        const secret = verb && "password".startsWith(verb);
        if (!secret && raw.trim() && !current.router.pending && raw !== current.recall.at(-1)) {
          current.recall.push(raw);
          current.recall = current.recall.slice(-40);
        }
        current.history.push(`${before} ${secret ? "password [입력값 숨김]" : raw}`, result.output);
        current.history = current.history.slice(-160);
        if (result.errorKind || raw === "\u0003") current.copyPending = false;
        if (!result.errorKind) {
          const normalized = raw.trim().toLowerCase().replace(/\s+/g, " ");
          const aliases = {
            "sh int": "show interfaces",
            "show interface": "show interfaces",
            "show user": "show users",
            "sh user": "show users",
            "show process": "show processes",
          };
          const executed =
            engine.parseCommand(normalized, current.router.mode).command ||
            aliases[normalized] ||
            normalized;
          if (executed.startsWith("show "))
            current.commands = [...new Set([...current.commands, executed])];
          if (result.state.pending?.kind === "copy") current.copyPending = true;
          if (current.copyPending && !result.state.pending && /^Building/.test(result.output)) {
            current.copied = true;
            current.savedCommands = current.commands.slice();
            current.copyPending = false;
          }
          if (/^(wr|write)(\s|$)/i.test(raw)) current.copied = false;
        }
        current.router = result.state;
        results = null;
        render();
        const console = main.querySelector("#emu-console");
        console.scrollTop = console.scrollHeight;
        main.querySelector("#emu-command").focus({ preventScroll: true });
        return true;
      }
      if (mode === "windows") {
        const result = serverTools.includes(tool)
          ? serviceController().handleSubmit(event, main)
          : tool === "dns"
            ? dns.handleSubmit(event, main)
            : windows.handleSubmit(event, main);
        if (result) {
          dirty = true;
          if (result !== "error") {
            results = null;
            render();
          }
          return true;
        }
      }
      return false;
    }
    const handleInput = (event) => {
      if (mode === "fullmock") return fullMock.handleInput(event);
      if (/^(lab-|dns-|emu-command)/.test(event.target.id || "")) dirty = true;
      return mode === "windows" && tool === "dns" && dns.handleInput(event, main);
    };
    const handleContextMenu = (event) => {
      if (mode === "fullmock") return fullMock.handleContextMenu(event);
      if (mode !== "windows") return false;
      if(labSettings?.has(tool)){if(!labSettings.context(event))return false;render();return true;}
      const entry = event.target.closest?.(
        ".win-adapter-tile,[data-policy-action='edit'],[data-policy-action='service-edit']",
      );
      if (entry) {
        event.preventDefault();
        main.querySelector(".property-menu")?.remove();
        const menu = document.createElement("div");
        menu.className = "property-menu";
        menu.setAttribute("role", "menu");
        function addCommand(label,run){
          const command=document.createElement("button");
          command.type="button";command.textContent=label;
          command.onclick=(event)=>{event.stopPropagation();menu.remove();run();};
          menu.append(command);
        }
        if(entry.dataset.policyAction==="service-edit"){
          for(const [action,label] of [["service-start","시작"],["service-stop","중지"]]){
            addCommand(label,()=>{policy.handleClick({dataset:{policyAction:action,policyValue:entry.dataset.policyValue}},main);dirty=true;results=null;render();});
          }
        }else if(entry.classList.contains("win-adapter-tile")){
          addCommand("상태",()=>main.querySelector('[data-win-action="status"]').click());
        }
        addCommand("속성(R)…",()=>entry.click());
        entry.after(menu);
        menu.onfocusout=e=>{if(!menu.contains(e.relatedTarget))menu.remove();};
        menu.firstElementChild.focus({preventScroll:true});
        return true;
      }
      if (serverTools.includes(tool)) {
        if (!serviceController().handleContextMenu?.(event)) return false;
      } else if (tool !== "dns" || !dns.handleContextMenu(event)) return false;
      render();
      return true;
    };
    const hasWork = () => dirty || (mode === "mock" && !submitted) || fullMock?.hasWork();
    return {
      openTask(spec) {
        results = null;
        if (spec.examTask) {
          mode = "router";
          examTask = spec.examTask;
          examNumber = spec.number;
        } else if (spec.windowsId) {
          station = spec.station || null;
          mode = "windows";
          tool = ["ftp", "web"].includes(spec.windowsId) ? "iis" : spec.windowsId;
          if (["policy", "services"].includes(tool)) policy.activate(tool);
          else if (serverTools.includes(tool)) server.selectExercise(spec.windowsId);
        } else {
          mode = "router";
          taskIndex = spec.routerIndex;
          selectedDevice = activeTask().device;
        }
        render();
      },
      inspect(task) {
        if (task) {
          const value = devices[task.device - 1];
          return data
            .inspect(task, value.router, value.savedCommands || [], value.copied)
            .map((check) => ({ ...check, label: "ROUTER " + task.device + " · " + check.label }));
        }
        grade();
        return results;
      },
      questionInfo,
      render,
      handleClick,
      handleChange,
      handleSubmit,
      handleInput,
      handleContextMenu,
      hasWork,
      unmount() {
        stopTimer();
        questionSheet.close();
        fullMock?.unmount();
      },
    };
  }
  root.EmulatorPage = { create };
})(typeof window !== "undefined" ? window : globalThis);
