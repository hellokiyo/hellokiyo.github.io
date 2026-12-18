// Export only the offline runtime and reviewed user guides. Never copy the workspace tree.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "..");
const origin = "https://study.invalid/";
const worker = fs.readFileSync(path.join(root,"sw.js"),"utf8");
const urls = vm.runInNewContext(worker+"\nURLS", {
  URL, self:{ location:{href:origin+"sw.js"}, addEventListener(){} }
});
const names = new Set(["sw.js","index.html","manifest.webmanifest"]);
for(const href of urls){
  const url=new URL(href);
  const name=url.pathname.slice(1);
  if(url.origin!==new URL(origin).origin)throw Error("Unexpected origin");
  if(!name)continue;
  if(!/^(?:assets\/network\/[\w./-]+\.(?:js|css|png|svg|html)|index\.html|manifest\.webmanifest|README\.md|docs\/(?:guides\/(?:site-guide|quick-start)|study\/(?:exam-guide|study-plan-7-days))\.md)$/.test(name)||name.includes("/papers/")) throw Error("Review asset "+name);
  names.add(name);
}
const dest=path.join(root,"audits","practice-v61");
if(fs.existsSync(dest)){
  for(const name of fs.readdirSync(dest,{recursive:true})){
    const file=path.join(dest,name);
    const stat=fs.lstatSync(file);
    if(stat.isSymbolicLink() || (stat.isFile()&&!names.has(name.replaceAll("\\","/"))))throw Error("Review unexpected file "+name);
  }
}
for(const name of names){
  const file=path.join(dest,name);
  fs.mkdirSync(path.dirname(file),{recursive:true});
  if(name==="README.md"){
    fs.writeFileSync(file,"# 합격루틴\n\n자체 제작 학습 세트입니다. [사용법](docs/guides/quick-start.md)\n");
  }else fs.copyFileSync(path.join(root,name),file);
}
console.log(names.size+" files");
