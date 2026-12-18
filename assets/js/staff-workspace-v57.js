/* V57 shared workspace: permission-aware navigation and unsaved-change protection.
 * No network calls, credentials, business data or persistent browser storage.
 */
(function(){
 'use strict';
 const base='/staff/';
 const roles=['owner','director','teacher','frontdesk'];
 // Main navigation, the task finder and the nine standalone pages use one catalogue.
 const catalog=[
  ['consult','상담·등록',[['inquiries','상담 접수'],['students','학생 관리'],['enrolled','정규생 DB','students',['owner','director']],['waitlist','대기 상담'],['registrations','등록 서류']]],
  ['class','수업·출결',[['weekly','주간 시간표','students',['owner','director']],['classes','수업반 편성'],['capacity','반별 정원'],['roster','수강생 명단'],['attendance','출결 체크'],['makeups','결석·보강'],['handoff','보호자 인계']]],
  ['sensory','수업 준비',[['experiences','월간 체험 테마'],['themes','월간 수업안'],['curriculum','회차별 수업안','themes',['owner','director','teacher']],['materials','준비물·재료','themes',['owner','director','teacher']],['safety','재료·안전 점검']]],
  ['service','수납·문서',[['tuition','수납·환불'],['documents','보호자 문서·PDF'],['templates','서식 문구','documents',['owner','director']],['content','안내 문구','courseSettings',['owner','director']]]],
  ['admin','운영 관리',[['operations','시설·운영 점검'],['courseSettings','수강 조건'],['settings','운영 설정','courseSettings',['owner','director']],['compliance','법정·행정 관리'],['staffCompliance','직원 필수 확인'],['users','직원 계정·권한'],['payroll','직원 급여'],['finance','운영 손익'],['planning','손익 계획','finance',['owner']],['costs','비용 항목','finance',['owner']],['integration','연동·요금','courseSettings',['owner']],['security','접속 기록·백업']]]
 ];
 const labels={home:'업무 홈'},titles={};
 const pageGroups=catalog.map(([id,label,entries])=>{
   titles[id]=label;
   const items=entries.map(([key,title,permission,roles])=>{
     labels[key]=title;
     const path=key==='weekly'?'?area=consult&page=students&view=week':key==='enrolled'?'?area=consult&page=students&view=enrolled':permission?key+'/':'?area='+id+'&page='+key;
     return [title,path,permission||key,roles,key];
   });
   return {id,label,items};
 });
 let guard=null,user=null,allowUnloadUntil=0;
 const node=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
 const can=(item)=>Boolean(user&&(!['weekly','enrolled'].includes(item[4])||user.role==='owner'||user.canContact===true)&&(!item[3]||item[3].includes(user.role))&&user.permissions?.read?.[item[2]]===true);
 function links(){
   if(!user)return [];
   return pageGroups.flatMap(group=>group.items.filter(can).map(item=>({label:item[0],href:base+item[1],group:group.label,area:group.id,route:item[4],keywords:item[4]==='weekly'?'주간 시간표 엑셀 체험 예약 명단 일정':item[4]==='enrolled'?'정규 학생 등록 수강생 반 배정 재원 휴원 퇴원':item[2]})));
 }
 function isCurrent(href){
   const target=new URL(href,location.origin),here=new URL(location.href);
   if(target.pathname.replace(/index\.html$/,'')!==here.pathname.replace(/index\.html$/,''))return false;
   return target.searchParams.get('page')===here.searchParams.get('page')&&target.searchParams.get('view')===here.searchParams.get('view');
 }
 function render(){
   const mount=document.getElementById('bw57WorkspaceNav');if(!mount)return;
   mount.replaceChildren();mount.hidden=!user;
   document.querySelectorAll('.bw57-direct-link').forEach(a=>{a.hidden=Boolean(user);});
   if(!user)return;
   const main=Boolean(document.getElementById('workspace')&&document.getElementById('loginScreen'));
   if(!main){const home=node('a','업무 홈');home.href=base;home.className='bw57-nav-home';mount.appendChild(home);}
   if(user.permissions?.read?.home===true){const hub=node('a','오늘의 업무');hub.href=base+'workbench/';hub.className='bw57-nav-home bw58-nav-hub';if(isCurrent(hub.href))hub.setAttribute('aria-current','page');mount.appendChild(hub);}
   for(const group of pageGroups){
     const visible=group.items.filter(item=>can(item)&&(!main||!item[1].startsWith('?')));if(!visible.length)continue;
     const box=node('details');box.className='bw57-nav-group';
     const summary=node('summary',group.label);box.appendChild(summary);
     const list=node('div');list.className='bw57-nav-list';
     for(const item of visible){
       const a=node('a',item[0]);a.href=base+item[1];
       if(isCurrent(a.href))a.setAttribute('aria-current','page');
       list.appendChild(a);
     }
     box.appendChild(list);mount.appendChild(box);
   }
   mount.hidden=!mount.children.length;
   if(!mount.hidden){const close=node('span',main?'독립 업무 화면':'업무 바로가기');close.className='bw57-nav-label';mount.appendChild(close);}
 }
 function setUser(value){user=value&&roles.includes(value.role)&&!value.mustChange?value:null;render();}
 function clearUser(){guard=null;setUser(null);}
 function setGuard(fn){guard=typeof fn==='function'?fn:null;}
 function clearGuard(){guard=null;}
 function needsGuard(){try{return guard?guard()||'':'';}catch(_){return '';}}
 function confirmLeave(){const message=needsGuard();return !message||window.confirm(message);}
 // Covers external workflow links and browser navigation without trapping the user.
 // Main SPA navigation calls confirmLeave explicitly.
 document.addEventListener('click',event=>{
   const a=event.target.closest?.('a[href]');
   if(!a||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||a.target==='_blank'||a.hasAttribute('download'))return;
   let next;try{next=new URL(a.href,location.href);}catch(_){return;}
   if(!/^https?:$/.test(next.protocol))return;
   const current=new URL(location.href);
   if(next.origin===current.origin&&next.pathname===current.pathname&&next.search===current.search&&next.hash!==current.hash)return;
   if(document.getElementById('workspace')&&next.origin===current.origin&&next.pathname==='/staff/'&&next.searchParams.get('page')==='students'&&['week','enrolled'].includes(next.searchParams.get('view'))&&window.BW63Tracker&&user?.permissions?.read?.students&&(user.role==='owner'||user.canContact))return;
   if(needsGuard()){
     if(!confirmLeave()){event.preventDefault();event.stopImmediatePropagation();return;}
     allowUnloadUntil=Date.now()+2000;
   }
 },true);
 window.addEventListener('beforeunload',event=>{if(Date.now()>allowUnloadUntil&&needsGuard()){event.preventDefault();event.returnValue='';}});
 document.addEventListener('toggle',event=>{
   if(!event.target.matches?.('#bw57WorkspaceNav details')||!event.target.open)return;
   document.querySelectorAll('#bw57WorkspaceNav details[open]').forEach(d=>{if(d!==event.target)d.open=false;});
 },true);
 document.addEventListener('keydown',event=>{if(event.key==='Escape')document.querySelectorAll('#bw57WorkspaceNav details[open]').forEach(d=>{d.open=false;d.querySelector('summary')?.focus();});});
 document.addEventListener('click',event=>{if(!event.target.closest?.('#bw57WorkspaceNav'))document.querySelectorAll('#bw57WorkspaceNav details[open]').forEach(d=>{d.open=false;});});
 // Restore from back/forward cache only with a fresh authorization check.
 // Reload rather than displaying a retained private workspace after a logout.
 window.addEventListener('pageshow',event=>{if(event.persisted&&user)location.reload();});
 window.BW57Workspace=Object.freeze({labels:Object.freeze(labels),titles:Object.freeze(titles),setUser,clearUser,setGuard,clearGuard,confirmLeave,render,links});
})();
