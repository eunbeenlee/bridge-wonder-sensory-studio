/* Bridge Wonder V8 · first-party consultation UI with Google Sheets-only storage.
 * No third-party embedded form. No personal data in status URLs or browser storage.
 * Read the receipt from the write response. On an ambiguous response,
 * check the existing request ID without submitting the form again.
 */
(function () {
  'use strict';
  const root=document.querySelector('[data-inquiry-root]');
  if(!root) return;
  const form=root.querySelector('[data-wonder-inquiry]');
  const btn=root.querySelector('[data-wonder-submit]');
  const feedback=root.querySelector('[data-wonder-feedback]');
  const recheck=root.querySelector('[data-wonder-recheck]');
  const allInquiry=root.querySelector('#bw13-inquiry-all');
  const requiredInquiry=root.querySelector('#bw13-inquiry-required');
  const countInquiry=root.querySelector('#bw13-inquiry-count');
  const inquiryConsents=Array.from(form.querySelectorAll('input[data-bw13-inquiry]'));
  function syncInquiryConsent(){
    const n=inquiryConsents.filter(x=>x.checked).length;
    allInquiry.checked=n===inquiryConsents.length;
    allInquiry.indeterminate=n>0 && n<inquiryConsents.length;
    countInquiry.textContent='총 '+n+'/'+inquiryConsents.length+'개 선택';
  }
  allInquiry.addEventListener('change',()=>{inquiryConsents.forEach(x=>x.checked=allInquiry.checked);syncInquiryConsent();});
  requiredInquiry.addEventListener('click',()=>{inquiryConsents.forEach(x=>x.checked=x.dataset.consentType==='required');syncInquiryConsent();});
  inquiryConsents.forEach(x=>x.addEventListener('change',syncInquiryConsent));
  syncInquiryConsent();

  // Korean mobile numbers remain strings; never convert to Number.
  // +82 10 ... is normalized to 010..., while malformed values are rejected.
  function normalizeMobile(value){
    let digits=String(value||'').replace(/[^0-9]/g,'');
    if(/^8210[0-9]{8}$/.test(digits)) digits='0'+digits.slice(2);
    return /^01(?:0[0-9]{8}|[16789][0-9]{7,8})$/.test(digits)?digits:'';
  }
  function displayMobile(digits){
    if(!digits)return '';
    return digits.slice(0,3)+'-'+digits.slice(3,digits.length===11?7:6)+'-'+digits.slice(digits.length===11?7:6);
  }
  const phoneInput=form.querySelector('[name="phone"]');
  if(phoneInput){
    phoneInput.addEventListener('input',()=>phoneInput.setCustomValidity(''));
    phoneInput.addEventListener('blur',()=>{
      const digits=normalizeMobile(phoneInput.value);
      if(digits)phoneInput.value=displayMobile(digits);
    });
  }
  const noteField=form.querySelector('[name=note]');
  const noteHint=form.querySelector('#bw-note-length');
  const clean=x=>String(x||'').replace(/[\[\]\r\n]/g,' ').trim();
  const prefix=(guardian,weekly,discovery)=>'[보호자:'+clean(guardian)+'][희망횟수:'+clean(weekly)+']'+
    (discovery?'[유입경로:'+clean(discovery).slice(0,30)+']':'');
  function updateNoteLimit(){
    if(!noteField||!noteHint)return;
    const value=k=>form.elements.namedItem(k)?.value;
    // Staff reads the first 300 characters, including structured intake fields.
    const limit=Math.min(280,299-prefix(value('guardian'),value('weeklyPreference')||'미정',value('discovery')).length);
    const size=noteField.value.trim().length;
    noteHint.textContent=size>limit?'입력 가능한 글자 수를 '+(size-limit)+'자 초과했습니다.':size+' / '+limit+'자';
    noteField.setCustomValidity(size>limit?noteHint.textContent:'');
  }
  form.addEventListener('input',updateNoteLimit);
  form.addEventListener('change',updateNoteLimit);
  form.addEventListener('reset',()=>setTimeout(updateNoteLimit,0));
  updateNoteLimit();
  const config=window.BRIDGE_WONDER_CONTACT_CONFIG || {};
  const api=String(config.webAppUrl||'').trim();
  const validEndpoint=/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(api);
  let activeId='';
  let confirmed=false;
  let lastSubmission='';
  let polling=false;
  let inFlight=false;
  const ageField=form.querySelector('[name="months"]');
  const earlyPanel=document.getElementById('early-inquiry');
  function updateEarly(){
    const early=ageField && ageField.value!=='' && /^[0-9]{1,2}$/.test(ageField.value) && Number(ageField.value)<7;
    if(earlyPanel){
      earlyPanel.hidden=!early;
      btn.closest('.wonder-submit-row').style.display=early?'none':'';
    }
    return early;
  }
  if(ageField && earlyPanel){
    ageField.addEventListener('input',updateEarly);
    ageField.addEventListener('change',updateEarly);
    form.addEventListener('reset',()=>setTimeout(updateEarly,0));
    window.addEventListener('pageshow',updateEarly);
    updateEarly();
  }
  const sleep=(ms)=>new Promise(resolve=>setTimeout(resolve,ms));

  function render(state,headline,description){
    feedback.hidden=false;
    feedback.dataset.state=state;
    feedback.replaceChildren();
    const heading=document.createElement('strong');heading.textContent=headline;
    const paragraph=document.createElement('div');paragraph.textContent=description;
    if(state==='success') paragraph.style.whiteSpace='pre-line';
    feedback.append(heading,paragraph);
    if (state!=='pending' && (inFlight || state==='error')) feedback.scrollIntoView?.({block:'nearest'});
  }
  function setBusy(busy){
    inFlight=busy;
    btn.disabled=busy;
    btn.setAttribute('aria-busy',String(busy));
    btn.textContent=busy?'접수 상태를 확인하고 있습니다…':'상담 신청하기 →';
  }
  function makeRequestId(){
    if(window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID().replace(/-/g,'');
    if(window.crypto && window.crypto.getRandomValues) {
      const bytes=window.crypto.getRandomValues(new Uint8Array(16));
      return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
    }
    throw Error('보안 연결이 필요합니다. https 주소로 접속해 주세요.');
  }
  function verified(data){
    if(confirmed || !data || data.requestId!==activeId || data.state!=='saved' || !/^BW-[A-Z0-9]{12}$/.test(String(data.receipt||'')))return;
    confirmed=true;
    // A status check after reloading has only a receipt ID, not the original form.
    const method=new URLSearchParams(lastSubmission).get('contactMethod');
    const reply=method==='문자'?'문자로':method==='전화'?'전화로':'선택하신 방법으로';
    lastSubmission='';
    render('success','상담 신청이 접수되었습니다.',
      '브릿지원더에 관심을 가져주셔서 감사합니다.\n'+
      '원장이 아이의 월령과 문의 내용을 확인한 뒤, 아이에게 맞는 수업과 가능한 일정을 '+reply+' 직접 안내해 드립니다.\n'+
      '수업 예약은 별도의 확정 안내를 받으시면 완료됩니다.\n\n접수번호 '+data.receipt);
    setBusy(false);
    recheck.hidden=true;
    form.dispatchEvent(new Event('bw-inquiry-confirmed'));
    form.reset();
    syncInquiryConsent();
    try{sessionStorage.removeItem('bw_last_inquiry_id');}catch(_){}
  }
  window.__BW_REGISTRY_ACK=window.__BW_REGISTRY_ACK||function(){};
  window.__BW_STORE_ACK=function(d){verified(d);window.__BW_REGISTRY_ACK(d);};

  function pollOnce(id){
    return new Promise(resolve=>{
      let done=false;
      const tag=document.createElement('script');
      const end=()=>{if(done)return;done=true;clearTimeout(timer);tag.remove();resolve();};
      const timer=setTimeout(end,20000);
      tag.async=true;
      tag.referrerPolicy='no-referrer';
      tag.src=api+'?action=status&rid='+encodeURIComponent(id)+'&v='+Date.now();
      tag.onload=end;
      tag.onerror=end;
      document.head.appendChild(tag);
    });
  }
  async function verifyStorage(id){
    if(polling)return;
    polling=true;
    recheck.hidden=true;
    try {
      for(let attempt=0;attempt<3;attempt++){
        if(activeId!==id || confirmed)break;
        await pollOnce(id);
        if(confirmed)break;
        if(attempt<2) await sleep(1200+attempt*150);
      }
      if(activeId===id&&!confirmed){
        render('uncertain','접수 여부를 아직 확인하지 못했습니다.', '전송이 완료되었을 수도 있습니다. 같은 내용을 다시 보내지 마시고 ‘마지막 접수 상태 다시 확인하기’를 누르거나 전화·인스타그램으로 문의해 주세요.');
        recheck.hidden=false;
        setBusy(false);
      }
    } finally {polling=false;}
  }

  function payloadFromForm(){
    const data=new FormData(form);
    const childName=String(data.get('childName')||'').trim();
    const guardian=String(data.get('guardian')||'').trim();
    const weekly=String(data.get('weeklyPreference')||'미정');
    const phone=normalizeMobile(data.get('phone'));
    const months=String(data.get('months')||'').trim();
    const topic=String(data.get('topic')||'');
    const contactTime=String(data.get('contactTime')||'상관없음');
    const note=String(data.get('note')||'').trim();
    const contactMethod=String(data.get('contactMethod')||'');
    const legalGuardian=Boolean(form.querySelector('[name=legalGuardian]')?.checked);
    const marketing=Boolean(form.querySelector('[name=marketing]')?.checked);
    const valid=guardian.length>=2&&guardian.length<=35 &&
      ['미정','주 1회','주 2회'].includes(weekly) &&
      childName.length>=1 && childName.length<=35 && Boolean(phone)
      && /^\d{1,2}$/.test(months) && Number(months)>=7 && Number(months)<=48
      && ['체험수업 상담','정규 수업 문의','기타 문의'].includes(topic)
      && ['상관없음','오전','오후','저녁'].includes(contactTime)
      && note.length<=280 && ['문자','전화'].includes(contactMethod) && legalGuardian && form.querySelector('[name="consent"]').checked;
    // The existing consultation server already stores the note field.
    // Include new optional intake fields there for backward compatibility;
    // do not change the submitted format of the signed contract form.
    const discovery=clean(data.get('discovery')).slice(0,30);
    const composite=prefix(guardian,weekly,discovery)+(note?' '+note:'');
    return {valid,guardian,weekly,childName,phone,months,topic,contactTime,
      note:composite,contactMethod,legalGuardian,marketing,website:String(data.get('website')||'')};
  }
  form.addEventListener('submit',async(event)=>{
    event.preventDefault();
    if(inFlight)return;
    if(updateEarly() && earlyPanel){earlyPanel.querySelector('a').focus();return;}
    if(!validEndpoint){render('error','온라인 상담 접수를 준비 중입니다.','전화 0507-1336-2471 또는 Instagram DM으로 문의해 주세요.');return;}
    updateNoteLimit();
    if(phoneInput?.setCustomValidity)phoneInput.setCustomValidity(phoneInput.value&&!normalizeMobile(phoneInput.value)?'휴대전화 번호를 확인해 주세요. 예) 010-1234-5678':'');
    if(!form.reportValidity())return;
    const input=payloadFromForm();
    if(!input.valid){render('error','입력 내용을 다시 확인해 주세요.','보호자 성함과 휴대전화, 아이 이름·월령(7~48개월), 필수 동의를 확인해 주세요.');return;}
    if(!window.fetch){render('error','이 브라우저에서는 온라인 신청을 지원하지 않습니다.','브라우저를 업데이트하거나 전화로 문의해 주세요.');return;}
    const payload=new URLSearchParams({
      source:'bridgewonder-v21-child-consultation',guardian:input.guardian,childName:input.childName,phone:input.phone,
      months:input.months,topic:input.topic,contactTime:input.contactTime,note:input.note,
      consent:'yes',legalGuardian:input.legalGuardian?'yes':'no',marketing:input.marketing?'yes':'no',contactMethod:input.contactMethod,website:input.website
    });
    // Repeat attempts with unchanged fields reuse the server's deduplication key.
    const submission=payload.toString();
    if(!activeId || confirmed || submission!==lastSubmission){
      try {activeId=makeRequestId();} catch(err){render('error','안전한 접수를 시작할 수 없습니다.',err.message);return;}
    }
    lastSubmission=submission;
    const id=activeId;
    payload.set('rid',id);
    confirmed=false;
    setBusy(true);
    recheck.hidden=true;
    render('pending','상담 접수 정보를 전달하고 있습니다.','저장 확인까지 잠시 소요될 수 있습니다. 화면을 닫지 말아 주세요.');
    try{sessionStorage.setItem('bw_last_inquiry_id',id);}catch(_){}
    // The sheet can already have the row while the POST waits for notifications.
    // Start one read-only lookup for a slow write; never repeat the write here.
    let earlyStatus;
    const slowWrite=setTimeout(()=>{earlyStatus=pollOnce(id);},5000);
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),25000);
    try {
      const response=await fetch(api,{method:'POST',mode:'cors',credentials:'omit',
        referrerPolicy:'no-referrer',body:payload,signal:controller.signal});
      if(response.ok){
        const result=await response.json();
        if(id!==activeId || confirmed)return;
        if(result && result.ok===true){
          verified({requestId:id,state:'saved',receipt:result.receipt});
        } else if(result && result.ok===false){
          const errors={
            guardian:'보호자 성함을 확인해 주세요.', childName:'아이 이름을 확인해 주세요.',
            phone:'휴대전화 번호를 확인해 주세요.', age:'아이 월령을 확인해 주세요.',
            topic:'문의 유형을 다시 선택해 주세요.', time:'연락받기 편한 시간을 다시 선택해 주세요.',
            contactMethod:'연락 방법을 다시 선택해 주세요.', 'consent missing':'필수 동의 항목을 확인해 주세요.',
            busy:'잠시 후 신청 버튼을 다시 눌러 주세요.', 'source mismatch':'접수 양식 연결을 확인해야 합니다. 전화 또는 인스타그램으로 문의해 주세요.',
            'spreadsheet not initialized':'상담 저장소 연결을 확인해야 합니다. 전화 또는 인스타그램으로 문의해 주세요.'
          };
          if(Object.hasOwn(errors,result.reason)){
            activeId='';
            render('error','상담 신청이 접수되지 않았습니다.',errors[result.reason]);
            try{sessionStorage.removeItem('bw_last_inquiry_id');}catch(_){}
            setBusy(false);
            return;
          }
        }
      }
    } catch(_) { /* A network error can occur after the sheet was updated. */ }
    finally {clearTimeout(timer);clearTimeout(slowWrite);}
    if(earlyStatus && !confirmed)await earlyStatus;
    if(id===activeId && !confirmed)await verifyStorage(id);
  });
  recheck.addEventListener('click',()=>{
    if(!activeId || polling) return;
    render('pending','접수 상태를 다시 확인하고 있습니다.','보내주신 상담 신청이 접수되었는지 확인합니다.');
    setBusy(true);
    verifyStorage(activeId);
  });

  if(validEndpoint){
    btn.disabled=false;
    try {
      const previous=sessionStorage.getItem('bw_last_inquiry_id');
      if(/^[a-f0-9]{32}$/.test(previous||'')){
        activeId=previous;
        recheck.hidden=false;
        render('uncertain','이전에 보낸 상담 신청이 있습니다.','아래 버튼을 눌러 기존 신청의 접수번호를 확인해 주세요.');
      }
    } catch(_) {}
  }
  if(!validEndpoint){
    btn.disabled=true;
    btn.textContent='전화 또는 Instagram으로 문의해 주세요';
    render('error','온라인 신청서 연결을 확인하고 있습니다.','온라인 접수가 준비되는 동안 전화 또는 인스타그램 DM으로 문의해 주세요.');
  }
})();
