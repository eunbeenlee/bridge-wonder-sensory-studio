'use strict';
// Exercise the actual Staff HTML with the repository's assets and synthetic Google responses.
// No credentials, private spreadsheet or network are needed.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {JSDOM, VirtualConsole}=require('jsdom');
const {createHarness, initialize}=require('./fixtures/payroll-gas-mock.cjs');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const caps=JSON.parse(read('assets/js/administration.js').match(/const BW24_CAPS=(\{[^\n]+\});/)[1]);
const sources=['당근','공식 홈페이지','네이버 검색','미확인',...Array.from({length:13},(_,i)=>'경로'+i)];
const child=['예시학생','2024-04-01','2026-12-14','당근','예시보호자','010-0000-0000','32','2027-01-12','화','11:30','신청','','','당근 채팅','',''];
const lead={at:'2026. 12. 11',receipt:'SAMPLE01',displayName:'새학생',child:'새학생',guardian:'보호자',phone:'01011110000',phoneValid:true,months:12,type:'체험수업 상담',preferredTime:'상관없음',note:'[보호자:보호자][희망횟수:미정][유입경로:네이버 검색] 체험 문의',status:'신규',contactMethod:'문자'};
const tick=async()=>{for(let i=0;i<3;i++)await new Promise(resolve=>setImmediate(resolve))};
const pay=createHarness();initialize(pay);
async function openPage(url,role='owner',access={},backend=null) {
 const vc=new VirtualConsole(),errors=[],requests=[];
 vc.on('jsdomError',e=>errors.push(e.message));
 const dom=new JSDOM(read('staff/'+url.split('?')[0]+'index.html'),{url:'https://example.test/staff/'+url,virtualConsole:vc,runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window,d=w.document,$=s=>d.querySelector(s);
 const user={role,name:'테스트',email:'fixture@example.test',canContact:true,permissions:{},...access};
 for(const k of ['read','write'])user.permissions[k]=Object.fromEntries(Object.entries(caps).map(([p,v])=>[p,v[k].includes(role)]));
 if(access.viewOnly)user.permissions.write.students=false;
 const noRows=['staff20Waitlist','staffListRoster','staffDocSources','staffDocHistory','staff20Themes','staffListRegistrations','staff20Makeups','staffListDailyChecks','staffListOperations','staff32ListCompliance','staffListStaffCompliance','staffListUsers','staffListAudit','staffListHandoffs','staffListAttendance'];
 const contactFields=['당근 ID','인스타그램 ID','웹사이트','네이버 ID','카카오톡 ID','이메일','홈페이지 접수번호','학생번호'];
 const tracked={v:[...child],row:6,rev:'version',contacts:['가상아이디','@sample','https://example.test','','','family@example.test','','']};
 const answer=(name,args)=>{
   requests.push(name);
   if(backend?.[name])return backend[name](...args);
   switch(name){
    case 'bridgeHealth':return {version:'27.0.0',transport:'google-apps-script'};
    case 'staffCurrentUser':return user;
    case 'staff23PasswordLogin':{
      if(args[0].password!=='valid-fixture-password')throw Error('비밀번호가 올바르지 않습니다.');
      return {token:'renewed-'+requests.filter(n=>n===name).length,user,expiresInMinutes:60};
    }
    case 'staffDashboard':return {role,classCount:0,newInquiries:1,pendingEnrollments:0};
    case 'staff20ActionCenter':return {items:[]};
    case 'staffListInquiries':return [lead,{...lead,receipt:'SAMPLE02',child:child[0],displayName:child[0],phone:'01000000000'}];
    case 'staff63StudentList':return {contactFields,records:access.records||[tracked],at:'2026-12-16',sources,summary:[...sources,'경로 미입력 등','합계'].map((s,i)=>[s,Number(i===0||i===18),0,0,0])};
    case 'staff37ListStudents':return {manual:[],online:[],classes:[{id:'BW-TUE',day:'화',time:'10:00'}],inquiries:[lead]};
    case 'staff66Enroll':{
      const [,p,track]=args;assert.equal(track.rev,tracked.rev);assert.equal(p.child,tracked.v[0]);
      const id='BW-S-123456ABCDEF';tracked.v[11]='등록';tracked.contacts[7]=id;tracked.rev='next';
      return {ok:true,id,revision:1,tracker:{records:[tracked],sources,contactFields,at:'2026-12-16',savedRow:6}};
    }
    case 'staffDocTypes':return [{id:'notice',label:'안내문'}];
    case 'staffListClasses':return {rows:[],templates:[]};
    case 'staff20Capacity':case 'staff37ListExperiences':case 'staff22GetCourseSettings':return {rows:[]};
    case 'staffListTuition':return {students:[],records:[]};
    case 'staff45ListLessonPlans':return {items:[],versions:[]};
    case 'staff49FinanceRead':return {entries:[],settings:{revision:0,values:null}};
    case 'payrollCommand':return pay.call(args[1],args[2]);
    case 'staff58WorkspaceSnapshot':return {version:'58.0.0',blocks:[{key:'inquiries',state:'ready',metrics:{total:1,pending:1,unknown:0}}],date:'2026-12-16'};
    case 'staff56PlanningRead':return {version:'56.0.0',plan:{revision:0},sources:{}};
    case 'staff55ReadPricing':return {version:'55.0.0',draft:{values:{weeks:10,total:320000}}};
    case 'staff55SystemStatus':return {version:'55.0.0',ready:true,tabs:[{name:'예시',group:'core',state:'ready'}]};
    case 'staff51ListContent':return {section:args[1],items:[],canWrite:true};
    case 'staffLogout':return {ok:true};
    default:if(noRows.includes(name))return [];
      errors.push('unexpected request '+name);throw Error(name);
   }
 };
 w.sessionStorage.setItem('bw17_staff_session','owner-token');
 w.HTMLElement.prototype.scrollIntoView=w.HTMLElement.prototype.scrollTo=w.scrollTo=()=>{};
 w.matchMedia=()=>({matches:false,addEventListener(){}});
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
 w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'))};
 w.confirm=()=>true;
 w.fetch=async(_,o)=>{const {method,args}=JSON.parse(o.body);return {ok:true,text:async()=>JSON.stringify({ok:true,value:await answer(method,args)})}};
 const run=src=>{const file=new URL(src).pathname;assert.match(file,/^\/assets\/js\//);w.eval(read(file)+'\n//# sourceURL='+file)};
 const watcher=new w.MutationObserver(events=>{
   for(const e of events)for(const n of e.addedNodes)if(['SCRIPT','LINK'].includes(n.tagName)){
     if(n.src)run(n.src);
     n.dispatchEvent(new w.Event('load'));
   }
 });
 watcher.observe(d.documentElement,{childList:true,subtree:true});
 for(const s of d.querySelectorAll('script[src]'))run(s.src);
 await tick();
 const click=async selector=>{const el=$(selector);assert(el,selector);assert(!el.disabled,selector);el.click();await tick()};
 function verify(label){
   const failure=$('#retryPage, [data-error="1"]:not([hidden]), .t63-body [role=alert], .bw24-loading');
   assert(!failure,label+' '+failure?.parentElement?.textContent.trim().slice(0,235));
   assert.deepEqual(errors,[],label+' '+errors.join(', '));
 }
 const close=()=>{watcher.disconnect();dom.window.close()};
 return {w,d,$,verify,requests,click,close};
}
(async()=>{
 const home=await openPage('','owner',{},{
   staffDashboard:(_token,include)=>{assert.equal(include,true);return {
     classCount:1,newInquiries:2,pendingEnrollments:0,
     items:[{label:'상담 연락 확인',page:'inquiries',count:2}]};}
 });
 try{
   home.verify('combined home');
   assert(home.$('#bw65Pending [data-bw20goto="inquiries"]'));
   assert.equal(home.requests.filter(x=>x==='staffDashboard').length,1);
   assert(!home.requests.includes('staff20ActionCenter'));
   console.log('PASS one request for home metrics and tasks');
 }finally{home.close()}
 let failAudit,tries=0;
 const stats=await openPage('?area=admin&page=security','owner',{},{
   staffListAudit:()=>++tries===1?new Promise((_,reject)=>{failAudit=reject}):[{action:'테스트 조회',result:'성공'}]
 });
 try{
   const {click,$}=stats;
   assert.match($('#bw74Timing').textContent,/화면 속도 확인/);
   assert($('#backupNow').disabled&&$('#bw74Read').disabled);
   failAudit(Error('조회 지연'));await tick();
   assert.match($('#bw74AuditStatus').textContent,/조회 지연/);
   assert($('#backupNow').disabled);
   await click('#bw74Read');
   assert.match($('#bw74Rows').textContent,/테스트 조회/);
   assert.equal(tries,2);assert(!$('#backupNow').disabled);
   assert(!stats.requests.includes('staffBackupNow'));
   stats.verify('timing and independent audit refresh');
   console.log('PASS timing stays visible during audit delay and owner can retry only the read');
 }finally{stats.close()}
 let activeSaves=0,peakSaves=0;
 const savedReceipts=[],deferred=[];
 const attendance=await openPage('?area=class&page=attendance','owner',{},{
   staffListClasses:()=>({rows:[{id:'BW-TEST',day:'화',time:'10:00'}],templates:[]}),
   staffListAttendance:()=>[1,2,3,4].map(n=>({receipt:'QA-'+n,child:'가상'+n,status:'미확인'})),
   staffSaveAttendance:(_token,p)=>{
     assert.equal(p.classId,'BW-TEST');assert.equal(p.status,'출석');
     savedReceipts.push(p.receipt);peakSaves=Math.max(peakSaves,++activeSaves);
     return new Promise((resolve,reject)=>deferred.push((fail=false)=>{
       activeSaves--;if(fail)reject(Error('가상 실패'));else resolve({ok:true});
     }));
   }
 });
 try{
   const {click,$,w}=attendance;
   assert.equal($('.bw61-fields select').value,'BW-TEST');
   await click('.bw61-register .bw61-actions button:first-child');
   await click('.bw61-register .bw61-actions button:nth-child(2)');
   assert.equal(activeSaves,0);
   await click('.bw61-register .bw61-actions button:last-child');
   assert.equal(activeSaves,2);
   assert($('.bw61-register .bw61-actions button:last-child').disabled);
   deferred.shift()();deferred.shift()(true);await tick();
   assert.equal(activeSaves,2);deferred.shift()();deferred.shift()();await tick();
   assert.equal(activeSaves,0);assert.equal(peakSaves,2);
   assert.match($('.bw61-feedback').textContent,/성공 3건.*실패 1건/);
   assert.deepEqual(savedReceipts,['QA-1','QA-2','QA-3','QA-4']);
   await click('.bw61-register .bw61-actions button:last-child');
   assert.deepEqual(savedReceipts,['QA-1','QA-2','QA-3','QA-4','QA-2']);
   deferred.shift()();await tick();
   assert($('.bw61-register .bw61-actions button:last-child').disabled);
   assert.equal(w.document.querySelectorAll('.bw61-record[data-dirty=true]').length,0);
   attendance.verify('attendance');
   console.log('PASS attendance concurrency capped at two and only failed rows remain for explicit retry');
 }finally{attendance.close()}
 const app=await openPage(''),{w,d,$,verify,requests,click}=app;
 try{
   verify('home');assert(!$('#workspace').hidden);assert($('.bw52-home-hero'));
   const routes=[...d.querySelectorAll('#bw33MenuPanels [data-bw33go]')].map(b=>[b.closest('section').id.slice('bw33Panel-'.length),b.dataset.bw33go]);
   assert.deepEqual(routes.map(r=>r[1]).sort(),Object.keys(caps).filter(k=>k!=='home').sort());
   for(const [group,key] of routes){
     await click('[data-bw33group-trigger="'+group+'"]');
     assert(!$('#bw33Panel-'+group).hidden,group);
     await click('#bw33Panel-'+group+' [data-bw33go="'+key+'"]');
     assert.equal(new URL(w.location.href).searchParams.get('page'),key);
     verify(key);assert($('#pageBody').textContent.trim(),key);
     if(key==='students'){
       assert($('[data-row]'));await click('[data-view="1"]');assert.equal($('tfoot th').textContent,'합계');
       await click('[data-channel="당근"]');assert.equal($('[data-result]').textContent,'1명 표시 · 전체 1명');
       await click('[data-view="2"]');assert($('#bw37StudentForm'));
     }
   }
   console.log('PASS home and '+routes.length+' Staff screens via all five navigation groups');
   async function go(group,key){
     await click('[data-bw33group-trigger="'+group+'"]');
     await click('#bw33Panel-'+group+' [data-bw33go="'+key+'"]');verify(key);
   }
   await go('consult','inquiries');
   $('#inqSearch').value='010-1111';$('#inqSearch').dispatchEvent(new w.Event('input'));
   assert.equal(d.querySelectorAll('[data-track-inquiry]').length,1);
   await click('[data-track-inquiry="SAMPLE01"]');
   assert.equal($('[name=c0]').value,'새학생');assert.equal($('[name=c2]').value,'2026-12-11');
   assert.equal($('[name=c3]').value,'네이버 검색');assert.equal($('[name=c13]').value,'홈페이지 상담');
   assert.equal($('[name=c6]').value,'12개월');
   assert(w.BW57Workspace.confirmLeave());w.confirm=()=>false;
   await click('[data-close]');assert($('dialog.t63-editor').open);
   w.confirm=()=>true;await click('[data-close]');
   await go('consult','inquiries');await click('[data-track-inquiry="SAMPLE02"]');
   assert.equal($('[name=c3]').value,'당근');assert.equal($('[name=c5]').value,child[5]);
   assert.match($('[data-note]').textContent,/기존 기록/);
   await click('[data-transfer]');
   assert.equal($('#bw37Child').value,child[0]);
   assert.equal($('#bw37Joined').value,child[2]);
   assert(!requests.some(m=>/Save/.test(m)));
   assert(!w.location.href.includes('SAMPLE'));
   console.log('PASS inquiry handoff, original source preservation, unsaved edits, transfer without auto-enrollment');
   await click('#logoutBtn');assert($('#workspace').hidden);assert.equal($('#pageBody').textContent,'');
 }finally{app.close()}
 const route='?area=consult&page=students&view=new';
 const registered=[],savedId='BW-S-123456ABCDEF';
 const db={
   staff37ListStudents:()=>({manual:registered,online:[],classes:[{id:'BW-TUE',day:'화',time:'10:00'}],inquiries:[]}),
   staff63StudentList:()=>{throw Error('학생 관리표 연결 실패')},
   staff37SaveStudent:(_,p)=>{
     assert.equal(p.inquiryReceipt,'');assert.equal(p.status,'임시등록');assert.equal(p.phone,'01000000001');
     assert.deepEqual(p.classIds,[]);
     registered.push({...p,id:savedId,revision:1,source:'직접 등록'});
     return {ok:true,id:savedId,revision:1};
   }
 };
 const directCase=await openPage('','owner',{},db);
 try{
   const {w,click,$,requests}=directCase;
   assert($('[data-direct-link]'));
   await click('[data-student-view="5"]');
   assert.equal(new URL(w.location.href).searchParams.get('view'),'new');
   assert($('#bw37StudentEditor').open);assert.match($('#t68Sync').textContent,/정규생 DB에만/);
   $('#bw37Child').value='가상학생';$('#bw37Guardian').value='보호자';$('#bw37Phone').value='010';
   const submit='#bw37StudentForm [type=submit]';
   await click(submit);assert.match($('#bw37StudentFeedback').textContent,/휴대전화/);
   $('#bw37Phone').value='010-0000-0001';
   $(submit).click();$(submit).click();await tick();
   assert.equal(registered.length,1);
   assert.equal(requests.filter(k=>k==='staff37SaveStudent').length,1);
   assert.equal(requests.filter(k=>k==='staff37ListStudents').length,2);
   assert(!requests.includes('staff66Enroll'));
   assert.match($('#t68Check').textContent,/다시 확인했습니다/);
   await click('#t68Promote');assert.equal($('#bw37StudentId').value,savedId);
   assert.equal($('#bw37Status').value,'재원');assert.equal($('#bw37Class1').value,'');
   assert.equal(registered[0].status,'임시등록');
   assert(!JSON.stringify(w.sessionStorage).includes('가상학생'));assert(!w.location.href.includes(savedId));
   directCase.verify('direct student registration');
 }finally{directCase.close()}
 const restored=await openPage(route,'owner',{},db);
 try{
   const {click,$,requests}=restored;
   assert($('#bw37StudentEditor').open);assert.equal($('#bw37Child').value,'');
   $('#bw37Child').value='가상학생';$('#bw37Guardian').value='보호자';$('#bw37Phone').value='01000000001';
   await click('#bw37StudentForm [type=submit]');assert(!requests.includes('staff37SaveStudent'));
   await click('#bw37StudentFeedback button');
   assert.equal($('#bw37StudentId').value,savedId);assert.equal($('#bw37Status').value,'임시등록');
   await click('[data-bw37-promote]');assert.equal($('#bw37Status').value,'재원');
   restored.verify('duplicate guard and transition');
 }finally{restored.close()}
 const immediate=await openPage(route,'director',{viewOnly:true});
 try{assert(!immediate.$('[data-view="5"],[data-direct-link],#bw37StudentForm'));immediate.verify('read-only deep link')}
 finally{immediate.close()}
 console.log('PASS direct registration, DB readback, offline tracker, double click, duplicate and write permissions');
 const quick=await openPage(route,'owner',{},{
   staff37ListStudents:db.staff37ListStudents,
   staff66Enroll:(_,p,row)=>{
     assert.equal(p.status,'재원');assert.equal(p.inquiryReceipt,'');assert.equal(p.id,'');
     assert.deepEqual(p.classIds,['BW-TUE']);assert.equal(p.weekly,'주 1회');
     assert.equal(row.row,0);assert.equal(row.rev,'');assert.equal(row.v[2],p.joined);
     assert.equal(row.contacts[1],'@sample2');assert.equal(row.contacts[2],'https://example.test');
     const id='BW-S-000000000002';
     registered.push({...p,id,revision:1,source:'직접 등록'});
     row.contacts[7]=id;row.row=7;row.rev='new';
     return {ok:true,id,revision:1,tracker:{records:[row],sources,savedRow:7}};
   }
 });
 try{
   const {click,$,requests}=quick;
   await click('[data-status="재원"]');
   $('#bw37Child').value='가상학생2';$('#bw37Guardian').value='보호자';$('#bw37Phone').value='01000000002';
   $('#bw37Birth').value='2024-01-01';$('#bw37Class1').value='BW-TUE';$('#bw37Relation').value='모';
   $('#bw37Verified').value='2026-12-21';
   const submit='#bw37StudentForm [type=submit]';
   await click(submit);assert.match($('#bw37StudentFeedback').textContent,/증빙/);
   assert(!requests.includes('staff66Enroll'));
   $('#bw37Evidence').value='가상 확인서';
   $('[name=channel1]').value='@sample2';$('[name=channel2]').value='example.test';
   await click(submit);
   assert.match($('#t68Result').textContent,/정규 등록 완료/);
   assert.match($('#t68Check').textContent,/다시 확인했습니다/);
   assert.equal(requests.filter(k=>k==='staff66Enroll').length,1);
   await click('#t68Another');assert.equal($('#bw37Child').value,'');
   quick.verify('regular direct registration');
   console.log('PASS immediate regular enrollment, class, guardian proof and linked channels without prior inquiry');
 }finally{quick.close()}
 let releaseIntake;
 const delayedIntake=new Promise(resolve=>{releaseIntake=resolve});
 const intakeCase=await openPage('?area=consult&page=students&view=enrolled','owner',{},{
   staff63StudentList:()=>delayedIntake
 });
 try{
   const {click,w,$,requests}=intakeCase;
   assert($('#bw37StudentRows'));assert.match($('#bw69Import').textContent,/불러오는 중/);
   assert.equal(new URL($('#bw37AcademicScript').src).origin,w.location.origin);
   const contacts=['가상 아이디','@intake','https://example.test','','','intake@example.test','',''];
   const contactFields=['당근 ID','인스타그램 ID','웹사이트','네이버 ID','카카오톡 ID','이메일','홈페이지 접수번호','학생번호'];
   releaseIntake({records:[{v:child,row:6,rev:'first',contacts}],sources,contactFields});
   await tick();
   assert.match($('#bw69Import').textContent,/불러오기 · 1명/);
   await click('#bw69Import summary');
   $('#bw69Search').value='@intake';$('#bw69Search').dispatchEvent(new w.Event('input'));
   assert.equal($('#bw69Choice').value,'6');
   await click('#bw69Fill');
   assert.equal($('#bw37Child').value,child[0]);assert.equal($('#bw37Joined').value,child[2]);
   assert.equal($('#bw37Email').value,contacts[5]);assert.equal($('#bw37Status').value,'임시등록');
   assert($('#bw66Sync').checked);assert.equal($('[name=channel0]').value,contacts[0]);
   assert(!requests.some(x=>/Save|Enroll/.test(x)));
   assert(!w.location.href.includes('intake')&&!JSON.stringify(w.sessionStorage).includes('intake'));
   w.confirm=()=>false;await click('#bw66Reload');assert.equal($('#bw37Child').value,child[0]);
   intakeCase.verify('intake picker');
   console.log('PASS local Staff assets, independent roster, intake lookup and preserved unsaved entries');
 }finally{intakeCase.close()}
 const enroll=await openPage('');
 try{
   const {click,w,d,$,requests}=enroll;
   assert($('[data-enroll-link]'));await click('[data-goto="students"]');
   assert.equal(d.querySelectorAll('.t66-sheet thead th').length,25);
   for(const mode of ['card','grid'])await click('[data-layout="'+mode+'"]');
   for(const q of ['가상아이디','@sample','EXAMPLE.test','01000000000']){
     $('[data-filter=q]').value=q;$('[data-filter=q]').dispatchEvent(new w.Event('input'));
     assert($('[data-row="6"]'));
   }
   await click('[data-row="6"]');
   $('[name=channel2]').value='javascript:void(0)';await click('dialog button[type=submit]');
   assert(!requests.includes('staff63StudentSave'));assert.match($('[data-note]').textContent,/웹사이트/);
   await click('[data-close]');await click('[data-enroll="6"]');
   assert.equal($('#bw37Status').value,'재원');assert.equal($('#bw37Email').value,'family@example.test');
   assert($('#bw66Sync').checked);assert(!requests.includes('staff66Enroll'));
   $('#bw37Relation').value='모';$('#bw37Class1').value='BW-TUE';
   $('#bw37Verified').value='2026-12-16';$('#bw37Evidence').value='예시 확인서';
   await click('#bw37StudentForm [type=submit]');
   assert.equal(requests.filter(x=>x==='staff66Enroll').length,1);
   assert.match($('#bw66Result').textContent,/학생 관리표를 저장/);
   await click('[data-view="0"]');await click('[data-enroll="6"]');
   assert.equal($('#bw37StudentId').value,'BW-S-123456ABCDEF');
   for(const method of ['staff37ListStudents','staff63StudentList'])assert.equal(requests.filter(m=>m===method).length,1);
   assert(!JSON.stringify(w.sessionStorage).includes('family@example.test'));enroll.verify('registration');
   console.log('PASS contact search, invalid URLs, confirmed enrollment, link reuse and immediate saved roster');
 }finally{enroll.close()}
 const direct=await openPage('');
 try{
   const {click,$}=direct;
   await click('[data-goto="inquiries"]');
   assert.equal($('[data-bw37inquiry]').textContent,'정규생 DB');
   await click('[data-bw37inquiry="SAMPLE01"]');
   assert.equal($('#bw37Child').value,lead.child);
   assert.equal($('#bw37StudentForm [name=channel6]').value,'SAMPLE01');
   assert.equal($('#bw37Status').value,'임시등록');
   direct.verify('direct consultation intake');
 }finally{direct.close()}
 const pages={workbench:'staff58WorkspaceSnapshot',integration:'staff55SystemStatus',planning:'staff56PlanningRead',...Object.fromEntries(['content','curriculum','costs','materials','templates','settings'].map(x=>[x,'staff51ListContent']))};
 for(const [p,method] of Object.entries(pages)){
  const a=await openPage(p+'/');
  try{
    a.verify(p);assert(a.requests.includes(method),p+' '+a.requests.join(' '));assert(!a.$('#bw57WorkspaceNav').hidden);
    await a.click('#bw70Account');assert(a.$('#bw70Panel').open);await a.click('#bw70Close');
    if(a.$('#entryForm'))a.$('[name=title]').value='작성 중';
    expire(a.w);assert(a.w.BW70Session.locked(),p);
    await resume(a);assert(!a.w.BW70Session.locked(),p);
    if(a.$('#entryForm'))assert.equal(a.$('[name=title]').value,'작성 중');
    a.verify(p+' resumed');
  }
  finally{a.close()}
 }
 console.log('PASS all '+Object.keys(pages).length+' dedicated Staff workspaces');
 const records=Array.from({length:5},(_,i)=>{
   const v=[...child];v[0]='예시'+i;v[10]=i===4?'대기':'예약 확정';
   if(i===4){v[2]='2026-11-30';v[7]=v[8]=v[9]=''}
   return {v,row:6+i,rev:'version'+i};
 });
 const desk=await openPage('','owner',{records});
 try{
   const {d,w,$,click,verify,requests}=desk;
   const titles=q=>[...d.querySelectorAll(q)].map(x=>x.textContent);
   assert.deepEqual(titles('#bw33NavGroups button'),titles('.bw39-stream-head h4'));
   assert.equal(new Set(w.BW57Workspace.links().map(x=>x.group)).size,5);
   assert($('[data-week-link]'));await click('[data-student-view="4"]');verify('weekly');
   assert.equal(new URL(w.location.href).searchParams.get('view'),'week');
   const date=$('.w65-toolbar input[type=date]');date.value='2027-01-12';date.dispatchEvent(new w.Event('change'));
   assert.equal(d.querySelectorAll('.w65-slot').length,20);
   assert.equal(d.querySelectorAll('.w65-grid [data-person]').length,4);
   assert.equal($('[data-add="0,1"]'),null);
   assert.match($('.w65-grid').textContent,/교실 전체 소독/);
   assert.match($('.w65-grid').textContent,/12:00–12:50/);
   assert.match($('.w65').textContent,/12:00~12:20/);
   for(const k of [1,2,0])await click('[data-week="'+k+'"]');
   for(let k=0;k<5;k++)await click('[data-daypick="'+k+'"]');
   assert.equal(requests.filter(x=>x==='staff63StudentList').length,1);
   await click('[data-add="4,3"]');assert.equal($('[name=c7]').value,'2027-01-16');
   assert.equal($('[name=c9]').value,'14:30');await click('[data-close]');
   await click('[data-notes]');assert($('dialog.w65-editor').open);await click('[data-cancel]');
   await click('[data-all]');await click('[data-view="4"]');verify('weekly tabs');
   assert(!requests.some(x=>x.includes('Save')));
   await click('#logoutBtn');assert.equal($('#pageBody').textContent,'');
   console.log('PASS weekly dates, slots, capacity, modal, no duplicate read, role-safe navigation and logout');
 }finally{desk.close()}
 function expire(w,remaining=0){
   const time=Number(w.sessionStorage.getItem('bw70_until'))-remaining*60000;
   w.Date.now=()=>time;
   w.dispatchEvent(new w.Event('focus'));
 }
 async function resume(a,password='valid-fixture-password'){
   a.$('#bw70Password').value=password;
   await a.click('#bw70Submit');
 }
 const reauth=await openPage(route);
 try{
   const {w,$,requests,click}=reauth;
   $('#bw37Child').value='작성중인학생';
   expire(w,5);assert.equal($('#bw70Warn').hidden,false);
   await click('#bw70Extend');assert($('#bw70Panel').open);
   assert.equal($('#bw70Form').getAttribute('autocomplete'),'on');
   assert($('#bw72AccountHint').hidden&&$('#bw72AccountHint').readOnly);
   assert.equal($('#bw72AccountHint').value,'fixture@example.test');
   assert.equal($('#bw70Password').autocomplete,'current-password');
   await click('#bw70See');assert.equal($('#bw70Password').type,'text');
   await click('#bw70Close');assert.equal($('#bw70Password').type,'password');
   await click('#bw70Later');assert($('#bw70Warn').hidden);
   expire(w);assert(w.document.documentElement.classList.contains('bw70-locked'));
   assert.equal(w.sessionStorage.getItem('bw17_staff_session'),null);
   assert(!$('#bw70Email').textContent.includes('fixture@'));
   w.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',cancelable:true}));
   assert($('#bw70Panel').open);assert($('#bw70Close').hidden);
   await resume(reauth,'invalid-fixture-password');
   assert(w.BW70Session.locked());assert.match($('#bw70Feedback').textContent,/올바르지/);
   await resume(reauth);
   assert(!$('#bw70Panel').open);assert(!w.BW70Session.locked());
   assert.equal($('#bw37Child').value,'작성중인학생');
   assert.equal($('#bw70Left').textContent,'60분');
   assert.equal(w.sessionStorage.getItem('bw17_staff_session'),'renewed-2');
   assert(!/작성중인학생|fixture-password/.test(JSON.stringify(w.sessionStorage)));
   assert(!requests.some(n=>/Save|Enroll/.test(n)));
   reauth.verify('reauthentication');
   console.log('PASS session warning, lock, failed password, draft recovery and token replacement');
 }finally{reauth.close()}
 const draftWrites=[];
 const formDraft=await openPage('?area=consult&page=students','owner',{},{
   staff63StudentSave:(token,payload)=>{
     draftWrites.push({token,payload});
     return {records:[{...payload,rev:'after-renewal'}],sources,savedRow:payload.row,at:'2026-12-21'};
   }
 });
 try{
   const {w,$,click,requests}=formDraft;
   await click('[data-row="6"]');
   const fields={c15:'저장 전 메모',c9:'09:15',channel0:'fixture_carrot',channel1:'@fixture_social',
     channel2:'https://example.invalid/draft',c13:'인스타그램 DM'};
   const field=name=>$('dialog.t63-editor form [name="'+name+'"]');
   for(const [name,value] of Object.entries(fields)){
     const el=field(name);assert(el,name);assert(!el.disabled,name);
     assert.notEqual(el.value,value,name);el.value=value;
     el.dispatchEvent(new w.Event('input',{bubbles:true}));
     el.dispatchEvent(new w.Event('change',{bubbles:true}));
   }
   const checkDraft=()=>{
     assert($('dialog.t63-editor').open);
     for(const [name,value] of Object.entries(fields))assert.equal(field(name).value,value,name);
   };
   checkDraft();expire(w,5);assert.equal($('#bw70Warn').hidden,false);
   await click('#bw70Extend');assert($('#bw70Panel').open);
   await click('#bw70Close');checkDraft();
   expire(w);assert(w.BW70Session.locked());
   assert(w.document.documentElement.classList.contains('bw70-locked'));
   assert(!/fixture_social|저장 전 메모/.test(JSON.stringify(w.sessionStorage)));
   await resume(formDraft);
   assert(!w.BW70Session.locked());checkDraft();
   assert(!requests.some(n=>/Save|Enroll/.test(n)));
   await click('dialog.t63-editor button[type=submit]');
   assert.equal(draftWrites.length,1);
   const {token,payload}=draftWrites[0];
   assert.equal(token,'renewed-1');assert.equal(payload.row,6);
   assert.equal(payload.v[15],fields.c15);assert.equal(payload.v[9],fields.c9);
   assert.equal(payload.v[13],fields.c13);
   for(let i=0;i<3;i++)assert.equal(payload.contacts[i],fields['channel'+i]);
   formDraft.verify('student editor after reauthentication');
   console.log('PASS six student draft fields survive expiry and same-account reauthentication with one explicit save');
 }finally{formDraft.close()}
 const history=[],expiry='접속 시간이 만료되었습니다. 다시 로그인해 주세요.';
 const interrupted=await openPage('?area=consult&page=students','owner',{},{
   staff63StudentList:token=>{
     history.push(token);
     if(history.length===2)throw Error(expiry);
     return {records,sources,at:'2026-12-21'};
   },
   staff63StudentSave:token=>{history.push(token);throw Error(expiry)}
 });
 try{
   const {w,$,click,requests}=interrupted;
   await click('[data-refresh]');assert(w.BW70Session.locked());
   await resume(interrupted);
   assert.deepEqual(history,['owner-token','owner-token','renewed-1']);
   await click('[data-row="6"]');
   $('[name=c0]').value='수정중인학생';
   $('dialog.t63-editor form').dispatchEvent(new w.Event('submit',{cancelable:true}));
   await tick();assert(w.BW70Session.locked());
   await resume(interrupted);
   assert.equal(requests.filter(n=>n==='staff63StudentSave').length,1);
   assert.equal(history[3],'renewed-1');
   assert.equal($('[name=c0]').value,'수정중인학생');
   assert.match($('[data-note]').textContent,/다시 저장/);
   assert(!$('.t63-editor button[type=submit]').disabled);
   await click('#bw70Account');await click('#bw70Leave');
   assert.equal($('#pageBody').textContent,'');assert($('#workspace').hidden);
   assert.equal(w.sessionStorage.getItem('bw70_until'),null);
   console.log('PASS session recovery retries only the expired read and never duplicates a write');
 }finally{interrupted.close()}
 const changed=await openPage(route,'owner',{},{
   staff23PasswordLogin:()=>({token:'rejected-fixture',user:{role:'owner',email:'different@example.test'}})
 });
 try{
   expire(changed.w);await resume(changed);
   assert(changed.$('#workspace').hidden);assert.equal(changed.$('#pageBody').textContent,'');
   assert.equal(changed.w.sessionStorage.getItem('bw17_staff_session'),null);
   assert.match(changed.$('#loginFeedback').textContent,/권한/);
   console.log('PASS session recovery rejects changed account and clears the previous view');
 }finally{changed.close()}
 const sample=await openPage('','owner',{records});
 try{
   const {$,w,click,requests}=sample;
   await click('[data-student-view="3"]');
   assert.match($('[data-slot="2027-01-12 11:30"]').textContent,/4\/4.*마감/);
   await click('[data-slot="일정 미정"]');assert.match($('[data-result]').textContent,/1명 표시/);
   await click('[data-row="10"]');
   for(const [k,value] of [[7,'2027-01-12'],[9,'11:30'],[10,'예약 확정']])$('[name=c'+k+']').value=value;
   $('dialog.t63-editor form').dispatchEvent(new w.Event('submit',{cancelable:true}));
   assert.match($('[data-note]').textContent,/4명/);assert(!requests.includes('staff63StudentSave'));
   await click('[data-close]');await click('[data-back]');await click('[data-view="1"]');
   assert.match($('.t63-warn').textContent,/다시 계산/);
   $('[data-month]').value='2026-11';$('[data-month]').dispatchEvent(new w.Event('change'));
   assert.equal($('tfoot [data-group="0"]').textContent,'1');
   await click('[data-channel="당근"]');assert.equal($('[data-row]').dataset.row,'10');
   await click('[data-clear]');assert.match($('[data-result]').textContent,/5명 표시/);
   console.log('PASS schedule, full classes, monthly source details and sheet summary mismatch');
 }finally{sample.close()}
 for(const r of ['teacher','frontdesk','director']){
   const a=await openPage('',r,{viewOnly:true});
   try{
     if(r==='director'){
       await a.click('[data-goto="students"]');assert(!a.$('[data-new]'));
       await a.click('[data-view="4"]');assert(!a.$('[data-notes]'));assert(!a.$('[data-add]'));
       await a.click('[data-view="2"]');assert(!a.$('#bw37StudentForm'));assert(a.$('#bw37StudentSearch'));
     }else{
       assert(!a.$('[data-week-link]'));assert(!a.$('[data-bw33go="students"]'));assert(!a.$('[data-student-view]'));
       assert(!a.requests.includes('staff63StudentList'));
     }
   }finally{a.close()}
 }
 console.log('PASS read-only and restricted staff navigation');
})().catch(e=>{console.error(e);process.exitCode=1});
