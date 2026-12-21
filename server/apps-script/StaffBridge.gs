/**
 * Bridge Wonder V27 — optional GitHub-owned UI transport.
 *
 * Applies only to the private Staff Administration Apps Script project, never Public Registration.
 * All functions here delegate to existing Code.gs / Payroll.gs authorization.
 * IMPORTANT: this IS a Google Apps Script HTTP API. It must NOT be deployed if all APIs are disallowed.
 *
 * Google ContentService's redirect/CORS and current public web app accessibility
 * must be tested on real browser/accounts before activating this mode.
 */
const BW27_METHODS_ = Object.freeze({
  staffLoginStart: staffLoginStart,
  staffLoginVerify: staffLoginVerify,
  staff23PasswordLogin: staff23PasswordLogin,
  staff23PasswordStartEnrollment: staff23PasswordStartEnrollment,
  staff23PasswordCompleteEnrollment: staff23PasswordCompleteEnrollment,
  staff30IssueTemporaryPassword: staff30IssueTemporaryPassword,
  staff30ChangeOwnPassword: staff30ChangeOwnPassword,
  staffCurrentUser: staffCurrentUser,
  staffLogout: staffLogout,
  staffDashboard: staffDashboard,
  staffTrafficInsights: staffTrafficInsights,
  staffListInquiries: staffListInquiries,
  staffUpdateInquiry: staffUpdateInquiry,
  staffListRegistrations: staffListRegistrations,
  staffListClasses: staffListClasses,
  staff22GetCourseSettings: staff22GetCourseSettings,
  staff22SaveCourseSettings: staff22SaveCourseSettings,
  staffSaveClass: staffSaveClass,
  staffListRoster: staffListRoster,
  staffListAttendance: staffListAttendance,
  staffSaveAttendance: staffSaveAttendance,
  staffListUsers: staffListUsers,
  staffSaveUser: staffSaveUser,
  staff24SavePermissions: staff24SavePermissions,
  staff24ResetPermissions: staff24ResetPermissions,
  staffListAudit: staffListAudit,
  staffBackupNow: staffBackupNow,
  staffListOperations: staffListOperations,
  staff32ListCompliance: staff32ListCompliance,
  staff32SaveCompliance: staff32SaveCompliance,
  staff32ListRefunds: staff32ListRefunds,
  staff32SaveRefund: staff32SaveRefund,
  staff32DownloadInspectionPdf: staff32DownloadInspectionPdf,
  staffSaveOperation: staffSaveOperation,
  staffListTuition: staffListTuition,
  staffAppendTuition: staffAppendTuition,
  staffListDailyChecks: staffListDailyChecks,
  staffSaveDailyCheck: staffSaveDailyCheck,
  staffListHandoffs: staffListHandoffs,
  staffSaveHandoff: staffSaveHandoff,
  staffListStaffCompliance: staffListStaffCompliance,
  staffSaveStaffCompliance: staffSaveStaffCompliance,
  staffDocTypes: staffDocTypes,
  staffDocHistory: staffDocHistory,
  staffDocSources: staffDocSources,
  staffDocPreview: staffDocPreview,
  staffDocGenerate: staffDocGenerate,
  staffDocDownload: staffDocDownload,
  staffDocSend: staffDocSend,
  staff20Capacity: staff20Capacity,
  staff20SetCapacity: staff20SetCapacity,
  staff20Waitlist: staff20Waitlist,
  staff20SaveWaitlist: staff20SaveWaitlist,
  staff20Makeups: staff20Makeups,
  staff20SaveMakeup: staff20SaveMakeup,
  staff20Themes: staff20Themes,
  staff20SaveTheme: staff20SaveTheme,
  staff63StudentList: staff63StudentList,
  staff66Enroll: staff66Enroll,
  staff63StudentSave: staff63StudentSave,
  staff37ListStudents: staff37ListStudents,
  staff37SaveStudent: staff37SaveStudent,
  staff37ListExperiences: staff37ListExperiences,
  staff37SaveExperience: staff37SaveExperience,
  staff20ActionCenter: staff20ActionCenter,
  staff49FinanceRead: staff49FinanceRead,
  staff49FinanceSaveSettings: staff49FinanceSaveSettings,
  staff49FinanceSaveEntry: staff49FinanceSaveEntry,
  staff49FinanceVoidEntry: staff49FinanceVoidEntry,
  staff45ListLessonPlans: staff45ListLessonPlans,
  staff45BeginLessonPlan: staff45BeginLessonPlan,
  staff45AppendLessonPlanChunk: staff45AppendLessonPlanChunk,
  staff45FinishLessonPlan: staff45FinishLessonPlan,
  staff45DownloadLessonPlan: staff45DownloadLessonPlan,
  staff45UpdateLessonPlan: staff45UpdateLessonPlan,
  staff45ArchiveLessonPlan: staff45ArchiveLessonPlan,
  staff51ListContent: staff51ListContent,
  staff51SaveContent: staff51SaveContent,
  staff51ArchiveContent: staff51ArchiveContent,
  staff55SystemStatus: function(...args){if(typeof staff55SystemStatus!=='function')throw Error('V55 통합 모듈 설치 및 재배포가 필요합니다.');return staff55SystemStatus(...args);},
  staff55ReadPricing: function(...args){if(typeof staff55ReadPricing!=='function')throw Error('V55 통합 모듈 설치 및 재배포가 필요합니다.');return staff55ReadPricing(...args);},
  staff55SavePricing: function(...args){if(typeof staff55SavePricing!=='function')throw Error('V55 통합 모듈 설치 및 재배포가 필요합니다.');return staff55SavePricing(...args);},
  staff55PublishPricing: function(...args){if(typeof staff55PublishPricing!=='function')throw Error('V55 통합 모듈 설치 및 재배포가 필요합니다.');return staff55PublishPricing(...args);},
  staff56PlanningRead: function(...args){if(typeof staff56PlanningRead!=='function')throw Error('V56 운영계획 모듈 설치 및 재배포가 필요합니다.');return staff56PlanningRead(...args);},
  staff56PlanningSave: function(...args){if(typeof staff56PlanningSave!=='function')throw Error('V56 운영계획 모듈 설치 및 재배포가 필요합니다.');return staff56PlanningSave(...args);},
  staff58WorkspaceSnapshot: function(...args){if(typeof staff58WorkspaceSnapshot!=='function')throw Error('V58 업무 허브 모듈 설치 및 재배포가 필요합니다.');return staff58WorkspaceSnapshot(...args);},
  payrollCommand: payrollCommand
});
const BW27_MAX_BODY_ = 350000;
function doPost(e) {
  try {
    const body = e && e.postData && e.postData.contents;
    if (typeof body !== 'string' || body.length > BW27_MAX_BODY_) throw Error('요청 크기가 허용 범위를 벗어났습니다.');
    const request = JSON.parse(body);
    if (body.length<=256 && request && request.protocol==='BW_VISITS_1') return bw27Json_(bwTrafficCount_(request));
    if (!request || typeof request !== 'object' || Array.isArray(request) || request.protocol !== 'BW_STAFF_V27') throw Error('요청 형식이 올바르지 않습니다.');
    if (request.method === 'bridgeHealth') return bw27Json_({ok:true,value:{version:'27.0.0',transport:'google-apps-script',tracker:66,table:67}});
    if (typeof request.method !== 'string' || !Object.prototype.hasOwnProperty.call(BW27_METHODS_,request.method))
      throw Error('허용되지 않은 업무 요청입니다.');
    if (!Array.isArray(request.args) || request.args.length > 8) throw Error('전달된 인수가 올바르지 않습니다.');
    const result = BW27_METHODS_[request.method].apply(null,request.args);
    // Restore a session and its requested student view in one authenticated trip.
    if(request.method==='staffCurrentUser'&&request.args[1]==='students'&&result&&!result.mustChange&&
       (result.role==='owner'||(result.role==='director'&&result.canContact))&&result.permissions?.read?.students){
      try{result.studentTable=staff63StudentList(request.args[0]);}
      catch(_){/* A failed list must never grant access or invalidate a valid session. */}
    }
    return bw27Json_({ok:true,value:result === undefined ? null : result});
  } catch (err) {
    const message = String(err && err.message || '요청 처리 중 오류가 발생했습니다.').slice(0,250);
    return bw27Json_({ok:false,message:message});
  }
}
function bw27Json_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

// Public writes are bounded increments. Only the owner RPC reads totals.
const BW_TRAFFIC_PAGES_ = ['brand','academy','home','story','programs','experience','visit','enroll','privacy'];
const BW_TRAFFIC_CHANNELS_ = ['instagram','naver','blog','place','daangn','google','kakao','qr','direct','internal','other'];
const BW_TRAFFIC_COLUMNS_ = ['day','views','browsers','visits','start','receipt'].concat(
  BW_TRAFFIC_PAGES_.map(p=>'page_'+p), BW_TRAFFIC_CHANNELS_.map(c=>'via_'+c));
const BW_TRAFFIC_TAB_ = '홈페이지_일별통계';

function bwTrafficCount_(p) {
  if (!BW_TRAFFIC_PAGES_.includes(p.page)) throw Error('알 수 없는 페이지');
  let keys;
  if (p.event === 'view' && typeof p.first === 'boolean' && (p.entry === '' || BW_TRAFFIC_CHANNELS_.includes(p.entry))) {
    keys = ['views','page_'+p.page];
    if (p.first) keys.push('browsers');
    if (p.entry) keys.push('visits','via_'+p.entry);
  } else if (p.page === 'visit' && ['start','receipt'].includes(p.event)) {
    keys = [p.event];
  } else { throw Error('알 수 없는 방문 통계 항목'); }
  const lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    const day = 'D'+Utilities.formatDate(new Date(),'Asia/Seoul','yyyy-MM-dd');
    const book = bw17Book_();
    let sheet = book.getSheetByName(BW_TRAFFIC_TAB_);
    if (!sheet) {
      sheet = book.insertSheet(BW_TRAFFIC_TAB_);
      if (sheet.getMaxColumns()<BW_TRAFFIC_COLUMNS_.length) sheet.insertColumnsAfter(sheet.getMaxColumns(),BW_TRAFFIC_COLUMNS_.length-sheet.getMaxColumns());
      sheet.getRange(1,1,1,BW_TRAFFIC_COLUMNS_.length).setValues([BW_TRAFFIC_COLUMNS_]);
      sheet.setFrozenRows(1);
    } else if (sheet.getRange(1,1,1,BW_TRAFFIC_COLUMNS_.length).getValues()[0].join('|') !== BW_TRAFFIC_COLUMNS_.join('|')) {
      throw Error('방문 통계 시트의 열 구성을 확인해 주세요.');
    }
    const last = sheet.getLastRow();
    const lastValues = last>1 ? sheet.getRange(last,1,1,BW_TRAFFIC_COLUMNS_.length).getValues()[0] : [];
    const sameDay = lastValues[0] === day;
    const row = sameDay ? lastValues : BW_TRAFFIC_COLUMNS_.map(()=>0);
    row[0] = day;
    for (const key of keys) row[BW_TRAFFIC_COLUMNS_.indexOf(key)]++;
    sheet.getRange(sameDay ? last : last+1,1,1,row.length).setValues([row]);
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
  return {ok:true};
}

function staffTrafficInsights(token,days) {
  bw24Authorized_(token,'security','read',['owner']);
  if (![1,7,30].includes(days)) throw Error('조회 기간을 확인해 주세요.');
  const sheet = bw17Book_().getSheetByName(BW_TRAFFIC_TAB_);
  const last = sheet ? sheet.getLastRow() : 0;
  const count = Math.min(days,Math.max(0,last-1));
  const since = Utilities.formatDate(new Date(Date.now()-(days-1)*86400000),'Asia/Seoul','yyyy-MM-dd');
  const rows = count ? sheet.getRange(last-count+1,1,count,BW_TRAFFIC_COLUMNS_.length).getValues() : [];
  return {days,firstDay:last>1 ? String(sheet.getRange(2,1).getValue()).slice(1) : '',
    rows:rows.filter(row=>String(row[0]).slice(1)>=since).map(row=>{
      const item={day:String(row[0]).slice(1)};
      BW_TRAFFIC_COLUMNS_.slice(1).forEach((key,i)=>{item[key]=Number(row[i+1])||0;});
      return item;
    })};
}

// Student inquiry tracker. Its ID is stored only in this script's private properties.
// Column A and the entire summary sheet belong to the workbook.
const BW63_FIELDS_ = ['학생 이름','생년월일','최초 문의일','유입경로','보호자 이름','전화번호','상담 시 나이','체험 날짜','체험 요일','체험 시간','체험 상태','정규 등록','다음 연락일','문의 수단','정규반','상담 메모'];
const BW66_CONTACTS_ = ['당근 ID','인스타그램 ID','웹사이트','네이버 ID','카카오톡 ID','이메일','홈페이지 접수번호','학생번호'];
const BW63_DATES_ = [1,2,7,12];
function bw63Access_(token,mode) {
  const u=bw24Authorized_(token,'students',mode,['owner','director']);
  if (u.role!=='owner' && !u.canContact) throw Error('보호자 연락처 조회 권한이 필요합니다.');
  return u;
}
// A Staff installation without an external tracker uses its private operations book.
// Never silently switch books on an access error, or create two writable lists.
const BW67_SOURCES_=['네이버 플레이스','네이버 검색','네이버 블로그','인스타그램','당근','카카오맵','구글 검색 / 지도','공식 홈페이지','지인 소개','맘카페','베이비페어','전단지','간판 / 방문','온동네','맘맘','기타','미확인'];
const BW67_TAB_='운영_학생관리표';
function bw63Tracker_(create) {
  const id=PropertiesService.getScriptProperties().getProperty('STUDENT_TRACKER_ID');
  const book=id?SpreadsheetApp.openById(id):bw17Book_();
  const header=BW63_FIELDS_.concat(BW66_CONTACTS_);
  let sheet=book.getSheetByName(id?'학생 관리':BW67_TAB_);
  if(!sheet&&!id&&create){
    sheet=book.insertSheet(BW67_TAB_);
    sheet.getRange(1,2).setValue('브릿지원더 명지점 · 학생 관리표');
    sheet.getRange(5,2,1,24).setValues([header]).setBackground('#315b4c').setFontColor('#ffffff').setFontWeight('bold');
    sheet.setFrozenRows(5);sheet.setFrozenColumns(2);
    sheet.getRange(6,2,300,24).setNumberFormat('@');
    sheet.setColumnWidths(2,24,130);
  }
  if(!sheet&&!id)return {sheet:null,sources:BW67_SOURCES_};
  if(!sheet||sheet.getMaxRows()<305||book.getSpreadsheetTimeZone()!=='Asia/Seoul'||
    sheet.getRange(5,2,1,24).getDisplayValues()[0].join('|')!==header.join('|'))
    throw Error('학생 관리표의 제목 행과 시간대를 확인하세요. 기존 데이터는 유지됩니다.');
  const last=sheet.getLastRow();
  if(last>305&&sheet.getRange(306,2,last-305,1).getDisplayValues().some(r=>r[0]))
    throw Error('학생 300명을 초과했습니다. 집계 범위를 먼저 확장하세요.');
  const summary=id?book.getSheetByName('유입 현황'):null;
  const list=summary?summary.getRange('B6:B22').getDisplayValues().map(r=>r[0].trim()):[];
  return {sheet,last,sources:list.length===17&&list.every(Boolean)&&new Set(list).size===17?list:BW67_SOURCES_};
}
function bw67Read_(range){
  // Read local wall times, including pre-1900 time-only cells, as displayed text.
  return range.getDisplayValues?range.getDisplayValues():range.getValues();
}
function bw67Day_(s){
  const m=/^(20\d\d)[./-]\s*(\d{1,2})[./-]\s*(\d{1,2})\.?$/.exec(s.trim());
  if(!m)return '';
  const iso=m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0');
  const d=new Date(iso+'T00:00:00Z');
  return Number.isFinite(+d)&&d.toISOString().slice(0,10)===iso?iso:'';
}
function bw63Values_(row) {
  return row.map((v,i)=>{
    if(v instanceof Date)return Utilities.formatDate(v,'Asia/Seoul',i===9?'HH:mm':'yyyy-MM-dd');
    if(i===9&&typeof v==='number'&&v>=0&&v<1){
      const m=Math.round(v*1440);
      return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
    }
    const s=String(v==null?'':v);
    if(s&&BW63_DATES_.includes(i))return bw67Day_(s)||s;
    if(i===9&&s){
      const m=/^(오전|오후|AM|PM)?\s*(\d{1,2}):([0-5]\d)(?::\d\d)?\s*(AM|PM)?$/i.exec(s.trim());
      if(m){
        const ampm=m[1]||m[4],h=ampm?(+m[2]%12+(/오후|PM/i.test(ampm)?12:0)):+m[2];
        return String(h).padStart(2,'0')+':'+m[3];
      }
    }
    return s;
  });
}
function bw63Version_(row,values) {return bw17Hash_(JSON.stringify([row,values]));}
function bw63Snapshot_(ctx) {
  const records=[],sources=ctx.sources;
  if(ctx.sheet){
    const n=ctx.sheet.getLastRow?Math.min(300,Math.max(0,(ctx.last??ctx.sheet.getLastRow())-5)):300;
    if(n)bw67Read_(ctx.sheet.getRange(6,2,n,24)).forEach((raw,index)=>{
      if(!raw[0])return;
      const row=index+6,v=bw63Values_(raw);
      records.push({row,v:v.slice(0,16),contacts:v.slice(16),rev:bw63Version_(row,v)});
    });
  }
  const summary=sources.concat(['경로 미입력 등','합계']).map(label=>[label,0,0,0,0]);
  for(const r of records){
    const i=sources.indexOf(r.v[3]);
    for(const a of [summary[i<0?sources.length:i],summary[summary.length-1]]){
      a[1]++;if(r.v[10]==='예약 확정')a[2]++;
      if(r.v[10]==='참석')a[3]++;if(r.v[11]==='등록')a[4]++;
    }
  }
  return {records,contactFields:BW66_CONTACTS_,sources,summary,at:bw17Now_(),tableVersion:67};
}
function staff63StudentList(token) {
  const user=bw63Access_(token,'read');
  const ctx=bw63Tracker_();
  const result=bw63Snapshot_(ctx);
  bw17Audit_(user,'학생 관리 조회','학생 관리','성공',result.records.length+'건');
  return result;
}
function bw63Clean_(raw,old,sources) {
  const lengths=[60,10,10,80,60,24,40,10,4,5,40,40,10,60,90,1000];
  if(!Array.isArray(raw)||raw.length!==16)throw Error('입력 항목을 확인하세요.');
  const v=raw.map((s,i)=>{
    if(typeof s!=='string'||s.length>lengths[i]||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(s))
      throw Error(BW63_FIELDS_[i]+' 입력값을 확인하세요.');
    return s.trim();
  });
  if(!v[0])throw Error('학생 이름이 필요합니다.');
  if(v[3]&&v[3]!==old[3]&&!sources.includes(v[3]))throw Error('유입경로를 다시 선택하세요.');
  if(v[5]&&v[5]!==old[5]&&(!/^[+0-9()\s-]+$/.test(v[5])||!/^\d{8,15}$/.test(v[5].replace(/\D/g,''))))throw Error('전화번호를 확인하세요.');
  BW63_DATES_.forEach(i=>{
    if(v[i]&&(!/^20\d\d-\d\d-\d\d$/.test(v[i])||bw67Day_(v[i])!==v[i]))throw Error(BW63_FIELDS_[i]+' 날짜를 확인하세요.');
  });
  if(v[1]&&v[7]&&v[1]>v[7])throw Error('체험 날짜가 생년월일보다 빠릅니다.');
  if(v[9]&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(v[9]))throw Error('체험 시간을 확인하세요.');
  v[8]=v[7]?'일월화수목금토'[new Date(v[7]+'T00:00:00Z').getUTCDay()]:'';
  return v;
}
function bw66Contacts_(p,old,studentId) {
  const prior=old.slice(16);
  const a=p.contacts===undefined?prior:p.contacts;
  if(!Array.isArray(a)||a.length!==8)throw Error('연락 채널을 다시 확인하세요.');
  const out=a.map((v,i)=>{
    if(typeof v!=='string'||v.length>[80,80,500,80,80,180,80,40][i]||/[\x00-\x1f]/.test(v))throw Error(BW66_CONTACTS_[i]+' 입력값을 확인하세요.');
    return v.trim();
  });
  if(out[1]!==prior[1]&&out[1]&&!/^@?[A-Za-z0-9._]{1,30}$/.test(out[1]))throw Error('인스타그램 ID를 확인하세요.');
  if(out[2]!==prior[2]&&out[2]&&!/^https?:\/\/[^\s\/@?#]+(?:[/?#][^\s]*)?$/i.test(out[2]))throw Error('웹사이트 주소를 확인하세요.');
  if(out[5]!==prior[5]&&out[5]&&!bw17Email_(out[5]))throw Error('이메일을 확인하세요.');
  if(out[7]!==prior[7]||(studentId&&prior[7]&&prior[7]!==studentId))throw Error('학생번호를 다시 확인하세요.');
  if(studentId)out[7]=studentId;
  return out;
}
function bw63Write_(ctx,p,studentId) {
  if(!p||!Number.isInteger(p.row)||(p.row!==0&&(p.row<6||p.row>305)))throw Error('학생 행을 확인하세요.');
  // Scan every used row and one insertion slot. Preserve gaps, partial rows and formulas.
  const n=Number.isInteger(ctx.last)?Math.min(300,Math.max(1,ctx.last-4)):300;
  if(p.row&&p.row>n+5)throw Error('시트가 변경되었습니다. 새로고침 후 다시 수정하세요.');
  const grid=ctx.sheet.getRange(6,2,n,24),values=bw67Read_(grid),formulas=p.row?null:grid.getFormulas();
  const i=p.row?p.row-6:values.findIndex((r,k)=>r.every(x=>x==='')&&!formulas[k].some(Boolean));
  if(i<0)throw Error('시트 300칸을 모두 사용했습니다. 집계 범위를 확장하세요.');
  const row=i+6,old=bw63Values_(values[i]);
  if(p.row&&(!old[0]||bw63Version_(row,old)!==p.rev))throw Error('시트가 변경되었습니다. 새로고침 후 다시 수정하세요.');
  const v=bw63Clean_(p.v,old,ctx.sources).concat(bw66Contacts_(p,old,studentId));
  if(!studentId&&old[23]&&[0,1,4,5,11,14,21].some(n=>v[n]!==old[n]))throw Error('등록 정보에서 기본정보와 배정 반을 수정하세요.');
  if(v[23]&&values.some((a,k)=>k!==i&&a[23]===v[23]))throw Error('다른 행에 연결된 학생번호입니다.');
  if(['예약 확정','참석'].includes(v[10])&&[7,9,10].some(n=>v[n]!==old[n])){
    if(!v[7]||!v[9])throw Error('예약 날짜와 시간을 확인하세요.');
    if(values.filter((a,k)=>k!==i&&['참석','예약 확정'].includes(a[10])).map(bw63Values_).filter(a=>a[7]===v[7]&&a[9]===v[9]).length>=4)throw Error('체험 정원이 찼습니다. 일정을 확인해 주세요.');
  }
  const digits=x=>x.replace(/\D/g,'');
  if(values.some((r,k)=>k!==i&&String(r[0]).trim()===v[0]&&
    ((v[5]&&digits(String(r[5]))===digits(v[5]))||(v[1]&&bw63Values_(r)[1]===v[1])||
    (!v[5]&&!v[1]&&v[2]===bw63Values_(r)[2]&&v[4]===String(r[4]))))&&
    (!p.row||[0,1,2,4,5].some(n=>v[n]!==old[n])))throw Error('같은 학생의 기록이 있습니다. 기존 학생을 검색하세요.');
  if(formulas&&formulas[i].some(Boolean))throw Error('계산식이 있는 행은 보호됩니다. 시트에서 수식을 확인하세요.');
  const range=ctx.sheet.getRange(row,2,1,24);
  if(!range.canEdit())throw Error('학생 관리 시트의 편집 권한이 필요합니다.');
  // Google Sheets tables own their column formats. A per-cell format change
  // fails on typed columns. Keep existing formats and validations untouched.
  const stored=range.getValues()[0],formats=range.getNumberFormats?.()[0];
  const out=v.map((s,n)=>{
    if(s===old[n])return stored[n];
    if(!s)return '';
    if(BW63_DATES_.includes(n))return formats?.[n]==='@'?s:Utilities.parseDate(s,'Asia/Seoul','yyyy-MM-dd');
    if(n===9)return formats&&!/[hHsS]/.test(formats[n])?s:(Number(s.slice(0,2))*60+Number(s.slice(3)))/1440;
    return s;
  }).map(x=>typeof x==='string'&&/^[=+\-@']/.test(x)?"'"+x:x);
  if(/^0\d+$/.test(v[5]))out[5]="'"+v[5];
  if(range.getFormulas()[0].some(Boolean))throw Error('계산식이 있는 행은 보호됩니다. 시트에서 수식을 확인하세요.');
  if(JSON.stringify(bw63Values_(bw67Read_(range)[0]))!==JSON.stringify(old))
    throw Error('다른 곳에서 수정한 기록입니다. 새로고침 후 다시 확인하세요.');
  range.setValues([out]);
  SpreadsheetApp.flush();
  const result=bw63Snapshot_({...ctx,last:Math.max(ctx.last||0,row)}),saved=result.records.find(x=>x.row===row);
  if(!saved||saved.v.concat(saved.contacts).some((s,n)=>s!==v[n]))throw Error('시트 반영값이 다릅니다. 다시 저장하기 전에 새로고침해 주세요.');
  return Object.assign(result,{savedRow:row});
}
function staff63StudentSave(token,p) {return bw66Save_(token,p);}
function bw66Save_(token,p,studentId) {
  const user=bw63Access_(token,'write');
  bw24Require_(user,'students','read');
  return bw72SaveTracker_(user,p,studentId);
}
function bw72SaveTracker_(user,p,studentId) {
  const lock=LockService.getScriptLock();
  lock.waitLock(12000);
  try {
    const result=bw63Write_(bw63Tracker_(true),p,studentId);
    try {bw17Audit_(user,p.row?'학생 수정':'학생 추가','학생 관리 '+result.savedRow+'행','성공','');}
    catch(_){result.auditWarning=true;}
    return result;
  } finally {lock.releaseLock();}
}

// One round trip. Preserve an acknowledged enrollment even if the tracker changed.
function staff66Enroll(token,p,track) {
  const u=bw63Access_(token,'write');
  bw24Require_(u,'students','read');
  if(!track||!Array.isArray(track.v)||track.v.length!==16||!Array.isArray(track.contacts)||track.contacts.length!==8)throw Error('학생 관리표를 새로고침하세요.');
  if(track.contacts[7]&&track.contacts[7]!==p.id)throw Error('이미 다른 학생과 연결되었습니다.');
  const a=bw37ValidateStudent_(p);
  if(track.row&&!track.contacts[7]&&a.child!==String(track.v[0]).trim())throw Error('학생 이름이 다릅니다. 관리표에서 먼저 확인하세요.');
  const v=track.v.slice();
  v[0]=a.child;v[1]=a.birth||v[1];v[4]=a.guardian;
  if(String(v[5]).replace(/\D/g,'')!==a.phone)v[5]=a.phone;
  v[11]=({재원:'등록',휴원:'보류',퇴원:'미등록',임시등록:'상담 중'})[a.status];
  v[14]=a.classIds.join(', ');
  track.v=v;track.contacts[5]=a.email;
  const result=bw72SaveStudent_(u,a);
  try {result.tracker=bw72SaveTracker_(u,track,result.id);}
  catch(err){result.trackerError=String(err.message||'학생 관리표를 확인해 주세요.').slice(0,180);}
  return result;
}
