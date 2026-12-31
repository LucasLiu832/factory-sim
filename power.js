'use strict';
/* 省電：決定每秒畫幾次、畫多細，沒有變化就不畫。設定記在這台裝置。 */
const Power = (() => {
  const K = 'factory-power', M = {
    eco: { n: '省電', fps: 20, wfps: 20, dpr: 1.5, wd: 1, sh: 3, fx: 2 },
    std: { n: '標準', fps: 30, wfps: 30, dpr: 2, wd: 1.35, sh: 2, fx: 1 },
    hi: { n: '高畫質', fps: 0, wfps: 0, dpr: 2.5, wd: 2, sh: 1, fx: 0 }
  };
  const phone = /iPhone|iPad|Android|Mobile/.test(navigator.userAgent) || matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches;
  let k = phone ? 'std' : 'hi', hot = 0, kick = null; try { const v = localStorage.getItem(K); if (M[v]) k = v; } catch { }
  /* 有人動畫面就醒來，停手一小段時間後休息 */
  const wake = (ms = 700) => { hot = Math.max(hot, performance.now() + ms); if (kick) kick(); };
  for (const e of ['pointerdown', 'pointermove', 'pointerup', 'touchmove', 'wheel', 'keydown', 'click', 'resize', 'focus']) addEventListener(e, () => wake(), { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  return { get k() { return k; }, get m() { return M[k]; }, M, phone, wake, get awake() { return performance.now() < hot; }, set kick(f) { kick = f; }, set(v) { if (!M[v]) return; k = v; try { localStorage.setItem(K, v); } catch { } dispatchEvent(new Event('resize')); } };
})();
