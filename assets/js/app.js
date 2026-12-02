/* ==========================================================================
   앱으로 설치하기 (app.html 전용)
   - 휴대폰 종류(안드로이드 / 아이폰 / 컴퓨터)를 알아내 그에 맞는 설치 방법을 먼저 보여 줍니다.
   - 크롬이 "설치 가능"이라고 알려 주면(beforeinstallprompt) 큰 "홈 화면에 설치하기" 버튼이 나타납니다.
   - 이미 앱으로 열려 있으면(홈 화면 아이콘으로 연 경우) 설치 방법 대신 안내 문구만 보여 줍니다.
   - 설치 자체는 manifest.webmanifest(앱 이름·아이콘)와 sw.js(서비스워커)가 맡고, sw.js 등록은 site.js 가 합니다.
   ========================================================================== */
(function () {
  'use strict';
  var root = document.getElementById('app');
  if (!root) return;
  var btn = document.getElementById('app-install-btn');
  var state = document.getElementById('app-state');
  var kakaoNote = document.getElementById('app-kakao');
  var ua = navigator.userAgent || '';
  var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isAndroid = /Android/i.test(ua);
  var inKakao = /KAKAOTALK/i.test(ua);
  var evt = null;

  function standalone() {
    try { return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; }
    catch (e) { return false; }
  }
  function say(text, ok) {
    state.textContent = text; state.hidden = !text;
    state.classList.toggle('is-ok', !!ok);
  }
  function mine(id) {
    var card = document.getElementById(id); if (!card) return;
    card.classList.add('is-mine');
    var b = card.querySelector('.app-card__badge'); if (b) b.hidden = false;
  }

  // 크롬(안드로이드·컴퓨터)이 설치할 수 있다고 알려 줄 때
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); evt = e;
    if (!standalone()) { btn.hidden = false; say('', false); }
  });
  window.addEventListener('appinstalled', function () {
    evt = null; btn.hidden = true;
    say('설치되었습니다. 이제 홈 화면의 고신교회 아이콘을 눌러 열어 보세요.', true);
  });
  btn.addEventListener('click', function () {
    if (!evt) return;
    var e = evt; evt = null; btn.hidden = true;
    e.prompt();
    if (e.userChoice && e.userChoice.then) {
      e.userChoice.then(function (r) {
        if (r && r.outcome === 'accepted') say('설치하는 중입니다. 잠시 뒤 홈 화면을 확인해 보세요.', true);
        else say('설치를 취소하셨습니다. 아래 방법으로도 설치할 수 있습니다.', false);
      });
    }
  });

  if (standalone()) {
    root.setAttribute('data-device', 'app');
    say('지금 이 화면이 설치된 고신교회 앱입니다. 별도로 하실 일은 없습니다.', true);
    return;
  }
  if (isIOS) { root.setAttribute('data-device', 'ios'); mine('app-ios'); }
  else if (isAndroid) { root.setAttribute('data-device', 'android'); mine('app-android'); }
  else {
    root.setAttribute('data-device', 'desktop');
    say('이 방법은 휴대폰에서 하는 것이 편합니다. 휴대폰 인터넷 창에서 kosinchurch.com 을 열어 아래 방법을 따라 해 주세요.', false);
  }
  if (inKakao) kakaoNote.hidden = false;
})();
