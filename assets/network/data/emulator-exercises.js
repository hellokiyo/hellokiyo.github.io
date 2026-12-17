/* 사용자 고정 문제와 자체 변형 문제의 단일 목표값. 화면 지문과 채점이 같은 객체를 읽습니다.
   변형은 기출 원문이 아니며 create의 RNG를 주입하여 경계·일관성을 검증할 수 있습니다. */
(function (root) {
  "use strict";
  const clone = (value) => JSON.parse(JSON.stringify(value));
  const base = {
    network: {
      ip: "172.16.150.115",
      mask: "255.255.252.0",
      gateway: "192.169.100.254",
      dns: "200.100.100.200",
      gateway2: "192.168.100.253",
      dns2: "201.100.100.201",
    },
    dns: {
      zone: "icqa.or.kr",
      primary: "ns.icqa.or.kr",
      admin: "admin.icqa.or.kr",
      serial: 10,
      refresh: 900,
      retry: 600,
      expire: 86400,
      minimum: 3600,
      address: "192.168.100.20",
    },
    dhcp: {
      name: "네트워크관리사",
      description: "한국정보통신자격협회",
      subnet: "192.168.106",
      start: "192.168.106.1",
      end: "192.168.106.254",
      excludeStart: "192.168.106.2",
      excludeEnd: "192.168.106.25",
      days: 8,
      prefix: 24,
      mask: "255.255.255.0",
      gateway: "192.168.106.1",
      reservationIp: "192.168.106.200",
      reservationName: "Example",
      mac: "ff-ff-ff-ff-ff-ff",
      reservationDescription: "예약",
    },
    ftp: {
      name: "ICQA",
      path: "C:\\inetpub\\ftproot",
      ip: "192.168.100.10",
      port: 2121,
      ruleIp: "200.115.100.0",
      prefix: 24,
      limit: "최대 접속 인원수를 초과하였습니다.",
    },
    web: {
      name: "ICQA",
      path: "C:\\inetpub\\ftproot",
      ip: "192.168.100.10",
      port: 80,
      host: "www.icqa.or.kr",
      ruleIp: "192.168.100.0",
      prefix: 24,
    },
    users: {
      id: "ICQA",
      fullName: "전체관리자",
      description: "한국정보통신자격협회",
      group: "Administrators",
      home: "C:\\icqa",
    },
    policy: { minAge: 10, maxAge: 20, threshold: 3, duration: 30, reset: 30 },
    services: { service: "Telnet", startup: "disabled", running: false, legacy: true },
  };
  const titles = {
    network: "TCP/IP 문제",
    dns: "DNS 문제",
    dhcp: "윈도우 서버 DHCP 설정",
    ftp: "윈도우 서버 IIS FTP 서버 설정",
    web: "윈도우 서버 IIS 웹 사이트 추가 및 설정",
    users: "윈도우 서버 계정 추가",
    policy: "윈도우 서버 로컬 보안정책 설정",
    services: "윈도우 서버 서비스 설정",
  };
  function describe(id, t) {
    const lines =
      id === "network"
        ? [
            `IP 주소 : ${t.ip}`,
            `서브넷 마스크 : ${t.mask}`,
            `기본 게이트웨이 : ${t.gateway}`,
            `DNS : ${t.dns}`,
            `추가 게이트웨이 : ${t.gateway2}`,
            `보조 DNS : ${t.dns2}`,
          ]
        : id === "dns"
          ? [
              `정방향 영역 : ${t.zone}`,
              `SOA 주 서버 : ${t.primary} / 책임자 : ${t.admin}`,
              `일련번호 : ${t.serial}`,
              `새로 고침 : ${t.refresh / 60}분 / 다시 시도 : ${t.retry / 60}분`,
              `만료 : ${t.expire / 86400}일 / 최소 TTL : ${t.minimum / 3600}시간`,
              `www A : ${t.address}`,
              `ftp CNAME : www.${t.zone}`,
            ]
          : id === "dhcp"
            ? [
                `범위이름 : ${t.name}`,
                `설명 : ${t.description}`,
                `분배할 주소 범위 : ${t.start} ~ ${t.end}`,
                `제외할 주소 범위 : ${t.excludeStart} ~ ${t.excludeEnd}`,
                `임대기간 : ${t.days}일`,
                `서브넷 마스크 : ${t.mask} (${t.prefix}bit)`,
                `게이트웨이 : ${t.gateway}`,
                `예약 IP : ${t.reservationIp} / 예약이름 : ${t.reservationName}`,
                `예약 MAC주소 : ${t.mac} / 설명 : ${t.reservationDescription}`,
                "모두 설정한 뒤 활성화하시오.",
              ]
            : id === "ftp"
              ? [
                  `FTP 사이트 이름 : ${t.name}`,
                  `실제경로 : ${t.path}`,
                  `IP주소 : ${t.ip} / 포트 : ${t.port}`,
                  "액세스 허용 : 익명 사용자 (읽기 권한만)",
                  `액세스 거부 IP주소 : ${t.ruleIp}/${t.prefix}`,
                  `최대 연결 수 메시지 : ${t.limit}`,
                ]
              : id === "web"
                ? [
                    `웹사이트 이름 : ${t.name}`,
                    `실제 경로 : ${t.path}`,
                    `웹사이트 IP 주소 : ${t.ip}`,
                    `포트 : ${t.port}`,
                    `호스트 이름 : http://${t.host}`,
                    `액세스 허용 IP 주소 : ${t.ruleIp}/${t.prefix}`,
                  ]
                : id === "users"
                  ? [
                      `ID : ${t.id}`,
                      "Password : 제공된 연습 암호 (새 사용자 창에서 확인)",
                      `전체 이름 : ${t.fullName}`,
                      `설명 : ${t.description}`,
                      "사용자가 암호를 변경할 수 없음",
                      "암호 사용 기간 제한 없음",
                      `소속그룹 : ${t.group}`,
                      `홈 폴더 로컬경로 : ${t.home}`,
                    ]
                  : id === "policy"
                    ? [
                        `패스워드는 최소 ${t.minAge}일에서 최대 ${t.maxAge}일 사용`,
                        `로그온 ${t.threshold}번 실패 시 ${t.duration}분간 계정 잠금`,
                        `계정 잠금 수를 원래대로 설정하는 시간 : ${t.reset}분 (연습 보충 조건)`,
                      ]
                    : t.legacy
                      ? [
                          "원격 사용자가 Telnet을 이용하여 파일을 삭제하여 왔으나 정책이 변경되어 원격 사용자가 더 이상 로그온 할 필요가 없어졌다.",
                          "해당 기능을 중지시키고, 다시 시작할 수 없게 설정하시오.",
                          "구형 문제 재현입니다. 현재 Windows에 Telnet 서버가 있다고 가정하지 않습니다.",
                        ]
                      : [
                          `${t.service} 서비스를 더 이상 사용하지 않는 테스트 서버입니다.`,
                          "서비스를 중지하고, 시작 유형을 ‘사용 안 함’으로 설정하시오.",
                          "자체 제작 예제입니다. 실제 PC의 서비스를 끄라는 안내가 아닙니다.",
                        ];
    return { title: titles[id], lines, variant: !!t.variant };
  }
  function create(random = Math.random) {
    const targets = clone(base);
    const integer = (min, max) =>
      min + Math.floor(Math.min(0.999999, Math.max(0, random())) * (max - min + 1));
    function shuffle(id) {
      const t = clone(base[id]),
        n = integer(20, 90);
      if (id === "network")
        Object.assign(t, {
          ip: `192.168.${n}.100`,
          mask: "255.255.255.0",
          gateway: `192.168.${n}.1`,
          gateway2: `192.168.${n}.2`,
          dns: "203.0.113.53",
          dns2: "203.0.113.54",
        });
      if (id === "dns")
        Object.assign(t, {
          zone: `practice${n}.example`,
          primary: `ns.practice${n}.example`,
          admin: `admin.practice${n}.example`,
          serial: n,
          refresh: integer(5, 30) * 60,
          retry: integer(2, 10) * 60,
          address: `192.168.${n}.20`,
        });
      if (id === "dhcp")
        Object.assign(t, {
          name: `연습범위${n}`,
          subnet: `192.168.${n}`,
          start: `192.168.${n}.10`,
          end: `192.168.${n}.240`,
          excludeStart: `192.168.${n}.20`,
          excludeEnd: `192.168.${n}.35`,
          gateway: `192.168.${n}.1`,
          reservationIp: `192.168.${n}.200`,
          reservationName: `PC${n}`,
          days: integer(2, 14),
          mac: `02-00-00-00-00-${n.toString(16).padStart(2, "0")}`,
        });
      if (id === "ftp" || id === "web")
        Object.assign(t, {
          name: `Practice${n}`,
          ip: `192.168.${n}.10`,
          port: id === "ftp" ? integer(2100, 2199) : integer(8000, 8099),
          ruleIp: id === "ftp" ? `198.51.${n}.0` : `192.168.${n}.0`,
          ...(id === "web" ? { host: `www.practice${n}.example` } : {}),
        });
      if (id === "users")
        Object.assign(t, { id: `User${n}`, fullName: `연습관리자${n}`, home: `C:\\practice${n}` });
      if (id === "policy") {
        t.minAge = integer(1, 10);
        t.maxAge = t.minAge + integer(10, 40);
        t.threshold = integer(3, 8);
        t.duration = [15, 30, 45, 60][integer(0, 3)];
        t.reset = t.duration;
      }
      if (id === "services")
        Object.assign(t, {
          service: ["Print Spooler", "Remote Registry", "Windows Time"][integer(0, 2)],
          legacy: false,
        });
      t.variant = true;
      targets[id] = t;
      return clone(t);
    }
    return {
      get: (id) => clone(targets[id]),
      describe: (id) => describe(id, targets[id]),
      shuffle,
      restore(id) {
        targets[id] = clone(base[id]);
      },
      reset() {
        Object.assign(targets, clone(base));
      },
    };
  }
  function routerVariant(source, random = Math.random) {
    const task = clone(source),
      n = 20 + Math.floor(random() * 70);
    const replacements = [];
    function replace(oldValue, value) {
      replacements.push([String(oldValue), String(value)]);
    }
    const expected = task.rule.expected || {};
    if (task.id === "ip" || task.id === "secondary") {
      replace(expected.ip, `192.168.${n}.${task.id === "ip" ? 100 : 101}`);
      if (expected.secondary) replace(expected.secondary[0].ip, `192.168.${n}.102`);
    } else if (task.id === "bandwidth") replace(expected.bandwidth, [1024, 4096, 8192][n % 3]);
    else if (task.id === "clock") {
      replace(expected.clockRate, 64000);
      replace("72Kbit", "64Kbit");
    } else if (task.id === "description") replace(expected.description, `Lab${n}`);
    else if (["vty", "console", "hostname"].includes(task.id)) {
      replace(expected.password, `Lab${n}`);
      if (task.rule.hostname) replace(task.rule.hostname, `Router${n}`);
    } else if (task.id === "timeout") {
      replace("3분 50초", `${(n % 8) + 2}분 ${n % 50}초`);
      replace("3 50", `${(n % 8) + 2} ${n % 50}`);
      expected.timeout = [(n % 8) + 2, n % 50];
    } else if (task.id === "default-gateway") replace(task.rule.defaultGateway, `192.168.${n}.10`);
    else if (task.id === "dhcp-pool") {
      replace(task.rule.poolName, `pool${n}`);
      replace(task.rule.poolNetwork, `192.168.${n}.0`);
    } else if (task.id === "activate") replace("Serial2/0", "FastEthernet0/0");
    else return task;
    const update = (value) => {
      if (typeof value === "string") {
        for (const [old, next] of replacements) value = value.split(old).join(next);
        return value;
      }
      if (typeof value === "number") {
        const pair = replacements.find(([old]) => old === String(value));
        return pair ? +pair[1] : value;
      }
      if (Array.isArray(value)) return value.map(update);
      if (value && typeof value === "object")
        return Object.fromEntries(Object.entries(value).map(([key, val]) => [key, update(val)]));
      return value;
    };
    const changed = update(task);
    if (task.id === "activate") changed.commands = ["interface fastethernet 0/0", "no shutdown"];
    changed.variant = true;
    return changed;
  }
  root.EmulatorExercises = { create, routerVariant };
})(typeof window !== "undefined" ? window : globalThis);
