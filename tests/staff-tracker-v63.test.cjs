'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const read=name=>fs.readFileSync('server/apps-script/'+name+'.gs','utf8');
const bridge=read('StaffBridge'), blank=()=>Array(16).fill('');
const full=()=>Array(24).fill('');
const rows=Array.from({length:300},full),formulas=rows.map(full);
let allowed=true;
const range=(first,length)=>({
  getValues:()=>rows.slice(first-6,first-6+length).map(r=>r.slice()),
  getFormulas:()=>formulas.slice(first-6,first-6+length), canEdit:()=>allowed,
  getCell:()=>({setNumberFormat(){}}),
  setValues:([r])=>{rows[first-6]=r.map(x=>typeof x==='string'?x.replace(/^'/,''):x);}
});
const ctx={sources:['당근','공식 홈페이지'],sheet:{getRange:(first,col,length,width)=>{
  assert.equal(col,2);assert.equal(width,24);assert(first>=6&&first+length<=306);return range(first,length);
}},summary:{getRange:key=>({getValues:()=>[]})}};
const env={Date,Utilities:{parseDate:s=>new Date(s),formatDate:d=>d.toISOString().slice(0,10)},
  bw17Now_:()=>'',bw17Hash_:s=>require('node:crypto').createHash('sha256').update(s).digest('hex'),
  SpreadsheetApp:{flush(){}},bw24Authorized_:(token,key,mode,roles)=>{
    assert.equal(key,'students');assert.deepEqual([...roles],['owner','director']);
    if(!token||mode==='write'&&token==='read')throw Error('접근 차단');
    return {role:'director',canContact:token!=='masked'};
  }};
vm.createContext(env);
vm.runInContext(read('StudioWorkbenchV58')+'\n'+bridge.slice(bridge.indexOf('// Student inquiry tracker.')),env);
const write=p=>env.bw63Write_(ctx,p);
const v=blank();v[0]='테스트';v[1]='2024-02-29';v[3]='당근';v[5]='010-0000-0000';
v[7]='2027-01-16';v[8]='월';v[9]='10:30';v[10]='예약 확정';v[15]='=1+1';
assert.throws(()=>env.staff63StudentList('masked'),/권한/);
assert.throws(()=>env.staff63StudentSave('read',{}),/차단/);
assert.throws(()=>env.staff63StudentList(''),/차단/);
rows[0][6]='partial';formulas[1][3]='=A1';
const added=write({row:0,v}).records[0];
assert.equal(added.row,8);assert.equal(added.v[8],'토');assert.equal(added.v[9],'10:30');
assert.equal(added.v[15],'=1+1');assert.equal(added.v[5],v[5]);
assert.throws(()=>write({row:0,v}),/같은 학생/);
assert.throws(()=>write({...added,rev:'stale'}),/변경/);
assert.throws(()=>write({...added,row:1}),/학생 행/);
const edited=added.v.slice();edited[10]='참석';edited[11]='등록';edited[9]='00:00';
const changed=write({...added,v:edited}).records[0];
assert.equal(changed.v[9],'00:00');assert.equal(changed.v[11],'등록');
assert.throws(()=>write(added),/변경/);
for(const [i,x] of [[1,'2025-02-29'],[9,'24:00'],[3,'unlisted'],[5,'bad']]){
  const vv=changed.v.slice();vv[i]=x;assert.throws(()=>write({...changed,v:vv}));
}
allowed=false;assert.throws(()=>write(changed),/편집 권한/);allowed=true;
const contacts=['테스트 당근','@sample.test','https://example.test','네이버','대화명','mock@example.test','BW-SAMPLE000123',''];
env.bw17Email_=x=>x.includes('@');
const newer=write({...changed,contacts}).records[0];
assert.deepEqual([...newer.contacts],contacts);
assert.equal(newer.v.length,16);
assert.throws(()=>write(changed),/변경/);
assert.throws(()=>write({...newer,contacts:contacts.map((x,i)=>i===2?'javascript:void(0)':x)}),/웹사이트/);
assert.throws(()=>write({...newer,contacts:contacts.map((x,i)=>i===7?'BW-S-123456ABCDEF':x)}),/학생번호/);
assert.deepEqual([...write({row:newer.row,rev:newer.rev,v:newer.v}).records[0].contacts],contacts);
const resolveTracker=env.bw63Tracker_;
env.bw24Require_=()=>{};env.bw17Audit_=()=>{};env.bw63Tracker_=()=>ctx;
env.LockService={getScriptLock:()=>({waitLock(){},releaseLock(){}})};
env.bw37ValidateStudent_=p=>p;
const profile={child:v[0],birth:v[1],guardian:'가상보호자',email:contacts[5],phone:v[5],classIds:['MON'],status:'재원'};
let saves=0;
env.staff37SaveStudent=()=>{saves++;return {ok:true,id:'BW-S-123456ABCDEF',revision:saves}};
assert.throws(()=>env.staff66Enroll('read',profile,newer),/차단/);
assert.throws(()=>env.staff66Enroll('masked',profile,newer),/권한/);
assert.equal(saves,0);
// Losing write access between the two writes must block the tracker update.
const initialGuard=env.bw24Authorized_,saveProfile=env.staff37SaveStudent;
let guardedWrites=0;
env.bw24Authorized_=(...a)=>{
  if(++guardedWrites===2)throw Error('권한이 변경되었습니다.');
  return initialGuard(...a);
};
env.staff37SaveStudent=()=>({ok:true,id:'BW-S-123456ABCDEF',revision:1});
const denied=env.staff66Enroll('owner',profile,newer);
assert.equal(guardedWrites,2);assert.match(denied.trackerError,/권한/);
assert.equal(denied.tracker,undefined);
env.bw24Authorized_=initialGuard;env.staff37SaveStudent=saveProfile;
console.log('PASS tracker independently checks permission after student save');
const result=env.staff66Enroll('owner',profile,newer),linked=result.tracker.records[0];
assert.equal(linked.contacts[7],result.id);assert.equal(linked.v[11],'등록');assert.equal(linked.v[14],'MON');assert.equal(linked.v[15],v[15]);
const conflict=env.staff66Enroll('owner',{...profile,id:result.id,status:'휴원'},newer);
assert.equal(conflict.ok,true);assert.match(conflict.trackerError,/변경/);assert.equal(saves,2);
const held=env.staff66Enroll('owner',{...profile,id:result.id,status:'휴원'},linked).tracker.records[0];
assert.equal(held.v[11],'보류');
const other=blank();other[0]='가상학생';other[7]='2027-01-13';other[9]='11:30';other[10]='예약 확정';
for(let i=0;i<4;i++)write({row:0,v:other.map((x,j)=>j===0?x+i:x)});
assert.throws(()=>write({row:0,v:other}),/정원/);
console.log('PASS 24-column round trip, link, enrollment, permission, conflict and four-seat guard');
formulas[2][3]='=B1';assert.throws(()=>write(held),/계산식/);
assert.equal(rows[0][6],'partial');
console.log('PASS student permissions, bounded writes, date/time, partial rows, formula safety, duplicates, edit conflicts, summary readback');

const localDisplay=['오전 12:00:00','오전 10:00:00','오후 12:00:00','오후 2:30:00','11:30','2:30 PM'];
for(const [i,label] of localDisplay.entries()){
  const a=full();a[1]='2024. 2. 29';a[7]='2027. 1. 16';a[9]=label;
  const v=env.bw63Values_(a);
  assert.equal(v[1],'2024-02-29');assert.equal(v[7],'2027-01-16');
  assert.equal(v[9],['00:00','10:00','12:00','14:30','11:30','14:30'][i]);
}
const empty=env.bw63Snapshot_({sheet:null,sources:['당근']});
assert.equal(empty.records.length,0);assert.equal(empty.summary[2][1],0);
const live=env.bw63Snapshot_({...ctx,summary:null});
assert.equal(live.summary.at(-1)[1],live.records.length);
assert.equal(live.summary.at(-1)[2],4);
assert.throws(()=>write({...held,v:held.v.map((v,i)=>i===5?'01012340000':v)}),/등록 정보/);
console.log('PASS local date and time, independent table, derived totals and linked-profile protection');

// An archived workbook reference must never route live reads or saves outside the
// operations workbook. The same record must be visible after a native sheet edit.
const header=vm.runInContext('BW63_FIELDS_.concat(BW66_CONTACTS_)',env);
const privateSheet={
  getLastRow:()=>30,getMaxRows:()=>1000,
  getRange:(r,c,n,w)=>{
    if(r===5){assert.deepEqual([c,n,w],[2,1,24]);return {getDisplayValues:()=>[header]}}
    return ctx.sheet.getRange(r,c,n,w);
  }
};
const lookups=[];
env.bw17Book_=()=>({
  getSheetByName:name=>{lookups.push(name);return name==='운영_학생관리표'?privateSheet:null},
  getSpreadsheetTimeZone:()=>'Asia/Seoul',
  insertSheet:()=>assert.fail('must not replace a populated operations tab')
});
env.PropertiesService={getScriptProperties:()=>({getProperty:k=>k==='ARCHIVED_STUDENT_TRACKER_ID'?'archived-book':null})};
env.SpreadsheetApp.openById=()=>assert.fail('must not access an archived external workbook');
env.bw63Tracker_=resolveTracker;
const before=env.staff63StudentList('owner').records.at(-1);
const change=before.v.slice();change[15]='운영 메모 변경';
const after=env.staff63StudentSave('owner',{...before,v:change});
assert.equal(after.records.at(-1).v[15],change[15]);
rows[before.row-6][15]='시트에서 수정';
assert.equal(env.staff63StudentList('owner').records.at(-1).v[15],'시트에서 수정');
assert.throws(()=>env.staff63StudentSave('owner',after.records.at(-1)),/변경/);
assert.deepEqual(lookups,Array(4).fill('운영_학생관리표'));
console.log('PASS operations workbook routing, sheet readback and stale-write prevention after archiving the old tracker ID');

// Typed columns reject attempts to set an individual cell's number format.
// The table must keep its types and still round-trip phone numbers and times.
const typedRows=[],typedCalls=[];
const typedSheet={
 getLastRow(){return 5+typedRows.length;},
 getRange(start,col,len,width){
   assert.equal(col,2);assert.equal(width,24);typedCalls.push(len);
   const copy=()=>Array.from({length:len},(_,i)=>(typedRows[start-6+i]||full()).slice());
   return {
     canEdit:()=>true,getValues:copy,getDisplayValues:copy,
     getNumberFormats:()=>[full().map((_,i)=>i===9?'hh:mm':'@')],
     getFormulas:()=>Array.from({length:len},full),
     getCell(){throw Error('typed columns disallow setNumberFormat');},
     setValues([row]){
       assert.equal(len,1);assert.equal(row[5],"'01000000001");
       assert.equal(row[9],0.375);
       typedRows[start-6]=row.map(x=>typeof x==='string'?x.replace(/^'/,''):x);
     }
   };
 }
};
const testWrite=payload=>env.bw63Write_({sheet:typedSheet,sources:['당근'],last:typedSheet.getLastRow()},payload);
const typedInput=v.slice();typedInput[5]='01000000001';typedInput[9]='09:00';
const typedAdded=testWrite({row:0,v:typedInput}).records[0];
assert.equal(typedAdded.v[5],typedInput[5]);assert.equal(typedAdded.v[9],'09:00');
assert.equal(typedAdded.v[1],typedInput[1]);assert.equal(typedAdded.v[15],'=1+1');
assert.equal(testWrite({...typedAdded,v:typedAdded.v.map((s,i)=>i===10?'참석':s)}).records[0].v[10],'참석');
assert(Math.max(...typedCalls)<=2);
assert.throws(()=>testWrite({...typedAdded,row:305}),/변경/);
console.log('PASS typed Sheet writes preserve formats, times and leading zeros, and scan only the populated range plus a spare row');
const source=read('Code');
vm.runInContext(source.slice(source.indexOf('function bw71AttendanceDate_'),source.indexOf('function staffListAttendance(')),env);
assert.equal(env.bw71AttendanceDate_('2027. 1. 2'),'2027-01-02');
assert.equal(env.bw71AttendanceDate_('2027-01-02'),'2027-01-02');
const batched={};
vm.runInNewContext(source.slice(source.indexOf('function bw17Read_('),source.indexOf('function bw17Field_(')),batched);
let readCalls=0;
const mockSheet={getLastRow:()=>4,getLastColumn:()=>1,getRange:(row,col,len)=>({getDisplayValues:()=>{readCalls++;return [['header'],['1'],['2'],['3']].slice(row-1,row-1+len)}})};
assert.equal(batched.bw17Read_(mockSheet).rows.length,3);assert.equal(readCalls,1);
const limited=batched.bw17Read_(mockSheet,2);assert.equal(limited.start,3);
assert.equal(limited.headers[0],'header');assert.equal(limited.rows[0][0],'2');
console.log('PASS single range sheet reads, bounded history and Korean attendance dates');

// Execute the production home methods, including their role gates and cache separation.
const cache=new Map(),fetched=[],book={getSheetByName:s=>s};
const dashboard={
 BW17:{CLASSES:'classes',INQUIRIES:'contacts',REGISTRATIONS:'signed'},BW18:{TASKS:'tasks'},
 CacheService:{getScriptCache:()=>({get:k=>cache.get(k),put:(k,v)=>cache.set(k,v)})},
 Utilities:{formatDate:()=> '2026-12-22'},
 bw24Authorized_:(token,module,mode)=>{
   assert.equal(module,'home');assert.equal(mode,'read');
   return {role:token,classes:[],email:'example@example.invalid'};
 },bw24Can_:(u,page)=>page!=='waitlist',bw24Permissions_:()=>({}),bw17Hash_:s=>s,
 bw17Book_:()=>book,bw20Tab_:s=>s,bw17Now_:()=>'',bw17Audit_:()=>{},
 bw17Read_:(name,max)=>{
   fetched.push(name);
   const row=Array(9).fill('');row[8]='신규';
   return {headers:[],rows:name==='contacts'?Array(203).fill(row).slice(-max):[]};
 }
};
vm.runInNewContext(source.slice(source.indexOf('function staffDashboard('),source.indexOf('function staffListInquiries('))+
 source.slice(source.indexOf('function staff20ActionCenter('),source.indexOf('/** One-time setup for V20')),dashboard);
const combined=dashboard.staffDashboard('owner',true);
assert.equal(combined.newInquiries,200);assert.equal(combined.items.find(x=>x.page==='inquiries').count,203);
assert(!combined.items.some(x=>x.page==='waitlist'));
assert.equal(fetched.filter(x=>x==='contacts').length,1);
assert(!dashboard.staffDashboard('owner').items);
fetched.length=0;
const teacherHome=dashboard.staffDashboard('teacher',true);
assert.equal(teacherHome.newInquiries,null);assert(!fetched.includes('contacts'));
assert.equal(teacherHome.items.length,1);assert.equal(teacherHome.items[0].page,'makeups');
console.log('PASS bundled home reads inquiries once, preserves role restrictions and separates old clients');
