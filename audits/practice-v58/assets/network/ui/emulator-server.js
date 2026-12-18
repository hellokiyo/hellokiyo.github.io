/* DHCP·IIS·로컬 사용자 실기 모형. 상태는 이 인스턴스 메모리만 소유합니다.
   dialog 초안은 확인 시에만 반영합니다. 실제 서비스/계정/파일 접근은 없습니다.
   연습 암호는 일치 여부만 보관하며 문자열을 상태·저장소·로그에 남기지 않습니다. */
(function (root) {
  "use strict";
  const clone = (value) => JSON.parse(JSON.stringify(value));
  function create({ esc, exercises = root.EmulatorExercises.create() }) {
    let scope = null,
      reservation = null,
      ftp = null,
      web = null,
      user = null;
    let pendingDialog = "";
    let tool = "dhcp",
      task = "ftp",
      node = "root",
      dialog = "",
      step = 0,
      draft = {},
      tab = "general",
      error = "",
      context = false;
    const button = (action, label, value = "") =>
      `<button type="button" data-server-action="${action}" data-server-value="${esc(value)}">${label}</button>`;
    const field = (key, label, type = "text", value = draft[key] ?? "", readonly = false) =>
      `<label class="emu-field">${label}<input id="srv-${key}" name="${key}" type="${type}" value="${esc(String(value))}" ${readonly ? "readonly" : ""} ${type === "password" ? 'autocomplete="new-password"' : ""}></label>`;
    const check = (key, label) =>
      `<label class="server-check"><input name="${key}" type="checkbox" ${draft[key] ? "checked" : ""}> ${label}</label>`;
    const select = (key, label, options) =>
      `<label class="emu-field">${label}<select name="${key}">${options.map(([value, text]) => `<option value="${value}" ${String(draft[key]) === value ? "selected" : ""}>${text}</option>`).join("")}</select></label>`;
    const row = (values, action = "", value = "") =>
      `<tr>${values.map((v, i) => `<td>${i === 0 && action ? button(action, esc(String(v)), value) : esc(String(v))}</td>`).join("")}</tr>`;
    const table = (heads, rows) =>
      `<table><thead><tr>${heads.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table>`;
    const ipv4 = (value) =>
      /^(\d{1,3}\.){3}\d{1,3}$/.test(value || "") && value.split(".").every((v) => +v <= 255);
    const ipNumber = (value) => value.split(".").reduce((n, v) => n * 256 + +v, 0);
    const validMask = (mask) =>
      ipv4(mask) &&
      /^1+0*$/.test(
        mask
          .split(".")
          .map((v) => (+v).toString(2).padStart(8, "0"))
          .join(""),
      );
    const inScope = (ip) =>
      scope &&
      ipv4(ip) &&
      ipNumber(ip) >= ipNumber(scope.start) &&
      ipNumber(ip) <= ipNumber(scope.end);
    function problem() {
      return exercises.describe(tool === "iis" ? task : tool);
    }
    function activate(value) {
      tool = value;
      node = "root";
      dialog = "";
      context = false;
      error = "";
    }
    function open(kind, value = {}) {
      dialog = kind;
      pendingDialog = "";
      draft = clone(value);
      step = 0;
      tab = "general";
      error = "";
      context = false;
    }
    function capture(main) {
      main.querySelectorAll("#server-form [name]").forEach((input) => {
        if (input.type !== "password")
          draft[input.name] = input.type === "checkbox" ? input.checked : input.value;
      });
    }
    function dhcpBody() {
      if (node === "reservation")
        return table(
          ["예약", "IP 주소", "설명"],
          reservation
            ? [row([reservation.name, reservation.ip, reservation.description], "reservation-edit")]
            : [],
        );
      if (node === "pool" && scope)
        return table(
          ["시작 IP 주소", "끝 IP 주소", "설명"],
          [
            row([scope.start, scope.end, "분배 범위"]),
            ...(scope.excludeStart
              ? [row([scope.excludeStart, scope.excludeEnd, "제외 범위"])]
              : []),
          ],
        );
      if (node === "leases") return "<p>주소 임대 · 실제 DHCP 클라이언트는 연결하지 않습니다.</p>";
      if (node === "options" && scope)
        return table(
          ["옵션 이름", "값"],
          [
            row(["003 라우터", scope.gateway]),
            ...(scope.dns ? [row(["006 DNS 서버", scope.dns + ", " + scope.dns2])] : []),
          ],
        );
      if (node === "scope" && scope)
        return `<h3>${esc(scope.name)} · ${scope.active ? "활성" : "비활성"}</h3>${button("scope-properties", "속성(P)")}${button("scope-toggle", scope.active ? "비활성화(D)" : "활성화(E)")}`;
      return table(
        ["DHCP 서버의 내용", "상태", "설명"],
        [
          row(["서버 옵션", "", ""]),
          row(["필터", "", ""]),
          ...(scope
            ? [
                row(
                  [
                    `범위 [${scope.start}] ${scope.name}`,
                    scope.active ? "활성" : "비활성",
                    scope.description,
                  ],
                  "scope-select",
                ),
              ]
            : []),
        ],
      );
    }
    function iisBody() {
      const site = task === "ftp" ? ftp : web;
      if (!site || node === "root")
        return table(
          ["이름", "상태", "바인딩", "경로"],
          [
            row(["Default Web Site", "시작됨(http)", "*:80", "%SystemDrive%\\inetpub\\wwwroot"]),
            ...(site
              ? [
                  row(
                    [
                      site.name,
                      site.started ? "시작됨" : "중지됨",
                      `${site.ip}:${site.port}`,
                      site.path,
                    ],
                    "site-select",
                  ),
                ]
              : []),
          ],
        );
      if (node === "features")
        return `<h3>${task === "ftp" ? "FTP" : "IIS"}</h3><div class="server-features">${(task ===
        "ftp"
          ? [
              ["rules", "FTP IPv4 주소 및 도메인 제한"],
              ["ssl", "FTP SSL 설정"],
              ["auth", "FTP 권한 부여 규칙"],
              ["messages", "FTP 메시지"],
              ["advanced", "고급 설정…"],
              ["authentication", "FTP 인증"],
            ]
          : [
              ["rules", "IP 주소 및 도메인 제한"],
              ["binding", "바인딩"],
              ["basic", "기본 설정"],
            ]
        )
          .map(([id, label]) =>
            button(
              `feature-${id}`,
              `<span aria-hidden="true">${id === "rules" ? "▦" : id === "messages" ? "▤" : "⚙"}</span>${label}`,
            ),
          )
          .join(
            "",
          )}</div><p>문제에 필요한 기능을 구현했습니다. 실제 IIS 서비스는 시작되지 않습니다.</p>`;
      if (node === "rules")
        return `<h3>${task === "ftp" ? "FTP " : ""}IPv4 주소 및 도메인 제한</h3>${task === "web" ? button("feature-restriction", "기능 설정 편집…") : ""}${button("rule-allow", "허용 항목 추가…")}${button("rule-deny", "거부 항목 추가…")}${table(
          ["모드", "요청자", ""],
          (site.rules || []).map((r, i) =>
            row([r.allow ? "허용" : "거부", `${r.ip}/${r.prefix}`, ""], "rule-edit", String(i)),
          ),
        )}<p>${button("features", "기능 보기로")}</p>`;
      return "";
    }
    function userBody() {
      if (node === "groups")
        return table(
          ["이름", "설명"],
          [row(["Administrators", "컴퓨터 관리자"]), row(["Users", "일반 사용자"])],
        );
      return table(
        ["이름", "전체 이름", "설명"],
        [
          row(["Administrator", "", "컴퓨터를 관리하도록 기본 제공된 계정"]),
          row(["Guest", "", "게스트 계정"]),
          ...(user ? [row([user.id, user.fullName, user.description], "user-properties")] : []),
        ],
      );
    }
    function navigation() {
      if (tool === "dhcp")
        return `DHCP<br>└ ICQAServer<br>${button("node", "　▣ IPv4", "root")}${
          scope
            ? `${button("node", `　　📁 범위 [${esc(scope.start)}]`, "scope")}${[
                ["pool", "주소 풀"],
                ["leases", "주소 임대"],
                ["reservation", "예약"],
                ["options", "범위 옵션"],
              ]
                .map(([id, name]) => button("node", `　　　${name}`, id))
                .join("")}`
            : ""
        }<p>　서버 옵션<br>　필터<br>　IPv6</p>`;
      if (tool === "iis")
        return `ICQAServer<br>　응용 프로그램 풀<br>${button("node", "　📁 사이트", "root")}<p>　　Default Web Site</p>${(task === "ftp" ? ftp : web) ? button("site-select", `　　◉ ${esc((task === "ftp" ? ftp : web).name)}`) : ""}`;
      return `컴퓨터 관리(로컬)<br>└ 시스템 도구<br>　로컬 사용자 및 그룹${button("node", "　　📁 사용자", "root")}${button("node", "　　📁 그룹", "groups")}`;
    }
    function toolbar() {
      if (tool === "dhcp")
        return `${button("scope-new", "새 범위(P)…")}${scope ? button("scope-properties", "범위 속성") + button("scope-toggle", scope.active ? "비활성화" : "활성화") + button("reservation-new", "새 예약(R)…") : ""}`;
      if (tool === "iis")
        return `${exercises.exam ? "" : button("task-ftp", "FTP 문제") + button("task-web", "웹사이트 문제")}${button("site-new", task === "ftp" ? "FTP 사이트 추가…" : "웹 사이트 추가…")}${(task === "ftp" ? ftp : web) ? button("features", "기능 보기") : ""}`;
      return button("user-new", "새 사용자(N)…");
    }
    function scopeForm() {
      const parts = [
        "<h3>새 범위 마법사 시작</h3><p>이 마법사는 IP 주소 범위·제외 주소·임대 기간과 라우터 옵션을 설정합니다.</p>",
        field("name", "이름(N)") + field("description", "설명(D)"),
        field("start", "시작 IP 주소") +
          field("end", "끝 IP 주소") +
          field("prefix", "길이 (비트)", "number", draft.prefix ?? "24") +
          field("mask", "서브넷 마스크", "text", draft.mask ?? "255.255.255.0"),
        field("excludeStart", "제외 시작 IP 주소") + field("excludeEnd", "제외 끝 IP 주소"),
        field("days", "임대 기간 · 일", "number", draft.days ?? "8") +
          field("hours", "시간", "number", draft.hours ?? "0") +
          field("minutes", "분", "number", draft.minutes ?? "0"),
        check("configure", "지금 DHCP 옵션을 구성합니다"),
        field("gateway", "라우터(기본 게이트웨이) IP 주소") +
          (exercises.exam ? field("dns", "기본 DNS 서버") + field("dns2", "보조 DNS 서버") : ""),
        check("active", "지금 이 범위를 활성화합니다"),
        `<h3>새 범위 마법사 완료</h3><p>${esc(draft.name || "")} · ${esc(draft.start || "")} ~ ${esc(draft.end || "")}</p><p>마침을 눌러 저장합니다. 예약은 범위 아래의 예약에서 추가하세요.</p>`,
      ];
      return parts[step];
    }
    function siteForm() {
      if (task === "web")
        return (
          field("name", "사이트 이름(S)") +
          field("pool", "응용 프로그램 풀", "text", draft.pool ?? "DefaultAppPool") +
          field("path", "실제 경로(P)") +
          field("ip", "IP 주소(I)") +
          field("port", "포트(O)", "number", draft.port ?? "80") +
          field("host", "호스트 이름(H)") +
          (exercises.exam
            ? ""
            : "<p>지문은 URL 형식입니다. 바인딩의 호스트 이름에는 프로토콜 없이 www.icqa.or.kr을 입력합니다. 지문 형식으로 입력하면 호스트명으로 정규화합니다.</p>") +
          check("started", "웹 사이트 즉시 시작(M)")
        );
      if (step === 0) return field("name", "FTP 사이트 이름") + field("path", "실제 경로(P)");
      if (step === 1)
        return (
          "<h3>바인딩 및 SSL 설정</h3>" +
          field("ip", "IP 주소(A)") +
          field("port", "포트(O)", "number", draft.port ?? "21") +
          check("virtualHost", "가상 호스트 이름 사용") +
          field("host", "가상 호스트") +
          check("started", "자동으로 FTP 사이트 시작") +
          select("ssl", "SSL", [
            ["none", "없음"],
            ["allow", "허용"],
            ["require", "필요"],
          ]) +
          "<p>이 연습은 SSL 인증서를 설치하지 않습니다. 지문에 SSL 조건이 없으므로 없음으로 연습합니다.</p>"
        );
      return (
        "<h3>인증 및 권한 부여 정보</h3>" +
        check("anonymous", "익명(A)") +
        check("basic", "기본(B)") +
        select("access", "액세스 허용", [
          ["anonymous", "익명 사용자"],
          ["all", "모든 사용자"],
          ["specified", "지정한 사용자"],
        ]) +
        field("specified", "지정한 사용자") +
        check("read", "읽기(D)") +
        check("write", "쓰기(W)")
      );
    }
    function modalBody() {
      if (dialog === "scope-new") return scopeForm();
      if (dialog === "scope-properties")
        return (
          field("name", "범위 이름") +
          field("description", "설명") +
          field("days", "임대 기간 · 일", "number") +
          field("gateway", "기본 게이트웨이") +
          (exercises.exam
            ? field("hours", "시간", "number") +
              field("minutes", "분", "number") +
              field("dns", "기본 DNS 서버") +
              field("dns2", "보조 DNS 서버")
            : "")
        );
      if (dialog.startsWith("reservation"))
        return `<div class="server-tabs">${button("tab", "일반", "general")}${button("tab", "DNS", "dns")}</div>${
          tab === "dns"
            ? check("dnsUpdate", "DNS 동적 업데이트 사용")
            : field("name", "예약 이름(R)") +
              field("ip", "IP 주소(P)", "text", draft.ip ?? "", dialog === "reservation-edit") +
              field("mac", "MAC 주소(M)") +
              field("description", "설명(E)") +
              select("type", "지원되는 유형", [
                ["both", "모두"],
                ["dhcp", "DHCP"],
                ["bootp", "BOOTP"],
              ])
        }`;
      if (dialog === "advanced")
        return (
          "<h3>FTP 연결 제한</h3>" +
          field("timeout", "데이터 채널 시간 제한(초)", "number", draft.timeout ?? "120") +
          select("pooling", "소켓 풀링 사용", [
            ["yes", "True · 사용"],
            ["no", "False · 사용 안 함"],
          ]) +
          field("maxConnections", "최대 동시 연결 수", "number", draft.maxConnections ?? "100")
        );
      if (dialog === "restriction")
        return select("unlisted", "지정되지 않은 클라이언트에 대한 액세스", [
          ["allow", "허용"],
          ["deny", "거부"],
        ]);
      if (dialog === "binding")
        return (
          field("ip", "IP 주소") + field("port", "포트", "number") + field("host", "호스트 이름")
        );
      if (dialog === "basic")
        return (
          field("name", "사이트 이름") +
          field("path", "실제 경로") +
          field("pool", "응용 프로그램 풀")
        );
      if (dialog === "site-new") return siteForm();
      if (dialog === "rule")
        return (
          field("ip", "IP 주소 범위") +
          field("prefix", "접두사 길이", "number", draft.prefix ?? "24") +
          `<p>${draft.allow ? "허용" : "거부"} 항목 · /24 = 255.255.255.0</p>`
        );
      if (dialog === "messages")
        return (
          check("hideBanner", "기본 배너 숨기기") +
          check("variables", "메시지에서 사용자 변수 지원") +
          check("localDetail", "로컬 요청에 대해 자세한 메시지 표시") +
          [
            ["banner", "배너"],
            ["welcome", "시작"],
            ["exit", "끝내기"],
            ["limit", "최대 연결 수"],
          ]
            .map(
              ([key, label]) =>
                `<label class="emu-field">${label}<textarea name="${key}" rows="3">${esc(draft[key] || "")}</textarea></label>`,
            )
            .join("")
        );
      if (dialog === "ssl")
        return select("ssl", "SSL 정책", [
          ["none", "없음"],
          ["allow", "허용"],
          ["require", "필요"],
        ]);
      if (dialog === "auth")
        return (
          select("access", "액세스 허용", [
            ["anonymous", "익명 사용자"],
            ["all", "모든 사용자"],
            ["specified", "지정한 사용자"],
          ]) +
          field("specified", "지정한 사용자") +
          check("read", "읽기") +
          check("write", "쓰기")
        );
      if (dialog === "authentication")
        return check("anonymous", "익명 인증 사용") + check("basic", "기본 인증 사용");
      if (dialog === "user-new")
        return (
          field("id", "사용자 이름(U)") +
          field("fullName", "전체 이름(F)") +
          field("description", "설명(D)") +
          field("password", "새 암호(P)", "password", "") +
          field("confirm", "암호 확인(C)", "password", "") +
          "<details><summary>제공된 문제의 연습 암호 보기</summary><p>ICQAPass · 실제 사용 중인 비밀번호를 입력하지 마세요.</p></details>" +
          check("mustChange", "다음 로그온 시 사용자가 반드시 암호를 변경해야 합니다") +
          check("cannotChange", "사용자가 암호를 변경할 수 없음") +
          check("neverExpires", "암호 사용 기간 제한 없음") +
          check("disabled", "계정 사용 안 함")
        );
      if (dialog === "user-properties")
        return `<div class="server-tabs">${[
          ["general", "일반"],
          ["groups", "소속 그룹"],
          ["profile", "프로필"],
        ]
          .map(([id, label]) => button("tab", label, id))
          .join("")}</div>${
          tab === "general"
            ? field("fullName", "전체 이름") +
              field("description", "설명") +
              check("mustChange", "다음 로그온 시 암호 변경") +
              check("cannotChange", "사용자가 암호를 변경할 수 없음") +
              check("neverExpires", "암호 사용 기간 제한 없음") +
              check("disabled", "계정 사용 안 함")
            : tab === "groups"
              ? `<p>소속 그룹</p>${(draft.groups || []).map((g) => `<p>${esc(g)} ${button("group-remove", "제거", g)}</p>`).join("")}${button("group-find", "추가(D)…")}${
                  draft.findGroups
                    ? `<fieldset><legend>사용자 또는 그룹 선택 · ICQA-TESTPC</legend>${button("group-search", "지금 찾기(N)")}${
                        draft.searched
                          ? select("groupChoice", "검색 결과", [
                              ["Administrators", "Administrators"],
                              ["Users", "Users"],
                              ["Guests", "Guests"],
                              ["Backup Operators", "Backup Operators"],
                            ]) + button("group-add", "선택한 그룹 추가")
                          : ""
                      }</fieldset>`
                    : ""
                }`
              : field("profile", "프로필 경로") +
                field("script", "로그온 스크립트") +
                select("homeMode", "홈 폴더", [
                  ["local", "로컬 경로"],
                  ["connect", "연결"],
                ]) +
                field("home", "로컬 경로 / 대상")
        }`;
      if (dialog === "unsaved")
        return "<p>변경 내용을 저장하시겠습니까? 예는 저장하고, 아니요는 마지막 저장값으로 돌아갑니다.</p>";
      return "";
    }
    function render() {
      const name =
        tool === "dhcp"
          ? "DHCP"
          : tool === "iis"
            ? "IIS(인터넷 정보 서비스) 관리자"
            : "컴퓨터 관리 · 로컬 사용자 및 그룹";
      const wizard = dialog === "scope-new" || (dialog === "site-new" && task === "ftp");
      const last = dialog === "scope-new" ? 8 : 2;
      const title =
        dialog === "user-new"
          ? "새 사용자"
          : dialog === "user-properties"
            ? `${user?.id || ""} 속성`
            : dialog === "scope-new"
              ? `새 범위 마법사 · ${step + 1}/9`
              : dialog === "site-new"
                ? task === "ftp"
                  ? "FTP 사이트 추가"
                  : "웹 사이트 추가"
                : dialog === "messages"
                  ? "FTP 메시지"
                  : dialog === "unsaved"
                    ? "메시지 · 저장 확인"
                    : dialog === "rule"
                      ? "IP 주소 항목 추가 / 편집"
                      : "설정 속성";
      return `<section class="emu-mmc server-mmc"><div ${dialog ? "inert" : ""}><header class="emu-title"><span>${name}</span>${button("close-window", "×")}</header><div class="emu-menubar">파일(F)　동작(A)　보기(V)　도움말(H)</div><div class="emu-mmc-actions">${toolbar()}${button("refresh", "새로 고침")}</div><div class="emu-mmc-content"><nav aria-label="${name} 트리">${navigation()}</nav><div class="emu-records server-content">${tool === "dhcp" ? dhcpBody() : tool === "iis" ? iisBody() : userBody()}</div></div></div>${context ? `<div class="server-context" role="menu">${tool === "dhcp" && node === "reservation" ? button("reservation-new", "새 예약(R)…") : tool === "dhcp" && node === "scope" ? button("scope-toggle", scope?.active ? "비활성화" : "활성화(E)") + button("scope-properties", "속성(P)") : tool === "iis" && node === "features" && task === "ftp" ? button("feature-advanced", "고급 설정…") : tool === "iis" && node === "rules" ? button("rule-allow", "허용 항목 추가…") + button("rule-deny", "거부 항목 추가…") : toolbar()}${button("dismiss", "메뉴 닫기")}</div>` : ""}${dialog ? `<section class="emu-modal server-dialog" role="dialog" aria-modal="true" aria-label="${title}"><header class="emu-title"><span>${title}</span>${button("cancel", "×")}</header><form id="server-form" method="dialog"><div class="emu-modal-body">${modalBody()}<p id="server-error" role="alert">${esc(error)}</p></div><div class="emu-dialog-actions">${wizard && step ? button("back", "이전(P)") : ""}${dialog === "unsaved" ? `${button("save-unsaved", "예(Y)")}${button("discard", "아니요(N)")}` : `<button type="submit">${wizard ? (step === last ? "마침(F)" : "다음(N)") : dialog === "user-new" ? "만들기(E)" : "확인"}</button>`}${!wizard && !["user-new", "unsaved", "rule"].includes(dialog) ? button("apply", "적용(A)") : ""}${button("cancel", dialog === "user-new" ? "닫기(O)" : "취소")}</div></form></section>` : ""}</section>`;
    }
    function fail(message, main) {
      error = message;
      const alert = main.querySelector("#server-error");
      if (alert) alert.textContent = message;
      return "error";
    }
    function save(main, apply = false) {
      capture(main);
      if (dialog === "scope-new") {
        if (step === 1 && !draft.name?.trim()) return fail("범위 이름을 입력하세요.", main);
        if (step === 2) {
          if (
            !ipv4(draft.start) ||
            !ipv4(draft.end) ||
            ipNumber(draft.start) > ipNumber(draft.end) ||
            !validMask(draft.mask) ||
            !/^\d+$/.test(draft.prefix || "") ||
            +draft.prefix < 1 ||
            +draft.prefix > 32
          )
            return fail("IP 범위와 마스크·길이를 확인하세요.", main);
          const bits = draft.mask
            .split(".")
            .map((v) => (+v).toString(2).padStart(8, "0"))
            .join("")
            .replace(/0/g, "").length;
          if (
            +draft.prefix !== bits ||
            Math.floor(ipNumber(draft.start) / 2 ** (32 - bits)) !==
              Math.floor(ipNumber(draft.end) / 2 ** (32 - bits))
          )
            return fail("같은 서브넷의 범위와 일치하는 마스크를 입력하세요.", main);
        }
        if (
          step === 3 &&
          (draft.excludeStart || draft.excludeEnd) &&
          (!ipv4(draft.excludeStart) ||
            !ipv4(draft.excludeEnd) ||
            ipNumber(draft.excludeStart) < ipNumber(draft.start) ||
            ipNumber(draft.excludeEnd) > ipNumber(draft.end) ||
            ipNumber(draft.excludeStart) > ipNumber(draft.excludeEnd))
        )
          return fail("제외 범위는 분배 범위 안에 있어야 합니다.", main);
        if (
          step === 4 &&
          (![draft.days, draft.hours, draft.minutes].every((v) => /^\d+$/.test(v || "")) ||
            +draft.hours > 23 ||
            +draft.minutes > 59 ||
            +draft.days * 1440 + +draft.hours * 60 + +draft.minutes < 1)
        )
          return fail("양수 임대 기간과 올바른 시간·분을 입력하세요.", main);
        if (step === 6 && draft.configure && !ipv4(draft.gateway))
          return fail("라우터 IP 주소를 입력하세요.", main);
        if (
          step === 6 &&
          draft.configure &&
          exercises.exam &&
          [draft.dns, draft.dns2].some((v) => v && !ipv4(v))
        )
          return fail("DNS 주소를 확인하세요.", main);
        if (step < 8) {
          step++;
          if (step === 6 && !draft.configure) {
            step = 7;
            draft.gateway = draft.dns = draft.dns2 = "";
          }
          return true;
        }
        scope = clone(draft);
        reservation = null;
        node = "scope";
      } else if (dialog === "scope-properties") {
        if (
          !draft.name?.trim() ||
          !/^\d+$/.test(draft.days || "") ||
          (exercises.exam
            ? ![draft.hours, draft.minutes].every((v) => /^\d+$/.test(v)) ||
              +draft.hours > 23 ||
              +draft.minutes > 59 ||
              +draft.days * 1440 + +draft.hours * 60 + +draft.minutes < 1 ||
              [draft.dns, draft.dns2].some((v) => v && !ipv4(v))
            : +draft.days < 1) ||
          (draft.gateway && !ipv4(draft.gateway))
        )
          return fail("범위 이름·임대 기간·게이트웨이를 확인하세요.", main);
        scope = clone(draft);
      } else if (dialog.startsWith("reservation")) {
        if (
          !draft.name?.trim() ||
          !inScope(draft.ip) ||
          !/^(?:[a-f\d]{2}[:-]){5}[a-f\d]{2}$/i.test(draft.mac || "")
        )
          return fail("예약 이름·범위 내 IP·6바이트 MAC 주소를 입력하세요.", main);
        reservation = clone(draft);
        node = "reservation";
      } else if (["site-new", "binding", "basic"].includes(dialog)) {
        if (!draft.name?.trim() || !/^[a-z]:\\/i.test(draft.path || ""))
          return fail("사이트 이름과 드라이브로 시작하는 실제 경로를 입력하세요.", main);
        if (task === "ftp" && dialog === "site-new" && step === 0) {
          step++;
          return true;
        }
        if (
          !ipv4(draft.ip) ||
          !/^\d+$/.test(draft.port || "") ||
          +draft.port < 1 ||
          +draft.port > 65535
        )
          return fail("IP 주소와 1~65535 포트를 확인하세요.", main);
        if (task === "ftp" && dialog === "site-new" && step === 1) {
          step++;
          return true;
        }
        if (task === "web") {
          draft.host = (draft.host || "").replace(/^https?:\/\//i, "").replace(/\/$/, "");
          if (draft.host && !/^[a-z\d.-]+$/i.test(draft.host))
            return fail("호스트 이름 형식을 확인하세요.", main);
        }
        if (dialog === "site-new" && (task === "ftp" ? ftp : web)?.name === draft.name)
          return fail(
            "같은 이름의 사이트가 있습니다. 기존 사이트의 기본 설정을 사용하거나 실습 초기화 후 다시 만드세요.",
            main,
          );
        if (task === "ftp") ftp = clone(draft);
        else web = clone(draft);
        node = "features";
      } else if (dialog === "rule") {
        if (!ipv4(draft.ip) || !/^\d+$/.test(draft.prefix || "") || +draft.prefix > 32)
          return fail("IPv4 주소와 0~32 접두사를 입력하세요.", main);
        const site = task === "ftp" ? ftp : web;
        site.rules ||= [];
        if (draft.index !== undefined) site.rules[draft.index] = clone(draft);
        else if (
          !site.rules.some(
            (r) => r.ip === draft.ip && r.prefix === draft.prefix && r.allow === draft.allow,
          )
        )
          site.rules.push(clone(draft));
      } else if (dialog === "advanced") {
        if (![draft.timeout, draft.maxConnections].every((v) => /^[1-9]\d*$/.test(v)))
          return fail("시간과 연결 수는 양의 정수로 입력하세요.", main);
        Object.assign(ftp, clone(draft));
      } else if (dialog === "restriction") {
        web.unlisted = draft.unlisted;
      } else if (["messages", "ssl", "auth", "authentication"].includes(dialog)) {
        Object.assign(task === "ftp" ? ftp : web, clone(draft));
      } else if (dialog === "user-new") {
        const password = main.querySelector('[name="password"]').value;
        const confirm = main.querySelector('[name="confirm"]').value;
        if (
          !draft.id?.trim() ||
          /[\\/\[\]:;|=,+*?<>]/.test(draft.id) ||
          ["administrator", "guest", user?.id?.toLowerCase()].includes(draft.id.toLowerCase())
        )
          return fail("사용자 이름이 비어 있거나 중복·금지 문자가 있습니다.", main);
        if (!password || password !== confirm)
          return fail("암호와 암호 확인을 같게 입력하세요.", main);
        if (draft.mustChange && (draft.cannotChange || draft.neverExpires))
          return fail(
            "다음 로그온 암호 변경과 변경 불가·기간 제한 없음은 함께 선택할 수 없습니다.",
            main,
          );
        user = {
          ...clone(draft),
          passwordMatches: password === "ICQAPass",
          groups: ["Users"],
          homeMode: "local",
        };
        node = "root";
      } else if (dialog === "user-properties") {
        if (draft.mustChange && (draft.cannotChange || draft.neverExpires))
          return fail(
            "다음 로그온 암호 변경과 변경 불가·기간 제한 없음은 함께 선택할 수 없습니다.",
            main,
          );
        user = clone(draft);
      }
      if (!apply) dialog = "";
      error = "";
      return true;
    }
    function handleClick(target, main) {
      const action = target.dataset.serverAction,
        value = target.dataset.serverValue;
      if (!action) return false;
      capture(main);
      if (action === "close-window") return "close";
      if (action === "cancel") {
        const site = task === "ftp" ? ftp : web;
        if (dialog === "unsaved") dialog = pendingDialog;
        else if (dialog === "messages" && JSON.stringify(draft) !== JSON.stringify(site)) {
          pendingDialog = dialog;
          dialog = "unsaved";
        } else {
          dialog = "";
          error = "";
        }
      } else if (action === "save-unsaved") {
        dialog = pendingDialog;
        return save(main);
      } else if (action === "discard") {
        dialog = "";
        pendingDialog = "";
      } else if (action === "node") {
        node = value;
        context = false;
      } else if (action === "scope-select") node = "scope";
      else if (action === "scope-new") open("scope-new", { configure: true, active: false });
      else if (action === "scope-properties" && scope) open("scope-properties", scope);
      else if (action === "scope-toggle" && scope) {
        scope.active = !scope.active;
        context = false;
      } else if (action === "reservation-new" && scope) open("reservation-new", { type: "both" });
      else if (action === "reservation-edit" && reservation) open("reservation-edit", reservation);
      else if (action === "task-ftp" || action === "task-web") {
        task = action.slice(5);
        node = "root";
      } else if (action === "site-new")
        open("site-new", {
          started: true,
          ssl: "require",
          access: "anonymous",
          rules: [],
          localDetail: true,
          hideBanner: false,
          variables: false,
          banner: "",
          welcome: "",
          exit: "",
          limit: "",
        });
      else if (action === "site-select" || action === "features") node = "features";
      else if (action === "feature-rules") node = "rules";
      else if (action.startsWith("feature-")) open(action.slice(8), task === "ftp" ? ftp : web);
      else if (action === "rule-allow" || action === "rule-deny")
        open("rule", { allow: action === "rule-allow" });
      else if (action === "rule-edit") {
        const rules = (task === "ftp" ? ftp : web)?.rules;
        if (rules?.[+value]) open("rule", { ...rules[+value], index: +value });
      } else if (action === "user-new") open("user-new", { mustChange: true });
      else if (action === "user-properties" && user) open("user-properties", user);
      else if (action === "tab") tab = value;
      else if (action === "group-find") draft.findGroups = true;
      else if (action === "group-search") draft.searched = true;
      else if (action === "group-add") {
        draft.groups = [
          ...new Set([...(draft.groups || []), draft.groupChoice || "Administrators"]),
        ];
        draft.findGroups = false;
      } else if (action === "group-remove") draft.groups = draft.groups.filter((g) => g !== value);
      else if (action === "back") step = step === 7 && !draft.configure ? 5 : Math.max(0, step - 1);
      else if (action === "apply") return save(main, true);
      else if (action === "dismiss") context = false;
      return true;
    }
    // name="id"는 HTMLFormElement.id를 가립니다. 속성으로 확인해야 기본 GET 전송을 막습니다.
    function handleSubmit(event, main) {
      if (event.target.getAttribute("id") !== "server-form") return false;
      event.preventDefault();
      return save(main);
    }
    function handleContextMenu(event) {
      if (!event.target.closest?.(".server-mmc nav, .server-content")) return false;
      event.preventDefault();
      const entry = event.target.closest?.("[data-server-action]");
      if (entry?.dataset.serverAction === "node") node = entry.dataset.serverValue;
      if (entry?.dataset.serverAction === "site-select") node = "features";
      context = true;
      return true;
    }
    function inspect() {
      const t = exercises.get(tool === "iis" ? task : tool);
      if (exercises.exam) {
        const site = task === "web" ? web : ftp;
        const checks =
          tool === "dhcp"
            ? [
                ["범위 이름", scope?.name === t.name],
                ["시작·끝 주소", scope?.start === t.start && scope?.end === t.end],
                ["서브넷 마스크", scope?.mask === t.mask],
                [
                  "제외 범위",
                  scope?.excludeStart === t.excludeStart && scope?.excludeEnd === t.excludeEnd,
                ],
                [
                  "임대 기간",
                  +scope?.days === 0 && +scope?.hours === +t.hours && +scope?.minutes === 0,
                ],
                ["라우터", scope?.gateway === t.gateway],
                ["DNS 순서", scope?.dns === t.dns && scope?.dns2 === t.dns2],
                ["범위 활성화", scope?.active],
              ]
            : [
                [
                  "이름·경로",
                  site?.name === t.name && site?.path?.toLowerCase() === t.path.toLowerCase(),
                ],
                ["IP·포트", site?.ip === t.ip && +site?.port === +t.port],
                ...(task === "web"
                  ? [
                      [
                        "허용 대역",
                        site?.rules?.length === 1 &&
                          site.rules[0].allow &&
                          site.rules[0].ip === t.ruleIp &&
                          +site.rules[0].prefix === 24,
                      ],
                      ["목록 외 요청 거부", site?.unlisted === "deny"],
                    ]
                  : [
                      ["데이터 채널 제한", +site?.timeout === +t.timeout],
                      ["소켓 풀링 해제", site?.pooling === "no"],
                      ["최대 동시 연결 수", +site?.maxConnections === +t.maxConnections],
                    ]),
              ];
        return checks.map(([label, ok]) => ({ label, ok: !!ok }));
      }
      const conditions =
        tool === "dhcp"
          ? [
              ["범위 이름·설명", scope?.name === t.name && scope?.description === t.description],
              ["분배 범위", scope?.start === t.start && scope?.end === t.end],
              [
                "제외 범위",
                scope?.excludeStart === t.excludeStart && scope?.excludeEnd === t.excludeEnd,
              ],
              [
                "임대 기간",
                +scope?.days === t.days && +scope?.hours === 0 && +scope?.minutes === 0,
              ],
              ["마스크 /길이", scope?.mask === t.mask && +scope?.prefix === t.prefix],
              ["게이트웨이", scope?.gateway === t.gateway],
              [
                "예약 이름·IP",
                reservation?.name === t.reservationName && reservation?.ip === t.reservationIp,
              ],
              [
                "예약 MAC·설명",
                reservation?.mac?.replace(/:/g, "-").toLowerCase() === t.mac &&
                  reservation?.description === t.reservationDescription,
              ],
              ["범위 활성화", scope?.active === true],
            ]
          : tool === "users"
            ? [
                ["ID·연습 암호", user?.id === t.id && user?.passwordMatches],
                [
                  "전체 이름·설명",
                  user?.fullName === t.fullName && user?.description === t.description,
                ],
                ["암호 변경 불가", user?.cannotChange && !user?.mustChange],
                ["암호 기간 제한 없음", user?.neverExpires],
                ["소속 그룹", user?.groups?.includes(t.group)],
                [
                  "로컬 경로",
                  user?.homeMode === "local" && user?.home?.toLowerCase() === t.home.toLowerCase(),
                ],
                ["계정 사용 가능", user && !user.disabled],
              ]
            : (() => {
                const site = task === "ftp" ? ftp : web;
                return [
                  [
                    "사이트 이름·경로",
                    site?.name === t.name && site?.path?.toLowerCase() === t.path.toLowerCase(),
                  ],
                  ["바인딩 IP·포트", site?.ip === t.ip && +site?.port === t.port],
                  ...(task === "ftp"
                    ? [
                        [
                          "익명 인증·읽기만",
                          site?.anonymous &&
                            !site?.basic &&
                            site?.access === "anonymous" &&
                            site?.read &&
                            !site?.write,
                        ],
                        [
                          "거부 IP /길이",
                          site?.rules?.some(
                            (r) => !r.allow && r.ip === t.ruleIp && +r.prefix === t.prefix,
                          ),
                        ],
                        ["최대 연결 수 메시지", site?.limit === t.limit],
                      ]
                    : [
                        ["호스트 이름", site?.host === t.host],
                        [
                          "허용 IP /길이",
                          site?.rules?.some(
                            (r) => r.allow && r.ip === t.ruleIp && +r.prefix === t.prefix,
                          ),
                        ],
                      ]),
                ];
              })();
      return conditions.map(([label, ok]) => ({ label, ok: !!ok }));
    }
    function selectExercise(id) {
      activate(["ftp", "web"].includes(id) ? "iis" : id);
      if (["ftp", "web"].includes(id)) task = id;
    }
    function clearCurrent() {
      if (tool === "dhcp") scope = reservation = null;
      else if (tool === "users") user = null;
      else if (task === "ftp") ftp = null;
      else web = null;
      dialog = "";
    }
    function reset() {
      scope = reservation = ftp = web = user = null;
      activate("dhcp");
      task = "ftp";
      draft = {};
    }
    return {
      activate,
      selectExercise,
      clearCurrent,
      exerciseId: () => (tool === "iis" ? task : tool),
      render,
      problem,
      handleClick,
      handleSubmit,
      handleContextMenu,
      inspect,
      reset,
    };
  }
  root.EmulatorServer = { create };
})(typeof window !== "undefined" ? window : globalThis);
