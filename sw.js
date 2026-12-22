/* Nowa 서비스 워커 — 아주 단순하게: 캐시는 하지 않아요(항상 최신 화면).
   하는 일: ① 크롬·삼성 인터넷이 "홈 화면에 추가(설치)" 창을 띄울 수 있게 해 주고
           ② 학교 와이파이가 끊겨 화면을 못 불러오면 빈 화면 대신 안내를 보여 줘요.
   문제가 생기면 이 파일을 self.registration.unregister() 하는 내용으로 바꿔 올리면 꺼져요. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const OFF = '<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Nowa · 연결 끊김</title>' +
  '<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#3182F6;color:#fff;font-family:system-ui,sans-serif;text-align:center;padding:24px">' +
  '<div><div style="font-size:56px">📶</div><h1 style="font-size:24px;margin:14px 0 8px">인터넷이 끊겼어요</h1><p style="margin:0 0 22px;line-height:1.6;opacity:.9">와이파이나 데이터를 확인해 주세요.<br>줄 서 둔 번호표는 그대로 있어요.</p>' +
  '<button onclick="location.reload()" style="font:inherit;font-weight:800;font-size:16px;border:0;border-radius:14px;padding:14px 26px;background:#fff;color:#1B64DA">다시 열기</button></div></body></html>';
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || r.mode !== 'navigate' || new URL(r.url).origin !== self.location.origin) return;   // 페이지 열기만 다뤄요
  e.respondWith(fetch(r).catch(() => new Response(OFF, {headers:{'Content-Type':'text/html; charset=utf-8'}})));
});
