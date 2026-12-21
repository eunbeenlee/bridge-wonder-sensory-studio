(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const channels = {instagram:'인스타그램',blog:'네이버 블로그',place:'네이버 플레이스·지도',naver:'네이버 기타',
    daangn:'당근',google:'구글',kakao:'카카오·다음',qr:'QR·베이비페어',direct:'직접·출처 미확인',internal:'사이트 내부',other:'기타 외부'};
  const pages = {brand:'브랜드 선택',academy:'아카데미',home:'스튜디오 홈',story:'원더 이야기',programs:'프로그램 안내',
    experience:'체험 테마',visit:'방문·문의',enroll:'등록 안내',privacy:'개인정보 안내'};
  const number = n => n.toLocaleString('ko-KR');
  function element(tag, text) {
    const el = document.createElement(tag);
    el.textContent = text;
    return el;
  }
  function show(rows, days) {
    const sum = key => rows.reduce((n,row)=>n+(row[key]||0),0);
    const metrics = {browsers:days===1?'당일 방문 브라우저':'일별 방문 브라우저 합계',visits:'방문',views:'페이지 조회',start:'상담 입력 시작',receipt:'접수번호 확인'};
    const totals = Object.entries(metrics).map(([key,label])=>{
      const block = document.createElement('div');
      block.append(element('span',label),document.createElement('br'),element('strong',number(sum(key))));
      return block;
    });
    $('traffic-totals').replaceChildren(...totals);
    function breakdown(id,labels,prefix) {
      const ranked = Object.entries(labels).map(([key,label])=>[label,sum(prefix+key)]).filter(([,value])=>value>0).sort((a,b)=>b[1]-a[1]);
      const lines = ranked.map(([label,count])=>{
        const line = document.createElement('div');
        line.className = 'bw55-row';
        line.append(element('span',label),element('strong',number(count)));
        return line;
      });
      $(id).replaceChildren(...(lines.length?lines:[element('p','해당 기간의 기록이 없습니다.')]));
    }
    breakdown('traffic-channels',channels,'via_');
    breakdown('traffic-pages',pages,'page_');
    $('traffic-daily').replaceChildren(...rows.slice().reverse().map(row=>{
      const tr = document.createElement('tr');
      tr.append(element('th',row.day),...Object.keys(metrics).map(key=>element('td',number(row[key]||0))));
      return tr;
    }));
  }
  async function read() {
    const days = Number($('traffic-days').value);
    $('traffic-read').disabled = $('traffic-days').disabled = true;
    $('traffic-report').hidden = true;
    $('traffic-status').textContent = '방문 통계를 조회하고 있습니다.';
    try {
      const token = sessionStorage.getItem('bw17_staff_session');
      const data = window.BW70Session
        ? await window.BW70Session.request('staffTrafficInsights',token,days)
        : await window.BW27Bridge.request('staffTrafficInsights',[token,days]);
      if (!data || !Array.isArray(data.rows) || data.days !== days) throw Error('조회 형식을 확인해 주세요.');
      show(data.rows,days);
      $('traffic-report').hidden = false;
      $('traffic-status').textContent = data.firstDay
        ? '첫 집계일 '+data.firstDay+' · 방문 브라우저는 기기·브라우저별 추정치입니다. 접수번호 확인은 화면에 번호를 표시한 횟수입니다.'
        : '집계 서버가 연결되었습니다. 아직 기록된 방문이 없습니다.';
    } catch (_) {
      $('traffic-status').textContent = '통계를 조회할 수 없습니다. 원장 로그인 상태와 직원 Apps Script의 방문 통계 버전 배포를 확인해 주세요.';
    } finally {
      $('traffic-read').disabled = $('traffic-days').disabled = false;
    }
  }
  const workspace = $('bw55Workspace');
  if (workspace && location.hash === '#traffic-days') {
    const openReport = () => {
      if (workspace.hidden) return;
      watcher.disconnect();
      $('visitor-insights')?.scrollIntoView({block:'start'});
      read();
    };
    const watcher = new MutationObserver(openReport);
    watcher.observe(workspace,{attributes:true,attributeFilter:['hidden']});
    openReport();
  }
  $('traffic-read').addEventListener('click',read);
  $('traffic-days').addEventListener('change',read);
})();
