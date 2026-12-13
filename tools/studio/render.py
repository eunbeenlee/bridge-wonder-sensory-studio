"""Generate the Korean public site. Run python3 tools/studio/render.py from any directory.
Contact details, map links and nav are shared here. Static HTML also works without JS.
Do not edit generated pages by hand. Staff pages are managed separately.
"""
from pathlib import Path
from html import escape
from urllib.parse import quote
import json, sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
BASE = 'https://bridgewonder.bridgeacademy.co.kr'
STUDIO = '/sensory-studio/'
PROGRAM = STUDIO + 'programs/'
TRY = STUDIO + 'experience/'
VISIT = STUDIO + 'visit/'
JOIN = VISIT + '#online-inquiry'
FIRST = STUDIO + 'first-visit/'
PLAY = STUDIO + 'play/'
STORY = STUDIO + 'story/'
PHONE = '0507-1336-2471'
TEL = 'tel:' + PHONE.replace('-','')
ROAD = '부산 강서구 명지국제2로 80'
UNIT = 'e편한세상 명지 상가 2층 75호'
ADDRESS = ROAD + ', ' + UNIT
NAVER = 'https://m.place.naver.com/place/3454251157/home'
KAKAO = 'https://place.map.kakao.com/1671774205'
GOOGLE = 'https://www.google.com/maps/search/?api=1&query=' + quote('부산광역시 강서구 명지국제2로 80')
TALK = 'https://talk.naver.com/W17X6OA'
BLOG = 'https://blog.naver.com/rachel710'
IG = 'https://www.instagram.com/bridgewonder.e/'
DAANGN = 'https://www.daangn.com/kr/local-profile/브릿지원더-영유아-영어-오감놀이-zovxctu273je/'
SOCIAL = [('네이버 플레이스', NAVER),('네이버 톡톡',TALK),('네이버 블로그',BLOG),('인스타그램',IG),('당근 동네업체',DAANGN),('카카오맵',KAKAO),('Google 지도',GOOGLE)]
META = {
 'root':('브릿지원더 | 부산 명지 영유아 영어 오감놀이','부산 명지에서 7~48개월 아이와 보호자가 함께하는 50분 영어 오감놀이. 그림책과 터프트레이 수업, 첫 체험 일정과 오시는 길을 확인하세요.'),
 'home':('브릿지원더 수업 둘러보기 | 부산 명지 영어 오감놀이','영어 그림책 한 장면을 터프트레이 위에서 만나요. 7~48개월, 보호자 동반 최대 4팀의 50분 놀이 과정과 체험 테마를 살펴보세요.'),
 'programs':('월령별 수업과 터프트레이 | 브릿지원더','7~48개월 아이의 월령과 움직임에 맞춰 같은 그림책으로 어떻게 다르게 노는지 확인하세요. 놀이 재료와 수업료도 안내합니다.'),
 'experience':('영어 오감놀이 체험수업 일정 | 부산 명지 브릿지원더','아이와 보호자가 함께하는 첫 영어 오감놀이. 이번 체험수업의 세 가지 주제와 참여 방법, 수업료를 확인하세요.'),
 'story':('브릿지원더 이야기 | 아이가 이끄는 영어 놀이','브릿지원더를 시작한 원장의 이야기와 아이의 눈길을 따라 영어로 말을 거는 수업 방식을 소개합니다.'),
 'first-visit':('첫 방문과 주차 안내 | 부산 명지 브릿지원더','아기와 함께 오시기 전 확인할 준비물, 주차, 월령별 놀이와 보호자 동반 안내를 한곳에 모았어요.'),
 'play':('집에서 아이와 함께하는 영어놀이 세 가지 | 브릿지원더','까꿍, 손뼉 놀이, 색깔 찾기. 준비물 없이 바로 해 볼 수 있는 짧은 영어 표현과 놀이 방법입니다.'),
 'visit':('오시는 길과 상담 신청 | 부산 명지 브릿지원더', f'명지 법원 맞은편, {ADDRESS}. 네이버 스마트콜 {PHONE}, 네이버 톡톡, 주차와 지도, 온라인 상담 신청.'),
 'enroll':('이용 신청 안내 | 브릿지원더','수업 이용 신청에 앞서 참여 가능한 날짜와 상담 방법을 확인해 주세요.'),
 'privacy':('개인정보 처리 안내 | 브릿지원더','상담 신청과 이용 기록에 관한 개인정보 처리 안내입니다.'),
 '404':('페이지를 찾을 수 없습니다 | 브릿지원더','브릿지원더 홈페이지에서 수업 안내와 오시는 길을 다시 찾아보세요.'),
}
NAV = [('원더 이야기',STORY),('수업 안내',PROGRAM),('체험수업',TRY),('첫 방문',FIRST),('오시는 길',VISIT)]
ICONS = {
'call':'<path d="m8.6 3 1.2 4.2a1.6 1.6 0 0 1-.4 1.6l-1.5 1.5a15.1 15.1 0 0 0 5.8 5.8l1.5-1.5a1.6 1.6 0 0 1 1.6-.4l4.2 1.2a1.4 1.4 0 0 1 1 1.4v3.1A2.1 2.1 0 0 1 19.8 22C10.2 21.4 2.6 13.8 2 4.2A2.1 2.1 0 0 1 4.1 2h3.1c.6 0 1.2.4 1.4 1Z"/>',
'calendar':'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7.5 3v4m9-4v4M3 10h18M8 14h.1M12 14h.1M16 14h.1M8 17.5h.1M12 17.5h.1"/>',
'pin':'<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
'talk':'<path d="M4 16C-1 10 3 3 12 3c5.5 0 10 3.2 10 8s-4.5 8-10 8q-1.5 0-3-.35L4.5 21l.9-4Z"/><path stroke-width="2.4" d="M8 11h.1m3.9 0h.1m3.9 0h.1"/>',
'book':'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
'menu':'<path d="M3 6h18M3 12h18M3 18h18"/>','close':'<path d="m5 5 14 14M5 19 19 5"/>',
'copy':'<rect x="7" y="7" width="13" height="14" rx="2"/><path d="M15 4H5a2 2 0 0 0-2 2v10"/>',
'insta':'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.3"/><circle cx="17.5" cy="6.7" r=".6" fill="currentColor"/>',
'flower':'<g fill="#eab356" stroke="none"><circle cx="7" cy="8" r="5"/><circle cx="15.2" cy="6.4" r="5.3"/><circle cx="18.7" cy="14.5" r="5"/><circle cx="11.7" cy="18.4" r="5.5"/><circle cx="4.8" cy="15" r="4.7"/><circle cx="11.8" cy="12" r="3.3" fill="#fff9e8"/></g>',
'leaf':'<g stroke="none" fill="#d1693b"><path d="m12 0 2.3 4.8 2.6-1.3-.9 7 3.6-3.4.6 2.2 3.8-.1-2 4 1.1 1-6.4 4 .7 2.2-4.6-.5.3 4h-2.2l.3-4-4.6.5.7-2.2-6.4-4 1.1-1-2-4 3.8.1.6-2.2L8 10.5l-.9-7 2.6 1.3Z"/></g>'
}
def icon(key):
    return f'<svg aria-hidden="true" class="wi wi-{key}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">{ICONS[key]}</svg>'
def link(href,label,classes='',kind='',attrs=''):
    extra = ' target="_blank" rel="noopener noreferrer"' if href.startswith('https://') else ''
    return f'<a href="{escape(href,quote=True)}" class="{classes}"{extra}{attrs}>{icon(kind) if kind else ""}{label}</a>'
def cta(href=JOIN,label='체험 상담 신청',kind='calendar',variant=''):
    return link(href,label,'action '+variant,kind)
def source(name): return (HERE/(name+'.inc')).read_text(encoding='utf8').strip()
def picture(name,alt,style='',hero=False):
    sizes={'welcome':(293,199),'teddy':(240,238),'story-book':(269,225),'snowy':(344,218),'colors':(337,225),'bridge-wonder-logo':(860,410),'brand-mark':(294,171),'wonder-book':(1100,786),'farm':(1229,1536),'ice':(1229,1536),'safari':(1229,1536)}
    w,h=sizes[name]
    mode='fetchpriority="high"' if hero else 'loading="lazy"'
    path='/sensory-studio/trays/' if name in {'farm','ice','safari'} else '/assets/img/'
    if name=='wonder-book':
        mode+=' srcset="/assets/img/wonder-book-small.webp 700w, /assets/img/wonder-book.webp 1100w" sizes="(max-width:740px) 340px, 635px"'
    return f'<img src="{path}{name}.webp" width="{w}" height="{h}" alt="{alt}" class="{style}" decoding="async" {mode}>'
def title(label,heading,sub='',tag='h2'):
    return f'<div class="caption-line">{icon("flower")}{label}</div><{tag}>{heading}</{tag}>'+ (f'<p class="blurb">{sub}</p>' if sub else '')
def brand():
    return link('/',picture('brand-mark','','',True)+'<span>Bridge Wonder<small>Sensory Play Studio</small></span>','identity',attrs=' aria-label="브릿지원더 홈"')
def head(key,path):
    name,desc=META[key]
    tags={'description':desc,'theme-color':'#fbf8f2','twitter:card':'summary_large_image'}
    if key in ['privacy','enroll','404']:tags['robots']='noindex,follow'
    if key=='root':
        tags['google-site-verification']='bPwxej9BMM4TEeXbYfIbI0H5Vdd0qcnAXF8SYVO9jFg'
        tags['naver-site-verification']='8fdd8204fb4a74b51912118716e1972fd85af5de'
    og={'title':name,'description':desc,'type':'website','locale':'ko_KR','site_name':'Bridge Wonder · Sensory Play Studio','image':BASE+'/assets/img/bridge-wonder-og.png','image:alt':'Bridge Wonder Sensory Play Studio 공식 로고','url':BASE+path}
    out = ['<!doctype html>','<html lang="ko">','<head>','<meta charset="utf-8">','<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">',f'<title>{name}</title>']
    out += [f'<meta name="{k}" content="{v}">' for k,v in tags.items()]
    out += [f'<meta property="og:{k}" content="{v}">' for k,v in og.items()]
    if key!='404': out.append(f'<link rel="canonical" href="{BASE}{path}">')
    out += ['<link rel="icon" href="/assets/img/favicon.png">','<link rel="apple-touch-icon" href="/assets/img/favicon.png">','<link rel="preconnect" href="https://fonts.googleapis.com">','<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>',
            '<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@500;650;750;800;900&amp;family=Noto+Sans+KR:wght@400;500;600;700;800&amp;display=swap" rel="stylesheet" media="print" onload="this.media=\'all\'">']
    if key in ('root','home'):out.append('<link rel="preload" as="image" href="/assets/img/wonder-book.webp" imagesrcset="/assets/img/wonder-book-small.webp 700w, /assets/img/wonder-book.webp 1100w" imagesizes="(max-width:740px) 340px, 635px">')
    for style in ['site.css','sensory-polish-v35.css?v=36.0.0','sensory-family-v44.css?v=44.0.0','studio.css?v=63.0.0']:
        out.append(f'<link rel="stylesheet" href="/assets/css/{style}">')
    if key in ('root','home','visit','first-visit'):
        business={'@context':'https://schema.org','@type':['LocalBusiness','EducationalOrganization'],'@id':BASE+'/#studio','name':'브릿지원더','alternateName':['브릿지 원더 명지지점','Bridge Wonder Sensory Play Studio'],'url':BASE+'/', 'logo':BASE+'/assets/img/bridge-wonder-logo.png','image':BASE+'/assets/img/bridge-wonder-og.png','telephone':PHONE,'contactPoint':{'@type':'ContactPoint','telephone':PHONE,'contactType':'customer service','availableLanguage':'ko'},'sameAs':[NAVER,KAKAO,BLOG,IG,DAANGN],'hasMap':[NAVER,KAKAO],'address':{'@type':'PostalAddress','addressRegion':'부산광역시','addressLocality':'강서구','streetAddress':'명지국제2로 80, '+UNIT,'addressCountry':'KR'},'openingHoursSpecification':[{'@type':'OpeningHoursSpecification','dayOfWeek':['Tuesday','Wednesday','Thursday','Friday'],'opens':'10:00','closes':'18:00'},{'@type':'OpeningHoursSpecification','dayOfWeek':['Saturday','Sunday'],'opens':'09:00','closes':'16:00'}]}
        out.append('<script type="application/ld+json">'+json.dumps(business,ensure_ascii=False,indent=2)+'</script>')
    return '\n'.join(out)+'\n</head>'
def header(path):
    nav=''.join(link(url,label,attrs=' aria-current="page"' if path==url else '') for label,url in NAV)
    return f'''<a class="skip" href="#main">본문 바로가기</a>
<div class="announcement" data-notice hidden>{link(TRY+'#opening','<b>2027년 1월 체험수업</b><span>1.12(화) – 1.30(토)</span><u>일정 보기</u>','','calendar')}<button type="button" aria-label="오늘 하루 안내 닫기" data-dismiss>{icon('close')}</button></div>
<header class="mast" id="site-header">
<div class="wrap topnav">{brand()}
<nav aria-label="주요 메뉴" id="site-navigation">{nav}</nav>
<div class="mast-actions">{link(TEL,PHONE,'top-tel','call', ' aria-label="네이버 스마트콜 '+PHONE+'"')}{cta(JOIN,'상담 신청','')}</div>
<button class="burger" type="button" aria-expanded="false" aria-controls="site-navigation" aria-label="메뉴 열기" hidden>{icon('menu')}{icon('close')}</button>
</div></header>'''
def footer(key):
    social=''.join(link(url,label) for label,url in SOCIAL)
    shortcuts=''.join(link(href,label,'',ico) for href,label,ico in [(TEL,'전화','call'),(TALK,'톡톡','talk'),(VISIT+'#directions','길찾기','pin'),(JOIN,'상담 신청','calendar')])
    return f'''<footer class="endpaper"><div class="wrap">
<div class="foot-grid"><div>{brand()}<p>{ROAD}<br>{UNIT}</p>{link(TEL,'네이버 스마트콜 '+PHONE,'foot-call','call')}</div>
<div><b>스튜디오</b>{link(STUDIO,'수업 둘러보기')}{link(PROGRAM,'월령별 놀이')}{link(PLAY,'집에서 영어놀이')}{link(FIRST,'첫 방문 안내')}{link(VISIT+'#faq','자주 묻는 질문')}</div>
<div><b>공식 채널과 지도</b>{social}</div>
<div><b>운영시간</b><p>화–금　10:00 – 18:00<br>토·일　 09:00 – 16:00<br>매주 월요일 휴무</p>{link(VISIT+'#directions','주차와 오시는 길','line-link','pin')}</div></div>
<div class="fineprint"><span>© Bridge Wonder Sensory Play Studio</span>{link(STUDIO+'privacy/','개인정보 처리 안내')}{link('/academy/','Bridge Academy')}{link('/staff/','직원 전용')}</div>
</div></footer>
<nav aria-label="빠른 문의" class="mobile-bar">{shortcuts}</nav>'''
def scripts(key):
    files=['site.js?v=63.0.0']
    if key in ['home','story','programs','experience','visit']: files.append('instagram-feed-v35.js?v=36.0.0')
    if key=='visit':files+=['inquiry-config.js','inquiry-client.js?v=63.0.0']
    if key in ['home','experience','root']: files.append('public-experience-v37.js?v=63.0.0')
    if key in ['home','programs','experience','visit','root']:files.append('public-pricing-v55.js?v=63.0.0')
    if key!='404':files.append('visitor-insights.js?v=2')
    return '\n'.join(f'<script defer src="/assets/js/{f}"></script>' for f in files)

def hero(key):
    heading = '그림책을 펼치면,<br><em>놀이</em>가 시작돼요' if key=='root' else '그림책 속 한 장면을<br><em>손끝</em>으로 만나요'
    sub = ('영어 그림책 속 한 장면을 터프트레이에 펼쳐요. <br>아이가 만지고 옮길 때마다 영어로 말을 건네요.' if key=='root' else
           '눈 내리는 그림책을 읽고 흰 눈밭에 길을 내요. <br>아이의 손을 따라 영어 이야기도 이어져요.')
    second = cta(PROGRAM,'수업 살펴보기','book','outline') if key=='root' else cta(PLAY,'집에서 해 보기','book','outline')
    return f'''<section class="cover"><div class="wrap cover-grid">
<div class="cover-words"><div class="caption-line">{icon('flower')}부산 명지 <i></i> 영유아 영어 오감놀이</div>
<h1>{heading}</h1><p class="blurb">{sub}</p>
<div class="buttons">{cta()}{second}</div></div>
<div class="cover-art">{picture('wonder-book','펼친 그림책 위에서 나무 주걱으로 그릇을 채우는 아이와 사과를 건네는 곰','',True)}</div>
</div></section>'''
def facts():
    figures=[('baby','참여 월령','7~48개월'),('people','수업 정원','최대 4팀'),('clock','수업 시간','회당 50분'),('speech','수업 방식','100% 영어')]
    return '<section aria-label="수업 한눈에 보기" class="facts"><dl class="wrap">'+''.join(
     '<div><dt>'+source(art)+f'<span>{term}</span></dt><dd>{data}</dd></div>' for art,term,data in figures)+'</dl></section>'
def family():
    return '''<details class="bw44-family-card fold">
<summary id="bw44-family-title">우리 아이도 참여할 수 있나요?</summary>
<p><strong>0~48개월 상담 · 체험 참여 7~48개월</strong><br>혼자 앉을 수 있는 7개월부터 참여해요. 아직 걷지 않는 아기는 따로 수업을 열어요. 형제·자매는 함께할 수 있는 반을 문의해 주세요.</p>
<p><strong>한 회차 아이 최대 4명 · 보호자 1명 동반</strong><br>아이 한 명당 보호자 한 명이 함께 들어와 수업이 끝날 때까지 참여합니다. 아이만 맡기는 분리 수업은 운영하지 않습니다.</p>
</details>'''
def faq(full=False):
    rows=[
      ('영어를 한마디도 못해도 괜찮을까요?', '물론이에요. “Where’s the apple?” 하고 물을 때 사과를 바라보거나 손을 뻗어도 좋아요. 아이가 고른 사과를 보며 선생님이 “A red apple!” 하고 말을 이어 가요.'),
      ('월령이 다른 아이와 함께 놀면 어떻게 진행되나요?', '같은 그림책을 보더라도 아이마다 다른 방법으로 놀아요. 컵에 담아 보고 싶은 아이에게는 “Scoop!” 하고, 색을 고르는 아이에게는 “Which color?” 하고 물어요.'),
      ('처음 갈 때 무엇을 챙기면 좋을까요?', '편하게 움직일 수 있는 옷을 입혀 주세요. 여벌 옷과 평소 쓰는 아기 용품을 챙겨 주세요. 주제별 준비물은 방문 전에 따로 알려 드려요.'),
      ('식재료를 먹어 보기도 하나요?', '쌀가루와 감자전분, 채소와 과일은 손으로 만지고 탐색하는 데 사용해요. 먹는 활동은 하지 않아요. 알레르기나 피해야 할 재료가 있다면 예약 전에 전화로 알려 주세요.'),
      ('언제 예약이 확정되나요?', '상담 신청은 예약 확정이 아닙니다. 신청 단계에서 결제는 없어요. 아이의 월령과 희망 날짜를 알려 주시면 원장이 자리를 확인해 개별적으로 안내드려요.'),
      ('인스타그램으로도 문의할 수 있나요?', f'{link(IG,"@bridgewonder.e","line-link")} 계정에 메시지를 보내 주세요. 날짜와 잔여 자리는 상담 후 확인해 드려요.'),
      ('브릿지 아카데미와 같은 수업인가요?',f'브릿지원더는 영유아를 위한 영어 오감놀이 스튜디오예요. {link("/academy/","브릿지 아카데미","line-link")}는 별도로 준비하고 있어요.')]
    return f'''<section class="block wrap split" id="faq"><div>{title('처음 오신다면','자주 묻는 질문')}{link(TALK,'네이버 톡톡으로 문의하기','line-link','talk')}</div>
<div class="questions">{family()}{''.join(f'<details class="fold"><summary>{q}</summary><p>{a}</p></details>' for q,a in (rows if full else rows[:4]))}</div></section>'''
def class_intro():
    return f'''<section class="block wrap split lesson"><div class="photo"><figure>{picture('farm','터프트레이에 농장 동물과 길, 작은 밭을 꾸민 놀이 예시')}<figcaption>농장 이야기로 꾸민 터프트레이 예시</figcaption></figure></div>
<div>{title('수업 이야기','그림책에 나온 소는 <br>어디에 숨어 있을까요?')}
<p>그림책 한 장을 읽고, 넓고 낮은 놀이판인 터프트레이에서 소를 찾아봐요. 아이가 소를 울타리 안으로 옮기면 선생님이 묻습니다.</p>
<blockquote lang="en">“Is the cow hungry?”</blockquote>
<p>아이가 숟가락으로 먹이를 뜨면 “Scoop!” 하고 함께 말해요. 한 동작을 여러 번 반복해도 좋아요. 네 개 이상의 트레이 중 어디서 얼마나 놀지는 아이가 정해요.</p>
{link(PROGRAM+'#materials','터프트레이 놀이 더 보기','line-link','book')}</div></section>'''
def themes(detail=False):
    items=[
     ('welcome','촉감 바구니','Welcome to Bridge Wonder','바구니에서 아이가 고른 천으로 얼굴을 가렸다가 살짝 보여 주세요.','Peekaboo!'),
     ('snowy','눈사람과 겨울나무','Snowy Little World','눈밭처럼 하얀 재료 위에 손가락이나 주걱으로 길을 내요.','Look, a road!'),
     ('colors','팔레트와 붓','Little Color Explorers','마음에 드는 색을 고르고, 그림책에서 같은 색을 함께 찾아요.','I see yellow!')]
    cards=[]
    for art,alt,name,body,english in items:
        visual=picture(art,alt)
        cards.append(f'<article><div class="experience-visual">{visual}</div><div class="experience-body"><h3 lang="en">{name}</h3><p>{body}</p><div class="experience-tag" lang="en">“{english}”</div></div></article>')
    return f'''<section class="block experience-themes wrap" id="themes">
<div class="pair"><div><div class="eyebrow">2027년 1월</div>
<h2 class="section-title">그림책으로 만나는 세 가지 놀이</h2></div>
{link(TRY+'#opening','체험 일정 보기','line-link','calendar') if not detail else link(JOIN,'체험 상담 신청','line-link','calendar')}</div>
<div class="experience-cards">{''.join(cards)}</div></section>'''
def dates():
    return '''<div class="opening-info">
<div data-campaign><b>1월 체험수업</b><span>2027년 1월 12일(화) – 30일(토) 예정</span></div>
<div><b>수업 예정 시간</b><span>화–토　10:00 · 11:30 · 13:00 · 14:30</span></div>
<div data-term><b>다음 과정</b><span>2월 미니 정규반 3주 · 3월 정규반 시작 예정</span></div>
<div><b>참여 방법</b><span>한 회차에 아이는 최대 4명까지 참여해요. 아이 한 명과 보호자 한 명이 한 팀이에요.</span></div>
</div>'''
def fees(key):
    if key=='visit':
        regular='<div><dt data-bw55-price="term">정규 과정 · 10주 / 10회</dt><dd data-bw55-price="amount">320,000원</dd></div>'
    else:
        price_key='home' if key in ('home','root') else key
        prefix='정규 과정' if price_key=='home' else '정규 수업은'
        regular=f'<div><dt data-bw55-price="{price_key}">{prefix} 주 1회 × 10주 총 320,000원</dt><dd class="sr-only">회당 50분</dd></div>'
    prom='1월 체험 50분 · 1회' if key=='visit' else '1월 체험 프로모션 · 50분 1회'
    return f'''<div class="wash" id="opening"><section class="block split wrap fees">
<div>{title('참여 안내','수업 일정과 비용')}{dates()}</div>
<div><dl><div data-campaign><dt>{prom}</dt><dd>25,000원</dd></div>{regular}</dl>
<p data-campaign>1월 형제·자매 체험 할인은 20%예요. 적용 조건은 상담 시 확인해 주세요.</p>
<p>신청할 때 결제는 없어요. 원장이 남은 자리를 확인하고 예약 확정 여부를 알려 드려요.</p>
<div class="buttons">{cta()}{cta(TALK,'네이버 톡톡','talk','outline')}</div></div>
</section></div>'''
def contact(heading=False):
    return f'''<section class="block wrap location" id="directions">
<div class="address">{title('부산 명지국제신도시','오시는 길','', 'h1' if heading else 'h2')}
<div class="address-row"><p><strong>{ROAD}</strong><br>{UNIT}</p>
<button type="button" data-copy-address="{ADDRESS}" hidden>{icon('copy')}주소 복사</button></div>
<div class="copy-feedback" role="status"></div>
<p>명지 법원 맞은편이에요. 차로 오실 때는 내비게이션에 <strong>‘e편한세상 명지’</strong>를 검색해 주세요. 주차 후 상가동 2층 75호로 올라오시면 돼요.</p>
<div class="buttons map-links">{link(NAVER,'<b aria-hidden="true">N</b>네이버 지도','action map-n')}{link(KAKAO,'카카오맵','action map-k','pin')}{link(GOOGLE,'Google 지도','action outline')}</div>
</div><div class="drawing">{source('map')}</div>
<div class="reach" id="contact"><div>{icon('call')}<div>네이버 스마트콜{link(TEL,PHONE)}</div></div>
<div>{icon('talk')}<div>채팅 상담{link(TALK,'네이버 톡톡')}</div></div>
<div>{icon('calendar')}<div>운영시간<span>화–금 10:00–18:00　토·일 09:00–16:00</span><small>매주 월요일 휴무 · 방문 전 예약 필수</small></div></div></div>
</section>'''
def sns():
    return f'''<section class="wrap news"><div>{title('브릿지원더 소식','스튜디오 이야기')}{link(BLOG,'네이버 블로그','line-link','book')}</div>
<div data-bw-instagram-feed id="bw-instagram-feed-title">{link(IG,'인스타그램 @bridgewonder.e','line-link','insta')}</div></section>'''
def channel_links():
    return f'<section class="wrap updates"><h2>브릿지원더 소식</h2><div>{link(BLOG,"원장 블로그","line-link","book")}{link(IG,"인스타그램","line-link","insta")}{link(DAANGN,"당근 동네업체","line-link","pin")}</div></section>'
def prompt():
    return f'''<section class="cta-sheet"><div class="wrap">{picture('teddy','목도리를 두른 곰 인형')}<div><h2>첫 수업이 궁금하세요?</h2><p>아이의 월령과 원하시는 날짜를 알려 주세요.</p></div><div class="buttons">{cta()}{cta(TALK,'네이버 톡톡','talk','outline')}</div></div></section>'''
def subhead(label,heading,text,art,buttons=''):
    art_html = ('<figure class="first-photo">'+picture('safari','동물과 물길로 꾸민 사파리 터프트레이','',True)+'<figcaption>사파리 놀이 예시 · 재료는 월령과 주제에 따라 달라져요.</figcaption></figure>') if art=='safari' else picture(art,'','plate',True)
    return f'''<section class="wrap spread"><div>{title(label,heading,text,'h1')}<div class="buttons">{buttons}</div></div>
{art_html}</section>'''
def flow():
    return '''<section class="block wrap split" id="journey-title"><div>'''+title('그림책과 터프트레이','50분 동안 <br>어떻게 놀까요?')+link(PLAY,'집에서 먼저 해 보는 영어놀이','line-link','book')+'''</div>
<div class="sequence"><div><h3>그림책으로 인사해요</h3><p>보호자 무릎에 앉아 그림책을 펴고, 짧은 노래와 함께 오늘 만날 색과 움직임을 살펴요.</p></div>
<div><h3>놀이판을 직접 골라요</h3><p>서로 다른 재료와 도구를 준비한 터프트레이 사이를 자유롭게 오가요. 한곳에 오래 머물러도 좋아요.</p></div>
<div><h3>집에서도 한마디 더 해 봐요</h3><p>아이가 눈길을 오래 둔 장면을 함께 떠올려요. 선생님이 집에서 다시 쓸 수 있는 짧은 영어 표현을 알려 드려요.</p></div></div></section>'''
def age_guide():
    rows=[
      ('7–12','눈길을 따라가요','선생님이 빨간 천을 천천히 움직이며 기다려요.','천을 바라보거나 손으로 톡 건드려요.','Look, red!','무릎에 아이를 앉히고 어디를 보는지 함께 살펴요.'),
      ('13–18','넣고 꺼내기를 반복해요','빨간 천을 컵에 넣었다가 살짝 꺼내 보여 줘요.','컵에 천을 넣고, 끝을 잡아당겨 다시 꺼내요.','In … and out!','스스로 해 보도록 컵을 잡아 주고 기다려요.'),
      ('19–24','좋아하는 색을 골라요','두 가지 색의 천을 펼치고 아이에게 선택을 맡겨요.','마음에 드는 색을 가리키고 컵에 담아요.','Which one do you want?','손짓도 대답이에요. 아이가 고른 색을 함께 바라봐요.'),
      ('25–35','같은 색끼리 모아 봐요','두 천을 나란히 놓고 색이 같은지 함께 살펴봐요.','닮은 색을 찾아 한 컵에 모으거나 바꿔 담아요.','Can you find another red one?','다른 색을 담더라도 어떤 방식으로 노는지 지켜봐요.'),
      ('36–48','나만의 이야기를 만들어요','그림책에 나오는 곰을 떠올리며 무엇을 해 줄지 물어봐요.','천으로 곰의 이불을 만들고 잠을 재워요.','Is Teddy sleepy?','아이가 들려주는 이야기에 몸짓이나 소리로 함께해요.')]
    tabs=[];panels=[]
    for i,(age,headline,teacher,child,english,parent) in enumerate(rows):
        attrs='aria-selected="true"' if i==0 else 'aria-selected="false" tabindex="-1"'
        tabs.append(f'<button type="button" role="tab" id="stage-tab-{i}" data-stage-tab="{i}" aria-controls="stage-panel-{i}" {attrs}>{age}<span>개월</span></button>')
        panels.append(f'''<div id="stage-panel-{i}" data-stage-panel="{i}" aria-labelledby="stage-tab-{i}" role="tabpanel" tabindex="0">
<div><h3>{headline}</h3><blockquote lang="en">“{english}”</blockquote></div>
<dl><div><dt>선생님은</dt><dd>{teacher}</dd></div><div><dt>아이는</dt><dd>{child}</dd></div><div><dt>보호자는</dt><dd>{parent}</dd></div></dl></div>''')
    return f'''<section class="wrap block ages" id="ages">
<div class="pair"><div><h2>아이의 월령을 골라 보세요</h2><p>같은 색깔 놀이를 어떻게 다르게 하는지 볼 수 있어요.</p></div>
<form data-age-finder hidden><label for="child-months" class="sr-only">아이 월령, 0개월부터 48개월</label>
<input type="number" min="0" max="48" step="1" id="child-months" required inputmode="numeric" placeholder="18"><span>개월</span><button type="submit" class="action">찾기</button></form></div>
<div role="status" data-age-result></div>
<div class="age-tabs" role="tablist" aria-label="월령별 놀이">{''.join(tabs)}</div>
{''.join(panels)}
<p class="note">월령은 놀이 예시를 찾기 위한 기준이에요. 실제 반은 아이가 걷는지, 어떤 놀이를 좋아하는지 함께 살펴 정해요. 입력한 월령은 저장하지 않아요.</p>
</section>'''
def material():
    return f'''<section id="materials" class="block wrap split lesson"><div>
{title('Tuff Tray','터프트레이는 어떤 놀이판인가요?')}
<p>가장자리가 살짝 올라온 넓고 낮은 놀이판이에요. 그림책에 나온 눈밭을 만들 때는 하얀 재료를 펼쳐 두고, 손과 주걱으로 길을 내요.</p>
<p>아이가 손에 묻는 걸 꺼리면 주걱으로 먼저 길을 내며 “Look, a road!” 하고 보여 줘요. 아이가 다시 길을 그으면 “Again!” 하고 그 움직임에 말을 붙여요.</p>
<p>쌀가루, 감자전분, 채소, 계절의 자연 소재를 주제와 월령에 맞춰 골라요. 작은 부품과 알레르기 등 주의할 점은 수업 전에 확인해요.</p>
{link(BLOG+'/224507806714','블로그에서 공사장 놀이 읽기','line-link','book')}</div>
<figure>{picture('farm','여러 재료를 담은 농장 테마의 팔각 터프트레이')}<figcaption>농장 놀이 구성 예시 · 실제 재료와 도구는 월령별로 달라요.</figcaption></figure></section>'''
def story():
    return f'''<section class="wrap block split letter"><div>{title('원장 이야기','“한 번 더!”를 <br>기다리는 이유')}</div><div>
<p>브릿지원더의 시작에는 원장이 미국과 캐나다에서 10년 넘게 생활한 경험이 있어요. 친구에게 말을 걸고, 함께 놀고 싶을 때 자연스럽게 쓰던 영어를 아이들과도 나누고 싶었어요.</p>
<p>컵에 담은 재료를 와르르 쏟은 아이가 선생님 쪽으로 빈 컵을 내민다고 상상해 보세요. 그때 “Again?” 하고 물어요. 고개를 끄덕이거나 컵을 한 번 더 밀어 주면, 그걸로 대화가 시작돼요.</p>
<p>원장이 직접 진행하는 수업에서도 아이가 다음에 무엇을 할지 스스로 고를 때까지 기다려요.</p>
</div></section>
<div class="wash"><section class="wrap block split meaning">{picture('bridge-wonder-logo','브릿지원더 공식 로고')}<div><h2>세 겹의 아치와 단풍잎</h2><p>아이와 세상, 놀이와 배움, 한국어와 영어를 잇는 다리를 그렸어요. 가운데 단풍잎은 북미에서 시작된 저희의 이야기를 담고 있어요.</p>
<ul><li>세이지그린</li><li>아이보리</li><li>머스터드</li><li>단풍 오렌지</li></ul></div></section></div>'''
def share(label):
    return f'''<section id="send-guide" class="wrap share-row"><h2>{'가족과 함께 놀아 보세요' if label=='영어놀이' else '함께 오실 분께 보내세요'}</h2><div class="buttons"><button class="action" type="button" data-share hidden>{label} 공유</button><button class="action outline" type="button" data-copy-url hidden>{icon('copy')}링크 복사</button></div><span class="share-message" role="status"></span></section>'''
def games():
    examples=[('teddy','눈이 마주치면 까꿍','Where am I?','두 손으로 내 눈을 가렸다가 “Peekaboo!” 하며 손을 펴요. 아이가 다시 바라보면 한 번 더 해 주세요.'),
      ('welcome','손뼉을 치다 멈춰요','Clap, clap!','손뼉을 천천히 두 번 치고 “Stop!” 하며 멈춰요. 이번엔 아이의 손이 움직일 때 그 속도를 따라가요.'),
      ('colors','같은 색을 찾아요','Can you find something blue?','방 안에서 파란색을 찾아요. 아이가 노란 의자를 가리키면 “A yellow chair!” 하고 아이가 고른 색을 말해 주세요.')]
    return '<section class="wrap games" id="games">'+''.join(f'<article>{picture(art,"")}<div><h2>{text}</h2><blockquote lang="en">“{say}”</blockquote><p>{body}</p></div></article>' for art,text,say,body in examples)+f'''<div class="game-links">{link(BLOG+'/224514037661','마더구스로 놀아 주는 법 읽기','line-link','book')}{link(PROGRAM+'#materials','터프트레이 수업 살펴보기','line-link')}</div></section>'''
def inquiry():
    return f'''<div class="wash"><section id="online-inquiry" class="wrap block request">
<div>{title('온라인 문의','상담 신청','원장이 아이의 월령과 남은 자리를 확인한 뒤 연락드려요.')}
<p>상담 신청은 예약 확정이 아닙니다. 신청할 때 결제는 없어요.</p>
<p>0~6개월은 첫 수업 시기를 톡톡으로 문의해 주세요.</p>
{link(TALK,'네이버 톡톡 상담','line-link','talk')}</div>
<div data-inquiry-root>
<noscript><p>온라인 신청에는 자바스크립트가 필요해요. 전화나 톡톡으로도 문의하실 수 있어요.</p></noscript>
{source('form')}
<p class="assist">신청에 어려움이 있으세요? {link(TEL,PHONE,'line-link','call')}</p>
</div></section></div>'''
def gallery():
    items=[("farm","농장 동물과 건초, 작은 밭이 있는 트레이","농장에 누가 살까요?","Who lives on the farm?"),("ice","펭귄과 얼음으로 꾸민 겨울 트레이","펭귄은 어디에 있을까요?","Where’s the penguin?"),("safari","나무와 물길이 있는 사파리 트레이","누가 물을 마시러 올까요?","Who’s thirsty?")]
    images=''.join(f'<figure>{picture(art,alt)}<figcaption>{caption}<span lang="en">“{english}”</span></figcaption></figure>' for art,alt,caption,english in items)
    return f'<section class="wrap block tray-gallery" id="wonder-instagram-title"><div class="pair"><h2>그림책에서 놀이판으로</h2>{link(IG,"인스타그램에서 보기","line-link","insta")}</div><div class="trays">{images}</div><p class="note">터프트레이 구성 예시예요. 실제 수업의 재료와 도구는 월령과 주제에 맞춰 달라져요.</p></section>'
def welcome():
    return f'''<section class="wrap block split arrival">
<div>{title('방문 전 확인','아이와 챙겨 올 것들')}{link(BLOG+'/224507805545','첫 체험 안내 읽기','line-link','book')}</div>
<div class="sequence"><div><h3>움직이기 편한 옷과 여벌 옷</h3><p>놀이 재료가 묻을 수 있어요. 평소 쓰는 아기 용품도 함께 챙겨 주세요.</p></div>
<div><h3>아이 한 명과 보호자 한 분</h3><p>낯선 곳이 어색하면 보호자 무릎에서 시작해도 괜찮아요. 선생님과 함께 아이가 먼저 손을 뻗을 때까지 기다려요.</p></div>
<div><h3>피해야 할 재료가 있다면</h3><p>예약 전에 {link(TEL,'스마트콜 '+PHONE,'line-link')}로 알려 주세요. 신청서에는 아이의 건강정보를 쓰지 않으셔도 돼요.</p></div></div></section>'''
def body(key):
    if key=='root':
        return [hero(key),facts(),class_intro(),themes(),fees(key),contact(),faq(),channel_links(),prompt()]
    if key=='home':
        return [hero(key),facts(),flow(),gallery(),themes(),fees(key),faq(),contact(),sns(),prompt()]
    if key=='programs':
        return [subhead('수업 안내','아이마다 다른<br>놀이의 속도','같은 그림책에서 시작해도 눈길이 닿는 곳은 달라요. 아이의 손짓과 표정을 보고 선생님이 건네는 영어도 달라져요.','colors',cta('#ages','월령별 놀이','book')+cta('#materials','터프트레이란?','','outline')),facts(),age_guide(),material(),fees(key),faq(),prompt()]
    if key=='experience':
        return [f'''<section class="wrap spread experience-hero"><div>{title('첫 체험수업','아이와 함께하는<br>첫 영어 오감놀이','아이와 보호자가 한 팀이 되어 그림책 속 장면을 가지고 놀아요. 마음에 드는 트레이에서 천천히 시작해 보세요.','h1')}<div class="buttons">{cta('#opening','일정과 비용','calendar')}{cta(FIRST,'첫 방문 준비','','outline')}</div></div>{picture('welcome','','plate',True)}</section>''',facts(),themes(True),fees(key),faq(),prompt()]
    if key=='story':
        return [subhead('원더 이야기','아이의 눈길이<br>머무는 곳에서','브릿지원더에서는 아이가 고른 놀이를 따라가며 영어로 이야기를 나눠요.','wonder-book',cta(PROGRAM,'수업 살펴보기','book')),story(),faq(),sns(),prompt()]
    if key=='visit':
        return [contact(True),inquiry(),fees(key),faq(True),channel_links()]
    if key=='first-visit':
        return [subhead('첫 방문 안내','처음이라도<br>천천히, 함께해요','보호자 무릎에서 책을 펼치는 것부터 시작해요. 수업 내내 아이 곁에서 함께 놀아 주세요.','safari',cta('#directions','주차와 오시는 길','pin')+cta(TRY,'체험 일정','calendar','outline')),facts(),welcome(),flow(),faq(),contact(),share('방문 안내'),prompt()]
    if key=='play':
        return [subhead('집에서 하는 영어놀이','눈을 맞추고<br>영어 한마디','따로 챙길 준비물은 없어요. 마음에 드는 놀이 하나를 읽고 휴대폰을 내려놓으세요.','story-book',cta('#games','놀이 세 가지','book')+cta('#studio','명지 체험 문의','talk','outline')),games(),share('영어놀이'),'<div id="studio">'+prompt()+'</div>']
    if key=='enroll':
        return [subhead('이용 신청 안내','온라인 이용 신청은<br>준비 중이에요','현재 이 페이지에서는 신규 이용 신청이나 전자서명을 받지 않습니다. 체험이나 정규 수업은 먼저 상담해 주세요.','welcome',cta('../visit/#online-inquiry','상담 신청')+cta(TEL,'전화 문의','call','outline'))]
    if key=='privacy':return ['<article class="wrap policy block">'+source('privacy')+'</article>']
    return [subhead('404','페이지를 찾지 못했어요','아래에서 수업 안내와 스튜디오 위치를 다시 확인하실 수 있어요.','story-book',cta('/','홈으로','book')+cta(VISIT,'오시는 길','pin','outline'))]

def generate():
    for key in META:
        path={'root':'/','home':STUDIO,'404':'/404.html'}.get(key,STUDIO+key+'/')
        target=ROOT/path.lstrip('/')
        if key!='404':target=target/'index.html'
        content='\n'.join([head(key,path), f'<body class="studio page-{key}">',header(path),'<main id="main">',*body(key),'</main>',footer(key),scripts(key),'</body>','</html>',''])
        if '--check' in sys.argv:
            if target.read_text(encoding='utf8')!=content: raise SystemExit(f'Stale page: {target}')
        else:
            target.parent.mkdir(exist_ok=True,parents=True)
            target.write_text(content,encoding='utf8')
if __name__=='__main__':generate()
