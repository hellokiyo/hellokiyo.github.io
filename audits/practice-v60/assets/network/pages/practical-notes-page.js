/* 실기 풀이 사전: 설명과 공식 근거를 표시하며 상태/계정/실제 장비는 소유하지 않습니다. */
(function (root) {
  "use strict";
  function create({ main, esc, enabled = true }) {
    function visualGuide(id) {
      const flows = {
        subnet: [
          "IP와 /숫자 읽기",
          "블록 크기 계산",
          "네트워크·끝 주소 찾기",
          "사용 가능한 범위 확인",
        ],
        "linux-diagnostics": [
          "명령 이름 확인",
          "열 제목 읽기",
          "주소·포트 구별",
          "상태와 요구 조건 대조",
        ],
        ipv6: ["128비트 주소", "기본 헤더40바이트", "브로드캐스트 없음", "IPv4와 비교"],
        web: ["IIS 관리자", "사이트 추가", "주소·포트·경로", "문서·인증 확인"],
        dhcp: ["DHCP 관리자", "새 범위", "시작·끝·제외", "임대·게이트웨이 확인"],
        "dns-soa": ["DNS 관리자", "정방향 영역", "영역 속성·SOA", "시간 단위와 값 확인"],
        "security-policy": [
          "로컬 보안 정책",
          "지문별 정책 찾기",
          "기간·횟수·문구 입력",
          "각 항목 다시 확인",
        ],
        ftp: ["IIS 관리자", "FTP 사이트", "바인딩·경로", "고급 조건 확인"],
        services: [
          "서비스 관리자",
          "설명으로 서비스 찾기",
          "시작 유형 지정",
          "실행·중지 상태 확인",
        ],
        "users-sessions": [
          "사용자 및 그룹",
          "사용자·그룹 생성",
          "소속·옵션 설정",
          "세션 제한 확인",
        ],
        "router-users": ["enable", "show users", "회선·현재 세션 읽기", "지문대로 저장"],
        "router-secondary": ["interface 선택", "기본 IP 지정", "secondary 추가", "확인 후 저장"],
        "router-vty": ["line vty 선택", "연습 암호 지정", "login 켜기", "확인 후 저장"],
        "router-dhcp": [
          "ip dhcp pool",
          "network 주소·마스크",
          "요구한 옵션만 추가",
          "확인 후 저장",
        ],
        "link-diagnostics": [
          "인터페이스 이름",
          "ethtool 이름",
          "속도·Duplex·링크",
          "인터넷 연결과 구별",
        ],
      };
      const steps = flows[id];
      if (!steps) return "";
      return `<section class="practical-visual-guide" aria-label="한눈에 보는 순서"><h3>이 순서로 하면 돼요</h3><ol class="practical-flow">${steps.map((label, index) => `<li><b>${index + 1}</b><span>${esc(label)}</span></li>`).join("")}</ol></section>`;
    }
    function render(id) {
      if (!enabled) {
        main.innerHTML =
          '<section class="panel"><h1>네트워크관리사 2급 실기 전용 설명입니다.</h1><a href="#exams">시험 선택</a></section>';
        return;
      }
      const lessons = root.PracticalNotes.lessons,
        selected = lessons.find((item) => item.id === id);
      main.innerHTML = `<div class="page-heading"><div><h1>실기 풀이 사전</h1><p>조건을 읽고 → 설정 위치를 찾고 → 적용 결과 확인하기</p></div><a class="button secondary" href="#practical">따라하기·계획</a></div><p class="inline-note">직접 작성한 유형 설명입니다. 공식 기출 원문·전체 Windows 모형이 아닙니다. 실제 조작은 공식 도구에서 연습하고, 개인 암호는 입력하지 마세요.</p>${selected ? `<article class="panel practical-note"><a class="text-button" href="#practicalnotes">← 전체 유형</a><h2>${esc(selected.title)}</h2><p>${esc(selected.summary)}</p>${visualGuide(selected.id)}<details class="practical-instructions"><summary>단계별 설명과 주의점 보기</summary><ol>${selected.steps.map((step) => `<li>${esc(step)}</li>`).join("")}</ol></details>${selected.code ? `<div class="practical-terminal"><div>자체 명령 예제 · 실제 실행 아님</div><pre>${esc(selected.code)}</pre></div>${selected.id.startsWith("router-") ? '<a class="button secondary" href="#lab/router">라우터 콘솔에서 연습 →</a>' : ""}` : ""}<details><summary>공식 기술 근거</summary>${selected.sources.map((source) => `<p><a href="${esc(source.url)}" target="_blank" rel="noopener">${esc(source.title)} ↗</a></p>`).join("")}</details></article>` : `<label class="practical-note-search" for="practical-note-search">어떤 설정을 찾나요?<input id="practical-note-search" type="search" autocomplete="off" placeholder="예: DNS, 주소, 암호, DHCP"></label><p id="practical-note-count" role="status">${lessons.length}개 유형</p><p id="practical-note-empty" hidden>찾는 설명이 없어요. 짧은 단어로 다시 찾아보세요.</p><div class="practical-tasks">${lessons.map((item) => `<a class="panel practical-note-link" data-practical-note="${item.id}" href="#practicalnotes/${item.id}"><h2>${esc(item.title)}</h2><p>${esc(item.summary)}</p><span>설정 위치와 확인 방법 →</span></a>`).join("")}</div>`}`;
    }
    function handleInput(event) {
      if (!enabled || event.target.id !== "practical-note-search") return false;
      const query = event.target.value.trim().toLocaleLowerCase();
      const lessons = new Map(root.PracticalNotes.lessons.map((item) => [item.id, item]));
      let count = 0;
      main.querySelectorAll("[data-practical-note]").forEach((card) => {
        const item = lessons.get(card.dataset.practicalNote);
        const text = [item.title, item.summary, ...item.steps].join(" ").toLocaleLowerCase();
        card.hidden = !text.includes(query);
        if (!card.hidden) count++;
      });
      main.querySelector("#practical-note-count").textContent = `${count}개 유형`;
      main.querySelector("#practical-note-empty").hidden = count > 0;
      return true;
    }
    return { render, handleInput };
  }
  root.PracticalNotesPage = { create };
})(typeof window !== "undefined" ? window : globalThis);
