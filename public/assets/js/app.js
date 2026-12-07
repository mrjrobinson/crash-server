// App-level extras: offline support and keeping the screen awake during play.
(function () {
  'use strict';

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js').catch(function (e) { console.warn('Service worker not registered', e); });
    });
  }

  // Keep the screen on while a game or scoreboard is open (phones dim after ~30s otherwise)
  if (!('wakeLock' in navigator)) return;
  var lock = null;
  var screens = ['gameScreen', 'onlineScreen', 'scoreScreen'];
  function playing() {
    return screens.some(function (id) {
      var el = document.getElementById(id);
      return el && getComputedStyle(el).display !== 'none';
    });
  }
  function sync() {
    if (document.visibilityState === 'visible' && playing()) {
      if (!lock) navigator.wakeLock.request('screen').then(function (l) {
        lock = l;
        l.addEventListener('release', function () { lock = null; });
      }).catch(function () {});
    } else if (lock) {
      lock.release().catch(function () {});
      lock = null;
    }
  }
  document.addEventListener('visibilitychange', sync);
  document.addEventListener('click', function () { setTimeout(sync, 300); }, true);
})();
