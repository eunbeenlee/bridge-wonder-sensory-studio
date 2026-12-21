/* V61: operational routines; same-session class desk. No new RPCs, storage or data schema. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const button=(text,fn,primary=false)=>{const b=node('button','bw61-action'+(primary?' bw61-primary':''),text);b.type='button';b.onclick=fn;return b};
const dateKST=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date());
const validDate=d=>typeof d==='string'&&/^20\d{2}-\d{2}-\d{2}$/.test(d)&&!Number.isNaN(Date.parse(d+'T00:00:00+09:00'));
let context={classId:'',date:''},safetyReset=null,safetyBusySetter=null;
function clear(){context={classId:'',date:''};safetyReset=null;safetyBusySetter=null}
const routines={
 daily:{label:'매일 · 수업 전후',tasks:[
 ['신규 문의·체험 예약','문의 상태, 연락 일정과 체험 확정 여부를 확인.','inquiries','peach'],
 ['대기·시간 변경','빈자리와 대기 순서, 연락 필요 건을 확인.','waitlist','peach'],
 ['등록·동의 서류','정식 등록, 보호자 동의와 계약 기록을 확인.','registrations','peach'],
 ['당일 수업 일정','시간표·반 배정·교사 담당을 확인. 휴강이나 일정 변경은 원래 대장에서 확인.','classes','blue'],
 ['수업 전 안전','재료 유통 상태, 공간·위생·삼킴 위험 및 보호자 사전안내 확인.','safety','lilac'],
 ['출결 체크','확정된 수강생의 실제 출결을 기록.','attendance','blue'],
 ['보호자 동반·종료','수업 내내 보호자 동반 및 종료 인계 확인.','handoff','blue'],
 ['결석·보강','요청 접수, 승인 상태, 대체 수업일 확인.','makeups','blue'],
 ['수납·환불 확인','실제 납부·환불 증빙을 확인하고 기록.','tuition','cream'],
 ['시설 마감','교구 세척, 바닥·출입문·전기·수전 및 이상 여부 점검.','operations','sage']]},
 weekly:{label:'매주',tasks:[
 ['반별 정원·대기','등록 인원과 남은 자리, 대기 안내를 확인.','capacity','blue'],
 ['다음 주 수업 준비','월령별 수업안, 도구 및 진행 방법 확인.','curriculum','lilac'],
 ['재료·소모품','소요량, 유통기한, 발주와 세척용품 확인.','materials','lilac'],
 ['보강 계획','대체 반 정원·보강 확정 여부 확인.','makeups','blue'],
 ['아이 기본정보','반 배정, 등록 및 보호자 연락처 변경 확인.','students','peach'],
 ['보호자 안내·문서','수업 변경·준비물 안내와 필요한 서류 발급 기록 확인.','documents','cream'],
 ['체험 운영·홍보','체험 테마, 공개 여부와 실제 일정 확인.','experiences','peach'],
 ['운영 점검·보완','담당자, 기한, 증빙 및 미완료 항목 확인.','operations','sage']]},
 monthly:{label:'매월',tasks:[
 ['월간 커리큘럼','그림책·노래·감각활동과 월령별 교수 계획 확정.','themes','lilac'],
 ['재료비·구매계획','예상 소요량과 실제 구매비용 비교.','costs','cream'],
 ['수납 정산','실제 수납·환불과 증빙, 별도 결제대장 대조.','tuition','cream'],
 ['직원 급여','근무·급여 자료 확인 후 실제 지급 및 공제 검토.','payroll','cream'],
 ['손익·현금흐름','매출·고정비·변동비와 자금 흐름 검토.','finance','cream'],
 ['반별 손익 계획','예상 인원과 반 운영 횟수, 재료비 등 시나리오 비교.','planning','cream'],
 ['직원 준수·교육','적용되는 직원 교육·안전·증빙 기록 확인.','staffCompliance','sage'],
 ['계정·백업','퇴직자 권한 및 백업·접속 기록 점검.','security','sage'],
 ['법정·행정 확인','사업 형태별 적용 의무와 실제 증빙 확인.','compliance','sage']]},
 term:{label:'텀 시작 · 종료',tasks:[
 ['신규 텀 시간표','개강일, 운영 기간, 시간표와 담당 배정 확인.','classes','blue'],
 ['정규 과정 요금','정규 요금 승인값 및 보호자 공개값 확인.','integration','cream'],
 ['이용 조건·보강 기준','해당 과정의 등록·환불·보강·운영 안내 검토.','courseSettings','cream'],
 ['재등록·반 이동','아이별 등록 상태와 다음 텀 반 배정을 확인.','students','peach'],
 ['등록 확인·동의','계약, 보호자 동의·등록 확정 여부 확인.','registrations','peach'],
 ['정원·대기 재정리','확정 인원과 대기 명단 검토.','capacity','blue'],
 ['회차별 수업안 확정','텀별 목표·월령 차이·수업 구성 검토.','curriculum','lilac'],
 ['안내문·서식 갱신','공개 안내, 문서 서식·운영 설정 검토.','content','sage'],
 ['수강 종료 서류','요청된 확인서·계약서 사본 등 발급 이력 확인.','documents','cream'],
 ['텀 손익 점검','수납·환불·비용 실적과 다음 텀 계획 비교.','finance','cream']]}
};
function routeKey(href){const u=new URL(href,location.origin);return u.searchParams.get('view')==='week'?'weekly':u.searchParams.get('view')==='enrolled'?'enrolled':u.searchParams.get('page')||u.pathname.split('/').filter(Boolean).pop()||''}
function mountRoutine(root,links,navigate){
 if(!root||root.querySelector('.bw61-routine')||!Array.isArray(links))return;
 const allowed=new Map();for(const l of links){try{const u=new URL(l.href,location.origin);if(u.origin===location.origin&&u.pathname.startsWith('/staff/'))allowed.set(routeKey(l.href),l.href)}catch(_){}}
 if(!allowed.size)return;
 const shell=node('section','bw61-routine'),head=node('div','bw61-head'),copy=node('div');copy.append(node('h3','','운영 루틴'),node('p','','업무 주기에 맞춰 확인할 항목과 실제 기록 화면으로 이동하세요. 아래는 권한별 점검 가이드이며 완료 상태를 뜻하지 않습니다.'));head.append(copy);const tabs=node('div','bw61-tabs'),grid=node('div','bw61-grid');shell.append(head,tabs,grid);const foot=node('p','bw61-note','알레르기·응급 연락·사고기록, 사진 동의, 재등록·미수금 등은 승인된 별도 기록이 있는지 확인하세요. 이 가이드는 해당 전용 대장의 설치나 법적 적합성을 보증하지 않습니다.');foot.style.marginTop='12px';shell.append(foot);
 function draw(key){grid.replaceChildren();tabs.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.routine===key)));for(const [title,desc,route,tone] of routines[key].tasks){if(!allowed.has(route))continue;const item=node('article','bw61-task');item.dataset.tone=tone;const a=node('a','','업무 열기 →');a.href=allowed.get(route);if(navigate&&new URL(a.href).searchParams.has('page'))a.addEventListener('click',e=>{if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();navigate(route)});item.append(node('h4','',title),node('p','',desc),a);grid.append(item)}if(!grid.children.length)grid.append(node('p','bw61-note','현재 권한에서 볼 수 있는 항목이 없습니다.'))}
 for(const [key,group] of Object.entries(routines)){if(!group.tasks.some(x=>allowed.has(x[2])))continue;const b=button(group.label,()=>draw(key));b.dataset.routine=key;b.setAttribute('aria-pressed','false');tabs.append(b)}
 if(!tabs.children.length)return;
 const home=Boolean(root.querySelector('.bw52-home-hero')),detail=node('details','bw61-routine-detail'),summary=node('summary','','주기별 업무 확인');detail.append(summary,tabs,grid,foot);detail.open=!home;shell.append(detail);
 const anchor=home?root.querySelector('.metric-grid'):root.querySelector('.bw58-section');if(anchor)anchor.after(shell);else root.append(shell);draw(tabs.firstElementChild.dataset.routine);
}
function sessionBar(page,env,getSelection){
 const shell=node('section','bw61-session'),head=node('div','bw61-head'),copy=node('div'),label=node('p','bw61-session-context');copy.append(node('h3','','수업 진행 모드'),label);head.append(copy);shell.append(head);const actions=node('div','bw61-actions');const defs=[['safety','1. 수업 전 안전'],['attendance','2. 출결'],['handoff','3. 보호자 동반·종료']];for(const [route,title] of defs){if(!env.can(route))continue;const b=button(title,()=>{const selected=getSelection();if(selected&&validDate(selected.date))context={...selected};env.navigate(route)});if(page===route)b.setAttribute('aria-current','step');actions.append(b)}shell.append(actions,node('p','bw61-note','같은 반과 날짜를 이어서 선택합니다. 각 단계는 실제 확인 후 따로 저장하세요.'));const update=()=>{const current=getSelection();label.textContent=current?.classId&&validDate(current.date)?'선택한 수업 · '+current.classId+' · '+current.date:'먼저 수업반과 날짜를 선택하세요.'};update();return {shell,update};
}
function renderRegister(page,env){
 const isAtt=page==='attendance',root=env.root,write=env.write===true;
 if(!env.active())return;
 const title=isAtt?'출결 관리':'보호자 동반·인계',desc=isAtt?'실제 출결을 확인한 뒤 변경된 기록만 저장하세요.':'보호자가 수업 내내 동반하는지 확인하고 종료 상태를 기록하세요.';
 root.replaceChildren(node('h2','page-title',title),node('p','page-description',desc));
 const panel=node('section','panel bw61-register'),fields=node('div','bw61-fields'),classLabel=node('label','','수업반'),dateLabel=node('label','','수업일'),classSelect=node('select'),dateInput=node('input');
 classSelect.setAttribute('aria-label','수업반');dateInput.type='date';dateInput.setAttribute('aria-label','수업일');dateInput.value=validDate(context.date)?context.date:dateKST();classSelect.append(new Option('반 선택',''));
 for(const c of env.classes||[]){if(c?.id)classSelect.append(new Option(String(c.id)+' · '+String(c.day||'')+' '+String(c.time||''),String(c.id)))}
 if(context.classId&&Array.from(classSelect.options).some(o=>o.value===context.classId))classSelect.value=context.classId;
 else if(isAtt&&!context.classId&&classSelect.options.length===2)classSelect.selectedIndex=1;
 classLabel.append(classSelect);dateLabel.append(dateInput);fields.append(classLabel,dateLabel);
 const actions=node('div','bw61-actions'),feedback=node('p','bw61-feedback'),stats=node('div','bw61-stats'),list=node('div','bw61-records');feedback.setAttribute('role','status');feedback.setAttribute('aria-live','polite');
 let records=[],busy=false,loaded=null,seq=0,selection={classId:classSelect.value,date:dateInput.value};
 const getSelection=()=>({classId:classSelect.value,date:dateInput.value});
 const same=(a,b)=>Boolean(a&&b&&a.classId===b.classId&&a.date===b.date);
 const step=sessionBar(page,env,getSelection);root.append(step.shell,panel);
 const columns=isAtt?[['status','출결',['미확인','출석','결석','보강']],['note','운영 메모',null]]:[['arrival','보호자 동반',['미확인','동반 확인','확인 필요']],['departure','종료 인계',['미확인','인계 확인','확인 필요']]];
 const norm=(r,key)=>String(r[key]??(key==='note'?'':'미확인'));
 const dirty=r=>columns.some(([key])=>r.controls[key].value!==r.baseline[key]);
 const pending=()=>records.filter(dirty);
 const guard=()=>busy?'조회 또는 저장 중입니다. 진행 중인 작업이 중단될 수 있습니다. 이동할까요?':pending().length?'저장하지 않은 기록이 있습니다. 변경을 버리고 이동할까요?':'';
 window.BW57Workspace?.setGuard(guard);
 function message(text,error=false){feedback.textContent=text;feedback.dataset.error=String(error)}
 function sync(){
   let n=pending().length;stats.replaceChildren(node('span','','조회 '+records.length+'명'),node('span','','변경 '+n+'건'));
   if(isAtt){for(const label of ['출석','결석','보강','미확인'])stats.append(node('span','',label+' '+records.filter(r=>r.controls.status.value===label).length+'명'))}
   for(const r of records){r.row.dataset.dirty=String(dirty(r));if(!r.state.dataset.error||r.state.dataset.error==='false')r.state.textContent=dirty(r)?'미저장':'변경 없음';for(const input of Object.values(r.controls))input.disabled=busy||!write;}
   loadBtn.disabled=busy;classSelect.disabled=busy;dateInput.disabled=busy;saveBtn.disabled=busy||!write||!loaded||!n;allBtn.disabled=busy||!write||!loaded||!records.length;
 }
 function invalidate(){seq++;records=[];loaded=null;list.replaceChildren();stats.replaceChildren();message('수업반과 날짜를 확인한 뒤 명단을 불러오세요.');sync()}
 function change(){const next=getSelection();if(pending().length&&!window.confirm('저장하지 않은 변경을 버리고 다른 수업을 선택할까요?')){classSelect.value=selection.classId;dateInput.value=selection.date;return}selection=next;context={classId:next.classId,date:validDate(next.date)?next.date:''};step.update();invalidate()}
 classSelect.onchange=change;dateInput.onchange=change;
 function build(item){const row=node('article','bw61-record'),name=node('strong','bw61-record-name',String(item.child||'이름 확인 필요'));row.append(name);const controls={},baseline={};for(const [key,label,options] of columns){const holder=node('label','',label),value=norm(item,key);let input;if(options){input=node('select');if(!options.includes(value))input.append(new Option('기존 값 확인 필요',value));for(const v of options)input.append(new Option(v,v))}else{input=node('input');input.type='text';input.maxLength=140;input.placeholder='일정 관련 메모만 입력'}input.value=value;input.setAttribute('aria-label',String(item.child||'수강생')+' '+label);controls[key]=input;baseline[key]=value;holder.append(input);row.append(holder)}
 const state=node('span','bw61-record-state','변경 없음');row.append(state);const record={item,controls,baseline,row,state};for(const input of Object.values(controls))input.addEventListener('input',()=>{state.dataset.error='false';sync()});return record}
 async function load(){if(busy||!env.active())return;const next=getSelection();if(!next.classId||!validDate(next.date)){message('수업반과 날짜를 선택해 주세요.',true);return}if(pending().length&&!window.confirm('변경을 버리고 다시 조회할까요?'))return;invalidate();busy=true;const epoch=++seq;message('수강생 기록을 불러오고 있어요.');sync();try{const data=await env.request(isAtt?'staffListAttendance':'staffListHandoffs',next);if(!env.active()||seq!==epoch||!same(next,getSelection()))return;if(!Array.isArray(data))throw Error('명단 응답을 확인해 주세요.');records=data.map(build);loaded=next;selection=next;context={...next};list.replaceChildren(...records.map(r=>r.row));message(records.length>4?'확정 명단이 4명을 초과합니다. 반별 정원과 등록 기록을 확인해 주세요.':records.length?'명단 조회 완료. 실제 상태를 확인해 주세요.':'해당 수업에 표시할 확정 수강생이 없습니다.',records.length>4)}catch(e){if(env.active()&&seq===epoch)message(String(e.message||'조회 실패'),true)}finally{if(env.active()&&seq===epoch){busy=false;sync()}}}
 async function save(){
   if(!write||busy||!env.active()||!same(loaded,getSelection()))return;
   const work=pending();
   if(!work.length)return;
   const target={...loaded},ids=work.map(r=>r.item.receipt);
   // Each request keeps its own authorization, row check, lock and audit.
   // Distinct attendance rows can overlap. Keep handoffs and repeated IDs serial.
   const width=isAtt&&ids.every(Boolean)&&new Set(ids).size===ids.length?2:1;
   busy=true;sync();
   let success=0,failed=0,nextIndex=0;
   const progress=()=>message('저장 중 · '+(success+failed)+' / '+work.length+'건');
   progress();
   async function worker(){
     while(env.active()&&nextIndex<work.length){
       const r=work[nextIndex++];
       const values=Object.fromEntries(columns.map(([key])=>[key,r.controls[key].value]));
       if(!r.item.receipt||columns.some(([key,,options])=>options&&!options.includes(values[key]))){
         failed++;r.state.dataset.error='true';r.state.textContent='상태 확인';progress();continue;
       }
       r.state.textContent='저장 중';
       try{
         await env.request(isAtt?'staffSaveAttendance':'staffSaveHandoff',{...target,receipt:r.item.receipt,...values});
         if(!env.active())return;
         r.baseline={...values};r.state.dataset.error='false';r.state.textContent='저장 완료';success++;
       }catch(e){
         if(!env.active())return;
         r.state.dataset.error='true';r.state.textContent='저장 실패';failed++;
       }
       progress();
     }
   }
   try{await Promise.all(Array.from({length:Math.min(width,work.length)},worker))}
   finally{if(env.active()){busy=false;sync()}}
   if(env.active())message('저장 성공 '+success+'건'+(failed?' · 실패 '+failed+'건 (실패 항목만 다시 저장할 수 있어요.)':' · 저장 완료'),failed>0);
 }
 const loadBtn=button('명단 불러오기',load,true),saveBtn=button('변경사항 일괄 저장',save,true),allBtn=button('미확인만 출석 선택',()=>{if(!write||busy||!loaded)return;if(!window.confirm('미확인인 수강생을 모두 출석으로 선택할까요? 실제 출석한 경우에만 진행해 주세요. 저장은 별도입니다.'))return;for(const r of records)if(r.controls.status.value==='미확인')r.controls.status.value='출석';sync()});
 actions.append(loadBtn);if(write&&isAtt)actions.append(allBtn);if(write)actions.append(saveBtn);panel.append(fields,actions,feedback,stats,list,node('p','bw61-note',isAtt?'개인 건강정보는 운영 메모에 기록하지 마세요. 변경한 학생만 저장됩니다. 오류가 나면 해당 학생의 기록을 다시 확인하세요.':'동반·종료 상태만 기록합니다. 확인이 필요한 경우 현장 대응을 우선하세요.'));
 sync();if(context.classId&&classSelect.value===context.classId&&validDate(dateInput.value))message('이전 단계의 수업을 이어서 선택했습니다. 명단을 불러오세요.');
}
function attachSafety(env,rows){
 if(!env.active())return;
 const form=$('safetyForm'),cl=$('safeClass'),dt=$('safeDate');if(!form||!cl||!dt)return;
 if(Array.from(cl.options).some(o=>o.value===context.classId)&&context.classId)cl.value=context.classId;
 if(validDate(context.date))dt.value=context.date;
 const get=()=>({classId:cl.value,date:dt.value}),step=sessionBar('safety',env,get);env.root.querySelector('.page-description')?.after(step.shell);
 const keys=['safeTheme','safeMaterial','safe-fresh','safe-room','safe-smallParts','safe-hygiene','safe-notice','safeAction'],fields=keys.map($).filter(Boolean);let selection=get(),baseline=[],busy=false;
 const dirty=()=>fields.some((el,i)=>el.value!==baseline[i]);
 const check=node('p','bw61-note');form.prepend(check);
 function apply(){const selected=get();const existing=(Array.isArray(rows)?rows:[]).find(r=>String(r.classId)===selected.classId&&String(r.date).slice(0,10)===selected.date);const names=['theme','material','fresh','room','smallParts','hygiene','notice','action'];fields.forEach((el,i)=>{const v=existing?String(existing[names[i]]??''):(el.id==='safeMaterial'?'식재료':'');if(el.tagName==='SELECT'){if(Array.from(el.options).some(o=>o.value===v))el.value=v;else el.selectedIndex=0}else el.value=v});baseline=fields.map(el=>el.value);check.textContent=existing?'최근 대장의 기존 점검값을 불러왔어요. 실제 상태를 다시 확인한 후 저장하세요.':'최근 조회 목록에서 해당 반·날짜 기록을 찾지 못했어요. 기존 기록이 있을 수 있으니 확인한 뒤 저장하세요.'}
 function change(){if(dirty()&&!window.confirm('저장하지 않은 점검 내용을 버리고 다른 수업을 선택할까요?')){cl.value=selection.classId;dt.value=selection.date;return}selection=get();context={classId:selection.classId,date:validDate(selection.date)?selection.date:''};step.update();apply()}
 cl.addEventListener('change',change);dt.addEventListener('change',change);apply();
 window.BW57Workspace?.setGuard(()=>busy?'점검 저장 중입니다. 이동할까요?':dirty()?'저장하지 않은 점검 내용이 있습니다. 이동할까요?':'');
 safetyReset=()=>{baseline=fields.map(el=>el.value);busy=false};safetyBusySetter=value=>{busy=Boolean(value)};form.addEventListener('submit',()=>{if(env.write){const s=get();if(s.classId&&validDate(s.date))context={...s}}},true);
}
function safetySaved(){if(safetyReset)safetyReset()}
function safetyBusy(value){if(safetyBusySetter)safetyBusySetter(value)}
window.BW61Operations=Object.freeze({mountRoutine,renderRegister,attachSafety,safetySaved,safetyBusy,clear});
function mountWorkbench(){const root=$('bw58Workspace');if(!root||root.hidden)return;mountRoutine(root,window.BW57Workspace?.links?.()||[])}
const workbench=$('bw58Workspace');if(workbench){new MutationObserver(()=>{if(workbench.hidden)workbench.querySelector('.bw61-routine')?.remove();else mountWorkbench()}).observe(workbench,{attributes:true,attributeFilter:['hidden']});const nav=$('bw57WorkspaceNav');if(nav)new MutationObserver(()=>{workbench.querySelector('.bw61-routine')?.remove();mountWorkbench()}).observe(nav,{childList:true,attributes:true,attributeFilter:['hidden']});mountWorkbench()}
})();
