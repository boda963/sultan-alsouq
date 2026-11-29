/* سلطان السوق — المحرك */
(function () {
  'use strict';

  const SAVE_KEY = 'sultan_alsouq_save_v1';
  const UNITS = [
    [1e15, 'كوادريليون'], [1e12, 'تريليون'], [1e9, 'مليار'], [1e6, 'مليون'], [1e3, 'ألف']
  ];

  const Fmt = {
    num(n, dec) {
      if (n === null || n === undefined || isNaN(n)) return '0';
      if (n < 0) return '−' + Fmt.num(-n, dec);
      if (n < 1000) {
        const d = dec === undefined ? (n < 10 ? 2 : n < 100 ? 1 : 0) : dec;
        return trimZeros(n.toFixed(d));
      }
      for (const [v, label] of UNITS) {
        if (n >= v) {
          const x = n / v;
          const d = x < 10 ? 2 : x < 100 ? 1 : 0;
          return trimZeros(x.toFixed(d)) + ' ' + label;
        }
      }
      return Math.floor(n).toLocaleString('en-US');
    },
    price(n) {
      if (n < 1) return n.toFixed(3);
      if (n < 100) return n.toFixed(2);
      return Math.round(n).toLocaleString('en-US');
    },
    mins(sec) {
      const m = Math.round(sec / 60);
      return m === 1 ? 'دقيقة' : m === 2 ? 'دقيقتين' : m + ' دقائق';
    },
    time(sec) {
      sec = Math.max(0, Math.floor(sec));
      const m = Math.floor(sec / 60), s = sec % 60;
      return m + ':' + String(s).padStart(2, '0');
    },
    clock(sec) {
      sec = Math.max(0, Math.floor(sec));
      const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
      return h > 0 ? h + ' س ' + m + ' د' : (m > 0 ? m + ' د ' + s + ' ث' : s + ' ث');
    }
  };
  function trimZeros(s) {
    return s.indexOf('.') >= 0 ? s.replace(/\.?0+$/, '') : s;
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function gauss() {
    let u = 0, v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  function todayKey() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  const Game = {
    S: null,
    listeners: {},
    on(evt, fn) { (this.listeners[evt] = this.listeners[evt] || []).push(fn); },
    emit(evt, data) { (this.listeners[evt] || []).forEach(fn => fn(data)); },

    /* ---------- الحالة ---------- */
    fresh() {
      const S = {
        v: 1,
        cash: 30,
        gold: 0,
        projects: {},
        clickTier: 0,
        skills: {},
        holdings: {},      // assets units
        shares: {},        // stock shares
        prices: {},
        history: {},
        hype: 0,
        boostUntil: 0,
        boostMult: 1,
        stage: 0,
        quests: { date: todayKey(), progress: {}, claimed: {} },
        loans: [],
        loanLockUntil: 0,
        credit: 100,
        policies: {},
        taxAt: Date.now() + 90000,
        stats: { taps: 0, trades: 0, repaid: 0, earned: 0, tapsTotal: 0 },
        sound: true,
        startedAt: Date.now(),
        lastSeen: Date.now(),
        news: [],
        newsAt: Date.now() + 45000,
        boot: 0
      };
      GD.projects.forEach(p => { S.projects[p.id] = 0; });
      GD.skills.forEach(s => { S.skills[s.id] = 0; });
      GD.assets.forEach(a => { S.prices[a.id] = a.price; S.holdings[a.id] = 0; S.history[a.id] = []; });
      GD.stocks.forEach(st => { S.prices[st.code] = st.price; S.shares[st.code] = 0; S.history[st.code] = []; });
      GD.policies.forEach(p => { S.policies[p.id] = { until: 0, cd: 0 }; });
      GD.quests.forEach(q => { S.quests.progress[q.id] = 0; });
      return S;
    },

    init() {
      this.S = this.load() || this.fresh();
      this.migrate();
      this.offline = this.applyOffline();
      this.syncQuestDate();
      this.lastTick = Date.now();
      this.lastPriceTick = 0;
      this.lastDividend = Date.now();
      setInterval(() => this.tick(), 200);
      setInterval(() => this.save(), 4000);
      window.addEventListener('beforeunload', () => this.save());
      document.addEventListener('visibilitychange', () => { if (document.hidden) this.save(); });
      return this.offline;
    },

    migrate() {
      const S = this.S;
      GD.projects.forEach(p => { if (S.projects[p.id] === undefined) S.projects[p.id] = 0; });
      GD.skills.forEach(s => { if (S.skills[s.id] === undefined) S.skills[s.id] = 0; });
      GD.assets.forEach(a => {
        if (S.holdings[a.id] === undefined) S.holdings[a.id] = 0;
        if (S.prices[a.id] === undefined) S.prices[a.id] = a.price;
        if (!S.history[a.id]) S.history[a.id] = [];
      });
      GD.stocks.forEach(st => {
        if (S.shares[st.code] === undefined) S.shares[st.code] = 0;
        if (S.prices[st.code] === undefined) S.prices[st.code] = st.price;
        if (!S.history[st.code]) S.history[st.code] = [];
      });
      GD.policies.forEach(p => { if (!S.policies[p.id]) S.policies[p.id] = { until: 0, cd: 0 }; });
      S.stats = Object.assign({ taps: 0, trades: 0, repaid: 0, earned: 0, tapsTotal: 0 }, S.stats || {});
      S.loans = S.loans || [];
      S.news = S.news || [];
      S.hype = S.hype || 0;
      S.boostUntil = S.boostUntil || 0;
      S.boostMult = S.boostMult || 1;
      S.taxAt = S.taxAt || Date.now() + 90000;
      S.newsAt = S.newsAt || Date.now() + 45000;
      S.credit = S.credit === undefined ? 100 : S.credit;
      S.sound = S.sound !== false;
    },

    save() {
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.S)); } catch (e) { /* ignore */ }
    },
    load() {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return null;
        const S = JSON.parse(raw);
        if (!S || S.v !== 1) return null;
        return S;
      } catch (e) { return null; }
    },
    reset() {
      localStorage.removeItem(SAVE_KEY);
      this.S = this.fresh();
      this.emit('reset');
    },

    applyOffline() {
      const S = this.S;
      const now = Date.now();
      const away = Math.max(0, (now - (S.lastSeen || now)) / 1000);
      S.lastSeen = now;
      if (away < 120) return null;
      const cap = 8 * 3600;
      const secs = Math.min(away, cap);
      const inc = this.incomePerSec() * 0.4 * secs;
      if (inc <= 0) return null;
      S.cash += inc;
      S.stats.earned += inc;
      return { secs: secs, amount: inc, capped: away > cap };
    },

    /* ---------- حسابات ---------- */
    projectCount() {
      let n = 0;
      for (const p of GD.projects) n += this.S.projects[p.id] || 0;
      return n;
    },
    projectValue() {
      let v = 0;
      for (const p of GD.projects) {
        const c = this.S.projects[p.id] || 0;
        if (!c) continue;
        v += this.projectCost(p.id, c) * 0.55;
      }
      return v;
    },
    stockValue() {
      let v = 0;
      for (const st of GD.stocks) v += (this.S.shares[st.code] || 0) * this.S.prices[st.code];
      return v;
    },
    assetValue() {
      let v = 0;
      for (const a of GD.assets) v += (this.S.holdings[a.id] || 0) * this.S.prices[a.id];
      return v;
    },
    netWorth() {
      return this.S.cash + this.goldValue() + this.stockValue() + this.assetValue() + this.projectValue();
    },
    goldValue() { return this.S.gold * this.S.prices.gold; },

    incomePerSec() {
      let base = 0;
      for (const p of GD.projects) {
        const c = this.S.projects[p.id] || 0;
        if (!c) continue;
        const milestones = Math.floor(c / GD.milestoneEvery);
        base += c * p.income * (1 + milestones * GD.milestoneBonus);
      }
      let mult = 1;
      if (this.policyActive('pol_trade')) mult *= 1.4;
      if (this.boostActive()) mult *= this.S.boostMult;
      return base * mult;
    },
    dividendPerSec() {
      let d = 0;
      for (const st of GD.stocks) {
        const sh = this.S.shares[st.code] || 0;
        if (sh) d += sh * this.S.prices[st.code] * st.div;
      }
      return d;
    },
    totalPerSec() { return this.incomePerSec() + this.dividendPerSec(); },

    clickMult() { return GD.clickTiers[this.S.clickTier].mult; },
    tapValue() {
      const base = 1 + this.projectCount() * 0.6;
      let v = base * this.clickMult();
      if (this.boostActive()) v *= this.S.boostMult;
      if (this.policyActive('pol_trade')) v *= 1.2;
      return v;
    },
    boostActive() { return Date.now() < this.S.boostUntil; },
    policyActive(id) { return Date.now() < (this.S.policies[id] || {}).until; },

    commission() {
      const lvl = this.S.skills.s_broker || 0;
      return lvl ? GD.skills[3].levels[lvl - 1].value : 0.01;
    },

    projectCost(id, n) {
      const p = GD.projects.find(x => x.id === id);
      const owned = n === undefined ? (this.S.projects[id] || 0) : n;
      return Math.ceil(p.cost * Math.pow(GD.projectGrowth, owned));
    },
    projectBulkCost(id, qty) {
      let total = 0;
      const owned = this.S.projects[id] || 0;
      for (let i = 0; i < qty; i++) total += Math.ceil(GD.projects.find(x => x.id === id).cost * Math.pow(GD.projectGrowth, owned + i));
      return total;
    },
    projectUnlocked(idx) {
      if (idx === 0) return true;
      const prev = GD.projects[idx - 1];
      return (this.S.projects[prev.id] || 0) >= 2;
    },

    /* ---------- أفعال ---------- */
    tap(isAuto) {
      const S = this.S;
      const v = this.tapValue() * (isAuto ? 0.35 : 1);
      S.cash += v;
      S.stats.earned += v;
      S.stats.taps += 1;
      S.stats.tapsTotal += 1;
      this.questProgress('q_tap', isAuto ? 0 : 1);
      if (!this.boostActive()) {
        S.hype = clamp(S.hype + (isAuto ? 0.7 : 2.2), 0, 100);
        if (S.hype >= 100) {
          S.hype = 0;
          S.boostUntil = Date.now() + 15000;
          S.boostMult = 3;
          this.emit('toast', { type: 'good', text: '🔥 حماس السوق! ×3 لمدة ١٥ ثانية' });
          this.emit('sound', 'boost');
        }
      }
      return v;
    },

    goldenChance() {
      const lvl = this.S.skills.s_luck || 0;
      return (lvl ? GD.skills[1].levels[lvl - 1].value : 1.2) / 100;
    },
    goldenReward() {
      const inst = Math.max(this.tapValue() * 90, this.incomePerSec() * 60, 60);
      if (Math.random() < 0.55) {
        return { type: 'cash', amount: inst, text: 'صندوق ذهبي! +' + Fmt.num(inst) + ' دينار' };
      }
      this.S.boostUntil = Date.now() + 22000;
      this.S.boostMult = 7;
      return { type: 'boost', mult: 7, text: 'صندوق ذهبي! ×7 لمدة ٢٢ ثانية' };
    },

    buyProject(id, qty) {
      const S = this.S;
      const p = GD.projects.find(x => x.id === id);
      if (!p) return false;
      const idx = GD.projects.indexOf(p);
      if (!this.projectUnlocked(idx)) return false;
      let n = qty;
      if (n === 'max') {
        n = 0;
        let cost = 0;
        while (n < 500) {
          const c = this.projectCost(id, (S.projects[id] || 0) + n);
          if (cost + c > S.cash) break;
          cost += c; n++;
        }
        if (n === 0) return false;
        S.cash -= cost;
        S.projects[id] += n;
        this.questProgress('q_buy', n);
        this.emit('toast', { type: 'good', text: 'اتفتح ' + n + ' × ' + p.name });
        return true;
      }
      const cost = this.projectBulkCost(id, n);
      if (S.cash < cost) return false;
      S.cash -= cost;
      S.projects[id] += n;
      this.questProgress('q_buy', n);
      this.emit('sound', 'buy');
      return true;
    },

    upgradeClick() {
      const S = this.S;
      const next = GD.clickTiers[S.clickTier + 1];
      if (!next || S.cash < next.cost) return false;
      S.cash -= next.cost;
      S.clickTier += 1;
      this.emit('toast', { type: 'good', text: 'قوة الضغطة بقت ×' + next.mult + ' — ' + next.name });
      this.emit('sound', 'buy');
      return true;
    },

    skillLevel(id) { return this.S.skills[id] || 0; },
    skillNext(id) {
      const s = GD.skills.find(x => x.id === id);
      const lvl = this.skillLevel(id);
      return lvl >= 3 ? null : s.levels[lvl];
    },
    buySkill(id) {
      const nx = this.skillNext(id);
      if (!nx || this.S.cash < nx.cost) return false;
      this.S.cash -= nx.cost;
      this.S.skills[id] = this.skillLevel(id) + 1;
      this.emit('toast', { type: 'good', text: 'اتعلمت: ' + GD.skills.find(x => x.id === id).name });
      this.emit('sound', 'buy');
      return true;
    },

    trade(kind, id, side, qty) {
      const S = this.S;
      const price = kind === 'asset' ? S.prices[id] : S.prices[id];
      const comm = this.commission();
      if (side === 'buy') {
        const unitCost = price * (1 + comm);
        let n = qty === 'max' ? Math.floor(S.cash / unitCost) : qty;
        if (n <= 0) return false;
        const total = n * unitCost;
        if (total > S.cash) return false;
        S.cash -= total;
        if (kind === 'asset') S.holdings[id] = (S.holdings[id] || 0) + n;
        else S.shares[id] = (S.shares[id] || 0) + n;
        this.afterTrade();
        return true;
      } else {
        const have = kind === 'asset' ? (S.holdings[id] || 0) : (S.shares[id] || 0);
        let n = qty === 'max' ? have : qty;
        if (n <= 0 || n > have) return false;
        const total = n * price * (1 - comm);
        S.cash += total;
        if (kind === 'asset') S.holdings[id] -= n;
        else S.shares[id] -= n;
        this.afterTrade();
        return true;
      }
    },
    afterTrade() {
      this.S.stats.trades += 1;
      this.questProgress('q_trade', 1);
      const held = GD.stocks.filter(st => (this.S.shares[st.code] || 0) > 0).length;
      this.S.quests.progress.q_hold = held;
      this.emit('sound', 'trade');
    },

    loanOffers() {
      const nw = Math.max(this.netWorth(), 1200);
      const credit = this.S.credit / 100;
      const offs = [
        { key: 'L1', name: 'سلفة صغيرة', amount: Math.max(2500, nw * 0.18), rate: 0.22, term: 240, emoji: '🧾' },
        { key: 'L2', name: 'قرض متوسط', amount: Math.max(15000, nw * 0.45), rate: 0.38, term: 360, emoji: '📄' },
        { key: 'L3', name: 'قرض كبير', amount: Math.max(90000, nw * 1.0), rate: 0.6, term: 480, emoji: '📑' }
      ];
      offs.forEach(o => {
        o.amount = Math.round(o.amount * (0.6 + credit * 0.4));
        if (this.policyActive('pol_shield')) o.rate *= 0.5;
      });
      return offs;
    },
    takeLoan(offer) {
      const S = this.S;
      if (Date.now() < S.loanLockUntil) return false;
      if (S.loans.length >= 3) { this.emit('toast', { type: 'bad', text: 'عندك ٣ قروض شغالة — سدد واحد الأول' }); return false; }
      S.cash += offer.amount;
      S.loans.push({
        id: 'loan_' + Date.now() + '_' + Math.floor(Math.random() * 999),
        amount: offer.amount, rate: offer.rate, term: offer.term,
        dueAt: Date.now() + offer.term * 1000, name: offer.name
      });
      this.emit('toast', { type: 'good', text: 'استلمت ' + Fmt.num(offer.amount) + ' دينار — سددها في ' + Fmt.clock(offer.term) });
      this.emit('sound', 'buy');
      return true;
    },
    loanDue(l) { return l.amount * (1 + l.rate); },
    repayLoan(id) {
      const S = this.S;
      const l = S.loans.find(x => x.id === id);
      if (!l) return false;
      const due = this.loanDue(l);
      if (S.cash < due) { this.emit('toast', { type: 'bad', text: 'محتاج ' + Fmt.num(due) + ' دينار للسداد' }); return false; }
      S.cash -= due;
      S.loans = S.loans.filter(x => x.id !== id);
      S.stats.repaid += 1;
      S.credit = clamp(S.credit + 4, 0, 130);
      this.questProgress('q_loan', 1);
      this.emit('toast', { type: 'good', text: 'القرض اتسدد ✅' });
      this.emit('sound', 'buy');
      return true;
    },

    policyCost(p) {
      return Math.max(p.minCost, Math.round(this.netWorth() * p.costPct));
    },
    enactPolicy(id) {
      const p = GD.policies.find(x => x.id === id);
      const st = this.S.policies[id];
      if (Date.now() < st.cd) return false;
      const cost = this.policyCost(p);
      if (this.S.cash < cost) return false;
      this.S.cash -= cost;
      st.until = Date.now() + p.dur * 1000;
      st.cd = Date.now() + p.cd * 1000;
      this.emit('toast', { type: 'good', text: 'اتفعّل: ' + p.name });
      this.emit('sound', 'boost');
      return true;
    },

    /* ---------- مهام ومراحل ---------- */
    syncQuestDate() {
      const q = this.S.quests;
      if (q.date !== todayKey()) {
        q.date = todayKey();
        q.progress = {};
        q.claimed = {};
        GD.quests.forEach(x => { q.progress[x.id] = 0; });
        this.emit('toast', { type: 'info', text: 'مهام اليوم اتجددت ✨' });
      }
      const held = GD.stocks.filter(st => (this.S.shares[st.code] || 0) > 0).length;
      q.progress.q_hold = held;
    },
    questProgress(id, add) {
      const q = this.S.quests;
      q.progress[id] = (q.progress[id] || 0) + add;
    },
    questReward() { return Math.max(1500, Math.round(this.netWorth() * 0.03)); },
    questDone(id) {
      const qd = GD.quests.find(x => x.id === id);
      return (this.S.quests.progress[id] || 0) >= qd.goal;
    },
    claimQuest(id) {
      if (!this.questDone(id) || this.S.quests.claimed[id]) return false;
      const r = this.questReward();
      this.S.cash += r;
      this.S.quests.claimed[id] = true;
      this.emit('toast', { type: 'good', text: 'مهمة مكتملة: +' + Fmt.num(r) + ' دينار' });
      this.emit('sound', 'buy');
      return true;
    },
    checkStage() {
      const S = this.S;
      const nw = this.netWorth();
      while (S.stage + 1 < GD.stages.length && nw >= GD.stages[S.stage + 1].at) {
        S.stage += 1;
        const reward = Math.max(500, GD.stages[S.stage].at * 0.25);
        S.cash += reward;
        this.emit('toast', { type: 'good', text: 'مرحلة جديدة: ' + GD.stages[S.stage].name + ' (+' + Fmt.num(reward) + ')' });
        this.emit('sound', 'boost');
      }
    },

    /* ---------- الدورة ---------- */
    tick() {
      const S = this.S, now = Date.now();
      const dt = Math.min(1, (now - this.lastTick) / 1000);
      this.lastTick = now;
      if (dt <= 0) return;

      // دخل المشاريع
      const inc = this.incomePerSec() * dt;
      if (inc) { S.cash += inc; S.stats.earned += inc; }

      // المساعد الآلي
      const auto = S.skills.s_auto || 0;
      if (auto) {
        const n = GD.skills[0].levels[auto - 1].value;
        for (let i = 0; i < n; i++) this.tap(true);
      }

      // الحماس
      if (!this.boostActive() && S.hype > 0) {
        const lvl = S.skills.s_hype || 0;
        const decay = (lvl ? GD.skills[2].levels[lvl - 1].value : 1) * 2.0;
        S.hype = clamp(S.hype - decay * dt, 0, 100);
      }

      // الأسعار كل ثانية
      if (now - this.lastPriceTick >= 1000) {
        this.lastPriceTick = now;
        this.tickPrices();
        const div = this.dividendPerSec();
        if (div) { S.cash += div; S.stats.earned += div; }
      }

      // أخبار
      if (now > S.newsAt) {
        S.newsAt = now + 40000 + Math.random() * 50000;
        this.spawnNews();
      }

      // ضريبة
      if (now > S.taxAt) {
        S.taxAt = now + 90000;
        this.applyTax();
      }

      // قروض متأخرة
      S.loans.forEach(l => {
        if (!l.penalized && now > l.dueAt) {
          l.penalized = true;
          this.loanPenalty(l);
        }
      });

      // مراحل
      if (now % 1000 < 220) this.checkStage();
      this.S.lastSeen = now;
    },

    tickPrices() {
      const S = this.S;
      for (const a of GD.assets) {
        const p = S.prices[a.id];
        let next = p * (1 + a.drift + a.vol * gauss());
        next = Math.max(a.price * 0.35, Math.min(a.price * 4.5, next));
        S.prices[a.id] = next;
        pushHist(S.history[a.id], next);
      }
      for (const st of GD.stocks) {
        const p = S.prices[st.code];
        let next = p * (1 + st.drift + st.vol * gauss());
        next = Math.max(st.price * 0.18, Math.min(st.price * 8, next));
        S.prices[st.code] = next;
        pushHist(S.history[st.code], next);
      }
      this.emit('prices');
    },

    spawnNews() {
      const S = this.S;
      const item = GD.news[Math.floor(Math.random() * GD.news.length)];
      let affected = [];
      if (item.scope === 'all') {
        GD.stocks.forEach(st => { S.prices[st.code] *= (1 + item.pct + gauss() * 0.004); affected.push(st.code); });
        S.prices.gold *= (1 + item.pct * 0.35);
      } else if (item.scope === 'gold') {
        S.prices.gold *= (1 + item.pct);
        affected.push('gold');
      } else if (item.scope === 'sector') {
        GD.stocks.filter(st => st.sector === item.sector).forEach(st => {
          S.prices[st.code] *= (1 + item.pct + gauss() * 0.004);
          affected.push(st.code);
        });
      }
      S.news.unshift({ text: item.text, pct: item.pct, at: Date.now(), scope: item.scope, sector: item.sector || null });
      S.news = S.news.slice(0, 12);
      this.emit('news', S.news[0]);
    },

    applyTax() {
      const S = this.S;
      const cash = S.cash;
      if (cash < 100000) return;
      let rate = cash < 1e6 ? 0.012 : cash < 1e7 ? 0.02 : cash < 1e8 ? 0.032 : 0.045;
      if (this.policyActive('pol_tax')) rate *= 0.4;
      const invested = this.stockValue() + this.projectValue() + this.assetValue();
      const nw = Math.max(this.netWorth(), 1);
      const shield = invested / nw >= 0.5;
      if (shield) rate *= 0.65;
      const amount = cash * rate;
      S.cash -= amount;
      this.emit('toast', { type: 'tax', text: 'ضريبة السوق: −' + Fmt.num(amount) + ' دينار' + (shield ? ' (حماية الاستثمار −٣٥٪)' : '') });
      this.emit('sound', 'tax');
    },

    loanPenalty(l) {
      const S = this.S;
      let seized = 0;
      if (!this.policyActive('pol_shield')) {
        seized = S.cash * 0.2;
        S.cash -= seized;
      }
      S.credit = clamp(S.credit - 18, 0, 130);
      S.loans = S.loans.filter(x => x.id !== l.id);
      S.loanLockUntil = Date.now() + 60000;
      this.emit('toast', {
        type: 'bad',
        text: 'قرض متأخر! ' + (seized ? 'اتحجز ' + Fmt.num(seized) + ' دينار، ' : '') + 'تقييمك نزل'
      });
      this.emit('sound', 'bad');
    }
  };

  function pushHist(arr, v) {
    arr.push(v);
    if (arr.length > 80) arr.shift();
  }

  window.Fmt = Fmt;
  window.Game = Game;
})();
