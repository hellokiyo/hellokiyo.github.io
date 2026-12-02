/* 홈·계획 화면: 공통 학습 상태는 getState로 읽고 저장은 앱 이벤트가 담당합니다. */
(() => {
  "use strict";
  function create({
    D,
    P,
    A,
    R,
    C,
    W,
    items,
    main,
    getState,
    heading,
    esc,
    modeName,
    getStage = () => "written",
  }) {
    function dday() {
      const state = getState();

      const d = C.daysUntil(state.examDate);
      return d === null ? "D-DAY 설정" : d > 0 ? "D−" + d : d === 0 ? "D-DAY" : "시험일 지남";
    }
    function todayPlan() {
      const state = getState();

      const days = C.daysUntil(state.examDate);
      if (days !== null && days >= 1 && days <= 14) return 14 - days;
      if (days === 0) return 13;
      const next = D.plan.find((p) => !state.plans.includes(p.day));
      return next ? next.day : 13;
    }
    function dailyCard() {
      const state = getState();

      const a = R.summary(state.adaptive, items),
        p = R.plan(
          state.examDate,
          undefined,
          D.certificationId ? { practiceMinutes: D.keywords.length, basicOnly: true } : undefined,
        );
      return `<section class="panel daily-launch"><span class="label-tag">${dday()} · ${esc(p.title)}</span><h2>${a.today ? "오늘도 학습 중 · " + a.today + "회 회상" : "오늘은 무엇을 공부할까요?"}</h2><p>${esc(p.goal)}</p><div class="daily-metrics"><span>복습 <b>${a.due}</b>개</span><span>취약 <b>${a.weak}</b>개</span><span>최근 정답률 <b>${a.recent === null ? "—" : a.recent + "%"}</b></span><span>연속 학습 <b>${a.streak}</b>일</span></div><p>학습한 항목 ${a.learned} / ${a.total} · ${Math.round((a.learned / a.total) * 100)}% · ${state.adaptive.lastResult?.date === C.localDate() ? "오늘의 학습 완료 ✓" : "한 번에 5~20문항, 무리 없이 이어가세요."}</p><a class="button primary full" href="#daily">${state.adaptive.session ? "오늘의 학습 이어서" : "오늘의 학습 시작"} →</a></section>`;
    }
    function homeIcon(name) {
      const paths = {
        book: '<path d="M4 5c3-1 5-1 8 1 3-2 5-2 8-1v15c-3-1-5-1-8 1-3-2-5-2-8-1zM12 6v15"/>',
        bolt: '<path d="m13 2-9 12h7l-1 8 10-13h-7z"/>',
        check:
          '<rect x="5" y="4" width="14" height="17" rx="3"/><path d="M9 3h6v4H9zM9 12l2 2 4-4M9 18h6"/>',
        retry: '<path d="M4 10a8 8 0 1 1 .8 7M4 4v6h6M12 8v5l3 2"/>',
        terminal:
          '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m7 9 3 3-3 3M13 15h4"/>',
        folder: '<path d="M3 7V5h7l2 3h9v12H3z"/>',
        calendar:
          '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v5M17 3v5M3 11h18M8 15h2M14 15h2"/>',
      };
      return `<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">${paths[name] || paths.book}</svg>`;
    }
    // 홈은 다음 행동 하나와 기능 목록에 집중합니다. 수치는 기존 기록만 읽습니다.
    function dashboard() {
      const state = getState();
      const practical = !D.certificationId && window.PracticalStudy && getStage() === "practical";
      const summary = R.summary(state.adaptive, items);
      const practice = practical ? window.PracticalStudy.clean(state.practicalStudy) : null;
      const taskList = practical ? window.PracticalStudy.tasks : [];
      const nextTask = practical
        ? ["ipv4", "router-ip", "cable", ...taskList.map((task) => task.id)].find(
            (id) => !practice.completed.includes(id),
          ) || "ipv4"
        : null;
      const resumeTask = practice?.resume;
      const activeTask = resumeTask?.taskId || nextTask;
      const nextTitle = practical
        ? taskList.find((task) => task.id === activeTask).title
        : state.session
          ? "풀던 문제 이어서"
          : P
            ? "최신 기출 풀기"
            : "기초 문제 풀기";
      const nextLink = practical
        ? `#practical/${activeTask}`
        : state.session
          ? "#quiz"
          : P
            ? "#quiz/current"
            : "#quiz";
      const latest = P ? A.get(P.id) : null;
      const progress = practical
        ? resumeTask
          ? `${resumeTask.index + 1}단계부터 이어서 · 입력은 다시 확인해요`
          : `자가체크 ${practice.completed.length} / ${taskList.length}개 완료`
        : state.session
          ? `${state.session.index + 1} / ${state.session.ids.length}문항 진행 중`
          : latest
            ? `${latest.year}년 ${latest.label || `${latest.round}회`} · 최신 기출 ${P.questions.length}문항`
            : `오늘 복습 ${summary.due}개 · 오답 ${W.count(state)}개`;
      const rows = practical
        ? [
            ["practical", "terminal", "단계별 실기 연습", `${taskList.length}개 예제`],
            ["lab", "terminal", "실습 실험실", "직접 조작"],
            ["practicalnotes", "book", "실기 풀이 사전", "조건·설정 찾기"],
          ]
        : [
            ["quiz", "check", P ? "기출문제·문제풀이" : "문제풀이", "회차·맞춤 연습"],
            ["daily", "calendar", "오늘의 학습", `오늘 복습 ${summary.due}개`],
            ["wrong", "retry", "오답노트", `${W.count(state)}개`],
            ["game", "bolt", "산성비", "키워드 게임"],
            ["keywords", "book", "키워드 암기", `${D.keywords.length}개 카드`],
            ["theory", "book", "핵심정리", `${D.sections.length}단원`],
            ["commands", "terminal", "명령어 노트", `${D.commands.length}개`],
          ];
      main.innerHTML = `<div class="simple-study-home"><div class="page-heading"><div><h1>학습 홈</h1><p>${esc(D.examName || "네트워크관리사 2급")} · ${practical ? "실기" : "필기"}</p></div></div>
        <section class="panel simple-resume"><div><span class="simple-kicker">다음 학습</span><h2>${esc(nextTitle)}</h2><p>${progress}</p></div><a class="button primary" href="${nextLink}">학습하기 →</a></section>
        <h2 class="simple-list-heading">공부하기</h2><section class="panel simple-study-list" aria-label="학습 기능">${rows.map(([path, icon, title, status]) => `<a class="simple-study-row" href="#${path}"><span class="home-tile-icon">${homeIcon(icon)}</span><strong>${title}</strong><span class="simple-row-status">${status}</span><span aria-hidden="true">›</span></a>`).join("")}</section>
        <div class="simple-home-tools">${practical ? '<a href="#practical">응시일·학습 계획</a>' : '<a href="#materials">시험 자료</a><a href="#plan">학습 계획</a>'}<a href="#help">사용법</a><button class="link-button" data-settings>학습 설정</button></div>
        ${practical ? '<p class="simple-home-note">완료 표시는 자가체크입니다. 실제 장비와 공식 도구로도 연습하세요.</p>' : ""}</div>`;
    }
    // 학습 계획: 시험일까지 남은 날짜와 체크 상태를 화면에 투영합니다.
    function renderPlan() {
      const state = getState();
      const practicalNotice =
        !D.certificationId && window.PracticalStudy
          ? '<p class="inline-note">이 페이지는 필기 14일 계획입니다. <a href="#practical">실기 따라하기·응시일까지의 로드맵 →</a></p>'
          : "";

      const completed = state.plans.length,
        day = todayPlan();
      main.innerHTML =
        heading(
          "14-DAY STUDY PLAN",
          "하루 한 주제, 2주를 단단하게.",
          "하루 2~3시간 기준. 시간이 적다면 S영역과 오답 복습부터 챙겨요.",
          `<button class="button secondary" data-settings>${dday()} ↗</button>`,
        ) +
        practicalNotice +
        dailyCard() +
        `<p class="inline-note">${D.certificationId ? "기초 개념 확인 → 짧은 문제풀이 → 오답 복습. 14일 계획은 서비스 연습 순서이며 시험 전 범위 완주 계획이 아닙니다." : "복습 20분 → 주제 학습 40~60분 → 문제 풀이 40~50분 → 오답 20~40분"}</p><div class="plan-header"><h2 style="font-size:15px;margin:0">나의 학습 진도</h2><span class="quiz-status">${completed} / 14일 완료 · ${Math.round((completed / 14) * 100)}%</span></div><div class="progress-track"><div style="width:${(completed / 14) * 100}%"></div></div><p class="results-meta">${state.examDate ? "시험일 " + esc(state.examDate) + " · 날짜에 맞춘 추천 학습일을 표시해요." : "시험일을 설정하지 않으면 첫 미완료 학습일을 추천해요."}</p><div class="plan-list">${D.plan.map((p) => `<article class="plan-row ${state.plans.includes(p.day) ? "done" : ""} ${day === p.day ? "today" : ""}"><div class="plan-day">DAY ${String(p.day + 1).padStart(2, "0")}<br><small>D−${14 - p.day}</small></div><div class="plan-content"><h3><a href="#${p.view}">${esc(p.title)}</a>${day === p.day ? '<span class="today-tag">추천</span>' : ""}</h3><p>${esc(p.description)}</p></div><input type="checkbox" class="routine-check" data-plan="${p.day}" aria-label="Day ${p.day + 1} 학습 완료" ${state.plans.includes(p.day) ? "checked" : ""}></article>`).join("")}</div>`;
    }

    return { dashboard, renderPlan };
  }
  window.HomePages = { create };
})();
