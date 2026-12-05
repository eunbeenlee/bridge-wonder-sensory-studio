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
    if (request.method === 'bridgeHealth') return bw27Json_({ok:true,value:{version:'27.0.0',transport:'google-apps-script'}});
    if (typeof request.method !== 'string' || !Object.prototype.hasOwnProperty.call(BW27_METHODS_,request.method))
      throw Error('허용되지 않은 업무 요청입니다.');
    if (!Array.isArray(request.args) || request.args.length > 8) throw Error('전달된 인수가 올바르지 않습니다.');
    const result = BW27_METHODS_[request.method].apply(null,request.args);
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
