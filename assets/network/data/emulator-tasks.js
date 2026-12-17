/* 제공 문제를 정리한 자체 연습 과제. 공식 원문/공식 채점표가 아닙니다.
   실제 인증값이 아닌 문제의 가상 장비 입력만 메모리에서 사용합니다. */
(function (root) {
  "use strict";
  const mask = "255.255.255.0";
  const port = (name, expected) => ({ port: name, expected });
  const items = [
    [
      "ip",
      "IP·서브넷 마스크",
      1,
      "FastEthernet0/0의 IP를 192.168.0.100/24로 설정하고 활성화하시오.",
      port("FastEthernet0/0", { ip: "192.168.0.100", mask, enabled: true }),
      ["interface fastethernet 0/0", "ip address 192.168.0.100 255.255.255.0", "no shutdown"],
    ],
    [
      "bandwidth",
      "대역폭",
      2,
      "Serial2/0의 대역폭을 2048Kbit/s로 설정하시오.",
      port("Serial2/0", { bandwidth: 2048 }),
      ["interface serial 2/0", "bandwidth 2048"],
    ],
    [
      "clock",
      "클럭 속도",
      1,
      "Serial2/0의 클럭 속도를 72Kbit/s로 설정하시오.",
      port("Serial2/0", { clockRate: 72000 }),
      ["interface serial 2/0", "clock rate 72000"],
    ],
    [
      "description",
      "인터페이스 주석",
      1,
      "FastEthernet0/0의 Description을 ICQA로 설정하시오. 대소문자를 구분합니다.",
      port("FastEthernet0/0", { description: "ICQA" }),
      ["interface fastethernet 0/0", "description ICQA"],
    ],
    [
      "secondary",
      "보조 IP",
      1,
      "Serial2/0의 기본 IP를 192.168.0.101/24, 보조 IP를 192.168.0.102/24로 설정하고 활성화하시오.",
      port("Serial2/0", {
        ip: "192.168.0.101",
        mask,
        enabled: true,
        secondary: [{ ip: "192.168.0.102", mask }],
      }),
      [
        "interface serial 2/0",
        "ip address 192.168.0.101 255.255.255.0",
        "ip address 192.168.0.102 255.255.255.0 secondary",
        "no shutdown",
      ],
    ],
    [
      "vty",
      "Telnet 암호·로그인",
      1,
      "VTY 0~4의 연습용 암호를 icqa로 설정하고 login을 적용하시오.",
      { line: "0 4", expected: { password: "icqa", login: true } },
      ["line vty 0 4", "password icqa", "login"],
    ],
    [
      "timeout",
      "자동 종료",
      1,
      "VTY 0~4에서 입력이 3분 50초 동안 없으면 자동 종료되도록 설정하시오.",
      { line: "0 4", expected: { timeout: [3, 50] } },
      ["line vty 0 4", "exec-timeout 3 50"],
    ],
    [
      "console",
      "콘솔 암호·로그인",
      1,
      "console 0의 연습용 암호를 ICQA로 설정하고 login을 적용하시오.",
      { line: "console 0", expected: { password: "ICQA", login: true } },
      ["line console 0", "password ICQA", "login"],
    ],
    [
      "activate",
      "포트 활성화",
      1,
      "Serial2/0을 활성화하시오.",
      port("Serial2/0", { enabled: true }),
      ["interface serial 2/0", "no shutdown"],
    ],
    [
      "hostname",
      "호스트 이름·콘솔",
      1,
      "Hostname을 network2로, console 0의 연습용 암호를 route5로 설정하고 login을 적용하시오.",
      { hostname: "network2", line: "console 0", expected: { password: "route5", login: true } },
      ["hostname network2", "line console 0", "password route5", "login"],
    ],
    ...[
      ["interfaces", "인터페이스 정보", "show interfaces"],
      ["users", "접속 사용자", "show users"],
      ["route", "라우팅 테이블", "show ip route"],
      ["flash", "플래시 목록", "show flash"],
      ["processes", "프로세스 정보", "show processes"],
    ].map(([id, title, command]) => [
      id,
      title,
      1,
      `${title}를 확인하고 구성을 저장하시오.`,
      { show: command },
      [command],
    ]),
    [
      "default-gateway",
      "기본 게이트웨이",
      1,
      "기본 게이트웨이를 192.168.0.10으로 설정하고 startup-config에 저장하시오.",
      { defaultGateway: "192.168.0.10" },
      ["ip default-gateway 192.168.0.10"],
    ],
    [
      "dhcp-pool",
      "DHCP 네트워크·서버 이름",
      1,
      "ROUTER1의 DHCP 네트워크를 192.168.100.0/24, 서버이름(pool 이름)을 'icqa'로 설정하고 startup-config에 저장하시오.",
      { poolName: "icqa", poolNetwork: "192.168.100.0", poolMask: mask },
      ["ip dhcp pool icqa", "network 192.168.100.0 255.255.255.0"],
    ],
  ];
  const router = items.map(([id, title, device, prompt, rule, commands]) => ({
    id,
    title,
    device,
    prompt,
    rule,
    commands,
  }));
  function inspect(task, state, log, copied) {
    const config = state.startup;
    if (!config) return [{ label: "startup-config 저장", ok: false }];
    const checks = [{ label: "copy running-config startup-config로 저장", ok: copied }];
    const rule = task.rule;
    if (rule.defaultGateway)
      checks.push({ label: "기본 게이트웨이", ok: config.defaultGateway === rule.defaultGateway });
    if (rule.poolName) {
      const pool = config.dhcpPools?.[rule.poolName];
      checks.push({ label: "DHCP pool 이름", ok: !!pool });
      checks.push({
        label: "DHCP 네트워크·마스크",
        ok: pool?.network === rule.poolNetwork && pool?.mask === rule.poolMask,
      });
    }
    if (rule.hostname) checks.push({ label: "호스트 이름", ok: config.hostname === rule.hostname });
    const value = rule.port
      ? config.interfaces[rule.port]
      : rule.line
        ? config.lines?.[rule.line]
        : null;
    for (const [key, expected] of Object.entries(rule.expected || {})) {
      checks.push({
        label: `${rule.port || rule.line} · ${{ ip: "IP 주소", mask: "서브넷 마스크", enabled: "포트 활성화", bandwidth: "대역폭", clockRate: "클럭 속도", description: "주석", secondary: "보조 IP", password: "연습 암호", login: "로그인", timeout: "자동 종료" }[key] || key}`,
        ok: JSON.stringify(value?.[key]) === JSON.stringify(expected),
      });
    }
    if (rule.show) checks.push({ label: "정보 확인 명령", ok: log.includes(rule.show) });
    return checks;
  }
  root.EmulatorTasks = {
    router,
    inspect,
    sources: {
      router: "https://www.icqa.or.kr/cn/board/dataroom/21",
      mock: "https://www.icqa.or.kr/cn/board/dataroom/20",
      windows: "https://www.icqa.or.kr/cn/board/dataroom/18",
    },
  };
  if (typeof module !== "undefined") module.exports = root.EmulatorTasks;
})(typeof window !== "undefined" ? window : globalThis);
