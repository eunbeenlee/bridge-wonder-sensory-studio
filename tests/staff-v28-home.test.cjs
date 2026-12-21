'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const app=fs.readFileSync(__dirname+'/../assets/js/administration.js','utf8');
const bridge=fs.readFileSync(__dirname+'/../assets/js/staff-google-bridge.js','utf8');
const html=fs.readFileSync(__dirname+'/../staff/index.html','utf8');
let passed=0;
function check(title,fn){fn();passed++;console.log('PASS '+title);}
check('dashboard paints authenticated menu before counts',()=>{
 const start=app.indexOf('function renderHome(){'),end=app.indexOf('async function renderInquiries()',start);
 assert.ok(start>=0&&end>start);
 const body=app.slice(start,end);
 assert.ok(body.indexOf("$('pageBody').innerHTML")>=0);
 assert.ok(body.indexOf("$('pageBody').innerHTML")<body.indexOf("call('staffDashboard',token,true)"));
 assert.match(body,/call\('staffDashboard',token,true\)\.then/);
});
check('action center uses the bundled summary without waiting on another request',()=>{
 assert.match(app,/call\('staffDashboard',token,true\)\.then[\s\S]*?bw72ShowTasks\(r,nav,epoch\)/);
 assert.match(app,/Array\.isArray\(summary\?\.items\)\?Promise\.resolve\(summary\):call\('staff20ActionCenter',state\.token\)/);
 assert.doesNotMatch(app,/await (?:bw72ShowTasks|call\('staff20ActionCenter')/);
});
check('older home refresh responses never overwrite newer view',()=>{
 assert.match(app,/bw282HomeEpoch/);assert.match(app,/epoch===bw282HomeEpoch/);
 assert.match(app,/epoch!==bw282HomeEpoch/);
});
check('pending summary remains unknown, not a fake zero',()=>assert.match(app,/r\[key\]===null\|\|r\[key\]===undefined\?'—'/));
check('mobile menu options are memoized',()=>assert.match(app,/dataset\.bw282Menu/));
check('login connection state is in the login card and unique',()=>{
 assert.equal((html.match(/id="bw27-server-status"/g)||[]).length,1);
 const start=html.indexOf('id="loginScreen"'),end=html.indexOf('id="workspace"');
 assert.ok(html.indexOf('id="bw27-server-status"')>start&&html.indexOf('id="bw27-server-status"')<end);
});
check('manual health recheck always drops prior trust before retry',()=>{
 assert.match(bridge,/if\(force\)bridgeVerified=false/);
});
check('no private data placed in static markup or sessions',()=>{
 assert.doesNotMatch(html,/SPREADSHEET_ID|BW17_AUTH_SECRET|BANK_ACCOUNT|api[_-]?key/i);
 // Presentation scripts have independent cache revisions; authentication remains unchanged.
 const versions={'staff-google-bridge.js':'41.0.0','administration-accelerator.js':'49.0.0','administration.js':'54.0.0','staff-native-kdf.js':'41.0.0'};
 for(const [file,version] of Object.entries(versions)){
   assert.ok(html.includes(file+'?v='+version),'version mismatch: '+file);
 }
});
console.log(JSON.stringify({suite:'V28.2 concurrent home and health',passed,total:8}));
