/* 실기 에뮬레이터 런처·시험형 라우터·Windows 작업 공간.
   장비 상태는 메모리만 사용하고 OS/서버/외부 프로그램은 실행하지 않습니다.
   타이머는 unmount에서 해제하며 재진입 시 남은 시간은 deadline으로 계산합니다. */
(function (root) {
  "use strict";
  function create({ main, esc, engine, data, enabled = true }) {
    const device = () => ({ router: engine.initial(), history: [], commands: [], copied: false });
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
    const dns = root.EmulatorDNS.create({ esc, engine });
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
    function unmount() {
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
      unmount();
      if (mode !== "mock" || submitted) return;
      if (!deadline) deadline = Date.now() + 20 * 60 * 1000;
      timer = setInterval(() => {
        const node = main.querySelector("#emu-time");
        if (node) node.textContent = timeText();
        if (!clock()) {
          submitted = true;
          unmount();
          grade();
          render();
        }
      }, 1000);
    }
    const activeTask = () => data.router[taskIndex];
    const routeButton = (id, text) =>
      `<button type="button" data-emu-mode="${id}">${text}</button>`;
    function launcher() {
      return `<div class="emu-launcher"><h2>실기 연습실</h2><p>연습할 프로그램을 선택하세요.</p><div class="emu-programs">${[
        ["windows", "Windows 실습용", "네트워크 속성 · DNS 관리자"],
        ["router", "Router Emulator", "15개 유형 · 명령 입력과 저장"],
        ["mock", "모의고사", "라우터 3문제 · 20분 연습"],
      ]
        .map(
          ([id, title, sub]) =>
            `<button type="button" data-emu-mode="${id}"><span class="emu-program-icon" aria-hidden="true">${id === "windows" ? "▦" : id === "router" ? ">_" : "▤"}</span><strong>${title}</strong><small>${sub}</small><b>열기 →</b></button>`,
        )
        .join(
          "",
        )}</div><a class="button secondary" href="#lab/cable">UTP 케이블 제작 →</a><details><summary>연습 범위와 공식 프로그램</summary><p>첨부 자료를 바탕으로 만든 자체 브라우저 모형입니다. 공식 EXE/MSI를 실행하는 것이 아니며, 실제 Windows·네트워크 설정은 바뀌지 않습니다. Windows는 현재 제공하신 IPv4·DNS 문제를 구현했습니다.</p>${Object.entries(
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
      return `<details class="emu-help emu-authored-help"><summary>풀이해설 · 내가 작성한 원문</summary><h3>${esc(source.title)}</h3><pre class="emu-user-solution">${esc(source.text)}</pre><details class="emu-corrections"><summary>별도 보정 메모 (원문은 위에 그대로 유지)</summary><p>명령 오타: banwidth → bandwidth, no shoutdown → no shutdown. 저장 명령의 정확한 전체 표기는 copy running-config startup-config입니다. VTY·console의 프롬프트는 config-line이며 저장은 관리자 모드에서 합니다. exit는 한 단계씩 나가고, end는 config-if/config-line을 포함한 설정 모드에서 곧바로 관리자 EXEC 모드 Router#로 돌아갑니다. 따라서 exit 두 번과 end 한 번 모두 가능합니다. 메모의 “무조건 login”은 모든 과제에 일반화하지 않고 해당 문제의 조건을 따릅니다. IPv4 이진수의 자리값은 왼쪽부터128·64·32·16·8·4·2·1입니다. ${id === "dns" ? "영역 생성은 기본값으로 다음을 누르되 영역 이름을 입력하고 마침까지 진행합니다. 그 뒤 영역 속성의 SOA 탭을 설정하세요. A와 CNAME 추가는 제공 캡처를 따라 별도 창에서 합니다." : ""}</p></details></details>`;
    }
    function routerView() {
      const task = activeTask(),
        current = devices[selectedDevice - 1],
        locked = mode === "mock" && submitted;
      return `<div class="emu-exam-tabs">${(mode === "mock" ? data.router.slice(0, 3) : [task]).map((item, i) => `<button type="button" data-emu-question="${mode === "mock" ? i : taskIndex}" aria-pressed="${item.id === task.id}">문제 ${mode === "mock" ? i + 1 : taskIndex + 1}</button>`).join("")}<button type="button" class="emu-submit" data-emu-submit>답안 제출</button></div>
        ${mode !== "mock" ? `<label class="emu-task-select">문제 유형<select id="emu-task-select">${data.router.map((item, i) => `<option value="${i}" ${i === taskIndex ? "selected" : ""}>${i + 1}. ${esc(item.title)}</option>`).join("")}</select></label>` : ""}
        <div class="emu-exam-layout"><div><section class="emu-problem"><strong>[ 문제 ${taskIndex + 1} ] · ROUTER ${task.device}</strong><p>${esc(root.EmulatorSolutions?.router?.[task.id]?.text.split(/\n1[).]/)[0] || task.prompt)}</p><small>완료된 설정은 copy running-config startup-config로 저장하시오. 저장 파일명 질문에서 Enter를 누르세요.</small></section><section class="emu-router-window"><header class="emu-console-title">Router ${selectedDevice}<span>${engine.sameConfig(current.router.startup, current.router.running) ? "저장됨" : "미저장"}</span></header><pre class="emu-terminal" id="emu-console" aria-live="polite">${esc(current.history.join("\n") || "Router training console\n가상 장비 준비 완료. ? 로 현재 모드 명령을 확인하세요.")}</pre><form id="emu-router-form" class="emu-prompt"><label for="emu-command">${esc(engine.prompt(current.router))}</label><input id="emu-command" aria-label="라우터 명령" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="180" ${locked ? "disabled" : ""}><button type="submit" ${locked ? "disabled" : ""}>실행</button></form></section>${mode !== "mock" || submitted ? authoredSolution("router", task.id) : ""}${resultPanel()}</div><aside class="emu-exam-info"><h3>연습 정보</h3><p>모드: ${mode === "mock" ? "시간 제한 모의고사" : "유형별 연습"}</p>${mode === "mock" ? `<p>남은 시간 <strong id="emu-time">${timeText()}</strong></p>` : ""}<nav aria-label="라우터 선택">${[1, 2, 3, 4].map((number) => `<button type="button" data-emu-device="${number}" aria-pressed="${selectedDevice === number}">▱ ROUTER ${number}</button>`).join("")}</nav><p>문제에서 지정한 ROUTER ${task.device}에서 작업하세요. 다른 장비의 설정은 별도로 유지됩니다.</p><p>설정은 이 탭의 메모리에만 남습니다. 새로고침하면 초기화됩니다.</p>${mode === "mock" && submitted ? "<strong>제출 완료 · 처음부터 다시 시작하려면 실습 초기화를 누르세요.</strong>" : ""}</aside></div>`;
    }
    function windowsView() {
      const problem =
        tool === "dns"
          ? "icqa.or.kr 영역에 SOA(주 서버 ns.icqa.or.kr, 책임자 admin.icqa.or.kr, Serial 10, Refresh 15분, Retry 10분, Expire 1일, Minimum 1시간)를 설정하시오. www A 192.168.100.20, ftp CNAME www를 추가하시오."
          : "IP 10101100.00010000.10010110.01110011 / 22bit, 기본 게이트웨이 192.169.100.254, DNS 200.100.100.200, 추가 게이트웨이 192.168.100.253, 보조 DNS 201.100.100.201을 설정하시오.";
      return `<div class="emu-windows-grid"><section class="emu-tool-picker"><header class="emu-title">실습용 프로그램 목록</header><div class="emu-tool-list">${tools.map(([group, items]) => `<h3>${group}</h3>${items.map(([id, label]) => `<button type="button" data-emu-tool="${id}" aria-pressed="${tool === id}"><i aria-hidden="true"></i>${label}${!["network", "dns"].includes(id) ? "<small>준비</small>" : ""}</button>`).join("")}`).join("")}</div></section><div class="emu-windows-surface">${tool ? `<section class="emu-problem"><strong>[ Windows · ${tool === "dns" ? "DNS" : "TCP/IP"} 문제 ]</strong><p>${esc(root.EmulatorSolutions?.windows?.[tool]?.text.split("===")[0] || problem)}</p>${tool === "network" ? "<small>제공 지문의 게이트웨이는 IP와 다른 대역입니다. 입력 연습에서는 지문 그대로 적용하며, 실제 통신 가능을 뜻하지 않습니다.</small>" : ""}</section>${tool === "dns" ? dns.render() : windows.render()}<div class="emu-actions"><button type="button" data-emu-submit>답안 확인</button><button type="button" data-emu-tool="close">창 닫기</button></div>${resultPanel()}${authoredSolution("windows", tool)}` : '<div class="emu-empty"><span aria-hidden="true">▦</span><h2>실습할 항목을 선택하세요</h2><p>현재 네트워크 속성과 DNS를 직접 조작할 수 있습니다.<br>나머지는 메뉴 위치 확인용이며 후속 문제를 받은 뒤 구현합니다.</p></div>'}</div></div>`;
    }
    function grade() {
      if (mode === "windows") {
        results =
          tool === "dns"
            ? dns.inspect()
            : Object.entries({
                ip: "172.16.150.115",
                mask: "255.255.252.0",
                gateway: "192.169.100.254",
                dns: "200.100.100.200",
                gateway2: "192.168.100.253",
                dns2: "201.100.100.201",
              }).map(([key, value]) => ({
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
              : ["launcher", "windows", "router", "mock", "dns"].includes(request)
                ? request
                : "launcher";
        if (["router", "mock", "windows", "launcher"].includes(next)) {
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
          mode = next;
          if (mode === "mock") taskIndex = Math.min(taskIndex, 2);
        }
        if (request === "dns") {
          mode = "windows";
          tool = "dns";
        }
        if (request === "ipv4") tool = "network";
      }
      unmount();
      if (mode === "mock" && !deadline) deadline = Date.now() + 20 * 60 * 1000;
      if (!enabled) {
        main.innerHTML = '<h1>네트워크관리사 2급 전용 연습실</h1><a href="#exams">시험 선택</a>';
        return;
      }
      main.innerHTML = `<div class="emu-page"><header class="emu-app-header"><div><span>브라우저 실기 연습 · 자체 모형</span><h1>${mode === "launcher" ? "실기 프로그램" : mode === "windows" ? "Windows 실습용 에뮬레이터" : mode === "mock" ? "라우터 모의고사" : "Router Emulator"}</h1></div><div>${mode !== "launcher" ? routeButton("launcher", "프로그램 선택") : ""}<button type="button" data-emu-reset>${resetPending ? "정말 초기화" : "실습 초기화"}</button>${resetPending ? '<button type="button" data-emu-cancel-reset>취소</button>' : ""}</div></header>${resetPending ? '<p role="alert">현재 가상 장비와 답안이 초기화됩니다. 개인 학습 기록은 유지합니다. 다시 눌러 확인하세요.</p>' : ""}${mode === "launcher" ? launcher() : mode === "windows" ? windowsView() : routerView()}<footer class="emu-taskbar"><span>▦</span><span>Windows 10 스타일 · 실제 OS는 변경되지 않습니다.</span><a href="#lab/cable">UTP 제작</a></footer></div>`;
      const popup = main.querySelector?.(".win-entry-dialog, .dns-subdialog");
      popup?.querySelector?.("input:not(:disabled), button")?.focus?.({ preventScroll: true });
      startTimer();
    }
    function handleClick(target) {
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
        devices = Array.from({ length: 4 }, device);
        windows.reset();
        dns.reset();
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
        if (number >= 1 && number <= 4) {
          selectedDevice = number;
          render();
        }
        return true;
      }
      if (target.dataset.emuTool) {
        const id = target.dataset.emuTool;
        if (["network", "dns"].includes(id)) {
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
          unmount();
        }
        grade();
        render();
        return true;
      }
      if (mode === "windows") {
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
      if (event.target.id === "emu-router-form") {
        event.preventDefault();
        if (mode === "mock" && submitted) return true;
        const current = devices[selectedDevice - 1],
          raw = main.querySelector("#emu-command").value.slice(0, 180),
          before = engine.prompt(current.router);
        dirty = true;
        const result = engine.run(current.router, raw);
        // 암호 예제도 콘솔 이외에 기록/전송하지 않습니다.
        current.history.push(
          `${before} ${/^passw/i.test(raw) ? "password [입력값 숨김]" : raw}`,
          result.output,
        );
        current.history = current.history.slice(-160);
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
        const result =
          tool === "dns" ? dns.handleSubmit(event, main) : windows.handleSubmit(event, main);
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
      if (/^(lab-|dns-|emu-command)/.test(event.target.id || "")) dirty = true;
      return mode === "windows" && tool === "dns" && dns.handleInput(event, main);
    };
    const handleContextMenu = (event) => {
      if (mode !== "windows" || tool !== "dns" || !dns.handleContextMenu(event)) return false;
      render();
      return true;
    };
    const hasWork = () => dirty || (mode === "mock" && !submitted);
    return {
      render,
      handleClick,
      handleChange,
      handleSubmit,
      handleInput,
      handleContextMenu,
      hasWork,
      unmount,
    };
  }
  root.EmulatorPage = { create };
})(typeof window !== "undefined" ? window : globalThis);
