'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const site=read('assets/js/site.js');
const pages=['/','/academy/','/sensory-studio/',...['programs','story','experience','first-visit','play','visit','privacy','enroll'].map(key=>'/sensory-studio/'+key+'/')];
const origin='https://demo.example.test';
const nav=new Map();
for(const name of pages){
 const dom=new JSDOM(read(name+'index.html'),{url:origin+name,runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window,d=w.document;
 Object.defineProperty(w,'innerWidth',{value:375});
 w.matchMedia=()=>({matches:false});w.HTMLElement.prototype.scrollIntoView=()=>{};
 w.eval(site);
 d.querySelector('[data-bw-close]')?.click();
 nav.set(name,dom);
 assert(d.querySelector('h1'),name);
 const toggle=d.querySelector('.nav-toggle');
 if(toggle){
   toggle.click();assert.equal(toggle.getAttribute('aria-expanded'),'true',name);
   d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape'}));
   assert.equal(toggle.getAttribute('aria-expanded'),'false',name);
 }
 if(name.endsWith('/programs/')){
   const finder=d.querySelector('[data-age-finder]'),months=d.querySelector('#child-months');
   for(const [age,idx] of [[0,-1],[6,-1],[7,0],[12,0],[13,1],[18,1],[19,2],[24,2],[25,3],[35,3],[36,4],[48,4]]){
     months.value=String(age);
     finder.dispatchEvent(new w.Event('submit',{cancelable:true}));
     const panels=[...d.querySelectorAll('[data-stage-panel]')];
     if(idx<0)assert(d.querySelector('.stage-selector').hidden);
     else{assert(!d.querySelector('.stage-selector').hidden);assert.deepEqual(panels.map(p=>p.hidden),panels.map((p,i)=>i!==idx));}
   }
 }
}
for(const path of ['/','/sensory-studio/']){
 const d=nav.get(path).window.document;
 assert.equal(d.querySelector('.bw-map-link').hash,'#directions');
 assert.equal(d.querySelector('.bw-copy').getAttribute('data-copy-address'),
   nav.get('/sensory-studio/visit/').window.document.querySelector('[data-copy-address]').getAttribute('data-copy-address'));
 assert.equal(d.querySelectorAll('.copy-feedback[role=status]').length,1);
}
const shortcuts=nav.get('/sensory-studio/').window.document.querySelectorAll('.hero-tags a');
assert.deepEqual(Array.from(shortcuts,a=>a.hash),['#age-guide','#family','#class-flow']);
let links=0;
for(const [name,app] of nav){
 for(const a of app.window.document.querySelectorAll('a[href]')){
   const u=new URL(a.href);
   if(u.origin!==origin)continue;
   const target=u.pathname.replace(/index\.html$/,'');
   if(target==='/staff/'){assert(read('staff/index.html'));continue;}
   assert(nav.has(target),name+' '+target);
   if(u.hash)assert(nav.get(target).window.document.getElementById(decodeURIComponent(u.hash.slice(1))),name+' '+a.href);
   links++;
 }
}
console.log('PASS '+pages.length+' public pages, '+links+' internal public links, mobile menus and 12 age boundaries');
async function inquiry(){
 const w=nav.get('/sensory-studio/visit/').window,d=w.document,form=d.querySelector('[data-wonder-inquiry]');
 const field=k=>form.elements.namedItem(k);
 const sent=[];
 w.fetch=async (_url,opts)=>{
  sent.push(new URLSearchParams(opts.body.toString()));
  return {ok:true,json:async()=>({ok:true,receipt:'BW-TEST12345678'})};
 };
 w.eval(read('assets/js/inquiry-config.js'));w.eval(read('assets/js/inquiry-client.js'));
 const submit=()=>form.dispatchEvent(new w.Event('submit',{cancelable:true}));
 field('months').value='6';submit();
 assert(!d.querySelector('#early-inquiry').hidden);assert.equal(sent.length,0);
 for(const [name,value] of Object.entries({guardian:'보호자',childName:'예시학생',months:'24',phone:'010123',topic:'체험수업 상담',discovery:'네이버 플레이스'}))field(name).value=value;
 d.querySelector('#bw13-inquiry-required').click();submit();
 assert.equal(sent.length,0);assert(field('phone').validity.customError);
 field('phone').value='010-0000-0000';
 field('note').value='가'.repeat(280);submit();
 assert.equal(sent.length,0);assert(field('note').validity.customError);
 field('note').value='상담 요청';submit();submit();
 await new Promise(res=>setImmediate(res));
 assert.equal(sent.length,1);assert.equal(sent[0].get('marketing'),'no');
 assert.equal(sent[0].get('phone'),'01000000000');
 assert.equal(sent[0].get('note'),'[보호자:보호자][희망횟수:미정][유입경로:네이버 플레이스] 상담 요청');
 assert.equal(d.querySelector('[data-wonder-feedback]').dataset.state,'success');
 assert.equal(w.sessionStorage.getItem('bw_last_inquiry_id'),null);
 console.log('PASS inquiry age guard, phone validation, readable note length, selected source, consent and duplicate submit');
}
inquiry().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>{for(const dom of nav.values())dom.window.close()});
