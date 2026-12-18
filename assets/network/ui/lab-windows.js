/* Windows 연결 속성→IPv4/IPv6→고급 IP/DNS/WINS와 추가/편집 창.
   적용값/applied, 상위창/pending, 프로토콜/draft, 고급창/advanced를 분리해
   각 확인·취소 경계를 보존합니다. 실제 OS와 통신하지 않습니다. */
(function (root) {
  "use strict";
  const clone = (value) => JSON.parse(JSON.stringify(value));
  const defaults = () => ({
    ip: "",
    mask: "",
    gateway: "",
    dns: "",
    dns2: "",
    gateway2: "",
    ipMode: "auto",
    dnsMode: "auto",
    ip6: "",
    prefix6: "",
    gateway6: "",
    dns6: "",
    dns62: "",
    ip6Mode: "auto",
    dns6Mode: "auto",
    ipList: [],
    gateways: [],
    dnsList: [],
    ipList6: [],
    gateways6: [],
    dnsList6: [],
    wins: [],
    suffixes: [],
    validateExit: false,
    suffixMode: "parent",
    appendParent: true,
    registerDns: true,
    useSuffix: false,
    suffix: "",
    lmhosts: true,
    netbios: "default",
    autoMetric: true,
    metric: "",
    components: {},
  });
  const components = [
    ["client", "Microsoft Networks용 클라이언트"],
    ["qos", "QoS 패킷 스케줄러"],
    ["sharing", "Microsoft 네트워크용 파일 및 프린터 공유"],
    ["ipv6", "Internet Protocol Version 6 (TCP/IPv6)"],
    ["ipv4", "Internet Protocol Version 4 (TCP/IPv4)"],
    ["mapper", "Link-Layer Topology Discovery Mapper I/O Driver"],
    ["responder", "Link-Layer Topology Discovery Responder"],
  ];
  function valid6(value) {
    const scoped = value.split("%");
    if (scoped.length > 2 || (scoped.length === 2 && !/^[a-z0-9_.-]+$/i.test(scoped[1])))
      return false;
    const text = scoped[0];
    if (
      text.includes(":::") ||
      (text.startsWith(":") && !text.startsWith("::")) ||
      (text.endsWith(":") && !text.endsWith("::"))
    )
      return false;
    if (!/^[0-9a-f:]+$/i.test(text) || !text.includes(":")) return false;
    const double = text.split("::");
    if (double.length > 2) return false;
    const groups = text.split(":").filter(Boolean);
    return (
      groups.every((g) => /^[0-9a-f]{1,4}$/i.test(g)) &&
      (double.length === 2 ? groups.length < 8 : groups.length === 8)
    );
  }
  function create({ esc, engine, onApply }) {
    let stage = "connections",
      selected = "ipv4",
      protocol = "ipv4",
      applied = defaults(),
      pending = defaults(),
      draft = defaults(),
      advanced = null,
      advancedTab = "ip",
      entry = null,
      listIndex = -1,
      selectedList = "";
    const button = (action, label, disabled = false) =>
      `<button type="button" data-win-action="${action}" ${disabled ? "disabled" : ""}>${label}</button>`;
    const title = (text, action) =>
      `<header class="win-title"><span>▣ ${text}</span><button type="button" data-win-action="${action}" aria-label="${text} 닫기">×</button></header>`;
    function addressField(id, label, disabled = false, value = draft[id] || "") {
      const parts = value.split(".");
      return `<div class="win-address-row"><span>${label}:</span><div class="win-address" role="group" aria-label="${label}">${Array.from({ length: 4 }, (_, i) => `${i ? '<span aria-hidden="true">.</span>' : ""}<input id="lab-${id}-${i}" aria-label="${label} ${i + 1}번째 옥텟" inputmode="numeric" autocomplete="off" maxlength="3" value="${esc(parts[i] || "")}" ${disabled ? "disabled" : ""}>`).join("")}</div></div>`;
    }
    const textField = (id, label, value = "", disabled = false, type = "text") =>
      `<label class="win-text-row"><span>${label}:</span><input id="${id}" type="${type}" value="${esc(value)}" ${disabled ? "disabled" : ""}></label>`;
    const check = (id, label, value, disabled = false) =>
      `<label class="win-check"><input id="${id}" type="checkbox" ${value ? "checked" : ""} ${disabled ? "disabled" : ""}>${label}</label>`;
    function readAddress(main, id) {
      const nodes = Array.from({ length: 4 }, (_, i) => main?.querySelector(`#lab-${id}-${i}`));
      if (!nodes[0]) return draft[id] || "";
      const values = nodes.map((n) => n.value.trim());
      return values.every((v) => !v) ? "" : values.join(".");
    }
    function capture(main) {
      if (!main) return;
      const validate = main.querySelector("#win-validate-exit");
      if (validate) draft.validateExit = validate.checked;
      if (stage === "ipv4") {
        for (const id of ["ip", "mask", "gateway", "dns", "dns2"])
          draft[id] = readAddress(main, id);
        draft.ipMode = main.querySelector("#win-ip-manual")?.checked ? "manual" : "auto";
        draft.dnsMode = main.querySelector("#win-dns-manual")?.checked ? "manual" : "auto";
      } else if (stage === "ipv6") {
        for (const id of ["ip6", "prefix6", "gateway6", "dns6", "dns62"])
          draft[id] = main.querySelector(`#lab-${id}`)?.value.trim() || "";
        draft.ip6Mode = main.querySelector("#win-ip6-manual")?.checked ? "manual" : "auto";
        draft.dns6Mode = main.querySelector("#win-dns6-manual")?.checked ? "manual" : "auto";
      }
    }
    function captureAdvanced(main) {
      if (!main || !advanced) return;
      for (const [id, key] of [
        ["adv-auto-metric", "autoMetric"],
        ["adv-parent", "appendParent"],
        ["adv-register", "registerDns"],
        ["adv-use-suffix", "useSuffix"],
        ["adv-lmhosts", "lmhosts"],
      ]) {
        const node = main.querySelector(`#${id}`);
        if (node) advanced[key] = node.checked;
      }
      for (const [id, key] of [
        ["adv-metric", "metric"],
        ["adv-suffix", "suffix"],
      ]) {
        const node = main.querySelector(`#${id}`);
        if (node) advanced[key] = node.value;
      }
      const suffixMode = main.querySelector('input[name="win-suffix-mode"]:checked');
      if (suffixMode) advanced.suffixMode = suffixMode.value;
      const netbios = main.querySelector('input[name="win-netbios"]:checked');
      if (netbios) advanced.netbios = netbios.value;
    }
    function protocolView(v6) {
      const auto = (v6 ? draft.ip6Mode : draft.ipMode) === "auto",
        dnsAuto = (v6 ? draft.dns6Mode : draft.dnsMode) === "auto";
      return `<section class="win-dialog win-protocol" aria-label="${v6 ? "IPv6" : "IPv4"} 속성">${title(`Internet Protocol Version ${v6 ? "6 (TCP/IPv6)" : "4 (TCP/IPv4)"} 속성`, "cancel-ipv4")}<div class="win-tabs"><span class="is-active">일반</span></div><form id="${v6 ? "lab-ipv6-form" : "lab-windows-form"}" novalidate><div class="win-dialog-body"><p>네트워크에서 이 기능을 지원하면 자동으로 할당된 ${v6 ? "IPv6" : "IP"} 설정을 가져올 수 있습니다. 그렇지 않은 경우 네트워크 관리자에게 적절한 설정을 문의해야 합니다.</p><label class="win-radio"><input type="radio" name="win-${v6 ? "ip6" : "ip"}-mode" value="auto" ${auto ? "checked" : ""}>자동으로 ${v6 ? "IPv6" : "IP"} 주소 받기(O)</label><label class="win-radio"><input id="win-${v6 ? "ip6" : "ip"}-manual" type="radio" name="win-${v6 ? "ip6" : "ip"}-mode" value="manual" ${!auto ? "checked" : ""}>다음 ${v6 ? "IPv6" : "IP"} 주소 사용(S)</label><fieldset class="win-address-fields" ${auto ? "disabled" : ""}>${v6 ? textField("lab-ip6", "IPv6 주소", draft.ip6, auto) + textField("lab-prefix6", "서브넷 접두사 길이", draft.prefix6, auto, "number") + textField("lab-gateway6", "기본 게이트웨이", draft.gateway6, auto) : addressField("ip", "IP 주소", auto) + addressField("mask", "서브넷 마스크", auto) + addressField("gateway", "기본 게이트웨이", auto)}</fieldset><label class="win-radio"><input type="radio" name="win-${v6 ? "dns6" : "dns"}-mode" value="auto" ${dnsAuto ? "checked" : ""}>자동으로 DNS 서버 주소 받기(B)</label><label class="win-radio"><input id="win-${v6 ? "dns6" : "dns"}-manual" type="radio" name="win-${v6 ? "dns6" : "dns"}-mode" value="manual" ${!dnsAuto ? "checked" : ""}>다음 DNS 서버 주소 사용(E)</label><fieldset class="win-address-fields" ${dnsAuto ? "disabled" : ""}>${v6 ? textField("lab-dns6", "기본 설정 DNS 서버", draft.dns6, dnsAuto) + textField("lab-dns62", "보조 DNS 서버", draft.dns62, dnsAuto) : addressField("dns", "기본 설정 DNS 서버", dnsAuto) + addressField("dns2", "보조 DNS 서버", dnsAuto)}</fieldset><div class="win-general-bottom">${check("win-validate-exit", "끝날 때 설정 유효성 검사(L)", draft.validateExit, auto && dnsAuto)}${button("advanced", "고급(V)…")}</div><p id="win-error" role="alert"></p></div><footer class="win-actions"><button type="submit">확인</button>${button("cancel-ipv4", "취소")}</footer></form></section>`;
    }
    function listTable(kind, titleText, headers, rows, disabled = false) {
      const selectedIndex = selectedList === kind ? listIndex : -1;
      return `<fieldset class="win-list-field"><legend>${titleText}</legend><div class="win-listbox" role="listbox" aria-label="${titleText}">${headers ? `<div class="win-list-header">${headers.map((h) => `<span>${h}</span>`).join("")}</div>` : ""}${rows.length ? rows.map((row, i) => `<button type="button" class="${i === selectedIndex ? "is-selected" : ""}" data-win-list-index="${i}" data-win-list-kind="${kind}" role="option" aria-selected="${i === selectedIndex}" ${disabled ? "disabled" : ""}>${(Array.isArray(row) ? row : [row]).map((value) => `<span>${esc(value)}</span>`).join("")}</button>`).join("") : kind === "ips" ? '<div class="win-list-placeholder">DHCP 사용</div>' : kind === "gateways" && (protocol === "ipv6" ? draft.ip6Mode : draft.ipMode) === "auto" ? `<div class="win-list-placeholder">${protocol === "ipv6" ? "::" : "0.0.0.0"}　자동</div>` : ""}</div><div class="win-list-actions">${button(`add-${kind}`, "추가(A)…", disabled || (kind === "ips" && (protocol === "ipv6" ? draft.ip6Mode : draft.ipMode) === "auto"))}${button(`edit-${kind}`, "편집(E)…", disabled || selectedIndex < 0)}${button(`remove-${kind}`, "제거(V)", disabled || selectedIndex < 0)}${["dns", "wins", "suffixes"].includes(kind) ? button(`up-${kind}`, "↑", disabled || selectedIndex <= 0) + button(`down-${kind}`, "↓", disabled || selectedIndex < 0 || selectedIndex >= rows.length - 1) : ""}</div></fieldset>`;
    }
    function advancedView() {
      let body;
      if (advancedTab === "ip")
        body =
          listTable(
            "ips",
            "IP 주소(R)",
            ["IP 주소", "서브넷 접두사 길이"],
            collection("ips").map((v) => [v.address, v.mask]),
          ) +
          listTable(
            "gateways",
            "기본 게이트웨이(F)",
            ["게이트웨이", "메트릭"],
            collection("gateways").map((v) => [v.address, v.metric || "자동"]),
          ) +
          `<fieldset class="win-list-field">${check("adv-auto-metric", "자동 메트릭(U)", advanced.autoMetric)}${textField("adv-metric", "인터페이스 메트릭(N)", advanced.metric, advanced.autoMetric, "number")}</fieldset>`;
      if (advancedTab === "dns")
        body =
          listTable("dns", "DNS 서버 주소 (사용순으로)(N)", null, collection("dns")) +
          `<p>다음 설정은 TCP/IP를 사용하는 모든 연결에 적용됩니다. 정적 이름 확인 방법</p><label class="win-radio"><input type="radio" name="win-suffix-mode" value="parent" ${advanced.suffixMode === "parent" ? "checked" : ""}>주 DNS 접미사 및 연결별 DNS 접미사 추가(P)</label>${check("adv-parent", "주 DNS 접미사의 부모 접미사 추가(X)", advanced.appendParent, advanced.suffixMode !== "parent")}<label class="win-radio"><input type="radio" name="win-suffix-mode" value="custom" ${advanced.suffixMode === "custom" ? "checked" : ""}>다음 DNS 접미사 추가(순서대로)(H)</label>${listTable("suffixes", "DNS 접미사", null, advanced.suffixes, advanced.suffixMode !== "custom")}${textField("adv-suffix", "이 연결의 DNS 접미사(S)", advanced.suffix)}${check("adv-register", "DNS에 이 연결의 주소를 등록(R)", advanced.registerDns)}${check("adv-use-suffix", "DNS 등록에 이 연결의 DNS 접미사 사용(U)", advanced.useSuffix, !advanced.registerDns)}`;
      if (advancedTab === "wins")
        body =
          listTable("wins", "WINS 주소 (사용순으로)(W)", null, advanced.wins) +
          `<p>LMHOSTS 조회를 사용하도록 설정하면 TCP/IP를 사용하는 모든 연결에 적용됩니다.</p>${check("adv-lmhosts", "LMHOSTS 조회 가능(L)", advanced.lmhosts)}${button("import-lmhosts", "LMHOSTS 가져오기(M)…", true)}<fieldset class="win-list-field"><legend>NetBIOS 설정</legend>${[
            [
              "default",
              "기본값(F): DHCP 서버의 NetBIOS 설정을 사용합니다. 고정 IP 주소를 사용하거나 DHCP 서버에서 NetBIOS 설정을 제공하지 않을 경우 아래에서 NetBIOS over TCP/IP 사용을 선택하십시오.",
            ],
            ["enabled", "NetBIOS over TCP/IP 사용(N)"],
            ["disabled", "NetBIOS over TCP/IP 사용 안 함(S)"],
          ]
            .map(
              ([value, label]) =>
                `<label class="win-radio"><input type="radio" name="win-netbios" value="${value}" ${advanced.netbios === value ? "checked" : ""}>${label}</label>`,
            )
            .join("")}</fieldset>`;
      return `<section class="win-dialog win-advanced-dialog" aria-label="고급 TCP/IP 설정"><div ${entry ? "inert" : ""}>${title("고급 TCP/IP 설정", "advanced-cancel")}<div class="win-tabs" role="tablist">${[["ip", "IP 설정"], ["dns", "DNS"], ...(protocol === "ipv6" ? [] : [["wins", "WINS"]])].map(([id, label]) => `<button type="button" role="tab" aria-selected="${advancedTab === id}" data-win-tab="${id}">${label}</button>`).join("")}</div><div class="win-dialog-body">${body}<p id="win-error" role="alert"></p></div><footer class="win-actions">${button("advanced-ok", "확인")}${button("advanced-cancel", "취소")}</footer></div>${entry ? entryView() : ""}</section>`;
    }
    function entryView() {
      const names = {
        ips: "TCP/IP 주소",
        gateways: "TCP/IP 게이트웨이 주소",
        dns: "TCP/IP DNS 서버",
        wins: "TCP/IP WINS 서버",
        suffixes: "DNS 접미사",
      };
      const value = entry.value;
      return `<section class="win-entry-dialog" aria-label="${names[entry.kind]}">${title(names[entry.kind], "entry-cancel")}<form id="win-entry-form"><div class="win-dialog-body">${entry.kind === "ips" ? (protocol === "ipv6" ? textField("entry-address6", "IPv6 주소", value.address) + textField("entry-prefix6", "서브넷 접두사 길이", value.mask, false, "number") : addressField("entry-address", "IP 주소", false, value.address) + addressField("entry-mask", "서브넷 마스크", false, value.mask)) : entry.kind === "suffixes" ? textField("entry-value", "도메인 접미사", value) : protocol === "ipv6" ? textField("entry-address6", entry.kind === "gateways" ? "기본 게이트웨이" : "서버 주소", typeof value === "string" ? value : value.address) : addressField("entry-address", entry.kind === "gateways" ? "기본 게이트웨이" : "서버 주소", false, typeof value === "string" ? value : value.address)}${entry.kind === "gateways" ? `${check("entry-auto-metric", "자동 메트릭(U)", !value.metric)}${textField("entry-metric", "인터페이스 메트릭(M)", value.metric || "", !value.metric, "number")}` : ""}<p id="win-entry-error" role="alert"></p></div><footer class="win-actions"><button type="submit">${entry.index < 0 ? "추가(A)" : "확인"}</button>${button("entry-cancel", "취소")}</footer></form></section>`;
    }
    function render() {
      if(stage==="status"||stage==="configure"){
      const status=stage==="status";
      const heading=status?"로컬 영역 연결 상태":"네트워크 어댑터 구성";
      return `<section class="win-dialog">${title(heading,"adapter-back")}<div class="win-dialog-body">${status?
        `<h3>연결 정보</h3><p>IPv4 주소　${esc(applied.ip||"자동")}</p><p>서브넷 마스크　${esc(applied.mask||"자동")}</p><p>기본 게이트웨이　${esc(applied.gateway||"—")}</p><p>DNS　${esc(applied.dns||"자동")}</p><p>속도 및 이중 모드　${esc(applied.speed||"자동 협상")}</p>`:
        `<h3>Realtek PCIe FE Family Controller</h3><label>속도 및 이중 모드<select id="nic-speed">${["자동 협상","10 Mbps 반이중","10 Mbps 전이중","100 Mbps 반이중","100 Mbps 전이중"].map(speed=>`<option ${pending.speed===speed?"selected":""}>${speed}</option>`).join("")}</select></label><p><label><input type="checkbox" id="nic-power" ${pending.power?"checked":""}>전원을 절약하기 위해 이 장치를 끌 수 있음</label></p>`}</div><footer class="win-actions">${status?button("properties","속성"):button("nic-ok","확인")}${button("adapter-back",status?"닫기":"취소")}</footer></section>`;
    }
    if (stage === "connections")
        return `<div class="win-workspace"><div class="win-explorer-bar">제어판 › 네트워크 및 인터넷 › 네트워크 연결</div><h3>네트워크 연결</h3><button type="button" class="win-adapter-tile" data-win-action="properties"><span class="win-network-icon">▣</span><span><strong>로컬 영역 연결</strong><small>Realtek PCIe FE Family Controller · 연습</small></span></button>${button("status","상태 보기")}${button("properties", "이 연결의 속성 보기")}</div>`;
      if (stage === "adapter")
        return `<section class="win-dialog" aria-label="로컬 영역 연결 속성">${title("로컬 영역 연결 속성", "cancel")}<div class="win-tabs"><span class="is-active">네트워킹</span></div><div class="win-dialog-body"><p>연결에 사용할 장치:</p><div class="win-device">▣ Realtek PCIe FE Family Controller</div><div class="win-device-actions">${button("configure", "구성(C)…")}</div><p>이 연결에 다음 항목 사용(O):</p><div class="win-components">${components.map(([id, label]) => `<div class="win-component-row"><input type="checkbox" data-win-binding="${id}" aria-label="${label} 사용" ${pending.components[id] !== false ? "checked" : ""}><button type="button" class="${selected === id ? "is-selected" : ""}" data-win-component="${id}" aria-pressed="${selected === id}">${label}</button></div>`).join("")}</div><div class="win-actions">${button("component-info", "설치(N)…")}${button("component-info", "제거(U)", true)}${button("ipv4", "속성(R)", !["ipv4", "ipv6"].includes(selected))}</div><fieldset class="win-component-description"><legend>설명</legend>${selected === "ipv4" ? "전송 컨트롤 프로토콜/인터넷 프로토콜. 기본적인 광역 네트워크 프로토콜로, 다양한 네트워크에서 통신을 제공합니다." : selected === "ipv6" ? "Internet Protocol Version 6. 128비트 주소와 서브넷 접두사를 사용합니다." : "선택한 네트워크 구성 요소입니다. 이 연습은 IPv4·IPv6 속성과 고급 TCP/IP 설정을 다룹니다."}</fieldset><p id="win-info" role="status"></p></div><footer class="win-actions">${button("commit-close", "확인")}${button("cancel", "취소")}${button("apply", "적용(A)")}</footer></section>`;
      if (stage === "advanced") return advancedView();
      return protocolView(stage === "ipv6");
    }
    function syncAdvanced() {
      if (protocol === "ipv6") {
        advanced.ipList6 =
          draft.ip6Mode === "manual"
            ? [{ address: draft.ip6, mask: draft.prefix6 }, ...draft.ipList6.slice(1)]
            : [];
        advanced.gateways6 = [draft.gateway6, ...draft.gateways6.slice(1).map((v) => v.address)]
          .filter(Boolean)
          .map((address) => ({ address, metric: "" }));
        advanced.dnsList6 = [draft.dns6, draft.dns62, ...draft.dnsList6.slice(2)].filter(Boolean);
        return;
      }
      advanced.ipList =
        draft.ipMode === "manual"
          ? [{ address: draft.ip, mask: draft.mask }, ...draft.ipList.slice(1)]
          : [];
      advanced.gateways = [draft.gateway, ...draft.gateways.slice(1).map((v) => v.address)]
        .filter(Boolean)
        .map((address, i) => ({ address, metric: draft.gateways[i]?.metric || "" }));
      advanced.dnsList = [draft.dns, draft.dns2, ...draft.dnsList.slice(2)].filter(Boolean);
    }
    function collection(kind) {
      const key = {
        ips: "ipList",
        gateways: "gateways",
        dns: "dnsList",
        wins: "wins",
        suffixes: "suffixes",
      }[kind];
      return advanced[
        key + (protocol === "ipv6" && ["ips", "gateways", "dns"].includes(kind) ? "6" : "")
      ];
    }
    function handleClick(target, main) {
      if (target.dataset.winComponent) {
        selected = target.dataset.winComponent;
        return true;
      }
      if (target.dataset.winTab) {
        captureAdvanced(main);
        advancedTab = target.dataset.winTab;
        listIndex = -1;
        return true;
      }
      if (target.dataset.winListIndex !== undefined) {
        selectedList = target.dataset.winListKind;
        listIndex = +target.dataset.winListIndex;
        return true;
      }
      const action = target.dataset.winAction;
      if (!action) return false;
      if(action==="configure"||action==="status")stage=action;
      else if(action==="adapter-back")stage=stage==="status"?"connections":"adapter";
      else if(action==="nic-ok"){pending.speed=main.querySelector("#nic-speed").value;pending.power=main.querySelector("#nic-power").checked;stage="adapter";}
      else if (action === "properties") {
        stage = "adapter";
        pending = clone(applied);
        selected = "ipv4";
      } else if (action === "ipv4") {
        if (!["ipv4", "ipv6"].includes(selected)) return true;
        protocol = selected;
        stage = selected;
        draft = clone(pending);
      } else if (action === "cancel-ipv4") {
        draft = clone(pending);
        stage = "adapter";
      } else if (action === "cancel") {
        pending = clone(applied);
        draft = clone(applied);
        stage = "connections";
      } else if (action === "apply" || action === "commit-close") {
        applied = clone(pending);
        onApply(clone(applied));
        if (action === "commit-close") stage = "connections";
      } else if (action === "advanced") {
        capture(main);
        advanced = clone(draft);
        syncAdvanced();
        stage = "advanced";
        advancedTab = "ip";
        listIndex = -1;
      } else if (action === "advanced-cancel") {
        stage = protocol;
        entry = null;
        advanced = null;
      } else if (action === "advanced-ok") {
        captureAdvanced(main);
        if (!advanced.autoMetric && (!/^\d+$/.test(advanced.metric) || +advanced.metric < 1)) {
          if (main)
            main.querySelector("#win-error").textContent =
              "인터페이스 메트릭은 1 이상의 숫자로 입력하세요.";
          return "error";
        }
        draft = clone(advanced);
        if (protocol === "ipv6") {
          draft.ip6 = draft.ipList6[0]?.address || "";
          draft.prefix6 = draft.ipList6[0]?.mask || "";
          draft.gateway6 = draft.gateways6[0]?.address || "";
          draft.dns6 = draft.dnsList6[0] || "";
          draft.dns62 = draft.dnsList6[1] || "";
          if (draft.dnsList6.length) draft.dns6Mode = "manual";
        } else {
          draft.ip = draft.ipList[0]?.address || "";
          draft.mask = draft.ipList[0]?.mask || "";
          draft.gateway = draft.gateways[0]?.address || "";
          draft.gateway2 = draft.gateways[1]?.address || "";
          draft.dns = draft.dnsList[0] || "";
          draft.dns2 = draft.dnsList[1] || "";
          if (draft.dnsList.length) draft.dnsMode = "manual";
        }
        stage = protocol;
        entry = null;
        advanced = null;
      } else if (action === "entry-cancel") entry = null;
      else if (/^(add|edit|remove|up|down)-/.test(action)) {
        captureAdvanced(main);
        const [operation, kind] = action.split("-");
        const values = collection(kind);
        if (!values) return true;
        if (operation === "add" || operation === "edit") {
          if (operation === "edit" && !values[listIndex]) return true;
          entry = {
            kind,
            index: operation === "add" ? -1 : listIndex,
            value: clone(
              operation === "add"
                ? kind === "ips"
                  ? { address: "", mask: "" }
                  : kind === "gateways"
                    ? { address: "", metric: "" }
                    : ""
                : values[listIndex],
            ),
          };
        } else if (operation === "remove" && listIndex >= 0) {
          values.splice(listIndex, 1);
          listIndex = -1;
        } else {
          const next = listIndex + (operation === "up" ? -1 : 1);
          if (listIndex >= 0 && next >= 0 && next < values.length) {
            [values[listIndex], values[next]] = [values[next], values[listIndex]];
            listIndex = next;
          }
        }
      } else if (action === "component-info") {
        const node = main?.querySelector("#win-info");
        if (node)
          node.textContent =
            "구성 요소 설치·제거는 이 실습 범위에 포함되지 않습니다. IPv4 또는 IPv6를 선택해 속성을 여세요.";
        return "notice";
      } else return false;
      return true;
    }
    function handleChange(event, main) {
      if (event.target.dataset?.winBinding) {
        pending.components[event.target.dataset.winBinding] = event.target.checked;
        return true;
      }
      if (stage === "advanced") {
        if (entry && event.target.id !== "entry-auto-metric") return "notice";
        if (event.target.id === "entry-auto-metric") {
          const field = main.querySelector("#entry-metric");
          field.disabled = event.target.checked;
          return "notice";
        }
        captureAdvanced(main);
        return ["adv-auto-metric", "adv-register"].includes(event.target.id) ||
          event.target.name === "win-suffix-mode"
          ? true
          : "notice";
      }
      if (event.target.id === "win-validate-exit") {
        capture(main);
        return "notice";
      }
      if (
        ["ipv4", "ipv6"].includes(stage) &&
        ["win-ip-mode", "win-dns-mode", "win-ip6-mode", "win-dns6-mode"].includes(event.target.name)
      ) {
        capture(main);
        return true;
      }
      return false;
    }
    function handleSubmit(event, main) {
      if (event.target.id === "win-entry-form" && entry) {
        event.preventDefault();
        const kind = entry.kind,
          values = collection(kind);
        let value,
          error = "";
        if (kind === "suffixes") {
          value = main.querySelector("#entry-value").value.trim();
          if (!/^[a-z0-9.-]+$/i.test(value) || !value.includes("."))
            error = "도메인 접미사를 확인하세요.";
        } else {
          const address =
            protocol === "ipv6"
              ? main.querySelector("#entry-address6").value.trim()
              : readAddress(main, "entry-address");
          if (!(protocol === "ipv6" ? valid6(address) : engine.validIp(address)))
            error = "올바른 IP 주소를 입력하세요.";
          value =
            kind === "ips"
              ? {
                  address,
                  mask:
                    protocol === "ipv6"
                      ? main.querySelector("#entry-prefix6").value.trim()
                      : readAddress(main, "entry-mask"),
                }
              : kind === "gateways"
                ? {
                    address,
                    metric: main.querySelector("#entry-auto-metric").checked
                      ? ""
                      : main.querySelector("#entry-metric").value.trim(),
                  }
                : address;
          if (
            kind === "ips" &&
            (protocol === "ipv6"
              ? !/^\d+$/.test(value.mask) || +value.mask > 128
              : engine.addressIssue(address, value.mask))
          )
            error = "IP 주소와 연속된 서브넷 마스크를 확인하세요.";
          if (
            kind === "gateways" &&
            !main.querySelector("#entry-auto-metric").checked &&
            (!/^\d+$/.test(value.metric) || +value.metric < 1)
          )
            error = "수동 메트릭은 1 이상의 숫자로 입력하세요.";
        }
        if (
          values.some(
            (item, i) =>
              i !== entry.index &&
              (typeof item === "string" ? item : item.address) ===
                (typeof value === "string" ? value : value.address),
          )
        )
          error = "이미 추가한 주소입니다.";
        if (error) {
          main.querySelector("#win-entry-error").textContent = error;
          return "error";
        }
        if (entry.index < 0) values.push(value);
        else values[entry.index] = value;
        entry = null;
        listIndex = -1;
        return "render";
      }
      if (
        !["lab-windows-form", "lab-ipv6-form"].includes(event.target.id) ||
        !["ipv4", "ipv6"].includes(stage)
      )
        return null;
      event.preventDefault();
      capture(main);
      let valid;
      if (stage === "ipv4")
        valid =
          (draft.ipMode === "auto" ||
            (!engine.addressIssue(draft.ip, draft.mask) &&
              (!draft.gateway || engine.validIp(draft.gateway)))) &&
          (draft.dnsMode === "auto" ||
            [draft.dns, draft.dns2].every((value) => !value || engine.validIp(value)));
      else
        valid =
          (draft.ip6Mode === "auto" ||
            (valid6(draft.ip6) &&
              /^\d+$/.test(draft.prefix6) &&
              +draft.prefix6 <= 128 &&
              (!draft.gateway6 || valid6(draft.gateway6)))) &&
          (draft.dns6Mode === "auto" ||
            [draft.dns6, draft.dns62].every((value) => !value || valid6(value)));
      if (!valid) {
        main.querySelector("#win-error").textContent =
          stage === "ipv6"
            ? "IPv6 주소와 0~128 접두사 길이를 확인하세요."
            : "IP·서브넷 마스크·게이트웨이·DNS를 확인하세요. 네트워크/브로드캐스트 주소는 일반 호스트 주소로 쓸 수 없습니다.";
        return "error";
      }
      pending = clone(draft);
      stage = "adapter";
      return "render";
    }
    function reset() {
      stage = "connections";
      selected = "ipv4";
      protocol = "ipv4";
      applied = defaults();
      pending = defaults();
      draft = defaults();
      advanced = null;
      entry = null;
    }
    return { render, handleClick, handleChange, handleSubmit, reset };
  }
  root.LabWindows = { create };
  if (typeof module !== "undefined" && module.exports) module.exports = root.LabWindows;
})(typeof window !== "undefined" ? window : globalThis);
