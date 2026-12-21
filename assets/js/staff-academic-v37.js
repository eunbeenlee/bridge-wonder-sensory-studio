/* Bridge Wonder V37 — private student register and monthly public theme editor.
 * Loaded on demand; never writes students/guardian data to browser storage.
 */
(function (global) {
  'use strict';
  const $=id=>document.getElementById(id);
  const esc=value=>String(value??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
  const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date());
  const failure=e=>String(e?.message||e||'작업을 완료하지 못했습니다.');
  const digits=s=>String(s||'').replace(/\D/g,'').replace(/^8210(?=\d{8}$)/,'010');
  const norm=s=>String(s||'').toLowerCase().replace(/[\s()-]/g,'');
  const isoDate=s=>String(s||'').trim().replace(/^(20\d\d)[.\/-]\s*(\d{1,2})[.\/-]\s*(\d{1,2})\.?$/,
    (_,y,m,d)=>y+'-'+m.padStart(2,'0')+'-'+d.padStart(2,'0'));
  const fieldMap={
    id:'bw37StudentId',revision:'bw37StudentRevision',inquiryReceipt:'bw37InquiryReceipt',
    child:'bw37Child',birth:'bw37Birth',guardian:'bw37Guardian',relation:'bw37Relation',
    phone:'bw37Phone',email:'bw37Email',joined:'bw37Joined',weekly:'bw37Weekly',
    status:'bw37Status',verifiedAt:'bw37Verified',evidence:'bw37Evidence',note:'bw37Note'
  };
  function readStudent(){
    const payload={};
    for(const [name,id] of Object.entries(fieldMap))payload[name]=name==='revision'?Number($(id).value||0):$(id).value.trim();
    payload.classIds=[$('bw37Class1').value,$('bw37Class2').value].filter(Boolean);
    return payload;
  }
  const opts=(list,selected)=>list.map(x=>'<option value="'+esc(x.value)+'"'+(x.value===selected?' selected':'')+'>'+esc(x.label)+'</option>').join('');
  const classOptions=(classes,selected)=>'<option value="">반 배정은 상담 후 선택</option>'+opts((classes||[]).map(x=>({value:x.id,label:x.id+' · '+x.day+' '+x.time})),selected);
  const imageChoices=[['welcome','감각 탐색 바구니'],['snowy','겨울 눈사람'],['colors','알록달록 색채'],['teddy','곰 인형'],['story-book','그림책']];
  let savedForms={};
  function noHealthText(){
    return '질병·알레르기 등의 건강정보나 주민등록번호는 입력하지 마세요. 보호자 서명 문서는 별도로 보관해 주세요.';
  }
  function studentEditor(classes){
    return '<details id="bw37StudentEditor" class="bw37-editor" open><summary>정규생 등록·수정</summary>'+
      '<div class="bw37-editor-content"><p class="bw37-help">기본정보만 저장하려면 임시등록을 선택하세요. 재원을 선택하면 반 배정과 보호자 확인이 필요합니다.</p>'+
      '<form id="bw37StudentForm" class="stack" autocomplete="off">'+
      '<input type="hidden" id="bw37StudentId"><input type="hidden" id="bw37StudentRevision" value="0">'+
      '<input type="hidden" id="bw37InquiryReceipt">'+
      '<p class="bw37-help" id="bw37InquiryConnection" hidden></p>'+
      '<div class="bw37-fields">'+
      '<label>아이 이름 <input id="bw37Child" maxlength="45" required placeholder="아이 이름"></label>'+
      '<label>생년월일 <span class="bw37-optional">재원 확정 시 필수</span><input id="bw37Birth" type="date"></label>'+
      '<label>보호자 성함 <input id="bw37Guardian" maxlength="45" required placeholder="보호자 성함"></label>'+
      '<label>보호자 관계 <select id="bw37Relation">'+opts(['미확인','모','부','조부모','법정대리인','기타 보호자'].map(x=>({value:x,label:x})),'미확인')+'</select></label>'+
      '<label>보호자 연락처 <input id="bw37Phone" type="tel" maxlength="18" required placeholder="01012345678"></label>'+
      '<label>보호자 이메일 <span class="bw37-optional">선택</span><input id="bw37Email" type="email" maxlength="180"></label>'+
      '<label>최초 접수일 <input id="bw37Joined" type="date" required></label>'+
      '<label>희망 수업 횟수 <select id="bw37Weekly">'+
        opts(['미정','주 1회','주 2회'].map(x=>({value:x,label:x==='미정'?'상담 후 결정':x})),'미정')+'</select></label>'+
      '<label>운영 상태 <select id="bw37Status">'+opts(['임시등록','재원','휴원','퇴원'].map(x=>({value:x,label:x})),'임시등록')+'</select></label>'+
      '</div>'+
      '<details class="bw37-assignment"><summary>수업반 배정 · 상담 후 입력</summary>'+
        '<div class="bw37-fields"><label>첫 번째 수업반 <select id="bw37Class1">'+classOptions(classes,'')+'</select></label>'+
        '<label>두 번째 수업반 <span class="bw37-optional">주 2회 수강 시</span><select id="bw37Class2">'+classOptions(classes,'')+'</select></label>'+
        '<label>보호자 확인일 <input id="bw37Verified" type="date"></label>'+
        '<label>보호자 확인 증빙 <input id="bw37Evidence" maxlength="160" placeholder="비공개 문서 이름 또는 보관 위치"></label></div>'+
        '<p class="bw37-help">등록을 확정하려면 생년월일, 수업반, 보호자 확인 서류를 입력해 주세요. 주 2회 수업은 두 반을 선택해야 합니다.</p>'+
      '</details>'+
      '<label>운영 메모 <span class="bw37-optional">선택</span><textarea id="bw37Note" rows="2" maxlength="240" placeholder="상담 일정·반 배정 관련 내용만 입력하세요."></textarea></label>'+
      '<p class="bw37-help">'+noHealthText()+'</p>'+
      '<div class="bw37-actions"><button class="btn btn-primary" type="submit">학생 정보 저장</button>'+
      '<button class="btn btn-outline" type="button" id="bw37NewStudent">다시 작성</button>'+
      '<span id="bw37StudentFeedback" role="status" class="bw37-help"></span></div></form></div></details>';
  }
  // Reuse the same inputs and field limits for new records and subsequent edits.
  function renderDirect(root,ctx){
    root.innerHTML='<section class="t68-direct"><div class="t63-head"><h2 class="page-title">학생 직접 등록</h2>'+
      '<button id="t68DB" type="button" class="t63-light">정규생 DB 열기</button></div>'+
      '<p class="page-description">상담 기록이 없어도 등록할 수 있습니다. 이미 등록한 학생은 정규생 DB에서 수정하세요.</p>'+
      '<div id="t68Result" role="status" hidden></div>'+studentEditor([])+'</section>';
    const form=$('bw37StudentForm'),editor=$('bw37StudentEditor'),feedback=$('bw37StudentFeedback');
    const label=id=>$(id).closest('label'),assign=form.querySelector('.bw37-assignment');
    const main=form.querySelector('.bw37-fields'),status=$('bw37Status'),submit=form.querySelector('[type=submit]');
    main.before(status);
    status.hidden=true;
    status.innerHTML=opts(['임시등록','재원'].map(x=>({value:x,label:x})),'임시등록');
    editor.querySelector('summary').hidden=true;
    editor.querySelector('.bw37-help').remove();
    main.insertAdjacentHTML('beforebegin','<div class="t68-mode" role="group" aria-label="등록 유형">'+
      '<button type="button" data-status="임시등록">기본 등록</button><button type="button" data-status="재원">정규 등록 · 반 배정</button></div>'+
      '<p id="t68Guide" class="bw37-help"></p>');
    main.insertAdjacentHTML('afterend','<details id="t68Extra"><summary>추가 정보 · 생년월일, 이메일, 메모</summary>'+
      '<div class="bw37-fields"></div></details>');
    const extra=$('t68Extra'),optional=extra.querySelector('.bw37-fields');
    optional.append(label('bw37Birth'),label('bw37Email'),label('bw37Joined'));
    extra.append(label('bw37Note'));
    const more=assign.querySelector('.bw37-fields');
    more.prepend(label('bw37Relation'),label('bw37Weekly'));
    main.replaceChildren(label('bw37Child'),label('bw37Guardian'),label('bw37Phone'));
    assign.querySelector('summary').textContent='수업반과 보호자 확인';
    extra.before(assign);
    extra.after(Object.assign(document.createElement('div'),{id:'t68Sync'}));
    const slot=$('t68Sync'),api=ctx.contactsAPI;
    let dirty=false,saving=false,finished=false,tracker=ctx.tracker,roster=null;
    let waitingTable=!!ctx.readTable&&!tracker,waitingDB=true;
    const current=()=>ctx.isCurrent()&&root.contains(form);
    const open=(id,promote=false)=>ctx.openDB(id,promote);
    $('t68DB').onclick=()=>open('');
    window.BW57Workspace?.setGuard(()=>saving?'저장 결과를 확인하고 있습니다. 이동할까요?':dirty?'입력한 학생 정보를 저장하지 않고 이동할까요?':'');
    form.addEventListener('input',()=>{dirty=true});
    form.addEventListener('change',()=>{dirty=true});
    function mode(){
      const active=status.value==='재원';
      form.querySelectorAll('[data-status]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.status===status.value)));
      $('t68Guide').textContent=active?'기본 정보와 생년월일, 반 배정, 보호자 확인 내용을 입력하면 출결 명단에 반영됩니다.':
        '아이 이름, 보호자 성함, 연락처만 입력하세요. 반 배정과 출결은 정규 등록 후 시작됩니다.';
      submit.textContent=active?'정규 등록 확정':'기본 정보 저장';
      assign.hidden=!active;assign.open=active;
      if(active){
        more.prepend(label('bw37Birth'));
        if($('bw37Weekly').value==='미정')$('bw37Weekly').value='주 1회';
      }else optional.prepend(label('bw37Birth'));
      extra.querySelector('summary').textContent=active?'추가 정보 · 이메일, 접수일, 메모':'추가 정보 · 생년월일, 이메일, 접수일, 메모';
      label('bw37Class2').hidden=$('bw37Weekly').value!=='주 2회';
    }
    form.querySelectorAll('[data-status]').forEach(b=>b.onclick=()=>{
      status.value=b.dataset.status;mode();feedback.textContent='';
    });
    status.onchange=mode;$('bw37Weekly').onchange=mode;
    function syncOptions(){
      if(!tracker||!api){
        slot.textContent=waitingTable?'학생 관리표 연결 중 · 기본 정보는 먼저 저장할 수 있습니다.':
          '정규생 DB에만 저장됩니다. 학생 관리표가 연결되면 등록 정보를 연결하세요.';
        return;
      }
      slot.innerHTML='<label class="t66-sync"><input type="checkbox" id="bw66Sync" checked>학생 관리표에도 함께 저장</label>'+
        '<details id="t68Channels"><summary>연락 채널 · 당근, 인스타그램, 웹사이트 등</summary>'+
        api.fields(api.blank(),false,true)+'</details>';
      $('bw66Sync').onchange=()=>{$('t68Channels').hidden=!$('bw66Sync').checked};
    }
    function reset(){
      form.reset();$('bw37Joined').value=today();status.value='임시등록';mode();extra.open=false;
      feedback.textContent='';syncOptions();dirty=false;
    }
    $('bw37NewStudent').onclick=()=>{
      if(!saving&&(!dirty||window.confirm('입력한 내용을 지우고 다시 작성할까요?'))){reset();$('bw37Child').focus()}
    };
    function notice(message,id){
      feedback.textContent=message;
      if(id){
        const field=$(id),details=field.closest('details');
        if(details)details.open=true;
        field.focus();
      }
      ctx.toast(message,true);
    }
    function expired(err){
      if(!/로그인이 필요|시간이 만료|권한이 중지/.test(failure(err)))return false;
      ctx.expired?.();return true;
    }
    function displayClasses(){
      const classes=roster?.classes||[];
      for(const id of ['bw37Class1','bw37Class2']){
        $(id).innerHTML=classes.length?classOptions(classes,''):'<option value="">'+
          (waitingDB?'반 목록 불러오는 중':roster?'배정 가능한 반이 없습니다':'반 목록을 불러오지 못했습니다')+'</option>';
      }
    }
    async function loadRoster(){
      waitingDB=true;displayClasses();
      try{
        const result=await ctx.call('staff37ListStudents',ctx.token);
        if(current()&&!finished&&!saving&&Array.isArray(result?.manual)){
          roster=result;ctx.readBack?.(result);
        }
      }catch(err){if(current()&&!finished&&!saving&&expired(err))return}
      finally{waitingDB=false}
      if(!current()||finished||saving)return;
      displayClasses();
      $('t68Retry').hidden=!!roster;
    }
    assign.insertAdjacentHTML('beforeend','<button type="button" id="t68Retry" class="t63-light" hidden>반 목록 다시 불러오기</button>');
    $('t68Retry').onclick=()=>{$('t68Retry').hidden=true;loadRoster()};
    async function connect(){
      try{
        const result=await ctx.readTable();
        if(current()&&!finished&&!saving)tracker=result;
      }catch(err){if(current()&&!finished&&!saving&&expired(err))return}
      finally{waitingTable=false}
      if(current()&&!finished&&!saving)syncOptions();
    }
    reset();loadRoster();if(waitingTable)connect();
    function duplicate(student){
      const same=(roster?.manual||[]).concat(roster?.online||[]).filter(s=>
        norm(s.child)===norm(student.child)&&digits(s.phone)===digits(student.phone)&&
        (!s.birth||!student.birth||isoDate(s.birth).slice(0,7)===student.birth.slice(0,7)));
      if(!same.length)return false;
      notice('같은 학생이 이미 등록되어 있습니다. 기존 정보를 확인하세요.');
      const button=document.createElement('button');button.type='button';button.className='t63-light';
      button.textContent='기존 학생 보기';button.onclick=()=>open(same.length===1?same[0].id:'');
      feedback.append(' ',button);return true;
    }
    function trackerRow(student){
      if(!tracker||!$('bw66Sync')?.checked)return null;
      const matches=tracker.records.filter(r=>norm(r.v[0])===norm(student.child)&&
        ((r.v[5]&&digits(r.v[5])===digits(student.phone))||(r.v[1]&&r.v[1]===student.birth)));
      const r=matches[0];
      if(matches.length>1||r?.contacts?.[7]||r&&(
        r.v[0].trim()!==student.child||r.v[5]&&digits(r.v[5])!==digits(student.phone)||
        r.v[1]&&student.birth&&r.v[1]!==student.birth)){
        throw Error('학생 관리표에 같은 학생이 있습니다. 해당 행에서 등록 정보를 확인하세요.');
      }
      const v=r?r.v.slice():Array(16).fill('');
      const extra=api.read(form,api.blank());
      if(r){
        if(!window.confirm('학생 관리표 '+r.row+'행에 같은 학생이 있습니다. 기존 상담·체험 기록에 연결할까요?'))
          throw Error('등록을 취소했습니다. 학생 관리표에서 기존 내용을 확인하세요.');
        r.contacts.forEach((x,i)=>{if(!extra[i])extra[i]=x});
        student.birth=student.birth||v[1];
        student.email=student.email||r.contacts[5];
      }else v[2]=student.joined;
      return {row:r?.row||0,rev:r?.rev||'',v,contacts:api.validate(extra)};
    }
    function success(student,ack,track){
      dirty=false;finished=true;editor.hidden=true;
      ctx.changed?.(ack.tracker||null);
      const result=$('t68Result'),missing=track&&!ack.tracker;
      result.hidden=false;
      result.innerHTML='<h3>'+esc(student.child)+' · '+(student.status==='재원'?'정규 등록 완료':'기본 등록 완료')+'</h3>'+
        '<p>학생번호 '+esc(ack.id)+(student.classIds.length?' · '+esc(student.classIds.join(', ')):'')+'</p>'+
        '<p class="'+(missing?'t63-warn':'')+'">'+(missing?'정규생 DB에 저장했습니다. 학생 관리표 반영을 확인하세요. '+esc(ack.trackerError||''):
          ack.tracker?'정규생 DB와 학생 관리표에 저장했습니다.':'정규생 DB에 저장했습니다. 학생 관리표는 변경하지 않았습니다.')+'</p>'+
        '<p id="t68Check" class="bw37-help">저장된 학생번호로 명단을 다시 확인 중입니다.</p>'+
        '<div class="t63-actions">'+(student.status==='임시등록'?'<button type="button" class="t63-add" id="t68Promote">정규 등록 · 반 배정</button>':'')+
        '<button type="button" class="t63-light" id="t68Open">등록 정보 확인·수정</button>'+
        '<button type="button" class="t63-light" id="t68Another">＋ 다른 학생 등록</button></div>';
      $('t68Open').onclick=()=>open(ack.id);
      if($('t68Promote'))$('t68Promote').onclick=()=>open(ack.id,true);
      $('t68Another').onclick=()=>ctx.another?ctx.another():renderDirect(root,ctx);
      result.scrollIntoView({block:'center'});
      const check=$('t68Check');
      // The receipt confirms the write. A separate read verifies persistence without retrying it.
      ctx.call('staff37ListStudents',ctx.token).then(fresh=>{
        if(!current())return;
        const saved=fresh.manual.find(s=>s.id===ack.id);
        if(!saved||saved.revision!==ack.revision||saved.status!==student.status||
          norm(saved.child)!==norm(student.child)||digits(saved.phone)!==digits(student.phone)||
          saved.guardian!==student.guardian||(saved.classIds||[]).join()!==student.classIds.join())throw Error();
        ctx.readBack?.(fresh);check.textContent='정규생 DB에서 학생번호와 등록 정보를 다시 확인했습니다.';
      }).catch(()=>{if(current())check.textContent='저장 응답을 받았지만 명단 재확인이 필요합니다. 다시 등록하지 말고 정규생 DB를 확인하세요.'});
    }
    form.onsubmit=async event=>{
      event.preventDefault();if(saving||finished)return;
      const p=readStudent();
      if(!p.child)return notice('아이 이름을 입력하세요.','bw37Child');
      if(!p.guardian)return notice('보호자 성함을 입력하세요.','bw37Guardian');
      if(!/^[+0-9()\s-]+$/.test(p.phone)||!/^01(?:0\d{8}|[16789]\d{7,8})$/.test(digits(p.phone)))
        return notice('보호자 휴대전화번호를 확인하세요.','bw37Phone');
      p.phone=digits(p.phone);
      if(p.birth&&p.birth>p.joined)return notice('생년월일과 최초 접수일을 확인하세요.','bw37Birth');
      if(duplicate(p))return;
      if(p.status==='재원'){
        if(!p.birth)return notice('생년월일을 입력하세요.','bw37Birth');
        if(p.relation==='미확인')return notice('보호자 관계를 선택하세요.','bw37Relation');
        if(p.weekly==='미정')return notice('수업 횟수를 선택하세요.','bw37Weekly');
        if(!$('bw37Class1').value)return notice(waitingDB?'반 목록을 불러오는 중입니다.':'첫 번째 수업반을 선택하세요.','bw37Class1');
        if(p.weekly==='주 1회')p.classIds=p.classIds.slice(0,1);
        else if(p.classIds.length!==2||new Set(p.classIds.map(id=>roster?.classes.find(c=>c.id===id)?.day)).size!==2)
          return notice('주 2회 수업은 서로 다른 요일의 반을 선택하세요.','bw37Class2');
        if(!p.verifiedAt)return notice('보호자 확인일을 입력하세요.','bw37Verified');
        if(!p.evidence)return notice('보호자 확인 증빙을 입력하세요.','bw37Evidence');
      }else{
        Object.assign(p,{classIds:[],weekly:'미정',relation:'미확인',verifiedAt:'',evidence:''});
      }
      if((waitingTable||!roster)&&!window.confirm('아직 '+[!roster?'기존 명단':'',waitingTable?'학생 관리표':''].filter(Boolean).join('과 ')+
        '을 확인하지 못했습니다. '+(waitingTable?'정규생 DB에만 먼저 저장할까요?':'저장할까요?')))return;
      let track;
      try{track=trackerRow(p)}
      catch(err){if($('t68Channels'))$('t68Channels').open=true;return notice(failure(err))}
      saving=true;feedback.textContent='학생 정보를 저장하고 있습니다…';
      const controls=Array.from(form.elements).filter(el=>!el.disabled);
      controls.forEach(el=>el.disabled=true);
      try{
        const ack=track?await ctx.call('staff66Enroll',ctx.token,p,track):await ctx.call('staff37SaveStudent',ctx.token,p);
        if(!current())return;
        if(!ack?.ok||!ack.id||!Number.isInteger(ack.revision))throw Error('저장 결과를 확인할 수 없습니다.');
        success(p,ack,track);
      }catch(err){
        if(!current()||expired(err))return;
        const message=failure(err);
        if(/연결|응답|저장 결과|다시 등록|이미|같은 이름|중복/.test(message)){
          feedback.textContent='명단에서 저장 여부를 확인하고 있습니다…';
          try{
            const fresh=await ctx.call('staff37ListStudents',ctx.token);
            if(!current())return;
            roster=fresh;ctx.changed?.(null);ctx.readBack?.(fresh);
            if(duplicate(p))return;
          }catch(readError){if(!current()||expired(readError))return}
          notice(message+' 다시 등록하기 전에 정규생 DB를 확인하세요.');
        }else notice(message);
      }finally{
        saving=false;controls.forEach(el=>el.disabled=false);
        if(current()&&!finished){
          if(!roster&&!waitingDB)$('t68Retry').hidden=false;
          if(!tracker&&!waitingTable)syncOptions();
        }
      }
    };
  }
  function studentRows(records,editable){
    if(!records.length)return '<tr><td colspan="6" class="bw37-empty">검색 결과가 없습니다.</td></tr>';
    return records.map(s=>{
      const label=(s.classIds?.length?s.classIds.join(' · '):s.classId)||'협의 전';
      return '<tr><td><strong>'+esc(s.child)+'</strong><small>'+esc(s.birth||'생년월일 확인 전')+'</small><small>'+esc(s.id)+'</small></td>'+
        '<td>'+esc(label)+'</td><td>'+esc(s.guardian||'—')+'</td>'+
        '<td>'+esc(s.phone||'—')+'</td>'+
        '<td><span class="bw37-pill">'+esc(s.status==='임시등록'?'기본정보 접수':s.status)+'</span></td><td>'+
        (s.source==='직접 등록'?(editable?'<button type="button" class="btn btn-outline btn-small" data-bw37-edit="'+esc(s.id)+'">수정</button>'+
          (s.status==='임시등록'?' <button type="button" class="btn btn-outline btn-small" data-bw37-promote="'+esc(s.id)+'">정규 전환</button>':''):'직접 등록'):
          '<span class="bw37-origin">온라인 등록 원본</span>')+'</td></tr>';
    }).join('');
  }
  async function renderStudents(root,context){
    if(context.direct&&context.edit)return renderDirect(root,context);
    root.innerHTML='<div class="t63-head"><h2 class="page-title">정규생 DB</h2><div class="t63-actions" id="bw66Actions"></div></div>'+
      '<p class="page-description">등록된 학생을 검색해 반이나 재원 상태를 변경할 수 있습니다.</p>'+
      '<div class="bw37-notice">보호자 확인과 반 배정을 마친 재원생이 출결·정원에 반영됩니다. 온라인 계약은 조회만 가능합니다.</div>'+
      '<div id="bw37StudentApp" class="bw37-loading">아이 정보를 불러오는 중입니다…</div>';
    const response=context.roster||await context.call('staff37ListStudents',context.token);
    if(!context.isCurrent())return;
    let manual=response.manual||[],online=response.online||[],inquiries=response.inquiries||[];
    const classes=response.classes||[],host=$('bw37StudentApp');
    host.classList.remove('bw37-loading');
    host.innerHTML='<details class="panel bw37-inquiry-import"><summary>홈페이지 상담 불러오기</summary>'+
      '<p class="bw37-help">홈페이지에 접수된 상담을 선택하면 아이 이름과 연락처를 자동으로 채웁니다. 나머지 정보는 상담 후 입력해 주세요.</p>'+
      '<div class="bw37-actions"><select id="bw37ConsultSelect" aria-label="상담 접수 선택"><option value="">최근 상담 접수 선택</option>'+
       inquiries.map(x=>'<option value="'+esc(x.receipt)+'">'+esc(x.child+' · '+x.phone+' · '+x.receipt)+'</option>').join('')+
      '</select><button type="button" id="bw37ImportInquiry" class="btn btn-outline">아이 정보로 가져오기</button></div></details>'+
      studentEditor(classes)+
      '<section class="panel bw37-student-list"><div class="bw37-title-row"><div><h3>전체 학생</h3><p class="bw37-help">온라인 등록을 마친 아이와 직접 등록한 아이를 함께 확인할 수 있습니다.</p></div>'+
      '<span id="bw37StudentCount" class="bw37-pill"></span></div>'+
      '<div class="bw37-fields"><label>아이 검색 <input type="search" id="bw37StudentSearch" placeholder="학생·보호자·전화번호·ID"></label>'+
      '<label>반별 보기 <select id="bw37StudentClass"><option value="">전체 클래스</option>'+
      opts(classes.map(x=>({value:x.id,label:x.id})),'')+'</select></label>'+
      '<label>운영 상태 <select id="bw37StudentState"><option value="">전체 상태</option>'+
      opts(['임시등록','재원','휴원','퇴원','온라인 등록확정'].map(x=>({value:x,label:x})),'')+'</select></label></div>'+
      '<div class="table-scroll"><table class="data-table"><thead><tr>'+
      '<th>아이 이름</th><th>수업반</th><th>보호자</th><th>연락처</th><th>상태</th><th>관리</th>'+
      '</tr></thead><tbody id="bw37StudentRows"></tbody></table></div></section>';

    const contacts=context.contactsAPI,actions=$('bw66Actions');
    let tracker=context.tracker,selected=null,waitingForTable=!!context.pendingTable;
    const byId=id=>id&&tracker?.records.find(r=>r.contacts[7]===id);
    function shortcut(id,label,on,primary=false){
      const b=document.createElement('button');b.type='button';b.id=id;b.textContent=label;
      b.className=primary?'t63-add':'t63-light';b.onclick=on;actions.append(b);
    }
    if(context.reload)shortcut('bw66Reload','DB 새로고침',context.reload);
    if(context.back&&context.edit)shortcut('bw66Tracker','학생 관리표',context.back);
    if(context.edit&&context.contactsAPI)shortcut('bw66New','＋ 정규 등록',()=>{
      if(!canReplace())return;
      reset();regular();$('bw37Child').focus();
    },true);
    function regular(){
      $('bw37Status').value='재원';
      if($('bw37Weekly').value==='미정')$('bw37Weekly').value='주 1회';
      $('bw37Class1').closest('details').open=true;
    }
    function editProfile(student,promote){
      setStudent(student);
      if(promote&&student.status==='임시등록'){
        regular();edited=true;
        $('bw37StudentFeedback').textContent='반과 보호자 확인 내용을 입력한 뒤 저장해야 정규 등록이 확정됩니다.';
      }
    }
    function connection(r,existing=false){
      selected=r||null;
      const place=$('bw66ContactSlot');if(!place)return;
      if(!tracker){
        place.textContent=waitingForTable?'학생 관리표를 불러오는 중입니다.':context.contactsAPI?'학생 관리표에 연결되지 않았습니다. 이 화면에서는 정규생 DB만 저장합니다.':'';
        return;
      }
      place.innerHTML='<label class="t66-sync"><input type="checkbox" id="bw66Sync" '+(r||!existing?'checked':'')+'>'+
        (r?'학생 관리표 '+esc(r.row)+'행에도 기본정보·연락 채널·등록 상태·반 반영':'학생 관리표에도 새 행 추가')+'</label>'+
        '<div id="bw66ChannelGroup">'+contacts.fields(r?.contacts||contacts.blank(),false,true)+'</div>';
      $('bw66Sync').onchange=()=>{$('bw66ChannelGroup').hidden=!$('bw66Sync').checked};
      $('bw66Sync').onchange();
    }
    function reset(){
      $('bw37StudentForm').reset();$('bw37StudentId').value='';$('bw37StudentRevision').value='0';
      $('bw37InquiryReceipt').value='';$('bw37InquiryConnection').hidden=true;
      $('bw37InquiryConnection').textContent='';$('bw37Joined').value=today();
      $('bw37Status').value='임시등록';$('bw37Weekly').value='미정';$('bw37Relation').value='미확인';
      $('bw37Class1').value='';$('bw37Class2').value='';
      $('bw37StudentFeedback').textContent='';$('bw37StudentEditor').open=true;
      $('bw37Class1').closest('details').open=false;connection(null);
    }
    function setStudent(p,r=byId(p.id)){
      reset();
      for(const [key,id] of Object.entries(fieldMap)){
        if(key==='revision'&&p.revision!==undefined)$(id).value=String(p.revision);
        else if(p[key]!==undefined && p[key]!==null)$(id).value=$(id).type==='date'?isoDate(p[key]):String(p[key]);
      }
      connection(r,!!p.id);
      const assigned=p.classIds||[];
      $('bw37Class1').value=assigned[0]||p.classId||'';
      $('bw37Class2').value=assigned[1]||'';
      if(assigned.length)$('bw37Class1').closest('details').open=true;
      if(p.inquiryReceipt){
        $('bw37InquiryConnection').hidden=false;
        $('bw37InquiryConnection').textContent='상담 접수번호: '+p.inquiryReceipt;
      }
      $('bw37StudentEditor').scrollIntoView({behavior:'smooth',block:'start'});
    }
    function list(){
      const q=norm($('bw37StudentSearch').value),
        classId=$('bw37StudentClass').value,status=$('bw37StudentState').value;
      const records=manual.concat(online).filter(s=>
        (!q||[s.id,s.child,s.guardian,s.phone,s.email,...(byId(s.id)?.contacts||[])].some(x=>norm(x).includes(q)))&&
        (!status||s.status===status)&&
        (!classId||s.classIds?.includes(classId)||s.classId===classId));
      $('bw37StudentRows').innerHTML=studentRows(records,context.edit!==false);
      $('bw37StudentCount').textContent=records.length+'명';
      $('bw37StudentRows').querySelectorAll('[data-bw37-edit],[data-bw37-promote]').forEach(button=>{
        button.onclick=()=>{
          const target=manual.find(s=>s.id===(button.dataset.bw37Edit||button.dataset.bw37Promote));
          if(target&&canReplace())editProfile(target,button.dataset.bw37Promote);
        };
      });
    }
    ['bw37StudentSearch','bw37StudentClass','bw37StudentState'].forEach(id=>{
      $(id).addEventListener(id==='bw37StudentSearch'?'input':'change',list);
    });
    if(context.edit===false){
      $('bw37StudentEditor').remove();
      host.querySelector('.bw37-inquiry-import').remove();
      list();
      return;
    }
    const form=$('bw37StudentForm');
    let edited=false,saving=false;
    function tablePicker(){
      $('bw69Import')?.remove();
      if(!context.edit||!contacts)return;
      const picker=document.createElement('details');
      picker.id='bw69Import';picker.className='panel bw37-inquiry-import';
      const summary=document.createElement('summary');
      picker.append(summary);host.prepend(picker);
      if(!tracker){
        summary.textContent=waitingForTable?'학생 관리표 불러오는 중…':'학생 관리표 연결 확인';
        picker.insertAdjacentHTML('beforeend','<p class="bw37-help">'+(waitingForTable?
          '먼저 정규생 DB에서 학생을 조회할 수 있습니다.':'정규생 DB만 열렸습니다. 관리표를 다시 불러오려면 DB 새로고침을 눌러 주세요.')+'</p>');
        return;
      }
      summary.textContent='학생 관리표에서 불러오기 · '+tracker.records.length+'명';
      picker.insertAdjacentHTML('beforeend',
        '<p class="bw37-help">운영 시트의 상담·체험 학생을 선택하세요. 이미 연결된 학생은 기존 등록 정보가 열립니다. 저장 전에는 명단이 바뀌지 않습니다.</p>'+
        '<div class="bw37-fields"><label>이름·연락처·채널 검색<input type="search" autocomplete="off" id="bw69Search" placeholder="이름 또는 전화번호 끝 네 자리"></label>'+
        '<label>운영 시트에서 선택<select id="bw69Choice"></select></label>'+
        '<div class="bw37-actions"><button type="button" class="t63-add" id="bw69Fill">학생 정보 불러오기</button></div></div>');
      const find=$('bw69Search'),choice=$('bw69Choice'),fill=$('bw69Fill');
      function filter(){
        const q=norm(find.value);
        const records=tracker.records.filter(r=>!q||[r.v[0],r.v[4],r.v[5],...r.contacts].some(x=>norm(x).includes(q)));
        choice.innerHTML='<option value="">'+(records.length?records.length+'명 중 선택':'검색 결과 없음')+'</option>'+
          opts(records.map(r=>({value:String(r.row),label:[r.v[0],digits(r.v[5]).slice(-4),r.v[7]||r.v[2],r.contacts[7]?'연결됨':'',r.row+'행'].filter(Boolean).join(' · ')})),'');
        if(q&&records.length===1)choice.value=String(records[0].row);
        fill.disabled=!choice.value;
      }
      find.oninput=filter;choice.onchange=()=>{fill.disabled=!choice.value};filter();
      fill.onclick=()=>{
        const row=tracker.records.find(r=>r.row===Number(choice.value));
        if(!row||!canReplace())return;
        picker.open=false;
        openFromTable(row,false);
      };
    }
    if(context.contactsAPI){
      $('bw37Note').closest('label').insertAdjacentHTML('beforebegin','<div id="bw66ContactSlot"></div>');
      if(!context.inquiries||!inquiries.length)host.querySelector('.bw37-inquiry-import').hidden=true;
      window.BW57Workspace?.setGuard(()=>saving?'저장 중입니다. 이동할까요?':edited?'작성한 내용을 저장하지 않고 이동할까요?':'');
    }
    $('bw37Status').onchange=()=>{
      if($('bw37Status').value==='재원')$('bw37Class1').closest('details').open=true;
    };
    form.addEventListener('input',()=>{edited=true});
    form.addEventListener('reset',()=>{edited=false});
    function canReplace(){
      if(saving)return false;
      return !edited||window.confirm('작성 중인 수강생 정보를 버리고 다른 기록을 열까요?');
    }
    $('bw37NewStudent').onclick=()=>{if(canReplace())reset()};
    $('bw37ImportInquiry').onclick=()=>{
      const receipt=$('bw37ConsultSelect').value;
      const source=inquiries.find(x=>x.receipt===receipt);
      if(!source)return context.toast('상담 접수번호를 선택해 주세요.',true);
      if(!canReplace())return;
      const same=s=>norm(s.child)===norm(source.child)&&digits(source.phone)&&digits(s.phone)===digits(source.phone);
      const existing=manual.concat(online).filter(s=>s.inquiryReceipt===receipt||same(s));
      if(existing.length){
        $('bw37StudentSearch').value=existing[0].child;list();
        if(existing.length===1&&manual.includes(existing[0]))setStudent(existing[0]);
        else $('bw37StudentRows').scrollIntoView({block:'center'});
        return context.toast('이미 등록된 학생입니다. 기존 정보를 확인하세요.');
      }
      const linked=tracker?.records.filter(r=>same({child:r.v[0],phone:r.v[5]}))||[];
      if(linked.length>1||linked[0]?.contacts[7])return context.toast('학생 관리표에서 기존 학생의 등록 정보를 확인하세요.',true);
      const found=linked[0];
      reset();
      if(found){
        connection(found);
        $('bw37Birth').value=found.v[1]||'';
        $('bw37Joined').value=found.v[2]||today();
        $('bw37Email').value=found.contacts[5]||'';
      }
      edited=true;
      $('bw37InquiryReceipt').value=receipt;
      if(form.elements.channel6)form.elements.channel6.value=receipt;
      $('bw37InquiryConnection').hidden=false;
      $('bw37InquiryConnection').textContent='상담 접수번호: '+receipt;
      $('bw37Child').value=source.child||'';
      $('bw37Guardian').value=source.guardian||found?.v[4]||'';
      $('bw37Phone').value=String(source.phone||'').replace(/[^0-9]/g,'');
      $('bw37Weekly').value=['주 1회','주 2회'].includes(source.weekly)?source.weekly:'미정';
      $('bw37StudentFeedback').textContent='상담 내용을 불러왔습니다. 확인한 뒤 기본정보를 저장해 주세요.';
      $('bw37StudentEditor').scrollIntoView({behavior:'smooth',block:'start'});
    };
    $('bw37StudentForm').onsubmit=async e=>{
      e.preventDefault();
      if(saving)return;
      if(waitingForTable){
        $('bw37StudentFeedback').textContent='학생 관리표를 확인한 뒤 저장해 주세요. 입력한 내용은 유지됩니다.';
        return;
      }
      const payload=readStudent();
      const feedback=$('bw37StudentFeedback');
      if(payload.status==='재원'){
        if(payload.relation==='미확인'){feedback.textContent='보호자 관계를 선택하세요.';$('bw37Relation').focus();return}
        if(payload.weekly==='미정'||payload.classIds.length!==(payload.weekly==='주 2회'?2:1)){
          feedback.textContent='수업 횟수와 배정한 반 수를 확인하세요.';
          $('bw37Class1').closest('details').open=true;return;
        }
        if(!payload.birth||!payload.evidence||!payload.verifiedAt||!payload.classIds.length){
          $('bw37StudentFeedback').textContent='등록을 확정하려면 생년월일·수업반·보호자 확인 서류가 필요합니다.';
          $('bw37Class1').closest('details').open=true;return;
        }
      }
      let track=null;
      if(tracker&&$('bw66Sync')?.checked){
        const record=selected,v=record?record.v.slice():Array(16).fill('');
        if(!record){
          v[2]=payload.joined;
          const already=tracker.records.some(r=>norm(r.v[0])===norm(payload.child)&&
            ((r.v[5]&&digits(r.v[5])===digits(payload.phone))||(r.v[1]&&r.v[1]===payload.birth)));
          if(already){feedback.textContent='학생 관리표에 같은 학생이 있습니다. 해당 행에서 정규 등록을 열어 주세요.';return}
        }
        let extra;
        try{extra=contacts.validate(contacts.read(form,record?.contacts||contacts.blank()))}
        catch(err){feedback.textContent=err.message;return}
        track={row:record?.row||0,rev:record?.rev||'',v,contacts:extra};
      }
      const enabled=Array.from(form.elements).filter(el=>!el.disabled);
      saving=true;
      enabled.forEach(el=>el.disabled=true);
      $('bw37StudentFeedback').textContent='아이 정보를 저장하는 중입니다…';
      let saved=false;
      try{
        const ack=track?await context.call('staff66Enroll',context.token,payload,track):
          await context.call('staff37SaveStudent',context.token,payload);
        if(!context.isCurrent())return;
        if(ack?.ok!==true||!ack.id||!Number.isInteger(ack.revision))throw Error('저장 결과를 확인할 수 없습니다. 다시 저장하기 전에 명단을 새로고침하세요.');
        saved=true;
        const student={...payload,id:ack.id,revision:ack.revision,phone:digits(payload.phone),email:payload.email.toLowerCase(),source:'직접 등록'};
        const pos=manual.findIndex(s=>s.id===student.id);
        if(pos<0)manual.unshift(student);else manual[pos]=student;
        if(ack.tracker){tracker=ack.tracker;context.changed?.(tracker)}
        const missed=track&&!ack.tracker;
        if(missed){tracker=null;context.changed?.(null)}
        tablePicker();
        reset();
        for(const field of ['bw37StudentSearch','bw37StudentClass','bw37StudentState'])$(field).value='';
        list();
        const message=missed?'정규생 DB는 저장됐습니다. 학생 관리표를 새로고침하고 해당 행의 정규 등록에서 기존 학생을 연결하세요. '+(ack.trackerError||''):
          ack.tracker?.auditWarning?'두 명단을 저장했습니다. 이용 기록을 확인해 주세요.':
          track?'정규생 DB와 학생 관리표를 저장했습니다.':'정규생 DB에 저장했습니다.';
        if(!missed)$('bw37StudentEditor').open=false;
        $('bw66Result')?.remove();
        const result=document.createElement('p');result.id='bw66Result';result.setAttribute('role','status');
        result.className=missed?'t63-warn':'t66-ok';result.textContent=message;
        host.prepend(result);result.scrollIntoView({block:'center'});
        context.toast(message,!!missed);
      }catch(err){
        if(!context.isCurrent())return;
        const message=saved?'정규생 DB에 저장되었습니다. 새로고침하여 명단을 확인하세요.':failure(err);
        feedback.textContent=message;context.toast(message,true);
        if(/로그인이 필요|시간이 만료|권한이 중지/.test(message))context.expired?.();
      }finally{saving=false;enabled.forEach(el=>el.disabled=false);}
    };
    reset();list();tablePicker();
    if(waitingForTable)context.pendingTable.then(fresh=>{
      if(!context.isCurrent())return;
      waitingForTable=false;tracker=fresh;
      const id=$('bw37StudentId').value;
      connection(byId(id),!!id);tablePicker();list();
      if($('bw37StudentFeedback').textContent.startsWith('학생 관리표를 확인한 뒤'))
        $('bw37StudentFeedback').textContent=tracker?'관리표를 불러왔습니다. 확인 후 저장하세요.':'정규생 DB에만 저장할 수 있습니다.';
    });
    if(context.contactsAPI)$('bw37StudentEditor').open=false;
    if(context.focusId){
      const found=manual.find(s=>s.id===context.focusId);
      $('bw37StudentSearch').value=context.focusId;list();
      if(found)editProfile(found,context.promote);
      else if(!online.some(s=>s.id===context.focusId))context.toast('학생번호로 조회되지 않았습니다. 명단을 새로고침해 주세요.',true);
      return;
    }
    function openFromTable(r,regularMode){
      const [child,birth,joined,,guardian,phone]=r.v;
      const id=r.contacts?.[7];
      const matches=manual.concat(online).filter(s=>id?s.id===id:
        norm(child)===norm(s.child)&&((digits(phone)&&digits(phone)===digits(s.phone))||(birth&&birth===s.birth)));
      if(id||matches.length){
        const target=matches[0];
        if(matches.length===1&&manual.includes(target)&&(!byId(target.id)||byId(target.id).row===r.row)&&
          (id||window.confirm('같은 이름과 연락처 또는 생년월일의 학생이 있습니다. 기존 학생을 열어 연결할까요?'))){
          setStudent(target,r);
          if(!id){edited=true;$('bw37StudentFeedback').textContent='기존 정보와 비교 후 저장하면 관리표와 연결됩니다.'}
        }else{
          $('bw37StudentSearch').value=id||child;list();
          context.toast('중복 등록을 막기 위해 기존 명단을 열었습니다. 원본과 학생번호를 확인하세요.',true);
          $('bw37StudentRows').scrollIntoView({block:'center'});
        }
        return;
      }
      const ref=inquiries.find(i=>i.receipt===r.contacts?.[6]&&i.child===child&&digits(i.phone)===digits(phone));
      setStudent({child,birth,joined:joined||today(),guardian,phone,email:r.contacts?.[5]||'',inquiryReceipt:ref?.receipt||''},r);
      if(regularMode)regular();
      edited=true;
      $('bw37StudentFeedback').textContent=regularMode?'관리표에서 가져왔습니다. 보호자 확인과 반 배정을 마친 뒤 저장하세요.':
        '관리표에서 불러왔습니다. 기본정보만 저장하거나 운영 상태에서 재원을 선택해 반을 배정하세요.';
    }
    if(context.fromTracker)return openFromTable(context.fromTracker,true);
    if(context.prefillReceipt){
      const match=inquiries.find(x=>x.receipt===context.prefillReceipt);
      if(match){
        $('bw37ConsultSelect').value=match.receipt;
        $('bw37ImportInquiry').click();
      }else context.toast('최근 접수 목록에서 찾지 못했습니다. 학생 관리표에서 이름으로 검색하세요.',true);
    }
  }
  const imageOptions=value=>opts(imageChoices.map(x=>({value:x[0],label:x[1]})),value);
  function themeEditor(){
    return '<section class="panel bw37-theme-editor"><h3>월간 체험 주제 관리</h3>'+
      '<p class="bw37-help">체험 주제 세 가지를 작성한 뒤 공개 여부를 선택해 주세요. 공개한 내용만 홈페이지에 표시됩니다.</p>'+
      '<form id="bw37ExperienceForm" class="stack"><div class="bw37-fields">'+
      '<label>적용 월 <input id="bw37ExperienceMonth" type="month" required></label>'+
      '<label>공개 상태 <select id="bw37ExperienceStatus">'+opts(['초안','공개','보관'].map(x=>({value:x,label:x})),'초안')+'</select></label>'+
      '</div><label>월간 제목 <input id="bw37ExperienceHeading" maxlength="85" placeholder="예: 2월, 상상 속 색과 소리를 만나요."></label>'+
      '<label>월간 소개 <textarea id="bw37ExperienceIntro" maxlength="250" rows="2" placeholder="보호자에게 보여 줄 소개 문장을 적어 주세요."></textarea></label>'+
      '<div id="bw37ExperienceCards"></div>'+
      '<div class="bw37-actions"><button type="submit" class="btn btn-primary">체험 테마 저장</button>'+
      '<button type="button" class="btn btn-outline" id="bw37ExperienceNew">다른 월 작성</button>'+
      '<button type="button" class="btn btn-outline" id="bw37UseShared">내부 수업 주제 가져오기</button>'+
      '<span id="bw37ExperienceFeedback" class="bw37-help" role="status"></span></div>'+
      '<input id="bw37ExperienceRevision" type="hidden" value="0"></form></section>';
  }
  function cardsEditor(cards){
    return cards.map((card,i)=>'<fieldset class="bw37-theme-card"><legend>체험 테마 '+(i+1)+'</legend>'+
      '<div class="bw37-fields"><label>테마 이름 <input id="bw37Title'+i+'" maxlength="65" value="'+esc(card.title)+'" placeholder="테마 제목"></label>'+
      '<label>일러스트 선택 <select id="bw37Image'+i+'">'+imageOptions(card.image)+'</select></label></div>'+
      '<label>소개 문장 <textarea id="bw37Description'+i+'" maxlength="195" rows="2">'+esc(card.description)+'</textarea></label>'+
      '<label>키워드 <input id="bw37Tags'+i+'" maxlength="90" value="'+esc(card.tags)+'" placeholder="예: 자연 · 호기심 · 발견"></label>'+
      '<div class="bw37-image-preview"><img src="/assets/img/'+(card.image==='story-book'?'story-book.webp':esc(card.image)+'.webp')+
      '" alt="선택한 수업 테마 일러스트" data-bw37-preview="'+i+'" loading="lazy"></div></fieldset>').join('');
  }
  async function renderExperiences(root,context){
    root.innerHTML='<h2 class="page-title">월간 체험 테마</h2>'+
      '<p class="page-description">매달 소개할 체험 주제를 작성하고 홈페이지에 공개할 월을 선택해 주세요.</p>'+
      '<div class="bw37-notice">교사용 놀이 계획은 ‘월간 오감놀이 계획’에서 관리합니다. 홈페이지에는 공개한 체험 주제만 표시됩니다.</div>'+
      '<div id="bw37ExperienceApp" class="bw37-loading">체험 주제를 불러오는 중입니다…</div>';
    const result=await Promise.all([context.call('staff37ListExperiences',context.token),
      context.call('staff20Themes',context.token)]);
    if(!context.isCurrent())return;
    let current=result[0],shared=result[1]||[];
    const host=$('bw37ExperienceApp');
    host.innerHTML=themeEditor()+'<section class="panel"><h3>작성한 체험 주제</h3>'+
      '<p class="bw37-help">수정할 월을 선택해 주세요. 현재 홈페이지에 표시되는 월에는 ‘공개 중’ 표시가 붙습니다.</p>'+
      '<div id="bw37ExperienceList"></div></section>';
    let rows=current.rows||[];
    function newMonth(){
      const month=today().slice(0,7);
      $('bw37ExperienceForm').reset();$('bw37ExperienceMonth').value=month;
      $('bw37ExperienceStatus').value='초안';$('bw37ExperienceRevision').value='0';
      $('bw37ExperienceCards').innerHTML=cardsEditor([0,1,2].map((_,i)=>({
        title:'',description:'',tags:'',image:['welcome','snowy','colors'][i]})));
      bindImages();
    }
    function setExperience(item){
      newMonth();
      $('bw37ExperienceMonth').value=item.month;
      $('bw37ExperienceStatus').value=item.status;
      $('bw37ExperienceHeading').value=item.heading;
      $('bw37ExperienceIntro').value=item.intro;
      $('bw37ExperienceRevision').value=String(item.revision);
      $('bw37ExperienceCards').innerHTML=cardsEditor(item.cards);
      bindImages();
      $('bw37ExperienceForm').scrollIntoView({behavior:'smooth',block:'start'});
    }
    function bindImages(){
      host.querySelectorAll('[id^=bw37Image]').forEach(el=>{
        el.onchange=()=>{
          const index=el.id.replace('bw37Image','');
          const img=host.querySelector('[data-bw37-preview="'+index+'"]');
          if(img)img.src='/assets/img/'+(el.value==='story-book'?'story-book.webp':el.value+'.webp');
        };
      });
    }
    function draw(){
      $('bw37ExperienceList').innerHTML=rows.length?rows.map(r=>
        '<div class="bw37-month-row"><div><strong>'+esc(r.month)+' · '+esc(r.heading||'미작성')+'</strong>'+
        '<span>'+esc(r.month===current.published?'홈페이지 공개 중':r.status)+'</span></div>'+
        '<button type="button" class="btn btn-outline btn-small" data-bw37-month="'+esc(r.month)+'">수정</button></div>').join(''):
        '<div class="bw37-empty">작성한 테마가 없습니다. 위에서 첫 달을 등록해 주세요.</div>';
      host.querySelectorAll('[data-bw37-month]').forEach(b=>b.onclick=()=>{
        const item=rows.find(r=>r.month===b.dataset.bw37Month);
        if(item)setExperience(item);
      });
    }
    $('bw37ExperienceNew').onclick=newMonth;
    $('bw37UseShared').onclick=()=>{
      const month=$('bw37ExperienceMonth').value,
        topic=shared.find(x=>x.month===month&&x.status==='확정');
      if(!topic)return context.toast('선택한 달에 확정된 내부 공통 주제가 없습니다.',true);
      $('bw37ExperienceHeading').value=topic.theme||'';
      $('bw37ExperienceIntro').value=topic.activity||'';
      context.toast('내부 공통 주제의 제목과 활동 소개를 가져왔습니다. 세 가지 체험 내용을 확인해 주세요.');
    };
    $('bw37ExperienceForm').onsubmit=async e=>{
      e.preventDefault();
      const form=$('bw37ExperienceForm'),submit=form.querySelector('button[type=submit]');
      const payload={month:$('bw37ExperienceMonth').value,
        status:$('bw37ExperienceStatus').value,heading:$('bw37ExperienceHeading').value,
        intro:$('bw37ExperienceIntro').value,revision:Number($('bw37ExperienceRevision').value||0),
        cards:[0,1,2].map(i=>({title:$('bw37Title'+i).value,
          description:$('bw37Description'+i).value,
          tags:$('bw37Tags'+i).value,image:$('bw37Image'+i).value}))};
      submit.disabled=true;$('bw37ExperienceFeedback').textContent='테마를 저장하고 있습니다…';
      try{
        await context.call('staff37SaveExperience',context.token,payload);
        current=await context.call('staff37ListExperiences',context.token);
        if(!context.isCurrent())return;
        rows=current.rows||[];const item=rows.find(r=>r.month===payload.month);
        if(item)setExperience(item);draw();
        context.toast(payload.status==='공개'?'홈페이지에 공개할 월을 변경했습니다.':'체험 테마를 저장했습니다.');
        $('bw37ExperienceFeedback').textContent=payload.status==='공개'?
          '공개 자료가 업데이트되었습니다. 홈페이지에서는 연결된 캐시 시간이 지나면 반영됩니다.':'저장했습니다.';
      }catch(err){$('bw37ExperienceFeedback').textContent=failure(err);context.toast(failure(err),true);}
      finally{submit.disabled=false;}
    };
    newMonth();draw();
  }
  global.BW37Academic=Object.freeze({renderStudents,renderExperiences});
})(window);
