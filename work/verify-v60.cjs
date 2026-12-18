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
await p.goto(url+"#lab/fullmock");
const input=p.locator("#screen-lock input");
await input.fill(new Date(Date.now()+32400000).toISOString().slice(2,10).replaceAll("-",""));await input.press("Enter");
const click=(action,index="")=>p.locator('[data-full-action="'+action+'"][data-full-index="'+index+'"]').click();
const version=process.argv[2]||"0";
require("../assets/network/data/mock-stations.js");
require("../assets/network/data/emulator-exercises.js");
require("../assets/network/data/mock-variants.js");
const items=[{},...MockStations.create(),{},{},{}];
if(version==="mix"){
 let seq=0;const original=Math.random;
 Math.random=()=>((seq++%5)+0.25)/5;
 MockVariants.prepare(items,{router:tasks},version);
 Math.random=original;
 await p.evaluate(()=>{let seq=0;Math.random=()=>((seq++%5)+0.25)/5});
}else MockVariants.prepare(items,{router:tasks},version);
await p.locator("#mock-version").selectOption(version);
await click("staged");
const wire=p.locator(".full-wire-slots select");
for(const [i,color] of items[0].pins.entries())await wire.nth(i).selectOption(color);
const submit=async()=>{await click("submit");await click("confirm")};
await submit();
const loc=s=>p.locator(s), press=s=>loc(s).click(),right=s=>loc(s).click({button:"right"}),ok=()=>press(".full-question-slot form button[type=submit]");
const fields=async values=>{for(const [key,v] of Object.entries(values))await loc("#srv-"+key).fill(v)};
const server=a=>'[data-server-action="'+a+'"]',menu=a=>press(".server-context "+server(a));
const dns=async (node,a)=>{await right('[data-dns-node="'+node+'"]');await press('.dns-context [data-dns-action="'+a+'"]')};
const property=async s=>{await right(s);await loc(".property-menu button").last().click()};
async function solve(i,[a,b,c,d,e,f,g,h,j,k]){
 const capture=()=>version==='0'&&p.screenshot({path:"audits/windows-"+(i+2)+".png",fullPage:true});
 if(i===0){
 await property(".win-adapter-tile");await press('[data-win-component="ipv4"]');await press('[data-win-action="ipv4"]');await press("#win-ip-manual");
 for(const [key,v] of [["ip",a],["mask",b]])for(const [n,octet] of v.split(".").entries())await loc("#lab-"+key+"-"+n).fill(octet);
 await capture();await ok();await press('[data-win-action="commit-close"]');
 }else if(i===1){
 await right('[data-server-value="root"]');await capture();await menu("scope-new");await ok();
 await fields({name:a});await ok();await fields({start:b,end:c,mask:d});await ok();
 await fields({excludeStart:e,excludeEnd:f});await ok();await fields({days:"0",hours:g});await ok();await ok();
 await fields({gateway:h,dns:j,dns2:k});await ok();await ok();await ok();
 await right('[data-server-value="scope"]');await menu("scope-toggle");
 }else if(i===2||i===4){
 await right('[data-server-value="root"]');await press(".server-context "+server("site-new")+'[data-server-value="'+(i===4?"ftp":"web")+'"]');await fields({name:a,path:b});
 if(i===4)await ok();
 await fields({ip:c,port:d});await ok();
 if(i===2){
 await press(server("feature-rules"));await right(".server-content");await menu("rule-allow");await fields({ip:e});await ok();
 await capture();await press(server("feature-restriction"));await loc("select[name=unlisted]").selectOption("deny");await ok();
 }else{
 await ok();await right("nav "+server("site-select"));await menu("feature-advanced");
 await fields({timeout:e,maxConnections:g});await capture();await loc("select[name=pooling]").selectOption("no");await ok();
 }
 }else if(i===3){
 await dns("forward","zone");await ok();await ok();await loc("#dns-zone").fill(a);for(let step=0;step<4;step++)await ok();
 await dns("zone","properties");await press('[data-dns-tab="soa"]');await loc("#dns-primary").fill(b);await capture();await loc("#dns-serial").fill(c);await ok();
 await dns("zone","a");await loc("#dns-name").fill(d);await loc("#dns-ip").fill(e);await ok();
 await dns("zone","cname");await loc("#dns-name").fill(f);await loc("#dns-target").fill(g);await ok();
 }else if(i===5){
 await press('[data-policy-value="security"]');await property('[data-policy-value="administrator"]');await loc("#policy-value").fill(a);await ok();
 await property('[data-policy-value="guest"]');await capture();await loc("#policy-value").uncheck();await ok();
 }else{
 await property('[data-policy-value="'+a+'"]');await press('[data-policy-action="stop"]');await capture();await loc("#policy-startup").selectOption("disabled");if(negative)await loc('[data-policy-action="cancel"]').last().click();else await ok();
 }
 assert.equal(await loc(".full-question-slot form").count(),0);
}
const values=[
["10.36.8.94","255.255.255.224"],
["Gallery","10.36.9.10","10.36.9.210","255.255.255.0","10.36.9.20","10.36.9.29","6","10.36.9.1","10.36.9.4","10.36.9.5","활성"],
["Exhibit","D:\\Museum","10.36.10.8","8181","10.36.12.0","255.255.255.0","거부"],
["studio.test","ns1.studio.test","24","catalog","10.36.10.8","book","catalog.studio.test."],
["Lens","E:\\Shots","10.36.10.12","2125","75","사용 안 함","16"],
["StageOps","사용 안 함"],["Print Spooler","중지됨","사용 안 함"],["라우터","서버"],["arp -a"],["서버호스팅","웹호스팅","클라우드"],["멀티캐스트","유니캐스트","애니캐스트","브로드캐스트"],["-user","-type","-name"],[true,false,true,false,true,false],["Flash","RAM","ROM","NVRAM"]];
if(version!=="0")items.slice(1,15).forEach((item,index)=>values[index]=item.fields.map(f=>item.type==="multi"?f.answer==="선택":f.answer));
const negative=process.argv.includes("--negative");
const wrong=process.argv.includes("--wrong-paper");
if(wrong){
 values[7].reverse();values[8][0]="arp";values[9][1]="서버호스팅";values[10].reverse();
 values[11][0]="-USER";values[12][1]=true;values[13].reverse();
}
if(negative){
 values[0][0]="10.36.8.93";values[1][9]="10.36.9.6";values[2][4]="10.36.13.0";
 values[3][2]="25";values[4][6]="17";values[5][0]="Other";
}
for(const [i,row] of values.entries()){
 await click("question",i+1);
 await click("open");
 if(i===1)if(version==="0") await p.screenshot({path:"audits/mock-station-desktop.png"});
 if(i===1||i===13){
 await p.setViewportSize({width:390,height:844});
 if(i===1)if(version==="0") await p.screenshot({path:"audits/mock-station-mobile.png"});
 console.log("width",await p.evaluate(()=>document.documentElement.scrollWidth));
 await p.setViewportSize({width:1366,height:850});
 }
 if(i<7){console.log("solving",i+2);await solve(i,row);}else {
 const fields=p.locator("[data-station-field]");
 if(i===12){
   for(const [index,value] of row.entries())await fields.nth(index).setChecked(value);
 }else if(i===13){
   const card=value=>p.locator('[data-card="'+value+'"]');
   await card("ROM").click();await loc(".station-slots label").first().click();
   assert.equal(await fields.first().inputValue(),"ROM");
   await card("Flash").dragTo(fields.nth(1));
   await card("Flash").dragTo(fields.first());
   assert.equal(await fields.nth(1).inputValue(),"");
   for(const [index,value] of row.entries()){
     await card(value).dragTo(fields.nth(index));
     assert.equal(await fields.nth(index).inputValue(),value);
   }
 }else{
   await fields.fill(row.length===1?row[0]:row.map((v,n)=>String.fromCharCode(65+n)+": "+v).join(", "));
 }
 if(!wrong&&version==="0")await p.screenshot({path:"audits/answer-"+(i+2)+".png",fullPage:true});
 await p.setViewportSize({width:390,height:844});
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390);
 await p.setViewportSize({width:1366,height:850});
 }
 await click("save");
}
if(version==="0"){await click("question",10);await click("open");
assert.match(await loc("[data-station-field]").inputValue(),/서버호스팅/);
await click("question",1);await click("open");await property(".win-adapter-tile");await press('[data-win-action="ipv4"]');assert.equal(await loc("#lab-ip-3").inputValue(),negative?"93":"94");}
await submit();
const bad=process.argv.includes("--unsaved");
for(let i=15;i<18;i++){
 await click("question",i);
 const t=items[i].task;
 assert.equal(await loc("[data-emu-device='3']").isDisabled(),true);
 assert.match(await loc(".emu-problem").innerText(),new RegExp("ROUTER "+t.device));
 const device=bad&&i===15?1:t.device;
 await press('[data-emu-device="'+device+'"]');
 const run=async command=>{const field=p.locator("#emu-command");await field.fill(command);await field.press("Enter")};
 if(i===15){
 const input=loc("#emu-command"),key=k=>input.press(k);
 await input.fill("en");await key("Tab");assert.equal(await input.inputValue(),"enable ");
 await key("Enter");
 await input.fill("sh");await key("ArrowUp");assert.equal((await input.inputValue()).trim(),"enable");
 await key("ArrowDown");assert.equal(await input.inputValue(),"sh");
 await key("?");assert.match(await loc("#emu-console").innerText(),/show/);
 await input.fill("co");await key("Tab");assert.equal(await input.inputValue(),"co");
 await input.fill("conf");await key("Tab");assert.equal(await input.inputValue(),"configure ");
 await key("Tab");assert.equal(await input.inputValue(),"configure terminal ");await key("Enter");
 await input.fill("int se");await key("Tab");assert.equal(await input.inputValue(),"int Serial2/0 ");
 await key("Enter");assert.match(await loc(".emu-prompt label").innerText(),/config-if/);await key("Control+z");
 assert.equal(await loc(".emu-prompt label").innerText(),"Router#");
 await run("copy r s");await key("Control+c");assert.equal(await loc(".emu-prompt label").innerText(),"Router#");
 assert.match(await loc(".emu-console-title").innerText(),/미저장/);
 console.log("keyboard OK");
 }
 if((await loc(".emu-prompt label").innerText()).includes(">"))await run("en");
 for(const command of (t.rule.show?t.commands:["conf t",...t.commands,"end"]))await run(command);
 await run("copy r s");
 assert.match(await loc("#emu-console").innerText(),/Destination filename/);
 if(!bad||i===15) {
 await run("");
 assert.match(await loc(".emu-console-title").innerText(),/저장됨/);
 }
 if(i===15&&!bad){
 await click("question",16);assert.match(await loc(".emu-console-title").innerText(),new RegExp("Router "+device));
 await click("question",15);
 await p.screenshot({path:"audits/router-"+version+".png",fullPage:true});
 await p.setViewportSize({width:390,height:844});
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390);
 await p.setViewportSize({width:1366,height:850});
 }
}
await submit();
console.log(await p.locator(".full-mock [role=status]").first().innerText());
console.log(await p.locator(".full-mock > nav").innerText());
assert.match(await p.locator(".full-mock [role=status]").first().innerText(),bad?/83\.5/:negative||wrong?/61\.5/:/100\.0/);
await p.goto(url+"#quiz");
await p.locator(".latest-paper button").click();
console.log(await p.locator(".question-box h2").innerText());
}finally{await browser.close()}
})().catch(e=>{console.log(e.message.slice(0,500));process.exitCode=1});
