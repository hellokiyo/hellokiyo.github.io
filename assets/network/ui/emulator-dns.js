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
  const zoneTypes={primary:"표준 주 영역", secondary:"표준 보조 영역",stub:"스텁 영역"};
  const initialProperties = () => ({
    type:"primary",master:"",file:"",
    paused: false,
    aging: { enabled: false, noRefresh: "7", refresh: "7" },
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
  function create({
    esc,
    engine,
    getTarget = () => ({
      zone: "icqa.or.kr",
      primary: "ns.icqa.or.kr",
      admin: "admin.icqa.or.kr",
      serial: 10,
      refresh: 900,
      retry: 600,
      expire: 86400,
      minimum: 3600,
      address: "192.168.100.20",
    }),
  }) {
    let subdialog = null,
      mainHelp = false,
      minimized = false,
      maximized = false;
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
      `<header class="emu-title"><span>${esc(text)}</span><div class="dns-window-controls">${action === "close" ? `<button type="button" data-dns-action="minimize" aria-label="DNS 관리자 ${minimized ? "복원" : "최소화"}">${minimized ? "▣" : "―"}</button><button type="button" data-dns-action="maximize" aria-label="DNS 관리자 ${maximized ? "이전 크기로" : "최대화"}">${maximized ? "❐" : "□"}</button>` : ""}<button type="button" data-dns-action="${action}" aria-label="${esc(text)} 닫기">×</button></div></header>`;
    const input = (id, label, value = "", type = "text", readonly = false) =>
      `<label class="emu-field">${label}<input id="dns-${id}" type="${type}" value="${esc(value)}" maxlength="253" ${readonly ? "readonly" : ""} ${type === "number" ? 'min="0" max="2147483647"' : ""}></label>`;
    const check = (id, label, value) =>
      `<label class="win-check"><input id="dns-${id}" type="checkbox" ${value ? "checked" : ""}>${label}</label>`;
    function startWizard() {
      wizard = { name: "", type: "primary", file: "", dynamic: "none" };
      wizardStep = 0;
      subdialog = null;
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
        return "<h3>영역 형식</h3>"+Object.entries(zoneTypes).map(([type,label])=>`<label class="win-radio"><input type="radio" name="dns-zone-type" value="${type}" ${wizard.type===type?"checked":""}>${label}</label>`).join("");
      if (wizardStep === 2)
        return `<h3>영역 이름</h3><p>영역 이름은 영역이 권한을 갖는 DNS 도메인의 이름입니다.</p>${input("zone", "영역 이름(Z)", wizard.name)}`;
      if (wizardStep === 3)
        return `<h3>영역 파일</h3><label class="win-radio"><input type="radio" checked>다음 이름으로 새 파일 만들기(C)</label>${input("zone-file", "파일 이름", wizard.file || wizard.name + ".dns")}<p>가상 파일 이름만 지정합니다. PC에 파일을 생성하지 않습니다.</p>`;
      if(wizardStep===4 && wizard.type!=="primary")return "<h3>마스터 DNS 서버</h3>"+input("master","주 서버 IPv4 주소",wizard.master);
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
      return `<h3>새 영역 마법사 완료</h3><p>영역 이름: ${esc(wizard.name)}</p><p>형식: ${zoneTypes[wizard.type]}</p><p>파일: ${esc(wizard.file || wizard.name + ".dns")}</p><p>[마침]을 클릭하면 영역이 생성됩니다.</p>`;
    }
    function captureWizard(main) {
      if (!main) return;
      if(wizardStep===1)wizard.type=main.querySelector('input[name="dns-zone-type"]:checked')?.value||"primary";
      if(wizardStep===4 && wizard.type!=="primary")wizard.master=main.querySelector("#dns-master")?.value.trim();
      if (wizardStep === 2) wizard.name = main.querySelector("#dns-zone")?.value.trim() || "";
      if (wizardStep === 3) wizard.file = main.querySelector("#dns-zone-file")?.value.trim() || "";
      if (wizardStep === 4)
        wizard.dynamic = main.querySelector('input[name="dns-dynamic"]:checked')?.value || "none";
    }
    function captureProperties(main) {
      if(propertyTab==="general"&&draftProperties){
        draftProperties.type=main.querySelector("#dns-kind")?.value||draftProperties.type;
        draftProperties.master=main.querySelector("#dns-master")?.value.trim()||"";
      }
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
        return `<div class="dns-general-row"><span>상태:　${draftProperties.paused ? "일시 중지" : "실행 중"}</span>${button("pause", draftProperties.paused ? "다시 시작(U)" : "일시 중지(U)")}</div><div class="dns-general-row"><label>종류 <select id="dns-kind">${Object.entries(zoneTypes).map(([id,name])=>`<option value="${id}" ${id===draftProperties.type?"selected":""}>${name}</option>`).join("")}</select></label></div><div class="dns-general-row"><span>복제:　Active Directory 통합 영역이 아님</span>${button("change-replication", "변경(H)…", true)}</div><hr>${input("zone-file-display", "영역 파일 이름(Z)", draftProperties.file,"text",true)}${input("master","마스터 서버 (보조·스텁)",draftProperties.master)}<label class="emu-field">동적 업데이트(N)<select id="dns-dynamic-setting"><option value="none" ${draftProperties.dynamic === "none" ? "selected" : ""}>없음</option><option value="nonsecure" ${draftProperties.dynamic === "nonsecure" ? "selected" : ""}>보안되지 않은 및 보안</option></select></label><p>보안되지 않은 동적 업데이트를 허용하면 신뢰할 수 없는 원본으로부터 업데이트를 받아들일 수 있습니다. 이 화면은 동작을 보내지 않는 연습입니다.</p><div class="dns-general-row"><span>에이징/청소 속성을 설정하려면 [에이징]을 클릭하십시오.</span>${button("aging", "에이징(G)…")}</div>`;
      if (propertyTab === "soa")
        return `<div class="dns-edit-row">${input("serial", "일련번호(S)", draftSoa.serial, "number")}${button("increment", "증가(N)")}</div><div class="dns-edit-row">${input("primary", "주 서버(P)", draftSoa.primary)}${button("lookup-primary", "찾아보기(B)…")}</div><div class="dns-edit-row">${input("admin", "책임자(R)", draftSoa.admin)}${button("lookup-admin", "찾아보기(O)…")}</div>${[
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
    const recordTypes={
      a:["새 호스트(A)…","IPv4 주소"],aaaa:["새 호스트(AAAA)…","IPv6 주소"],
      cname:["새 별칭(CNAME)…","대상 호스트 FQDN"],mx:["새 메일 교환기(MX)…","메일 서버 FQDN"],
      txt:["새 텍스트(TXT)…","텍스트"],srv:["새 서비스 위치(SRV)…","대상 호스트 FQDN"],
      ptr:["새 포인터(PTR)…","호스트 FQDN"],forwarder:["새 조건부 전달자…","전달할 DNS 서버 IPv4"]
    };
    let editing=-1, recordMenu=-1;
    const collection=()=>selected==="reverse"?"ptr":selected==="conditional"?"forwarder":"zone";
    function recordForm(){
      const record=records[editing]||{};
      const nameLabel=dialog==="ptr"?"호스트 IPv4 주소":dialog==="srv"?"서비스와 프로토콜 (예: _sip._tcp)":dialog==="forwarder"?"DNS 도메인":"이름 (비우면 부모 영역)";
      const host=["a","aaaa"].includes(dialog);
      return input("name",nameLabel,record.name)+
        (collection()==="zone"?input("fqdn","정규화된 도메인 이름", [record.name,zone].filter(Boolean).join("."),"text",true):"")+
        input(host?"ip":"target",recordTypes[dialog][1],record.value)+
        (["mx","srv"].includes(dialog)?input("priority","우선 순위",record.priority??"10","number"):"")+
        (dialog==="srv"?input("weight","가중치",record.weight??"0","number")+input("port","포트",record.port??"","number"):"")+
        (dialog==="a"?check("ptr","연결된 PTR 레코드 만들기",record.ptr):"");
    }
    function saveRecord(main,read){
      const name=read("name"),type=dialog.toUpperCase(),value=read(["a","aaaa"].includes(dialog)?"ip":"target");
      const record={name,type,value};
      if(dialog==="ptr"?!engine.validIp(name):dialog==="forwarder"?!fqdn(name):dialog==="srv"?!/^_[a-z0-9-]+\._(tcp|udp)$/i.test(name):name&&!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(name))return "이름을 확인하세요.";
      if(["a","forwarder"].includes(dialog)&&!engine.validIp(value))return "올바른 IPv4 주소를 입력하세요.";
      if(dialog==="aaaa"){
        if(!/^[a-f\d:]+$/i.test(value)||!value.includes(":"))return "IPv6 주소를 확인하세요.";
        try{new URL("http://["+value+"]/");}catch{return "IPv6 주소를 확인하세요.";}
      }
      if(dialog==="txt"&&!value)return "텍스트를 입력하세요.";
      if(["mx","cname","srv","ptr"].includes(dialog)){
        if(!fqdn(value))return "대상 호스트의 전체 도메인 이름을 확인하세요.";
        record.value=value.replace(/\.$/,"");
      }
      if(dialog==="cname"&&(!name||record.value.toLowerCase()===name.toLowerCase()+"."+zone))return "다른 호스트를 가리키는 별칭을 입력하세요.";
      for(const key of dialog==="srv"?["priority","weight","port"]:dialog==="mx"?["priority"]:[]){
        const number=read(key);
        if(!/^\d+$/.test(number)||+number>65535)return "0~65535 범위의 정수를 입력하세요.";
        record[key]=number;
      }
      if(records.some((other,index)=>index!==editing&&other.name.toLowerCase()===name.toLowerCase()&&(other.type===type||([type,other.type].includes("CNAME")&&![type,other.type].includes("FORWARDER")))))return "이미 사용 중인 이름입니다. 기존 레코드의 속성을 열어 수정하세요.";
      if(dialog==="a"){
        record.ptr=!!main.querySelector("#dns-ptr")?.checked;
        if(record.ptr){
          const pointer={name:value,type:"PTR",value:[name,zone].filter(Boolean).join(".")};
          const found=records.find(r=>r.type==="PTR"&&r.name===value);
          if(found&&found.value!==pointer.value)return "같은 주소의 PTR이 있습니다. 역방향 조회 영역에서 확인하세요.";
          if(!found)records.push(pointer);
        }
      }
      if(editing<0)records.push(record);else records[editing]=record;
      notice=editing<0?"레코드를 추가했습니다.":"변경을 적용했습니다.";
      dialog="";editing=-1;
      return "";
    }
    function recordRows(){
      return records.map((record,index)=>{
        const category=record.type==="PTR"?"ptr":record.type==="FORWARDER"?"forwarder":"zone";
        if(category!==collection())return "";
        const data=[record.priority,record.weight,record.port,record.value].filter(v=>v!==undefined).join(" ");
        return `<tr data-record="${index}"><td>${button("edit-"+index,esc(record.name||"(상위 폴더와 같음)"))}</td><td>${record.type}</td><td>${esc(data)}</td></tr>`;
      }).join("");
    }
    function menuItems(){
      if(recordMenu>=0 && !(selected==="zone" && properties.type!=="primary"))return button("edit-"+recordMenu,"속성(R)…")+button("delete-record","삭제(D)…");
      if(selected==="zone" && properties.type!=="primary")return button("properties","속성(R)…")+button("delete-zone","영역 삭제…");
      if(selected==="forward")return button("zone","새 영역(Z)…");
      const kinds=selected==="zone"?["a","aaaa","cname","mx","txt","srv"]:[collection()];
      return kinds.map(kind=>button(kind,recordTypes[kind][0])).join("")+(selected==="zone"?button("properties","속성(R)")+button("delete-zone","영역 삭제…"):"");
    }
    function form() {
      if (!dialog) return "";
      const heading =
        dialog === "zone"
          ? "새 영역 마법사"
          : dialog === "properties"
            ? zone + " 속성"
            : dialog.startsWith("delete-")?"삭제 확인":recordTypes[dialog][0].replace("…","");
      const body=dialog==="zone"?wizardBody():dialog==="properties"?propertyBody():dialog.startsWith("delete-")?"<p>"+esc(dialog==="delete-zone"?zone+" 영역과 정방향 레코드를 삭제할까요?":records[editing].name+" 레코드를 삭제할까요?")+"</p>":recordForm();
      const tabs =
        dialog === "properties"
          ? `<div class="win-tabs dns-property-tabs" role="tablist">${Object.entries(titles)
              .map(
                ([id, label]) =>
                  `<button type="button" role="tab" aria-selected="${propertyTab === id}" data-dns-tab="${id}">${label}</button>`,
              )
              .join("")}</div>`
          : "";
      return `<section class="emu-modal dns-${dialog}" aria-label="${esc(heading)}"><div ${subdialog ? "inert" : ""}>${title(heading)}${tabs}<form id="emu-dns-form"><div class="emu-modal-body">${body}<p id="dns-error" role="alert"></p></div><footer class="emu-dialog-actions">${dialog === "zone" ? `${button("wizard-back", "< 이전(B)", wizardStep === 0)}<button type="submit">${wizardStep === 5 ? "마침" : "다음(N) >"}</button>` : `<button type="submit">${dialog === "a" ? "호스트 추가(H)" : "확인"}</button>`}${button("cancel", "취소")}${dialog === "properties" ? button("apply-properties", "적용(A)") + button("help", "도움말") : ""}</footer></form></div>${subdialog ? subdialogView() : ""}</section>`;
    }
    function subdialogView() {
      const name =
        subdialog.kind === "aging"
          ? "영역 에이징/청소 속성"
          : subdialog.kind === "help"
            ? "DNS 속성 도움말"
            : "찾아보기 · 로컬 연습 데이터";
      let body;
      if (subdialog.kind === "aging")
        body = `${check("age-enabled", "오래된 리소스 레코드 청소(S)", subdialog.value.enabled)}${input("age-no-refresh", "새로 고침 금지 간격(일)", subdialog.value.noRefresh, "number")}${input("age-refresh", "새로 고침 간격(일)", subdialog.value.refresh, "number")}<p>가상 속성만 저장하며 레코드를 실제 삭제하지 않습니다.</p>`;
      else if (subdialog.kind === "help")
        body = `<p>${esc(titles[propertyTab])} 탭의 연습 설정입니다.</p><p>일반은 영역 상태, SOA는 권한 정보와 시간, 이름 서버는 NS 목록, WINS는 정방향 조회 연동, 영역 전송은 허용 대상을 설정합니다.</p><p>찾아보기는 이 연습의 로컬 목록만 제공하며 실제 서버나 디렉터리에 연결하지 않습니다.</p>`;
      else
        body = `<p>이 연습에 등록된 서버/책임자 이름을 선택하거나 직접 입력하세요.</p>${input("lookup-value", "이름", subdialog.value)}<div class="dns-lookup-list">${[...new Set(subdialog.kind === "primary" ? draftProperties.servers : [draftSoa.admin, "hostmaster."])].map((value) => `<button type="button" data-dns-pick="${esc(value)}">${esc(value)}</button>`).join("")}</div>`;
      return `<section class="dns-subdialog" role="dialog" aria-modal="true" aria-label="${name}">${title(name, "cancel-sub")}<div class="emu-modal-body">${body}<p id="dns-sub-error" role="alert"></p></div><footer class="emu-dialog-actions">${subdialog.kind === "help" ? "" : button("confirm-sub", "확인")}${button("cancel-sub", subdialog.kind === "help" ? "닫기" : "취소")}</footer></section>`;
    }
    function render() {
      return `<div class="emu-mmc ${maximized ? "is-maximized" : ""}">${title("DNS 관리자", "close")}<div class="dns-main-content" ${minimized ? "hidden" : ""}><div class="emu-menubar">파일(F)　${button("menu", "동작(A)")}　보기(V)　도움말(H)</div><div class="emu-mmc-actions">${button("menu","작업 메뉴 ▾")}${button("refresh","새로 고침")}${button("main-help","도움말")}</div><div class="emu-mmc-content"><nav aria-label="DNS 트리"><div>▣ DNS</div><div>⊟ ICQAServer</div><button type="button" data-dns-node="forward" data-dns-select="forward" class="${selected === "forward" ? "is-selected" : ""}">⊟ 📁 정방향 조회 영역</button>${zone ? `<button type="button" data-dns-node="zone" data-dns-select="zone" class="${selected === "zone" ? "is-selected" : ""}">　▣ ${esc(zone)}</button>` : ""}<button type="button" data-dns-node="reverse" data-dns-select="reverse" class="${selected==="reverse"?"is-selected":""}">　📁 역방향 조회 영역</button><button type="button" data-dns-node="conditional" data-dns-select="conditional" class="${selected==="conditional"?"is-selected":""}">　📁 조건부 전달자</button></nav><div class="emu-records" data-dns-area="${selected}">${selected === "forward" ? (zone ? `<table><thead><tr><th>이름</th><th>종류</th><th>상태</th></tr></thead><tbody><tr><td><button type="button" data-dns-area="zone" data-dns-select="zone">▣ ${esc(zone)}</button></td><td>${zoneTypes[properties.type]}</td><td>${properties.paused ? "일시 중지" : "실행 중"}</td></tr></tbody></table>` : '<div class="dns-add-area"><p>등록된 영역이 없습니다.</p></div>') : `<table><thead><tr><th>이름</th><th>종류</th><th>데이터</th></tr></thead><tbody>${selected==="zone"?`<tr><td>${button("soa","(상위 폴더와 같음)")}</td><td>SOA(권한 시작)</td><td>[${esc(soa.serial)}], ${esc(soa.primary)}</td></tr>${properties.servers.map(server=>`<tr><td>${button("ns","(상위 폴더와 같음)")}</td><td>NS(이름 서버)</td><td>${esc(server)}</td></tr>`).join("")}`:""}${recordRows()}</tbody></table>`}<p role="status">${esc(notice)}</p></div></div>${context ? `<div class="dns-context" role="menu">${menuItems()}${button("refresh", "새로 고침(F)")}${button("main-help", "도움말(H)")}${button("dismiss", "닫기")}</div>` : ""}${mainHelp ? `<aside class="dns-main-help" role="status"><h3>DNS 관리자 도움말</h3><p>트리나 목록에서 우클릭하거나 작업 메뉴를 여세요. 레코드 이름을 누르면 속성이 열립니다. 이 실습에서는 정방향 영역 하나와 간단한 역방향 주소 목록을 관리합니다.</p>${button("close-main-help", "닫기")}</aside>` : ""}${form()}</div></div>`;
    }
    function handleContextMenu(event) {
      const node = event.target.closest?.("[data-dns-node],[data-dns-area]");
      if (!node) return false;
      event.preventDefault();
      selected = node.dataset.dnsNode||node.dataset.dnsArea;
      recordMenu=Number(event.target.closest?.("[data-record]")?.dataset?.record??-1);
      context = true;
      return true;
    }
    function handleClick(target, main) {
      if (target.dataset.dnsPick) {
        subdialog.value = target.dataset.dnsPick;
        return true;
      }
      const subAction = target.dataset.dnsAction;
      if (subAction === "cancel-sub") {
        subdialog = null;
        return true;
      }
      if (subAction === "confirm-sub" && subdialog) {
        if (subdialog.kind === "aging") {
          const value = {
            enabled: main.querySelector("#dns-age-enabled").checked,
            noRefresh: main.querySelector("#dns-age-no-refresh").value.trim(),
            refresh: main.querySelector("#dns-age-refresh").value.trim(),
          };
          if ([value.noRefresh, value.refresh].some((v) => !/^\d+$/.test(v) || +v > 9999)) {
            main.querySelector("#dns-sub-error").textContent = "간격은 0~9999일로 입력하세요.";
            return "error";
          }
          draftProperties.aging = value;
        } else {
          const value = main.querySelector("#dns-lookup-value").value.trim();
          if (!/^[a-z0-9.-]+$/i.test(value)) {
            main.querySelector("#dns-sub-error").textContent = "올바른 이름을 입력하세요.";
            return "error";
          }
          draftSoa[subdialog.kind] = value;
        }
        subdialog = null;
        return true;
      }
      if (["aging", "lookup-primary", "lookup-admin", "help", "increment"].includes(subAction)) {
        captureProperties(main);
        if (subAction === "increment") {
          if (!/^\d+$/.test(draftSoa.serial) || +draftSoa.serial >= 4294967295) {
            main.querySelector("#dns-error").textContent =
              "일련번호를 확인하세요. 증가 가능한 최댓값에 도달했습니다.";
            return "error";
          }
          draftSoa.serial = String(+draftSoa.serial + 1);
        } else if (subAction === "aging")
          subdialog = { kind: "aging", value: clone(draftProperties.aging) };
        else if (subAction === "help") subdialog = { kind: "help" };
        else {
          const kind = subAction === "lookup-primary" ? "primary" : "admin";
          subdialog = { kind, value: draftSoa[kind] };
        }
        return true;
      }
      if (target.dataset.dnsSelect) {
        recordMenu=-1;selected = target.dataset.dnsSelect;
        context = false;
        return true;
      }
      if (target.dataset.dnsTab) {
        captureProperties(main);
        propertyTab = target.dataset.dnsTab;
        return true;
      }
      const action = target.dataset.dnsAction;
      if (action === "minimize") {
        minimized = !minimized;
        return true;
      }
      if (action === "maximize") {
        maximized = !maximized;
        minimized = false;
        return true;
      }
      if (action === "main-help") {
        mainHelp = true;
        context = false;
        return true;
      }
      if (action === "close-main-help") {
        mainHelp = false;
        return true;
      }
      if (!action) return false;
      if (action === "close") {
        dialog = "";
        subdialog = null;
        context = false;
        return "close";
      }
      if(selected==="zone"&&properties.type!=="primary"&&action.startsWith("edit-")){notice="보조 및 스텁 영역은 읽기 전용입니다.";return true;}
      if(action.startsWith("edit-") || action.startsWith("delete-")){
        editing=action.startsWith("edit-")?Number(action.slice(5)):recordMenu;
        dialog=action.startsWith("edit-")?records[editing].type.toLowerCase():action;
        context=false;recordMenu=-1;return true;
      }
      if (action === "cancel") {
        subdialog = null;
        dialog = "";
        draftSoa = null;
        draftProperties = null;
      } else if (action === "zone") startWizard();
      else if (action === "menu") {
        recordMenu=-1;context = !context;
        return true;
      } else if (action === "dismiss" || action === "refresh") context = false;
      else if (action === "wizard-back") {
        captureWizard(main);
        wizardStep = Math.max(0, wizardStep - 1);
      } else if (action === "properties" || action === "soa" || action==="ns") {
        if (!zone) return true;
        draftSoa = clone(soa);
        draftProperties = clone(properties);
        propertyTab = action==="properties"?"general":action;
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
      } else if(Object.hasOwn(recordTypes,action)){editing=-1;dialog=action;}
      else return false;
      context = false;
      return true;
    }
    function saveProperties(main, close) {
      captureProperties(main);
      if(draftProperties.type!=="primary" && !engine.validIp(draftProperties.master)){main.querySelector("#dns-error").textContent="보조·스텁 영역에는 마스터 서버 IPv4 주소가 필요합니다.";return "error";}
      const numeric = Object.keys(draftSoa).filter((key) => !["primary", "admin"].includes(key));
      if (
        !/^[a-z0-9.-]+$/i.test(draftSoa.primary) ||
        !/^[a-z0-9.-]+$/i.test(draftSoa.admin) ||
        numeric.some(
          (key) =>
            !/^\d+$/.test(draftSoa[key]) ||
            +draftSoa[key] > (key === "serial" ? 4294967295 : 2147483647),
        ) ||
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
        if(wizardStep===4 && wizard.type!=="primary" && !engine.validIp(wizard.master||""))error="주 서버의 IPv4 주소를 확인하세요.";
        else if (wizardStep === 2 && !fqdn(wizard.name))
          error = "icqa.or.kr처럼 올바른 영역 이름을 입력하세요.";
        else if (wizardStep === 2 && zone)
          error = "기존 영역이 있습니다. 필요하면 영역 메뉴에서 삭제하세요.";
        else if (wizardStep < 5) {
          wizardStep++;
          return "render";
        } else {
          zone = wizard.name.toLowerCase().replace(/\.$/, "");
          properties.dynamic = wizard.dynamic;
          properties.type=wizard.type;properties.file=wizard.file||zone+".dns";properties.master=wizard.master||"";
          selected = "forward";
          notice = "영역이 생성되었습니다. 트리에서 영역을 선택하세요.";
          dialog = "";
        }
      } else if (dialog === "properties") return saveProperties(main, true);
      else if(dialog==="delete-record"){records.splice(editing,1);dialog="";notice="레코드를 삭제했습니다.";}
      else if(dialog==="delete-zone"){records=records.filter(r=>["PTR","FORWARDER"].includes(r.type));zone="";soa=initialSoa();properties=initialProperties();selected="forward";dialog="";notice="영역을 삭제했습니다.";}
      else error=saveRecord(main,read);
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
      const target = getTarget();
      if (target.host) {
        const matches = (text, expected) => text.replace(/\.$/, "").toLowerCase() === expected;
        return [
          { label: "정방향 영역", ok: zone === target.zone && properties.type==="primary" && !properties.paused },
          {
            label: "SOA 주 서버와 일련번호",
            ok: matches(soa.primary, target.primary) && +soa.serial === +target.serial,
          },
          {
            label: "호스트 A",
            ok: records.some(
              (r) => r.type === "A" && matches(r.name, target.host) && r.value === target.address,
            ),
          },
          {
            label: "별칭 CNAME",
            ok: records.some(
              (r) =>
                r.type === "CNAME" &&
                matches(r.name, target.alias) &&
                matches(r.value, target.destination),
            ),
          },
        ];
      }
      return [
        { label: `정방향 영역 ${target.zone}`, ok: zone === target.zone && properties.type==="primary" && !properties.paused },
        {
          label: "SOA · 서버·책임자·일련번호·시간",
          ok:
            soa.primary.replace(/\.$/, "") === target.primary &&
            soa.admin.replace(/\.$/, "") === target.admin &&
            +soa.serial === target.serial &&
            +soa.refresh * +soa.refreshUnit === target.refresh &&
            +soa.retry * +soa.retryUnit === target.retry &&
            +soa.expire * +soa.expireUnit === target.expire &&
            +soa.minimum * +soa.minimumUnit === target.minimum,
        },
        {
          label: `www A ${target.address}`,
          ok: records.some((r) => r.name === "www" && r.type === "A" && r.value === target.address),
        },
        {
          label: `ftp CNAME www.${target.zone}`,
          ok: records.some(
            (r) => r.name === "ftp" && r.type === "CNAME" && r.value === `www.${target.zone}`,
          ),
        },
      ];
    }
    function reset() {
      mainHelp = false;
      minimized = false;
      maximized = false;
      subdialog = null;
      editing=recordMenu=-1;zone = "";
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
