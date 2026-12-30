'use strict';
/* 背景音樂：自己合成的一首曲子，循環播放。設定記在這台裝置。 */
const Music = (() => {
  const K = 'factory-music'; let s = { on: true, v: .6 }, el = null, live = false; try { s = { ...s, ...JSON.parse(localStorage.getItem(K)) }; } catch { }
  const keep = () => { try { localStorage.setItem(K, JSON.stringify(s)); } catch { } };
  function make() { if (el) return; el = new Audio('audio/bgm.mp3'); el.loop = true; el.preload = 'auto'; el.volume = s.v; }
  function play() { if (!s.on || document.hidden) return; make(); const p = el.play(); if (p) p.then(() => live = true, () => live = false); }
  /* 瀏覽器規定要先點一下才能出聲 */
  for (const e of ['click', 'keydown']) addEventListener(e, () => { if (s.on && (!el || el.paused)) play(); });
  document.addEventListener('visibilitychange', () => { if (!el) return; if (document.hidden) el.pause(); else if (live) play(); });
  return {
    get on() { return s.on; }, get v() { return s.v; }, get playing() { return !!el && !el.paused; },
    set(on) { s.on = on; keep(); if (on) play(); else { live = false; el && el.pause(); } }, vol(v) { s.v = Math.min(1, Math.max(.1, Math.round(v * 10) / 10)); make(); el.volume = s.v; keep(); },
    /* iPhone 不讓網頁調音量，只能用側邊按鍵 */
    get canVol() { make(); return Math.abs(el.volume - s.v) < .01 && !/iP(hone|ad|od)/.test(navigator.userAgent); }
  };
})();
