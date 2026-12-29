/* V60 · Permission-aware launcher. Stores only selected route identifiers for this tab. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const mount=$('bw57WorkspaceNav');
if(!mount||!window.BW57Workspace||typeof HTMLDialogElement==='undefined'||!HTMLDialogElement.prototype.showModal)return;
const ns='http://www.w3.org/2000/svg',storage='bw60.menuPins';
const aliases={enrolled:'정규 등록 학생 수강생 명단 반 배정 휴원 퇴원 재원 DB',weekly:'엑셀 일정 명단 시간표 주간표 수업 스케줄 xlsx',students:'엑셀 당근 인스타그램 웹사이트 아이 정보 학생관리 유입 현황 유입경로 학생 관리 체험일 연락처 반 배정',inquiries:'문의 체험 예약 연락 전화 신청',classes:'시간표 수업 일정 스케줄',attendance:'출석 결석 체크',curriculum:'교안 레슨플랜 활동 계획',themes:'수업안 활동안 월별 주제 테마',experiences:'체험 주제 오감놀이',materials:'교구 준비물 발주 재료',documents:'PDF 계약서 발급 서류',tuition:'결제 수업비 영수증 환불',payroll:'월급 4대보험 급여명세서',finance:'매출 비용 회계 손익',planning:'손익 계산 시뮬레이션',integration:'스프레드시트 구글 연동 가격',users:'계정 비밀번호 권한',operations:'개원 시설 점검',safety:'알레르기 위생 안전',makeups:'결석 보강 변경'};
const priority=['weekly','students','enrolled','inquiries','attendance','classes','curriculum','workbench','safety','documents','makeups','finance','planning','materials'];
const glyphs={search:['M21 21l-5-5','M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0'],today:['M4 6h16v14H4z','M8 3v6m8-6v6M4 11h16','M8 15h3m2 0h3'],consult:['M20 11a7 7 0 0 1-7 7H9l-5 3v-8a7 7 0 0 1 7-9h2a7 7 0 0 1 7 7Z','M8 11h8m-8 3h5'],class:['M4 6h16v14H4z','M8 3v6m8-6v6M4 11h16','M8 15h3m2 0h3'],play:['M12 3v5m0 8v5M3 12h5m8 0h5','M5.6 5.6l3.6 3.6m5.6 5.6 3.6 3.6M5.6 18.4l3.6-3.6m5.6-5.6 3.6-3.6'],doc:['M6 3h8l4 4v14H6z','M14 3v5h4M9 12h6m-6 4h6'],settings:['M4 7h16M4 17h16','M9 4v6m6 4v6'],star:['M12 3l2.8 5.8 6.4.9-4.6 4.5 1.1 6.3L12 17.5l-5.7 3 1.1-6.3L2.8 9.7l6.4-.9Z']};
function icon(name){const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('class','bw60-icon');svg.setAttribute('aria-hidden','true');for(const d of glyphs[name]||glyphs.settings){const p=document.createElementNS(ns,'path');p.setAttribute('d',d);svg.append(p)}return svg}
const node=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
const main=Boolean($('workspace'));
let pins=[],items=[],shown=false,trigger=null;
try{const stored=JSON.parse(sessionStorage.getItem(storage)||'[]');if(Array.isArray(stored))pins=stored.filter(x=>typeof x==='string'&&x.length<100).slice(0,6)}catch(_){}
function save(){try{sessionStorage.setItem(storage,JSON.stringify(pins))}catch(_){}}
function keyFor(href){const u=new URL(href,location.origin);return u.searchParams.get('view')==='week'?'weekly':u.searchParams.get('view')==='enrolled'?'enrolled':u.searchParams.get('page')||u.pathname.split('/').filter(Boolean).pop()||''}
function info(item){const g=item.group||'';if(item.key==='workbench')return ['today','sage'];if(g.includes('상담'))return ['consult','peach'];if(g.includes('출결'))return ['class','blue'];if(g.includes('준비'))return ['play','lilac'];if(g.includes('수납'))return ['doc','cream'];return ['settings','sage']}
function available(){if(mount.hidden)return [];let raw=window.BW57Workspace.links();if(!Array.isArray(raw))return [];const hub=mount.querySelector('.bw58-nav-hub');if(hub)raw=[{label:'오늘의 업무',href:hub.getAttribute('href'),group:'스튜디오 홈',keywords:'오늘 일정 현황 대시보드'},...raw];const result=[],seen=new Set();for(const entry of raw){if(!entry||typeof entry.href!=='string'||typeof entry.label!=='string')continue;let u;try{u=new URL(entry.href,location.origin)}catch(_){continue}if(u.origin!==location.origin||!u.pathname.startsWith('/staff/'))continue;const href=u.pathname+u.search;if(seen.has(href))continue;seen.add(href);result.push({...entry,href,key:keyFor(href)})}return result}
function rank(item){const i=priority.indexOf(item.key);return i===-1?100:i}
function sorted(list){return [...list].sort((a,b)=>{const ai=pins.indexOf(a.href),bi=pins.indexOf(b.href);return (ai<0?100:ai)-(bi<0?100:bi)||rank(a)-rank(b)||a.label.localeCompare(b.label,'ko')})}
const quick=node('section','bw60-quick');quick.hidden=true;quick.setAttribute('aria-label','빠른 업무 이동');
const quickTitle=node('span','bw60-quick-title','빠른 이동'),quickList=node('div','bw60-quick-list'),find=node('button','bw60-find');
find.type='button';find.append(icon('search'),node('span','','업무 찾기'));find.setAttribute('aria-haspopup','dialog');quick.append(quickTitle,quickList,find);mount.after(quick);
const dialog=node('dialog','bw60-dialog');dialog.setAttribute('aria-labelledby','bw60Heading');const head=node('div','bw60-dialog-head'),heading=node('div','bw60-dialog-heading'),title=node('h2','','어떤 업무를 할까요?');title.id='bw60Heading';const close=node('button','bw60-close','×');close.type='button';close.setAttribute('aria-label','업무 검색 닫기');heading.append(title,close);const searchWrap=node('div','bw60-search-wrap'),search=node('input');search.type='search';search.placeholder='상담, 출결, 수업안, 급여…';search.setAttribute('aria-label','업무 이름 검색');search.autocomplete='off';searchWrap.append(icon('search'),search);const note=node('p','bw60-dialog-note','별을 눌러 이 탭의 빠른 이동에 추가하세요. 최대 6개까지 저장할 수 있어요.');note.setAttribute('role','status');note.setAttribute('aria-live','polite');const results=node('div','bw60-results');results.setAttribute('aria-label','검색 결과');head.append(heading,searchWrap,note);dialog.append(head,results);document.body.append(dialog);
function drawQuick(){
  quickList.replaceChildren();
  const favourites=sorted(items.filter(item=>pins.includes(item.href)));
  const links=favourites.length?favourites:sorted(items).slice(0,6);
  for(const item of links){const [kind,tone]=info(item),a=node('a','bw60-quick-link');a.href=item.href;a.dataset.tone=tone;a.append(icon(kind),node('span','',item.label));quickList.append(a)}quick.dataset.pinned=String(pins.some(p=>items.some(x=>x.href===p)));quickTitle.textContent=pins.some(p=>items.some(x=>x.href===p))?'즐겨찾기 · 빠른 이동':'빠른 이동'}
// Korean initials and space-insensitive menu names. Only index authorized routes.
const normalize=text=>text.normalize('NFKC').toLowerCase().replace(/[\s·+/-]/g,'');
const initials=text=>normalize(text).replace(/[가-힣]/g,c=>String.fromCharCode(0x1100+Math.floor((c.charCodeAt(0)-0xac00)/588)));
function matchingItems(value){
  const query=value.trim().toLowerCase().split(/\s+/).map(normalize).filter(Boolean);
  if(!query.length)return sorted(items);
  const needle=query.join('');
  const ranked=sorted(items).map(item=>{
    const name=normalize(item.label);
    const hay=[item.label,item.group,item.key,item.keywords,aliases[item.key]].filter(Boolean).map(normalize);
    const matches=query.every(q=>hay.some(field=>field.includes(q)||
      (/^[\u1100-\u1112]+$/.test(q)&&initials(field).includes(q))));
    const score=name===needle?0:name.startsWith(needle)?1:
      name.includes(needle)||initials(name).includes(needle)?2:3;
    return {item,matches,score};
  });
  return ranked.filter(x=>x.matches).sort((a,b)=>a.score-b.score).map(x=>x.item);
}
function drawResults(){
  const list=matchingItems(search.value);
  results.replaceChildren();for(const item of list){const [kind,tone]=info(item),row=node('div','bw60-result');row.dataset.tone=tone;const a=node('a','bw60-result-link');a.href=item.href;const sym=node('span','bw60-symbol');sym.append(icon(kind));const copy=node('span','bw60-result-copy');copy.append(node('strong','',item.label),node('small','',item.group));a.append(sym,copy);const pin=node('button','bw60-pin',pins.includes(item.href)?'★':'☆');pin.type='button';pin.setAttribute('aria-label',item.label+' 즐겨찾기');pin.setAttribute('aria-pressed',String(pins.includes(item.href)));pin.onclick=()=>{const idx=pins.indexOf(item.href);if(idx>=0)pins.splice(idx,1);else if(pins.length<6)pins.push(item.href);else{note.textContent='즐겨찾기는 6개까지 가능해요. 기존 항목 하나를 해제해 주세요.';return}save();note.textContent='즐겨찾기 '+pins.length+'/6 · 이 탭에서 유지돼요.';drawQuick();drawResults();Array.from(results.querySelectorAll('.bw60-pin')).find(x=>x.getAttribute('aria-label')===pin.getAttribute('aria-label'))?.focus()};row.append(a,pin);results.append(row)}if(!list.length)results.append(node('p','bw60-empty','일치하는 업무가 없어요. 다른 검색어로 찾아보세요.'))}
function refresh(){items=available();quick.hidden=!items.length;if(!items.length){results.replaceChildren();search.value='';if(shown){pins=[];save()}shown=false;if(dialog.open)dialog.close();quickList.replaceChildren();return}shown=true;const allowed=new Set(items.map(x=>x.href));pins=pins.filter(x=>allowed.has(x));save();drawQuick();if(dialog.open)drawResults()}
function open(from){
  if(document.querySelector('dialog[open]:not(.bw60-dialog)'))return;
  window.BW33Enterprise?.closePanels?.();
  refresh();if(!items.length)return;trigger=from||document.activeElement;search.value='';note.textContent='별을 눌러 이 탭의 빠른 이동에 추가하세요. 최대 6개까지 저장할 수 있어요.';drawResults();if(!dialog.open)dialog.showModal();search.focus()}
find.onclick=()=>open(find);close.onclick=()=>dialog.close();search.addEventListener('input',drawResults);dialog.addEventListener('close',()=>{if(trigger?.isConnected&&!trigger.closest('[hidden]'))trigger.focus();else if(items.length)($('bw33SearchToggle')||find).focus();trigger=null});dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
search.addEventListener('keydown',e=>{const first=results.querySelector('.bw60-result-link');if(e.key==='ArrowDown'&&first&&!e.isComposing){e.preventDefault();first.focus()}if(e.key==='Enter'&&first&&!e.isComposing){e.preventDefault();first.click()}});
results.addEventListener('keydown',e=>{if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;const links=Array.from(results.querySelectorAll('.bw60-result-link'));const i=links.indexOf(e.target);if(i<0)return;e.preventDefault();if(e.key==='ArrowUp'&&i===0)search.focus();else links[Math.max(0,Math.min(links.length-1,i+(e.key==='ArrowDown'?1:-1)))]?.focus()});
window.addEventListener('keydown',e=>{if(!e.isComposing&&(e.ctrlKey||e.metaKey)&&!e.altKey&&e.key.toLowerCase()==='k'&&items.length&&!document.querySelector('dialog[open]:not(.bw60-dialog)')){e.preventDefault();e.stopImmediatePropagation();if(dialog.open)dialog.close();else open(document.activeElement!==document.body?document.activeElement:($('bw33SearchToggle')||find))}},true);
window.addEventListener('click',e=>{const target=e.target;if(!(target instanceof Element))return;if(target.closest('#logoutBtn,#logoutMobile,#logout,#bw58Logout')){pins=[];save()}const searchButton=target.closest('#bw33SearchToggle');if(searchButton&&items.length){e.preventDefault();e.stopImmediatePropagation();open(searchButton);return}const a=target.closest('.bw60-quick-link,.bw60-result-link');if(!a||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;const item=items.find(x=>x.href===a.getAttribute('href'));if(!item){e.preventDefault();return}if(main&&['weekly','enrolled'].includes(item.key)){
    if(dialog.open)dialog.close();
    return;
  }
  if(main){const u=new URL(item.href,location.origin);if(u.pathname==='/staff/'&&u.searchParams.has('page')){const button=Array.from(document.querySelectorAll('#bw33Navigation [data-bw33go]')).find(b=>b.dataset.bw33go===item.key);if(button){e.preventDefault();e.stopImmediatePropagation();if(dialog.open)dialog.close();button.click();return}}}},true);
new MutationObserver(refresh).observe(mount,{childList:true,attributes:true,attributeFilter:['hidden']});
refresh();
})();
