/* 온라인은 항상 재요청, 오프라인만 저장본 사용. 학습 기록 저장소는 건드리지 않습니다. */
const VERSION='network-notes-pwa-v61.0';
/* PAPER_ASSETS_START */
const PAPER_FILES=["assets/network/data/past-papers.js","assets/network/data/paper-archive.js"];
/* PAPER_ASSETS_END */
const BASE=new URL('./',self.location.href);
const FILES=['assets/network/ui/lab-settings.js','assets/network/data/mock-variants.js','assets/network/data/mock-stations.js','assets/network/pages/full-practical-mock.js','assets/network/ui/question-sheet.html','assets/network/ui/question-sheet.js','assets/network/css/question-sheet.css','assets/network/ui/emulator-question-sheet.js','assets/network/data/emulator-exercises.js','assets/network/ui/emulator-policy.js','assets/network/ui/emulator-server.js','assets/network/data/emulator-solutions.js','assets/network/data/emulator-tasks.js','assets/network/ui/emulator-dns.js','assets/network/pages/emulator-page.js','assets/network/css/emulator.css','./','index.html','manifest.webmanifest','README.md','docs/guides/quick-start.md','docs/study/exam-guide.md','docs/guides/site-guide.md','docs/study/study-plan-7-days.md',
 'assets/network/styles.css','assets/network/css/foundation.css','assets/network/css/reference.css','assets/network/css/assessment.css','assets/network/css/progress-dialogs.css','assets/network/css/responsive.css','assets/network/css/study-layout.css','assets/network/css/keyword-examples.css','assets/network/css/materials.css','assets/network/css/latest-paper.css','assets/network/mobile.css','assets/network/css/daily-pwa.css','assets/network/css/navigation-layout.css','assets/network/css/keyword-disclosure.css','assets/network/css/paper-library.css','assets/network/css/home.css','assets/network/css/themes.css','assets/network/css/screen-lock.css','assets/network/platform/screen-lock.js','assets/network/css/practical.css','assets/network/css/lab-windows.css','assets/network/ui/lab-windows.js','assets/network/data/practical-notes.js','assets/network/pages/practical-notes-page.js','assets/network/data/practical-study.js','assets/network/pages/practical-page.js','assets/network/domain/practical-lab.js','assets/network/pages/practical-lab-page.js','assets/network/platform/themes.js','assets/network/css/keyword-game.css',
 'assets/network/data/study-data.js','assets/network/data/licensed-practice.js','assets/network/data/exam-papers.js','assets/network/data/questions.js','assets/network/data/latest-paper.js',
 'assets/network/domain/review-core.js','assets/network/pages/daily-study.js','assets/network/domain/core.js','assets/network/domain/wrong-notebook.js','assets/network/platform/navigation.js','assets/network/ui/keyword-layout.js',
 'assets/network/platform/materials-store.js','assets/network/data/public-materials.js','assets/network/pages/materials-page.js',
 'assets/network/pages/keyword-game.js','assets/network/ui/page-ui.js','assets/network/ui/theory-visuals.js','assets/network/pages/user-guide-page.js','assets/network/css/theory-visuals.css','assets/network/data/exam-practice.js','assets/network/data/exam-catalog.js','assets/network/data/exam-paper-sources.js','assets/network/pages/paper-sources-page.js','assets/network/css/paper-sources.css','assets/network/pages/exam-workspace.js','assets/network/css/exam-workspace.css','assets/network/platform/study-stage.js','assets/network/app.js','assets/network/pages/home-pages.js','assets/network/pages/quiz-page.js','assets/network/platform/settings-controller.js','assets/network/pages/reference-pages.js','assets/network/pages/wrong-notebook-page.js','assets/network/ui/feature-helper.js','assets/network/css/feature-helper.css','assets/network/ui/study-coach.js','assets/network/css/study-coach.css','assets/network/platform/pwa.js',
 'assets/network/icons/favicon.svg','assets/network/icons/icon-192.png','assets/network/icons/icon-512.png','assets/network/icons/icon-maskable.png',
 ...PAPER_FILES];
const URLS=FILES.map(p=>new URL(p,BASE).href);
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(VERSION);
 await cache.addAll(URLS.map(url=>new Request(url,{cache:'reload'})));
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('network-notes-pwa-')&&key!==VERSION)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('message',event=>{if(event.data?.type==='APPLY_UPDATE')self.skipWaiting();});
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 if(event.request.method!=='GET'||url.origin!==BASE.origin)return;
 // 이 앱의 명시적 리소스만 처리합니다. 다른 기존 HTML 페이지는 건드리지 않습니다.
 if(!URLS.includes(url.href))return;
 event.respondWith((async()=>{
  const cache=await caches.open(VERSION);let timeout;
  const controller=new AbortController();
  try{
   timeout=setTimeout(()=>controller.abort(),5000);
   const response=await fetch(new Request(event.request,{cache:'no-store',signal:controller.signal}));
   if(response.ok){try{await cache.put(event.request,response.clone());}catch{}return response;}
   const cached=await cache.match(event.request);return cached||response;
  }catch(error){const cached=await cache.match(event.request);if(cached)return cached;throw error;}
  finally{clearTimeout(timeout);}
 })());
});