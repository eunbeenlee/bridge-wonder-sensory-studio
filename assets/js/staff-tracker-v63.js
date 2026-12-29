/* Student tracker lives in the authenticated page only. No browser persistence. */
(function(){
  'use strict';
  const fields=['학생 이름','생년월일','최초 문의일','유입경로','보호자 이름','전화번호','상담 시 나이','체험 날짜','체험 요일','체험 시간','체험 상태','정규 등록','다음 연락일','문의 수단','정규반','상담 메모'];
  const channels=['당근 ID','인스타그램 ID','웹사이트','네이버 ID','카카오톡 ID','이메일','홈페이지 접수번호','학생번호'];
  const channelMax=[80,80,500,80,80,180,80,40];
  const emptyChannels=()=>Array(8).fill('');
  const types={1:'date',2:'date',5:'tel',7:'date',9:'time',12:'date'};
  const limits=[60,10,10,80,60,24,40,10,4,5,40,40,10,60,90,1000];
  const trial=['신청','일정 조율','대기','예약 확정','참석','결석','취소','보류'];
  const enrolled=['미정','상담 중','등록','미등록','보류'];
  const contact=['홈페이지 상담','전화','문자','네이버 예약','네이버 톡톡','인스타그램 DM','당근 채팅','카카오톡','방문','기타'];
  const date=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date());
  const unique=list=>Array.from(new Set(list.filter(Boolean)));
  const norm=s=>String(s||'').toLowerCase().replace(/[\s()-]/g,'');
  const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const options=(items,current='',label='선택 안 함')=>'<option value="">'+label+'</option>'+unique([...items,current]).map(x=>'<option '+(x===current?'selected':'')+' value="'+safe(x)+'">'+safe(x)+'</option>').join('');
  const monthAge=(b,t)=>{
    if(!b||!t||b>t)return '';
    const [y,m,d]=b.split('-').map(Number),[yy,mm,dd]=t.split('-').map(Number);
    const age=(yy-y)*12+mm-m-Number(dd<Math.min(d,new Date(Date.UTC(yy,mm,0)).getUTCDate()));
    return Number.isInteger(age)?age+'개월':'';
  };
  const day=d=>d?'일월화수목금토'[new Date(d+'T00:00:00Z').getUTCDay()]||'':'';
  const due=(v,today=date())=>v[12]&&v[12]<=today;
  const counts=records=>[records.length,...[[10,'예약 확정'],[10,'참석'],[11,'등록']].map(([n,x])=>records.filter(r=>r.v[n]===x).length)];
  const smallDate=d=>d?d.slice(5).replace('-','.'):'';
  const phoneKey=phone=>String(phone||'').replace(/\D/g,'').replace(/^8210(?=\d{8}$)/,'010');
  const slotKey=v=>v[7]?v[7]+' '+(v[9]||'시간 미정'):'일정 미정';
  const slotLabel=v=>v[7]?v[7]+' ('+day(v[7])+') '+(v[9]||'시간 미정'):'일정 미정';
  const ageLabel=v=>/^\d+$/.test(v)?v+'개월':v||'나이 미입력';
  const capacity=4;
  function intake(lead,sources){
    const d=/^(20\d\d)[.\/-]\s*(\d{1,2})[.\/-]\s*(\d{1,2})/.exec(lead.at);
    const tags=/^\[보호자:([^\]]+)\]\[희망횟수:[^\]]+\](?:\[유입경로:([^\]]+)\])?/.exec(String(lead.note||'').trim());
    const source=tags?.[2];
    return {
      0:lead.child||'', 1:'', 2:d?d[1]+'-'+d[2].padStart(2,'0')+'-'+d[3].padStart(2,'0'):'',
      3:sources.includes(source)?source:(sources.includes('미확인')?'미확인':''),
      4:tags?.[1]||lead.guardian||'', 5:lead.phone||'', 6:lead.months?ageLabel(String(lead.months)):'',
      13:'홈페이지 상담'
    };
  }
  async function mount(root,ctx){
    root.innerHTML='<div class="bw63"><div class="t63-tabs" role="group" aria-label="학생 관리 보기">'+
      (ctx.edit?'<button type="button" class="t68-register" data-view="5">＋ 학생 직접 등록</button>':'')+
      [['학생 관리',0],['정규생 DB',2],...(window.BWWeekly?[['주간 시간표',4]]:[]),['체험 일정',3],['유입 현황',1]].map(([x,i])=>'<button type="button" data-view="'+i+'">'+x+'</button>').join('')+
      '</div><div class="t63-body"></div></div>';
    const wrap=root.querySelector('.bw63'),body=wrap.querySelector('.t63-body'),$=s=>body.querySelector(s);
    // Choose once. Rotation and the on-screen keyboard must not reset an edit.
    const compact=Boolean(window.matchMedia?.('(max-width: 760px)')?.matches);
    let planner=null,tableMode=!compact,visible=[],load=null,roster=null,rosterAt=0;
    const getData=()=>load||(load=ctx.call('staff63StudentList',ctx.token).finally(()=>{load=null}));
    const record=id=>data?.records.find(r=>r.row===Number(id));
    const supportsContacts=()=>data?.contactFields?.join('|')===channels.join('|');
    const drawEnroll=r=>ctx.edit?'<button type="button" class="t66-enroll" data-enroll="'+Number(r.row)+'" aria-label="'+safe(r.v[0])+' 정규생 DB 열기">'+(r.contacts?.[7]?'등록 정보':'정규 등록')+'</button>':'';
    function contactFields(values,disabled=false,db=false){
      const examples=['닉네임 또는 ID','@아이디','https://','네이버 ID','카카오톡 ID','name@example.com','상담 접수번호','등록 후 자동 연결'];
      return '<fieldset class="t66-channels" '+(disabled?'disabled':'')+'><legend>연락 채널</legend><div class="t63-grid">'+
        channels.map((name,i)=>db&&[5,7].includes(i)?'':'<label>'+name+'<input name="channel'+i+'" type="'+(i===5?'email':'text')+'" value="'+safe(values[i])+'" maxlength="'+channelMax[i]+'" placeholder="'+examples[i]+'" '+(i===7?'readonly':'')+'></label>').join('')+'</div></fieldset>';
    }
    function readContacts(form,prior=emptyChannels()){
      return channels.map((_,i)=>form.elements.namedItem('channel'+i)?.value.trim()??prior[i]);
    }
    function validateContacts(a){
      if(a[1]&&!/^@?[a-z0-9._]{1,30}$/i.test(a[1]))throw Error('인스타그램은 주소 대신 ID를 입력하세요.');
      if(a[2]){
        if(!/^[a-z][a-z\d+.-]*:/i.test(a[2]))a[2]='https://'+a[2];
        let url;try{url=new URL(a[2])}catch(_){}
        if(!url||!/^https?:\/\//i.test(a[2])||!url.hostname.includes('.')||url.username||url.password||/\s/.test(a[2])||a[2].length>500)throw Error('웹사이트 주소를 확인하세요. 예) https://example.com');
      }
      return a;
    }
    const contactsAPI={fields:contactFields,read:readContacts,validate:validateContacts,blank:emptyChannels};
    let active=-1,ticket=0,data=ctx.initialTable||null,filter={sort:"시트 순서"},take=30,month='',pendingLead=ctx.edit&&ctx.inquiries?ctx.lead:null;
    let receipt=ctx.prefillReceipt;
    const current=n=>ctx.isCurrent()&&wrap.isConnected&&n===ticket;
    function pick(index){
      active=index;ctx.changeView?.(index);
      wrap.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.view===index)));
    }
    async function show(index,prefill,force=false,{focusId='',promote=false,skipTracker=false}={}){
      if(index===5&&!ctx.edit)return;
      if(!force&&active===index&&!prefill&&(index===5?$('#bw37StudentEditor:not([hidden])'):index===2?$('#bw37StudentRows'):data))return;
      if(inline?.saving)return;
      if(active!==-1&&window.BW57Workspace?.confirmLeave()===false)return;
      window.BW57Workspace?.clearGuard();
      inline=null;
      if(force){roster=null;data=null}
      const n=++ticket;
      pick(index);
      body.innerHTML='<p class="t63-info" role="status">자료를 불러오는 중입니다.</p>';
      try {
        if(index===5){
          // The student register remains usable while the intake tab is loading.
          if(!window.BW37Academic)await ctx.loadAcademic();
          if(!current(n))return;
          await window.BW37Academic.renderStudents(body,{...ctx,direct:true,contactsAPI,
            tracker:supportsContacts()?data:null,
            readTable:async()=>{
              const fresh=data||await getData();
              if(!current(n))return null;
              data=fresh;
              return supportsContacts()?data:null;
            },
            changed:fresh=>{data=fresh;roster=null},
            readBack:fresh=>{roster=fresh;rosterAt=Date.now()},
            openDB:(focusId,promote)=>show(2,null,false,{focusId,promote,skipTracker:true}),another:()=>show(5,null,true),
            isCurrent:()=>current(n)});
          return;
        }
        if(index===2){
          const reuse=roster&&Date.now()-rosterAt<30000;
          // Fetch the class register and the intake tab independently. Don't hold the
          // entire register behind a slow sheet or silently substitute another book.
          const pending=!data&&!skipTracker&&ctx.loadAcademic&&ctx.edit?getData().then(fresh=>{
            if(!current(n))return null;
            if(!Array.isArray(fresh?.records)||fresh.contactFields?.join('|')!==channels.join('|'))return null;
            data=fresh;
            return fresh;
          }).catch(e=>{
            if(current(n)&&/로그인이 필요|시간이 만료|권한이 중지/.test(e.message))ctx.expired();
            return null;
          }):null;
          const [_,students]=await Promise.all([
            window.BW37Academic?null:ctx.loadAcademic?.(),
            ctx.loadAcademic?(reuse?roster:ctx.call('staff37ListStudents',ctx.token)):null,
            receipt?pending:null
          ]);
          if(!current(n))return;
          if(students&&!reuse){roster=students;rosterAt=Date.now()}
          await window.BW37Academic.renderStudents(body,{...ctx,direct:false,roster,focusId,promote,prefillReceipt:receipt,fromTracker:prefill,
            tracker:supportsContacts()?data:null,pendingTable:data?null:pending,contactsAPI,changed:fresh=>{data=fresh;rosterAt=Date.now()},
            reload:()=>show(2,null,true),back:()=>show(0),isCurrent:()=>current(n)});
          if(!current(n))return;
          receipt='';
          return;
        }
        if(index===4&&window.BWWeekly){
          if(!planner)planner=window.BWWeekly.create();
          const display=(message='',pending=false)=>planner.mount(body,{
            data,message,pending,edit:ctx.edit,valid:()=>current(n),
            open:(r,slot)=>editor(r,null,slot),reload:()=>{data=null;show(4)},all:()=>show(3),age:monthAge
          });
          if(!data){
            display('',true);
            try{
              const fresh=await getData();
              if(!current(n))return;
              if(!Array.isArray(fresh?.records))throw Error('학생 관리 시트의 형식을 확인하세요.');
              data=fresh;
            }catch(e){
              if(!current(n))return;
              if(/로그인이 필요|시간이 만료|권한이 중지/.test(e.message))return ctx.expired();
              display('시트 조회 실패 · '+e.message);return;
            }
          }
          display();return;
        }
        if(!data){const fresh=await getData();if(!current(n))return;data=fresh;}
        if(!current(n))return;
        render();
        if(index===0&&pendingLead){
          const lead=pendingLead;pendingLead=null;
          editor(null,lead);
        }
      }catch(e){
        if(!current(n))return;
        if(/로그인이 필요|시간이 만료|권한이 중지/.test(e.message))return ctx.expired();
        if(index!==2&&/시트 연결 설정|시트에 접근하지 못했습니다/.test(e.message)){
          data=null;
          if(index===0){
            await show(2,null,false,{skipTracker:true});
            if(!ctx.isCurrent()||active!==2||!wrap.isConnected)return;
            const notice=document.createElement('p');notice.className='t63-box';notice.setAttribute('role','status');
            notice.textContent='학생 관리 시트를 열 수 없어 기존 수강생과 반 배정 내역을 표시합니다. 학생 관리 탭에서 다시 시도할 수 있습니다. ';
            if(ctx.owner)notice.append(e.message);
            body.prepend(notice);
          }else{
            if(index===3){
              body.innerHTML='<section class="t63-box"><p>체험 일정은 학생 관리 시트가 연결되면 볼 수 있어요.</p><button class="t63-light" type="button">다시 시도</button></section>';
              $('button').onclick=()=>show(index);
              return;
            }
            body.innerHTML='<section class="t63-box"><h3>유입경로별 현황</h3><p class="t63-info">학생 관리 시트 연결 후 체험 예약·참석·정규 등록 인원이 표시됩니다.</p>'+
              (ctx.owner?'<a href="/staff/integration/#traffic-days">웹사이트 방문 통계 보기 ↗</a>':'')+'<div data-incoming></div></section>';
            if(ctx.inquiries){
              const leads=await ctx.call('staffListInquiries',ctx.token).catch(()=>null);
              if(!current(n)||!Array.isArray(leads))return;
              const totals=new Map();
              for(const x of leads){
                const channel=/\[유입경로:([^\]]+)\]/.exec(x.note)?.[1]||'미입력';
                totals.set(channel,(totals.get(channel)||0)+1);
              }
              $('[data-incoming]').innerHTML='<div class="t63-head"><h3>최근 홈페이지 상담 '+leads.length+'건</h3></div><p class="t63-info">최근 접수 최대 250건을 기준으로 집계합니다. 같은 학생이 여러 번 문의할 수 있습니다.</p>'+
                '<table><thead><tr><th>처음 알게 된 경로</th><th>문의 건수</th></tr></thead><tbody>'+
                [...totals].sort((a,b)=>b[1]-a[1]).map(([s,c])=>'<tr><th>'+safe(s)+'</th><td>'+c+'</td></tr>').join('')+'</tbody></table>';
            }
          }
          return;
        }
        body.innerHTML='<section class="t63-box" role="alert"><h3>자료를 불러오지 못했습니다</h3><p>'+safe(e.message)+'</p><button type="button" class="btn btn-outline">다시 시도</button></section>';
        data=null;$('button').onclick=()=>show(index);
      }
    }
    const statFilters=[{}, {trial:'예약 확정'},{trial:'참석'},{reg:'등록'},{time:'연락 예정·지연'}];
    const facets=['source','trial','reg','time','network'];
    function applyFilters(f){
      filter=f?{sort:filter.sort,...f}:{sort:'시트 순서'};take=30;pick(0);render();
    }
    const category=v=>data.sources.includes(v[3])?v[3]:'경로 미입력 등';
    function render(){
      const a=data.records,metrics=counts(a),today=date(),follow=a.filter(r=>due(r.v,today)).length;
      body.innerHTML='<div class="t63-head"><div><h2>'+({0:'학생 관리표',1:'유입경로별 현황',3:'날짜별 체험 일정'})[active]+'</h2><span class="t63-info">최근 조회 '+safe(data.at)+' 기준</span></div>'+
        '<div class="t63-actions"><button type="button" class="t63-light" data-refresh>운영 시트 새로고침</button>'+
        (ctx.edit?'<button type="button" class="t63-add" data-new>＋ 학생 추가</button>':'')+'</div></div>'+
        '<div class="t63-cards">'+['전체 학생','예약 확정','체험 참석','정규 등록','오늘까지 연락'].map((s,i)=>'<button type="button" data-stat="'+i+'"><span>'+s+'</span><strong>'+(i===4?follow:metrics[i])+'<small>명</small></strong></button>').join('')+'</div><section class="t63-box" id="t63-main"></section>';
      $('[data-refresh]').onclick=()=>show(active,null,true);
      if(ctx.edit)$('[data-new]').onclick=()=>editor();
      body.querySelectorAll('[data-stat]').forEach(b=>b.onclick=()=>{
        const index=Number(b.dataset.stat);
        applyFilters(statFilters[index]);
        $('[data-stat="'+index+'"]').focus({preventScroll:true});
      });
      if(active===1)summary();else if(active===3)schedule();else list();
    }
    function schedule(){
      const groups=new Map();
      for(const r of data.records){
        const key=slotKey(r.v);
        if(!groups.has(key))groups.set(key,[]);
        groups.get(key).push(r);
      }
      const today=date(),slots=[...groups.keys()].sort();
      const past=slots.filter(k=>k.slice(0,10)<today);
      const future=slots.filter(k=>k.slice(0,10)>=today);
      const row=k=>{
        const records=groups.get(k),v=records[0].v;
        const pending=records.filter(r=>['신청','대기','일정 조율'].includes(r.v[10])).length;
        const [all,confirmed,attended]=counts(records);
        const reserved=v[7]&&v[9]?confirmed+'/'+capacity:confirmed;
        const warning=v[7]&&v[9]&&confirmed>=capacity;
        return '<button type="button" class="t63-slot" data-slot="'+safe(k)+'"><strong>'+safe(slotLabel(v))+'</strong>'+
          '<span>조율·대기·신청 '+pending+'</span><span class="'+(warning?'t63-warn':'')+'">확정 '+reserved+
          (warning?(confirmed>capacity?' · 초과':' · 마감'):'')+'</span><span>참석 '+attended+'</span><b>전체 '+all+'명 ›</b></button>';
      };
      $('#t63-main').innerHTML='<h3>오늘 이후와 일정 미정</h3><p class="t63-info">시간별 확정 인원은 학생 관리 시트의 예약 확정 건만 셉니다. 날짜를 눌러 전체 명단과 취소 내역을 확인하세요.</p>'+
        (future.map(row).join('')||'<p class="t63-info">예정된 체험이 없습니다.</p>')+
        (past.length?'<details class="t63-past"><summary>지난 일정 '+past.length+'개</summary>'+past.reverse().map(row).join('')+'</details>':'');
      body.querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>applyFilters({slot:b.dataset.slot,sort:'이름순'}));
    }
    function summary(){
      const months=unique(data.records.map(r=>r.v[2].slice(0,7))).filter(v=>/^\d{4}-\d\d$/.test(v)).sort().reverse();
      if(!months.includes(month))month='';
      const rows=data.summary||[];
      const consistent=rows.length===19&&rows.every((r,i)=>{
        const records=i===18?data.records:data.records.filter(x=>category(x.v)===r[0]);
        return counts(records).every((x,i)=>x===r[i+1]);
      });
      const period=month?data.records.filter(x=>x.v[2].startsWith(month)):data.records;
      const sourceRows=(!month&&consistent?rows.slice(0,-1):[...data.sources,'경로 미입력 등'].map(name=>
        [name,...counts(period.filter(x=>category(x.v)===name))])).sort((a,b)=>b[1]-a[1]);
      const total=['합계',...counts(period)];
      const tr=(r,all=false)=>'<tr><th scope="row"><button type="button" data-channel="'+safe(all?'':r[0])+'">'+safe(r[0])+'</button></th>'+
        r.slice(1).map((n,i)=>'<td><button type="button" data-channel="'+safe(all?'':r[0])+'" data-group="'+i+'" aria-label="'+safe(r[0])+' '+['전체','예약 확정','참석','등록'][i]+' '+safe(n)+'명">'+safe(n)+'</button></td>').join('')+
        '<td>'+(r[1]?Math.round(100*r[4]/r[1])+'%':'—')+'</td></tr>';
      $('#t63-main').innerHTML='<div class="t63-head"><div><h3>처음 알게 된 경로</h3><p class="t63-info">경로나 인원수를 누르면 명단이 열립니다. 등록률은 전체 학생 중 등록한 비율입니다.</p></div>'+
        (ctx.owner?'<a href="/staff/integration/#traffic-days">웹사이트 방문 통계 ↗</a>':'')+'</div>'+
        '<div class="t63-head"><label>최초 문의 월 <select data-month>'+options(months,month,'전체 기간')+'</select></label><strong>대상 '+period.length+'명</strong></div>'+
        (!consistent?'<p class="t63-warn" role="alert">시트 집계가 달라 명단에서 다시 계산했습니다. 유입 현황 수식을 확인하세요.</p>':'')+
        '<div class="t63-scroll" tabindex="0" role="region" aria-label="유입경로별 전환 내역"><table><thead><tr><th>유입경로</th><th>전체</th><th>예약 확정</th><th>참석</th><th>등록</th><th>등록률</th></tr></thead><tbody>'+
        sourceRows.map(r=>tr(r)).join('')+'</tbody><tfoot>'+tr(total,true)+'</tfoot></table></div>'+
        '<p class="t63-info">예약 확정과 참석은 현재 체험 상태를 기준으로 각각 집계합니다. 문의 수단과 웹사이트 방문 수는 이 표에 포함되지 않습니다.</p>';
      $('[data-month]').onchange=e=>{month=e.target.value;summary();$('[data-month]').focus()};
      body.querySelectorAll('[data-channel]').forEach(b=>b.onclick=()=>{
        applyFilters({month,source:b.dataset.channel,...[{}, {trial:'예약 확정'},{trial:'참석'},{reg:'등록'}][Number(b.dataset.group||0)]});
      });
    }
    function list(){
      const choices=(i,labels)=>unique([...labels,...data.records.map(x=>x.v[i])]);
      const select=(id,items,label)=>'<select aria-label="'+label+'" data-filter="'+id+'">'+options(items,filter[id],label)+'</select>';
      const context=filter.slot?'체험 일정 · '+filter.slot:filter.month?'최초 문의 · '+filter.month:'';
      $('#t63-main').innerHTML=(context?'<div class="t63-head"><strong>'+safe(context)+'</strong><button type="button" class="t63-light" data-back>← '+(filter.slot?'체험 일정':'유입 현황')+'</button></div>':'')+
        '<div class="t63-filter"><input type="search" aria-label="학생, 보호자, 전화번호, 정규반, 채널 ID 검색" placeholder="이름, 전화번호, 채널 ID, 정규반" value="'+safe(filter.q)+'" data-filter="q">'+
        '<button class="t63-light" data-tune type="button" aria-expanded="false" aria-describedby="t63-selected">필터</button>'+
        select('source',[...data.sources,'경로 미입력 등'],'모든 유입경로')+
        select('trial',choices(10,trial),'모든 체험 상태')+select('reg',choices(11,enrolled),'정규 등록 전체')+
        select('time',['연락 예정·지연','오늘 체험','예정된 체험'],'모든 일정')+
        select('network',channels,'연락 채널 전체')+
        '<span id="t63-selected"></span><button type="button" data-clear>초기화</button></div>'+
        '<div class="t63-head"><strong data-result role="status"></strong><div class="t63-actions t66-switch"><button type="button" data-layout="grid">표</button><button type="button" data-layout="card">카드</button><select aria-label="정렬 순서" data-filter="sort">'+
        options(['체험일순','연락일순','이름순','시트 순서'],filter.sort,'최근 문의순')+'</select>'+
        '<button type="button" data-xlsx class="t63-light">엑셀 저장</button><a class="t66-blank" download="브릿지원더_학생관리표.xlsx" href="/assets/forms/students-v66.xlsx">빈 양식</a></div></div><div data-rows></div>';
      body.querySelectorAll('[data-layout]').forEach(b=>b.onclick=()=>{tableMode=b.dataset.layout==='grid';draw()});
      $('[data-xlsx]').onclick=async e=>{
        const button=e.currentTarget,n=ticket;
        if(!visible.length||!confirm('현재 검색 결과 '+visible.length+'명의 연락처와 메모가 포함됩니다. 업무용 기기에 엑셀 파일을 저장할까요?'))return;
        const selected=visible.slice(),sources=data.sources.slice();
        button.disabled=true;button.textContent='준비 중…';
        try{
          if(!window.BW66Excel)await new Promise((resolve,reject)=>{
            const el=document.createElement('script');el.src='/assets/js/staff-excel-v66.js?v=66';
            el.onload=resolve;el.onerror=()=>reject(Error('엑셀 도구를 다시 불러와 주세요.'));document.head.append(el);
          });
          if(current(n))await window.BW66Excel(selected,sources,()=>current(n));
        }catch(err){if(current(n))ctx.toast(err.message,true)}
        finally{button.disabled=false;button.textContent='엑셀 저장'}
      };
      const adjust=$('[data-tune]'),tools=$('.t63-filter');
      function showFilters(open){
        tools.classList.toggle('t66-open',open);
        adjust.setAttribute('aria-expanded',String(open));adjust.textContent=open?'접기':'필터';
      }
      showFilters(!compact&&facets.some(k=>filter[k]));
      adjust.onclick=()=>showFilters(!tools.classList.contains('t66-open'));
      $('[data-clear]').onclick=()=>{
        const restore=document.activeElement?.matches(':focus-visible');
        applyFilters();
        if(restore)$('[data-filter="q"]').focus({preventScroll:true});
      };
      if($('[data-back]'))$('[data-back]').onclick=()=>show(filter.slot?3:1);
      body.querySelectorAll('[data-filter]').forEach(el=>el.addEventListener(el.tagName==='INPUT'?'input':'change',()=>{filter[el.dataset.filter]=el.value;take=30;draw()}));
      draw();
    }
    function draw(){
      const q=norm(filter.q),today=date(),order={'체험일순':7,'연락일순':12,'이름순':0}[filter.sort];
      const rows=data.records.filter(({v,contacts=[]})=>
        (!filter.slot||slotKey(v)===filter.slot)&&(!filter.month||v[2].startsWith(filter.month))&&
        (!q||[v[0],v[4],v[5],v[14],...contacts].some(x=>norm(x).includes(q)))&&(!filter.network||contacts[channels.indexOf(filter.network)])&&(!filter.source||category(v)===filter.source)&&
        (!filter.trial||filter.trial===v[10])&&(!filter.reg||filter.reg===v[11])&&
        (!filter.time||(filter.time==='연락 예정·지연'?due(v,today):filter.time==='오늘 체험'?v[7]===today&&v[10]!=='취소':v[7]>=today&&!['취소','참석','결석'].includes(v[10]))));
      const compare=(a,b)=>Number(!a)-Number(!b)||a.localeCompare(b,'ko');
      rows.sort(({v:a,row:i},{v:b,row:j})=>filter.sort==='시트 순서'?i-j:order===undefined?b[2].localeCompare(a[2])||j-i:compare(a[order],b[order])||(order===7?compare(a[9],b[9]):0));
      visible=rows;
      // Reflect the exact preset. A combined search is not a global headcount.
      const chosen=facets.filter(k=>filter[k]);
      const contextual=Boolean(filter.month||filter.slot);
      const selected=q||contextual?-1:statFilters.findIndex(f=>
        Object.keys(f).length===chosen.length&&chosen.every(k=>f[k]===filter[k]));
      body.querySelectorAll('[data-stat]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.stat===selected)));
      $('.t63-filter').classList.toggle('has-filters',Boolean(chosen.length||contextual));
      $('#t63-selected').textContent=chosen.map(k=>filter[k]).join(' · ');
      body.querySelectorAll('[data-layout]').forEach(b=>b.setAttribute('aria-pressed',String(tableMode===(b.dataset.layout==='grid'))));
      $('[data-xlsx]').disabled=!rows.length;
      if(ctx.edit)$('[data-new]').textContent='＋ 체험·상담 추가';
      $('#t63-main').classList.toggle('g67-main',tableMode);
      $('[data-result]').textContent=rows.length+'명 표시 · 전체 '+data.records.length+'명';
      $('[data-rows]').innerHTML=rows.length||tableMode?(tableMode?grid(rows.slice(0,take)):rows.slice(0,take).map(({v,row,contacts})=>'<article class="t63-row">'+
        '<div><strong>'+safe(v[0])+'</strong><small>'+safe(ageLabel(v[6]))+' · '+safe(v[3]||'경로 미입력')+'</small></div>'+
        '<div>'+safe(v[4]||'보호자 미입력')+'<small>'+(v[5]?'<a href="tel:'+v[5].replace(/\D/g,'')+'">'+safe(v[5])+'</a>':'전화번호 미입력')+'</small></div>'+
        '<div><b class="t63-pill">'+safe(v[10]||'체험 미정')+'</b><small>'+safe(v[7]?smallDate(v[7])+' ('+day(v[7])+') '+v[9]:'일정 미정')+'</small></div>'+
        '<div>'+safe(v[11]?'정규 '+v[11]:'정규 미정')+'<small class="'+(due(v)?'t63-warn':'')+'">'+(v[12]?safe(smallDate(v[12]))+' 연락':'연락일 미정')+'</small></div>'+
        '<div class="t63-actions"><button type="button" class="t63-light" data-row="'+Number(row)+'" aria-label="'+safe(v[0])+' 상세 보기">'+(ctx.edit?'상세·수정':'상세 보기')+'</button>'+drawEnroll({v,row,contacts})+'</div></article>').join(''))+
        (rows.length>take?'<button class="t63-light" data-more type="button">30명 더 보기</button>':''):'<p class="t63-info">조건에 맞는 학생이 없습니다.</p>';
      body.querySelectorAll('[data-row]').forEach(b=>b.onclick=()=>editor(rows.find(x=>x.row===+b.dataset.row)));
      body.querySelectorAll('[data-enroll]').forEach(b=>b.onclick=()=>show(2,record(b.dataset.enroll)));
      if(tableMode)bindGrid();
      if($('[data-more]'))$('[data-more]').onclick=()=>{
        const left=$('.g67')?.scrollLeft||0,first=rows[take].row;
        take+=30;draw();
        const sheet=$('.g67'),button=$('[data-row="'+Number(first)+'"]');
        if(sheet){
          const tr=button?.closest('tr');
          if(tr)sheet.scrollTop=tr.offsetTop-sheet.querySelector('thead').offsetHeight;
        }
        button?.focus({preventScroll:true});
        button?.scrollIntoView?.({block:'nearest',inline:'nearest'});
        if(sheet)sheet.scrollLeft=left;
      };
    }
    // One active edit at a time. Rows are identified by their original row and revision,
    // never by the search result position. Only acknowledged data feeds other tabs.
    const labels=fields.concat(channels);
    const widths=[104,140,140,128,105,138,98,140,62,112,112,186,140,142,140,245,135,150,210,132,132,210,180,180];
    const locked=(r,i)=>i===8||i===23||!!r.contacts?.[7]&&[0,1,4,5,11,14,21].includes(i);
    let inline=null;
    function grid(rows){
      const tools=ctx.edit?'<button type="button" data-insert class="t63-add">＋ 행 추가</button>':'';
      return '<div class="g67-tools"><div class="g67-jumps">'+
        [[0,'학생·보호자'],[7,'체험·등록'],[16,'연락 채널']].map(([i,s])=>'<button type="button" data-jump="'+i+'">'+s+'</button>').join('')+
        '</div>'+tools+'</div><div class="g67-status" data-bar hidden><span role="status" data-hint></span>'+
        '<button type="button" class="t63-light" data-undo>취소</button><button type="button" class="t63-add" data-commit>행 저장</button></div>'+
        '<div class="t66-sheet g67" tabindex="0" role="region" aria-label="학생 관리표">'+
        '<table><colgroup><col style="width:46px">'+widths.map(x=>'<col style="width:'+x+'px">').join('')+'</colgroup>'+
        '<thead><tr><th scope="col">상세</th>'+labels.map((s,i)=>'<th scope="col" data-heading="'+i+'">'+s+'</th>').join('')+'</tr></thead>'+
        '<tbody>'+rows.map((r,n)=>rowHtml(r,n+1,false)).join('')+'</tbody></table>'+
        (rows.length?'':'<p class="t63-info">조건에 맞는 학생이 없습니다.</p>')+'</div>'+
        '<small class="g67-help">'+(ctx.edit?'셀을 누르면 수정할 수 있습니다. 번호를 누르면 상세 정보가 열립니다. Ctrl + Enter로 행을 저장하세요.':'번호를 누르면 상세 정보가 열립니다.')+'</small>';
    }
    function rowHtml(r,seq,editing){
      const v=r.v.concat(r.contacts||emptyChannels()),waiting=['대기','일정 조율'].includes(v[10]);
      const sets={3:data.sources,10:trial,11:enrolled,13:contact};
      const id=Number(r.row),name=safe(v[0]||'새 학생');
      const number=editing?'✎':'<button type="button" data-row="'+id+'" aria-label="'+name+' 상세 보기">'+seq+'</button>';
      return '<tr data-gridrow="'+id+'" class="'+(waiting?'t66-wait ':'')+(editing?'g67-edit':'')+'"><td>'+number+'</td>'+
        v.map((raw,i)=>{
          const x=safe(raw),attr=' data-col="'+i+'" aria-label="'+name+' '+labels[i]+'"';
          let cell='';
          if(ctx.edit&&!locked(r,i)){
            if(sets[i]){
              cell='<select'+attr+' data-tone="'+(raw==='예약 확정'?'confirmed':raw==='등록'||raw==='참석'?'done':'')+'">'+options(sets[i],raw,'—')+'</select>';
            }else if(editing){
              const common=attr+' maxlength="'+(i<16?limits[i]:channelMax[i-16])+'" autocomplete="off"';
              cell=i===15?'<textarea rows="1"'+common+'>'+x+'</textarea>':
                '<input type="'+(types[i]||(i===21?'email':'text'))+'"'+common+' value="'+x+'"'+(i===0?' required placeholder="학생 이름"':'')+'>';
            }else{
              const text=i===6&&raw?ageLabel(raw):raw;
              cell='<button type="button" class="g67-cell"'+attr+' title="'+(x||labels[i])+'">'+(safe(text)||'<span>—</span>')+'</button>';
            }
          }else{
            cell='<span class="g67-fixed" title="'+x+'">'+(x||'—')+'</span>';
          }
          if(i===11&&!editing&&ctx.edit)cell+=drawEnroll(r);
          return '<td data-index="'+i+'"'+(i===12&&due(v)?' class="t63-warn"':'')+'>'+cell+'</td>';
        }).join('')+'</tr>';
    }
    function bindGrid(){
      const sheet=$('.g67'),bar=$('[data-bar]'),hint=$('[data-hint]');
      const locate=row=>sheet.querySelector('tr[data-gridrow="'+Number(row)+'"]');
      const tell=(msg,bad=false)=>{hint.textContent=msg;hint.classList.toggle('t63-warn',bad)};
      const input=i=>inline?.tr.querySelector('[data-col="'+i+'"]');
      const read=()=>{
        const a=inline.r.v.concat(inline.r.contacts||emptyChannels());
        for(const x of inline.tr.querySelectorAll('[data-col]'))a[+x.dataset.col]=x.value.trim();
        a[8]=day(a[7]);return a;
      };
      function focusCell(i){
        const x=input(i);if(!x)return;
        x.focus({preventScroll:true});
        x.scrollIntoView?.({block:'nearest',inline:'center'});
      }
      function update(){
        const a=read(),tr=inline.tr,age=monthAge(a[1],a[7]);
        tr.querySelector('[data-index="8"] span').textContent=a[8]||'—';
        tr.classList.toggle('t66-wait',['대기','일정 조율'].includes(a[10]));
        const others=data.records.filter(r=>r.row!==inline.r.row&&r.v[7]===a[7]&&r.v[9]===a[9]&&['예약 확정','참석'].includes(r.v[10])).length;
        inline.full=others>=capacity&&['예약 확정','참석'].includes(a[10])&&[7,9,10].some(i=>a[i]!==inline.r.v[i]);
        const enroll=a[11]==='등록'&&inline.r.v[11]!=='등록';
        $('[data-commit]').textContent=enroll?'저장 후 정규 등록':'행 저장';
        tell([inline.r.row?(a[0]||'학생')+' 수정 중':'새 학생 입력 중',age?'체험일 '+age:'',
          a[7]&&a[9]?'다른 학생 '+others+'/'+capacity+'명':'',inline.full?'마감된 시간입니다. 대기 또는 다른 시간을 선택하세요.':'',
          enroll?'등록을 마칠 때까지 상담 중으로 표시됩니다.':''].filter(Boolean).join(' · '),inline.full);
      }
      function begin(r,col,choice){
        if(!ctx.edit||inline)return;
        const tr=locate(r.row);
        const html=rowHtml(r,tr?.querySelector('td')?.textContent||'',true);
        if(tr)tr.outerHTML=html;else sheet.querySelector('tbody').insertAdjacentHTML('afterbegin',html);
        inline={r,tr:locate(r.row),saving:false};
        inline.start=JSON.stringify(read());
        if(choice!==undefined)input(col).value=choice;
        bar.hidden=false;
        body.querySelectorAll('[data-stat],[data-filter],[data-layout],[data-refresh],[data-new],[data-clear],[data-back],[data-more],[data-insert],[data-xlsx],.g67 tr:not(.g67-edit) button,.g67 tr:not(.g67-edit) select').forEach(el=>{
          if(!el.disabled){el.disabled=true;el.dataset.frozen='1'}
        });
        body.querySelector('.t66-blank')?.setAttribute('hidden','');
        window.BW57Workspace?.setGuard(()=>inline?.saving?'저장 결과를 기다리는 중입니다. 이동할까요?':
          inline&&JSON.stringify(read())!==inline.start?'저장하지 않은 행이 있습니다. 변경 내용을 버릴까요?':'');
        update();focusCell(col);
      }
      function end(saved){
        const {scrollLeft,scrollTop}=sheet;
        const added=!inline.r.row;
        inline=null;window.BW57Workspace?.clearGuard();
        if(saved&&added){filter={sort:'시트 순서'};take=Math.max(take,data.records.length)}
        render();
        const area=$('.g67');
        if(!area)return;
        area.scrollLeft=added?0:scrollLeft;area.scrollTop=scrollTop;
        if(saved){
          const row=area.querySelector('tr[data-gridrow="'+Number(saved)+'"]');
          if(row){
            row.classList.add('g67-saved');
            if(added)row.scrollIntoView?.({block:'nearest'});
          }
        }
      }
      async function commit(){
        if(!inline||inline.saving)return;
        const n=ticket,{r,tr}=inline;
        const bad=Array.from(tr.querySelectorAll('[data-col]')).find(x=>!x.checkValidity());
        if(bad){focusCell(+bad.dataset.col);bad.reportValidity();return}
        const all=read(),v=all.slice(0,16);
        if(!v[0]){tell('학생 이름을 입력하세요.',true);focusCell(0);return}
        if(v[1]&&v[7]&&v[1]>v[7]){tell('생년월일과 체험 날짜를 확인하세요.',true);focusCell(7);return}
        if(['예약 확정','참석'].includes(v[10])&&[7,9,10].some(i=>r.v[i]!==v[i])&&(!v[7]||!v[9])){
          tell('체험 날짜와 시간을 선택하세요.',true);focusCell(!v[7]?7:9);return;
        }
        if(inline.full){focusCell(10);return}
        const payload={row:r.row,rev:r.rev,v};
        if(supportsContacts()){
          try{payload.contacts=validateContacts(all.slice(16))}
          catch(e){tell(e.message,true);focusCell(e.message.includes('인스타')?17:18);return}
        }
        const enroll=v[11]==='등록'&&r.v[11]!=='등록';
        if(enroll)v[11]='상담 중';
        inline.saving=true;tell('저장한 내용을 확인하고 있습니다…');
        const inputs=[...tr.querySelectorAll('[data-col]'),...bar.querySelectorAll('button')];
        inputs.forEach(x=>x.disabled=true);
        try{
          const fresh=await ctx.call('staff63StudentSave',ctx.token,payload);
          if(!current(n))return;
          if(!fresh?.records?.some(x=>x.row===fresh.savedRow))throw Error('저장 결과를 새로고침해서 확인하세요.');
          data=fresh;end(fresh.savedRow);
          if(enroll){await show(2,record(fresh.savedRow));return}
          ctx.toast(fresh.auditWarning?'저장 완료 · 접속 기록을 확인하세요.':'학생 관리표에 저장했습니다.',!!fresh.auditWarning);
        }catch(e){
          if(!current(n)||!inline)return;
          if(/로그인이 필요|시간이 만료|권한이 중지/.test(e.message))return ctx.expired();
          inputs.forEach(x=>x.disabled=false);inline.saving=false;tell(e.message,true);
        }
      }
      sheet.addEventListener('click',e=>{
        const cell=e.target.closest('button[data-col]');if(!cell||inline)return;
        begin(record(cell.closest('tr').dataset.gridrow),+cell.dataset.col);
      });
      sheet.onchange=e=>{
        if(!inline&&e.target.matches('select[data-col]'))begin(record(e.target.closest('tr').dataset.gridrow),+e.target.dataset.col,e.target.value);
        else if(inline&&!inline.saving)update();
      };
      sheet.oninput=e=>{if(inline&&!inline.saving)update()};
      sheet.onkeydown=e=>{
        if(!inline||inline.saving||e.isComposing)return;
        if(e.key==='Escape'){e.preventDefault();$('[data-undo]').click();return}
        if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();commit();return}
        if(e.key==='Enter'&&e.target.matches('input[data-col]')){
          e.preventDefault();let i=+e.target.dataset.col+1;
          while(i<24&&!input(i))i++;
          if(i<24)focusCell(i);else $('[data-commit]').focus();
        }
      };
      body.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>{
        const i=+b.dataset.jump;
        sheet.scrollLeft=i?sheet.querySelector('[data-heading="'+i+'"]').offsetLeft-151:0;
        if(inline&&!inline.saving&&input(i))focusCell(i);
      });
      if($('[data-insert]'))$('[data-insert]').onclick=()=>{
        const v=Array(16).fill('');v[2]=date();v[10]='신청';
        sheet.scrollLeft=0;sheet.scrollTop=0;
        begin({row:0,rev:'',v,contacts:emptyChannels()},0);
      };
      $('[data-commit]').onclick=commit;
      $('[data-undo]').onclick=()=>{if(!inline.saving&&window.BW57Workspace?.confirmLeave()!==false)end()};
    }
    function match(lead){
      const phone=phoneKey(lead.phone);
      if(!lead.child||phone.length<8)return [];
      return data.records.filter(({v})=>norm(v[0])===norm(lead.child)&&phoneKey(v[5])===phone);
    }
    function editor(item,lead,slot){
      if(lead){
        const same=match(lead);
        if(same.length>1){
          applyFilters({q:lead.child});ctx.toast('같은 이름과 연락처가 여러 건입니다. 기존 학생을 선택해 주세요.');return;
        }
        if(same.length)item=same[0];
      }
      const dialog=document.createElement('dialog'),n=ticket;
      dialog.className='t63-editor';dialog.setAttribute('aria-labelledby','t63-title');
      const v=item?item.v.slice():Array(16).fill('');
      if(!item){v[2]=date();v[10]='신청';if(slot){v[7]=slot.date;v[9]=slot.time}}
      const sets={3:data.sources,10:trial,11:enrolled,13:contact};
      const field=i=>{
        const name='name="c'+i+'"',value=safe(v[i]),attr=name+' maxlength="'+limits[i]+'"';
        const control=sets[i]?'<select '+name+'>'+options(sets[i],v[i])+'</select>':
          i===15?'<textarea '+attr+' rows="3" placeholder="상담 내용과 다음 안내 사항을 적어 주세요.">'+value+'</textarea>':
          '<input '+attr+' type="'+(types[i]||'text')+'" value="'+value+'" '+(i===0?'required':i===8?'readonly':i===6?'placeholder="예) 18개월"':'')+'>';
        return '<label '+(i===15?'class="t63-full"':'')+'>'+fields[i]+(i===0?' *':'')+control+'</label>';
      };
      dialog.innerHTML='<form autocomplete="off"><div class="t63-head"><h2 id="t63-title">'+(item?'학생 상세 정보':'학생 추가')+'</h2><button class="t63-light" data-close type="button">닫기</button></div>'+
        (!item&&ctx.inquiries?'<button type="button" data-import class="t63-light">홈페이지 상담에서 가져오기</button><select aria-label="홈페이지 상담 선택" data-pick hidden></select>':'')+
        '<fieldset '+(!ctx.edit?'disabled':'')+'><legend>학생·보호자</legend><div class="t63-grid">'+[0,1,4,5,6,2].map(field).join('')+'</div></fieldset>'+
        (supportsContacts()?contactFields(item?.contacts||emptyChannels(),!ctx.edit):'')+
        '<fieldset '+(!ctx.edit?'disabled':'')+'><legend>유입·체험</legend><p class="t63-info">유입경로는 처음 알게 된 곳, 문의 수단은 실제로 연락한 방법입니다.</p><div class="t63-grid">'+
        [3,13,7,8,9,10].map(field).join('')+'</div><output class="t63-info" data-age></output><output class="t63-info" data-capacity></output></fieldset>'+
        '<fieldset '+(!ctx.edit?'disabled':'')+'><legend>정규 등록·후속 상담</legend><div class="t63-grid">'+[11,14,12,15].map(field).join('')+'</div></fieldset>'+
        '<p class="t63-info">건강정보나 주민등록번호는 적지 마세요. 출결과 반 배정은 정규생 DB에 저장한 재원생을 기준으로 합니다.</p>'+
        '<div class="t63-bottom"><div data-note role="status"></div><div class="t63-actions">'+
        (ctx.edit?'<button type="button" data-transfer class="t63-light">'+(item?.contacts?.[7]?'등록 정보 열기':'정규 등록으로')+'</button>':'')+
        (ctx.edit?'<button type="submit" class="t63-add">학생 저장</button>':'')+'</div></div></form>';
      body.appendChild(dialog);
      const form=dialog.querySelector('form'),el=i=>form.elements.namedItem('c'+i);
      const values=()=>fields.map((_,i)=>el(i).value.trim()),feedback=$('[data-note]');
      const allValues=()=>JSON.stringify([values(),readContacts(form)]);
      const confirmedOthers=()=>data.records.filter(r=>r.row!==item?.row&&r.v[7]===el(7).value&&r.v[9]===el(9).value&&['예약 확정','참석'].includes(r.v[10])).length;
      const update=()=>{
        el(8).value=day(el(7).value);
        const age=monthAge(el(1).value,el(7).value);
        $('[data-age]').textContent=age?'체험일 기준 '+age:'생년월일과 체험 날짜를 입력하면 월령을 계산합니다.';
        const notice=$('[data-capacity]'),others=confirmedOthers();
        notice.classList.toggle('t63-warn',others>=capacity);
        notice.textContent=el(7).value&&el(9).value?'같은 시간 다른 학생 예약 확정 '+others+'명 · 정원 '+capacity+'명'+(others>=capacity?' · 남은 자리 확인 필요':''):'';
      };
      update();
      const initial=allValues();
      if(item?.contacts?.[7]){
        for(const i of [0,1,4,5,11,14])el(i).disabled=true;
        form.elements.channel5.disabled=true;
        feedback.textContent='기본정보와 수업반은 등록 정보 열기에서 변경하세요.';
      }
      el(11).onchange=()=>{
        feedback.textContent=el(11).value==='등록'?'저장하면 정규 등록 화면으로 이동합니다. 등록을 마칠 때까지 상담 중으로 표시됩니다.':'';
      };
      function fillLead(source){
        for(const [i,value] of Object.entries(intake(source,data.sources)))el(i).value=value;
        if(supportsContacts())form.elements.channel6.value=source.receipt||'';
        feedback.textContent='이름과 연락처, 최초 유입경로를 확인하고 저장하세요.';
        update();
      }
      if(lead){
        if(item)feedback.textContent='이름과 연락처가 같은 학생입니다. 기존 기록을 열었습니다.';
        else fillLead(lead);
      }
      let busy=false;
      const dirty=()=>busy?'저장 결과를 확인하고 있습니다. 이동할까요?':allValues()!==initial?'저장하지 않은 내용이 있습니다. 닫을까요?':'';
      window.BW57Workspace?.setGuard(dirty);
      const close=()=>{dialog.close();dialog.remove();window.BW57Workspace?.clearGuard()};
      const cancel=()=>{if(!busy&&(!dirty()||window.confirm(dirty())))close()};
      dialog.oncancel=e=>{e.preventDefault();cancel()};$('[data-close]').onclick=cancel;
      form.oninput=update;
      if($('[data-transfer]'))$('[data-transfer]').onclick=()=>{
        if(busy)return;
        if(!item||dirty()){if(form.reportValidity())save(null,true);return}
        close();show(2,item);
      };
      if($('[data-import]'))$('[data-import]').onclick=async e=>{
        const button=e.currentTarget,picker=$('[data-pick]');button.disabled=true;feedback.textContent='상담 내역 조회 중…';
        try{
          const leads=await ctx.call('staffListInquiries',ctx.token);
          if(!current(n)||!dialog.open)return;
          picker.innerHTML='<option value="">최근 상담 선택</option>'+leads.map((x,i)=>'<option value="'+i+'">'+safe(x.child||x.displayName)+' · '+safe(x.at)+' · '+safe(String(x.phone).slice(-4))+'</option>').join('');
          picker.hidden=false;button.hidden=true;feedback.textContent=leads.length?'':'최근 상담 내역이 없습니다.';
          picker.onchange=()=>{
            const lead=leads[picker.value];if(!lead)return;
            if(dirty()&&!confirm('작성 중인 내용을 모두 지우고 선택한 상담 정보로 바꿀까요?')){picker.value='';return}
            if(match(lead).length){close();editor(null,lead);return}
            form.reset();fillLead(lead);
          };
        }catch(err){feedback.textContent=err.message;button.disabled=false}
      };
      form.onsubmit=e=>save(e,false);
      async function save(e,transfer){
        e?.preventDefault();if(!ctx.edit||busy)return;
        const payload={row:item?.row||0,rev:item?.rev||'',v:values()};
        if(payload.v[11]==='등록'&&item?.v[11]!=='등록'&&supportsContacts()){
          transfer=true;payload.v[11]='상담 중';
        }
        if(!payload.v[0]){feedback.textContent='학생 이름을 입력하세요.';return}
        if(supportsContacts()){
          try{payload.contacts=validateContacts(readContacts(form))}
          catch(err){feedback.textContent=err.message;feedback.className='t63-warn';return}
        }
        if(payload.v[10]==='예약 확정'&&(!item||[7,9,10].some(i=>item.v[i]!==payload.v[i]))){
          if(!el(7).value||!el(9).value){
            feedback.textContent='예약 확정 전에 체험 날짜와 시간을 선택해 주세요.';
            el(!el(7).value?7:9).focus();return;
          }
          if(confirmedOthers()>=capacity){
            feedback.textContent='같은 시간에 이미 4명 이상 확정됐습니다. 대기나 다른 시간을 선택해 주세요.';
            el(10).focus();return;
          }
        }
        busy=true;feedback.textContent='시트에 저장한 뒤 결과를 확인하고 있습니다.';
        const editing=[...form.elements].filter(x=>!x.disabled);
        editing.forEach(x=>x.disabled=true);
        try{
          const fresh=await ctx.call('staff63StudentSave',ctx.token,payload);
          if(!current(n))return;
          if(!fresh?.records?.some(r=>r.row===fresh.savedRow))throw Error('저장 결과를 확인하지 못했습니다. 새로고침해 주세요.');
          data=fresh;close();
          if(transfer){await show(2,record(fresh.savedRow));return}
          if(active===4){active=-1;await show(4)}
          else{if(!item){filter={};take=30;pick(0)}render()}
          ctx.toast(fresh.auditWarning?'시트 저장 완료 · 이용 기록을 확인해 주세요.':'학생 관리 시트에 저장했습니다.',!!fresh.auditWarning);
        }catch(err){
          if(!current(n))return;
          if(/로그인이 필요|시간이 만료|권한이 중지/.test(err.message))return ctx.expired();
          feedback.textContent=err.message;feedback.className='t63-warn';
          editing.forEach(x=>x.disabled=false);busy=false;
        }
      };
      dialog.showModal();
    }
    wrap.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>show(+b.dataset.view));
    await show(ctx.prefillReceipt?2:ctx.edit&&ctx.view===5?5:[1,2,3,4].includes(ctx.view)?ctx.view:0);
  }
  window.BW63Tracker=Object.freeze({mount});
})();
