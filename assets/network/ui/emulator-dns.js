/* DNS MMC 트리·우클릭·새 영역 마법사·영역 속성 탭.
   wizard/properties 초안은 확인 시에만 적용합니다. 실제 DNS 동작은 수행하지 않습니다. */
(function (root) {
  "use strict";
  const clone = (value) => JSON.parse(JSON.stringify(value));
  const initialSoa = () => ({
    serial: "0",
    primary: "ICQAServer.",
    admin: "hostmaster.",
    refresh: "15",
    refreshUnit: "60",
    retry: "10",
    retryUnit: "60",
    expire: "1",
    expireUnit: "86400",
    minimum: "1",
    minimumUnit: "3600",
    ttlDays: "0",
    ttlHours: "1",
    ttlMinutes: "0",
    ttlSeconds: "0",
  });
  const initialProperties = () => ({
    paused: false,
    dynamic: "none",
    servers: ["ICQAServer."],
    wins: false,
    winsServers: [],
    transfer: false,
    transferMode: "servers",
    transferServers: [],
  });
  const fqdn = (value) =>
    /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9-]{2,63}\.?$/i.test(value);
  function create({ esc, engine }) {
    let zone = "",
      records = [],
      dialog = "",
      notice = "",
      selected = "forward",
      context = false,
      wizardStep = 0,
      wizard = {},
      propertyTab = "general",
      soa = initialSoa(),
      properties = initialProperties(),
      draftSoa = null,
      draftProperties = null;
    const titles = {
      general: "일반",
      soa: "SOA(권한 시작)",
      ns: "이름 서버",
      wins: "WINS",
      transfer: "영역 전송",
    };
    const button = (action, label, disabled = false) =>
      `<button type="button" data-dns-action="${action}" ${disabled ? "disabled" : ""}>${label}</button>`;
    const title = (text, action = "cancel") =>
      `<header class="emu-title"><span>${esc(text)}</span><button type="button" data-dns-action="${action}" aria-label="${esc(text)} 닫기">×</button></header>`;
    const input = (id, label, value = "", type = "text", readonly = false) =>
      `<label class="emu-field">${label}<input id="dns-${id}" type="${type}" value="${esc(value)}" maxlength="253" ${readonly ? "readonly" : ""} ${type === "number" ? 'min="0" max="2147483647"' : ""}></label>`;
    const check = (id, label, value) =>
      `<label class="win-check"><input id="dns-${id}" type="checkbox" ${value ? "checked" : ""}>${label}</label>`;
    function startWizard() {
      wizard = { name: "", type: "primary", file: "", dynamic: "none" };
      wizardStep = 0;
      dialog = "zone";
    }
    const steps = [
      "새 영역 마법사 시작",
      "영역 형식",
      "영역 이름",
      "영역 파일",
      "동적 업데이트",
      "새 영역 마법사 완료",
    ];
    function wizardBody() {
      if (wizardStep === 0)
        return "<h3>새 영역 마법사 시작</h3><p>이 마법사는 DNS 서버에 새 영역을 만드는 데 도움을 줍니다.</p><p>계속하려면 [다음]을 클릭하십시오.</p>";
      if (wizardStep === 1)
        return '<h3>영역 형식</h3><p>만들 영역의 형식을 선택하십시오.</p><label class="win-radio"><input type="radio" name="dns-zone-type" checked>주 영역(P)</label><label class="win-radio"><input type="radio" disabled>보조 영역(S) · 현재 문제 범위 밖</label><label class="win-radio"><input type="radio" disabled>스텁 영역(U) · 현재 문제 범위 밖</label>';
      if (wizardStep === 2)
        return `<h3>영역 이름</h3><p>영역 이름은 영역이 권한을 갖는 DNS 도메인의 이름입니다.</p>${input("zone", "영역 이름(Z)", wizard.name)}`;
      if (wizardStep === 3)
        return `<h3>영역 파일</h3><label class="win-radio"><input type="radio" checked>다음 이름으로 새 파일 만들기(C)</label>${input("zone-file", "파일 이름", wizard.file || wizard.name + ".dns")}<p>가상 파일 이름만 지정합니다. PC에 파일을 생성하지 않습니다.</p>`;
      if (wizardStep === 4)
        return `<h3>동적 업데이트</h3>${[
          ["none", "동적 업데이트 허용 안 함"],
          ["nonsecure", "보안되지 않은 및 보안 동적 업데이트 허용"],
        ]
          .map(
            ([id, label]) =>
              `<label class="win-radio"><input type="radio" name="dns-dynamic" value="${id}" ${wizard.dynamic === id ? "checked" : ""}>${label}</label>`,
          )
          .join("")}<p>Active Directory 통합 영역은 이 연습에서 구성하지 않습니다.</p>`;
      return `<h3>새 영역 마법사 완료</h3><p>영역 이름: ${esc(wizard.name)}</p><p>형식: 표준 주 영역</p><p>파일: ${esc(wizard.file || wizard.name + ".dns")}</p><p>[마침]을 클릭하면 영역이 생성됩니다.</p>`;
    }
    function captureWizard(main) {
      if (!main) return;
      if (wizardStep === 2) wizard.name = main.querySelector("#dns-zone")?.value.trim() || "";
      if (wizardStep === 3) wizard.file = main.querySelector("#dns-zone-file")?.value.trim() || "";
      if (wizardStep === 4)
        wizard.dynamic = main.querySelector('input[name="dns-dynamic"]:checked')?.value || "none";
    }
    function captureProperties(main) {
      if (!main) return;
      for (const key of Object.keys(draftSoa)) {
        const field = main.querySelector(`#dns-${key}`);
        if (field) draftSoa[key] = field.value.trim();
      }
      for (const key of ["wins", "transfer"]) {
        const field = main.querySelector(`#dns-${key}`);
        if (field) draftProperties[key] = field.checked;
      }
      const dynamic = main.querySelector("#dns-dynamic-setting");
      if (dynamic) draftProperties.dynamic = dynamic.value;
      const transfer = main.querySelector('input[name="dns-transfer-mode"]:checked');
      if (transfer) draftProperties.transferMode = transfer.value;
    }
    function propertyBody() {
      if (propertyTab === "general")
        return `<div class="dns-general-row"><span>상태:　${draftProperties.paused ? "일시 중지" : "실행 중"}</span>${button("pause", draftProperties.paused ? "다시 시작(U)" : "일시 중지(U)")}</div><p>종류:　주</p><p class="fine-print">복제:　Active Directory 통합 영역이 아님</p><hr>${input("zone-file-display", "영역 파일 이름(Z)", zone + ".dns", "text", true)}<label class="emu-field">동적 업데이트(N)<select id="dns-dynamic-setting"><option value="none" ${draftProperties.dynamic === "none" ? "selected" : ""}>없음</option><option value="nonsecure" ${draftProperties.dynamic === "nonsecure" ? "selected" : ""}>보안되지 않은 및 보안</option></select></label><p>보안되지 않은 동적 업데이트를 허용하면 신뢰할 수 없는 원본으로부터 업데이트를 받아들일 수 있습니다. 이 화면은 동작을 보내지 않는 연습입니다.</p>`;
      if (propertyTab === "soa")
        return `${input("serial", "일련번호(S)", draftSoa.serial, "number")}${input("primary", "주 서버(P)", draftSoa.primary)}${input("admin", "책임자(R)", draftSoa.admin)}${[
          ["refresh", "새로 고침 간격(E)"],
          ["retry", "다시 시도 간격(V)"],
          ["expire", "다음 날짜 이후에 만료(X)"],
          ["minimum", "최소(기본값) TTL(M)"],
        ]
          .map(
            ([key, label]) =>
              `<label class="dns-time-row"><span>${label}:</span><input id="dns-${key}" type="number" min="0" value="${esc(draftSoa[key])}"><select id="dns-${key}Unit" aria-label="${label} 단위">${[
                [1, "초"],
                [60, "분"],
                [3600, "시간"],
                [86400, "일"],
              ]
                .map(
                  ([value, text]) =>
                    `<option value="${value}" ${+draftSoa[key + "Unit"] === value ? "selected" : ""}>${text}</option>`,
                )
                .join("")}</select></label>`,
          )
          .join(
            "",
          )}<div class="dns-ttl-row"><span>이 레코드의 TTL(T):</span>${["Days", "Hours", "Minutes", "Seconds"].map((part, i) => `<input id="dns-ttl${part}" aria-label="TTL ${["일", "시간", "분", "초"][i]}" type="number" min="0" value="${esc(draftSoa["ttl" + part])}">`).join(":")}<small>(DDDD:HH:MM:SS)</small></div>`;
      if (propertyTab === "ns")
        return `<p>이 영역의 권한 있는 이름 서버</p><ul>${draftProperties.servers.map((name) => `<li>${esc(name)}</li>`).join("")}</ul>${input("server-name", "추가할 서버 FQDN")}${button("add-server", "추가(A)")}`;
      if (propertyTab === "wins")
        return `${check("wins", "WINS 정방향 조회 사용(U)", draftProperties.wins)}<p>WINS 서버 목록</p><ul>${draftProperties.winsServers.map((ip) => `<li>${esc(ip)}</li>`).join("")}</ul>${input("wins-ip", "WINS 서버 IP 주소")}${button("add-wins", "추가(A)")}<p>WINS 서비스나 실제 조회는 실행하지 않습니다.</p>`;
      return `${check("transfer", "영역 전송 허용(A)", draftProperties.transfer)}${[
        ["any", "모든 서버로"],
        ["servers", "이름 서버 탭에 나열된 서버로만"],
        ["list", "다음 서버로만"],
      ]
        .map(
          ([id, label]) =>
            `<label class="win-radio"><input type="radio" name="dns-transfer-mode" value="${id}" ${draftProperties.transferMode === id ? "checked" : ""}>${label}</label>`,
        )
        .join(
          "",
        )}<ul>${draftProperties.transferServers.map((ip) => `<li>${esc(ip)}</li>`).join("")}</ul>${input("transfer-ip", "서버 IP 주소")}${button("add-transfer", "추가(A)")}<p>허용 대상의 설정 연습이며 실제 영역 전송은 발생하지 않습니다.</p>`;
    }
    function form() {
      if (!dialog) return "";
      const heading =
        dialog === "zone"
          ? "새 영역 마법사"
          : dialog === "properties"
            ? zone + " 속성"
            : dialog === "a"
              ? "새 호스트"
              : "새 리소스 레코드";
      let body =
        dialog === "zone"
          ? wizardBody()
          : dialog === "properties"
            ? propertyBody()
            : dialog === "a"
              ? `${input("name", "이름(입력하지 않으면 부모 도메인 이름 사용)(N)")}<label class="emu-field">FQDN(정규화된 도메인 이름)<input id="dns-fqdn" value="${esc(zone)}" readonly></label>${input("ip", "IP 주소(P)")}${check("ptr", "연결된 PTR(포인터) 레코드 만들기(C) · 정방향만 검사", false)}`
              : `${input("name", "별칭 이름(입력하지 않으면 부모 도메인 사용)(S)")}<label class="emu-field">FQDN(정규화된 도메인 이름)<input id="dns-fqdn" value="${esc(zone)}" readonly></label>${input("target", "대상 호스트의 FQDN(정규화된 도메인 이름)(F)")}`;
      const tabs =
        dialog === "properties"
          ? `<div class="win-tabs dns-property-tabs" role="tablist">${Object.entries(titles)
              .map(
                ([id, label]) =>
                  `<button type="button" role="tab" aria-selected="${propertyTab === id}" data-dns-tab="${id}">${label}</button>`,
              )
              .join("")}</div>`
          : "";
      return `<section class="emu-modal dns-${dialog}" aria-label="${esc(heading)}">${title(heading)}${tabs}<form id="emu-dns-form"><div class="emu-modal-body">${body}<p id="dns-error" role="alert"></p></div><footer class="emu-dialog-actions">${dialog === "zone" ? `${button("wizard-back", "< 이전(B)", wizardStep === 0)}<button type="submit">${wizardStep === 5 ? "마침" : "다음(N) >"}</button>` : `<button type="submit">${dialog === "a" ? "호스트 추가(H)" : "확인"}</button>`}${button("cancel", "취소")}${dialog === "properties" ? button("apply-properties", "적용(A)") : ""}</footer></form></section>`;
    }
    function render() {
      return `<div class="emu-mmc">${title("DNS 관리자", "close")}<div class="emu-menubar">파일(F)　${button("menu", "동작(A)")}　보기(V)　도움말(H)</div><div class="emu-mmc-actions">${button("zone", "새 영역…")}${button("properties", "속성", !zone)}${button("a", "새 호스트(A)…", !zone)}${button("cname", "새 별칭(CNAME)…", !zone)}</div><div class="emu-mmc-content"><nav aria-label="DNS 트리"><div>▣ DNS</div><div>⊟ ICQAServer</div><button type="button" data-dns-node="forward" data-dns-select="forward" class="${selected === "forward" ? "is-selected" : ""}">⊟ 📁 정방향 조회 영역</button>${zone ? `<button type="button" data-dns-node="zone" data-dns-select="zone" class="${selected === "zone" ? "is-selected" : ""}">　▣ ${esc(zone)}</button>` : ""}<div>　📁 역방향 조회 영역</div><div>　📁 조건부 전달자</div></nav><div class="emu-records">${selected === "forward" ? (zone ? `<table><thead><tr><th>이름</th><th>종류</th><th>상태</th></tr></thead><tbody><tr><td><button type="button" data-dns-select="zone">▣ ${esc(zone)}</button></td><td>표준 주 영역</td><td>${properties.paused ? "일시 중지" : "실행 중"}</td></tr></tbody></table>` : '<div class="dns-add-area"><h3>ⓘ　새 영역 추가</h3><p>DNS 네임스페이스를 영역으로 분할할 수 있습니다.</p><p>왼쪽 정방향 조회 영역에서 마우스 오른쪽 버튼 → 새 영역을 선택하세요.</p></div>') : `<table><thead><tr><th>이름</th><th>종류</th><th>데이터</th></tr></thead><tbody><tr><td><button type="button" data-dns-action="soa">(상위 폴더와 같음)</button></td><td>SOA(권한 시작)</td><td>[${esc(soa.serial)}], ${esc(soa.primary)}</td></tr><tr><td>(상위 폴더와 같음)</td><td>NS(이름 서버)</td><td>${esc(properties.servers[0])}</td></tr>${records.map((r) => `<tr><td>${esc(r.name)}</td><td>${r.type}</td><td>${esc(r.value)}</td></tr>`).join("")}</tbody></table>`}<p role="status">${esc(notice)}</p></div></div>${context ? `<div class="dns-context" role="menu">${selected === "forward" ? button("zone", "새 영역(Z)…") : button("a", "새 호스트(A)…") + button("cname", "새 별칭(CNAME)…") + button("properties", "속성(R)")}${button("refresh", "새로 고침(F)")}${button("dismiss", "닫기")}</div>` : ""}${form()}</div>`;
    }
    function handleContextMenu(event) {
      const node = event.target.closest?.("[data-dns-node]");
      if (!node) return false;
      event.preventDefault();
      selected = node.dataset.dnsNode;
      context = true;
      return true;
    }
    function handleClick(target, main) {
      if (target.dataset.dnsSelect) {
        selected = target.dataset.dnsSelect;
        context = false;
        return true;
      }
      if (target.dataset.dnsTab) {
        captureProperties(main);
        propertyTab = target.dataset.dnsTab;
        return true;
      }
      const action = target.dataset.dnsAction;
      if (!action) return false;
      if (action === "close") {
        dialog = "";
        context = false;
        return "close";
      }
      if (action === "cancel") {
        dialog = "";
        draftSoa = null;
        draftProperties = null;
      } else if (action === "zone") startWizard();
      else if (action === "menu") {
        context = !context;
        return true;
      } else if (action === "dismiss" || action === "refresh") context = false;
      else if (action === "wizard-back") {
        captureWizard(main);
        wizardStep = Math.max(0, wizardStep - 1);
      } else if (action === "properties" || action === "soa") {
        if (!zone) return true;
        draftSoa = clone(soa);
        draftProperties = clone(properties);
        propertyTab = action === "soa" ? "soa" : "general";
        dialog = "properties";
      } else if (action === "pause") {
        captureProperties(main);
        draftProperties.paused = !draftProperties.paused;
      } else if (action === "apply-properties") return saveProperties(main, false);
      else if (["add-server", "add-wins", "add-transfer"].includes(action)) {
        captureProperties(main);
        const key =
          action === "add-server"
            ? "servers"
            : action === "add-wins"
              ? "winsServers"
              : "transferServers";
        const id =
          action === "add-server"
            ? "server-name"
            : action === "add-wins"
              ? "wins-ip"
              : "transfer-ip";
        const value = main.querySelector(`#dns-${id}`).value.trim();
        if (key === "servers" ? !fqdn(value) : !engine.validIp(value)) {
          main.querySelector("#dns-error").textContent = "서버 이름 또는 주소를 확인하세요.";
          return "error";
        }
        if (!draftProperties[key].includes(value)) draftProperties[key].push(value);
      } else if (["a", "cname"].includes(action) && zone) dialog = action;
      else return false;
      context = false;
      return true;
    }
    function saveProperties(main, close) {
      captureProperties(main);
      const numeric = Object.keys(draftSoa).filter((key) => !["primary", "admin"].includes(key));
      if (
        !/^[a-z0-9.-]+$/i.test(draftSoa.primary) ||
        !/^[a-z0-9.-]+$/i.test(draftSoa.admin) ||
        numeric.some((key) => !/^\d+$/.test(draftSoa[key]) || +draftSoa[key] > 2147483647) ||
        +draftSoa.ttlHours > 23 ||
        +draftSoa.ttlMinutes > 59 ||
        +draftSoa.ttlSeconds > 59
      ) {
        main.querySelector("#dns-error").textContent = "이름과 시간·일련번호를 확인하세요.";
        return "error";
      }
      soa = clone(draftSoa);
      properties = clone(draftProperties);
      notice = "영역 속성을 적용했습니다.";
      if (close) dialog = "";
      return "render";
    }
    function handleSubmit(event, main) {
      if (event.target.id !== "emu-dns-form") return false;
      event.preventDefault();
      const read = (key) => main.querySelector(`#dns-${key}`).value.trim();
      let error = "";
      if (dialog === "zone") {
        captureWizard(main);
        if (wizardStep === 2 && !fqdn(wizard.name))
          error = "icqa.or.kr처럼 올바른 영역 이름을 입력하세요.";
        else if (wizardStep === 2 && zone && zone !== wizard.name)
          error = "다른 영역을 만들려면 초기화 후 다시 시작하세요.";
        else if (wizardStep < 5) {
          wizardStep++;
          return "render";
        } else {
          zone = wizard.name.toLowerCase().replace(/\.$/, "");
          properties.dynamic = wizard.dynamic;
          selected = "forward";
          notice = "영역이 생성되었습니다. 트리에서 영역을 선택하세요.";
          dialog = "";
        }
      } else if (dialog === "properties") return saveProperties(main, true);
      else {
        const name = read("name"),
          value = read(dialog === "a" ? "ip" : "target");
        if (name && !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(name))
          error = "이름을 확인하세요.";
        else if (dialog === "a" && !engine.validIp(value)) error = "올바른 IPv4 주소를 입력하세요.";
        else if (dialog === "cname" && !fqdn(value))
          error = "대상은 www.icqa.or.kr처럼 FQDN으로 입력하세요.";
        else if (records.some((r) => r.name.toLowerCase() === name.toLowerCase()))
          error = "같은 이름의 레코드가 있습니다.";
        else {
          records.push({
            name,
            type: dialog === "a" ? "A" : "CNAME",
            value: value.replace(/\.$/, ""),
          });
          dialog = "";
          selected = "zone";
          notice = "레코드를 추가했습니다.";
        }
      }
      if (error) {
        main.querySelector("#dns-error").textContent = error;
        return "error";
      }
      return "render";
    }
    function handleInput(event, main) {
      if (event.target.id !== "dns-name") return false;
      const field = main.querySelector("#dns-fqdn");
      if (field)
        field.value = (event.target.value.trim() ? event.target.value.trim() + "." : "") + zone;
      return true;
    }
    function inspect() {
      return [
        { label: "정방향 영역 icqa.or.kr", ok: zone === "icqa.or.kr" },
        {
          label: "SOA · 서버·책임자·일련번호·시간",
          ok:
            soa.primary.replace(/\.$/, "") === "ns.icqa.or.kr" &&
            soa.admin.replace(/\.$/, "") === "admin.icqa.or.kr" &&
            +soa.serial === 10 &&
            +soa.refresh * +soa.refreshUnit === 900 &&
            +soa.retry * +soa.retryUnit === 600 &&
            +soa.expire * +soa.expireUnit === 86400 &&
            +soa.minimum * +soa.minimumUnit === 3600,
        },
        {
          label: "www A 192.168.100.20",
          ok: records.some(
            (r) => r.name === "www" && r.type === "A" && r.value === "192.168.100.20",
          ),
        },
        {
          label: "ftp CNAME www.icqa.or.kr",
          ok: records.some(
            (r) => r.name === "ftp" && r.type === "CNAME" && r.value === "www.icqa.or.kr",
          ),
        },
      ];
    }
    function reset() {
      zone = "";
      records = [];
      dialog = "";
      notice = "";
      selected = "forward";
      context = false;
      soa = initialSoa();
      properties = initialProperties();
      draftSoa = null;
      draftProperties = null;
    }
    return { render, handleClick, handleSubmit, handleInput, handleContextMenu, inspect, reset };
  }
  root.EmulatorDNS = { create };
})(typeof window !== "undefined" ? window : globalThis);
