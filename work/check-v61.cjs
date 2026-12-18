const {chromium}=require(process.env.USERPROFILE+"/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright");
const assert=require("node:assert/strict");
const url=require("node:url").pathToFileURL(process.cwd()+(process.env.PRACTICE_ENTRY||"/index.html")).href;
const tasks=require("../assets/network/data/emulator-tasks.js").router;
(async()=>{
const browser=await chromium.launch({channel:"chrome",headless:true,args:["--disable-background-networking"]});
try{
const p=await browser.newPage({viewport:{width:1366,height:850}});
p.setDefaultTimeout(3300);
p.on("pageerror",e=>console.log("ERROR",e.message));
p.on("console",e=>{if(e.type()==="error") console.log(e.text().slice(0,110))});
await p.goto(url+"#lab/windows");
const input=p.locator("#screen-lock input");
await input.fill(new Date(Date.now()+32400000).toISOString().slice(2,10).replaceAll("-",""));await input.press("Enter");
const loc=s=>p.locator(s), press=s=>loc(s).click(),right=s=>loc(s).click({button:"right"});
const setting=id=>'[data-lab-setting="'+id+'"]';
for(const id of ["registry","permissions","printers","system","internet","programs","hyperv","wins","shares","disk","rras","events","remote","schedule"]){
 await press('[data-emu-tool="'+id+'"]');
 await right(setting(1));await press('.server-context '+setting('edit'));
 const f=loc("[data-setting-field]").first();
 const old=await f.evaluate(e=>e.type==="checkbox"?e.checked:e.value);
 async function change(){
  const type=await f.evaluate(e=>e.type);
  if(type==="checkbox")await f.setChecked(!old);
  else if(type==="select-one")await f.selectOption({index:1});
  else await f.fill("LabTwo");
 }
 await change();await press("footer "+setting("cancel"));await press('.emu-mmc-actions '+setting("edit"));
 assert.equal(await f.evaluate(e=>e.type==="checkbox"?e.checked:e.value),old);
 await change();await press(setting("apply"));await press("footer "+setting("cancel"));await press('.emu-mmc-actions '+setting("edit"));
 assert.notEqual(await f.evaluate(e=>e.type==="checkbox"?e.checked:e.value),old);
 await press(setting("ok"));console.log(id,"OK");
}
await press('[data-emu-tool="dns"]');
const menu=async(node,id)=>{await right('[data-dns-node="'+node+'"]');await press('.dns-context [data-dns-action="'+id+'"]')};
const ok=()=>press("#emu-dns-form button[type=submit]");
await menu("forward","zone");await ok();await ok();await loc("#dns-zone").fill("studio.test");for(let step=0;step<4;step++)await ok();
for(const [id,name,value] of [["aaaa","test","2001:db8::1"],["txt","info","Hello"],["mx","","mail.studio.test"],["srv","_sip._tcp","sip.studio.test"],["ptr","10.1.2.3","test.studio.test"],["forwarder","team.test","10.0.0.1"]]){
 await menu(id==="ptr"?"reverse":id==="forwarder"?"conditional":"zone",id);
 await loc("#dns-name").fill(name);await loc(id==="aaaa"?"#dns-ip":"#dns-target").fill(value);
 if(id==="srv")await loc("#dns-port").fill("5060");
 await ok();assert.ok((await loc(".emu-records").innerText()).includes(value),id);
}
await press('[data-dns-node="zone"]');await press('[data-dns-action="edit-1"]');await loc("#dns-target").fill("Updated");await ok();
assert.match(await loc(".emu-records").innerText(),/Updated/);
await right("[data-record='1']");await press('[data-dns-action="delete-record"]');await ok();
assert.doesNotMatch(await loc(".emu-records").innerText(),/Updated/);
await right('[data-dns-node="zone"]');await p.screenshot({path:'audits/dns-v61.png',fullPage:true});
console.log("DNS OK");
}finally{await browser.close()}
})().catch(e=>{console.log(e.message.slice(0,500));process.exitCode=1});
