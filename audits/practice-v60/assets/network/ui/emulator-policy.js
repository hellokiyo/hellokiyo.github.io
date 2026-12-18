/* 보안 정책·서비스 MMC 연습. 실제 OS 명령을 실행하지 않습니다.
   정책 속성은 draft→확인/적용, 서비스 중지/시작은 가상 실행 상태에 즉시 반영합니다. */
(function (root) {
  "use strict";
  function create({ esc, exercises }) {
    const defaults = () => ({
      administrator: "Administrator",
      guest: true,
      minAge: 0,
      maxAge: 42,
      threshold: 0,
      duration: 30,
      reset: 30,
      minLength: 0,
      history: 0,
      complex: false,
      reversible: false,
    });
    const definitions = {
      administrator: ["계정 · Administrator 계정 이름 바꾸기"],
      guest: ["계정 · Guest 계정 상태"],
      minAge: ["최소 암호 사용 기간", "일", 0, 998],
      maxAge: ["최대 암호 사용 기간", "일", 0, 999],
      threshold: ["계정 잠금 임계값", "번의 잘못된 로그온 시도", 0, 999],
      duration: ["계정 잠금 기간", "분", 0, 99999],
      reset: ["다음 시간 후 계정 잠금 수를 원래대로 설정", "분", 1, 99999],
      minLength: ["최소 암호 길이", "문자", 0, 128],
      history: ["최근 암호 기억", "개 암호 기억됨", 0, 24],
      complex: ["암호는 복잡성을 만족해야 함"],
      reversible: ["해독 가능한 암호화를 사용하여 암호 저장"],
    };
    let policy = defaults(),
      services = {},
      tool = "policy",
      node = "password",
      dialog = "",
      key = "",
      draft = {},
      error = "",
      suggestion = false;
    const btn = (action, label, value = "", disabled = false) =>
      `<button type="button" data-policy-action="${action}" data-policy-value="${esc(value)}" ${disabled ? "disabled" : ""}>${label}</button>`;
    function service(name = exercises.get("services").service) {
      return (services[name] ||= { startup: "automatic", running: true });
    }
    function activate(id) {
      tool = id;
      node = "password";
      dialog = "";
      error = "";
    }
    function valueText(id) {
      if (id === "administrator") return policy[id];
      if (["duration", "reset"].includes(id) && policy.threshold === 0) return "적용할 수 없음";
      return typeof policy[id] === "boolean"
        ? policy[id]
          ? "사용"
          : "사용 안 함"
        : `${policy[id]} ${definitions[id][1]}`;
    }
    function render() {
      const t = exercises.get("services"),
        current = service(t.service);
      const keys =
        node === "security"
          ? ["administrator", "guest"]
          : node === "password"
            ? ["complex", "history", "maxAge", "minLength", "minAge", "reversible"]
            : ["threshold", "duration", "reset"];
      const rows = keys
        .map(
          (id) =>
            `<tr><td>${btn("edit", esc(definitions[id][0]), id)}</td><td>${esc(valueText(id))}</td></tr>`,
        )
        .join("");
      const title = tool === "policy" ? "로컬 보안 정책" : "서비스";
      let content =
        tool === "policy"
          ? `<table><thead><tr><th>정책</th><th>보안 설정</th></tr></thead><tbody>${rows}</tbody></table>`
          : `<p>${t.legacy ? "구형 Telnet 서버 문제 재현" : "현재 서비스 이름을 이용한 자체 예제"}</p><button type="button" data-emu-exercise="values">현재 서비스 예제로 바꾸기 · 답안 초기화</button><table><thead><tr><th>이름</th><th>설명</th><th>상태</th><th>시작 유형</th></tr></thead><tbody>${[
              "Telnet",
              "Print Spooler",
              "Remote Registry",
              "Windows Time",
              "Windows Search",
              "Fax",
              "Bluetooth Support Service",
            ]
              .map((name) => {
                const s = service(name);
                return `<tr><td>${btn("service-edit", esc(name), name)}</td><td>${name === "Print Spooler" ? "인쇄 대기열과 작업 관리" : name === "Telnet" ? "구형 원격 터미널 서비스 (모형)" : "실습용 가상 서비스"}</td><td>${s.running ? "실행 중" : "중지됨"}</td><td>${{ automatic: "자동", manual: "수동", disabled: "사용 안 함" }[s.startup]}</td></tr>`;
              })
              .join(
                "",
              )}</tbody></table><p>중지는 현재 실행만 멈춥니다. ‘사용 안 함’은 다음 시작을 막습니다. 두 조건을 따로 확인하세요.</p>`;
      const body =
        dialog === "property"
          ? `<p>로컬 보안 설정</p><h3>${esc(definitions[key][0])} 속성</h3>${key === "administrator" ? `<label>새 계정 이름 <input id="policy-value" maxlength="20" value="${esc(draft.value)}"></label>` : typeof draft.value === "boolean" ? `<label><input type="checkbox" id="policy-value" ${draft.value ? "checked" : ""}> 사용</label>` : `<label>설정 값 <input id="policy-value" type="number" value="${draft.value}" min="${definitions[key][2]}" max="${definitions[key][3]}"> ${definitions[key][1]}</label>`}<p>${key === "maxAge" ? "0은 암호 만료 없음입니다. 양수일 때 최소 사용 기간보다 커야 합니다." : key === "threshold" ? "0은 계정을 잠그지 않음입니다. 0에서 양수로 바꾸면 관련 시간 설정을 제안합니다." : key === "duration" ? "0은 관리자가 잠금을 해제할 때까지 유지합니다." : "문제의 조건을 확인하고 적용하세요."}</p>`
          : dialog === "suggest"
            ? `<h3>제안 값 변경</h3><p>계정 잠금 임계값을 ${draft.value}번으로 바꾸므로 관련 시간 설정을 제안합니다. 다음 확인에서 임계값과 함께 적용됩니다.</p><p>계정 잠금 기간 : 30분<br>잠금 수 초기화 : 30분</p>`
            : dialog === "service"
              ? `<div class="server-tabs">일반</div><p>서비스 이름 : ${esc(key)}</p><p>표시 이름 : ${esc(key)}</p><p>실행 파일 경로 : 가상 실습 · 실제 프로그램 없음</p><label class="emu-field">시작 유형<select id="policy-startup">${[
                  ["automatic", "자동"],
                  ["manual", "수동"],
                  ["disabled", "사용 안 함"],
                ]
                  .map(
                    ([id, label]) =>
                      `<option value="${id}" ${draft.startup === id ? "selected" : ""}>${label}</option>`,
                  )
                  .join(
                    "",
                  )}</select></label><p>서비스 상태 : ${service(key).running ? "실행 중" : "중지됨"}</p>${btn("start", "시작(S)", "", service(key).running || service(key).startup === "disabled")}${btn("stop", "중지(T)", "", !service(key).running)}<p>중지/시작은 즉시 반영됩니다. 시작 유형은 확인 또는 적용할 때 반영됩니다.</p>`
              : "";
      return `<section class="emu-mmc server-mmc"><div ${dialog ? "inert" : ""}><header class="emu-title"><span>${title}</span>${btn("close", "×")}</header><div class="emu-menubar">파일(F)　동작(A)　보기(V)　도움말(H)</div><div class="emu-mmc-content"><nav>${tool === "policy" ? `🔒 보안 설정<br>└ 계정 정책${btn("node", "　암호 정책", "password")}${btn("node", "　계정 잠금 정책", "lockout")}<p>　로컬 정책<br>　감사 정책<br>　사용자 권한 할당<br>${btn("node", "　보안 옵션", "security")}</p>` : "서비스(로컬)"}</nav><div class="emu-records server-content">${content}</div></div></div>${dialog ? `<section class="emu-modal server-dialog" role="dialog" aria-modal="true" aria-label="${dialog === "service" ? esc(key) + " 속성" : dialog === "suggest" ? "제안 값 변경" : esc(definitions[key][0])}"><header class="emu-title"><span>${dialog === "service" ? esc(key) + " 속성" : dialog === "suggest" ? "제안 값 변경" : esc(definitions[key][0])}</span>${btn("cancel", "×")}</header><form id="policy-form" method="dialog"><div class="emu-modal-body">${body}<p id="policy-error" role="alert">${esc(error)}</p></div><div class="emu-dialog-actions"><button type="submit">확인</button>${dialog === "suggest" ? "" : btn("apply", "적용(A)")}${btn("cancel", "취소")}</div></form></section>` : ""}</section>`;
    }
    function capture(main) {
      if (dialog === "service")
        draft.startup = main.querySelector("#policy-startup")?.value || draft.startup;
      else if (dialog === "property") {
        const input = main.querySelector("#policy-value");
        if (input) draft.value = input.type === "checkbox" ? input.checked : input.value;
      }
    }
    function fail(message, main) {
      error = message;
      const alert = main.querySelector("#policy-error");
      if (alert) alert.textContent = message;
      return "error";
    }
    function save(main, apply = false) {
      capture(main);
      if (dialog === "suggest") {
        suggestion = true;
        dialog = "property";
        return true;
      }
      if (dialog === "service") {
        if (!["automatic", "manual", "disabled"].includes(draft.startup))
          return fail("시작 유형을 선택하세요.", main);
        service(key).startup = draft.startup;
      } else if (key === "administrator") {
        const name = draft.value.trim();
        if (!name || name.toLowerCase() === "guest")
          return fail("다른 계정 이름을 입력하세요.", main);
        policy.administrator = name;
      } else {
        const def = definitions[key],
          numeric = typeof policy[key] !== "boolean";
        if (
          numeric &&
          (!/^\d+$/.test(String(draft.value)) || +draft.value < def[2] || +draft.value > def[3])
        )
          return fail(`설정 값은 ${def[2]}~${def[3]}의 정수입니다.`, main);
        const candidate = { ...policy, [key]: numeric ? +draft.value : draft.value };
        if (candidate.maxAge && candidate.minAge >= candidate.maxAge)
          return fail("최소 암호 사용 기간은 최대 사용 기간보다 작아야 합니다.", main);
        if (candidate.duration && candidate.reset > candidate.duration)
          return fail("잠금 수 초기화 시간은 계정 잠금 기간 이하여야 합니다.", main);
        if (key === "threshold" && policy.threshold === 0 && +draft.value > 0 && !suggestion) {
          dialog = "suggest";
          return true;
        }
        policy = candidate;
        if (key === "threshold" && suggestion) {
          policy.duration = 30;
          policy.reset = 30;
          suggestion = false;
        }
      }
      error = "";
      if (!apply) dialog = "";
      return true;
    }
    function handleClick(target, main) {
      const action = target.dataset.policyAction,
        value = target.dataset.policyValue;
      if (!action) return false;
      capture(main);
      if (action === "close") return "close";
      if (action === "node") node = value;
      else if (action === "edit" && definitions[value]) {
        key = value;
        draft = { value: policy[key] };
        dialog = "property";
        suggestion = false;
        error = "";
      } else if (action === "service-edit") {
        key = value;
        draft = { ...service(value) };
        dialog = "service";
        error = "";
      } else if (action === "cancel") {
        if (dialog === "suggest") dialog = "property";
        else dialog = "";
        suggestion = false;
        error = "";
      } else if (action === "start" && service(key).startup !== "disabled")
        service(key).running = true;
      else if (action === "stop") service(key).running = false;
      else if (action === "apply") return save(main, true);
      return true;
    }
    function handleSubmit(event, main) {
      if (event.target.getAttribute("id") !== "policy-form") return false;
      event.preventDefault();
      return save(main);
    }
    function inspect() {
      const t = exercises.get(tool);
      if (tool === "policy" && t.administrator)
        return [
          { label: "관리자 계정 이름", ok: policy.administrator === t.administrator },
          { label: "Guest 비활성화", ok: policy.guest === false },
        ];
      return tool === "policy"
        ? ["minAge", "maxAge", "threshold", "duration", "reset"].map((id) => ({
            label: `${definitions[id][0]} · ${t[id]} ${definitions[id][1]}`,
            ok: policy[id] === t[id],
          }))
        : [
            { label: `${t.service} 중지`, ok: !service(t.service).running },
            {
              label: `${t.service} 시작 유형 · 사용 안 함`,
              ok: service(t.service).startup === "disabled",
            },
          ];
    }
    function clear(id = tool) {
      if (id === "policy") policy = defaults();
      else services = {};
      dialog = "";
    }
    function reset() {
      policy = defaults();
      services = {};
      dialog = "";
    }
    return { activate, render, handleClick, handleSubmit, inspect, clear, reset };
  }
  root.EmulatorPolicy = { create };
})(typeof window !== "undefined" ? window : globalThis);
