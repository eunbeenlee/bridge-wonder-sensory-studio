/* Shared by the Staff workspace and its editors. Only the deadline is new
 * in sessionStorage. Forms stay in their original document. The server
 * authenticates renewals and authorizes every protected operation. */
(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const minute=60000, sessionKey='bw17_staff_session', endKey='bw70_until';
  const roles={owner:'원장',director:'관리자',teacher:'선생님',frontdesk:'상담 담당자'};
  const rpc=(name,...args)=>window.BW27Bridge.request(name,args);
  const revoke=token=>{if(token)rpc('staffLogout',token).catch(()=>{});};
  const clock=ms=>new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',hour:'numeric',minute:'2-digit'}).format(ms);
  const normalize=s=>String(s||'').trim().toLowerCase();
  const code=e=>{
    const s=String(e?.message||e);
    if(/사용 권한이 중지|계정 사용 상태가 변경|비밀번호를 먼저 변경|(?:로그인|계정) 정보가 (?:변경|갱신|올바르지)/.test(s))return 'account';
    if(/로그인이 필요|(?:접속|로그인) 시간이 만료|세션이? 만료/.test(s))return 'expired';
    return '';
  };
  const stale=()=>Error('BW24_STALE_VIEW');
  const accountNotice='계정 정보나 권한이 바뀌었습니다. 다시 로그인해 주세요.';
  const saveNotice='저장을 자동으로 다시 시도하지 않았습니다. 반영 여부를 확인한 뒤 필요하면 다시 저장해 주세요.';
  const groups=['workbench','planning','integration'];
  let live=null, timer, flashTimer;
  function forget(){
    try{sessionStorage.removeItem(sessionKey);sessionStorage.removeItem(endKey);}catch(_){}
  }
  function deadline(fresh,minutes){
    const now=Date.now(),max=now+minute*Math.min(60,Number(minutes)>0?Number(minutes):60);
    let previous=0;
    try{if(!fresh)previous=Number(sessionStorage.getItem(endKey));}catch(_){}
    // staffCurrentUser returns the configured duration, not remaining time.
    // Never reset the clock when the user follows a link or reloads.
    const at=previous>0&&Number.isFinite(previous)?Math.min(previous,max):max;
    try{sessionStorage.setItem(endKey,String(at));}catch(_){}
    return at;
  }
  function redirectAfterLogin(){
    const dest=new URL(location.href).searchParams.get('from');
    if(!groups.includes(dest))return false;
    try{if(!sessionStorage.getItem(sessionKey))return false;}catch(_){return false;}
    location.replace('./'+dest+'/');
    return true;
  }
  function loginLink(box,err){
    if(!box)return;
    const part=location.pathname.split('/').filter(Boolean).filter(x=>x!=='index.html').pop();
    if(!groups.includes(part))return;
    if(code(err)){
      forget();
      box.textContent=code(err)==='account'?accountNotice:'로그인 시간이 만료됐습니다. 다시 로그인하면 이 화면으로 돌아옵니다.';
    }
    const a=document.createElement('a');a.href='../?from='+part;a.className='bw70-link';a.textContent='직원 로그인';
    box.append(a);
  }
  function shape(u){
    const access=key=>Object.keys(u.permissions?.[key]||{}).filter(k=>u.permissions[key][k]===true).sort();
    return JSON.stringify([normalize(u.email),u.role,!!u.canContact,access('read'),access('write')]);
  }
  function sameUser(a,b){
    return !!b&&!b.mustChange&&!!a.email&&!!roles[a.role]&&shape(a)===shape(b);
  }
  function sameClasses(a,b){
    return Array.isArray(a)&&Array.isArray(b)&&JSON.stringify([...a].sort())===JSON.stringify([...b].sort());
  }
  const node=(tag,id)=>{const el=document.createElement(tag);el.id=id;return el;};
  function build(){
    const button=node('button','bw70Account');
    button.type='button';button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls','bw70Panel');
    button.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2" stroke-linecap="round"/></svg><span>로그인 정보</span><b id="bw70Left"></b>';
    button.onclick=()=>openPanel(false);
    const bar=document.querySelector('#workspace .topbar .row, header .top-actions');
    if(bar){bar.prepend(button);bar.classList.add('bw70-enabled');}
    const panel=node('dialog','bw70Panel');
    panel.setAttribute('aria-labelledby','bw70Title');
    panel.setAttribute('aria-describedby','bw70Desc');
    panel.setAttribute('aria-modal','true');
    panel.innerHTML=`
      <div class="bw70-head"><span class="bw70-brand">BRIDGE WONDER</span>
        <button id="bw70Close" type="button" aria-label="로그인 정보 닫기">×</button></div>
      <h2 id="bw70Title"></h2>
      <p id="bw70Desc"></p>
      <div id="bw70Detail"><div id="bw70User"></div><div id="bw70Email"></div>
        <div id="bw70Expiry"><span>만료 예정</span><strong id="bw70Time"></strong></div></div>
      <form id="bw70Form" method="dialog" autocomplete="on">
        <input type="text" name="username" id="bw72AccountHint" autocomplete="username" readonly hidden>
        <label for="bw70Password">현재 비밀번호</label>
        <div class="bw70-password"><input id="bw70Password" name="password" type="password" autocomplete="current-password" maxlength="100" required>
          <button id="bw70See" type="button" aria-label="비밀번호 표시" aria-pressed="false">보기</button></div>
        <p id="bw70Feedback" aria-live="polite" role="status"></p>
        <button type="submit" id="bw70Submit">로그인 연장</button>
      </form>
      <div class="bw70-actions"><button id="bw70Change" type="button">비밀번호 변경</button>
        <button id="bw70Leave" type="button">로그아웃</button></div>`;
    const warning=node('aside','bw70Warn');warning.hidden=true;
    warning.innerHTML='<div><strong>곧 로그인이 만료돼요</strong><span id="bw70Minutes"></span></div><button type="button" id="bw70Extend">로그인 연장</button><button type="button" id="bw70Later" aria-label="만료 안내 닫기">×</button>';
    warning.setAttribute('role','status');
    const flash=node('div','bw70Flash');flash.hidden=true;flash.setAttribute('role','status');
    document.body.append(panel,warning,flash);
    $('bw70Later').onclick=()=>{live.dismissed=true;warning.hidden=true;};
    $('bw70Extend').onclick=()=>{openPanel(false);$('bw70Password')?.focus();};
    $('bw70Close').onclick=closePanel;
    $('bw70Change').onclick=()=>{closePanel();window.BW30Accounts?.openChange(false);};
    $('bw70Leave').onclick=()=>{
      if(!live||live.busy)return;
      if(!window.confirm('로그아웃하면 저장하지 않은 입력 내용이 사라집니다. 로그인 화면으로 이동할까요?'))return;
      finish('로그아웃했습니다.');
    };
    $('bw70Form').onsubmit=renew;
    $('bw70See').onclick=()=>reveal($('bw70Password').type==='password');
    panel.addEventListener('cancel',e=>{e.preventDefault();closePanel();});
    panel.addEventListener('click',e=>{
      if(e.target!==panel)return;
      const r=panel.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePanel();
    });
    return {panel,button,warning,flash};
  }
  function reveal(on){
    $('bw70Password').type=on?'text':'password';
    $('bw70See').textContent=on?'숨기기':'보기';
    $('bw70See').setAttribute('aria-pressed',String(on));
  }
  function clear(){
    const s=live;
    live=null;clearTimeout(timer);clearTimeout(flashTimer);
    if(s){
      s.resume?.(false);
      s.observer?.disconnect();
      restoreVisibility(s);
      $('bw70Password').value='';
      s.button.parentElement?.classList.remove('bw70-enabled');
      s.panel.remove();s.button.remove();s.warning.remove();s.flash.remove();
    }
    document.documentElement.classList.remove('bw70-locked');
    forget();
  }
  function finish(message){
    if(!live)return;
    const {leave,token}=live;
    clear();revoke(token);leave(message);
  }
  function start(options){
    if(!options.token||!options.user)return;
    if(live)clear();
    const s=live={...options,...build(),locked:false,busy:false,writes:0,
      until:deadline(options.fresh,options.minutes),dismissed:false,interrupted:false};
    // A password login omits the teacher's class scope. Read it off the login
    // path, and never resume a teacher's draft with an unknown/changed scope.
    if(s.user.role==='teacher'&&!Array.isArray(s.user.classes)){
      rpc('staffCurrentUser',s.token).then(info=>{
        if(live!==s)return;
        if(!sameUser(s.user,info))return finish(accountNotice);
        s.user.classes=info.classes;
      }).catch(e=>{if(live===s&&code(e))handle(e);});
    }
    tick();
  }
  function closePanel(){
    const s=live;
    if(!s||s.locked||s.busy)return;
    $('bw70Password').value='';reveal(false);$('bw70Feedback').textContent='';
    if(s.panel.open){
      if(s.panel.close)s.panel.close();else s.panel.removeAttribute('open');
      if(s.previous?.isConnected)s.previous.focus({preventScroll:true});
    }
    s.previous=null;
    tick();
  }
  function openPanel(locked){
    const s=live;
    if(!s)return;
    if(!locked&&s.until<=Date.now())return lock();
    if(!s.panel.open)s.previous=document.activeElement;
    s.warning.hidden=true;
    const email=s.user.email||'';
    $('bw72AccountHint').value=email;
    const mask=email.split('@');
    $('bw70User').textContent=locked?'기존 계정':(s.user.name||'직원')+' · '+(roles[s.user.role]||'직원');
    $('bw70Email').textContent=locked&&mask.length===2?mask[0].slice(0,2)+'•••@'+mask[1]:email;
    $('bw70Expiry').hidden=locked;
    $('bw70Title').textContent=locked?'로그인 시간이 만료됐어요':'로그인 정보';
    $('bw70Desc').textContent=locked?'새로고침하거나 탭을 닫으면 입력 내용이 사라져요. 같은 계정의 비밀번호를 입력하면 이어서 작업할 수 있어요.':'현재 비밀번호를 확인하면 작업 중인 화면에서 로그인 시간을 연장할 수 있어요.';
    $('bw70Close').hidden=locked;
    $('bw70Change').hidden=locked||!window.BW30Accounts;
    $('bw70Leave').textContent=locked?'다른 계정으로 로그인 · 비밀번호 재설정':'로그아웃';
    if(!s.busy)$('bw70Submit').textContent=locked?'로그인하고 이어서 작업':'로그인 연장';
    if(!s.panel.open){
      if(s.panel.showModal)s.panel.showModal();else s.panel.setAttribute('open','');
      if(!locked)$('bw70Close').focus({preventScroll:true});
    }
    paint();
  }
  function restoreVisibility(s){
    if(s.beforeLock!==undefined){
      document.body.style.visibility=s.beforeLock;
      s.panel.style.removeProperty('visibility');
      delete s.beforeLock;
    }
  }
  function lock(){
    const s=live;
    if(!s||s.locked)return;
    if(s.user.mustChange||!s.user.email)return finish('다시 로그인해 주세요.');
    s.locked=true;clearTimeout(timer);forget();
    s.wait=new Promise(resolve=>{s.resume=resolve;});
    document.documentElement.classList.add('bw70-locked');
    // Keep private content covered even if the optional stylesheet failed.
    s.beforeLock=document.body.style.visibility;
    document.body.style.visibility='hidden';
    s.panel.style.visibility='visible';
    s.flash.hidden=s.warning.hidden=true;
    reveal(false);
    if(!s.busy&&!s.panel.open){$('bw70Password').value='';$('bw70Feedback').textContent='';}
    openPanel(true);
  }
  function handle(error){
    if(code(error)==='account')finish(accountNotice);
    else if(code(error)==='expired')lock();
  }
  function paint(){
    const s=live;
    if(!s||s.locked)return;
    const left=s.until-Date.now(), minutes=Math.ceil(left/minute);
    const duration=left<minute?'1분 미만':minutes+'분';
    s.button.dataset.soon=String(minutes<=5);
    $('bw70Left').textContent=duration;
    s.button.setAttribute('aria-label','로그인 정보 · 남은 시간 '+duration);
    $('bw70Time').textContent=clock(s.until)+' · '+duration+' 남음';
    if(!s.dismissed&&minutes<=5&&!s.panel.open){
      // Editors use native modal dialogs. A warning outside the current
      // modal would be inert, even if it had a larger z-index.
      if(!s.observer&&window.MutationObserver){
        s.observer=new MutationObserver(events=>{
          if(live===s&&events.some(e=>e.target.tagName==='DIALOG'||Array.from(e.removedNodes).some(n=>n.contains(s.warning))))tick();
        });
        s.observer.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open'],childList:true});
      }
      const viewers=Array.from(document.querySelectorAll('dialog[open]'));
      const parent=viewers[viewers.length-1]||document.body;
      if(s.warning.parentNode!==parent)parent.appendChild(s.warning);
      $('bw70Minutes').textContent=duration+' 남음 · '+clock(s.until)+'까지';
      s.warning.hidden=false;
    }
  }
  function tick(){
    clearTimeout(timer);
    if(!live||live.locked)return;
    const left=live.until-Date.now();
    if(left<=0)return lock();
    paint();
    timer=setTimeout(tick,Math.max(1,Math.min(left,((left-1)%minute)+1)));
  }
  function busy(s,value){
    s.busy=value;
    for(const el of s.panel.querySelectorAll('input,button'))el.disabled=value;
    $('bw70Form').setAttribute('aria-busy',String(value));
    $('bw70Submit').textContent=value?'로그인 확인 중…':s.locked?'로그인하고 이어서 작업':'로그인 연장';
  }
  async function renew(event){
    event.preventDefault();
    const s=live;
    if(!s||s.busy)return;
    const info=$('bw70Feedback'),input=$('bw70Password');
    if(s.writes){info.textContent='진행 중인 저장이 끝나면 다시 눌러 주세요.';return;}
    const started=performance.now();
    const email=s.user.email,password=input.value;
    input.value='';reveal(false);
    busy(s,true);info.textContent='계정을 확인하고 있습니다.';
    const slow=setTimeout(()=>{
      if(live===s&&s.busy)info.textContent='연결에 시간이 걸리고 있어요. 다시 누르지 않아도 됩니다.';
    },7000);
    let issued='';
    try{
      const proof=window.BW29KDF?await window.BW29KDF.derive(email,password):null;
      if(live!==s)return;
      const result=await rpc('staff23PasswordLogin',{email,password,proof});
      issued=result?.token;
      if(live!==s)return;
      if(!issued||!result.user)throw Error('로그인 응답을 확인하지 못했습니다. 다시 시도해 주세요.');
      if(!sameUser(s.user,result.user))return finish(accountNotice);
      if(s.user.role==='teacher'){
        const fresh=await rpc('staffCurrentUser',issued);
        if(live!==s)return;
        if(!sameUser(s.user,fresh)||!sameClasses(s.user.classes,fresh.classes))return finish(accountNotice);
        result.user.classes=fresh.classes;
      }
      const old=s.token;
      s.token=issued;s.user=result.user;
      s.replace(s.token,s.user,Math.max(0,Math.round(performance.now()-started)));
      try{sessionStorage.setItem(sessionKey,s.token);}catch(_){}
      issued='';
      s.until=deadline(true,result.expiresInMinutes);
      s.observer?.disconnect();s.observer=null;
      restoreVisibility(s);
      s.locked=false;s.dismissed=false;document.documentElement.classList.remove('bw70-locked');
      busy(s,false);closePanel();
      if(old!==s.token)revoke(old);
      s.resume?.(true);s.resume=s.wait=null;
      flash(s,s.interrupted?'다시 연결됐습니다. 저장 내역을 확인해 주세요.':'로그인 시간이 연장됐습니다. 계속 작업하세요.');
      s.interrupted=false;
    }catch(e){
      if(live!==s)return;
      if(code(e)==='account')return finish(accountNotice);
      info.textContent=e.message||'로그인하지 못했습니다. 다시 시도해 주세요.';
      busy(s,false);input.focus();
    }finally{
      clearTimeout(slow);
      if(issued&&issued!==s.token)revoke(issued);
    }
  }
  function flash(s,message){
    const open=Array.from(document.querySelectorAll('dialog[open]'));
    (open[open.length-1]||document.body).appendChild(s.flash);
    s.flash.textContent=message;s.flash.hidden=false;
    clearTimeout(flashTimer);flashTimer=setTimeout(()=>s.flash.hidden=true,3600);
  }
  // Only replay a failed read once, after an explicit successful sign-in.
  // Rejected saves, messages, PDF generation and payments are never replayed.
  async function run(token,read,send){
    const s=live;
    if(!s)return send(token);
    if(!token||token!==s.token)throw stale();
    if(Date.now()>=s.until)lock();
    if(s!==live)throw stale();
    if(!s.locked){
      if(!read)s.writes++;
      try{
        const value=await send(token);
        if(s!==live||s.token!==token)throw stale();
        return value;
      }
      catch(error){
        if(s!==live)throw stale();
        if(s.token!==token){
          // A manual extension can complete during a list request.
          if(!read)throw stale();
        }else{
          if(!code(error))throw error;
          handle(error);
        }
      }finally{if(!read)s.writes--;}
    }
    if(live!==s)throw stale();
    if(!read){s.interrupted=true;throw Error(saveNotice);}
    if(s.locked&&(!await s.wait||live!==s))throw stale();
    const next=s.token;
    try{return await send(next);}
    catch(error){
      if(live===s&&s.token===next&&code(error)){handle(error);throw Error('다시 연결한 뒤 새로고침해 주세요.');}
      throw error;
    }
  }
  const reads=new Set(['staffCurrentUser','staff51ListContent','staff55SystemStatus','staff55ReadPricing','staff56PlanningRead','staff58WorkspaceSnapshot','staffTrafficInsights']);
  function request(name,...args){
    if(!live||name==='staffLogout'||name==='staff23PasswordLogin')return rpc(name,...args);
    return run(args[0],reads.has(name),token=>rpc(name,token,...args.slice(1)));
  }
  window.addEventListener('focus',tick);
  window.addEventListener('pageshow',tick);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&live){reveal(false);$('bw70Password').value='';}
    tick();
  });
  window.addEventListener('keydown',event=>{
    if(!live?.panel.open)return;
    if(event.key==='Escape'||((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k')){
      event.preventDefault();event.stopImmediatePropagation();
      if(event.key==='Escape')closePanel();
    }
  },true);
  window.BW70Session=Object.freeze({start,clear,run,request,code,loginLink,redirectAfterLogin,locked:()=>!!live?.locked});
})();
