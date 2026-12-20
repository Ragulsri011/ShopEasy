/* ShopEase intro player: one MP4, one Skip button, once per browser session.
   Small on purpose: no framework, no build step.
   Three video sizes: the original 720p clip for wide screens, compressed 720p for narrow screens or save-data,
   and compact 360p when the browser reports a 2G or 3G connection. */
(function () {
  var KEY = 'shopease_intro_played_v2';
  var START_TIMEOUT = 2600; // if the clip cannot start by then, let the page through
  var FADE_MS = 320;
  var NARROW_MAX = 768; // CSS pixels; phones and small tablets get the 720p clip
  var LARGE_FILE = '../intro-video/shopease-intro.mp4';
  var SMALL_FILE = '../intro-video/shopease-intro-720.mp4';
  var TINY_FILE = '../intro-video/shopease-intro-360.mp4';

  var html = document.documentElement;
  var script = document.currentScript;
  function resolve(file) {
    try {
      if (script && script.src) return new URL(file, script.src).href;
    } catch (e) {
      // Fall back to the default relative path.
    }
    return file.replace('../', './');
  }

  var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  var saveData = !!(conn && conn.saveData);
  // effectiveType is one of: slow-2g, 2g, 3g, 4g.
  var slowNetwork = !!(conn && /(^|-)(2g|3g)$/.test(conn.effectiveType || ''));
  var narrow = window.innerWidth <= NARROW_MAX;
  var videoUrl = resolve(slowNetwork ? TINY_FILE : narrow || saveData ? SMALL_FILE : LARGE_FILE);

  var played = false;
  try {
    played = sessionStorage.getItem(KEY) === '1';
  } catch (e) {
    // sessionStorage was blocked: play the intro, but do not save the flag.
  }
  var reduced =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  window.__shopeaseIntroMounted = true;

  function release() {
    html.classList.remove('intro-pending', 'intro-ready', 'intro-playing');
  }

  if (played || reduced || document.querySelector('.intro-root')) {
    release();
    return;
  }

  try {
    sessionStorage.setItem(KEY, '1');
  } catch (e) {
    // Ignore: storage is not available.
  }

  var root = document.createElement('div');
  root.className = 'intro-root';
  root.setAttribute('role', 'region');
  root.setAttribute('aria-label', 'ShopEase brand intro');

  var video = document.createElement('video');
  video.className = 'intro-video';
  video.src = videoUrl;
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.autoplay = true;
  video.setAttribute('muted', '');
  video.setAttribute('playsinline', '');
  video.setAttribute('webkit-playsinline', '');
  video.setAttribute('aria-hidden', 'true');
  video.tabIndex = -1;

  var skip = document.createElement('button');
  skip.type = 'button';
  skip.className = 'intro-skip';
  skip.innerHTML = 'Skip Intro <span aria-hidden="true">›</span>';

  root.appendChild(video);
  root.appendChild(skip);
  document.body.appendChild(root);
  html.classList.add('intro-playing');

  var done = false;
  var started = false;
  var timers = [];

  function later(fn, ms) {
    var id = window.setTimeout(fn, ms);
    timers.push(id);
    return id;
  }

  function clearTimers() {
    for (var i = 0; i < timers.length; i++) window.clearTimeout(timers[i]);
    timers = [];
  }

  function removeRoot() {
    release();
    try {
      video.pause();
      video.removeAttribute('src');
      video.load();
    } catch (e) {
      // Nothing else to clean up.
    }
    if (root.parentNode) root.parentNode.removeChild(root);
  }

  function finish(instant) {
    if (done) return;
    done = true;
    clearTimers();
    window.removeEventListener('keydown', onKey);
    if (instant) {
      removeRoot();
      return;
    }
    root.classList.add('is-leaving');
    window.setTimeout(removeRoot, FADE_MS);
  }

  function onKey(e) {
    if (e.key === 'Escape' || e.key === 'Esc') finish(false);
  }

  window.addEventListener('keydown', onKey);
  skip.addEventListener('click', function () {
    finish(false);
  });

  video.addEventListener('playing', function () {
    if (started) return;
    started = true;
    // Hard stop a moment after the clip should have ended, even if "ended" never fires.
    var left = video.duration > 0 ? video.duration - video.currentTime : 5;
    later(function () {
      finish(false);
    }, left * 1000 + 450);
  });
  video.addEventListener('ended', function () {
    finish(false);
  });
  video.addEventListener('error', function () {
    finish(true);
  });

  var play = video.play();
  if (play && typeof play.catch === 'function') {
    play.catch(function () {
      if (done) return;
      // Some browsers block the first play. Try once more, muted; if that fails, let the page through.
      video.muted = true;
      var again = video.play();
      if (again && typeof again.catch === 'function') again.catch(function () { finish(true); });
    });
  }

  // A slow connection must not hold the page.
  later(function () {
    if (!started) finish(true);
  }, START_TIMEOUT);

  // Show the page under the overlay only after the overlay is painted.
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      if (!done) html.classList.add('intro-ready');
    });
  });
})();
