/* 순서형 시험의 고정형과 변형 5종. 새 시험 시작 때만 추첨한다. */
(function (root) {
  "use strict";
  const sites = ["기본", "항만", "식물원", "도서관", "천문대", "경기장"];
  const codes = ["Base", "Port", "Flora", "Book", "Star", "Arena"];
  const services = [
    "Print Spooler",
    "Remote Registry",
    "Windows Time",
    "Windows Search",
    "Fax",
    "Bluetooth Support Service",
  ];
  const clues = [
    "",
    "원격 레지스트리 편집",
    "시스템 시각 동기화",
    "파일 검색 색인 생성",
    "팩스 송수신",
    "블루투스 장치 검색과 연결",
  ];
  const linux = [
    ["", ""],
    [
      "소유 그룹이 staff이고 이름이 .csv로 끝나는 디렉터리",
      "(A) staff (B) d (C) '*.csv'",
      "-group",
      "-type",
      "-name",
    ],
    [
      "이름이 scan으로 시작하는 ops 소유 일반 파일",
      "(A) 'scan*' (B) ops (C) f",
      "-name",
      "-user",
      "-type",
    ],
    [
      "일반 파일 중 7일보다 오래전에 수정된 .bak 파일",
      "(A) f (B) +7 (C) '*.bak'",
      "-type",
      "-mtime",
      "-name",
    ],
    ["이름이 tmp인 비어 있는 디렉터리", "(A) tmp (B) d (C)", "-name", "-type", "-empty"],
    [
      "소유자가 web이고 크기가 5MiB를 초과하는 일반 파일",
      "(A) web (B) +5M (C) f",
      "-user",
      "-size",
      "-type",
    ],
  ];
  const commands = [
    [],
    ["DNS 확인자 캐시를 비우는 ipconfig 명령", "ipconfig /flushdns"],
    ["모든 어댑터의 상세 구성을 보는 ipconfig 명령", "ipconfig /all"],
    ["숫자 주소로 라우팅 테이블을 출력하는 route 명령", "route print"],
    ["DNS 확인자 캐시를 표시하는 ipconfig 명령", "ipconfig /displaydns"],
    ["기본 DNS 서버에 map.test 주소를 질의하는 nslookup 명령", "nslookup map.test"],
  ];
  function vary(item, n, number) {
    const code = codes[n],
      site = sites[n],
      net = "10." + (40 + n) + ".";
    function set(prompt, values, explanation) {
      item.prompt = prompt;
      if (explanation) item.explanation = explanation;
      values.forEach((answer, index) => {
        const field = item.fields[index];
        field.answer = String(answer);
        field.alternatives = [];
      });
    }
    if (number === 2) {
      const size = [0, 16, 32, 64, 16, 32][n],
        base = [0, 32, 64, 128, 64, 128][n],
        last = base + size - 2;
      set(
        `${site} ${net}8.0/24에서 관리실 ${base - 6}대, 매표소 ${size - 4}대를 큰 구간부터 가장 낮은 주소에 최소 크기로 연속 배정합니다. 매표소 마지막 호스트 주소와 마스크를 적용하세요.`,
        [net + "8." + last, "255.255.255." + (256 - size)],
        `관리실이 ${base}개 주소를 차지합니다. 매표소는 .${base}부터 .${last + 1}까지이며 마지막 주소는 방송용입니다.`,
      );
    } else if (number === 3) {
      const prefix = net + "9.",
        end = 200 + n,
        hours = n + 7;
      set(
        `${site}의 ${code} 범위를 ${prefix}10~.${end} (/24)로 만들고 .30~.39는 제외하세요. 임대 ${hours}시간, 게이트웨이 .1, DNS .2와 .3을 순서대로 등록하고 활성화하세요.`,
        [
          code,
          prefix + 10,
          prefix + end,
          "255.255.255.0",
          prefix + 30,
          prefix + 39,
          hours,
          prefix + 1,
          prefix + 2,
          prefix + 3,
          "활성",
        ],
      );
    } else if (number === 4) {
      const path = "D:\\Sites\\" + code;
      set(
        `${site} 안내 사이트 ${code}를 ${path}에서 게시하세요. HTTP ${net}10.8:${8100 + n}을 사용하고 ${net}12.0/24만 허용하세요.`,
        [code, path, net + "10.8", 8100 + n, net + "12.0", "255.255.255.0", "거부"],
      );
    } else if (number === 5) {
      const zone = code.toLowerCase() + ".test";
      set(
        `${zone} 영역의 주 서버는 ns.${zone}, 일련번호는 ${30 + n}입니다. info 호스트를 ${net}10.8에 연결하고 map을 info의 별칭으로 만드세요.`,
        [zone, "ns." + zone, 30 + n, "info", net + "10.8", "map", "info." + zone],
      );
    } else if (number === 6) {
      const path = "E:\\Inbox\\" + code;
      set(
        `${site} FTP 사이트 ${code}의 경로는 ${path}, 바인딩은 ${net}10.12:${2200 + n}입니다. 데이터 채널 제한 ${60 + n * 5}초, 동시 연결 ${10 + n}개로 설정하고 소켓 풀링을 해제하세요.`,
        [code, path, net + "10.12", 2200 + n, 60 + n * 5, "사용 안 함", 10 + n],
      );
    } else if (number === 7) {
      set(
        `${site} 공용 PC의 Administrator 이름을 ${code}Ops로 변경하고 Guest 계정 사용을 막으세요.`,
        [code + "Ops", "사용 안 함"],
      );
    } else if (number === 8) {
      set(
        `${site}의 격리된 훈련용 PC에서 ${clues[n]} 기능이 필요 없어졌습니다. 해당 서비스를 중지하고 시작 유형을 사용 안 함으로 설정하세요.`,
        [services[n], "중지됨", "사용 안 함"],
        services[n] + "의 실행 상태와 시작 유형을 따로 확인합니다.",
      );
    } else if (number === 9) {
      const source = ["", "안내 PC", "온실 센서", "대출대", "망원경", "중계기"][n],
        dest = code + "Server";
      const local = n % 2 === 1;
      set(
        source +
          " ── 스위치 ── " +
          (local ? "" : "게이트웨이 ── ") +
          dest +
          "\n" +
          source +
          "가 " +
          (local ? "같은 서브넷의 " : "다른 서브넷의 ") +
          dest +
          "에 보냅니다. NAT 없이 출발 시점의 주소에 해당하는 장치명을 적으세요.",
        [local ? dest : "게이트웨이", n === 3 ? source : dest],
        local
          ? "같은 서브넷에서는 목적지 장치의 MAC 주소를 사용합니다."
          : "다른 망으로 나갈 때 첫 프레임은 게이트웨이로 보냅니다.",
      );
      if (n === 3) item.fields[1].label = "B · 출발지 IP의 소유 장치";
    } else if (number === 10) {
      const [prompt, answer] = commands[n];
      set(
        prompt + "을 한 줄로 입력하세요.",
        [answer],
        answer + " 명령으로 해당 작업을 수행합니다.",
      );
      item.title = "Windows · 명령 프롬프트";
    } else if (number === 13) {
      const [prompt, line, ...answers] = linux[n];
      set(
        "/data 아래에서 " + prompt + "를 찾습니다. 빈칸에 옵션을 쓰세요.\nfind /data " + line,
        answers,
        "명령의 빈칸 순서대로 " + answers.join(", ") + "입니다.",
      );
    } else {
      // 단서와 정답을 묶어 이동하고, 화면에 표시되는 문자와 보기도 함께 갱신한다.
      const fields = item.fields.slice();
      if (number === 14) {
        const [group, resource, port] = [
          [],
          ["창고 스캐너", "재고 API", 443],
          ["관수 센서", "수집기", 8883],
          ["열람실 단말", "내부 DNS", 53],
          ["분석 PC", "자료 전송 서버", 22],
          ["전광판", "시간 서버", 123],
        ][n];
        item.prompt =
          group +
          "와 사무망을 분리하고 " +
          resource +
          "의 " +
          port +
          "번 포트만 허용해야 합니다. 회선 하나의 장애에도 대비하세요. 적절한 항목을 모두 선택하세요.";
        const choices = [
          group + " 전용 VLAN 구성",
          "사무망과 같은 VLAN에 연결",
          resource + "의 " + port + "번 포트만 예외 허용",
          "모든 목적지에 " + port + "번 포트 허용",
          "서로 다른 경로로 회선을 이중화",
          "장애 대비용 회선 없이 대역폭만 두 배로 증가",
        ];
        fields.forEach((field, index) => (field.label = choices[index]));
      }
      if (number === 11)
        fields[n % 3].label =
          "X · " +
          [
            "다른 고객과 물리 장비를 공유하지 않는 " + site + " 관리 서버 임대",
            "호스팅 업체의 공용 웹 공간에 " + site + " 소개 페이지만 업로드",
            site + " 행사 때만 가상 서버를 늘리고 쓴 만큼 지불",
          ][n % 3];
      if (number === 12)
        fields[n % 4].label =
          "X · " +
          [
            site + " 중계에 가입한 수신자에게만 동시 전송",
            site + " 담당자 한 명의 고유 IP로만 전송",
            site + "에서 공통 IP로 요청하면 경로상 최적인 거점 하나가 응답",
            site + " 단말의 같은 서브넷 전체를 향한 IPv4 전송",
          ][n % 4];
      if (number === 15)
        fields[n % 4].label =
          "X · " +
          [
            site + " 라우터의 시스템 이미지가 저장된 공간",
            "전원이 끊기면 사라지는 " + site + " 장비의 실행 구성",
            site + " 장비의 전원 투입 직후 진단 코드",
            "재부팅 후 복구할 " + site + " 장비의 startup-config",
          ][n % 4];
      const orders =
        fields.length === 3
          ? ["012", "021", "102", "120", "201", "210"]
          : ["0123", "1032", "2301", "3120", "1203", "3012"];
      const indices =
        number === 14
          ? fields.map((_, i) => (i + [0, 1, 4, 5, 2, 3][n]) % fields.length)
          : [...orders[n]].map(Number);
      item.fields = indices.map((index, i) => ({
        ...fields[index],
        origin: index,
        label:
          number === 14
            ? fields[index].label
            : String.fromCharCode(65 + i) + fields[index].label.slice(1),
      }));
      item.prompt = site + " 훈련 · " + item.prompt;
      if (number === 11)
        item.explanation =
          "물리 장비 전용은 서버 호스팅, 웹 공간 공유는 웹 호스팅, 탄력적 자원은 클라우드 호스팅입니다.";
    }
  }
  function cable(n) {
    const ends = [
      "자료실 스위치와 출입 단말",
      "항만 단말과 스위치",
      "온실 스위치 두 대",
      "대출대와 스위치",
      "관측 PC 두 대",
      "중계실 허브 두 대",
    ];
    const type = ["B", "A", "B", "B", "A", "B"][n],
      cross = [2, 4, 5].includes(n);
    const pins =
      type === "A"
        ? ["흰초", "초", "흰주", "파", "흰파", "주", "흰갈", "갈"]
        : ["흰주", "주", "흰초", "파", "흰파", "초", "흰갈", "갈"];
    return {
      pins,
      prompt:
        ends[n] +
        "를 " +
        (cross ? "교차" : "직결") +
        " 케이블로 연결합니다. 첫 끝은 T568" +
        (cross ? (type === "A" ? "B" : "A") : type) +
        "입니다. 반대쪽 핀 1~8을 완성하세요.",
    };
  }
  function prepare(items, data, version) {
    const pick = () => (version === "mix" ? 1 + Math.floor(Math.random() * 5) : Number(version));
    Object.assign(items[0], cable(pick()));
    for (let i = 1; i < 15; i++) {
      const item = items[i],
        n = pick();
      if (n) vary(item, n, i + 1);
      if (item.target)
        Object.keys(item.target).forEach((key, j) => (item.target[key] = item.fields[j].answer));
    }
    const groups = [
      ["description", "ip", "secondary", "clock", "bandwidth", "timeout"],
      ["default-gateway", "dhcp-pool", "vty", "hostname", "console", "activate"],
      ["interfaces", "route", "flash", "processes", "users", "default-gateway"],
    ];
    groups.forEach((ids, i) => {
      const n = pick(),
        device = i === 1 ? 1 : 2,
        source = data.router.find((task) => task.id === ids[n]);
      const task = root.EmulatorExercises.routerVariant(source, () => n / 10);
      const item = items[15 + i];
      item.task = {
        ...task,
        device,
        prompt: task.prompt
          .replace(/ROUTER1의 /i, "")
          .replace("테이블를", "테이블을")
          .replace("목록를", "목록을"),
      };
      item.title = "라우터 · " + task.title;
      item.prompt =
        "ROUTER " + device + " · " + item.task.prompt + "\n작업 후 startup-config에 저장하세요.";
    });
  }
  root.MockVariants = { prepare };
})(typeof window === "undefined" ? globalThis : window);
