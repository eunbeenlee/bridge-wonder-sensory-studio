'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const base=path.join(__dirname,'..');
const server=fs.readFileSync(path.join(base,'server/apps-script/StaffBridge.gs'),'utf8');
const client=fs.readFileSync(path.join(base,'assets/js/staff-google-bridge.js'),'utf8');
const html=fs.readFileSync(path.join(base,'staff/standalone.html'),'utf8');
const tests=[];
function test(name,fn){return Promise.resolve().then(fn).then(()=>{tests.push(name);console.log('PASS',name);});}
function serverContext(){
  const methods=[...server.matchAll(/^\s{2}(\w+):\s+\1[, \n]/gm)].map(x=>x[1]);
  const handlers={};for(const n of methods)handlers[n]=(...args)=>({name:n,args});
  handlers.staffCurrentUser=(token)=>{if(token!=='valid')throw Error('권한이 없습니다.');return {role:'owner'};};
  const ctx={...handlers,ContentService:{MimeType:{JSON:'json'},createTextOutput(text){return {text,setMimeType(){return this;}}}}};
  vm.createContext(ctx);vm.runInContext(server,ctx,{timeout:3000});
  return {ctx,run:(method,args,protocol='BW_STAFF_V27')=>JSON.parse(ctx.doPost({postData:{contents:JSON.stringify({protocol,method,args})}}).text),methods};
}
function clientContext(fetchMock){
  const elements={'bw27-server-status':{textContent:'',style:{}}};
  const window={};
  const ctx={window,document:{getElementById:n=>elements[n]||null},URL,AbortController,setTimeout,clearTimeout,console,fetch:fetchMock};
  vm.runInNewContext(client,ctx,{timeout:3000});
  return {window,elements};
}
(async()=>{
 await test('visit totals are private, limited to fixed counters and separated from consultation data',()=>{
   const {ctx,run}=serverContext(),rows=[];
   const sheet={getMaxColumns:()=>26,setFrozenRows(){},getLastRow:()=>rows.length,
     getRange(r,c,n=1,m=1){return {
       setValues(values){for(let i=0;i<n;i++)rows[r-1+i]=Array.from(values[i]);},
       getValues(){return rows.slice(r-1,r-1+n).map(row=>row.slice(c-1,c-1+m));},
       getValue(){return rows[r-1][c-1];}
     };}
   };
   ctx.bw17Book_=()=>({getSheetByName:()=>rows.length?sheet:null,insertSheet:()=>sheet});
   ctx.bw24Authorized_=(token,mod,mode,roles)=>{assert.equal(token,'owner');assert.equal(roles[0],'owner');};
   ctx.Utilities={formatDate:(d)=>new Date(+d+9*3600000).toISOString().slice(0,10)};
   ctx.LockService={getScriptLock:()=>({waitLock(){},releaseLock(){}})};
   ctx.SpreadsheetApp={flush(){}};
   const emit=event=>JSON.parse(ctx.doPost({postData:{contents:JSON.stringify({protocol:'BW_VISITS_1',page:'visit',...event})}}).text);
   assert.equal(run('staffTrafficInsights',['guest',7]).ok,false);
   assert.deepEqual(run('staffTrafficInsights',['owner',7]).value.rows,[]);
   assert.equal(emit({event:'view',first:true,entry:'instagram'}).ok,true);
   assert.equal(emit({event:'view',first:false,entry:''}).ok,true);
   assert.equal(emit({event:'start'}).ok,true);
   assert.equal(emit({event:'receipt'}).ok,true);
   assert.equal(emit({event:'receipt',page:'home'}).ok,false);
   assert.equal(emit({event:'view',first:true,entry:'unknown'}).ok,false);
   const item=run('staffTrafficInsights',['owner',7]).value.rows[0];
   assert.deepEqual([item.views,item.browsers,item.visits,item.page_visit,item.via_instagram,item.start,item.receipt],[2,1,1,2,1,1,1]);
 });
 await test('public analytics sends only categories and respects tracking preferences',()=>{
   const {JSDOM}=require('jsdom');
   const code=fs.readFileSync(path.join(base,'assets/js/visitor-insights.js'),'utf8');
   const dom=new JSDOM('<form data-wonder-inquiry><input name="phone" value="private"></form>',{
     url:'https://bridgewonder.bridgeacademy.co.kr/sensory-studio/visit/?utm_source=instagram&code=private',
     pretendToBeVisual:true,runScripts:'outside-only'
   });
   const w=dom.window,events=[];
   w.fetch=async(url,opts)=>{assert.equal(opts.referrerPolicy,'no-referrer');events.push(JSON.parse(opts.body));};
   w.eval(code);
   assert.deepEqual(events[0],{protocol:'BW_VISITS_1',event:'view',page:'visit',first:true,entry:'instagram'});
   const form=w.document.querySelector('form');
   form.dispatchEvent(new w.Event('input'));form.dispatchEvent(new w.Event('input'));form.dispatchEvent(new w.Event('bw-inquiry-confirmed'));
   assert.deepEqual(events.map(e=>e.event),['view','start','receipt']);
   w.eval(code);
   assert.equal(events[3].first,false);assert.equal(events[3].entry,'');
   Object.defineProperty(w.navigator,'globalPrivacyControl',{value:true});
   w.eval(code);assert.equal(events.length,4);
   assert.doesNotMatch(JSON.stringify(events),/private/);
   dom.window.close();
 });
 await test('standalone HTML has own login and no Google iframe/redirect',()=>{
   assert.match(html,/<main id="loginScreen"/);assert.doesNotMatch(html,/<iframe\b|location\.replace/);
   const p=html.indexOf('staff-google-bridge.js'),a=html.indexOf('administration-accelerator.js'),u=html.indexOf('administration.js');
   assert.ok(p>0 && a>p && u>a);
 });
 await test('Google backend does not expose setup, arbitrary names, or private helpers',()=>{
   const h=serverContext();assert.ok(h.methods.length>=45);
   for(const name of ['setupBridgeWonderPayrollV26_','setupBridgeWonderV24','bw17Book_','doGet','constructor','__proto__']){
      assert.equal(h.run(name,[]).ok,false,name);
   }
 });
 await test('server bridge delegates to existing server auth, never bypasses it',()=>{
   const h=serverContext();assert.equal(h.run('staffCurrentUser',['invalid']).ok,false);
   assert.equal(h.run('staffCurrentUser',['valid']).value.role,'owner');
 });
 await test('server payload validation prevents untrusted generic routes',()=>{
   const h=serverContext();
   assert.equal(h.run('staffDashboard',['token'],'bad').ok,false);
   const bad=JSON.parse(h.ctx.doPost({postData:{contents:'{"protocol":"BW_STAFF_V27","method":"staffCurrentUser","args":{}}'}}).text);
   assert.equal(bad.ok,false);
 });
 await test('server exposes only minimal health result',()=>{
   const r=serverContext().run('bridgeHealth',[]);
   assert.equal(r.ok,true);assert.equal(r.value.transport,'google-apps-script');assert.equal(r.value.version,'27.0.0');
 });
 await test('GitHub client sends JSON over Google HTTPS and omits cookies',async()=>{
   let captured;
   const h=clientContext(async (url,options)=>{
     captured={url,options};const method=JSON.parse(options.body).method;return {ok:true,text:async()=>JSON.stringify({ok:true,value:method==='bridgeHealth'?{version:'27.0.0',transport:'google-apps-script'}:{role:'owner'}})};
   });
   await h.window.BW27Bridge.checkHealth();
   await h.window.BW27Bridge.request('bridgeHealth',[]);
   const data=await h.window.BW27Bridge.request('staffCurrentUser',['test-token']);
   const metric=h.window.BW27Bridge.metrics().accessTiming;
   assert.deepEqual(Object.keys(metric).sort(),['connectionMs','method','responseMs']);
   assert.equal(metric.method,'staffCurrentUser');
   assert(metric.connectionMs>=0&&metric.responseMs>=0);
   assert(!JSON.stringify(h.window.BW27Bridge.metrics()).includes('test-token'));
   assert.equal(data.role,'owner');assert.match(captured.url,/^https:\/\/script\.google\.com\/macros\/s\//);
   assert.equal(captured.options.method,'POST');assert.equal(captured.options.credentials,'omit');
   assert.equal(captured.options.headers['Content-Type'],'text/plain;charset=utf-8');
   assert.equal(JSON.parse(captured.options.body).args[0],'test-token');
 });
 await test('google.script.run-compatible success handlers operate',async()=>{
   let ok;const h=clientContext(async(_url,options)=>({ok:true,text:async()=>JSON.stringify({ok:true,value:JSON.parse(options.body).method==='bridgeHealth'?{version:'27.0.0',transport:'google-apps-script'}:{status:'ok'}})}));
   await h.window.BW27Bridge.request('bridgeHealth',[]);
   await new Promise((resolve,reject)=>h.window.google.script.run.withSuccessHandler(v=>{ok=v;resolve();}).withFailureHandler(reject).staffCurrentUser('token'));
   assert.equal(ok.status,'ok');
 });
 await test('Google transport/CORS failure is shown without logging in',async()=>{
   const h=clientContext(async()=>{throw new TypeError('Failed to fetch');});
   await assert.rejects(h.window.BW27Bridge.request('bridgeHealth',[]),/연결하지 못했습니다/);
   assert.match(h.elements['bw27-server-status'].textContent,/운영 시스템과 연결하지 못했습니다/);
 });
 console.log(JSON.stringify({suite:'optional Shinjeon-style bridge offline',passed:tests.length,total:10}));
})().catch(e=>{console.error(e);process.exitCode=1;});
