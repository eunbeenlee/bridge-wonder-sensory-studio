/* The workbook in assets/forms is empty. Student data only comes from the
 * authorized tracker or a file explicitly selected for local viewing. */
(function(){
'use strict';
const template='/assets/forms/weekly-v65.xlsx';
const times=['10:00','11:30','13:00','14:30'],ends=['10:50','12:20','13:50','15:20'];
const days=['화','수','목','금','토'],cols='CEGIL',lists='DFHJM',notes=['결석','보강','신규','기타'];
const bands={
  '2027-01-12':['','1-2세'], '2027-01-16':['3-4세','2-3세','','3-4세'],
  '2027-01-19':['7-18m'],'2027-01-20':['3-4세'],'2027-01-23':['2세','3-4세'],'2027-01-30':['2세']
};
const start='2027-01-12',iso=(d,n=0)=>new Date(Date.parse(d+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
const md=d=>Number(d.slice(5,7))+'/'+Number(d.slice(8));
const label=(d,i)=>md(d)+' '+days[i]+'요일';
const row=(d,t)=>(d===4?[9,10,12,13]:[9,11,13,15])[t];
const safe=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const sheet=i=>'xl/worksheets/sheet'+(i+1)+'.xml';
const xml=b=>{
  const s=new TextDecoder().decode(b);
  if(!s||/<!DOCTYPE/i.test(s))throw Error('지원하지 않는 엑셀 문서입니다.');
  const doc=new DOMParser().parseFromString(s,'application/xml');
  if(doc.querySelector('parsererror'))throw Error('엑셀 문서를 읽을 수 없습니다.');
  return doc;
};
const tags=(x,t)=>Array.from(x.getElementsByTagNameNS('*',t));
let library;
async function zip(){
  if(!library)library=new Promise((resolve,reject)=>{
    const s=document.createElement('script');
    s.src='/assets/js/vendor/fflate-0.8.2.js';
    s.onload=()=>window.fflate?resolve(window.fflate):s.onerror();
    s.onerror=()=>{s.remove();library=null;reject(Error('엑셀 도구를 불러오지 못했습니다. 다시 시도해 주세요.'))};
    document.head.append(s);
  });
  return library;
}
function unpack(lib,bytes,external){
  if(bytes.byteLength>2000000)throw Error('2MB 이하의 주간 시간표를 선택하세요.');
  let total=0,count=0;
  return lib.unzipSync(new Uint8Array(bytes),{filter(f){
    if(++count>160||(total+=f.originalSize)>5000000||f.name.includes('..')||f.name.includes('__proto__'))throw Error('엑셀 파일의 구성을 확인하세요.');
    return !external||/^xl\/(sharedStrings|worksheets\/sheet[123])\.xml$/.test(f.name);
  }});
}
async function readBook(file){
  if(!/\.xlsx$/i.test(file.name)||file.size>2000000)throw Error('브릿지원더 주간 시간표 양식(.xlsx, 2MB 이하)을 선택하세요.');
  const lib=await zip(),files=unpack(lib,await file.arrayBuffer(),true);
  const strings=files['xl/sharedStrings.xml']?tags(xml(files['xl/sharedStrings.xml']),'si').map(x=>x.textContent):[];
  return [0,1,2].map(i=>{
    if(!files[sheet(i)])throw Error('3주가 모두 들어 있는 시간표 파일을 선택하세요.');
    const doc=xml(files[sheet(i)]),map={};
    for(const c of tags(doc,'c')){
      const a=c.getAttribute('r'),t=c.getAttribute('t');
      if(!/^[B-M]\d\d?$/.test(a))continue;
      const val=tags(c,'v')[0]?.textContent||'';
      map[a]=t==='s'?(strings[Number(val)]||''):t==='inlineStr'?c.textContent:val;
    }
    if(map.B5!=='평일'||map.K5!=='토요일'||map.B18!=='메모')throw Error('빈 양식과 같은 형식의 파일을 선택하세요.');
    for(const a of cols){
      const raw=map[a+6];
      const date=/^\d{5}(?:\.0+)?$/.test(raw)?iso('1899-12-30',+raw):raw?.slice(0,10);
      if(!/^20\d\d-\d\d-\d\d$/.test(date)||iso(date)!==date)throw Error('6행의 날짜를 확인하세요.');
      map[a+6]=date;
    }
    if(new Date(map.C6+'T00:00:00Z').getUTCDay()!==2||[...cols].some((a,j)=>map[a+6]!==iso(map.C6,j)))throw Error('화요일부터 토요일까지의 날짜를 확인하세요.');
    return map;
  });
}
async function exportBook(maps,valid){
  const [lib,response]=await Promise.all([zip(),fetch(template)]);
  if(!response.ok)throw Error('기본 양식을 불러오지 못했습니다. 다시 시도해 주세요.');
  const files=unpack(lib,await response.arrayBuffer(),false);
  maps.forEach((values,i)=>{
    const doc=xml(files[sheet(i)]);
    const byAddress=new Map(tags(doc,'c').map(c=>[c.getAttribute('r'),c]));
    for(const [id,value] of Object.entries(values)){
      const c=byAddress.get(id);if(!c)throw Error('양식에 '+id+' 칸이 없습니다.');
      const isDate=/^[CEGIL]6$/.test(id);
      const v=doc.createElementNS(c.namespaceURI,'x:v');
      c.replaceChildren();c.setAttribute('t',isDate?'n':'str');
      if(value){
        v.textContent=isDate?String((Date.parse(value+'T00:00:00Z')-Date.UTC(1899,11,30))/86400000):String(value).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'');
        c.append(v);
        if(/^[DFHJM]\d+$/.test(id)||/^[CEGIL](?:7|1[4-8])$/.test(id)){
          const lines=String(value).split('\n').reduce((n,v)=>n+Math.max(1,Math.ceil(v.length/10)),0);
          const tr=c.parentNode;tr.setAttribute('ht',String(Math.min(409,Math.max(Number(tr.getAttribute('ht')),lines*16+2))));
        }
      }
    }
    files[sheet(i)]=lib.strToU8(new XMLSerializer().serializeToString(doc));
  });
  if(!valid())return;
  saveBlob(lib.zipSync(files),'브릿지원더_주간시간표_'+maps[0].C6+'.xlsx');
}
function saveBlob(bytes,filename){
  const url=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  const link=document.createElement('a');link.href=url;link.download=filename;
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function create(){
  const drafts=new Map();
  let base=start,week=0,day=0,preview=null,importWeek=0,currentFile='',busy=false;
  const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date());
  const reset=()=>{
    base=start;week=Math.max(0,Math.min(2,Math.floor((Date.parse(today)-Date.parse(start))/604800000)));
    if(today>iso(start,18)){base=iso(today,-((new Date(today+'T00:00:00Z').getUTCDay()+5)%7));week=0}
  };
  reset();
  function mount(root,ctx){
    busy=false;
    const records=(ctx.data?.records||[]).filter(x=>['예약 확정','참석'].includes(x.v[10]));
    const name=r=>{
      const age=ctx.age(r.v[1],r.v[7])||r.v[6];
      return r.v[0]+(age?' '+String(age).replace(/^(\d+)(?:개월|m)?$/i,'$1m'):'');
    };
    const at=(d,t)=>records.filter(r=>r.v[7]===d&&r.v[9]===t);
    const maps=()=>[0,1,2].map(i=>{
      const t=iso(base,7*i),m={B2:'브릿지원더  '+t.slice(0,4)+'년 '+md(t)+' ~ '+md(iso(t,4))+' 체험수업 시간표'};
      days.forEach((_,d)=>{
        const dt=iso(t,d),a=cols[d];m[a+6]=dt;
        m[a+7]='원장';m[a+8]='출근 및 준비';
        if(d===4)m[a+11]='수업 준비';
        else{
          m[a+10]=m[a+14]='수업 준비';m[a+12]='교실 전체 소독 및 환기';
          m[a+17]=d%2?'학부모 상담 및 피드백':'등하원 관리 및 정리';
        }
        times.forEach((time,j)=>{m[a+row(d,j)]=bands[dt]?.[j]||'';m[lists[d]+row(d,j)]=at(dt,time).map(name).join('\n')});
      });
      return Object.assign(m,drafts.get(t));
    });
    const q=s=>root.querySelector(s);
    function render(){
      if(!ctx.valid())return;
      const sheets=preview||maps(),i=preview?importWeek:week,first=sheets[i].C6;
      const observed=preview?'엑셀 미리보기 · '+safe(currentFile):ctx.pending?'예약을 불러오는 중입니다…':ctx.message?safe(ctx.message):'학생 관리 시트 · '+safe(ctx.data.at||'최근 조회')+' 기준';
      const actions=preview?'<button type="button" class="t63-add" data-live>시트 시간표로 돌아가기</button>':
        '<button type="button" class="t63-light" data-reload '+(ctx.pending?'disabled':'')+'>새로고침</button>'+
        (ctx.edit&&ctx.data?'<button type="button" class="t63-light" data-notes>반·메모 작성</button>':'')+
        '<button type="button" class="t63-add" data-export '+(!ctx.data?'disabled':'')+'>3주 엑셀 받기</button>';
      const fileOnly='<p class="w65-notice">이 파일의 반과 명단을 보고 있습니다. 파일은 이 화면에서만 열리며 예약에는 반영되지 않습니다.</p>';
      const dates=days.map((_,d)=>iso(first,d));
      const extras=preview?[]:records.filter(r=>r.v[7]>=base&&r.v[7]<=iso(base,18)&&(![2,3,4,5,6].includes(new Date(r.v[7]+'T00:00:00Z').getUTCDay())||!times.includes(r.v[9])));
      const grid=days.map((weekday,d)=>{
        const a=cols[d],b=lists[d],dt=dates[d],sat=d===4;
        const procedural=(r,t)=>'<div class="w65-prep"><time>'+t+'</time> '+safe(sheets[i][a+r]||'')+'</div>';
        const parts=times.map((time,j)=>{
          const k=row(d,j),age=sheets[i][a+k],kids=at(dt,time);
          const text=(sheets[i][b+k]||'').trim(),size=preview?text.split('\n').filter(Boolean).length:kids.length;
          const badge=!ctx.data&&!preview?'—':size+'/4'+(size>4?' 초과':size===4?' 마감':'');
          const list=preview?safe(text):kids.map(r=>'<button type="button" data-person="'+Number(r.row)+'">'+safe(name(r))+'</button>').join('');
          const add=ctx.edit&&ctx.data&&!preview&&size<4?'<button type="button" class="w65-plus" data-add="'+d+','+j+'" aria-label="'+label(dt,d)+' '+time+' 학생 추가">＋ 추가</button>':'';
          return '<section class="w65-slot" data-full="'+(size>=4)+'"><div><time>'+time+'–'+ends[j]+'</time><b>'+badge+'</b></div>'+
            (age?'<strong>'+safe(age)+'</strong>':'')+'<div class="w65-roster">'+(list||(!add?'—':''))+'</div>'+add+'</section>';
        });
        let detail=procedural(8,'9:30')+parts[0];
        if(sat)detail+=parts[1]+procedural(11,'12:00–12:50')+parts[2]+parts[3]+notes.map((s,k)=>'<div class="w65-prep">'+s+' '+safe(sheets[i]['L'+(14+k)]||'')+'</div>').join('');
        else detail+=procedural(10,'10:50–11:20')+parts[1]+procedural(12,'12:20–13:00')+parts[2]+procedural(14,'13:50–14:30')+parts[3]+procedural(16,'15:20–16:00')+procedural(17,'16:00');
        return '<article data-day="'+d+'" class="'+(d===day?'selected':'')+'"><h3>'+label(dt,d)+' <small>'+safe(sheets[i][a+7]||'')+'</small></h3>'+detail+'<div class="w65-prep">메모 '+safe(sheets[i][a+18]||'')+'</div></article>';
      }).join('');
      root.innerHTML='<section class="w65"><div class="t63-head"><div><h2>주간 시간표</h2><span class="t63-info" role="status">'+observed+'</span></div><div class="t63-actions">'+actions+'</div></div>'+
        '<div class="w65-toolbar"><div class="w65-dates">'+sheets.map((s,k)=>'<button type="button" data-week="'+k+'" aria-pressed="'+(i===k)+'">'+md(s.C6)+' – '+md(s.L6)+'</button>').join('')+'</div>'+
        (preview?'':'<label>시작 주 <input type="date" min="2000-01-04" max="2099-12-01" value="'+base+'" aria-label="시간표 시작 주"></label>')+
        '<div class="w65-files"><a download="브릿지원더_3주_빈양식.xlsx" href="'+template+'">빈 양식</a><button type="button" data-import-week>엑셀 불러오기</button><input hidden type="file" accept=".xlsx" aria-label="엑셀 시간표 선택"></div></div>'+
        '<p role="status" data-file-message></p>'+
        (preview?fileOnly:'<p class="t63-info">'+(ctx.data?'예약 확정·참석만 표시합니다. 이름을 누르면 학생 정보가 열립니다. ':'')+'<button type="button" data-all>대기·미정 포함 전체 일정 ›</button></p>')+
        (extras.length?'<p class="w65-notice">선택한 3주 중 양식 밖 시간대 '+extras.length+'건은 전체 일정에서 확인하세요. 엑셀에도 포함되지 않습니다.</p>':'')+
        '<div class="w65-days">'+days.map((s,k)=>'<button type="button" data-daypick="'+k+'" aria-pressed="'+(day===k)+'">'+md(dates[k])+'<br>'+s+'</button>').join('')+'</div>'+
        '<div class="w65-grid">'+grid+'</div><p class="w65-notice">토요일 12:00~12:20은 11:30 수업과 다음 수업 준비 시간이 겹칩니다.</p></section>';
      const on=(s,fn)=>root.querySelectorAll(s).forEach(el=>el.onclick=()=>{if(!busy&&ctx.valid())fn(el)});
      on('[data-week]',e=>{if(preview)importWeek=+e.dataset.week;else week=+e.dataset.week;render()});
      on('[data-daypick]',e=>{day=+e.dataset.daypick;render()});
      on('[data-add]',e=>{const [d,j]=e.dataset.add.split(',').map(Number);day=d;ctx.open(null,{date:dates[d],time:times[j]})});
      on('[data-person]',e=>ctx.open(records.find(r=>r.row===+e.dataset.person)));
      on('[data-live]',()=>{preview=null;currentFile='';render()});
      on('[data-all]',ctx.all);on('[data-reload]',ctx.reload);
      const date=q('input[type=date]');
      if(date)date.onchange=()=>{
        if(!date.value||!date.validity.valid||busy){date.value=base;return}
        base=iso(date.value,-((new Date(date.value+'T00:00:00Z').getUTCDay()+5)%7));week=day=0;render();
      };
      async function work(fn){
        const message=q('[data-file-message]');busy=true;message.textContent='엑셀 파일을 처리하고 있습니다…';
        try{await fn();message.textContent=''}catch(err){message.textContent='엑셀 처리 실패 · '+(err.message||'파일 형식을 확인하세요.')}
        finally{busy=false}
      }
      const picker=q('input[type=file]');
      q('.w65-files a').onclick=e=>{
        e.preventDefault();
        if(!busy)work(async()=>{
          const response=await fetch(template);
          if(!response.ok)throw Error('기본 양식을 불러오지 못했습니다.');
          const bytes=await response.arrayBuffer();
          if(ctx.valid())saveBlob(bytes,'브릿지원더_3주_빈양식.xlsx');
        })
      };
      on('[data-import-week]',()=>picker.click());
      picker.onchange=()=>work(async()=>{
        const f=picker.files[0];picker.value='';if(!f)return;
        const result=await readBook(f);
        if(ctx.valid()){preview=result;currentFile=f.name;importWeek=day=0;render()}
      });
      // Notes and bands belong to the Excel file. Never send them as tracker records.
      on('[data-notes]',()=>{
        const modal=document.createElement('dialog');
        modal.className='w65-editor t63-editor';modal.setAttribute('aria-label','반·메모 작성');
        const cells=sheets[i],field=(id,title,multi=false)=>{
          const attrs=' name="'+id+'" maxlength="'+(multi?120:25)+'"';
          return '<label>'+title+(multi?'<textarea'+attrs+'>'+safe(cells[id])+'</textarea>':'<input'+attrs+' value="'+safe(cells[id])+'">')+'</label>';
        };
        modal.innerHTML='<form autocomplete="off"><div class="t63-head"><h2>반·메모 작성</h2><button class="t63-light" type="button" data-cancel>닫기</button></div>'+
          '<p class="t63-info">'+md(first)+' – '+md(dates[4])+'의 내용을 작성하세요. 엑셀 파일에만 저장됩니다.</p>'+
          days.map((_,d)=>'<details '+(d===day?'open':'')+'><summary>'+label(dates[d],d)+'</summary><div class="w65-fields">'+
            field(cols[d]+7,'담당')+times.map((t,j)=>field(cols[d]+row(d,j),t+' 반')).join('')+field(cols[d]+18,'메모',true)+'</div></details>').join('')+
          '<fieldset><legend>이번 주 변동 사항</legend><div class="w65-fields">'+notes.map((s,k)=>field('L'+(14+k),s,true)).join('')+'</div></fieldset>'+
          '<div class="t63-bottom"><span role="status"></span><button class="t63-add" type="submit">작성한 내용으로 엑셀 받기</button></div></form>';
        root.append(modal);
        const form=modal.querySelector('form'),msg=modal.querySelector('[role=status]'),submit=form.querySelector('[type=submit]');
        let dirty=false;
        const close=()=>{modal.close();modal.remove();window.BW57Workspace?.clearGuard()};
        const cancel=()=>{if(!busy&&(!dirty||confirm('작성한 메모를 저장하지 않고 닫을까요?')))close()};
        modal.oncancel=e=>{e.preventDefault();cancel()};
        modal.querySelector('[data-cancel]').onclick=cancel;
        form.oninput=()=>{dirty=true};
        window.BW57Workspace?.setGuard(()=>busy||dirty?'엑셀에 저장하지 않은 메모가 있습니다. 이동할까요?':'');
        form.onsubmit=async e=>{
          e.preventDefault();if(busy)return;
          const values=Object.fromEntries(new FormData(form));
          const output=sheets.map((m,n)=>n===i?{...m,...values}:m);
          busy=true;submit.disabled=true;msg.textContent='엑셀을 준비하고 있습니다…';
          try{
            await exportBook(output,ctx.valid);
            if(!ctx.valid())return;
            drafts.set(first,values);close();render();
          }catch(err){msg.textContent=err.message}finally{submit.disabled=false;busy=false}
        };
        modal.showModal();
      });
      on('[data-export]',()=>work(()=>exportBook(maps(),ctx.valid)));
    }
    render();
  }
  return {mount};
}
window.BWWeekly=Object.freeze({create});
})();
