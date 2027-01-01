'use strict';
/* 離線下載：把整套遊戲存進手機。每個檔案都核對內容，全部齊了才算完成，中斷可以接著下載。 */
const Offline = (() => {
  const FILES = 'factory-files', META = 'factory-meta', key = h => './_f/' + h, M = n => './_m/' + n;
  const alone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches, ios = /iP(hone|ad|od)/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  const can = 'serviceWorker' in navigator && 'caches' in window && window.isSecureContext;
  let st = can ? 'check' : 'no', got = 0, all = 0, run = false, told = false;
  const mb = v => (v / 1048576).toFixed(0), getM = async n => { const r = await (await caches.open(META)).match(M(n)); return r ? r.json() : null; }, putM = async (n, o) => (await caches.open(META)).put(M(n), new Response(JSON.stringify(o), { headers: { 'content-type': 'application/json' } }));
  const hash = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 10).map(v => v.toString(16).padStart(2, '0')).join('');
  async function one(c, f) {
    for (let k = 0; k < 4; k++) try {
      const r = await fetch(f.p + '?net=' + f.h, { cache: 'no-store' }); if (!r.ok) throw Error(r.status); const b = await r.arrayBuffer(); if (await hash(b) !== f.h) throw Error('hash');
      await c.put(key(f.h), new Response(b, { headers: { 'content-type': f.t, 'content-length': String(b.byteLength) } })); return;
    } catch (e) { if (k === 3 || e.name === 'QuotaExceededError') throw e; await new Promise(r => setTimeout(r, 700 * (k + 1))); }
  }
  async function sync() {
    if (!can || run) return; run = true; let act = null;
    try {
      act = await getM('active'); if (act) { st = 'done'; all = got = act.size; paint(); }
      let m; try { const r = await fetch('files.json?net=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw 0; m = await r.json(); } catch { if (!act) { st = 'wait'; paint(); } return; }
      if (act && act.v === m.v) return; const nx = await getM('next'); if (nx && nx.v === m.v) { fresh(); return; }
      const c = await caches.open(FILES), have = new Set((await c.keys()).map(r => r.url.split('/').pop())); all = m.size; got = 0; const need = []; for (const f of m.files) have.has(f.h) ? got += f.s : need.push(f);
      if (!act) { st = 'load'; paint(); } let bad = null;
      await Promise.all([0, 1, 2, 3].map(async () => { while (need.length && !bad) { const f = need.shift(); try { await one(c, f); got += f.s; if (!act) paint(); } catch (e) { bad = e; } } }));
      if (bad) { if (!act) { st = bad.name === 'QuotaExceededError' ? 'full' : 'wait'; paint(); } return; }
      await putM(act ? 'next' : 'active', m); if (!act) { st = 'done'; paint(); if (window.toast_) toast_('good', '下載完成，沒有網路也能玩了'); } else fresh();
    } finally { run = false; }
  }
  /* 新版本下載好了：在開場畫面就直接換，玩到一半就問一聲。換之前進度會自動存檔 */
  let ask = 0; const swap = () => location.reload();
  function fresh() {
    const t = document.querySelector('#start .ttl'); if (t && !document.getElementById('start').hidden && !sessionStorage.getItem('swp')) { try { sessionStorage.setItem('swp', '1'); } catch { } return swap(); }
    if (ask || document.getElementById('offnew')) return; ask = 1; const d = document.createElement('div'); d.id = 'offnew'; d.setAttribute('role', 'status'); d.innerHTML = '<b>有新版本</b><span>進度會先存好，再換成新版</span><button class="btn" data-off="new">現在更新</button><button class="b2" data-off="later">晚點再說</button>'; document.body.append(d);
  }
  const box = (c, h) => `<div class="ofl ${c}">${h}</div>`, ok = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M7.5 12.4l3 3 6-6.6"/></svg>';
  function html() {
    if (st === 'no') return ''; if (ios && !alone) return box('', '<b>裝到主畫面，沒有網路也能打開</b><button class="b2" data-off="how">怎麼安裝</button>');
    if (st === 'done') return box('ok', ok + '<b>已全部下載，沒有網路也能打開</b>'); if (st === 'check') return box('', '<span>正在檢查離線檔案…</span>');
    if (st === 'load') { const p = Math.floor(got / all * 100); return box('', `<b>正在下載離線版 ${p}%</b><span>${mb(got)} / ${mb(all)} MB，完成前請不要關閉</span><div class="bar"><i style="width:${p}%"></i></div>`); }
    if (st === 'full') return box('bad', '<b>手機空間不夠，還不能離線玩</b><span>清出約 200 MB 後再試一次</span><button class="b2" data-off="go">再試一次</button>');
    return box('bad', '<b>離線版還沒下載完</b><span>連上網路後會接著下載</span><button class="b2" data-off="go">再試一次</button>');
  }
  function paint() { const e = document.getElementById('off'); if (e) { const h = html(); if (e._h !== h) { e._h = h; e.innerHTML = h; } } }
  const how = () => { const d = document.createElement('div'); d.id = 'offhow'; d.innerHTML = `<div role="dialog" aria-modal="true" aria-label="安裝步驟"><h2>安裝到 iPhone 主畫面</h2><ol><li>用 Safari 打開這個網頁，點「分享」按鈕（方框加向上箭頭）。看不到的話，先點「⋯」。</li><li>往下找，點「加入主畫面」，再點「加入」。</li><li>連著網路，從主畫面的圖示打開遊戲，等到出現「已全部下載，沒有網路也能打開」。</li></ol><p>請從圖示那邊開始玩。瀏覽器和主畫面的進度是分開存的。</p><button class="btn" data-off="ok">知道了</button></div>`; document.body.append(d); };
  document.addEventListener('click', e => { const b = e.target.closest('[data-off]'); if (!b) return; const k = b.dataset.off; if (k === 'how') how(); else if (k === 'new') swap(); else if (k === 'later') { document.getElementById('offnew').remove(); setTimeout(() => { ask = 0; sync(); }, 1800000); } else if (k === 'ok') document.getElementById('offhow').remove(); else { st = 'check'; paint(); sync(); } });
  if (can) { navigator.serviceWorker.register('sw.js').catch(() => { }); if (!ios || alone) { addEventListener('load', () => setTimeout(sync, 300)); addEventListener('online', sync); document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); }); setInterval(() => { if (!document.hidden) sync(); }, 600000); } }
  return { paint, sync, get st() { return st; } };
})();
window.Offline_ = Offline;
