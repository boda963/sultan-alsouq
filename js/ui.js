/* سلطان السوق — الواجهة */
(function () {
  'use strict';
  const G = window.Game, F = window.Fmt, D = window.GD;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  const UI = {
    view: 'market',
    seg: { proj: 'projects', money: 'exchange' },
    qty: 1,
    sheetStock: null,
    sheetQty: 1,
    chest: null,
    lastChg: {}
  };

  /* ================= الصوت ================= */
  const Snd = {
    ctx: null,
    ensure() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    },
    tone(freq, dur, type, gain, delay) {
      const ctx = this.ensure();
      if (!ctx) return;
      const t0 = ctx.currentTime + (delay || 0);
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(gain || 0.05, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(ctx.destination);
      o.start(t0); o.stop(t0 + dur + 0.02);
    },
    play(kind) {
      if (!G.S.sound) return;
      if (kind === 'tap') this.tone(520 + Math.random() * 90, 0.06, 'triangle', 0.035);
      else if (kind === 'buy') { this.tone(620, 0.09, 'triangle', 0.05); this.tone(880, 0.12, 'triangle', 0.04, 0.07); }
      else if (kind === 'trade') { this.tone(440, 0.06, 'square', 0.03); this.tone(660, 0.08, 'square', 0.028, 0.05); }
      else if (kind === 'boost') { this.tone(520, 0.1, 'sine', 0.05); this.tone(700, 0.12, 'sine', 0.05, 0.09); this.tone(980, 0.18, 'sine', 0.05, 0.18); }
      else if (kind === 'tax') { this.tone(240, 0.2, 'sawtooth', 0.035); }
      else if (kind === 'bad') { this.tone(200, 0.14, 'square', 0.04); this.tone(150, 0.2, 'square', 0.035, 0.12); }
    }
  };

  /* ================= نص القيم ================= */
  function barValue(key) {
    const S = G.S;
    if (key === 'hype:bar') return S.hype;
    if (key === 'stage:bar') {
      const cur = D.stages[S.stage].at;
      const nxt = S.stage + 1 < D.stages.length ? D.stages[S.stage + 1].at : cur;
      if (nxt <= cur) return 100;
      return Math.max(0, Math.min(100, ((G.netWorth() - cur) / (nxt - cur)) * 100));
    }
    return 0;
  }

  function bindText(key) {
    const S = G.S;
    const p = key.split(':');
    switch (p[0]) {
      case 'cash': return F.num(S.cash);
      case 'gold': return F.num(S.gold, 2);
      case 'networth': return F.num(G.netWorth());
      case 'income': return F.num(G.incomePerSec());
      case 'tapval': return F.num(G.tapValue());
      case 'stocksval': return F.num(G.stockValue());
      case 'dividends': return F.num(G.dividendPerSec());
      case 'commission': return (G.commission() * 100).toFixed(2).replace(/\.?0+$/, '') + '%';
      case 'credit': return String(Math.round(S.credit));
      case 'stage': {
        const st = D.stages[S.stage];
        if (p[1] === 'name') return st.name;
        if (p[1] === 'index') return String(S.stage + 1);
        if (p[1] === 'next') {
          if (S.stage + 1 >= D.stages.length) return 'وصلت لآخر مرحلة — أنت سلطان السوق 👑';
          const nxt = D.stages[S.stage + 1];
          return 'المرحلة الجاية: ' + nxt.name + ' عند ' + F.num(nxt.at) + ' صافي ثروة';
        }
        return '';
      }
      case 'hype': return Math.round(S.hype) + '%';
      case 'boost': {
        const left = Math.max(0, (S.boostUntil - Date.now()) / 1000);
        if (p[1] === 'mult') return '×' + S.boostMult;
        if (p[1] === 'time') return F.time(left);
        return '';
      }
      case 'clicktier': {
        const t = D.clickTiers[S.clickTier], nx = D.clickTiers[S.clickTier + 1];
        if (p[1] === 'name') return t.name;
        if (p[1] === 'mult') return '×' + t.mult;
        if (p[1] === 'cost') return nx ? F.num(nx.cost) : 'أقصى قوة';
        return '';
      }
      case 'tax': {
        if (p[1] === 'rate') {
          const cash = S.cash;
          if (cash < 100000) return '0%';
          let rate = cash < 1e6 ? 1.2 : cash < 1e7 ? 2 : cash < 1e8 ? 3.2 : 4.5;
          if (G.policyActive('pol_tax')) rate *= 0.4;
          return rate.toFixed(1).replace(/\.0$/, '') + '%';
        }
        if (p[1] === 'in') return F.time(Math.max(0, (S.taxAt - Date.now()) / 1000));
        if (p[1] === 'shield') {
          const inv = G.stockValue() + G.projectValue() + G.assetValue();
          const nw = Math.max(G.netWorth(), 1);
          return inv / nw >= 0.5 ? 'حماية الاستثمار مفعّلة (−٣٥٪ ضريبة)' : 'حماية الاستثمار: مش مفعّلة (٥٠٪ من ثروتك مستثمرة)';
        }
        return '';
      }
      case 'quests': {
        const d = new Date(); d.setHours(24, 0, 0, 0);
        return 'بتتجدد بعد ' + F.clock((d - Date.now()) / 1000);
      }
      case 'proj': {
        const pr = D.projects.find(x => x.id === p[1]);
        const idx = D.projects.indexOf(pr);
        const owned = S.projects[pr.id] || 0;
        if (p[2] === 'count') return String(owned);
        if (p[2] === 'income') {
          const ms = Math.floor(owned / D.milestoneEvery);
          return F.num(pr.income * (1 + ms * D.milestoneBonus) * owned);
        }
        if (p[2] === 'cost') {
          if (!G.projectUnlocked(idx)) return '—';
          const n = UI.qty === 'max' ? maxAffordable(pr.id) : UI.qty;
          if (UI.qty === 'max' && n === 0) return '—';
          return F.num(G.projectBulkCost(pr.id, n));
        }
        if (p[2] === 'lock') {
          if (G.projectUnlocked(idx)) {
            const ms = Math.floor(owned / D.milestoneEvery);
            return 'دخل الوحدة: ' + F.num(pr.income) + '/ث' + (ms ? ' · مكافأة تقدم ×' + (1 + ms * D.milestoneBonus).toFixed(2) : '');
          }
          const prev = D.projects[idx - 1];
          return 'مقفول — اشتري ٢ من ' + prev.name;
        }
        return '';
      }
      case 'skill': {
        const sk = D.skills.find(x => x.id === p[1]);
        const lvl = S.skills[sk.id] || 0;
        if (p[2] === 'level') return lvl + '/3';
        if (p[2] === 'cost') return lvl >= 3 ? 'مكتملة' : F.num(sk.levels[lvl].cost);
        if (p[2] === 'value') {
          if (!lvl) return sk.desc;
          const v = sk.levels[lvl - 1].value;
          if (sk.id === 's_auto') return 'بيضغط ' + v + ' ضغطة/ث تلقائيًا';
          if (sk.id === 's_luck') return 'فرصة الصندوق الذهبي ' + v + '%';
          if (sk.id === 's_hype') return 'هبوط الحماس ×' + v;
          return 'عمولة الصفقات ' + (v * 100).toFixed(2) + '%';
        }
        return '';
      }
      case 'asset': {
        const a = D.assets.find(x => x.id === p[1]);
        const price = S.prices[a.id];
        const hold = S.holdings[a.id] || 0;
        if (p[2] === 'price') return F.price(price);
        if (p[2] === 'hold') return F.num(hold, hold < 10 ? 2 : 0) + ' ' + a.unit;
        if (p[2] === 'value') return hold ? F.num(hold * price) + ' دينار' : 'مش معاك';
        return '';
      }
      case 'stock': {
        const st = D.stocks.find(x => x.code === p[1]);
        const price = S.prices[st.code];
        const sh = S.shares[st.code] || 0;
        if (p[2] === 'price') return F.price(price);
        if (p[2] === 'hold') return sh ? sh + ' سهم' : 'مش معاك';
        if (p[2] === 'value') return sh ? F.num(sh * price) : '—';
        return '';
      }
      default: return '';
    }
  }

  function maxAffordable(id) {
    let n = 0, cost = 0;
    const owned = G.S.projects[id] || 0;
    const base = D.projects.find(x => x.id === id).cost;
    while (n < 200) {
      const c = Math.ceil(base * Math.pow(D.projectGrowth, owned + n));
      if (cost + c > G.S.cash) break;
      cost += c; n++;
    }
    return n;
  }

  /* ================= الرسم ================= */
  function renderProjects() {
    const S = G.S;
    $('#projectList').innerHTML = D.projects.map((p, i) => {
      const locked = !G.projectUnlocked(i);
      return `<div class="item${locked ? ' locked' : ''}">
        <div class="item-icon">${p.emoji}</div>
        <div class="item-main">
          <div class="item-title">${p.name} <span class="count-badge" data-bind="proj:${p.id}:count">${S.projects[p.id] || 0}</span></div>
          <div class="item-sub"><b data-bind="proj:${p.id}:income">0</b> دينار/ث</div>
          <div class="item-sub tiny" data-bind="proj:${p.id}:lock"></div>
        </div>
        <button class="buy-btn" data-act="buyProj" data-id="${p.id}" data-afford="proj:${p.id}">
          <span data-bind="proj:${p.id}:cost">0</span><small>${locked ? 'مقفول' : 'دينار'}</small>
        </button>
      </div>`;
    }).join('');
  }

  function renderSkills() {
    const S = G.S;
    $('#skillList').innerHTML = D.skills.map(sk => {
      const lvl = S.skills[sk.id] || 0;
      const dots = [0, 1, 2].map(i => `<i class="sdot${i < lvl ? ' on' : ''}"></i>`).join('');
      return `<div class="item">
        <div class="item-icon">${sk.emoji}</div>
        <div class="item-main">
          <div class="item-title">${sk.name} <span class="lvl-badge" dir="ltr">${lvl}/3</span></div>
          <div class="item-sub" data-bind="skill:${sk.id}:value">${sk.desc}</div>
          <div class="dots">${dots}</div>
        </div>
        <button class="buy-btn" data-act="buySkill" data-id="${sk.id}" data-afford="skill:${sk.id}">
          <span data-bind="skill:${sk.id}:cost">0</span><small>دينار</small>
        </button>
      </div>`;
    }).join('');
  }

  function renderAssets() {
    const S = G.S;
    $('#assetList').innerHTML = D.assets.map(a => {
      const hold = S.holdings[a.id] || 0;
      return `<div class="item">
        <div class="item-icon">${a.emoji}</div>
        <div class="item-main">
          <div class="item-title">${a.name} <span class="code-tag">${a.code}</span></div>
          <div class="item-sub">السعر: <b data-bind="asset:${a.id}:price">${F.price(S.prices[a.id])}</b> دينار <span class="chg" data-chg="${a.id}">—</span> · <span data-bind="asset:${a.id}:hold">0</span></div>
          <div class="item-sub tiny">قيمتهم: <span data-bind="asset:${a.id}:value">—</span></div>
        </div>
        <div class="btn-row">
          <button class="mini-btn buy" data-act="trade" data-kind="asset" data-id="${a.id}" data-side="buy">اشتري</button>
          <button class="mini-btn sell" data-act="trade" data-kind="asset" data-id="${a.id}" data-side="sell" ${hold ? '' : 'disabled'}>بيع</button>
        </div>
      </div>`;
    }).join('');
  }

  function renderStocks() {
    const S = G.S;
    $('#stockList').innerHTML = D.stocks.map(st => {
      const sh = S.shares[st.code] || 0;
      return `<div class="item" data-act="openStock" data-id="${st.code}">
        <div class="item-icon mono">${st.code.slice(0, 2)}</div>
        <div class="item-main">
          <div class="item-title">${st.name}</div>
          <div class="item-sub">${st.sector} · <span class="hold-line" data-bind="stock:${st.code}:hold">—</span></div>
        </div>
        <canvas class="spark" data-spark="${st.code}" width="124" height="60"></canvas>
        <div class="item-main" style="flex:0 0 auto;text-align:center">
          <div class="price-line" data-bind="stock:${st.code}:price">0</div>
          <div class="chg" data-chg="${st.code}">—</div>
        </div>
      </div>`;
    }).join('');
    drawAllSparks();
  }

  function renderLoans() {
    const S = G.S;
    const locked = Date.now() < S.loanLockUntil;
    const offers = G.loanOffers();
    $('#loanOffers').innerHTML = offers.map(o => `
      <div class="item">
        <div class="item-icon">${o.emoji}</div>
        <div class="item-main">
          <div class="item-title">${o.name}</div>
          <div class="item-sub">تاخد <b>${F.num(o.amount)}</b> · ترجّع <b>${F.num(o.amount * (1 + o.rate))}</b> بعد ${F.mins(o.term)}</div>
          <div class="item-sub tiny">فايدة ${(o.rate * 100).toFixed(0)}% · لو اتأخرت: حجز ٢٠٪ من الكاش وتقييم أقل</div>
        </div>
        <button class="buy-btn" data-act="takeLoan" data-id="${o.key}" ${locked ? 'disabled' : ''}>
          <span>استلام</span><small>${locked ? 'مقفول مؤقتًا' : 'فورًا'}</small>
        </button>
      </div>`).join('');

    const active = S.loans.map(l => {
      const left = (l.dueAt - Date.now()) / 1000;
      return `<div class="item loan-item" data-loan="${l.id}">
        <div class="item-icon">🧾</div>
        <div class="item-main">
          <div class="item-title">${l.name}</div>
          <div class="item-sub">مطلوب سداد <b>${F.num(G.loanDue(l))}</b> دينار</div>
          <div class="item-sub tiny">باقي <b data-loan-time="${l.id}">${F.clock(left)}</b></div>
          <div class="due-bar"><i data-loan-bar="${l.id}" style="width:100%"></i></div>
        </div>
        <button class="buy-btn" data-act="repayLoan" data-id="${l.id}">
          <span>سداد</span><small>دينار</small>
        </button>
      </div>`;
    }).join('');
    $('#activeLoans').innerHTML = active;
  }

  function renderPolicies() {
    $('#policyList').innerHTML = D.policies.map(p => {
      const st = G.S.policies[p.id];
      const active = Date.now() < st.until;
      const cd = Date.now() < st.cd;
      return `<div class="item policy-item">
        <div class="item-icon">${p.emoji}</div>
        <div class="item-main">
          <div class="item-title">${p.name}</div>
          <div class="item-sub">${p.desc} لمدة ${F.clock(p.dur)}</div>
          <div class="policy-state${active ? ' active' : ''}" data-pol-state="${p.id}">${active ? 'شغالة — باقي ' + F.clock((st.until - Date.now()) / 1000) : (cd ? 'انتظار ' + F.clock((st.cd - Date.now()) / 1000) : 'جاهزة للتفعيل')}</div>
        </div>
        <button class="buy-btn" data-act="policy" data-id="${p.id}" data-afford="policy:${p.id}" ${cd ? 'disabled' : ''}>
          <span data-pol-cost="${p.id}">${F.num(G.policyCost(p))}</span><small>دينار</small>
        </button>
      </div>`;
    }).join('');
  }

  function renderQuests() {
    $('#questList').innerHTML = D.quests.map(q => {
      const prog = Math.min(G.S.quests.progress[q.id] || 0, q.goal);
      const done = prog >= q.goal;
      const claimed = !!G.S.quests.claimed[q.id];
      return `<div class="item">
        <div class="item-icon">${q.emoji}</div>
        <div class="item-main">
          <div class="item-title">${q.name}</div>
          <div class="item-sub"><span dir="ltr" class="ratio"><b>${prog}</b> / ${q.goal}</span></div>
          <div class="q-bar"><i style="width:${(prog / q.goal) * 100}%"></i></div>
        </div>
        <button class="buy-btn${done && !claimed ? ' ok' : ''}" data-act="claim" data-id="${q.id}" ${done && !claimed ? '' : 'disabled'}>
          <span>${claimed ? 'تم' : done ? 'استلم' : 'ناقص'}</span><small>${F.num(G.questReward())}</small>
        </button>
      </div>`;
    }).join('');
  }

  function renderStages() {
    $('#stageList').innerHTML = D.stages.map((s, i) => {
      const cls = i < G.S.stage ? 'done' : i === G.S.stage ? 'now' : 'locked';
      return `<div class="item stage-item ${cls}">
        <span class="sn">${i + 1}</span>
        <span>${s.name}</span>
        <span class="stage-req">${i === 0 ? 'البداية' : F.num(s.at)}</span>
      </div>`;
    }).join('');
  }

  /* ================= الرسوم البيانية ================= */
  function drawSpark(canvas, code) {
    const hist = G.S.history[code];
    if (!hist || hist.length < 2) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height, pad = 4;
    ctx.clearRect(0, 0, w, h);
    const min = Math.min.apply(null, hist), max = Math.max.apply(null, hist);
    const span = max - min || 1;
    const up = hist[hist.length - 1] >= hist[0];
    const col = up ? '#4ee0a8' : '#ff8f87';
    const x = i => pad + (i / (hist.length - 1)) * (w - pad * 2);
    const y = v => h - pad - ((v - min) / span) * (h - pad * 2);
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, up ? 'rgba(78,224,168,.35)' : 'rgba(255,143,135,.3)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.beginPath();
    ctx.moveTo(x(0), y(hist[0]));
    for (let i = 1; i < hist.length; i++) ctx.lineTo(x(i), y(hist[i]));
    ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.lineTo(x(hist.length - 1), h); ctx.lineTo(x(0), h); ctx.closePath();
    ctx.fillStyle = grad; ctx.fill();
  }

  function updateChg() {
    $$('[data-chg]').forEach(el => {
      const code = el.dataset.chg;
      const hist = G.S.history[code] || [];
      if (hist.length < 2) { el.textContent = '—'; return; }
      const first = hist[0], last = hist[hist.length - 1];
      const pct = ((last - first) / first) * 100;
      el.textContent = (pct >= 0 ? '▲ ' : '▼ ') + Math.abs(pct).toFixed(1) + '%';
      el.className = 'chg ' + (pct >= 0 ? 'up' : 'down');
    });
  }

  function drawAllSparks() {
    $$('canvas[data-spark]').forEach(c => drawSpark(c, c.dataset.spark));
    $$('[data-chg]').forEach(el => {
      const code = el.dataset.chg;
      const hist = G.S.history[code] || [];
      if (hist.length < 2) { el.textContent = '—'; return; }
      const first = hist[0], last = hist[hist.length - 1];
      const pct = ((last - first) / first) * 100;
      el.textContent = (pct >= 0 ? '+' : '') + pct.toFixed(1) + '%';
      el.className = 'chg ' + (pct >= 0 ? 'up' : 'down');
    });
  }

  function drawBigChart(canvas, code) {
    const hist = G.S.history[code];
    if (!hist || hist.length < 2) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    const w = rect.width, h = rect.height, pad = 8;
    const min = Math.min.apply(null, hist), max = Math.max.apply(null, hist);
    const span = max - min || 1;
    const up = hist[hist.length - 1] >= hist[0];
    const col = up ? '#4ee0a8' : '#ff8f87';
    const x = i => pad + (i / (hist.length - 1)) * (w - pad * 2);
    const y = v => h - pad - ((v - min) / span) * (h - pad * 2);
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,.06)';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 3; i++) {
      const yy = (h / 4) * i;
      ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(w, yy); ctx.stroke();
    }
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, up ? 'rgba(78,224,168,.32)' : 'rgba(255,143,135,.28)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.beginPath();
    ctx.moveTo(x(0), y(hist[0]));
    for (let i = 1; i < hist.length; i++) ctx.lineTo(x(i), y(hist[i]));
    ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.lineTo(x(hist.length - 1), h); ctx.lineTo(x(0), h); ctx.closePath();
    ctx.fillStyle = grad; ctx.fill();
  }

  /* ================= الشيت ================= */
  function openSheet(html) {
    $('#sheetBody').innerHTML = html;
    $('#sheetWrap').classList.remove('hidden');
  }
  function closeSheet() {
    $('#sheetWrap').classList.add('hidden');
    UI.sheetStock = null;
    $('#sheetBody').innerHTML = '';
  }

  function openStock(code) {
    const st = D.stocks.find(x => x.code === code);
    UI.sheetStock = code;
    UI.sheetQty = 1;
    const price = G.S.prices[code];
    const sh = G.S.shares[code] || 0;
    const comm = G.commission();
    openSheet(`
      <h3>${st.name}</h3>
      <div class="sub">${st.sector} · ${code} · توزيعات ${(st.div * 100 * 3600).toFixed(2)}% / ساعة تقريبًا</div>
      <div class="chart-wrap"><canvas id="bigChart"></canvas></div>
      <div class="kv">
        <div><span>السعر الحالي</span><b data-bind="stock:${code}:price">${F.price(price)}</b></div>
        <div><span>التغير</span><b class="chg" data-chg="${code}">—</b></div>
        <div><span>أسهمك</span><b data-bind="stock:${code}:hold">${sh} سهم</b></div>
        <div><span>القيمة</span><b data-bind="stock:${code}:value">${F.num(sh * price)}</b></div>
      </div>
      <div class="trade-qty" data-tradeqty>
        <button data-act="sheetQty" data-val="1" class="on">×1</button>
        <button data-act="sheetQty" data-val="10">×10</button>
        <button data-act="sheetQty" data-val="max">الأقصى</button>
      </div>
      <div class="mini-note">عمولة ${(comm * 100).toFixed(2).replace(/\.?0+$/, '')}% على كل صفقة · أرباح الأسهم بتتضاف كل ثانية.</div>
      <div class="sheet-actions">
        <button class="mini-btn buy" data-act="sheetTrade" data-side="buy" data-id="${code}">اشتري</button>
        <button class="mini-btn sell" data-act="sheetTrade" data-side="sell" data-id="${code}">بيع</button>
      </div>
    `);
    const c = $('#bigChart');
    if (c) { drawBigChart(c, code); drawAllSparks(); }
  }

  /* ================= الفواصل ================= */
  function setSeg(id, val) {
    UI.seg[id] = val;
    $$('.segmented[data-seg="' + id + '"] .seg').forEach(b => b.classList.toggle('active', b.dataset.val === val));
    if (id === 'proj') {
      $('#projectsPane').classList.toggle('hidden', val !== 'projects');
      $('#skillsPane').classList.toggle('hidden', val !== 'skills');
    } else if (id === 'money') {
      $('#exchangePane').classList.toggle('hidden', val !== 'exchange');
      $('#stocksPane').classList.toggle('hidden', val !== 'stocks');
      if (val === 'stocks') { renderStocks(); }
    }
  }

  function switchView(name) {
    UI.view = name;
    $$('.view').forEach(v => v.classList.toggle('active', v.dataset.view === name));
    $$('.tab').forEach(t => t.classList.toggle('active', t.dataset.val === name));
    if (name === 'projects') { renderProjects(); renderSkills(); }
    if (name === 'money') { renderAssets(); renderStocks(); }
    if (name === 'bank') { renderLoans(); renderPolicies(); }
    if (name === 'quests') { renderQuests(); renderStages(); }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ================= التوست ================= */
  function toast(t) {
    const el = document.createElement('div');
    el.className = 'toast ' + (t.type || 'info');
    el.textContent = t.text;
    $('#toasts').appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }

  /* ================= الضغط ================= */
  function tapFx(ev, amount) {
    const stage = $('#tapStage');
    const layer = $('#fxLayer');
    const r = stage.getBoundingClientRect();
    let x = r.width / 2, y = r.height / 2;
    if (ev && ev.clientX) { x = ev.clientX - r.left; y = ev.clientY - r.top; }
    const num = document.createElement('div');
    num.className = 'float-num';
    num.textContent = '+' + F.num(amount);
    num.style.left = x + 'px';
    num.style.top = (y - 14) + 'px';
    layer.appendChild(num);
    setTimeout(() => num.remove(), 900);
    const rip = document.createElement('div');
    rip.className = 'ripple';
    rip.style.left = x + 'px';
    rip.style.top = y + 'px';
    layer.appendChild(rip);
    setTimeout(() => rip.remove(), 600);
  }

  function spawnChest() {
    if (UI.chest) return;
    const stage = $('#tapStage');
    const el = document.createElement('div');
    el.className = 'golden';
    el.textContent = '🎁';
    el.style.left = (18 + Math.random() * 60) + '%';
    el.style.top = (20 + Math.random() * 40) + '%';
    el.dataset.act = 'chest';
    stage.appendChild(el);
    UI.chest = el;
    setTimeout(() => { if (UI.chest === el) { el.remove(); UI.chest = null; } }, 9000);
  }

  function doTap(ev) {
    const before = G.S.cash;
    const v = G.tap();
    tapFx(ev, v);
    const med = $('#medallion');
    med.classList.remove('pulse');
    void med.offsetWidth;
    med.classList.add('pulse');
    Snd.play('tap');
    if (Math.random() < G.goldenChance()) spawnChest();
    updateBinds();
  }

  /* ================= الأحداث ================= */
  function bindEvents() {
    document.addEventListener('click', e => {
      const el = e.target.closest('[data-act]');
      if (!el) return;
      const act = el.dataset.act;
      if (act === 'nav') { switchView(el.dataset.val); }
      else if (act === 'seg') { setSeg(el.dataset.segId, el.dataset.val); }
      else if (act === 'qty') {
        UI.qty = el.dataset.val === 'max' ? 'max' : parseInt(el.dataset.val, 10);
        $$('.qty-pills button').forEach(b => b.classList.toggle('on', b.dataset.val === el.dataset.val));
        renderProjects(); updateBinds();
      }
      else if (act === 'buyProj') {
        const idx = D.projects.findIndex(p => p.id === el.dataset.id);
        if (!G.projectUnlocked(idx)) { toast({ type: 'bad', text: 'المشروع ده لسه مقفول — كبّر اللي قبله الأول' }); Snd.play('bad'); return; }
        const ok = G.buyProject(el.dataset.id, UI.qty);
        if (!ok) { toast({ type: 'bad', text: 'الكاش مش كفاية' }); Snd.play('bad'); }
        renderProjects(); updateBinds();
      }
      else if (act === 'buySkill') {
        if (!G.buySkill(el.dataset.id)) { toast({ type: 'bad', text: 'الكاش مش كفاية' }); }
        renderSkills(); updateBinds();
      }
      else if (act === 'upgradeClick') {
        if (!G.upgradeClick()) { toast({ type: 'bad', text: 'محتاج كاش أكتر للترقية' }); Snd.play('bad'); }
        updateBinds();
      }
      else if (act === 'trade') {
        const kind = el.dataset.kind, id = el.dataset.id, side = el.dataset.side;
        const qty = side === 'sell' ? 'max' : 1;
        const ok = G.trade(kind, id, side, qty);
        if (!ok) toast({ type: 'bad', text: side === 'buy' ? 'الكاش مش كفاية' : 'مفيش عندك حاجة تبيعها' });
        renderAssets(); updateBinds();
      }
      else if (act === 'openStock') { openStock(el.dataset.id); }
      else if (act === 'sheetQty') {
        UI.sheetQty = el.dataset.val === 'max' ? 'max' : parseInt(el.dataset.val, 10);
        $$('[data-tradeqty] button').forEach(b => b.classList.toggle('on', b.dataset.val === el.dataset.val));
      }
      else if (act === 'sheetTrade') {
        const code = el.dataset.id, side = el.dataset.side;
        const ok = G.trade('stock', code, side, UI.sheetQty);
        if (!ok) toast({ type: 'bad', text: side === 'buy' ? 'الكاش مش كفاية' : 'مفيش أسهم للبيع' });
        openStock(code); updateBinds();
      }
      else if (act === 'takeLoan') {
        const off = G.loanOffers().find(o => o.key === el.dataset.id);
        if (off) { G.takeLoan(off); renderLoans(); updateBinds(); }
      }
      else if (act === 'repayLoan') {
        G.repayLoan(el.dataset.id); renderLoans(); updateBinds();
      }
      else if (act === 'policy') {
        if (!G.enactPolicy(el.dataset.id)) toast({ type: 'bad', text: 'محتاج كاش أكتر أو السياسة في انتظار' });
        renderPolicies(); updateBinds();
      }
      else if (act === 'claim') {
        G.claimQuest(el.dataset.id); renderQuests(); updateBinds();
      }
      else if (act === 'toggleSound') {
        G.S.sound = !G.S.sound;
        document.body.classList.toggle('sound-off', !G.S.sound);
        const sw = $('#soundSwitch');
        if (sw) sw.classList.toggle('on', G.S.sound);
        if (G.S.sound) Snd.play('tap');
        G.save();
      }
      else if (act === 'reset') {
        if (confirm('متأكد؟ كل التقدم هيتمسح نهائيًا.')) {
          G.reset(); location.reload();
        }
      }
      else if (act === 'closeSheet') { closeSheet(); }
      else if (act === 'chest') {
        if (UI.chest) { UI.chest.remove(); UI.chest = null; }
        const r = G.goldenReward();
        if (r.type === 'cash') { G.S.cash += r.amount; G.S.stats.earned += r.amount; }
        toast({ type: 'good', text: r.text });
        Snd.play('boost');
        updateBinds();
      }
      else if (act === 'startGame') { closeSheet(); G.S.boot = 1; G.save(); }
    });

    const med = $('#medallion');
    let lastTapAt = 0;
    const onTapStart = e => {
      const now = Date.now();
      if (now - lastTapAt < 70) return;
      lastTapAt = now;
      if (e && e.cancelable) e.preventDefault();
      doTap(e);
    };
    med.addEventListener('pointerdown', onTapStart);
    med.addEventListener('click', onTapStart);

    document.addEventListener('keydown', e => {
      if (e.code === 'Space' && UI.view === 'market') { e.preventDefault(); doTap(null); }
    });

    G.on('toast', toast);
    G.on('sound', k => Snd.play(k));
    G.on('news', n => {
      const el = $('#newsText');
      if (!el) return;
      el.textContent = n.text + ' ' + (n.pct >= 0 ? '↑' : '↓') + Math.abs(n.pct * 100).toFixed(1) + '%';
      el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
    });
    G.on('prices', () => {
      updateChg();
      if (UI.view === 'money' && UI.seg.money === 'stocks') drawAllSparks();
      if (UI.sheetStock) {
        const c = $('#bigChart');
        if (c) drawBigChart(c, UI.sheetStock);
      }
    });
    G.on('reset', () => { location.reload(); });
  }

  /* ================= التحديث ================= */
  function updateBinds() {
    $$('[data-bind]').forEach(el => {
      const key = el.dataset.bind;
      if (key.endsWith(':bar')) {
        el.style.width = barValue(key).toFixed(1) + '%';
        return;
      }
      const v = bindText(key);
      if (v !== null && el.textContent !== v) el.textContent = v;
    });
    $$('[data-afford]').forEach(el => {
      const k = el.dataset.afford.split(':');
      let ok = false;
      if (k[0] === 'proj') {
        const n = UI.qty === 'max' ? maxAffordable(k[1]) : UI.qty;
        ok = n > 0 && G.S.cash >= G.projectBulkCost(k[1], n) && G.projectUnlocked(D.projects.findIndex(p => p.id === k[1]));
      } else if (k[0] === 'skill') {
        const nx = G.skillNext(k[1]);
        ok = !!nx && G.S.cash >= nx.cost;
      } else if (k[0] === 'policy') {
        const p = D.policies.find(x => x.id === k[1]);
        ok = G.S.cash >= G.policyCost(p) && Date.now() >= G.S.policies[k[1]].cd;
      }
      el.classList.toggle('ok', ok);
    });

    // مؤقتات القروض والسياسات
    $$('[data-loan-time]').forEach(el => {
      const l = G.S.loans.find(x => x.id === el.dataset.loanTime);
      if (!l) return;
      el.textContent = F.clock((l.dueAt - Date.now()) / 1000);
      const bar = $('[data-loan-bar="' + l.id + '"]');
      if (bar) {
        const total = l.term || 300;
        bar.style.width = Math.max(0, Math.min(100, (((l.dueAt - Date.now()) / 1000) / total) * 100)) + '%';
      }
    });
    $$('[data-pol-state]').forEach(el => {
      const p = D.policies.find(x => x.id === el.dataset.polState);
      const st = G.S.policies[p.id];
      const active = Date.now() < st.until, cd = Date.now() < st.cd;
      el.textContent = active ? 'شغالة — باقي ' + F.clock((st.until - Date.now()) / 1000)
        : cd ? 'انتظار ' + F.clock((st.cd - Date.now()) / 1000) : 'جاهزة للتفعيل';
      el.classList.toggle('active', active);
    });
    document.body.classList.toggle('boosted', G.boostActive());
  }

  /* ================= الإقلاع ================= */
  function boot() {
    const off = G.init();
    document.body.classList.toggle('sound-off', !G.S.sound);
    bindEvents();
    renderProjects(); renderSkills(); renderAssets(); renderStocks();
    renderLoans(); renderPolicies(); renderQuests(); renderStages();
    switchView('market');
    updateBinds();

    if (off && off.amount > 0) {
      openSheet(`
        <div class="welcome">
          <div class="big">أهلاً بيك تاني 👋</div>
          <p>غيبت ${F.clock(off.secs)}${off.capped ? ' (بنحسب أول ٨ ساعات بس)' : ''}<br>
          مشاريعك شغالة وربحتلك <b style="color:var(--gold-2)">${F.num(off.amount)} دينار</b>.</p>
          <button class="primary-btn" data-act="startGame">يلا نكمل</button>
        </div>`);
    } else if (!G.S.boot) {
      openSheet(`
        <div class="welcome">
          <div class="big">سلطان السوق 👑</div>
          <p>ابدأ ببسطة فول صغيرة… واضغط عشان تكسب.<br>
          اشتري مشاريع، شغّل فلوسك في الصرافة والبورصة، وخد قروض بذكاء — وخلي بالك من ضريبة الكاش.<br><br>
          <span style="color:#ffd79a">كل الفلوس هنا افتراضية ١٠٠٪ — لعبة ترفيهية، مفيش فلوس حقيقية ولا سحب.</span></p>
          <button class="primary-btn" data-act="startGame">ابدأ اللعب</button>
        </div>`);
    }

    setInterval(updateBinds, 160);
    setInterval(() => { if (UI.view === 'quests') { const s = $('#stageList'); if (s) renderStages(); } }, 5000);

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
    }
  }

  window.UI = UI;
  document.addEventListener('DOMContentLoaded', boot);
})();
