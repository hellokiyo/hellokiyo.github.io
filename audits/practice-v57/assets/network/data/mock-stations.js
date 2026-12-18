// 자체 제작 작업 명세. 문제지와 입력 폼, 판정이 한 명세를 공유한다.
(function (root) {
  "use strict";
  const field = (label, answer, choices, alternatives = []) => ({
    label,
    answer,
    choices,
    alternatives,
  });
  const toggle = ["사용", "사용 안 함"];
  const station = (title, prompt, fields, explanation, type = "form") => ({
    kind: "station",
    title,
    prompt,
    fields,
    explanation,
    type,
    points: 5.5,
  });
  function create() {
    const stations = [
      station(
        "IPv4 속성 · VLSM",
        "10.36.8.0/24에 제작실 54대, 편집실 26대, 창고 9대를 수용합니다. 큰 구간부터 가장 낮은 주소에 빈틈없이 최소 크기로 배정하세요. 편집실의 마지막 사용 가능 주소로 PC를 설정합니다.",
        [field("IP 주소", "10.36.8.94"), field("서브넷 마스크", "255.255.255.224")],
        "제작실은 /26으로 .0~63, 편집실은 /27로 .64~95입니다. .95는 브로드캐스트입니다.",
      ),
      station(
        "DHCP · 새 범위",
        "전시동 단말에 Gallery 범위를 만드세요. 10.36.9.10부터 .210까지 /24로 배포하고 .20~.29는 장비용으로 비웁니다. 6시간마다 임대가 끝납니다. 같은 망의 .1을 라우터로, .4와 .5를 순서대로 DNS로 지정하고 활성화하세요.",
        [
          field("범위 이름", "Gallery"),
          field("시작 IP", "10.36.9.10"),
          field("끝 IP", "10.36.9.210"),
          field("마스크", "255.255.255.0"),
          field("제외 시작", "10.36.9.20"),
          field("제외 끝", "10.36.9.29"),
          field("임대 시간 (시)", "6"),
          field("라우터", "10.36.9.1"),
          field("기본 DNS", "10.36.9.4"),
          field("보조 DNS", "10.36.9.5"),
          field("범위 상태", "활성", ["비활성", "활성"]),
        ],
        "제외 구간은 임대 풀 내부입니다. 임대 단위와 DNS 순서까지 확인합니다.",
      ),
      station(
        "IIS · 웹 게시",
        "D:\\Museum 폴더를 Exhibit 이름으로 10.36.10.8의 HTTP 8181 포트에 게시합니다. 10.36.12.0/24 관람실만 접근할 수 있게 하세요.",
        [
          field("사이트 이름", "Exhibit"),
          field("실제 경로", "D:\\Museum"),
          field("바인딩 IP", "10.36.10.8"),
          field("포트", "8181"),
          field("허용 네트워크", "10.36.12.0"),
          field("마스크", "255.255.255.0"),
          field("목록에 없는 요청", "거부", ["허용", "거부"]),
        ],
        "허용 대역 추가와 미지정 요청 거부가 함께 필요합니다.",
      ),
      station(
        "DNS · 정방향 조회",
        "studio.test 영역에서 catalog를 10.36.10.8에 연결합니다. book으로도 같은 호스트가 열리도록 별칭을 추가하세요. 주 서버는 ns1.studio.test, 일련번호는 24입니다.",
        [
          field("영역", "studio.test"),
          field("SOA 주 서버", "ns1.studio.test"),
          field("일련번호", "24"),
          field("A 이름", "catalog"),
          field("IPv4", "10.36.10.8"),
          field("CNAME 별칭", "book"),
          field("대상 FQDN", "catalog.studio.test", null, ["catalog.studio.test."]),
        ],
        "A 레코드는 주소를 가리키고 CNAME은 다른 이름을 가리킵니다.",
      ),
      station(
        "IIS · FTP 연결 제한",
        "촬영본 수신용 Lens 사이트를 E:\\Shots 경로에 만듭니다. 10.36.10.12의 2125 포트를 사용합니다. 데이터 채널은 75초, 동시 접속은 16개까지로 제한하고 소켓 풀링은 끄세요.",
        [
          field("이름", "Lens"),
          field("실제 경로", "E:\\Shots"),
          field("IP 주소", "10.36.10.12"),
          field("포트", "2125"),
          field("데이터 채널 제한 (초)", "75"),
          field("소켓 풀링", "사용 안 함", toggle),
          field("최대 동시 연결 수", "16"),
        ],
        "시간 제한은 초 단위이고 연결 수는 동시에 열 수 있는 세션 수입니다.",
      ),
      station(
        "로컬 보안 정책 · 계정",
        "공용 키오스크를 인계합니다. 기본 제공 관리자 이름을 StageOps로 바꾸고 방문자용 Guest 로그인을 차단하세요.",
        [
          field("Administrator의 새 이름", "StageOps"),
          field("Guest 계정 상태", "사용 안 함", toggle),
        ],
        "관리자 이름 변경과 Guest 비활성화는 별개 설정입니다.",
      ),
      station(
        "서비스 관리",
        "인쇄 장치가 없는 열람 전용 단말입니다. 인쇄 대기열을 관리하는 서비스를 찾아 지금 멈추고 다시 시작되지 않게 하세요.",
        [
          field("대상 서비스", "Print Spooler", [
            "Windows Search",
            "Print Spooler",
            "Windows Audio",
            "DHCP Client",
          ]),
          field("현재 상태", "중지됨", ["실행 중", "중지됨"]),
          field("시작 유형", "사용 안 함", ["자동", "수동", "사용 안 함"]),
        ],
        "Print Spooler가 인쇄 작업을 관리합니다. 중지와 시작 유형을 모두 바꿉니다.",
      ),
      station(
        "구간별 전달 주소",
        "노트북 ── 스위치 ── 게이트웨이 ── 원격 서버\n노트북이 다른 망의 서버에 보낸 첫 프레임입니다. NAT가 없을 때 각 목적지의 장치명을 적으세요.",
        [
          field("A · 목적지 MAC의 소유 장치", "게이트웨이", null, ["라우터", "기본 게이트웨이"]),
          field("B · 목적지 IP의 소유 장치", "원격 서버", null, ["서버", "원격서버"]),
        ],
        "한 홉의 프레임은 게이트웨이로 향하고 IP 패킷은 서버로 향합니다.",
      ),
      station(
        "Windows · 주소 확인",
        "실습 PC의 네트워크 어댑터별 IP와 물리 주소 대응표를 먼저 확인합니다. Windows arp 명령과 옵션을 한 줄로 적으세요.",
        [field("C:\\>", "arp -a", null, ["arp -g"])],
        "arp -a와 arp -g는 현재 ARP 항목을 표시합니다.",
      ),
      station(
        "서버 운영 방식",
        "세 팀의 운영 조건에 맞는 호스팅 방식을 각각 쓰세요.",
        [
          field("A · 물리 장비 한 대를 독점 임대", "서버 호스팅", null, [
            "서버호스팅",
            "전용 서버 호스팅",
            "전용 서버",
            "전용서버",
          ]),
          field("B · 관리형 웹 공간 일부만 임대", "웹 호스팅", null, ["웹호스팅", "공유 호스팅"]),
          field("C · 필요할 때 가상 인스턴스를 늘리고 사용량 과금", "클라우드 호스팅", null, [
            "클라우드",
            "클라우드호스팅",
            "클라우드 서버",
          ]),
        ],
        "전용 장비, 공유 웹 공간, 탄력적 가상 자원 순서입니다.",
      ),
      station(
        "패킷 전달 방식",
        "각 경로에 해당하는 전송 방식을 연결하세요.",
        [
          field("A · 발신자 → 가입한 그룹만", "멀티캐스트"),
          field("B · 발신자 → 특정 한 대", "유니캐스트"),
          field("C · 발신자 → 같은 주소를 공유하는 노드 중 최적 한 대", "애니캐스트"),
          field("D · 발신자 → 같은 IPv4 방송 영역 전체", "브로드캐스트"),
        ],
        "그룹 가입은 멀티캐스트, 동일 주소의 최적 경로 선택은 애니캐스트입니다.",
        "match",
      ),
      station(
        "Linux · 파일 검색",
        "정기 보관 대상인 일반 파일을 찾습니다. /srv 안에서 media 소유이고 이름이 .log로 끝나는 파일만 검색하세요.\nfind /srv (A) media (B) f (C) '*.log'",
        [field("A", "-user"), field("B", "-type"), field("C", "-name")],
        "소유자, 파일 종류, 이름 패턴을 순서대로 지정합니다.",
      ),
      station(
        "망 분리 설계",
        "관람객 단말과 내부 편집 장비를 분리합니다. 관람객은 안내 서버의 HTTPS만 이용하며 상위 링크 하나가 끊겨도 운영해야 합니다. 적절한 조치를 모두 고르세요.",
        [
          ["관람객과 편집실에 서로 다른 VLAN 할당", true],
          ["모든 단말을 한 브로드캐스트 영역에 배치", false],
          ["관람객 망에서 안내 서버 TCP 443만 허용", true],
          ["두 구간에 동일한 관리 암호 공유", false],
          ["독립된 예비 업링크와 장애 전환 구성", true],
          ["기본 정책으로 모든 구간 간 접근 허용", false],
        ].map(([label, ok]) => field(label, ok ? "선택" : "제외")),
        "망 분리, 최소 허용 정책, 경로 이중화가 각각 필요합니다.",
        "multi",
      ),
      station(
        "라우터의 저장 공간",
        "전원을 껐다 켤 때 장비가 읽는 자료를 저장 위치와 연결하세요. 카드를 끌어 놓거나 목록에서 고르세요.",
        [
          field("A · 운영체제 이미지 파일", "Flash"),
          field("B · 현재 경로표와 실행 설정", "RAM"),
          field("C · 초기 부팅 코드", "ROM"),
          field("D · 재시작 때 불러올 저장 설정", "NVRAM"),
        ],
        "RAM의 실행 설정은 휘발됩니다. 저장 명령을 수행하면 다음 부팅에 사용할 설정이 NVRAM에 남습니다.",
        "match",
      ),
    ];
    // 설정 탭은 순서대로 필드의 시작 위치를 지정한다.
    const tools = [
      ["네트워크 연결", [["TCP/IPv4 속성", 0]]],
      [
        "DHCP · IPv4",
        [
          ["새 범위", 0],
          ["제외 범위", 4],
          ["임대 기간", 6],
          ["범위 옵션", 7],
          ["활성화", 10],
        ],
      ],
      [
        "IIS · 사이트",
        [
          ["웹 사이트 추가", 0],
          ["IP 주소 제한", 4],
        ],
      ],
      [
        "DNS · 정방향 영역",
        [
          ["영역 속성", 0],
          ["새 호스트", 3],
          ["새 별칭", 5],
        ],
      ],
      [
        "IIS · FTP",
        [
          ["사이트 추가", 0],
          ["고급 설정", 4],
        ],
      ],
      ["로컬 정책", [["보안 옵션", 0]]],
      ["서비스 (로컬)", [["서비스 속성", 0]]],
    ];
    tools.forEach(([tool, tabs], i) => Object.assign(stations[i], { tool, tabs }));
    return stations;
  }
  function inspect(item) {
    const controls = Array.from(item.node?.querySelectorAll("[data-station-field]") || []);
    return item.fields.map((f, i) => {
      const control = controls[i];
      const value = control
        ? item.type === "multi"
          ? control.checked
            ? "선택"
            : "제외"
          : control.value.trim().replace(/\s+/g, " ")
        : "";
      return {
        label: f.label + " · 내 답 " + (value || "미응답") + " / 정답 " + f.answer,
        ok: [f.answer, ...f.alternatives].some((a) =>
          item.title.startsWith("Linux") ? a === value : a.toLowerCase() === value.toLowerCase(),
        ),
      };
    });
  }
  function mount(item, esc) {
    const choices = item.type === "match" ? item.fields.map((f) => f.answer).sort() : [];
    const cards = choices.map((c) => '<span draggable="true">' + esc(c) + "</span>").join("");
    const rows = item.fields.map((f) => {
      const options = f.choices || choices;
      const input =
        item.type === "multi"
          ? '<input type="checkbox" data-station-field>'
          : options.length
            ? '<select data-station-field><option value="">선택하세요</option>' +
              options.map((v) => "<option>" + esc(v) + "</option>").join("") +
              "</select>"
            : '<input data-station-field autocomplete="off" spellcheck="false">';
      return "<label><span>" + esc(f.label) + "</span>" + input + "</label>";
    });
    const settings = item.tabs
      ? '<div class="station-console"><aside><b>' +
        esc(item.tool) +
        "</b>" +
        item.tabs
          .map(
            ([name], i) =>
              '<button type="button" data-tool-tab="' +
              i +
              '" aria-pressed="' +
              (i === 0) +
              '">' +
              esc(name) +
              "</button>",
          )
          .join("") +
        "</aside><div>" +
        item.tabs
          .map(
            ([name, start], i) =>
              "<fieldset " +
              (i ? "hidden" : "") +
              "><legend>" +
              esc(name) +
              "</legend>" +
              rows.slice(start, item.tabs[i + 1]?.[1]).join("") +
              "</fieldset>",
          )
          .join("") +
        '<div class="station-steps"><button type="button" data-step="-1" disabled>이전</button><button type="button" data-step="1">' +
        (item.tabs.length === 1 ? "확인" : "다음 →") +
        "</button></div></div></div>"
      : rows.join("");
    item.node.innerHTML =
      '<div class="station-body"><h3>' +
      esc(item.title) +
      "</h3><p>" +
      esc(item.prompt) +
      '</p><div class="station-cards">' +
      cards +
      "</div>" +
      settings +
      "</div>";
    if (item.tabs) {
      const tabs = [...item.node.querySelectorAll("[data-tool-tab]")];
      const panels = [...item.node.querySelectorAll("fieldset")];
      const steps = [...item.node.querySelectorAll("[data-step]")];
      let current = 0;
      function show(index) {
        if (index === tabs.length) {
          item.node.closest(".full-mock")?.querySelector('[data-full-action="save"]')?.click();
          return;
        }
        current = index;
        tabs.forEach((tab, i) => {
          tab.setAttribute("aria-pressed", String(i === index));
          panels[i].hidden = i !== index;
        });
        steps[0].disabled = !index;
        steps[1].textContent = index === tabs.length - 1 ? "확인" : "다음 →";
      }
      tabs.forEach((tab, i) => {
        tab.onclick = () => show(i);
        tab.oncontextmenu = (e) => {
          e.preventDefault();
          show(i);
        };
      });
      steps.forEach((step) => (step.onclick = () => show(current + Number(step.dataset.step))));
    }
    item.node.addEventListener("dragstart", (e) =>
      e.dataTransfer.setData("text/plain", e.target.textContent),
    );
    item.node.addEventListener("dragover", (e) => {
      if (e.target.closest("label")) e.preventDefault();
    });
    item.node.addEventListener("drop", (e) => {
      e.preventDefault();
      const select = e.target.closest("label")?.querySelector("select"),
        value = e.dataTransfer.getData("text/plain");
      if (select && choices.includes(value)) select.value = value;
    });
  }
  root.MockStations = { create, inspect, mount };
})(typeof window === "undefined" ? globalThis : window);
