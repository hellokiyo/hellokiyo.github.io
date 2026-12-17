const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");

function setup() {
  const window = {};
  vm.runInNewContext(fs.readFileSync("assets/network/data/emulator-exercises.js", "utf8"), {
    window,
  });
  vm.runInNewContext(fs.readFileSync("assets/network/ui/emulator-server.js", "utf8"), { window });
  const server = window.EmulatorServer.create({ esc: String });
  let fields = [];
  const alert = { textContent: "" };
  const main = {
    querySelectorAll: () => fields,
    querySelector: (selector) =>
      selector === "#server-error" ? alert : fields.find((f) => selector === `[name="${f.name}"]`),
  };
  const fill = (values) => {
    fields = Object.entries(values).map(([name, value]) => ({
      name,
      value: typeof value === "boolean" ? "on" : value,
      type:
        typeof value === "boolean"
          ? "checkbox"
          : ["password", "confirm"].includes(name)
            ? "password"
            : "text",
      checked: value === true,
    }));
  };
  const click = (action, value = "") =>
    server.handleClick({ dataset: { serverAction: action, serverValue: value } }, main);
  let prevented = false;
  const submit = () =>
    server.handleSubmit(
      {
        target: { id: { name: "id" }, getAttribute: () => "server-form" },
        preventDefault() {
          prevented = true;
        },
      },
      main,
    );
  return {
    server,
    fill,
    click,
    submit,
    alert,
    get prevented() {
      return prevented;
    },
  };
}
function buildScope(f) {
  f.server.activate("dhcp");
  f.click("scope-new");
  f.submit();
  f.fill({ name: "네트워크관리사", description: "한국정보통신자격협회" });
  f.submit();
  f.fill({ start: "192.168.106.1", end: "192.168.106.254", prefix: "24", mask: "255.255.255.0" });
  f.submit();
  f.fill({ excludeStart: "192.168.106.2", excludeEnd: "192.168.106.25" });
  f.submit();
  f.fill({ days: "8", hours: "0", minutes: "0" });
  f.submit();
  f.fill({ configure: true });
  f.submit();
  f.fill({ gateway: "192.168.106.1" });
  f.submit();
  f.fill({ active: true });
  f.submit();
  f.fill({});
  f.submit();
}
test("DHCP 마침 전 취소는 저장하지 않고 예약 오류와 적용 경계를 구분한다", () => {
  const f = setup();
  f.click("scope-new");
  f.submit();
  f.fill({ name: "임시" });
  f.click("cancel");
  assert.ok(f.server.inspect().every((r) => !r.ok));
  buildScope(f);
  f.click("reservation-new");
  f.fill({ name: "Example", ip: "192.168.200.1", mac: "ff-ff-ff-ff-ff-ff", description: "예약" });
  assert.equal(f.submit(), "error");
  f.fill({ ip: "192.168.106.200" });
  f.submit();
  assert.ok(f.server.inspect().every((r) => r.ok));
  f.click("scope-properties");
  f.fill({ name: "바뀐 이름" });
  f.click("cancel");
  assert.ok(f.server.inspect().every((r) => r.ok));
  f.fill({});
  f.click("scope-toggle");
  assert.equal(f.server.inspect().at(-1).ok, false);
});
test("DHCP 서브넷 마스크와 접두사 불일치는 다음 단계로 가지 않는다", () => {
  const f = setup();
  f.click("scope-new");
  f.submit();
  f.fill({ name: "test" });
  f.submit();
  f.fill({ start: "192.168.106.1", end: "192.168.106.254", prefix: "16", mask: "255.255.255.0" });
  assert.equal(f.submit(), "error");
  assert.match(f.alert.textContent, /일치/);
});
test("웹과 FTP 설정은 분리되고 URL은 호스트명으로 정규화한다", () => {
  const f = setup();
  f.server.activate("iis");
  f.click("task-web");
  f.click("site-new");
  f.fill({
    name: "ICQA",
    path: "C:\\inetpub\\ftproot",
    ip: "192.168.100.10",
    port: "80",
    host: "http://www.icqa.or.kr",
    started: true,
  });
  f.submit();
  f.click("rule-allow");
  f.fill({ ip: "192.168.100.0", prefix: "24" });
  f.submit();
  assert.ok(f.server.inspect().every((r) => r.ok));
  f.fill({});
  f.click("task-ftp");
  assert.ok(f.server.inspect().every((r) => !r.ok));
  f.click("task-web");
  assert.ok(f.server.inspect().every((r) => r.ok));
  f.server.reset();
  f.server.activate("iis");
  f.click("task-web");
  assert.ok(f.server.inspect().every((r) => !r.ok));
});
test("FTP 메시지의 저장 여부 선택은 저장값과 초안을 분리한다", () => {
  const f = setup();
  f.server.activate("iis");
  f.click("site-new");
  f.fill({ name: "ICQA", path: "C:\\inetpub\\ftproot" });
  f.submit();
  f.fill({ ip: "192.168.100.10", port: "2121" });
  f.submit();
  f.fill({ anonymous: true, basic: false, access: "anonymous", read: true, write: false });
  f.submit();
  f.click("feature-messages");
  f.fill({ limit: "최대 접속 인원수를 초과하였습니다." });
  f.click("cancel");
  assert.match(f.server.render(), /변경 내용을 저장/);
  f.fill({});
  f.click("discard");
  assert.equal(f.server.inspect().at(-1).ok, false);
  f.click("feature-messages");
  f.fill({ limit: "최대 접속 인원수를 초과하였습니다." });
  f.click("cancel");
  f.fill({});
  f.click("save-unsaved");
  assert.equal(f.server.inspect().at(-1).ok, true);
});
test("사용자 폼 name=id 충돌에도 기본 전송을 막고 암호는 결과만 남긴다", () => {
  const f = setup();
  f.server.activate("users");
  f.click("user-new");
  f.fill({
    id: "ICQA",
    fullName: "전체관리자",
    description: "한국정보통신자격협회",
    password: "ICQAPass",
    confirm: "다름",
    mustChange: false,
    cannotChange: true,
    neverExpires: true,
  });
  assert.equal(f.submit(), "error");
  assert.ok(f.prevented);
  f.fill({ password: "ICQAPass", confirm: "ICQAPass" });
  f.submit();
  assert.equal(f.server.inspect()[0].ok, true);
  f.fill({});
  f.click("user-properties");
  f.click("tab", "groups");
  f.click("group-add");
  f.click("tab", "profile");
  f.fill({ home: "C:\\icqa", homeMode: "local" });
  f.submit();
  assert.ok(f.server.inspect().every((r) => r.ok));
  assert.doesNotMatch(f.server.render(), /ICQAPass/);
  f.fill({});
  f.click("user-new");
  f.fill({ id: "ICQA", password: "x", confirm: "x" });
  assert.equal(f.submit(), "error");
});
