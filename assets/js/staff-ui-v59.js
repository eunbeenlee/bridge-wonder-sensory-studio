/* V59 presentation-only enhancements. No network, credentials storage or auth changes. */
(function(){
  'use strict';
  function enhancePassword(id,label){
    const input=document.getElementById(id);
    if(!input||input.type!=='password'||input.closest('.bw59-password-wrap'))return;
    const wrap=document.createElement('span');
    wrap.className='bw59-password-wrap';
    // A standalone editor wraps the field in a label. Keep the button outside
    // that label while preserving its accessible association with the input.
    const parent=input.parentElement;
    if(parent.tagName==='LABEL'){
      const field=document.createElement('div');
      field.className='bw59-auth-field';
      parent.before(field);
      field.append(parent);
      parent.htmlFor=id;
      field.append(wrap);
    }else input.before(wrap);
    wrap.append(input);
    const toggle=document.createElement('button');
    toggle.type='button';
    toggle.className='bw59-password-toggle';
    toggle.setAttribute('aria-label',label+' 표시');
    toggle.setAttribute('aria-controls',id);
    toggle.setAttribute('aria-pressed','false');
    toggle.textContent='보기';
    wrap.append(toggle);
    const caps=document.createElement('span');
    caps.className='bw59-caps';
    caps.setAttribute('role','status');
    caps.hidden=true;
    caps.textContent='Caps Lock이 켜져 있습니다.';
    wrap.after(caps);
    function show(visible){
      input.type=visible?'text':'password';
      toggle.setAttribute('aria-pressed',String(visible));
      toggle.textContent=visible?'숨기기':'보기';
    }
    function reset(){show(false);caps.hidden=true;}
    toggle.addEventListener('mousedown',event=>{if(document.activeElement===input)event.preventDefault();});
    toggle.addEventListener('click',()=>show(input.type==='password'));
    function checkCaps(event){
      if(typeof event.getModifierState==='function')caps.hidden=!event.getModifierState('CapsLock');
    }
    input.addEventListener('keydown',checkCaps);
    input.addEventListener('keyup',checkCaps);
    wrap.addEventListener('focusout',event=>{if(!wrap.contains(event.relatedTarget))reset();});
    if(input.form)input.form.addEventListener('submit',reset,true);
    window.addEventListener('pagehide',reset);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
  }
  function init(){
    enhancePassword('passwordInput','비밀번호');
    enhancePassword('authPassword','비밀번호');
    enhancePassword('bw23NewPass','새 비밀번호');
    enhancePassword('bw23ConfirmPass','비밀번호 확인');
    const emailStep=document.getElementById('loginStepEmail');
    const existingBack=document.getElementById('backToEmail');
    if(emailStep&&existingBack&&!emailStep.querySelector('.bw59-email-back')){
      const back=document.createElement('button');
      back.type='button';
      back.className='inline-link bw59-email-back';
      back.textContent='로그인 화면으로 돌아가기';
      back.addEventListener('click',()=>existingBack.click());
      emailStep.append(back);
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
