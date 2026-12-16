'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const read=name=>fs.readFileSync('server/apps-script/'+name+'.gs','utf8');
const bridge=read('StaffBridge'), blank=()=>Array(16).fill('');
const rows=Array.from({length:300},blank),formulas=rows.map(blank);
let allowed=true;
const range=(first,length)=>({
  getValues:()=>rows.slice(first-6,first-6+length).map(r=>r.slice()),
  getFormulas:()=>formulas.slice(first-6,first-6+length), canEdit:()=>allowed,
  getCell:()=>({setNumberFormat(){}}),
  setValues:([r])=>{rows[first-6]=r.map(x=>typeof x==='string'?x.replace(/^'/,''):x);}
});
const ctx={sources:['당근','공식 홈페이지'],sheet:{getRange:(first,col,length,width)=>{
  assert.equal(col,2);assert.equal(width,16);assert(first>=6&&first+length<=306);return range(first,length);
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
formulas[2][3]='=B1';assert.throws(()=>write(changed),/계산식/);
assert.equal(rows[0][6],'partial');
console.log('PASS student permissions, bounded writes, date/time, partial rows, formula safety, duplicates, edit conflicts, summary readback');
