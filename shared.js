/* 공통 코드: 데이터 계층(Firebase / 데모), 대기 계산, 소리·알림 유틸 */
(function (g) {
'use strict';
const CFG = Object.assign({firebase:null, masterPin:'0000', maxActivePerVisitor:3, siteTitle:'축제 부스 줄서기', appName:'Nowa'}, g.QUEUE_CONFIG || {});

/* ---------- 유틸 ---------- */
const $ = (s, el) => (el || document).querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- 실명 확인: 한글 2~5자만 (별명·이모지·영문·숫자·ㅋㅋ 같은 자음/모음 불가) ---------- */
const BAD_NAME = ['시발','씨발','병신','지랄','새끼','존나','좆','섹스','꺼져','바보','멍청','똥','방귀','응가','익명','아무개','홍길동','테스트','test','관리자','운영자','대장','왕','킹','짱','천재'];

// 본명 확인: 한국 성으로 시작하고, 성 빼고 이름이 1~3글자
const SUR2 = '남궁 제갈 선우 황보 독고 사공 서문 동방 어금 망절 무본 장곡'.split(' ');
const SUR1 = '김이박최정강조윤장임한오서신권황안송전홍유고문양손배백허남심노하곽성차주우구민류나진지엄채원천방공현함변염여추도소석선설마길연위표명기반라왕금옥육인맹제모탁국어은편용예경봉사부가복태목형계피두감음빈동온호범좌팽승간상시갈단견당화창옹순빙종묵묘근낭내해판초궉리림륙려로';
const NICK = '두부 방탄 두리 구라 방구 하마 돼지 멍멍 야옹 뽀뽀 메롱 바부 응애 우유 최강 하늘 사랑 바다 나비 왕자 공주 천재 최고 대박 김치 고구마 감자 고기 라면 치킨 피자 소주 맥주 하하 호호 히히 헤헤 노래 강아지 고양이 이름 성명 본명 학생 손님 사람 누구 비밀 모름 몰라'.split(' ');
// 이름(성 뒤)에 거의 안 쓰는 글자: 된소리(ㄲㄸㅃㅆㅉ)로 시작, ㅒ·ㅙ·ㅞ 모음, 겹받침·ㄲ·ㅆ·ㄷ·ㅈ·ㅋ·ㅌ·ㅎ 받침 (예: 줴, 쌤, 뀨, 왜, 얘, 있, 닭, 좋)
const BAD_CHO = [1, 4, 8, 10, 13], BAD_JUNG = [3, 10, 15], BAD_JONG = [2, 3, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 18, 20, 22, 24, 25, 27];
function oddSyl(ch){ const c = ch.charCodeAt(0) - 0xAC00; if (c < 0 || c > 11171) return true;
  return BAD_CHO.indexOf(Math.floor(c / 588)) >= 0 || BAD_JUNG.indexOf(Math.floor((c % 588) / 28)) >= 0 || BAD_JONG.indexOf(c % 28) >= 0; }
const TALK_END = /(이야|이에요|예요|에요|입니|이다|이지|이임|이얌|이양|이당|이요|해요|했어|하자|라고|래요|거든|지롱|어요|아요|이네|인데|일걸|ㅋ)$/;
// 실제 이름(성 뒤)에 쓰이는 글자 목록 — 여기에 없는 글자가 있으면 장난 이름으로 봐요 (예: 뭉탱이, 드러기, 꺼드럭)
const GIVEN_OK = '쁨믿망샛꽃햇살잎푸맑그롬룸올얀엘버솜가각간갈감강개건걸검겸겨결경계고곤공관광괴교구국군궁권귀규균근글금기긴길나낙난날남낭내녀년녕노농뇌누눈늘능니닉님다단달담당대덕도독돈동두둘득든들등라락란람랑래량러레려력련렬령례로록론롱뢰룡루류률륜륭르른름릉리린림립마만말매맹머면명모목몽무묵문물미민밀바박반발방배백범법벽별병보복본봄봉부분불붕비빈빛사산삼상새색생서석선설섬섭성세소솔송수숙순술숭슬승시식신실심아악안알암애앵야약양어언얼엄여역연열염엽영예오옥온옹와완왕요용우욱운울웅원월위윤유육율융은을음응의이익인일임입자작잔장재쟁저적전절점정제조존종주죽준중지직진질집차찬찰참창채책처천철첨청체초촌총추춘출충취치칠침타탁탄탐태택토통투티파판팔패평포표품풍피필하학한할함항해행향허헌혁현혈협형혜호혹홍화확환활황회효후훈휘휴흔흠흥희힘';
function realNameErr(n){
  if (NICK.indexOf(n) >= 0) return '별명 말고 본명을 적어 주세요';
  { const two0 = SUR2.find(s => n.indexOf(s) === 0), given = n.slice(two0 ? 2 : 1);
    if (NICK.indexOf(given) >= 0 && ['하늘','바다','사랑','나비','노래','보람','슬기','가람','누리','소리','단비'].indexOf(given) < 0) return '별명 말고 본명을 적어 주세요';
    if (/(.)\1/.test(given)) return '본명을 적어 주세요 (같은 글자가 이어져요)';
    if (/이야/.test(n) || TALK_END.test(given) || (n.length >= 4 && /[야요]$/.test(n))) return '말 말고 본명만 적어 주세요 (예: 김민수)';
    if ([...given].some(ch => GIVEN_OK.indexOf(ch) < 0)) return '이름에 잘 안 쓰는 글자가 있어요. 본명을 적어 주세요'; }
  const two = SUR2.find(s => n.indexOf(s) === 0);
  if (two){ if (n.length < 3 || n.length > 5) return '본명을 적어 주세요 (예: 남궁민수)'; return ''; }
  if (SUR1.indexOf(n[0]) < 0) return '성부터 적은 본명만 쓸 수 있어요 (예: 김민수)';
  if (n.length > 4) return '본명을 적어 주세요 (성 포함 2~4글자)';
  return '';
}
function checkName(raw){
  const n = String(raw == null ? '' : raw).trim();
  if (!n) return '이름을 입력해 주세요';
  if (/\s/.test(n)) return '띄어쓰기 없이 적어 주세요';
  if (!/^[가-힣]+$/.test(n)) return '한글 실명만 쓸 수 있어요 (이모지·영어·숫자·ㅋㅋ 불가)';
  if (n.length < 2) return '이름은 2글자 이상이에요';
  if (n.length > 5) return '실명은 5글자까지예요';
  if (/^(.)\1+$/.test(n)) return '실제 이름을 적어 주세요';
  if (BAD_NAME.some(w => n.indexOf(w) >= 0)) return '실제 이름을 적어 주세요';
  const rn = realNameErr(n); if (rn) return rn;
  return '';
}
let toastTimer;
function toast(msg){
  let el = $('#toast');
  if (!el){ el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = msg; el.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), 2800);
}
function cyrb53(str, seed){
  let h1 = 0xdeadbeef ^ (seed || 0), h2 = 0x41c6ce57 ^ (seed || 0);
  for (let i = 0; i < str.length; i++){ const ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}
const hashPin = pin => String(cyrb53('queue-pin:' + String(pin).trim()));
// 느린 PIN 암호: 한 번 확인에 0.1~0.3초 → 전부 넣어 보기가 아주 오래 걸려요
const PIN_ITER = 200000;
async function slowHash(pin, salt){
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(String(pin).trim()), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({name:'PBKDF2', salt:enc.encode('nowa:' + salt), iterations:PIN_ITER, hash:'SHA-256'}, key, 256);
  return 'p2' + Array.from(new Uint8Array(bits)).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 40);
}
const boothPinHash = (id, pin) => slowHash(pin, 'booth:' + id);
const masterPinHash = pin => slowHash(pin, 'master');
async function checkMaster(pin){
  if (CFG.masterHash) return (await masterPinHash(pin)) === CFG.masterHash;
  return pin === String(CFG.masterPin);
}
function clientId(){
  try {
    let id = localStorage.getItem('queue.cid');
    if (!id){ id = 'c' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); localStorage.setItem('queue.cid', id); }
    return id;
  } catch(e){ return 'c' + Math.random().toString(36).slice(2, 10); }
}

/* ---------- 오픈 전 잠금: 12월 24일 오후 2시(한국 시간) 전엔 손님 줄서기가 막혀요 ---------- */
// 부스 운영 화면(booth.html)과 데모 모드는 그대로 써요 → 리허설·연습 가능
const OPEN_AT = Date.parse('2026-12-24T14:00:00+09:00');
const OPEN_TXT = '12월 24일 오후 2시에 열려요';
let SKEW = 0; const NOW = () => Date.now() + SKEW; // 서버 시간과 폰 시계 차이
// 체험 시간: 12월 18일 14시 ~ 자정(한국 시간)만 잠깐 열어 둬요
const TRY_FROM = Date.parse('2026-12-18T14:00:00+09:00'), TRY_TO = Date.parse('2026-12-19T00:00:00+09:00');
// 자체 테스트 페이지(selftest.html) 안에서 열린 화면이면: 점검 안내·오픈 전 잠금 없이 테스트 부스까지 보여 줘요
const ST = (() => { try { return g.top !== g && /selftest\.html$/.test(g.top.location.pathname); } catch(e){ return false; } })();
if (ST){ try { const T = g.top; T.__stErr = T.__stErr || []; const pg = location.pathname.split('/').pop();
  g.addEventListener('error', e => T.__stErr.push(pg + ': ' + (e.message || e.type)));
  g.addEventListener('unhandledrejection', e => T.__stErr.push(pg + ': ' + String(e.reason && e.reason.message || e.reason))); } catch(e){} }
const LOCKED = () => !ST && NOW() < OPEN_AT && !(NOW() >= TRY_FROM && NOW() < TRY_TO);
const PRE = () => LOCKED() && !/booth\.html$/.test(location.pathname) && !(typeof Data !== 'undefined' && Data && Data.mode === 'demo');
function untilOpen(){
  const ms = OPEN_AT - NOW(); if (ms <= 0) return '';
  const day = n => new Date(n + 9 * 3600e3).toISOString().slice(0, 10);
  const dd = Math.round((Date.parse(day(OPEN_AT)) - Date.parse(day(NOW()))) / 864e5);
  if (ms > 864e5) return 'D-' + dd;
  const s = Math.ceil(ms / 1000), p = n => String(n).padStart(2, '0');
  return p(Math.floor(s / 3600)) + ':' + p(Math.floor(s / 60) % 60) + ':' + p(s % 60) + ' 남음';
}
// 오픈 하루 전부터는 초 단위로 줄어들어요: 화면의 .cd 칸을 1초마다 고쳐 써요
setInterval(() => { if (typeof document === 'undefined') return; const els = document.querySelectorAll('.cd'); if (!els.length) return; const t = untilOpen(); els.forEach(e => { if (e.textContent !== t) e.textContent = t; }); }, 1000);

// 오픈 시각(서버 시간 기준)을 넘는 순간 한 번 새로고침해서 열려요
{ let wasPre = LOCKED(); const w = setInterval(() => { if (wasPre !== LOCKED()){ wasPre = LOCKED(); clearInterval(w); setTimeout(() => { try { location.reload(); } catch(e){} }, 1000 + Math.random() * 7000); } }, 1000); }

/* ---------- 대기 계산 ---------- */
const LV = {
  ok:{t:'여유', c:'ok'}, busy:{t:'보통', c:'busy'}, full:{t:'혼잡', c:'full'},
  paused:{t:'접수 중지', c:'off'}, capped:{t:'접수 마감', c:'off'}, closed:{t:'운영 종료', c:'off'}
};
const est = (m, idx) => Math.round(Math.ceil(idx / m.cap) * m.avg);
function derive(booths, tickets){
  const d = {}, pre = PRE();
  LV.paused.t = pre ? '오픈 전' : '접수 중지';
  booths.forEach(b => { d[b.id] = {b, all:[], waiting:[], called:[], done:0, cap:1, avg:5, base:5, auto:null, durs:[], waitMin:0, level:'ok'}; });
  tickets.slice().sort((a, b) => (((a.pos != null ? a.pos : a.no) || 0) - ((b.pos != null ? b.pos : b.no) || 0)) || ((a.createdAt || 0) - (b.createdAt || 0))).forEach(t => {
    const m = d[t.boothId]; if (!m) return;
    m.all.push(t);
    if (t.status === 'waiting') m.waiting.push(t);
    else if (t.status === 'called') m.called.push(t);
    else if (t.status === 'done'){
      m.done++;
      const dur = t.calledAt && t.doneAt ? (t.doneAt - t.calledAt) / 60000 : 0;
      if (dur >= 0.3 && dur <= 60) m.durs.push({d:dur, at:t.doneAt});
    }
  });
  Object.keys(d).forEach(id => {
    const m = d[id], b = m.b;
    m.cap = Math.max(1, +b.capacity || 1);
    m.base = Math.max(1, +b.avgMin || 5);
    m.avg = m.base;
    // 자동 보정: 최근 12팀의 실제 이용 시간(호출→완료)을 운영자가 정한 평균과 섞어요. 팀이 쌓일수록 실측 비중이 커져요(최대 80%).
    const recent = m.durs.sort((p, q) => q.at - p.at).slice(0, 12).map(x => x.d).sort((p, q) => p - q);
    if (recent.length >= 3){
      const use = recent.length >= 6 ? recent.slice(1, -1) : recent;
      const meas = use.reduce((s, v) => s + v, 0) / use.length, w = Math.min(0.8, recent.length / 12 * 0.8);
      m.avg = Math.max(1, m.base * (1 - w) + meas * w);
      m.auto = {n:recent.length, meas:Math.round(meas * 10) / 10, avg:Math.round(m.avg * 10) / 10};
    }
    m.waitMin = est(m, m.waiting.length);
    m.maxQ = Math.max(0, +b.maxQ || 0); m.capped = m.maxQ > 0 && m.waiting.length >= m.maxQ;
    if (pre && b.status !== 'closed'){ m.b = Object.assign({}, b, {status:'paused'}); m.pre = true; }
    m.level = m.b.status === 'closed' ? 'closed' : m.pre ? 'paused' : b.status === 'closed' ? 'closed' : b.status === 'paused' ? 'paused' : m.capped ? 'capped' : m.waitMin <= 10 ? 'ok' : m.waitMin <= 25 ? 'busy' : 'full';
  });
  return d;
}
function orderedBooths(d, sort){
  const arr = Object.keys(d).map(k => d[k]);
  const base = (a, b) => ((a.b.createdAt || 0) - (b.b.createdAt || 0)) || String(a.b.name).localeCompare(String(b.b.name), 'ko');
  if (sort === 'wait'){
    const rank = m => (m.level === 'closed' ? 2 : m.level === 'paused' || m.level === 'capped' ? 1 : 0);
    return arr.sort((a, b) => rank(a) - rank(b) || a.waitMin - b.waitMin || a.waiting.length - b.waiting.length || base(a, b));
  }
  return arr.sort(base);
}
function etaBig(m){
  if (m.level === 'closed') return '<span class="big word">종료</span>';
  if (m.level === 'paused') return '<span class="big word">' + (m.pre ? '오픈 전' : '접수 중지') + '</span>';
  if (m.level === 'capped') return '<span class="big word">접수 마감</span>';
  if (m.waitMin === 0) return '<span class="big word">바로 입장</span>';
  return '<span class="big">' + m.waitMin + '<small>분</small></span>';
}
const ICONS = ['💻','🔬','🎲','🔐','🍢','🎨','🎤','🎮','📷','🧪','🎯','🍦','☕','🎵','🧩','🎪','🎄','🎅','⛄','🎁','🔔','🦌','🍪','⭐'];
const COLORS = 8;
function look(b){
  const h = cyrb53(String(b.id || b.name || ''));
  const color = Number.isInteger(b.color) ? ((b.color % COLORS) + COLORS) % COLORS : h % COLORS;
  return {icon:b.icon || '🎪', color};
}
function nowNo(m){
  let best = null;
  m.all.forEach(t => { if (t.calledAt && (!best || t.calledAt > best.calledAt)) best = t; });
  return best ? best.no : null;
}
function gaugePct(m){
  if (m.level === 'closed') return 0;
  return Math.max(m.waiting.length ? 8 : 0, Math.min(100, Math.round(m.waitMin / 40 * 100)));
}
function rowHtml(m, mine, o){
  o = o || {};
  const b = m.b, lv = LV[m.level], lk = look(b), open = m.level !== 'closed' && m.level !== 'paused' && m.level !== 'capped';
  const now = nowNo(m);
  const tags = (o.hot ? '<span class="chip hot">인기</span>' : '') + (o.best ? '<span class="chip fast">빨리 입장</span>' : '');
  const bump = o.bump ? ' bump' : '';
  const sub = b.loc ? esc(b.loc) : (open ? (now ? '지금 #' + now + ' 입장 중' : '') : lv.t);
  const right = !open ? '<span class="chip ' + lv.c + '">' + lv.t + '</span>'
    : mine ? '<span class="chip mine">내 번호 #' + mine.no + '</span><i>대기 ' + rn(m.waiting.length, 'w:' + b.id) + '팀</i>'
    : '<b class="lv' + bump + '">' + (m.waitMin === 0 ? '바로 입장' : '약 ' + rn(m.waitMin, 'eta:' + b.id) + '<small>분</small>') + '</b><i class="' + bump.trim() + '">대기 ' + rn(m.waiting.length, 'w:' + b.id) + '팀</i>';
  return '<button class="trow ' + lv.c + ' c' + lk.color + '" data-act="booth" data-id="' + esc(b.id) + '">' +
    '<span class="tile">' + ico(lk.icon) + '</span>' +
    '<span class="tr-main"><span class="tr-name">' + esc(b.name) + tags + '</span><span class="tr-sub">' + sub + '</span></span>' +
    '<span class="tr-right">' + right + '</span></button>';
}
/* 부스 카드 (4:3) */
function cardHtml(m, mine, o){
  o = o || {};
  const b = m.b, lv = LV[m.level], lk = look(b), open = m.level !== 'closed' && m.level !== 'paused' && m.level !== 'capped';
  const bump = o.bump ? ' bump' : '';
  const badge = !open ? '<span class="bc-st off">' + lv.t + '</span>' : m.waitMin === 0 ? '<span class="bc-st ok">바로 입장</span>' : '<span class="bc-st ' + lv.c + '">' + lv.t + '</span>';
  const tags = (o.hot ? '<span class="bc-tag hot">인기</span>' : '') + (o.best && m.waitMin > 0 ? '<span class="bc-tag fast">빨리 입장</span>' : '') + (mine ? '<span class="bc-tag mine">내 번호 #' + mine.no + '</span>' : '');
  const wait = !open ? '<em class="off">' + lv.t + '</em>' : m.waitMin === 0 ? '<em class="ok' + bump + '">바로 입장</em>' : '<em class="' + lv.c + bump + '">약 ' + rn(m.waitMin, 'eta:' + b.id) + '분</em>';
  return '<button class="bcard ' + lv.c + ' c' + lk.color + (mine ? ' is-mine' : '') + '" data-act="booth" data-id="' + esc(b.id) + '" aria-label="' + esc(b.name) + ', ' + (open ? (m.waitMin === 0 ? '바로 입장' : '약 ' + m.waitMin + '분') : lv.t) + ', 대기 ' + m.waiting.length + '팀">' +
    '<span class="bc-top">' + badge + '<span class="bc-tags">' + tags + '</span><span class="bc-ico">' + ico(lk.icon) + '</span></span>' +
    '<span class="bc-bot"><b class="bc-name">' + esc(b.name) + '</b><span class="bc-wait">' + wait + '<i>대기 ' + rn(m.waiting.length, 'w:' + b.id) + '팀</i></span></span></button>';
}
function pinHtml(m){
  const b = m.b, lv = LV[m.level], lk = look(b);
  return '<button class="pin ' + lv.c + '" style="left:' + b.x + '%;top:' + b.y + '%" data-act="booth" data-id="' + esc(b.id) + '" aria-label="' + esc(b.name) + ' 대기 ' + m.waiting.length + '팀">' +
    '<span class="dot">' + (m.level === 'closed' ? '–' : m.waiting.length) + '</span><span class="lbl">' + ico(lk.icon) + ' ' + esc(b.name) + '</span></button>';
}
function liveInfoHtml(m){
  const lv = LV[m.level], now = nowNo(m);
  return '<div class="livebox"><div><b>' + rn(m.waiting.length, 'li:' + m.b.id) + '팀</b><span>지금 대기</span></div><div><b>' +
    (m.level === 'closed' ? '종료' : m.level === 'paused' ? (m.pre ? '오픈 전' : '중지') : m.level === 'capped' ? '마감' : m.waitMin === 0 ? '바로' : '약 ' + m.waitMin + '분') + '</b><span>새로 줄 서면</span></div>' +
    '<div><b' + (now ? '' : ' class="dim"') + '>' + (now ? '#' + now : '호출 전') + '</b><span>지금 입장</span></div></div>' +
    (m.auto ? '<p class="autonote">⏱ 최근 ' + m.auto.n + '팀의 실제 이용 시간(평균 ' + m.auto.meas + '분)을 반영한 예상이에요.</p>' : '');
}
/* ===== 행사 통계 ===== */
function stats(booths, tickets){
  const min = (a, b) => a && b ? (b - a) / 60000 : null, avg = a => a.length ? a.reduce((s, v) => s + v, 0) / a.length : null;
  const per = booths.map(b => {
    const ts = tickets.filter(t => t.boothId === b.id);
    const waits = ts.map(t => min(t.createdAt, t.calledAt)).filter(v => v != null && v >= 0 && v < 240);
    const uses = ts.map(t => min(t.calledAt, t.doneAt)).filter(v => v != null && v >= 0.3 && v <= 60);
    const hrs = {}; ts.forEach(t => { if (t.createdAt){ const h = new Date(t.createdAt).getHours(); hrs[h] = (hrs[h] || 0) + 1; } });
    const peak = Object.keys(hrs).sort((x, y) => hrs[y] - hrs[x])[0];
    return {b, total:ts.length, people:ts.reduce((s, t) => s + (+t.size || 1), 0), done:ts.filter(t => t.status === 'done').length, noshow:ts.filter(t => t.status === 'noshow').length,
      cancelled:ts.filter(t => t.status === 'cancelled').length, walkin:ts.filter(t => t.walkin).length, wait:avg(waits), use:avg(uses), peak:peak != null ? +peak : null,
      mood:avg(ts.filter(t => t.mood).map(t => +t.mood)), nMood:ts.filter(t => t.mood).length,
      reviews:ts.filter(t => t.review).sort((x, y) => (y.doneAt || 0) - (x.doneAt || 0)).map(t => ({mood:+t.mood || 0, text:t.review, name:t.name}))};
  });
  const hours = Array(24).fill(0); tickets.forEach(t => { if (t.createdAt) hours[new Date(t.createdAt).getHours()]++; });
  const waitsAll = tickets.map(t => min(t.createdAt, t.calledAt)).filter(v => v != null && v >= 0 && v < 240);
  const clients = new Set(tickets.filter(t => t.clientId && !t.walkin).map(t => t.clientId));
  const pk = hours.indexOf(Math.max(...hours));
  return {per, hours, total:tickets.length, people:tickets.reduce((s, t) => s + (+t.size || 1), 0), done:tickets.filter(t => t.status === 'done').length,
    noshow:tickets.filter(t => t.status === 'noshow').length, wait:avg(waitsAll), mood:avg(tickets.filter(t => t.mood).map(t => +t.mood)), nMood:tickets.filter(t => t.mood).length, visitors:clients.size, peak:Math.max(...hours) ? pk : null};
}
function statsCsv(booths, tickets){
  const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"', st = {waiting:'대기', called:'호출', done:'완료', noshow:'노쇼', cancelled:'취소'};
  const f = ms => ms ? new Date(ms).toLocaleString('ko-KR', {hour12:false}) : '';
  const nm = {}; booths.forEach(b => { nm[b.id] = b.name; });
  const rows = [['부스', '번호', '이름', '인원', '상태', '현장접수', '접수', '호출', '완료', '대기(분)', '이용(분)', '만족도(1-5)', '후기']];
  tickets.slice().sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0)).forEach(t => rows.push([nm[t.boothId] || t.boothId, t.no, t.name, t.size, st[t.status] || t.status, t.walkin ? 'O' : '', f(t.createdAt), f(t.calledAt), f(t.doneAt),
    t.calledAt && t.createdAt ? Math.round((t.calledAt - t.createdAt) / 600) / 100 : '', t.doneAt && t.calledAt ? Math.round((t.doneAt - t.calledAt) / 600) / 100 : '', t.mood || '', t.review || '']));
  return '﻿' + rows.map(r => r.map(q).join(',')).join('\r\n');
}
function confetti(n){
  try {
    if (g.matchMedia && g.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const colors = ['#5B3DF5', '#E23D4B', '#F2A100', '#0E8A43', '#0A7C99', '#CF2F8E', '#2457E6', '#FFD93D'];
    const box = document.createElement('div'); box.className = 'confetti'; box.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < (n || 46); i++){
      const p = document.createElement('i');
      p.style.left = (Math.random() * 100) + '%';
      p.style.background = colors[i % colors.length];
      p.style.setProperty('--x', (Math.random() * 160 - 80) + 'px');
      p.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
      p.style.setProperty('--d', (1.7 + Math.random() * 1.4) + 's');
      p.style.animationDelay = (Math.random() * 0.35) + 's';
      box.appendChild(p);
    }
    document.body.appendChild(box); setTimeout(() => box.remove(), 3800);
  } catch(e){}
}

/* ---------- 소리·알림 ---------- */
let actx = null, flashTimer = null, origTitle = null;
function unlockAudio(){
  try { actx = actx || new (g.AudioContext || g.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch(e){}
}
function beep(freqs){
  try {
    unlockAudio(); if (!actx) return;
    const t0 = actx.currentTime;
    (freqs || [880, 1175]).forEach((f, i) => {
      const o = actx.createOscillator(), gn = actx.createGain(), t = t0 + i * 0.22;
      o.type = 'sine'; o.frequency.value = f;
      gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(0.28, t + 0.02); gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      o.connect(gn); gn.connect(actx.destination); o.start(t); o.stop(t + 0.22);
    });
  } catch(e){}
}
/* ---------- 접속 소리 (v100): 평소 = 맑은 차임 3음, 첫 접속 = 번호표 인쇄 "드르륵" + 딩동 + 반짝 ----------
   브라우저는 화면을 한 번도 안 눌렀으면 소리를 막아요. 그래서 바로 못 울리면, 애니메이션 중에 화면을 처음 누를 때 울려요. */
function introSound(kind, rc, xm){
  const xmas = xm == null ? XMAS : xm;
  const bell = (t, f, v, d) => { const o = actx.createOscillator(), o2 = actx.createOscillator(), gn = actx.createGain();
    o.type = 'sine'; o2.type = 'triangle'; o.frequency.value = f; o2.frequency.value = f * 2.01;
    gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(v * 2, t + 0.012); gn.gain.exponentialRampToValueAtTime(0.0001, t + d);
    const g2 = actx.createGain(); g2.gain.value = 0.25; o.connect(gn); o2.connect(g2); g2.connect(gn); gn.connect(actx.destination);
    o.start(t); o2.start(t); o.stop(t + d + 0.05); o2.stop(t + d + 0.05); };
  const tick = (t, v) => { const n = Math.floor(actx.sampleRate * 0.035), b = actx.createBuffer(1, n, actx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    const src = actx.createBufferSource(), f = actx.createBiquadFilter(), gn = actx.createGain(); src.buffer = b; f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 1.2; gn.gain.value = v * 1.8;
    src.connect(f); f.connect(gn); gn.connect(actx.destination); src.start(t); };
  // 징글벨(1857년, 저작권이 끝난 캐럴) 후렴을 오르골 종소리로: 평소 = "징글벨 징글벨", 첫 접속 = "징글벨 징글벨 징글 올 더 웨이"
  const carol = (t, full) => {
    const E = 1318.5, G = 1568, C = 1046.5, D = 1174.7, q = 0.17;
    const notes = [[E,0,1],[E,1,1],[E,2,2],[E,4,1],[E,5,1],[E,6,2]].concat(full ? [[E,8,1],[G,9,1],[C,10,1.5],[D,11.5,.5],[E,12,4]] : []);
    notes.forEach(([f, b, len]) => bell(t + b * q, f, 0.13, Math.max(0.35, len * q * 2.2)));
    // 아래 화음(부드럽게)
    const chord = (b, fs, len) => fs.forEach(f => bell(t + b * q, f, 0.035, len * q * 1.6));
    chord(0, [523.3, 659.3], 4); chord(4, [523.3, 659.3], 4); if (full){ chord(8, [523.3, 659.3], 2); chord(10, [440, 587.3], 2); chord(12, [523.3, 659.3, 784], 4); }
    // 썰매 방울: 박자마다 찰랑
    const beats = full ? 16 : 8; for (let i = 0; i < beats; i++) tick(t + i * q + (i % 2 ? 0.02 : 0), i % 2 ? 0.1 : 0.17);
  };
  const play = late => {
    const t0 = actx.currentTime + 0.03;
    if (kind === 'first'){
      const p = late ? 0 : 0.75;                       // 인쇄(0.75~1.85초) 드르륵
      if (!late) for (let i = 0; i < 9; i++) tick(t0 + p + i * 0.122, 0.5);
      const d = late ? 0 : 1.9;                         // 번호표가 통 튈 때
      if (xmas) return carol(t0 + d - 0.1, true);       // 크리스마스: 캐럴
      bell(t0 + d, 1046.5, 0.22, 0.9); bell(t0 + d + 0.16, 1318.5, 0.2, 1.1);     // 딩-동
      [1568, 2093, 2637].forEach((f, i) => bell(t0 + d + 0.45 + i * 0.07, f, 0.07, 0.5));   // 반짝
    } else {
      if (xmas) return carol(t0 + (late ? 0 : 0.35), false);
      [1046.5, 1318.5, 1568].forEach((f, i) => bell(t0 + (late ? 0 : 0.45) + i * 0.11, f, 0.16, 0.8));
    }
  };
  if (rc){ const keep = actx; actx = rc; try { play(false); } finally { actx = keep; } return; }   // 미리 듣기 파일 만들기용
  try {
    actx = actx || new (g.AudioContext || g.webkitAudioContext)();
    if (actx.state === 'running') return play(false);
    actx.resume().then(() => { if (actx.state === 'running') play(false); }).catch(() => {});
    const T = Date.now(), once = () => { ['pointerdown', 'keydown', 'touchstart'].forEach(e => document.removeEventListener(e, once, true));
      if (Date.now() - T > (kind === 'first' ? 4500 : 2600)) return; unlockAudio(); setTimeout(() => { if (actx && actx.state === 'running') play(true); }, 30); };
    ['pointerdown', 'keydown', 'touchstart'].forEach(e => document.addEventListener(e, once, true));
  } catch(e){}
}
function flashTitle(msg){
  if (document.visibilityState === 'visible' && document.hasFocus && document.hasFocus()) return;
  if (flashTimer) return;
  origTitle = document.title; let on = false;
  flashTimer = setInterval(() => { on = !on; document.title = on ? msg : origTitle; }, 900);
  const stop = () => { if (!flashTimer) return; clearInterval(flashTimer); flashTimer = null; document.title = origTitle; };
  document.addEventListener('visibilitychange', stop, {once:true}); g.addEventListener('focus', stop, {once:true});
}
document.addEventListener('pointerdown', unlockAudio, {once:true});

/* ---------- 데이터 계층 ---------- */
const SAMPLES = [
  {name:'컴퓨터 동아리 Ctrl+C', desc:'반도체 공정 시뮬레이터 체험', loc:'본관 2층 어학실', avgMin:6, capacity:2, x:19.4, y:18.3, q:3},
  {name:'과학 실험 부스', desc:'슬라임과 정전기 실험', loc:'본관 2층 과학 실습실', avgMin:5, capacity:3, x:85, y:83, q:7},
  {name:'보드게임 카페', desc:'친구랑 한 판', loc:'본관 2층 1-3반', avgMin:15, capacity:2, x:29.5, y:83, q:2},
  {name:'방탈출', desc:'10분 안에 탈출하기', loc:'본관 2층 1-5반', avgMin:12, capacity:1, x:66, y:83, q:5},
  {name:'떡볶이 가게', desc:'매콤달콤 분식', loc:'본관 2층 1-6반', avgMin:4, capacity:4, x:75.5, y:83, q:0}
];
const DEMO_PIN = '1111';
const toList = v => Object.keys(v || {}).map(id => Object.assign({id}, v[id]));
function loadScript(src){
  return new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('load ' + src)); document.head.appendChild(s);
  });
}

/* ---------- 서비스 점검(자체 테스트 중): 모든 화면을 막고 안내를 띄워요. 시간이 지나면 저절로 풀려요 ---------- */
let MAINT = null;
function maintOn(){ return !!(MAINT && MAINT.on && NOW() < (+MAINT.until || 0)); }
// 오픈 12시간 전부터 오픈까지 손님 화면(visitor)은 잠가요 (선생님 요청: 오후 2시 전 줄서기 금지)
const PRELOCK_FROM = OPEN_AT - 12 * 3600e3;
function prelockOn(){ return typeof location !== 'undefined' && /visitor\.html$/.test(location.pathname) && NOW() >= PRELOCK_FROM && NOW() < OPEN_AT; }
function paintMaint(){
  if (typeof document === 'undefined' || ST || /selftest\.html$/.test(location.pathname)) return;
  let el = document.getElementById('nowa-maint');
  const mode = maintOn() ? 'maint' : prelockOn() ? 'pre' : '';
  if (!mode){ if (el){ el.remove(); document.documentElement.style.overflow = ''; } return; }
  const pre = mode === 'pre';
  const t = new Date((pre ? OPEN_AT : +MAINT.until) + 9 * 3600e3), hh = t.getUTCHours(), mm = String(t.getUTCMinutes()).padStart(2, '0');
  const when = (hh < 12 ? '오전 ' : '오후 ') + ((hh % 12) || 12) + ':' + mm;
  const wm = WORD.replace('class="wordmark"', 'style="height:30px;width:auto;display:block;color:#fff"');
  const mk = y => { const m = 'radial-gradient(circle at 0 ' + y + ',transparent 15px,#000 16px) left/51% 100% no-repeat,radial-gradient(circle at 100% ' + y + ',transparent 15px,#000 16px) right/51% 100% no-repeat'; return '-webkit-mask:' + m + ';mask:' + m; };
  const html = (XMAS ? '<div class="snow" style="position:absolute;z-index:0">' + XSNOW + '</div>' : '') + '<style>@keyframes nmB{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.6);opacity:.45}}@keyframes nmF{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-6px) rotate(4deg)}}</style>' +
    '<div style="position:absolute;top:-120px;right:-90px;width:300px;height:300px;border-radius:50%;background:rgba(255,255,255,.08)"></div>' +
    '<div style="position:absolute;bottom:-140px;left:-110px;width:340px;height:340px;border-radius:50%;background:rgba(255,255,255,.06)"></div>' +
    '<div style="position:relative;width:100%;max-width:360px;display:flex;flex-direction:column;align-items:center">' +
    '<div style="display:flex;flex-direction:column;align-items:center;margin-bottom:24px"><div style="display:flex;align-items:center;gap:10px"><span class="mkw" style="position:relative;display:inline-block;font-size:30px"><img src="mark.svg" alt="" width="40" height="30" style="filter:drop-shadow(0 2px 0 rgba(0,0,0,.12));display:block">' + (XMAS ? HAT : '') + '</span>' + wm + '</div>' +
    '<div style="margin-top:6px;font-size:13px;font-weight:800;color:rgba(255,255,255,.78);letter-spacing:.02em">by Ctrl+C</div></div>' +
    '<div style="width:100%;filter:drop-shadow(0 18px 30px rgba(10,40,120,.35))">' +
        '<div style="background:#fff;border-radius:26px 26px 0 0;padding:30px 24px 22px;text-align:center;' + mk('100%') + '">' +
          '<div style="font-size:54px;line-height:1;display:inline-block;animation:nmF 2.4s ease-in-out infinite">' + (pre ? '🎪' : '🛠️') + '</div>' +
          '<h1 style="font-size:26px;font-weight:900;margin:16px 0 8px;color:#14141F;letter-spacing:-.02em">' + (pre ? '곧 열려요!' : '잠깐 점검 중이에요!') + '</h1>' +
          '<p style="font-size:16px;line-height:1.6;margin:0;color:#4E5968">' + (pre ? '줄서기는 <b>오후 2시</b>부터 시작해요<br>조금만 기다려 주세요 🙌' : '더 안전하고 튼튼한 Nowa를 위해<br>점검 중이에요 💪') + '</p>' +
        '</div>' +
        '<div style="background:#F2F7FF;border-radius:0 0 26px 26px;padding:20px 24px 24px;text-align:center;' + mk('0') + '">' +
          '<div style="margin:-20px 0 18px;border-top:2.5px dashed #C9DCFB"></div>' +
          '<div style="font-size:13px;font-weight:800;color:#3182F6;letter-spacing:.04em">' + (pre ? '열리는 시각' : '다시 만나는 시각') + '</div>' +
          '<div style="font-size:40px;font-weight:900;color:#1B64DA;letter-spacing:-.03em;margin-top:2px;font-variant-numeric:tabular-nums">' + when + '</div>' +
          '<div style="font-size:14px;color:#6B7684;margin-top:2px">' + (pre ? untilOpen() : '조금만 기다려 주세요 👋') + '</div>' +
        '</div>' +
    '</div>' +
    '<div style="margin-top:26px;display:inline-flex;align-items:center;gap:8px;background:rgba(255,255,255,.16);color:#fff;font-weight:800;font-size:14px;border-radius:999px;padding:8px 16px">' +
      '<span style="width:9px;height:9px;border-radius:50%;background:#FFC81E;animation:nmB 1.4s ease-in-out infinite"></span>' + (pre ? (XMAS ? '🎄 메리 크리스마스! 동아리 부스전' : '12월 24일 동아리 부스전') : '데모 테스트 중') + '</div>' +
    '</div>';
  if (!el){ el = document.createElement('div'); el.id = 'nowa-maint'; el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-live', 'assertive');
    el.style.cssText = 'position:fixed;inset:0;z-index:2147483647;overflow:hidden;background:linear-gradient(160deg,#4A93FF 0%,#3182F6 45%,#1B64DA 100%);color:#fff;display:flex;align-items:center;justify-content:center;padding:24px;font-family:inherit';
    ['click', 'keydown', 'touchstart', 'pointerdown'].forEach(ev => el.addEventListener(ev, e => e.stopPropagation(), true));
    (document.body || document.documentElement).appendChild(el); }
  if (el.innerHTML !== html) el.innerHTML = html;
  document.documentElement.style.overflow = 'hidden';
}
function watchMaint(db){
  try { db.ref('maint').on('value', s => { MAINT = s.val(); paintMaint(); }); } catch(e){}
  setInterval(paintMaint, 1000);
}

/* 번호표 받기: 학교 와이파이처럼 연결이 자꾸 끊겨도 저절로 다시 시도해요.
   번호 세기(transaction)가 끊김으로 취소되면 다시 연결될 때까지 기다렸다가 최대 6번 더 해 봐요. */
async function addTicketOn(db, boothId, data){
  let r = null, last = null;
  for (let i = 0; i < 7; i++){
    try { r = await db.ref('counters/' + boothId).transaction(n => (n || 0) + 1); if (r && r.committed) break; last = new Error('counter'); }
    catch(e){ last = e; }
    await new Promise(res => setTimeout(res, 600 + i * 700 + Math.random() * 400));
  }
  if (!r || !r.committed) throw last || new Error('counter');
  const no = r.snapshot.val();
  const ref = db.ref('tickets').push();
  await ref.set(Object.assign({}, data, {boothId, no, status:'waiting', createdAt:g.firebase.database.ServerValue.TIMESTAMP}));
  return {id:ref.key, no};
}

/* ---------- 접속 중 표시 (v110): 손님 앱을 열어 둔 폰 수, 부스별 운영자 접속 수 ----------
   presence/{폰}: 손님 앱(visitor)을 열고 있으면 생기고, 닫거나 인터넷이 끊기면 서버가 1분 안에 지워요.
   opsOnline/{부스}/{폰}: 운영자 화면에서 그 부스로 로그인해 있으면 생겨요. */
let PRES_DB = null, OPS_REF = null;
function startPresence(db){
  PRES_DB = db;
  try {
    if (ST || typeof location === 'undefined' || !/visitor\.html$/.test(location.pathname)) return;
    const me = db.ref('presence/' + clientId());
    db.ref('.info/connected').on('value', s => { if (s.val() !== true) return;
      me.onDisconnect().remove().then(() => me.set({t:g.firebase.database.ServerValue.TIMESTAMP})).catch(() => {}); });
  } catch(e){}
}
function opsPresence(boothId){
  const db = PRES_DB; if (!db) return;
  try {
    if (OPS_REF){ OPS_REF.onDisconnect().cancel(); OPS_REF.remove().catch(() => {}); OPS_REF = null; }
    if (!boothId || ST) return;
    OPS_REF = db.ref('opsOnline/' + boothId + '/' + clientId());
    const ref = OPS_REF;
    db.ref('.info/connected').on('value', s => { if (s.val() !== true || ref !== OPS_REF) return;
      ref.onDisconnect().remove().then(() => ref.set(g.firebase.database.ServerValue.TIMESTAMP)).catch(() => {}); });
  } catch(e){}
}
function onPresence(cb){ if (!PRES_DB) return () => {}; const r = PRES_DB.ref('presence'), f = s => cb(s.numChildren()); r.on('value', f, () => cb(null)); return () => r.off('value', f); }
function onOpsOnline(cb){ if (!PRES_DB) return () => {}; const r = PRES_DB.ref('opsOnline'), f = s => { const o = {}; s.forEach(c => { o[c.key] = c.numChildren(); }); cb(o); }; r.on('value', f, () => cb(null)); return () => r.off('value', f); }

function firebaseData(){
  let db = null;
  const onErrGlobal = [];
  return {
    mode:'firebase',
    async init(){
      if (!g.firebase){
        const base = 'https://www.gstatic.com/firebasejs/10.12.2/';
        // 서버 주소에 미리 연결을 열어 두면 첫 연결이 0.2~0.5초 빨라져요
        try { const dbHost = new URL(CFG.firebase.databaseURL).origin; [dbHost, 'https://www.gstatic.com'].forEach(h => { if (!document.querySelector('link[rel=preconnect][href="' + h + '"]')){ const l = document.createElement('link'); l.rel = 'preconnect'; l.href = h; l.crossOrigin = ''; document.head.appendChild(l); } }); } catch(e){}
        await loadScript(base + 'firebase-app-compat.js');
        await loadScript(base + 'firebase-database-compat.js');
      }
      if (!g.firebase.apps || !g.firebase.apps.length) g.firebase.initializeApp(CFG.firebase);
      db = g.firebase.database();
      try { db.ref('.info/serverTimeOffset').on('value', x => { SKEW = +x.val() || 0; }); } catch(e){}
      watchMaint(db);
      startPresence(db);
    },
    onBooths(cb, err){ const r = db.ref('booths'); const f = s => cb(toList(s.val()).filter(b => !b.test || ST || /selftest\.html$/.test(location.pathname))); r.on('value', f, err); return () => r.off('value', f); },
    onTickets(cb, err){ const r = db.ref('tickets'); const f = s => cb(toList(s.val())); r.on('value', f, err); return () => r.off('value', f); },
    onNotice(cb, err){ const r = db.ref('notice'); const f = s => cb(s.val()); r.on('value', f, err); return () => r.off('value', f); },
    async setNotice(n){ await db.ref('notice').set(n || null); },
    onEvent(cb, err){ const r = db.ref('event'); const f = s => cb(s.val()); r.on('value', f, err || (() => cb(null))); return () => r.off('value', f); },
    async setEvent(e){ await db.ref('event').set(e || null); },
    async resetAll(o){
      // 통째로 지우기는 규칙으로 막혀 있어서 하나씩 지워요 (부스전 당일엔 규칙이 이것도 막아요)
      const [t, b, c] = await Promise.all(['tickets', 'booths', 'counters'].map(p => db.ref(p).once('value').then(s => Object.keys(s.val() || {}))));
      const up = {notice:null}; t.forEach(k => { up['tickets/' + k] = null; }); c.forEach(k => { up['counters/' + k] = null; });
      if (o && o.booths) b.forEach(k => { up['booths/' + k] = null; up['pins/' + k] = null; });
      const ks = Object.keys(up); for (let i = 0; i < ks.length; i += 500){ const part = {}; ks.slice(i, i + 500).forEach(k => { part[k] = up[k]; }); await db.ref().update(part); }
    },
    rest(on){ try { if (on) db.goOffline(); else db.goOnline(); } catch(e){} },
    onConnection(cb){ const r = db.ref('.info/connected'); const f = s => cb(!!s.val()); r.on('value', f); return () => r.off('value', f); },
    async saveBooth(id, data){
      if (id){ await db.ref('booths/' + id).update(data); return id; }
      const ref = db.ref('booths').push(); await ref.set(data); return ref.key;
    },
    async deleteBooth(id, ticketIds){
      const up = {}; up['booths/' + id] = null; up['counters/' + id] = null; up['pins/' + id] = null;
      (ticketIds || []).forEach(t => { up['tickets/' + t] = null; });
      await db.ref().update(up);
    },
    // PIN 암호값은 목록으로 읽을 수 없고, 맞는 값을 알 때만 확인돼요 (pins/부스/암호값 = true)
    async checkPin(id, pin){ const h = await boothPinHash(id, pin); const s = await db.ref('pins/' + id + '/' + h).once('value'); return s.val() === true; },
    async setPin(id, pin){ const h = await boothPinHash(id, pin); await db.ref('pins/' + id).set({[h]:true}); },
    async addTicket(boothId, data){ return addTicketOn(db, boothId, data); },
    async updateTicket(id, patch){ await db.ref('tickets/' + id).update(patch); }
  };
}

function demoData(){
  const KEY = 'queue.demo.v1';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch(e){ return null; } };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch(e){} };
  function seed(){
    const s = {booths:{}, tickets:{}, counters:{}, pins:{}}, now = Date.now();
    SAMPLES.forEach((x, i) => {
      const id = 'b' + (i + 1);
      s.booths[id] = {name:x.name, desc:x.desc, loc:x.loc, avgMin:x.avgMin, capacity:x.capacity, x:x.x, y:x.y, status:'open', createdAt:now - 100000 + i};
      s.pins[id] = hashPin(DEMO_PIN); s.counters[id] = x.q;
      for (let k = 0; k < x.q; k++) s.tickets['t' + id + k] = {boothId:id, no:k + 1, name:'손님' + (k + 1), size:1 + (k % 3), status:'waiting', createdAt:now - (x.q - k) * 90000, walkin:true};
    });
    return s;
  }
  let st = load() || seed(); save();
  const subs = {booths:new Set(), tickets:new Set(), notice:new Set(), event:new Set()};
  const emit = () => { subs.booths.forEach(f => f(toList(st.booths))); subs.tickets.forEach(f => f(toList(st.tickets))); subs.notice.forEach(f => f(st.notice || null)); subs.event.forEach(f => f(st.event || null)); };
  const sync = () => { st = load() || st; };
  g.addEventListener('storage', e => { if (e.key === KEY){ st = load() || st; emit(); } });
  const sub = (set, getter) => (cb) => { set.add(cb); setTimeout(() => cb(getter()), 0); return () => set.delete(cb); };
  return {
    mode:'demo',
    async init(){},
    onBooths:sub(subs.booths, () => toList(st.booths)),
    onTickets:sub(subs.tickets, () => toList(st.tickets)),
    onNotice:sub(subs.notice, () => st.notice || null),
    async setNotice(n){ sync(); if (n) st.notice = n; else delete st.notice; save(); emit(); },
    onEvent:sub(subs.event, () => st.event || null),
    async setEvent(e){ sync(); if (e) st.event = e; else delete st.event; save(); emit(); },
    async resetAll(o){ sync(); st.tickets = {}; st.counters = {}; delete st.notice; if (o && o.booths){ st.booths = {}; st.pins = {}; } save(); emit(); },
    onConnection(cb){ setTimeout(() => cb(true), 0); return () => {}; },
    async saveBooth(id, data){
      sync();
      if (id){ st.booths[id] = Object.assign({}, st.booths[id], data); }
      else { id = 'b' + Math.random().toString(36).slice(2, 8); st.booths[id] = data; }
      save(); emit(); return id;
    },
    async deleteBooth(id){
      sync(); delete st.booths[id]; delete st.counters[id]; delete st.pins[id];
      Object.keys(st.tickets).forEach(k => { if (st.tickets[k].boothId === id) delete st.tickets[k]; });
      save(); emit();
    },
    async checkPin(id, pin){ sync(); const v = st.pins[id]; if (!v || v === hashPin(DEMO_PIN)) return pin === DEMO_PIN; return v === await boothPinHash(id, pin); },
    async setPin(id, pin){ sync(); st.pins[id] = await boothPinHash(id, pin); save(); },
    async addTicket(boothId, data){
      sync(); const no = (st.counters[boothId] || 0) + 1; st.counters[boothId] = no;
      const id = 't' + Math.random().toString(36).slice(2, 9);
      st.tickets[id] = Object.assign({}, data, {boothId, no, status:'waiting', createdAt:Date.now()});
      save(); emit(); return {id, no};
    },
    async updateTicket(id, patch){ sync(); if (st.tickets[id]) st.tickets[id] = Object.assign({}, st.tickets[id], patch); save(); emit(); }
  };
}

async function qrSvg(text, cell){
  if (!g.qrcode) await loadScript('https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js');
  const qr = g.qrcode(0, 'M'); qr.addData(text); qr.make();
  return qr.createSvgTag({cellSize:cell || 4, margin:0, scalable:true});
}
const pageUrl = (file, qs) => { try { return new URL(file + (qs || ''), location.href).href; } catch(e){ return file; } };

const useFb = !!(CFG.firebase && CFG.firebase.databaseURL && CFG.firebase.apiKey);
const Data = useFb ? firebaseData() : demoData();

/* 부스 아이콘은 토스페이스(Tossface) 이모지 폰트로 보여 준다. 폰트를 못 불러오면 기기 기본 이모지로 보인다 */
let snackT;
function snack(msg, label, fn){
  let el = document.getElementById('snack');
  if (!el){ el = document.createElement('div'); el.id = 'snack'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.innerHTML = '<span>' + esc(msg) + '</span><button type="button">' + esc(label) + '</button>';
  el.querySelector('button').onclick = () => { clearTimeout(snackT); el.classList.remove('on'); try { fn(); } catch(e){} };
  requestAnimationFrame(() => el.classList.add('on'));
  clearTimeout(snackT); snackT = setTimeout(() => el.classList.remove('on'), 6000);
}
/* 숫자가 바뀌면 이전 값에서 새 값까지 굴러가듯 올라간다. store 에 이전 값을 기억한다 */
function roll(root, store){
  const calm = g.matchMedia && g.matchMedia('(prefers-reduced-motion: reduce)').matches;
  (root || document).querySelectorAll('[data-roll]').forEach(el => {
    const to = +el.dataset.roll, k = el.dataset.k; if (!k) return;
    const from = store[k]; store[k] = to;
    if (from === undefined || from === to || calm) return;
    const t0 = performance.now(), dur = 650; el.textContent = from;
    const step = t => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(from + (to - from) * e); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}
/* ===== 학교 배치도 (장흥고 본관 2층 피난 안내도를 보고 다시 그림) ===== */
const PLAN_W = 1280, PLAN_H = 460;
// t: r=부스 배치 가능한 실, s=계단·화장실·승강기(배치 불가)
const FLOORS = {
  '1f':{foot:'10,12 934,22 934,176 1192,181 1193,281 1237,285 1268,336 1268,455 685,440 685,364 582,364 582,438 195,431 195,309 260,309 260,162 138,162 10,160', rooms:[{n:'기술가정실',x:12,y:13,w:126,h:144},{n:'기술가정 준비실',x:138,y:15,w:60,h:107},{n:'진학정보실',x:198,y:15,w:124,h:110},{n:'승강기',x:324,y:64,w:63,h:62,t:'s',k:'el'},{n:'계단',x:388,y:33,w:59,h:97,t:'s',k:'st'},{n:'화장실',x:449,y:20,w:63,h:110,t:'s',k:'wm'},{n:'화장실',x:511,y:20,w:61,h:110,t:'s',k:'wf'},{n:'기계실',x:574,y:24,w:229,h:148,t:'s',k:'mc'},{n:'전기실',x:802,y:24,w:129,h:110,t:'s',k:'mc'},{n:'중앙 계단',x:380,y:167,w:135,h:103,t:'s',k:'st'},{n:'세미나실',x:683,y:176,w:188,h:100},{n:'인쇄실',x:874,y:176,w:60,h:103},{n:'화장실',x:935,y:181,w:63,h:100,t:'s',k:'wm'},{n:'화장실',x:999,y:181,w:63,h:100,t:'s',k:'wf'},{n:'당직실',x:1063,y:183,w:63,h:100},{n:'계단',x:1128,y:184,w:63,h:90,t:'s',k:'st'},{n:'행정실',x:196,y:310,w:127,h:119},{n:'문서고',x:324,y:334,w:127,h:95},{n:'교장실',x:452,y:310,w:129,h:124},{n:'교무실',x:687,y:324,w:190,h:116},{n:'정보 평가실',x:878,y:329,w:55,h:110},{n:'방송실',x:936,y:347,w:70,h:93},{n:'학생부실',x:1006,y:333,w:63,h:116},{n:'상담실',x:1070,y:333,w:64,h:116},{n:'보건실',x:1135,y:336,w:133,h:117}]},
  '2f':{foot:'10,28 660,10 660,168 782,168 782,162 1152,162 1152,265 1268,265 1268,435 75,442 75,280 253,280 253,180 10,180', void:true, rooms:[{n:'미술실',x:10,y:28,w:105,h:152},{n:'미술 준비실',x:115,y:28,w:73,h:112},{n:'어학실',x:188,y:28,w:120,h:112},{n:'승강기',x:308,y:28,w:60,h:112,t:'s',k:'el'},{n:'계단',x:368,y:18,w:60,h:118,t:'s',k:'st'},{n:'화장실',x:432,y:18,w:60,h:116,t:'s',k:'wm'},{n:'화장실',x:492,y:18,w:61,h:116,t:'s',k:'wf'},{n:'중앙 계단',x:300,y:166,w:240,h:121,t:'s',k:'st'},{n:'탈의실·샤워실',x:785,y:168,w:90,h:52},{n:'탈의실·샤워실',x:785,y:223,w:90,h:47},{n:'화장실',x:907,y:168,w:60,h:102,t:'s',k:'wm'},{n:'화장실',x:969,y:168,w:58,h:102,t:'s',k:'wf'},{n:'계단',x:1090,y:162,w:60,h:93,t:'s',k:'st'},{n:'남교사 화장실',x:556,y:18,w:49,h:116,t:'s',k:'wm'},{n:'남교사 휴게실',x:608,y:18,w:52,h:116},{n:'정독실',x:1030,y:168,w:57,h:102},{n:'1-1반',x:80,y:325,w:117,h:115},{n:'1-2반',x:197,y:325,w:120,h:115},{n:'1-3반',x:317,y:325,w:120,h:115},{n:'1-4반',x:437,y:325,w:121,h:115},{n:'정보 검색실',x:560,y:365,w:102,h:83},{n:'1학년 교사연구실',x:662,y:325,w:121,h:115},{n:'1-5반',x:785,y:325,w:120,h:115},{n:'1-6반',x:907,y:325,w:120,h:115},{n:'과학 실습실',x:1029,y:325,w:118,h:115},{n:'과학 이론실',x:1149,y:325,w:116,h:115}]},
  '3f':{foot:'10,28 660,10 660,168 782,168 782,162 1152,162 1152,265 1268,265 1268,435 75,442 75,280 253,280 253,180 10,180', rooms:[{n:'교무실',x:10,y:28,w:60,h:112},{n:'동아리실',x:70,y:28,w:56,h:112},{n:'정독실',x:126,y:28,w:64,h:112},{n:'수학과실',x:190,y:28,w:118,h:112},{n:'승강기',x:308,y:28,w:60,h:112,t:'s',k:'el'},{n:'계단',x:368,y:18,w:60,h:118,t:'s',k:'st'},{n:'화장실',x:432,y:18,w:60,h:116,t:'s',k:'wm'},{n:'화장실',x:492,y:18,w:61,h:116,t:'s',k:'wf'},{n:'중앙 계단',x:300,y:166,w:240,h:121,t:'s',k:'st'},{n:'탈의실·샤워실',x:785,y:168,w:90,h:52},{n:'탈의실·샤워실',x:785,y:223,w:90,h:47},{n:'화장실',x:907,y:168,w:60,h:102,t:'s',k:'wm'},{n:'화장실',x:969,y:168,w:58,h:102,t:'s',k:'wf'},{n:'계단',x:1090,y:162,w:60,h:93,t:'s',k:'st'},{n:'여교사 화장실',x:556,y:18,w:49,h:116,t:'s',k:'wf'},{n:'여교사 휴게실',x:608,y:18,w:52,h:116},{n:'외국어 교사실',x:1030,y:168,w:57,h:102},{n:'2-1반',x:80,y:325,w:117,h:115},{n:'2-2반',x:197,y:325,w:120,h:115},{n:'2-3반',x:317,y:325,w:120,h:115},{n:'2-4반',x:437,y:325,w:121,h:115},{n:'정보 검색실',x:560,y:365,w:102,h:83},{n:'2학년 교사연구실',x:662,y:325,w:121,h:115},{n:'2-5반',x:785,y:325,w:120,h:115},{n:'2-6반',x:907,y:325,w:120,h:115},{n:'과학 준비실',x:1029,y:325,w:60,h:115},{n:'과학 실험실',x:1091,y:325,w:174,h:115}]},
  '4f':{foot:'10,28 660,10 660,168 782,168 782,162 1152,162 1152,265 1268,265 1268,435 75,442 75,280 253,280 253,180 10,180', rooms:[{n:'컴퓨터실',x:10,y:28,w:105,h:152},{n:'컴퓨터 준비실',x:115,y:28,w:73,h:112},{n:'사회과실',x:188,y:28,w:120,h:112},{n:'승강기',x:308,y:28,w:60,h:112,t:'s',k:'el'},{n:'계단',x:368,y:18,w:60,h:118,t:'s',k:'st'},{n:'화장실',x:432,y:18,w:60,h:116,t:'s',k:'wm'},{n:'화장실',x:492,y:18,w:61,h:116,t:'s',k:'wf'},{n:'중앙 계단',x:300,y:166,w:240,h:121,t:'s',k:'st'},{n:'탈의실·샤워실',x:785,y:168,w:90,h:52},{n:'탈의실·샤워실',x:785,y:223,w:90,h:47},{n:'화장실',x:907,y:168,w:60,h:102,t:'s',k:'wm'},{n:'화장실',x:969,y:168,w:58,h:102,t:'s',k:'wf'},{n:'계단',x:1090,y:162,w:60,h:93,t:'s',k:'st'},{n:'학생자치실·학부모 회의실',x:556,y:18,w:104,h:116},{n:'정독실',x:1030,y:168,w:57,h:102},{n:'3-1반',x:80,y:325,w:117,h:115},{n:'3-2반',x:197,y:325,w:120,h:115},{n:'3-3반',x:317,y:325,w:120,h:115},{n:'3-4반',x:437,y:325,w:121,h:115},{n:'정보 검색실',x:560,y:365,w:102,h:83},{n:'3학년 교사연구실',x:662,y:325,w:121,h:115},{n:'3-5반',x:785,y:325,w:120,h:115},{n:'3-6반',x:907,y:325,w:120,h:115},{n:'정독실',x:1029,y:325,w:60,h:115},{n:'국어과실·AI 교실',x:1091,y:325,w:174,h:115}]}
};
const ROOMS = FLOORS['2f'].rooms;
/* ===== 3D 입체 표현: 윤곽을 위로 밀어 올려 벽과 지붕을 그림 ===== */
let M3 = true; try { M3 = localStorage.getItem('nowa.map3d') !== '0'; } catch(e){}
const setM3 = v => { M3 = !!v; try { localStorage.setItem('nowa.map3d', M3 ? '1' : '0'); } catch(e){} };
function extrude(pts, h, cls){
  const up = pts.map(q => [q[0], q[1] - h]), P = a => a.map(q => q[0] + ',' + q[1]).join(' ');
  if (!M3 || h <= 0) return '<polygon points="' + P(pts) + '" class="' + cls + '"/>';
  let s = '<polygon points="' + P(pts.map(q => [q[0] + h * .7, q[1] + h * .25])) + '" class="shd"/>';
  for (let i = 0; i < pts.length; i++){
    const a = pts[i], b = pts[(i + 1) % pts.length];
    s += '<polygon points="' + P([a, b, [b[0], b[1] - h], [a[0], a[1] - h]]) + '" class="wall w-' + cls.split(' ').pop() + '"/>';
  }
  return s + '<polygon points="' + P(up) + '" class="' + cls + '"/>';
}
function planSvg(fl){
  const F = FLOORS[fl] || FLOORS['2f'], ROOMS = F.rooms, foot = F.foot;
  let s = '<svg class="planbg" viewBox="0 0 ' + PLAN_W + ' ' + PLAN_H + '" preserveAspectRatio="none" aria-hidden="true">' +
    '<defs><pattern id="hatch" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M0 9L9 0" class="hl"/></pattern></defs>' +
    '<polygon points="' + foot + '" class="pf"/>' + (F.void ? '<rect x="663" y="10" width="242" height="150" class="pvoid"/>' : '');
  const sorted = ROOMS.slice().sort((a, b) => (a.y + a.h) - (b.y + b.h));
  sorted.forEach(r => { s += extrude([[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]], r.t === 's' ? 8 : 14, 'pr' + (r.t === 's' ? ' ps' : '') + (r.k === 'st' ? ' pst' : '') + (r.k === 'mc' ? ' pmc' : '')); });
  ROOMS.forEach(r => {
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2 - (M3 ? (r.t === 's' ? 8 : 14) : 0);
    if (r.k === 'wm') s += '<text x="' + cx + '" y="' + cy + '" class="pi pm">남</text>';
    else if (r.k === 'wf') s += '<text x="' + cx + '" y="' + cy + '" class="pi pw">여</text>';
    else if (r.k === 'el') s += '<text x="' + cx + '" y="' + cy + '" class="pi">E.V</text>';
    else if (r.k === 'st') s += '<text x="' + cx + '" y="' + cy + '" class="pi">계단</text>';
    else {
      const parts = r.n.length > 6 && r.w < 130 ? [r.n.slice(0, Math.ceil(r.n.length / 2)), r.n.slice(Math.ceil(r.n.length / 2))] : [r.n];
      if (r.n.indexOf(' ') > 0 && r.w < 130) { const i = r.n.indexOf(' '); parts[0] = r.n.slice(0, i); parts[1] = r.n.slice(i + 1); }
      parts.forEach((p, i) => { s += '<text x="' + cx + '" y="' + (cy + (parts.length > 1 ? (i - .5) * 17 : 0)) + '" class="pt">' + esc(p) + '</text>'; });
    }
  });
  return s + '<text x="22" y="448" class="pfl">본관 ' + (fl || '2f')[0] + '층</text></svg>';
}
function roomAt(xp, yp, fl){ // 퍼센트 좌표 → 부스를 둘 수 있는 실
  const x = xp / 100 * PLAN_W, y = yp / 100 * PLAN_H;
  return (FLOORS[fl] || FLOORS['2f']).rooms.find(r => r.t !== 's' && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) || null;
}
function roomCenter(r){ return {x:Math.round((r.x + r.w / 2) / PLAN_W * 1000) / 10, y:Math.round((r.y + r.h / 2) / PLAN_H * 1000) / 10}; }
/* ===== 학교 전체 지도 (네이버 위성사진을 보고 단순하게 다시 그림) ===== */
const CAMP_W = 550, CAMP_H = 380;
const CAMP = [
  {n:'체육관', k:'gym', p:'10,80 55,45 115,75 102,120'},
  {n:'본관', k:'main', p:'251,110 345,100 346,120 413,113 415,126 434,125 435,149 267,168 264,145 263,131 251,132', t:'g'},
  {n:'운동장', k:'field', p:'275,185 480,190 485,320 415,365 335,335 275,275', t:'r'},
  {n:'급식동', k:'b', p:'232,208 276,208 278,272 235,271', d:'급식실·음악실·시청각실'},
  {n:'남자 기숙사', k:'b', p:'438,22 482,30 498,121 458,114'},
  {n:'별관', k:'b', p:'476,126 516,131 518,168 481,173', d:'1층 북카페 · 2층 Wee클래스 · 3층 도서관'},
  {n:'여자 기숙사', k:'b', p:'491,200 531,205 533,278 493,278'}
];
const CAMP_GATES = [{n:'정문', x:182, y:286}, {n:'후문', x:325, y:362}];
const inPoly = (x, y, pts) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++){ const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const campPts = z => z.p.split(' ').map(s => s.split(',').map(Number));
function campSvg(){
  let s = '<svg class="planbg" viewBox="0 0 ' + CAMP_W + ' ' + CAMP_H + '" preserveAspectRatio="none" aria-hidden="true">' +
    '<defs><pattern id="brick" width="14" height="10" patternUnits="userSpaceOnUse"><rect width="14" height="10" fill="#C98E70"/><rect x="2" y="2" width="8" height="5" rx="1" fill="#E4EEF8" opacity=".95"/></pattern></defs><rect width="550" height="380" class="cland"/><path d="M-15 270C80 285 200 300 325 361S470 420 560 440" class="croad"/>' +
    '<path d="M182 286C230 250 260 215 300 190" class="croad r2"/><path d="M130 100C170 130 200 150 232 187" class="croad r2"/>';
  const H = {main:24, gym:19, b:11, field:0, lawn:0}, order = CAMP.slice().sort((p, q) => Math.max(...campPts(p).map(v => v[1])) - Math.max(...campPts(q).map(v => v[1])));
  order.forEach(z => { s += extrude(campPts(z), H[z.k] || 0, 'cz c-' + z.k); });
  CAMP.forEach(z => {
    if (!z.n) return;
    const pts = campPts(z), h = H[z.k] || 0, cx = pts.reduce((a, q) => a + q[0], 0) / pts.length, cy = pts.reduce((a, q) => a + q[1], 0) / pts.length - (M3 ? h : 0);
    const xs = pts.map(q => q[0]), wd = Math.max(...xs) - Math.min(...xs);
    const parts = (z.n.indexOf(' ') > 0 && wd < 90) ? z.n.split(' ') : [z.n];
    parts.forEach((p, i) => { s += '<text x="' + cx + '" y="' + (cy + (parts.length > 1 ? (i - (parts.length - 1) / 2) * 18 : 0)) + '" class="pt cl' + (wd < 70 ? ' cls' : '') + '">' + p + '</text>'; });
  });
  CAMP_GATES.forEach(g => { s += '<rect x="' + (g.x - 21) + '" y="' + (g.y - 11) + '" width="42" height="22" rx="11" class="cgate"/><text x="' + g.x + '" y="' + g.y + '" class="pgate">' + g.n + '</text>'; });
  return s + '<text x="12" y="368" class="pfl">학교 전체</text></svg>';
}
function zoneAt(fl, xp, yp){
  if (fl === 'ca'){
    const x = xp / 100 * CAMP_W, y = yp / 100 * CAMP_H;
    const z = CAMP.find(z => z.n && inPoly(x, y, campPts(z)));
    if (!z) return null;
    const pts = campPts(z), c = pts.reduce((a, q) => [a[0] + q[0], a[1] + q[1]], [0, 0]).map(v => v / pts.length);
    return {n:z.n, k:z.k, x:Math.round(c[0] / CAMP_W * 1000) / 10, y:Math.round(c[1] / CAMP_H * 1000) / 10, loc:z.n};
  }
  const r = roomAt(xp, yp, fl); if (!r) return null;
  const c = roomCenter(r); return {n:r.n, k:'room', x:c.x, y:c.y, loc:'본관 ' + fl[0] + '층 ' + r.n};
}
function placeList(fl){
  let items;
  if (fl === 'ca'){
    items = CAMP.filter(z => z.n && z.k !== 'main').map(z => {
      const pts = campPts(z), c = pts.reduce((a, q) => [a[0] + q[0], a[1] + q[1]], [0, 0]).map(v => v / pts.length);
      return {n:z.n, x:Math.round(c[0] / CAMP_W * 1000) / 10, y:Math.round(c[1] / CAMP_H * 1000) / 10, loc:z.n, o:0};
    });
  } else {
    const rooms = (FLOORS[fl] || FLOORS['2f']).rooms.filter(r => r.t !== 's'), cnt = {};
    rooms.forEach(r => { cnt[r.n] = (cnt[r.n] || 0) + 1; });
    const seen = {};
    items = rooms.map(r => {
      seen[r.n] = (seen[r.n] || 0) + 1;
      const nm = cnt[r.n] > 1 ? r.n + ' ' + '①②③'[seen[r.n] - 1] : r.n, c = roomCenter(r);
      return {n:nm, x:c.x, y:c.y, loc:'본관 ' + fl[0] + '층 ' + nm, o:(r.y < 150 ? 0 : r.y < 300 ? 1 : 2) * 10000 + r.x};
    });
  }
  return items.sort((a, b) => a.o - b.o);
}
const FL_TABS = [['ca', '학교 전체'], ['1f', '1층'], ['2f', '2층'], ['3f', '3층'], ['4f', '4층']];
function flSeg(act, cur){ return '<div class="seg flseg" role="group" aria-label="지도 선택">' + FL_TABS.map(t => '<button data-act="' + act + '" data-v="' + t[0] + '" aria-pressed="' + (cur === t[0]) + '">' + t[1] + '</button>').join('') + '</div>'; }
function mapBox(pins, extra, fl){
  if (fl === 'ca') return '<div class="mapbox camp' + (M3 ? ' m3' : '') + (extra ? ' ' + extra : '') + '"' + (extra ? ' data-act="mapTap"' : '') + '>' + campSvg() + pins +
    (extra ? '' : '<button class="gofl" data-act="floor" data-v="2f" style="left:60%;top:9%">본관 층별 도면 ›</button>') + '</div>';
  return '<div class="mapscroll"><div class="mapbox plan' + (M3 ? ' m3' : '') + (extra ? ' ' + extra : '') + '"' + (extra ? ' data-act="mapTap"' : '') + '>' + planSvg(fl) + pins + '</div></div>';
}
const rn = (v, k) => '<span data-roll="' + v + '" data-k="' + k + '">' + v + '</span>';
/* 바텀시트: 이미 열려 있으면 틀은 그대로 두고 내용만 바꿔요 (다시 올라오며 겹쳐 보이지 않게) */
function sheetPut(host, scrimHtml, cls, body, key){
  const cur = host.querySelector('.sheet');
  if (cur && host.querySelector('.scrim')){
    const changed = cur.dataset.key !== key;
    cur.className = 'sheet' + (cls || '') + ' kept' + (changed ? ' swap' : '');
    cur.dataset.key = key; cur.innerHTML = body;
    const sc = host.querySelector('.scrim'), t = document.createElement('div'); t.innerHTML = scrimHtml;
    const n = t.firstElementChild; if (n && sc){ n.classList.add('kept'); sc.replaceWith(n); }
    if (changed) cur.scrollTop = 0;
    return;
  }
  host.innerHTML = scrimHtml + '<div class="sheet' + (cls || '') + '" role="dialog" aria-modal="true" data-key="' + esc(key) + '">' + body + '</div>';
}
function ico(e){ return '<span class="te">' + esc(e) + '</span>'; }
const LOGO = '<img class="logo" src="icon.svg" alt="" width="34" height="34">';
/* ---------- 행사 이름·날짜 ---------- */
function eventInfo(ev){
  const e = Object.assign({name:CFG.eventName || '', date:CFG.eventDate || ''}, ev || {});
  const name = String(e.name || '').trim(), m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(e.date || '');
  let dateTxt = '', dday = null;
  if (m){ const d = new Date(+m[1], +m[2] - 1, +m[3]), t = new Date(); dateTxt = (+m[2]) + '월 ' + (+m[3]) + '일'; dday = Math.round((d - new Date(t.getFullYear(), t.getMonth(), t.getDate())) / 864e5); }
  const ddTxt = dday == null ? '' : dday > 0 ? 'D-' + dday : dday === 0 ? '오늘' : '';
  return {name, date:e.date || '', dateTxt, dday, ddTxt, label:(dateTxt ? dateTxt + ' ' : '') + name, has:!!(name || dateTxt)};
}

/* ---------- 후기·고운말 ---------- */
const MOODS = [{v:5, e:'😍', t:'최고예요'}, {v:4, e:'😊', t:'좋아요'}, {v:3, e:'😐', t:'보통이에요'}, {v:2, e:'😕', t:'아쉬워요'}, {v:1, e:'😢', t:'별로예요'}];
const moodEmoji = v => { const r = Math.max(1, Math.min(5, Math.round(+v || 0))); const m = MOODS.find(x => x.v === r); return m ? m.e : ''; };
const BAD_TEXT = ['시발','씨발','ㅅㅂ','ㅆㅂ','병신','ㅂㅅ','지랄','ㅈㄹ','새끼','존나','ㅈㄴ','좆','섹스','꺼져','닥쳐','미친','쓰레기','죽어','죽인','개같','엿먹'];
const hasBad = t => { const n = String(t || '').replace(/[\s.,!?~\-_*]/g, ''); return BAD_TEXT.some(w => n.indexOf(w) >= 0); };

/* ---------- 크리스마스 모드: 12월 24일 하루(또는 ?xmas=1) ---------- */
const XMAS = (() => {
  try {
    const q = new URLSearchParams(g.location.search).get('xmas');
    if (q === '1') return true; if (q === '0') return false;
    const d = new Date(); return d.getMonth() === 11 && d.getDate() === 24;
  } catch(e){ return false; }
})();
const HAT = '<svg class="hat" viewBox="0 0 64 48" aria-hidden="true"><path d="M6 38c4-22 18-32 36-30 4 .5 8 3 11 7-6-1-11 1-14 5-5 7-16 12-33 18z" fill="#E5484D"/><path d="M4 36c10-5 28-7 54-1 3 1 4 5 1 7-18-4-38-4-52 2-3 1-6-6-3-8z" fill="#fff"/><circle cx="53" cy="13" r="6.5" fill="#fff"/></svg>';
const SNOW = () => { let h = ''; for (let i = 0; i < 22; i++) h += '<i style="left:' + Math.round(Math.random() * 100) + '%;--d:' + (7 + Math.random() * 8).toFixed(1) + 's;--w:' + (Math.random() * 60 - 30).toFixed(0) + 'px;--s:' + (0.6 + Math.random() * 0.9).toFixed(2) + ';animation-delay:-' + (Math.random() * 12).toFixed(1) + 's">❄</i>'; return h; };
let XSNOW = ''; try { XSNOW = XMAS ? SNOW() : ''; } catch(e){}
function initXmas(){
  if (!XMAS) return;
  document.documentElement.classList.add('xmas');
  const box = document.createElement('div'); box.className = 'snow'; box.setAttribute('aria-hidden', 'true'); box.innerHTML = SNOW();
  document.body.appendChild(box);
}
const MARK = '<span class="mkw"><img class="markimg" src="mark.svg" alt="" width="30" height="23">' + (XMAS ? HAT : '') + '</span>';
const BY = '<span class="hby">by Ctrl+C</span>';
const WORD = '<svg class=\"wordmark\" aria-hidden=\"true\" viewBox=\"-30 -182 654 214\"><path d=\"M0 0V-150L80 0V-150 M138 -50a50 50 0 1 0 100 0a50 50 0 1 0 -100 0 M296 -100L331 0L366 -70L401 0L436 -100 M594 -100V0M594 -50a50 50 0 1 0 -100 0a50 50 0 1 0 100 0\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"44\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>';
// 지도 핀이 서로 겹치거나 지도 밖으로 나가면 살짝 옮겨 줘요 (가까운 교실에 부스가 둘 있을 때)
function unclutter(root){
  (root || document).querySelectorAll('.mapbox').forEach(box => {
    const pins = [...box.querySelectorAll('.pin')]; if (!pins.length || !box.offsetWidth) return;
    pins.forEach(p => { p.style.translate = ''; });
    const br = box.getBoundingClientRect(), placed = [];
    pins.map(p => [p, p.getBoundingClientRect()]).filter(x => x[1].width).sort((a, b) => a[1].top - b[1].top || a[1].left - b[1].left).forEach(([p, r]) => {
      let dx = 0, dy = 0;
      if (r.right > br.right - 4) dx = br.right - 4 - r.right;
      if (r.left + dx < br.left + 4) dx = br.left + 4 - r.left;
      const q = {l:r.left + dx, r:r.right + dx, t:r.top, b:r.bottom};
      for (let k = 0; k < 8; k++){ const hit = placed.find(o => q.l < o.r - 2 && q.r > o.l + 2 && q.t < o.b - 2 && q.b > o.t + 2); if (!hit) break; const d = hit.b + 4 - q.t; dy += d; q.t += d; q.b += d; }
      if (dx || dy) p.style.translate = Math.round(dx) + 'px ' + Math.round(dy) + 'px';
      placed.push(q);
    });
  });
}
g.Q = {opsPresence, onPresence, onOpsOnline, introSound, addTicketOn, maintOn, _maint: m => { MAINT = m; paintMaint(); }, slowHash, masterPinHash, checkMaster, OPEN_AT, OPEN_TXT, PRE, untilOpen, unclutter, BY, VER:'110', sheetPut, cardHtml, eventInfo, checkName, HAT, XMAS, MOODS, moodEmoji, hasBad, stats, statsCsv, placeList, flSeg, FLOORS, setM3, isM3: () => M3, mapBox, zoneAt, roomAt, roomCenter, ROOMS, snack, roll, rn, ico, LOGO, MARK, WORD, CFG, SAMPLES, DEMO_PIN, $, esc, toast, hashPin, clientId, LV, est, derive, orderedBooths, etaBig, rowHtml, pinHtml, liveInfoHtml, look, nowNo, gaugePct, confetti, ICONS, COLORS, qrSvg, pageUrl, beep, unlockAudio, flashTitle, loadScript, Data};

/* v5: 첫 화면과 탭 전환 때만 카드가 차례로 올라오게 한다 (데이터가 바뀔 때마다 반복되지 않도록 잠깐만 켠다) */
(function(){
  let t;
  function enter(){ const b = document.body; if (!b) return; b.classList.add('enter'); clearTimeout(t); t = setTimeout(() => b.classList.remove('enter'), 1100); }
  g.Q.enter = enter;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initXmas); else initXmas();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(enter, 0)); else setTimeout(enter, 0);
  document.addEventListener('click', e => { if (e.target.closest('#nav button, .seg button, .chips button')) setTimeout(enter, 0); });
  // 데이터가 처음 도착해 목록이 그려진 직후에도 한 번 더
  let n = 0; const mo = new MutationObserver(() => { const v = document.querySelector('.rows,.tickets,.tv-grid,.qlist'); if (v && n++ < 1) enter(); });
  document.addEventListener('DOMContentLoaded', () => mo.observe(document.body, {childList:true, subtree:true}));
  setTimeout(() => mo.disconnect(), 6000);
})();

/* ===== 새 버전 알림 (v59) =====
   깃허브에 새 파일을 올려도 브라우저·홈 화면 앱은 페이지를 최대 10분쯤 예전 것으로 보여 줘요.
   version.json을 캐시 없이 확인해서 새 버전이 있으면 알려 주고, 앱을 다시 열 때 자동으로 바꿔요. */
(function(){
  if (!/^https?:/.test(location.protocol)) return;
  // 자체 테스트 페이지는 새 버전이 나와도 스스로 새로고침하지 않아요 (테스트가 중간에 끊기지 않게)
  if (/selftest\.html$/.test(location.pathname)) return;
  let pend = null;
  const tried = v => { try { return sessionStorage.getItem('nowa.upd') === String(v); } catch(e){ return false; } };
  const go = v => { try { sessionStorage.setItem('nowa.upd', String(v)); } catch(e){} try { const u = new URL(location.href); u.searchParams.set('u', v); u.searchParams.delete('r'); location.replace(u.toString()); } catch(e){ location.reload(); } };
  const bar = v => {
    if (document.getElementById('updbar')) return;
    const b = document.createElement('div'); b.id = 'updbar'; b.setAttribute('role', 'status');
    b.innerHTML = '<span>✨ 새 버전이 나왔어요</span><button type="button">지금 적용</button>';
    b.querySelector('button').onclick = () => go(v);
    document.body.appendChild(b);
  };
  const check = () => fetch('version.json?nc=' + Date.now(), {cache:'no-store'}).then(r => r.ok ? r.json() : null).then(j => {
    if (!j || !j.v || +j.v <= +g.Q.VER) return;
    if (document.hidden && !tried(j.v)) { go(j.v); return; }
    pend = j.v; bar(j.v);
  }).catch(() => {});
  document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (pend && !tried(pend)) go(pend); else check(); });
  setTimeout(check, 4000); setInterval(check, 5 * 60 * 1000);
})();
})(window);
