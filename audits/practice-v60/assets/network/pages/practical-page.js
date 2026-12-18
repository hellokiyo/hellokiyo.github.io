/* 실기 입문 화면: 날짜별 로드맵·자체 예제·입력 순서 연습.
   PracticalStudy는 원본, getState/persist는 저장 소유자입니다. OS/장비/외부 프로그램을 실행하지 않습니다. */
(function (root) {
  "use strict";
  function create({ data, main, getState, persist, esc, C, enabled = true }) {
    let currentTask = null,
      index = 0,
      passed = new Set(),
      drafts = new Map();
    const progress = () => data.clean(getState().practicalStudy);
    const link = (source) =>
      `<a class="text-button" href="${esc(source.url)}" target="_blank" rel="noopener">${esc(source.title)} ↗</a>`;
    function landing() {
      currentTask = null;
      if (!enabled) {
        main.innerHTML =
          '<section class="panel"><h1>네트워크관리사 2급 실기 준비</h1><p>시험 선택에서 네트워크관리사 2급을 선택해 주세요.</p><a href="#exams">시험 선택 →</a></section>';
        return;
      }
      const saved = progress(),
        days = C.daysUntil(saved.examDate);
      main.innerHTML = `<div class="page-heading"><div><h1>실기, 하나씩 해봐요</h1><p>설명을 읽는 것보다, 한 번 직접 해보는 것부터.</p></div><span class="quiz-status">${days > 0 ? `D−${days}` : "시험일 확인"}</span></div>
<section class="panel practical-start"><div><span class="label-tag">처음이라면 · 약 5분</span><h2>IP 주소 입력 연습</h2><p>어디를 누르는지 보고 → 값을 넣고 → 확인해요.</p><button class="button primary" data-practical-task="ipv4">첫 실습 시작 →</button></div><div class="practical-preview" role="img" aria-label="이더넷에서 IPv4 속성을 열어 IP 주소를 입력하는 순서"><div class="preview-bar">네트워크 설정 · 연습 화면</div><div class="preview-row"><span>이더넷</span><b>속성 →</b></div><div class="preview-row"><span>IPv4</span><b>선택 ✓</b></div><div class="preview-row"><span>IP 주소</span><code>192.168.10.10</code></div><div class="preview-apply">확인</div></div></section>
<div class="section-heading"><h2>무엇을 연습할까요?</h2></div><div class="practical-choice-grid">${[
        ["ipv4", "▣", "Windows 설정", "마우스로 설정창을 눌러요", "주소·DNS·DHCP"],
        ["router-ip", ">_", "라우터 명령", "명령을 쓰고 결과를 봐요", "IP 입력·포트 켜기·저장"],
        ["cable", "▥", "케이블 결선", "8가닥 색 순서를 맞춰요", "핀 방향·T568B·손작업"],
      ]
        .map(
          ([id, icon, title, description, detail]) =>
            `<button class="panel practical-choice" data-practical-task="${id}"><span class="practical-choice-icon" aria-hidden="true">${icon}</span><strong>${title}</strong><span>${description}</span><small>${detail}</small><b>따라 해보기 →</b></button>`,
        )
        .join("")}</div>
<section class="practical-next-links"><a href="#lab"><strong>설명 없이 직접 해볼래요 →</strong><span>가상 실험실 · Windows / 콘솔 / 결선</span></a><a href="#practicalnotes"><strong>헷갈리는 설정 찾아볼래요 →</strong><span>실기 풀이 사전 · 조건과 설정 위치</span></a></section>
<details class="panel practical-details"><summary>전체 따라하기 예제 <small>${data.tasks.length}개</small></summary><div class="practical-tasks">${data.tasks.map((task) => `<button class="practical-task-row" data-practical-task="${task.id}"><span>${esc(task.title)}</span><small>${saved.completed.includes(task.id) ? "✓ 복습 완료" : `약 ${task.minutes}분`} →</small></button>`).join("")}</div></details>
<details class="panel practical-details"><summary>시험일까지 계획 세우기</summary><form id="practical-date-form" class="practical-date"><label for="practical-date">내 시험일<input id="practical-date" type="date" required value="${esc(saved.examDate)}"></label><button class="button secondary" type="submit">저장</button></form><div class="practical-roadmap">${data
        .roadmapFor(saved.examDate)
        .map(
          (phase) =>
            `<article class="practical-phase"><small>${phase.from.slice(5)} ~ ${phase.to.slice(5)}</small><h3>${esc(phase.title)}</h3><p>${esc(phase.goal)}</p></article>`,
        )
        .join("")}</div></details>
<details class="panel practical-details"><summary>실제 시험 준비물과 공식 연습 도구</summary><table class="practical-compare"><thead><tr><th>연습</th><th>이 사이트</th><th>마지막 확인</th></tr></thead><tbody><tr><th>Windows</th><td>IPv4 모형·설정 안내</td><td>공식 실습 프로그램</td></tr><tr><th>라우터</th><td>일부 명령·가상 저장</td><td>Router Emulator</td></tr><tr><th>케이블</th><td>색 순서·핀 배치</td><td>실물 압착·과제 조건</td></tr></tbody></table><p class="fine-print">PC 설정은 바뀌지 않는 연습 화면입니다. 실제 도구와 실물 연습도 필요해요. 자체 실습 결과는 공식 시험 점수가 아닙니다. 공식 실기 제한시간은80분이며 지문·허용 도구 안내가 우선입니다.</p><div class="score-actions">${link(data.sources.gui)}${link(data.sources.router)}${link(data.sources.exam)}</div></details>`;
    }

    function cableDiagram() {
      const pins = [
        ["흰/주", "#ef9c49"],
        ["주", "#ee8a24"],
        ["흰/초", "#76a94d"],
        ["파", "#478ad1"],
        ["흰/파", "#478ad1"],
        ["초", "#76a94d"],
        ["흰/갈", "#966c4b"],
        ["갈", "#966c4b"],
      ];
      return `<figure class="practical-cable"><figcaption>T568B · 왼쪽 1 → 오른쪽 8 · 방향을 먼저 확인</figcaption><div class="practical-pins">${pins.map(([name, color], pin) => `<div><b>${pin + 1}</b><i style="background:${name.startsWith("흰") ? `linear-gradient(90deg,#fff 50%,${color} 50%)` : color}"></i><small>${name}</small></div>`).join("")}</div><p>흰주 · 주 · 흰초 · 파 · 흰파 · 초 · 흰갈 · 갈</p></figure>`;
    }
    function renderStep() {
      const task = currentTask,
        step = task.steps[index];
      // 단계 위치만 저장합니다. 입력값·정답 판정은 복귀 후 다시 확인합니다.
      getState().practicalStudy = { ...progress(), resume: { taskId: task.id, index } };
      persist();
      const needsCheck = Boolean(step.command || step.fields);
      const last = index === task.steps.length - 1;
      const formId = step.command ? "practical-command-form" : "practical-fields-form";
      const values = drafts.get(index) || [];
      const action = needsCheck
        ? `<button type="submit" form="${formId}" class="button primary" id="${last ? "practical-complete" : "practical-next"}" data-practical-advance="true">${last ? "확인하고 복습 완료 ✓" : "확인하고 다음 →"}</button>`
        : last
          ? '<button type="button" class="button primary" id="practical-complete">예제 복습 완료 ✓</button>'
          : `<button type="button" class="button primary" id="practical-next" data-practical-step="${index + 1}">다음 단계 →</button>`;
      const overview = `<details class="practical-step-overview"><summary>전체 순서 보기 · ${index + 1}/${task.steps.length}단계</summary><ol class="practical-step-map">${task.steps.map((item, position) => `<li ${position === index ? 'aria-current="step"' : ""}><span>${position + 1}</span>${esc(item.title)}</li>`).join("")}</ol></details>`;
      main.innerHTML = `<div class="page-heading"><div><h1>${esc(task.title)}</h1><p>${esc(task.goal)}</p></div><span class="quiz-status">${index + 1} / ${task.steps.length}단계</span></div>${overview}
<section class="question-box practical-step"><span class="label-tag">단계별 따라하기 · 실제 PC 설정은 바뀌지 않아요</span><h2>${index + 1}. ${esc(step.title)}</h2><p class="practical-task-action">${esc(step.action)}</p>
${step.command ? `<div class="practical-terminal"><div>입력할 명령 · ${esc(step.prompt)}는 빼고 입력</div><pre><strong>${esc(step.command)}</strong></pre></div>` : ""}
${step.fields ? `<form id="practical-fields-form" class="practical-window"><div class="practical-window-title">${task.id === "ipv4" ? "IPv4 속성 · 연습 화면" : "문제 조건 입력 · 연습 화면"}</div>${step.fields.map((field, i) => `<label for="practical-field-${i}"><span>${esc(field.label)}${task.kind === "fields" ? `<small class="practical-field-target">조건: ${esc(field.value)}</small>` : ""}</span><input id="practical-field-${i}" type="text" value="${esc(values[i] || "")}" inputmode="${task.id === "ipv4" ? "decimal" : "text"}" autocomplete="off" required maxlength="80" aria-describedby="practical-feedback"></label>`).join("")}</form>` : ""}
${step.command ? `<form id="practical-command-form"><label for="practical-command">내가 입력할 명령</label><input id="practical-command" type="text" value="${esc(values[0] || "")}" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="180" placeholder="위 명령을 직접 입력" required aria-describedby="practical-feedback"></form>` : ""}
${step.cable ? cableDiagram() : ""}<p id="practical-feedback" class="practical-feedback" role="status">${needsCheck ? "입력한 뒤 ‘확인하고 다음’을 누르세요. Enter로도 가능해요." : "확인했으면 다음 단계로 넘어가세요."}</p>
${step.after ? `<div class="practical-terminal"><div class="practical-output-label">입력 뒤 보이는 모습 · 예시</div><pre class="practical-output">${esc(step.after)}</pre></div>` : ""}
${step.notice ? `<p class="practical-observe"><strong>확인할 곳</strong> ${esc(step.notice)}</p>` : ""}
<aside class="practical-check"><strong>이것만 확인해요</strong><p>${esc(step.check)}</p></aside>
${step.why ? `<details class="practical-meaning"><summary>왜 이 작업을 하나요?</summary><p>${esc(step.why)}</p>${step.term ? `<p>${esc(step.term)}</p>` : ""}</details>` : ""}
<div class="quiz-controls practical-step-controls"><button type="button" class="button secondary" data-practical-step="${index - 1}" ${index === 0 ? "disabled" : ""}>← 이전</button>${action}</div>
<p class="fine-print">${needsCheck ? "정답일 때만 넘어가요. 입력은 이 예제를 나가기 전까지 유지돼요." : "완료 표시는 자가체크예요. 실제 도구에서도 다시 연습하세요."}</p><button type="button" class="text-button" data-practical-home>← 실습 목록</button>${index > 0 ? '<button type="button" class="text-button" data-practical-restart>처음부터 연습</button>' : ""}<details class="practical-step-sources"><summary>공식 자료·자유 실습</summary>${link(data.sources[task.source])}${task.kind === "cli" ? `${link(data.sources.ios)}<a class="text-button" href="#lab/router">자유 콘솔 열기 →</a>` : ""}</details></section>`;
    }
    function captureDraft() {
      if (!currentTask || !main.querySelector) return;
      const step = currentTask.steps[index];
      if (step.command) drafts.set(index, [main.querySelector("#practical-command").value]);
      else if (step.fields)
        drafts.set(
          index,
          step.fields.map((_, i) => main.querySelector(`#practical-field-${i}`).value),
        );
    }
    function handleClick(target) {
      if (!enabled) return false;
      if (target.hasAttribute?.("data-practical-restart") && currentTask) {
        // 진행 위치와 임시 입력만 초기화합니다. 완료 기록과 다른 학습은 유지합니다.
        index = 0;
        passed = new Set();
        drafts = new Map();
        renderStep();
        root.PageUI?.focusQuestion?.(main);
        return true;
      }
      if (target.dataset.practicalTask) {
        currentTask = data.tasks.find((t) => t.id === target.dataset.practicalTask);
        if (currentTask) {
          const saved = progress().resume;
          index = saved?.taskId === currentTask.id ? saved.index : 0;
          passed = new Set();
          drafts = new Map();
          renderStep();
          root.PageUI?.focusQuestion?.(main);
        }
        return true;
      }
      if (target.hasAttribute?.("data-practical-home")) {
        landing();
        return true;
      }
      if (target.dataset.practicalAdvance) return false;
      if (target.dataset.practicalStep !== undefined && currentTask) {
        const next = Number(target.dataset.practicalStep),
          step = currentTask.steps[index];
        if (
          Number.isInteger(next) &&
          next >= 0 &&
          next < currentTask.steps.length &&
          next <= index + 1 &&
          (next <= index || (!step.command && !step.fields) || passed.has(index))
        ) {
          captureDraft();
          index = next;
          renderStep();
          root.PageUI?.focusQuestion?.(main);
        }
        return true;
      }
      if (target.id === "practical-complete" && currentTask) {
        const step = currentTask.steps[index];
        if (
          index !== currentTask.steps.length - 1 ||
          ((step.command || step.fields) && !passed.has(index))
        )
          return true;
        const value = progress();
        value.completed = [...new Set([...value.completed, currentTask.id])];
        value.resume = null;
        getState().practicalStudy = value;
        persist();
        landing();
        return true;
      }
      return false;
    }
    function handleSubmit(event) {
      if (!enabled) return false;
      const id = event.target.id;
      if (id === "practical-date-form") {
        event.preventDefault();
        const value = main.querySelector("#practical-date").value;
        if (C.validDate(value)) {
          getState().practicalStudy = { ...progress(), examDate: value };
          persist();
          landing();
        }
        return true;
      }
      if (!currentTask || !["practical-command-form", "practical-fields-form"].includes(id))
        return false;
      event.preventDefault();
      const step = currentTask.steps[index];
      captureDraft();
      const correct =
        id === "practical-command-form"
          ? data.commandMatches(main.querySelector("#practical-command").value, step)
          : step.fields.every((field, i) =>
              data.fieldMatches(main.querySelector(`#practical-field-${i}`).value, field),
            );
      main.querySelector("#practical-feedback").textContent = correct
        ? "✓ 이 단계의 예제 입력을 확인했어요. 다음으로 넘어가세요."
        : "다시 확인해요. 위 예제와 입력 순서·숫자를 비교해 보세요.";
      step.fields?.forEach((field, i) => {
        const input = main.querySelector(`#practical-field-${i}`);
        input.setAttribute?.("aria-invalid", String(!data.fieldMatches(input.value, field)));
      });
      const commandInput = main.querySelector("#practical-command");
      commandInput?.setAttribute?.("aria-invalid", String(!correct));
      if (!correct) {
        passed.delete(index);
        const wrongFields =
          step.fields
            ?.map((field, i) => ({ field, i, node: main.querySelector(`#practical-field-${i}`) }))
            .filter((item) => !data.fieldMatches(item.node.value, item.field)) || [];
        main.querySelector("#practical-feedback").textContent = wrongFields.length
          ? `다시 확인할 칸: ${wrongFields.map((item) => item.field.label).join(" · ")}. ${currentTask.kind === "fields" ? "각 칸 옆의 조건과 숫자·점을 비교하세요. IP 주소와 게이트웨이 위치도 확인하세요." : "문제의 조건과 각 항목의 뜻을 다시 확인하세요."}`
          : `다시 확인해요. 현재 모드 ${step.prompt || "확인"}에서 입력할 명령은 ${step.command}입니다. 프롬프트는 빼고 띄어쓰기와 옵션 순서를 비교하세요.`;
        (wrongFields[0]?.node || main.querySelector("#practical-command"))?.focus?.();
      }
      if (correct) {
        passed.add(index);
        if (event.submitter?.dataset.practicalAdvance) {
          if (index < currentTask.steps.length - 1) {
            index++;
            renderStep();
            root.PageUI?.focusQuestion?.(main);
            main
              .querySelector("#practical-command, #practical-field-0")
              ?.focus?.({ preventScroll: true });
          } else handleClick({ id: "practical-complete", dataset: {} });
          return true;
        }
        const next = main.querySelector("#practical-next, #practical-complete");
        next.disabled = false;
        next.focus({ preventScroll: true });
      }
      return true;
    }
    function render(taskId) {
      if (enabled && data.tasks.some((task) => task.id === taskId)) {
        handleClick({ dataset: { practicalTask: taskId } });
      } else landing();
    }
    return { render, handleClick, handleSubmit };
  }
  root.PracticalPage = { create };
})(typeof window !== "undefined" ? window : globalThis);
