'use strict';
/* 佈局模式的水電頁與樓層切換 */
const Pages5 = h => {
  const { ic, segs, wan, nf } = h, f = Util.f;
  function util() {
    const G = Sim.G, U = Util.U, k = h.uk, sp = Util.sup(G.site), L = k === 'l', q = Util.quote(G, [k]), all = Util.quote(G, ['e', 'a', 'w', 'l']), miss = U.miss.filter(m => m[1] === k).length, s = !L && SRC[k];
    const st = L ? (U.dark.length ? ['lo', U.dark.length + ' 個工作區太暗'] : ['ga', '亮度足夠']) : miss ? ['lo', miss + ' 台還沒接到'] : U.r[k] < .995 ? ['lo', '供應不夠，機台會變慢'] : ['ga', U.load[k] ? '全部接好了' : '這種產業用不到'];
    return `<div style="margin-top:7px">${segs('uk', [['e', '電'], ['a', '壓縮空氣'], ['w', '冷卻水'], ['l', '電燈']], k)}</div>
    <div class="row utr"><strong class="${st[0]}">${st[1]}</strong><small>${L ? G.u.l.length + ' 盞燈' : `需要 ${f(U.load[k])}／供應 ${f(U.sup[k])} ${UTU[k]}`}</small></div>
    <div class="utt">${[[1, L ? '裝燈' : '畫線'], [0, '拆掉'], [2, '移動畫面']].map(([v, n]) => `<button class="${h.ut === v ? 'on' : ''}" data-a="ut:${v}">${n}</button>`).join('')}${s ? `<button class="bu" data-a="enew:${s}">買${EQ[s].n}<small>${wan(EQ[s].price)}</small></button>` : ''}</div>
    <button class="b2" style="margin:7px 0 9px" data-a="uauto:${q || !all ? k : 'eawl'}" ${q || all ? '' : 'disabled'}>${q ? `自動${L ? '補燈' : '接好'}，約 ${wan(q)}元` : all ? `其他也自動接好，約 ${wan(all)}元` : miss && s && !Util.has(s) ? '要先買' + EQ[s].n : '都接好了'}</button>`;
  }
  const tip = () => h.uk === 'l' ? '檢驗台要 500 流明每平方公尺，其他工作區 300。黃色越亮代表越亮' : { e: '用手指從配電盤畫到機台。每 2 公尺 ', a: '先讓空壓機有電，再把氣管畫到機台。每 2 公尺 ', w: '先讓水塔有電，再把水管畫到機台。每 2 公尺 ' }[h.uk] + nf(Util.cost(h.uk, 1)) + ' 元';
  function floor() { const G = Sim.G, v = View.floor; return `<div class="flr">${[[0, '一樓'], [1, G.f2 ? '二樓' : '加蓋二樓 ' + wan(m$(F2[G.site][2]))]].map(([i, n]) => `<button class="${v === i ? 'on' : ''}" data-a="floor:${i}">${n}</button>`).join('')}</div>`; }
  /* 節拍：客戶多久要一台，每一站多久做得出一台 */
  function takt() {
    const G = Sim.G, c = Sim.caps(), sec = Sim.dayH() * 3600 * 450 / 480, bl = G.orders.reduce((s, o) => s + o.q - o.sent, 0), left = G.orders.length ? Math.max(3, G.orders.reduce((s, o) => s + Math.max(1, (o.due - Sim.now()) / Sim.DAY * 5 / 7) * (o.q - o.sent), 0) / Math.max(1, bl)) : 0, dem = bl ? Math.max(q$(300), (bl - G.fg) / left) : Sim.rate() || Math.max(1, Math.min(...c.filter(v => v > 0), 1e6)), T = sec / Math.max(1e-6, dem), cy = c.map(v => v ? sec / v : 0), mx = Math.max(T, ...cy) * 1.12, k = Sim.neck(), F = v => v >= 600 ? (v / 60).toFixed(1) + ' 分' : Math.round(v) + ' 秒', over = cy[k] - T;
    return `<div class="st"><div class="pn"><div class="row"><h3>每站做一${W.unit}要多久</h3><small>白線是目標 ${F(T)}</small></div><div class="li tkt">${STAGES.map((s, i) => `<div><div class="row"><span><strong class="${i === k ? 'am' : ''}">${i + 1} ${s.n}</strong><br><small>${EQ[s.eq].n}</small></span><b class="${i === k ? 'am' : ''}">${cy[i] ? F(cy[i]) : '停線'}</b></div><div class="tkb"><i class="${i === k ? 'am' : ''}" style="width:${cy[i] / mx * 100}%"></i><u style="left:${T / mx * 100}%"></u></div></div>`).join('')}</div></div>
    <div class="calc"><small>算給你看</small>一天能生產 ${nf(sec / 60)} 分鐘，客戶平均一天要 ${nf(dem)} ${W.unit}，所以每 ${F(T)}要有一${W.unit}下線。${c[k] <= 0 ? '現在有一站停線，先讓它恢復。' : over > 0 ? `${STAGES[k].n}要 ${F(cy[k])}，超過目標 ${F(over)}，每天少做 ${nf(dem - c[k])} ${W.unit}。` : `最慢的${STAGES[k].n}也比目標快 ${F(-over)}，來得及交貨。`}</div>
    <div class="pn"><h3>超過白線時怎麼辦</h3><div class="li"><div>把這一站的部分工作移給比較快的前後站</div><div>這一站多排人、多買一台，或把設備升級</div><div>不要叫比較快的站再加速，只會堆更多半成品</div></div></div></div>`;
  }
  /* 飛機：用工作排程看進度，錢分五次收 */
  const GT = [['機身段製造', 0, .34], ['機翼製造', .06, .46], ['機身機翼對接', .46, .6], ['裝引擎與航電', .6, .78], ['內裝與塗裝', .7, .86], ['試飛與認證', .86, 1]], PAY = ['簽約', '機身完成', '對接完成', '首飛', '交機'];
  function mile() {
    const G = Sim.G; if (!G.orders.length) return '<div class="st"><div class="pn">目前沒有訂單。接到飛機訂單後，這裡會顯示每張訂單的進度和收款。</div></div>'; let wip = G.fg + G.wip.reduce((a, b) => a + b, 0) * .6;
    return `<div class="st">${G.orders.slice().sort((a, b) => a.due - b.due).map(o => { const n = Math.max(0, Math.min(wip, o.q - o.sent)); wip -= n; const done = (o.sent + n) / o.q, now = Sim.clamp((Sim.now() - o.t) / (o.due - o.t), 0, 1), pd = o.sent / o.q, got = [1, pd >= .25, pd >= .5, pd >= .75, pd >= .999], late = GT.find(g => g[2] < now && done < g[2] - .01);
      return `<div class="pn"><div class="row"><h3>${CLIENTS[o.c].n}</h3><small>${(o.q / 100).toFixed(1)} 架，白線是今天</small></div><div class="gnt">${GT.map(([t, a, b]) => { const d = done >= b, act = !d && done > a - .02, bad = !d && now > b; return `<span class="${d || act || bad ? '' : 'mu'}">${t}</span><div><i class="${d ? 'ga' : bad ? 'lo' : act ? 'am' : ''}" style="left:${a * 100}%;width:${(b - a) * 100}%"></i><u style="left:${now * 100}%"></u></div>`; }).join('')}</div>${late ? `<p class="lo" style="margin:8px 0 0">${late[0]}落後約 ${Math.max(1, Math.round((now - done) * (o.due - o.t) / Sim.DAY))} 天，後面每一步都會跟著延。</p>` : `<small>完成 ${Math.round(done * 100)}%，照進度進行</small>`}<div class="row" style="margin-top:12px"><h3>分五次收款</h3><b>已請款 ${Math.round(10 + pd * 90)}%</b></div><div class="pay">${PAY.map((t, i) => `<div class="${got[i] ? 'on' : ''}"><i></i><span>${t}</span><b>${i ? '22.5' : '10'}%</b></div>`).join('')}</div></div>`; }).join('')}<div class="calc"><small>這一階段學什麼</small>機翼和機身要同時做，晚的那一個決定何時能對接，這條最長的路叫關鍵路徑。錢分次進來，但薪水和材料每個月都要付，所以要先算好每個月的現金夠不夠。</div></div>`;
  }
  return { util, tip, floor, takt, mile };
};
