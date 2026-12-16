/* Student tracker lives in the authenticated page only. No browser persistence. */
(function(){
  'use strict';
  const fields=['학생 이름','생년월일','최초 문의일','유입경로','보호자 이름','전화번호','상담 시 나이','체험 날짜','체험 요일','체험 시간','체험 상태','정규 등록','다음 연락일','문의 수단','정규반','상담 메모'];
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
  const due=v=>v[12]&&v[12]<=date();
  const counts=records=>[records.length,...[[10,'예약 확정'],[10,'참석'],[11,'등록']].map(([n,x])=>records.filter(r=>r.v[n]===x).length)];
  const smallDate=d=>d?d.slice(5).replace('-','.'):'';
  async function mount(root,ctx){
    root.innerHTML='<div class="bw63"><div class="t63-tabs" role="group" aria-label="학생 관리 보기">'+
      ['학생 관리','유입 현황','수강생·반 배정'].map((x,i)=>'<button type="button" data-view="'+i+'">'+x+'</button>').join('')+
      '</div><div class="t63-body"></div></div>';
    const wrap=root.querySelector('.bw63'),body=wrap.querySelector('.t63-body'),$=s=>body.querySelector(s);
    let active=-1,ticket=0,data=null,filter={},take=30;
    const current=n=>ctx.isCurrent()&&wrap.isConnected&&n===ticket;
    function pick(index){
      active=index;
      wrap.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.view===index)));
    }
    async function show(index,prefill){
      if(active===index&&!prefill&&(data||$('#bw37StudentForm')))return;
      if(active!==-1&&window.BW57Workspace?.confirmLeave()===false)return;
      window.BW57Workspace?.clearGuard();
      const n=++ticket;
      pick(index);
      body.innerHTML='<p class="t63-info" role="status">자료를 불러오는 중입니다.</p>';
      try {
        if(index===2){
          data=null;
          await window.BW37Academic.renderStudents(body,{...ctx,isCurrent:()=>current(n)});
          if(!current(n))return;
          if(prefill){
            const [child,birth,joined,,guardian,phone]=prefill;
            const duplicates=[...body.querySelectorAll('#bw37StudentRows tr')].some(tr=>tr.querySelector('strong')?.textContent===child&&phone&&norm(tr.innerText).includes(norm(phone)));
            if(duplicates){ctx.toast('기존 수강생 기록을 확인해 주세요.');$('#bw37StudentSearch').value=child;$('#bw37StudentSearch').dispatchEvent(new Event('input'));$('#bw37StudentRows').scrollIntoView({block:'center'});}
            else{
              for(const [key,value] of Object.entries({Child:child,Birth:birth,Joined:joined,Guardian:guardian,Phone:phone}))if(value)$('#bw37'+key).value=value;
              $('#bw37StudentFeedback').textContent='시트에서 기본정보를 가져왔습니다. 확인 후 저장해 주세요.';
              $('#bw37StudentEditor').scrollIntoView({block:'start'});
            }
          }
          const form=$('#bw37StudentForm');
          if(form){
            let dirty=Boolean(prefill&&$('#bw37Child').value);
            form.addEventListener('input',()=>{dirty=true});
            form.addEventListener('reset',()=>{dirty=false});
            $('#bw37ImportInquiry').addEventListener('click',()=>{if($('#bw37Child').value)dirty=true});
            window.BW57Workspace?.setGuard(()=>dirty?'입력한 수강생 정보를 저장하지 않고 이동할까요?':'');
          }
          return;
        }
        if(!data){const fresh=await ctx.call('staff63StudentList',ctx.token);if(!current(n))return;data=fresh;}
        if(!current(n))return;
        render();
      }catch(e){
        if(!current(n))return;
        if(/로그인이 필요|시간이 만료|권한이 중지/.test(e.message))return ctx.expired();
        if(index!==2&&/시트 연결 설정|시트에 접근하지 못했습니다/.test(e.message)){
          data=null;
          if(index===0){
            await show(2);
            if(!ctx.isCurrent()||active!==2||!wrap.isConnected)return;
            const notice=document.createElement('p');notice.className='t63-box';notice.setAttribute('role','status');
            notice.textContent='학생 관리 시트 연결 대기 중입니다. 현재는 기존 수강생과 반 배정 내역을 표시합니다.';
            body.prepend(notice);
          }else{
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
    function applyFilters(f={}){
      filter=f;take=30;pick(0);render();
    }
    const category=v=>data.sources.includes(v[3])?v[3]:'경로 미입력 등';
    function render(){
      const a=data.records,metrics=counts(a),follow=a.filter(r=>due(r.v)).length;
      body.innerHTML='<div class="t63-head"><div><h2>'+(active?'유입경로별 현황':'상담·체험 명단')+'</h2><span class="t63-info">Google Sheets · '+safe(data.at)+' 기준</span></div>'+
        '<div class="t63-actions"><button type="button" class="t63-light" data-refresh>새로고침</button>'+
        (ctx.edit?'<button type="button" class="t63-add" data-new>＋ 학생 추가</button>':'')+'</div></div>'+
        '<div class="t63-cards">'+['전체 학생','예약 확정','체험 참석','정규 등록','오늘까지 연락'].map((s,i)=>'<button type="button" data-stat="'+i+'"><span>'+s+'</span><strong>'+(i===4?follow:metrics[i])+'<small>명</small></strong></button>').join('')+'</div><section class="t63-box" id="t63-main"></section>';
      $('[data-refresh]').onclick=()=>{data=null;show(active)};
      if(ctx.edit)$('[data-new]').onclick=()=>editor();
      body.querySelectorAll('[data-stat]').forEach(b=>b.onclick=()=>applyFilters([{}, {trial:'예약 확정'},{trial:'참석'},{reg:'등록'},{time:'연락 예정·지연'}][+b.dataset.stat]));
      if(active===1)summary();else list();
    }
    function summary(){
      const rows=data.summary,sourceRows=rows.slice(0,-1).sort((a,b)=>b[1]-a[1]),total=rows[rows.length-1];
      const consistent=rows.length===19&&rows.every(r=>{
        const records=r===total?data.records:data.records.filter(x=>category(x.v)===r[0]);
        return counts(records).every((x,i)=>x===r[i+1]);
      });
      const tr=(r,all=false)=>'<tr><th scope="row"><button type="button" data-channel="'+safe(all?'':r[0])+'">'+safe(r[0])+'</button></th>'+
        r.slice(1).map((n,i)=>'<td><button type="button" data-channel="'+safe(all?'':r[0])+'" data-group="'+i+'" aria-label="'+safe(r[0])+' '+['전체','예약 확정','참석','등록'][i]+' '+safe(n)+'명">'+safe(n)+'</button></td>').join('')+
        '<td>'+(r[1]?Math.round(100*r[4]/r[1])+'%':'—')+'</td></tr>';
      $('#t63-main').innerHTML='<div class="t63-head"><div><h3>처음 알게 된 경로</h3><p class="t63-info">경로나 인원수를 누르면 명단이 열립니다. 등록률은 전체 학생 중 등록한 비율입니다.</p></div>'+
        (ctx.owner?'<a href="/staff/integration/#traffic-days">웹사이트 방문 통계 ↗</a>':'')+'</div>'+
        (!consistent?'<p class="t63-warn" role="alert">명단과 시트 집계가 다릅니다. 새로고침 후 유입 현황 수식을 확인하세요.</p>':'')+
        '<div class="t63-scroll"><table><thead><tr><th>유입경로</th><th>전체</th><th>예약 확정</th><th>참석</th><th>등록</th><th>등록률</th></tr></thead><tbody>'+
        sourceRows.map(r=>tr(r)).join('')+'</tbody><tfoot>'+tr(total,true)+'</tfoot></table></div>'+
        '<p class="t63-info">예약 확정과 참석은 현재 체험 상태를 기준으로 각각 집계합니다. 문의 수단과 웹사이트 방문 수는 이 표에 포함되지 않습니다.</p>';
      body.querySelectorAll('[data-channel]').forEach(b=>b.onclick=()=>{
        applyFilters({source:b.dataset.channel,...[{}, {trial:'예약 확정'},{trial:'참석'},{reg:'등록'}][Number(b.dataset.group||0)]});
      });
    }
    function list(){
      const choices=(i,labels)=>unique([...labels,...data.records.map(x=>x.v[i])]);
      const select=(id,items,label)=>'<select aria-label="'+label+'" data-filter="'+id+'">'+options(items,filter[id],label)+'</select>';
      $('#t63-main').innerHTML='<div class="t63-filter"><input type="search" aria-label="학생·보호자 이름 또는 전화번호" placeholder="학생·보호자 이름, 전화번호" value="'+safe(filter.q)+'" data-filter="q">'+
        select('source',[...data.sources,'경로 미입력 등'],'모든 유입경로')+
        select('trial',choices(10,trial),'모든 체험 상태')+select('reg',choices(11,enrolled),'정규 등록 전체')+
        select('time',['연락 예정·지연','오늘 체험','예정된 체험'],'모든 일정')+
        '<button type="button" data-clear>초기화</button></div>'+
        '<div class="t63-head"><strong data-result role="status"></strong><select aria-label="정렬 순서" data-filter="sort">'+
        options(['체험일순','연락일순','이름순'],filter.sort,'최근 문의순')+'</select></div><div data-rows></div>';
      $('[data-clear]').onclick=()=>applyFilters();
      body.querySelectorAll('[data-filter]').forEach(el=>el.addEventListener(el.tagName==='INPUT'?'input':'change',()=>{filter[el.dataset.filter]=el.value;take=30;draw()}));
      draw();
    }
    function draw(){
      const q=norm(filter.q),today=date(),order={'체험일순':7,'연락일순':12,'이름순':0}[filter.sort];
      const rows=data.records.filter(({v})=>
        (!q||[0,4,5,14].some(i=>norm(v[i]).includes(q)))&&(!filter.source||category(v)===filter.source)&&
        (!filter.trial||filter.trial===v[10])&&(!filter.reg||filter.reg===v[11])&&
        (!filter.time||(filter.time==='연락 예정·지연'?due(v):filter.time==='오늘 체험'?v[7]===today:v[7]>=today&&!['취소','참석','결석'].includes(v[10]))));
      rows.sort(({v:a,row:i},{v:b,row:j})=>order===undefined?b[2].localeCompare(a[2])||j-i:(a[order]||'힣').localeCompare(b[order]||'힣','ko')||(order===7?a[9].localeCompare(b[9]):0));
      $('[data-result]').textContent=rows.length+'명 표시 · 전체 '+data.records.length+'명';
      $('[data-rows]').innerHTML=rows.length?rows.slice(0,take).map(({v,row})=>'<article class="t63-row">'+
        '<div><strong>'+safe(v[0])+'</strong><small>'+safe(v[6]||'나이 미입력')+' · '+safe(v[3]||'경로 미입력')+'</small></div>'+
        '<div>'+safe(v[4]||'보호자 미입력')+'<small>'+(v[5]?'<a href="tel:'+v[5].replace(/\D/g,'')+'">'+safe(v[5])+'</a>':'전화번호 미입력')+'</small></div>'+
        '<div><b class="t63-pill">'+safe(v[10]||'체험 미정')+'</b><small>'+safe(v[7]?smallDate(v[7])+' ('+day(v[7])+') '+v[9]:'일정 미정')+'</small></div>'+
        '<div>'+safe(v[11]?'정규 '+v[11]:'정규 미정')+'<small class="'+(due(v)?'t63-warn':'')+'">'+(v[12]?safe(smallDate(v[12]))+' 연락':'연락일 미정')+'</small></div>'+
        '<button type="button" class="t63-light" data-row="'+Number(row)+'" aria-label="'+safe(v[0])+' 상세 보기">'+(ctx.edit?'상세·수정':'상세 보기')+'</button></article>').join('')+
        (rows.length>take?'<button class="t63-light" data-more type="button">30명 더 보기</button>':''):'<p class="t63-info">조건에 맞는 학생이 없습니다.</p>';
      body.querySelectorAll('[data-row]').forEach(b=>b.onclick=()=>editor(rows.find(x=>x.row===+b.dataset.row)));
      if($('[data-more]'))$('[data-more]').onclick=()=>{take+=30;draw()};
    }
    function editor(item){
      const dialog=document.createElement('dialog'),n=ticket;
      dialog.className='t63-editor';dialog.setAttribute('aria-labelledby','t63-title');
      const v=item?item.v.slice():Array(16).fill('');
      if(!item){v[2]=date();v[10]='신청';}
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
        '<fieldset '+(!ctx.edit?'disabled':'')+'><legend>유입·체험</legend><p class="t63-info">유입경로는 처음 알게 된 곳, 문의 수단은 실제로 연락한 방법입니다.</p><div class="t63-grid">'+
        [3,13,7,8,9,10].map(field).join('')+'</div><output class="t63-info" data-age></output></fieldset>'+
        '<fieldset '+(!ctx.edit?'disabled':'')+'><legend>정규 등록·후속 상담</legend><div class="t63-grid">'+[11,14,12,15].map(field).join('')+'</div></fieldset>'+
        '<p class="t63-info">건강정보나 주민등록번호는 적지 마세요. 출결에 반영하려면 수강생·반 배정에서 등록을 마쳐 주세요.</p>'+
        '<div class="t63-bottom"><div data-note role="status"></div><div class="t63-actions">'+
        (ctx.edit&&item?'<button type="button" data-transfer class="t63-light">수강생 정보로 가져가기</button>':'')+
        (ctx.edit?'<button type="submit" class="t63-add">시트에 저장</button>':'')+'</div></div></form>';
      body.appendChild(dialog);
      const form=dialog.querySelector('form'),el=i=>form.elements.namedItem('c'+i);
      const values=()=>fields.map((_,i)=>el(i).value.trim()),feedback=$('[data-note]');
      const update=()=>{
        el(8).value=day(el(7).value);
        const age=monthAge(el(1).value,el(7).value);
        $('[data-age]').textContent=age?'체험일 기준 '+age:'생년월일과 체험 날짜를 입력하면 월령을 계산합니다.';
      };
      update();
      const initial=JSON.stringify(values());
      let busy=false;
      const dirty=()=>busy?'저장 결과를 확인하고 있습니다. 이동할까요?':JSON.stringify(values())!==initial?'저장하지 않은 내용이 있습니다. 닫을까요?':'';
      window.BW57Workspace?.setGuard(dirty);
      const close=()=>{dialog.close();dialog.remove();window.BW57Workspace?.clearGuard()};
      const cancel=()=>{if(!busy&&(!dirty()||window.confirm(dirty())))close()};
      dialog.oncancel=e=>{e.preventDefault();cancel()};$('[data-close]').onclick=cancel;
      form.oninput=update;
      if($('[data-transfer]'))$('[data-transfer]').onclick=()=>{
        if(dirty()){feedback.textContent='변경한 내용을 먼저 저장하세요.';return}
        close();show(2,v);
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
            if(dirty()&&!confirm('입력한 기본정보를 선택한 상담 내용으로 바꿀까요?'))return;
            const d=/^(20\d\d)[.\/-]\s*(\d{1,2})[.\/-]\s*(\d{1,2})/.exec(lead.at);
            const source=/\[유입경로:([^\]]+)\]/.exec(lead.note)?.[1];
            el(0).value=lead.child||'';el(4).value=/\[보호자:([^\]]+)\]/.exec(lead.note)?.[1]||lead.guardian||'';
            el(5).value=lead.phone||'';el(6).value=lead.months?String(lead.months).replace(/개월$/,'')+'개월':'';
            el(2).value=d?d[1]+'-'+d[2].padStart(2,'0')+'-'+d[3].padStart(2,'0'):'';
            el(3).value=data.sources.includes(source)?source:'미확인';el(13).value='홈페이지 상담';
            feedback.textContent='불러온 정보를 확인한 뒤 저장해 주세요.';update();
          };
        }catch(err){feedback.textContent=err.message;button.disabled=false}
      };
      form.onsubmit=async e=>{
        e.preventDefault();if(!ctx.edit||busy)return;
        const payload={row:item?.row||0,rev:item?.rev||'',v:values()};
        busy=true;feedback.textContent='시트에 저장한 뒤 결과를 확인하고 있습니다.';
        const editing=[...form.elements].filter(x=>!x.disabled);
        editing.forEach(x=>x.disabled=true);
        try{
          const fresh=await ctx.call('staff63StudentSave',ctx.token,payload);
          if(!current(n))return;
          if(!fresh?.records?.some(r=>r.row===fresh.savedRow))throw Error('저장 결과를 확인하지 못했습니다. 새로고침해 주세요.');
          data=fresh;close();
          if(!item){filter={};take=30;pick(0)}
          render();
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
    await show(ctx.prefillReceipt?2:0);
  }
  window.BW63Tracker=Object.freeze({mount});
})();
