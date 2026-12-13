// Only enumerated page, channel and event codes leave the browser.
(function () {
  'use strict';
  if (location.hostname !== 'bridgewonder.bridgeacademy.co.kr' || navigator.doNotTrack === '1' || navigator.globalPrivacyControl) return;
  const pages = {'/':'brand','/academy/':'academy','/sensory-studio/':'home','/sensory-studio/story/':'story',
    '/sensory-studio/programs/':'programs','/sensory-studio/experience/':'experience',
    '/sensory-studio/first-visit/':'experience','/sensory-studio/play/':'experience',
    '/sensory-studio/visit/':'visit','/sensory-studio/enroll/':'enroll','/sensory-studio/privacy/':'privacy'};
  const page = pages[location.pathname.replace(/\/index\.html$/, '/')];
  if (!page) return;
  const endpoint = 'https://script.google.com/macros/s/AKfycbwQVKOruJFxxUHVrsrsDvIpv95jz-ag5SbozlJcJ9mDNrpdGFyYp-uIsT2y2_-3n-xa/exec';

  function channel() {
    const tag = new URLSearchParams(location.search).get('utm_source')?.toLowerCase();
    const tags = {instagram:'instagram',ig:'instagram',naver:'naver',naver_blog:'blog',naver_place:'place',
      daangn:'daangn',karrot:'daangn',google:'google',kakao:'kakao',qr:'qr',babyfair:'qr'};
    if (tag && Object.hasOwn(tags, tag)) return tags[tag];
    if (!document.referrer) return 'direct';
    let host;
    try { host = new URL(document.referrer).hostname; } catch (_) { return 'other'; }
    const matches = domain => host === domain || host.endsWith('.' + domain);
    if (matches('instagram.com')) return 'instagram';
    if (matches('blog.naver.com')) return 'blog';
    if (matches('map.naver.com') || matches('place.naver.com')) return 'place';
    if (matches('naver.com') || matches('naver.me')) return 'naver';
    if (matches('daangn.com') || matches('karrotmarket.com')) return 'daangn';
    if (matches('google.com') || matches('google.co.kr')) return 'google';
    if (matches('kakao.com') || matches('daum.net')) return 'kakao';
    return host === location.hostname ? 'internal' : 'other';
  }

  function send(event, fields = {}) {
    // A simple background POST does not block navigation or require a preflight.
    fetch(endpoint, {method:'POST', keepalive:true, credentials:'omit', referrerPolicy:'no-referrer',
      headers:{'Content-Type':'text/plain;charset=UTF-8'},
      body:JSON.stringify({protocol:'BW_VISITS_1', event, page, ...fields})}).catch(()=>{});
  }

  function countPage() {
    if (document.visibilityState !== 'visible') return;
    document.removeEventListener('visibilitychange', countPage);
    let first = false, entry = '';
    const now = Date.now();
    const day = new Date(now + 9 * 3600000).toISOString().slice(0,10);
    try {
      const previous = Number(localStorage.getItem('bw_visit_time'));
      first = localStorage.getItem('bw_visit_day') !== day;
      if (!previous || now - previous >= 30 * 60000 || now < previous) entry = channel();
      localStorage.setItem('bw_visit_day', day);
      localStorage.setItem('bw_visit_time', String(now));
    } catch (_) { first = false; entry = ''; }
    send('view', {first, entry});
  }
  if (document.visibilityState === 'visible') countPage();
  else document.addEventListener('visibilitychange', countPage);

  const form = document.querySelector('[data-wonder-inquiry]');
  if (form) {
    form.addEventListener('input', () => send('start'), {once:true});
    form.addEventListener('bw-inquiry-confirmed', () => send('receipt'));
  }
})();
