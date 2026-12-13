/* Public studio interactions. Navigation and directions remain normal links. */
(() => {
  'use strict';
  const one = selector => document.querySelector(selector);
  const notice = one('[data-notice]');
  const koreaDay = () => new Date(Date.now()+9*3600000).toISOString().slice(0,10);
  const active = koreaDay() <= '2027-01-30';
  if (koreaDay() >= '2027-03-01') document.querySelectorAll('[data-term]').forEach(el=>{ el.hidden=true; });
  if (!active) document.querySelectorAll('[data-campaign]').forEach(el=>{ el.hidden=true; });
  if (notice && active) {
    let muted=false;
    const key='wonder:notice:202701';
    try { muted=localStorage.getItem(key)===koreaDay(); } catch {}
    notice.hidden=muted;
    notice.querySelector('[data-dismiss]').addEventListener('click',()=>{
      notice.hidden=true;
      try { localStorage.setItem(key,koreaDay()); } catch {}
      one('.mast .identity')?.focus({preventScroll:true});
    });
  }

  const topbar=one('.mast'), menu=one('#site-navigation'), toggle=one('.burger');
  if (menu && toggle) {
    const mobile=window.matchMedia('(max-width: 1020px)');
    function display(open) {
      topbar.classList.toggle('expanded',open);
      toggle.setAttribute('aria-expanded',String(open));
      toggle.setAttribute('aria-label',open?'메뉴 닫기':'메뉴 열기');
      toggle.hidden=!mobile.matches;
      menu.hidden=mobile.matches && !open;
    }
    const close=()=>display(false);
    close();
    toggle.addEventListener('click',()=>{
      if (menu.hidden) {
        display(true);
        menu.querySelector('a').focus({preventScroll:true});
      } else close();
    });
    menu.addEventListener('click',e=>{ if(e.target.closest('a'))close(); });
    document.addEventListener('click',e=>{if(!topbar.contains(e.target))close();});
    document.addEventListener('focusin',e=>{if(!topbar.contains(e.target))close();});
    document.addEventListener('keydown',e=>{
      if (e.key==='Escape' && topbar.classList.contains('expanded')) {
        close();toggle.focus();
      }
    });
    if (mobile.addEventListener) mobile.addEventListener('change',close);
    else mobile.addListener(close);
    window.addEventListener('pageshow',close);
  }

  // One selection drives both the keyboard tabs and month finder.
  const tabs=[...document.querySelectorAll('[data-stage-tab]')];
  const panels=[...document.querySelectorAll('[data-stage-panel]')];
  const finder=one('[data-age-finder]');
  if (tabs.length && panels.length===tabs.length && finder) {
    const age=one('#child-months'), note=one('[data-age-result]');
    function choose(n) {
      tabs.forEach((tab,i)=>{
        tab.setAttribute('aria-selected',String(i===n));
        tab.tabIndex=i===n?0:-1;
        panels[i].hidden=i!==n;
      });
    }
    function manual(n) {
      age.value='';
      note.textContent='';
      choose(n); tabs[n].focus({preventScroll:true});
    }
    tabs.forEach((tab,i)=>{
      tab.addEventListener('click',()=>manual(i));
      tab.addEventListener('keydown',e=>{
        const keys={Home:0,End:tabs.length-1,ArrowRight:(i+1)%tabs.length,ArrowLeft:(i+tabs.length-1)%tabs.length};
        if (Object.hasOwn(keys,e.key)){e.preventDefault();manual(keys[e.key]);}
      });
    });
    finder.hidden=false;
    choose(0);
    age.addEventListener('input',()=>{note.textContent='';});
    finder.addEventListener('submit',e=>{
      e.preventDefault();
      const month=age.valueAsNumber;
      if(!Number.isInteger(month)||month<0||month>48){
        note.textContent='0~48개월 사이의 월령을 숫자로 입력해 주세요.'; age.focus(); return;
      }
      if(month<7){
        const talk=one('a[href^="https://talk.naver.com/"]').cloneNode(false);
        talk.className='line-link'; talk.textContent='네이버 톡톡 상담';
        note.replaceChildren('체험 참여는 7개월부터예요. 첫 수업 시기를 문의해 주세요. ',talk);
        return;
      }
      const n=[12,18,24,35,48].findIndex(end=>month<=end);
      choose(n);
      note.textContent=month+'개월 아이의 놀이 예시예요.';
      tabs[n].focus({preventScroll:true});
      tabs[n].closest('[role="tablist"]').scrollIntoView({block:'nearest'});
    });
  }

  async function copy(value,feedback,message) {
    try { await navigator.clipboard.writeText(value); feedback.textContent=message; }
    catch {
      const field=document.createElement('input');
      field.readOnly=true; field.value=value; field.setAttribute('aria-label','직접 복사할 내용');
      feedback.replaceChildren('아래 내용을 길게 눌러 복사해 주세요.',field);
      field.focus(); field.select();
    }
  }
  const address=one('[data-copy-address]');
  if(address){
    address.hidden=false;
    address.addEventListener('click',()=>copy(address.dataset.copyAddress,one('.copy-feedback'),'상가 호수까지 주소를 복사했어요.'));
  }
  const urlButton=one('[data-copy-url]'), share=one('[data-share]');
  if (urlButton && share) {
    const url=one('link[rel=canonical]').href;
    const feedback=one('.share-message');
    const copyUrl=()=>copy(url,feedback,'링크를 복사했어요.');
    urlButton.hidden=false;
    urlButton.addEventListener('click',copyUrl);
    if(navigator.share) {
      share.hidden=false;
      share.addEventListener('click',async()=>{
        feedback.textContent='';
        try {await navigator.share({title:document.title,url});}
        catch(err){if(err.name!=='AbortError')copyUrl();}
      });
    }
  }
  // Keep mobile contact controls clear of the keyboard and the form action.
  const form=one('[data-wonder-inquiry]');
  if(form && 'IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{
      document.body.classList.toggle('at-form',entry.isIntersecting);
    },{rootMargin:'-60px 0px -65px 0px'}).observe(form);
  }
})();
