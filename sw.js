/* ==========================================================================
   고신교회 앱(홈 화면에 설치)용 서비스워커
   - 항상 "인터넷에서 새로 받기"가 먼저입니다 (주보·소식을 올리면 앱에도 바로 보입니다).
     인터넷이 안 될 때만 예전에 열어 본 화면을 보여 주고, 열어 본 적 없는 화면은 offline.html 을 보여 줍니다.
   - 이 사이트 파일만 다룹니다. 유튜브·지도·로그인(카카오/Supabase)·pdf.js 등 다른 사이트 요청은 건드리지 않습니다.
   - 저장 한도: 최근 160개 파일까지만 기기에 둡니다 (동영상·4MB 넘는 파일은 저장하지 않음).
   - 이 파일을 고쳐 올리면 폰이 알아서 새 것으로 바꿉니다. 저장해 둔 것을 모두 비우고 싶을 때만 아래 VER 값을 바꾸세요.
   ========================================================================== */
var VER = 'kosin-app-v1';
var MAX_ENTRIES = 160, MAX_BYTES = 4 * 1024 * 1024;
var OFFLINE = '/offline.html';

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VER).then(function (c) { return c.add(OFFLINE); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== VER; }).map(function (k) { return caches.delete(k); })); })
      .then(function () { return self.clients.claim(); })
  );
});

function trim() {
  return caches.open(VER).then(function (c) {
    return c.keys().then(function (ks) {
      var extra = ks.length - MAX_ENTRIES, jobs = [];
      for (var i = 0; i < ks.length && extra > 0; i++) {
        if (/\/offline\.html$/.test(ks[i].url)) continue;
        jobs.push(c.delete(ks[i])); extra--;
      }
      return Promise.all(jobs);
    });
  });
}

function cacheable(res) {
  if (!res || !res.ok || res.type !== 'basic') return false;
  var ct = res.headers.get('content-type') || '';
  if (/^(video|audio)\//.test(ct)) return false;
  var len = parseInt(res.headers.get('content-length') || '0', 10);
  return !(len > MAX_BYTES);
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.headers.has('range')) return;
  e.respondWith(
    fetch(req, { cache: 'no-cache' }).then(function (res) {
      if (cacheable(res)) {
        var copy = res.clone();
        e.waitUntil(caches.open(VER).then(function (c) { return c.put(req, copy); }).then(trim));
      }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (hit) {
        return hit || caches.match(req, { ignoreSearch: true });
      }).then(function (hit) {
        if (hit) return hit;
        if (req.mode === 'navigate') return caches.match(OFFLINE);
        return Response.error();
      });
    })
  );
});
