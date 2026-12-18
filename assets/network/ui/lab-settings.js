/* 자유 실습 전용 속성 편집기. 설정은 창의 메모리에만 남고 어떠한 OS 작업도 실행하지 않는다. */
(function(root){
  "use strict";
  const definitions={
    registry:[["HKEY_CURRENT_USER · Software · Lab",["이름","ViewMode"],["종류",["REG_SZ","REG_DWORD","REG_EXPAND_SZ"]],["데이터","1"]],["표시",["진법",["16진수","10진수"]],["상태 표시줄",true]]],
    permissions:[["보안",["그룹",["Users","Administrators","Guests"]],["읽기",true],["쓰기",false],["수정",false],["읽기 및 실행",true]],["고급",["소유자","Administrators"],["상속 사용",true],["적용 대상",["이 폴더와 하위 항목","이 폴더만","하위 폴더만"]]]],
    printers:[["일반",["프린터 이름","Office Printer"],["위치","1층"],["설명","공용"]],["공유",["이 프린터 공유",false],["공유 이름","Office"]],["고급",["우선 순위",1],["인쇄 작업 스풀",true]]],
    system:[["컴퓨터 이름",["컴퓨터 설명","연습용 PC"],["컴퓨터 이름","LAB-PC"],["작업 그룹","WORKGROUP"]],["원격",["원격 지원 허용",false],["원격 데스크톱 허용",false],["네트워크 수준 인증 필요",true]]],
    internet:[["일반",["홈 페이지","about:blank"],["종료할 때 검색 기록 삭제",false]],["연결 · LAN 설정",["자동으로 설정 검색",true],["프록시 서버 사용",false],["주소",""],["포트",8080],["로컬 주소 제외",true]]],
    programs:[["역할",["웹 서버(IIS)",false],["DNS 서버",false],["DHCP 서버",false],["파일 서비스",true]],["기능",[".NET Framework 3.5",false],["Telnet 클라이언트",false],["Windows Server 백업",false]]],
    hyperv:[["가상 컴퓨터",["이름","Lab-VM"],["메모리(MB)",2048],["가상 프로세서 수",2],["동적 메모리 사용",false]],["가상 스위치",["이름","LabSwitch"],["연결 유형",["외부","내부","개인"]],["VLAN ID",1]]],
    wins:[["활성 등록",["컴퓨터 이름","LAB-PC"],["IP 주소","10.0.0.10"],["형식",["고유","그룹","인터넷 그룹"]]],["복제 파트너",["서버","10.0.0.2"],["형식",["밀어넣기/끌어오기","밀어넣기","끌어오기"]]]],
    shares:[["공유",["폴더 경로","D:\\Public"],["공유 이름","Public"],["설명","자료실"],["사용자 제한",10]],["공유 권한",["그룹",["Everyone","Users","Administrators"]],["읽기",true],["변경",false],["모든 권한",false]]],
    disk:[["볼륨",["드라이브 문자",["D","E","F","G"]],["크기(MB)",4096],["레이블","Data"]],["파일 시스템",["종류",["NTFS","FAT32","exFAT"]],["할당 단위",["기본값","4096","8192"]],["빠른 포맷",true]]],
    rras:[["일반",["IPv4 라우터",false],["IPv6 라우터",false],["원격 액세스 서버",false]],["IPv4",["주소 할당",["DHCP","고정 주소 풀"]],["시작 주소","10.0.0.10"],["끝 주소","10.0.0.50"]]],
    events:[["Windows 로그",["로그",["응용 프로그램","보안","설치","시스템"]],["최대 크기(KB)",20480],["필요한 경우 덮어쓰기",true]],["현재 로그 필터링",["수준",["모두","위험","오류","경고","정보"]],["이벤트 ID",""],["기간",["전체","지난 1시간","지난 24시간"]]]],
    remote:[["세션",["유휴 세션 제한",["제한 없음","15분","30분","1시간"]],["시간 제한 시 세션 종료",false]],["클라이언트 설정",["클립보드 리디렉션",true],["드라이브 리디렉션",false],["프린터 리디렉션",false]]],
    schedule:[["일반",["이름","작업 1"],["설명",""],["사용",true]],["트리거",["시작",["매일","매주","로그온할 때","시작할 때"]],["시각","09:00"]],["조건",["유휴 상태일 때만 시작",false],["AC 전원에서만 시작",true]]]
  };
  function create(esc){
    let saved={},active="",tab=0,editing=false,menu=false;
    const has=id=>Object.hasOwn(definitions,id);
    function select(id){active=id;tab=0;editing=menu=false;}
    function render(title){
      const groups=definitions[active];
      const [name,...fields]=groups[tab];
      const values=saved[active+"-"+tab]||fields.map(([,value])=>Array.isArray(value)?value[0]:value);
      const button=(action,label)=>`<button type="button" data-lab-setting="${action}">${label}</button>`;
      const editor=fields.map(([label,options],index)=>{
        const value=values[index],key='data-setting-field="'+index+'"';
        const control=Array.isArray(options)?`<select ${key}>${options.map(option=>`<option ${option===value?"selected":""}>${esc(option)}</option>`).join("")}</select>`:
          typeof options==="boolean"?`<input type="checkbox" ${key} ${value?"checked":""}>`:`<input ${key} type="${typeof options==="number"?"number":"text"}" maxlength="128" min="1" value="${esc(String(value))}">`;
        return `<label class="emu-field">${esc(label)}${control}</label>`;
      }).join("");
      return `<section class="emu-mmc server-mmc"><div ${editing?"inert":""}><header class="emu-title">${esc(title)} · 자유 실습${button("close","×")}</header>
      <div class="emu-mmc-actions">${button("menu","동작 ▾")}${button("edit","속성…")}</div>
      <div class="emu-mmc-content"><nav>${groups.map(([label],i)=>button(i,"▣ "+esc(label))).join("")}</nav>
      <div class="emu-records"><h3>${esc(name)}</h3><table><thead><tr><th>항목</th><th>설정</th></tr></thead><tbody>${fields.map(([label],i)=>`<tr><td>${button("edit",esc(label))}</td><td>${esc(typeof values[i]==="boolean"?(values[i]?"사용":"사용 안 함"):String(values[i]))}</td></tr>`).join("")}</tbody></table><p>가상 설정 연습 · 실제 변경 및 채점 없음</p></div></div></div>
      ${menu?`<div class="server-context" role="menu">${button("edit","속성…")}${button("reset","이 항목 기본값 복원")}${button("menu","닫기")}</div>`:""}
      ${editing?`<section class="emu-modal server-dialog" role="dialog"><header class="emu-title">${esc(name)} 속성${button("cancel","×")}</header><div class="emu-modal-body">${editor}</div><footer class="emu-dialog-actions">${button("ok","확인")}${button("cancel","취소")}${button("apply","적용")}</footer></section>`:""}</section>`;
    }
    function handle(action,main){
      const key=active+"-"+tab;
      if(action==="menu"){menu=!menu;return;}
      menu=false;
      if(action==="edit")editing=true;
      else if(action==="reset")delete saved[key];
      else if(action==="cancel")editing=false;
      else if(action==="ok"||action==="apply"){
        const controls=[...main.querySelectorAll("[data-setting-field]")];
        if(controls.some(control=>!control.reportValidity()))return false;
        saved[key]=controls.map(control=>control.type==="checkbox"?control.checked:control.value);
        editing=action==="apply";
      }else if(/^\d+$/.test(action))tab=Number(action);
    }
    function context(event){
      if(editing||!event.target.closest(".emu-mmc-content"))return false;
      const id=event.target.closest("[data-lab-setting]")?.dataset.labSetting;
      if(/^\d+$/.test(id))tab=Number(id);
      event.preventDefault();menu=true;return true;
    }
    return {has,select,render,handle,context,reset(){saved={};select(active);}};
  }
  root.LabSettings={create};
})(window);
