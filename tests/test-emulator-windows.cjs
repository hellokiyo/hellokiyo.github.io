const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  vm = require("node:vm");
const engine = require("../assets/network/domain/practical-lab.js");
function setup() {
  const window = {};
  vm.runInNewContext(fs.readFileSync("assets/network/ui/emulator-dns.js", "utf8"), { window });
  let values = {};
  const main = {
    querySelector: (id) => values[id] || (values[id] = { value: "", textContent: "" }),
  };
  return {
    dns: window.EmulatorDNS.create({ engine, esc: (v) => String(v).replaceAll("<", "&lt;") }),
    main,
    values,
  };
}
function submit(f, values) {
  for (const [key, value] of Object.entries(values)) f.values[`#dns-${key}`] = { value };
  return f.dns.handleSubmit({ target: { id: "emu-dns-form" }, preventDefault() {} }, f.main);
}
test("DNS는 확인 전 취소를 보존하고 올바른 SOA/A/CNAME만 판정한다", () => {
  const f = setup();
  f.dns.handleClick({ dataset: { dnsAction: "zone" } });
  submit(f, {});
  submit(f, {});
  assert.equal(submit(f, { zone: "<script>" }), "error");
  assert.ok(!f.dns.inspect()[0].ok);
  f.dns.handleClick({ dataset: { dnsAction: "cancel" } });
  assert.ok(!f.dns.inspect()[0].ok);
  f.dns.handleClick({ dataset: { dnsAction: "zone" } });
  submit(f, {});
  submit(f, {});
  submit(f, { zone: "icqa.or.kr" });
  submit(f, { "zone-file": "icqa.or.kr.dns" });
  submit(f, {});
  submit(f, {});
  f.dns.handleClick({ dataset: { dnsAction: "soa" } });
  submit(f, {
    serial: "10",
    primary: "ns.icqa.or.kr",
    admin: "admin.icqa.or.kr",
    refresh: "15",
    retry: "10",
    expire: "1",
    minimum: "1",
    refreshUnit: "60",
    retryUnit: "60",
    expireUnit: "86400",
    minimumUnit: "3600",
    ttlDays: "0",
    ttlHours: "1",
    ttlMinutes: "0",
    ttlSeconds: "0",
  });
  f.dns.handleClick({ dataset: { dnsAction: "a" } });
  assert.equal(submit(f, { name: "www", ip: "999.1.1.1" }), "error");
  submit(f, { name: "www", ip: "192.168.100.20" });
  f.dns.handleClick({ dataset: { dnsAction: "cname" } });
  submit(f, { name: "ftp", target: "www.icqa.or.kr" });
  assert.ok(f.dns.inspect().every((row) => row.ok));
  f.dns.handleClick({ dataset: { dnsAction: "a" } });
  assert.equal(submit(f, { name: "www", ip: "192.168.100.21" }), "error");
  assert.ok(f.dns.inspect().every((row) => row.ok));
  f.dns.reset();
  assert.ok(f.dns.inspect().every((row) => !row.ok));
});
test("모의고사는 첫 화면부터20분이며 시간 만료·이탈 시 타이머를 해제한다", () => {
  let now = 1000,
    callback,
    cleared = 0;
  const window = {
    LabWindows: { create: () => ({ render: () => "", handleClick: () => false }) },
    EmulatorDNS: { create: () => ({}) },
    EmulatorServer: { create: () => ({}) },
    EmulatorExercises: { create: () => ({}) },
    EmulatorQuestionSheet: { create: () => ({ update() {}, close() {} }) },
    EmulatorPolicy: { create: () => ({}) },
    FullPracticalMock: { create: () => ({ unmount() {} }) },
  };
  vm.runInNewContext(fs.readFileSync("assets/network/pages/emulator-page.js", "utf8"), {
    window,
    Date: { now: () => now },
    setInterval: (fn) => ((callback = fn), 1),
    clearInterval: () => cleared++,
  });
  const main = { innerHTML: "", querySelector: () => ({ textContent: "" }) };
  const data = require("../assets/network/data/emulator-tasks.js");
  const page = window.EmulatorPage.create({ main, esc: String, engine, data });
  page.render("mock");
  assert.match(main.innerHTML, /20:00/);
  now += 1200001;
  callback();
  assert.match(main.innerHTML, /제출 완료/);
  assert.ok(cleared > 0);
  assert.match(main.innerHTML, /id="emu-command"[^>]*disabled/);
  page.unmount();
});
