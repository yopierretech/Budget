'use strict';
(function () {
  /* ---------- כלים ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const pad = (n) => String(n).padStart(2, '0');
  const mkey = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1);
  const today = new Date();
  const todayStr = mkey(today) + '-' + pad(today.getDate());
  const curMonth = mkey(today);
  const nf = new Intl.NumberFormat('he-IL', { style: 'currency', currency: 'ILS', maximumFractionDigits: 0 });
  const fmt = (n) => nf.format(Math.round(n || 0));
  const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sum = (l) => l.reduce((a, e) => a + e.amount, 0);
  const addMonths = (m, k) => { const p = m.split('-'); return mkey(new Date(+p[0], +p[1] - 1 + k, 1)); };
  const monthLabel = (m) => { const p = m.split('-'); return new Date(+p[0], +p[1] - 1, 1).toLocaleDateString('he-IL', { month: 'long', year: 'numeric' }); };
  const monthShort = (m) => { const p = m.split('-'); return new Date(+p[0], +p[1] - 1, 1).toLocaleDateString('he-IL', { month: 'short' }); };
  const monthsBetween = (a, b) => { const x = a.split('-'), y = b.split('-'); return (+y[0] - +x[0]) * 12 + (+y[1] - +x[1]); };
  const span = (n) => {
    const y = Math.floor(n / 12), m = n % 12, p = [];
    if (y) p.push(y === 1 ? 'שנה' : y + ' שנים');
    if (m) p.push(m === 1 ? 'חודש' : m + ' חודשים');
    return p.join(' ו-') || 'פחות מחודש';
  };
  const applies = (e, m) => { const em = e.month || String(e.date).slice(0, 7); return em === m || (e.rec && em < m); };

  /* ---------- אייקונים וקטגוריות ---------- */
  const ICON = {
    home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    cart: '<path d="M3 4h2l2.2 11h10.4l2-8H6.2"/><circle cx="9" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/>',
    car: '<path d="M4 17v-5l2-5h12l2 5v5z"/><circle cx="8" cy="17" r="1.4"/><circle cx="16" cy="17" r="1.4"/><path d="M4 12h16"/>',
    bolt: '<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>',
    book: '<path d="M5 5a2 2 0 0 1 2-2h12v16H7a2 2 0 0 0-2 2z"/><path d="M9 7h6"/>',
    play: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5l5 3.5-5 3.5z"/>',
    bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8a3 3 0 0 1 6 0"/>',
    dots: '<circle cx="6" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18" cy="12" r="1.3"/>',
    down: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8.5 12.5L12 16l3.5-3.5"/>',
    up: '<circle cx="12" cy="12" r="9"/><path d="M12 16V8M8.5 11.5L12 8l3.5 3.5"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    next: '<path d="M15 6l-6 6 6 6"/>',
    prev: '<path d="M9 6l6 6-6 6"/>',
    logout: '<path d="M9 4H5v16h4"/><path d="M16 8l4 4-4 4M20 12H9"/>',
    download: '<path d="M12 4v11M7.5 11L12 15.5 16.5 11"/><path d="M5 19h14"/>',
    upload: '<path d="M12 16V5M7.5 9L12 4.5 16.5 9"/><path d="M5 19h14"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    wallet: '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18"/><circle cx="16.5" cy="14.5" r="1"/>'
  };
  const svg = (n, cls) => '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[n] + '</svg>';
  const CATS = [
    ['מגורים', 'home', '#0F8C7A'], ['מזון', 'cart', '#E07B39'], ['תחבורה', 'car', '#3B82C4'],
    ['חשבונות', 'bolt', '#C9A227'], ['בריאות', 'heart', '#D9534F'], ['חינוך', 'book', '#7A5BC4'],
    ['בילויים', 'play', '#D6609B'], ['קניות', 'bag', '#5B8C3A'], ['אחר', 'dots', '#6F8486']
  ];
  const catMeta = (n) => CATS.find((c) => c[0] === n) || CATS[8];

  /* ---------- מצב ---------- */
  let user = null, cfg = { invite: false, signup: true };
  let S = null, rev = 0;
  let V = { tab: 'home', month: curMonth };
  let A = { mode: 'login', busy: false, err: '', username: '', invite: '' };
  let fatal = '';
  let net = 'saved', saveT = null, saving = false, dirty = false, retryT = null;

  const arr = (v) => (Array.isArray(v) ? v : []);
  const clean = (l, f) => arr(l).filter((x) => x && typeof x === 'object' && f(x));
  function normalize(d) {
    d = d && typeof d === 'object' ? d : {};
    return {
      buffer: Math.max(0, Number(d.buffer) || 0),
      income: clean(d.income, (x) => Number(x.amount) > 0).map((x) => ({ id: String(x.id || uid()), name: String(x.name || 'הכנסה'), amount: Number(x.amount), month: String(x.month || curMonth), rec: !!x.rec })),
      expenses: clean(d.expenses, (x) => Number(x.amount) > 0).map((x) => ({ id: String(x.id || uid()), desc: String(x.desc || 'הוצאה'), cat: String(x.cat || 'אחר'), amount: Number(x.amount), date: String(x.date || todayStr), rec: !!x.rec })),
      goals: clean(d.goals, (x) => Number(x.target) > 0).map((x) => ({ id: String(x.id || uid()), name: String(x.name || 'יעד'), target: Number(x.target), saved: Math.max(0, Number(x.saved) || 0), monthly: Math.max(0, Number(x.monthly) || 0), deadline: String(x.deadline || '') }))
    };
  }
  const goalMonthly = (g) => { const r = g.target - g.saved; return r > 0 ? Math.min(g.monthly || 0, r) : 0; };
  function calc() {
    const M = V.month;
    const inc = S.income.filter((e) => applies(e, M));
    const exp = S.expenses.filter((e) => applies(e, M));
    const tI = sum(inc), tE = sum(exp);
    const tG = S.goals.reduce((a, g) => a + goalMonthly(g), 0);
    const save = S.buffer + tG;
    return { inc, exp, tI, tE, tG, save, avail: tI - tE - save };
  }
  const monthTotals = (m) => ({ i: sum(S.income.filter((e) => applies(e, m))), e: sum(S.expenses.filter((e) => applies(e, m))) });

  /* ---------- רשת ושמירה ---------- */
  async function api(path, method, body) {
    const r = await fetch(path, {
      method: method || 'GET',
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
      credentials: 'same-origin'
    });
    let j = null;
    try { j = await r.json(); } catch (e) { /* ללא גוף */ }
    if (!r.ok) { const err = new Error((j && j.error) || 'שגיאה'); err.status = r.status; err.body = j; throw err; }
    return j;
  }
  function setNet(s) {
    net = s;
    const el = $('#net');
    if (!el) return;
    el.textContent = s === 'saving' ? 'שומר…' : s === 'error' ? 'אין חיבור, ננסה שוב' : 'נשמר בחשבון שלך';
    el.classList.toggle('err', s === 'error');
  }
  function touch() {
    dirty = true; setNet('saving');
    clearTimeout(saveT); saveT = setTimeout(flush, 500);
  }
  async function flush() {
    if (saving || !dirty || !user) return;
    saving = true; dirty = false;
    try {
      const r = await api('/api/data', 'PUT', { rev, data: S });
      rev = r.rev;
      setNet(dirty ? 'saving' : 'saved');
    } catch (e) {
      if (e.status === 409 && e.body) {
        S = normalize(e.body.data); rev = e.body.rev; dirty = false;
        render(); toast('הנתונים עודכנו ממכשיר אחר. נטענה הגרסה האחרונה.');
      } else if (e.status === 401) {
        user = null; S = null; A.err = 'ההתחברות פגה. התחבר שוב.'; render();
      } else {
        dirty = true; setNet('error');
        clearTimeout(retryT); retryT = setTimeout(flush, 6000);
      }
    }
    saving = false;
    if (dirty && net !== 'error') flush();
  }
  async function loadData() { const r = await api('/api/data'); rev = r.rev; S = normalize(r.data); }
  function commit() { touch(); render(); }

  let toastT = null;
  function toast(t) {
    const el = $('#toast'); el.textContent = t; el.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 3200);
  }

  /* ---------- מסך כניסה ---------- */
  function authHtml() {
    const reg = A.mode === 'register';
    return '<div class="auth"><div class="auth-card">'
      + '<img src="/icon.svg" alt="">'
      + '<div><h1>התקציב שלי</h1><p class="muted">הכנסות, הוצאות וחיסכון במקום אחד. הנתונים נשמרים בחשבון שלך ונגישים מכל מכשיר.</p></div>'
      + (cfg.signup ? '<div class="seg" role="tablist"><button type="button" role="tab" data-act="auth-mode" data-v="login" aria-selected="' + !reg + '">כניסה</button><button type="button" role="tab" data-act="auth-mode" data-v="register" aria-selected="' + reg + '">חשבון חדש</button></div>' : '')
      + '<form data-form="auth" novalidate>'
      + '<label class="fld"><span>שם משתמש</span><input name="username" value="' + esc(A.username) + '" autocomplete="username" autocapitalize="none" spellcheck="false" required></label>'
      + '<label class="fld"><span>סיסמה' + (reg ? ' (לפחות 6 תווים)' : '') + '</span><input name="password" type="password" autocomplete="' + (reg ? 'new-password' : 'current-password') + '" required></label>'
      + (reg && cfg.invite ? '<label class="fld"><span>קוד הזמנה</span><input name="invite" value="' + esc(A.invite) + '" autocomplete="off" required></label>' : '')
      + (A.err ? '<p class="err" role="alert">' + esc(A.err) + '</p>' : '')
      + '<button class="btn primary wide" type="submit"' + (A.busy ? ' disabled' : '') + '>' + (A.busy ? 'רגע…' : reg ? 'יצירת חשבון' : 'כניסה') + '</button>'
      + '</form></div></div>';
  }

  /* ---------- מבנה האפליקציה ---------- */
  const TABS = [['home', 'בית', 'home'], ['exp', 'הוצאות', 'down'], ['inc', 'הכנסות', 'up'], ['sav', 'חיסכון', 'target']];
  const TITLES = { home: 'בית', exp: 'הוצאות', inc: 'הכנסות', sav: 'חיסכון' };
  const FABS = { exp: ['add-exp', 'הוצאה חדשה'], inc: ['add-inc', 'הכנסה חדשה'], sav: ['add-goal', 'יעד חדש'] };

  function render() {
    const root = $('#app');
    if (fatal) { root.innerHTML = '<div class="auth"><div class="auth-card"><h1>משהו השתבש</h1><p class="err">' + esc(fatal) + '</p><button class="btn primary wide" data-act="retry">נסה שוב</button></div></div>'; return; }
    if (!user) { root.innerHTML = authHtml(); return; }
    if (!S) { root.innerHTML = '<p class="boot">טוען…</p>'; return; }
    const c = calc();
    const navHtml = TABS.map((t) => '<button class="nav-i" data-act="tab" data-v="' + t[0] + '"' + (V.tab === t[0] ? ' aria-current="page"' : '') + '><span class="pill">' + svg(t[2]) + '</span><span>' + t[1] + '</span></button>').join('');
    const init = esc(user.name.charAt(0).toUpperCase());
    let body = '';
    if (V.tab === 'home') body = viewHome(c);
    if (V.tab === 'exp') body = viewExp(c);
    if (V.tab === 'inc') body = viewInc(c);
    if (V.tab === 'sav') body = viewSav();
    const showMonth = V.tab !== 'sav';
    const fab = FABS[V.tab];
    root.innerHTML = '<div class="shell">'
      + '<aside class="rail"><div class="logo"><img src="/icon.svg" alt="">התקציב שלי</div>' + navHtml
      + '<button class="who" data-act="settings"><span class="avatar" aria-hidden="true">' + init + '</span><span><strong>' + esc(user.name) + '</strong><small>הגדרות וגיבוי</small></span></button></aside>'
      + '<main class="main"><header class="appbar"><div><h1>' + TITLES[V.tab] + '</h1><span class="net" id="net"></span></div><div class="bar-end">'
      + (showMonth ? '<div class="month"><button data-act="mprev" aria-label="חודש קודם">' + svg('prev') + '</button><span>' + esc(monthLabel(V.month)) + '</span><button data-act="mnext" aria-label="חודש הבא">' + svg('next') + '</button></div>' : '')
      + '<button class="avatar" data-act="settings" aria-label="הגדרות">' + init + '</button></div></header>'
      + body + '</main>'
      + '<nav class="tabbar" aria-label="ניווט ראשי">' + navHtml + '</nav>'
      + (fab ? '<button class="fab" data-act="' + fab[0] + '">' + svg('plus') + fab[1] + '</button>' : '')
      + '</div>';
    setNet(net);
  }

  /* ---------- בית ---------- */
  function donut(rows, total) {
    let acc = 0, segs = '';
    rows.forEach((r) => {
      const p = r[1] / total * 100, len = Math.max(0, p - (rows.length > 1 ? 0.8 : 0));
      segs += '<circle cx="21" cy="21" r="15.915" fill="none" stroke="' + catMeta(r[0])[2] + '" stroke-width="5" stroke-dasharray="' + len.toFixed(2) + ' ' + (100 - len).toFixed(2) + '" stroke-dashoffset="' + (25 - acc).toFixed(2) + '"/>';
      acc += p;
    });
    return '<svg viewBox="0 0 42 42" class="donut" role="img" aria-label="התפלגות ההוצאות לפי קטגוריה">' + segs
      + '<text x="21" y="20" class="d1">סה״כ</text><text x="21" y="25" class="d2">' + esc(fmt(total)) + '</text></svg>';
  }
  function viewHome(c) {
    const hasAny = S.income.length || S.expenses.length || S.goals.length;
    const spentPct = c.tI > 0 ? Math.min(100, c.tE / c.tI * 100) : (c.tE > 0 ? 100 : 0);
    let h = '<div class="stack">';
    h += '<section class="hero"><span class="hero-lbl">יתרה פנויה ב' + esc(monthLabel(V.month)) + '</span>'
      + '<strong class="hero-num' + (c.avail < 0 ? ' neg' : '') + '">' + fmt(c.avail) + '</strong>'
      + '<div class="meter" role="img" aria-label="' + Math.round(spentPct) + ' אחוז מההכנסות הלכו להוצאות"><span style="width:' + spentPct.toFixed(1) + '%"></span></div>'
      + '<p class="hero-sub">' + (c.tI > 0 ? Math.round(c.tE / c.tI * 100) + '% מההכנסות הלכו להוצאות' : 'עוד לא נרשמו הכנסות החודש') + '</p>'
      + '<dl class="chips"><div><dt>הכנסות</dt><dd class="num">' + fmt(c.tI) + '</dd></div><div><dt>הוצאות</dt><dd class="num">' + fmt(c.tE) + '</dd></div><div><dt>חיסכון</dt><dd class="num">' + fmt(c.save) + '</dd></div></dl></section>';
    h += '<div class="quick"><button class="qbtn" data-act="add-exp">' + svg('down') + 'הוצאה חדשה</button><button class="qbtn" data-act="add-inc">' + svg('up') + 'הכנסה חדשה</button></div>';
    if (!hasAny) {
      h += '<section class="card empty"><div class="big-ic">' + svg('wallet') + '</div><b>מתחילים</b>רשום את ההכנסה החודשית הראשונה, ואחר כך הוצאות. היתרה הפנויה תתעדכן מיד.<br><button class="btn primary" data-act="add-inc">הוסף הכנסה</button></section>';
    } else {
      h += '<section class="card"><h2>הוצאות לפי קטגוריה</h2>';
      if (!c.exp.length) h += '<p class="empty" style="padding:8px">אין הוצאות ב' + esc(monthLabel(V.month)) + '.</p>';
      else {
        const by = {}; c.exp.forEach((e) => { by[e.cat] = (by[e.cat] || 0) + e.amount; });
        const rows = Object.keys(by).map((k) => [k, by[k]]).sort((a, b) => b[1] - a[1]);
        h += '<div class="donut-row">' + donut(rows, c.tE) + '<ul class="legend">'
          + rows.map((r) => '<li><i style="background:' + catMeta(r[0])[2] + '"></i><span class="nm">' + esc(r[0]) + '</span><span class="num">' + fmt(r[1]) + '</span><span class="pc">' + Math.round(r[1] / c.tE * 100) + '%</span></li>').join('') + '</ul></div>';
      }
      h += '</section>';
      const ms = []; for (let k = -5; k <= 0; k++) ms.push(addMonths(V.month, k));
      const tots = ms.map(monthTotals), mx = Math.max.apply(null, tots.map((t) => Math.max(t.i, t.e)).concat([1]));
      h += '<section class="card"><h2>6 חודשים אחרונים</h2><div class="months6" role="img" aria-label="הכנסות והוצאות לפי חודש">'
        + ms.map((m, i) => '<div class="mcol' + (i === 5 ? ' cur' : '') + '"><div class="mbars"><i class="b-inc" style="height:' + (tots[i].i / mx * 100).toFixed(1) + '%" title="הכנסות ' + fmt(tots[i].i) + '"></i><i class="b-exp" style="height:' + (tots[i].e / mx * 100).toFixed(1) + '%" title="הוצאות ' + fmt(tots[i].e) + '"></i></div><span>' + esc(monthShort(m)) + '</span></div>').join('')
        + '</div><div class="key"><span><i style="background:var(--brand)"></i>הכנסות</span><span><i style="background:#E07B39"></i>הוצאות</span></div></section>';
      if (c.exp.length) {
        const recent = c.exp.slice().sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 5);
        h += '<section class="card"><h2>הוצאות אחרונות <button class="link" data-act="tab" data-v="exp">הכול</button></h2><ul class="list">' + recent.map(expRow).join('') + '</ul></section>';
      }
    }
    return h + '</div>';
  }

  /* ---------- הוצאות והכנסות ---------- */
  function expRow(e) {
    const m = catMeta(e.cat), d = new Date(e.date + 'T00:00:00').toLocaleDateString('he-IL', { day: 'numeric', month: 'short' });
    return '<li><button class="row" data-act="edit-exp" data-id="' + esc(e.id) + '"><span class="badge" style="background:' + m[2] + '">' + svg(m[1]) + '</span>'
      + '<span class="tx"><b>' + esc(e.desc) + (e.rec ? '<span class="tag">קבועה</span>' : '') + '</b><small>' + esc(e.cat) + ' · ' + d + '</small></span><span class="amt num">' + fmt(e.amount) + '</span></button></li>';
  }
  function viewExp(c) {
    let h = '<div class="stack"><section class="card"><div class="total"><span class="lbl">סה״כ הוצאות</span><span class="num">' + fmt(c.tE) + '</span></div>';
    if (!c.exp.length) h += '<div class="empty"><div class="big-ic">' + svg('down') + '</div><b>אין הוצאות ב' + esc(monthLabel(V.month)) + '</b>לחץ על "הוצאה חדשה" כדי להוסיף.</div>';
    else h += '<ul class="list">' + c.exp.slice().sort((a, b) => String(b.date).localeCompare(String(a.date))).map(expRow).join('') + '</ul>';
    return h + '</section></div>';
  }
  function viewInc(c) {
    let h = '<div class="stack"><section class="card"><div class="total"><span class="lbl">סה״כ הכנסות</span><span class="num pos">' + fmt(c.tI) + '</span></div>';
    if (!c.inc.length) h += '<div class="empty"><div class="big-ic">' + svg('up') + '</div><b>אין הכנסות ב' + esc(monthLabel(V.month)) + '</b>לחץ על "הכנסה חדשה" כדי להוסיף.</div>';
    else h += '<ul class="list">' + c.inc.map((e) => '<li><button class="row" data-act="edit-inc" data-id="' + esc(e.id) + '"><span class="badge inc">' + svg('up') + '</span><span class="tx"><b>' + esc(e.name) + (e.rec ? '<span class="tag">חודשית</span>' : '') + '</b><small>' + (e.rec ? 'חוזרת כל חודש' : 'חד פעמית') + '</small></span><span class="amt num pos">' + fmt(e.amount) + '</span></button></li>').join('') + '</ul>';
    return h + '</section></div>';
  }

  /* ---------- חיסכון ---------- */
  function viewSav() {
    const tG = S.goals.reduce((a, g) => a + goalMonthly(g), 0);
    let h = '<div class="stack"><section class="card"><h2>חיסכון חודשי קבוע</h2><div class="setting"><label class="fld"><span>כמה אני חוסך כל חודש (₪)</span><input type="number" id="buf" inputmode="decimal" step="any" min="0" value="' + S.buffer + '"></label></div>'
      + '<p class="muted" style="margin:10px 0 0;font-size:.88rem">סך הכול יורד מהיתרה בכל חודש: <b class="num">' + fmt(S.buffer + tG) + '</b>' + (tG > 0 ? ' (מזה ' + fmt(tG) + ' ליעדים)' : '') + '</p></section>';
    if (!S.goals.length) h += '<section class="card empty"><div class="big-ic">' + svg('target') + '</div><b>עוד אין יעדי חיסכון</b>קבע יעד, למשל קרן חירום או חופשה, וראה מתי תגיע אליו.<br><button class="btn primary" data-act="add-goal">יעד חדש</button></section>';
    S.goals.forEach((g) => {
      const rem = g.target - g.saved, pct = Math.max(0, Math.min(100, g.saved / g.target * 100));
      let note = '';
      if (rem <= 0) note = '<span class="pos">היעד הושג</span>';
      else {
        note = g.monthly > 0 ? 'בהפקדה של ' + fmt(g.monthly) + ' בחודש תגיע ליעד תוך ' + span(Math.ceil(rem / g.monthly)) + ' (' + esc(monthLabel(addMonths(curMonth, Math.ceil(rem / g.monthly)))) + ')' : 'לא הוגדרה הפקדה חודשית';
        if (g.deadline) {
          const left = Math.max(1, monthsBetween(curMonth, g.deadline)), need = rem / left;
          note += '<br>' + (g.monthly + 0.5 >= need ? '<span class="pos">מספיק עד ' + esc(monthLabel(g.deadline)) + '</span>' : '<span class="neg">כדי להספיק עד ' + esc(monthLabel(g.deadline)) + ' צריך להפקיד ' + fmt(need) + ' בחודש</span>');
        }
      }
      h += '<article class="goal"><div class="goal-top"><h3>' + esc(g.name) + '</h3><span class="pct">' + Math.round(pct) + '%</span></div>'
        + '<div class="track" role="img" aria-label="' + Math.round(pct) + ' אחוז מהיעד"><span style="width:' + pct.toFixed(1) + '%"></span></div>'
        + '<div class="meta"><span class="num">' + fmt(g.saved) + '</span><span>מתוך <span class="num">' + fmt(g.target) + '</span></span></div>'
        + '<p class="note">' + note + '</p>'
        + '<div class="acts"><button class="btn primary sm" data-act="dep" data-id="' + esc(g.id) + '">' + 'הפקדה</button><button class="btn sm" data-act="edit-goal" data-id="' + esc(g.id) + '">עריכה</button></div></article>';
    });
    return h + '</div>';
  }

  /* ---------- חלון טפסים ---------- */
  let sheetCfg = null, delArmed = false;
  function fieldHtml(f) {
    const id = 'f_' + f.name, v = f.value == null ? '' : f.value;
    if (f.type === 'select') return '<label class="fld" for="' + id + '"><span>' + f.label + '</span><select id="' + id + '" name="' + f.name + '">' + f.options.map((o) => '<option' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>').join('') + '</select></label>';
    if (f.type === 'check') return '<label class="chk"><input type="checkbox" id="' + id + '" name="' + f.name + '"' + (v ? ' checked' : '') + '><span>' + f.label + '</span></label>';
    const num = f.type === 'number';
    return '<label class="fld" for="' + id + '"><span>' + f.label + '</span><input id="' + id + '" name="' + f.name + '" type="' + f.type + '" value="' + esc(v) + '"' + (num ? ' inputmode="decimal" step="any" min="' + (f.min == null ? '0.01' : f.min) + '"' : '') + (f.type === 'text' ? ' maxlength="60" autocomplete="off"' : '') + (f.required ? ' required' : '') + '></label>';
  }
  function openSheet(c) {
    sheetCfg = c; delArmed = false;
    $('#sheet').innerHTML = '<form class="sheet-form" data-form="sheet" novalidate><header><h2>' + esc(c.title) + '</h2><button type="button" class="icon-btn" data-sheet="close" aria-label="סגור">' + svg('x') + '</button></header>'
      + '<div class="fields">' + c.fields.map(fieldHtml).join('') + '</div>' + (c.extra || '') + '<p class="err" id="sheetErr" hidden></p>'
      + '<footer>' + (c.onDelete ? '<button type="button" class="btn danger" data-sheet="del">מחק</button>' : '') + '<button class="btn primary" type="submit">' + esc(c.submit) + '</button></footer></form>';
    $('#sheet').showModal();
  }
  function closeSheet() { const d = $('#sheet'); if (d.open) d.close(); sheetCfg = null; }
  function sheetErr(t) { const e = $('#sheetErr'); e.textContent = t; e.hidden = false; }

  function formExp(e) {
    openSheet({
      title: e ? 'עריכת הוצאה' : 'הוצאה חדשה', submit: e ? 'שמור' : 'הוסף',
      fields: [
        { name: 'desc', label: 'על מה', type: 'text', value: e && e.desc, required: true },
        { name: 'amount', label: 'סכום (₪)', type: 'number', value: e && e.amount, required: true },
        { name: 'cat', label: 'קטגוריה', type: 'select', options: CATS.map((x) => x[0]), value: e ? e.cat : 'מזון' },
        { name: 'date', label: 'תאריך', type: 'date', value: e ? e.date : (todayStr.slice(0, 7) === V.month ? todayStr : V.month + '-01'), required: true },
        { name: 'rec', label: 'קבועה כל חודש (שכר דירה, ארנונה…)', type: 'check', value: e && e.rec }
      ],
      onSubmit: (v) => {
        const amount = Number(v.amount), desc = String(v.desc).trim();
        if (!desc) return 'חסר תיאור';
        if (!(amount > 0)) return 'הסכום חייב להיות גדול מאפס';
        if (!v.date) return 'חסר תאריך';
        const item = { id: e ? e.id : uid(), desc, cat: v.cat, amount, date: String(v.date), rec: !!v.rec };
        if (e) S.expenses = S.expenses.map((x) => (x.id === e.id ? item : x)); else S.expenses.push(item);
        if (!item.rec && item.date.slice(0, 7) !== V.month) V.month = item.date.slice(0, 7);
        commit();
      },
      onDelete: e ? () => { S.expenses = S.expenses.filter((x) => x.id !== e.id); commit(); } : null
    });
  }
  function formInc(e) {
    openSheet({
      title: e ? 'עריכת הכנסה' : 'הכנסה חדשה', submit: e ? 'שמור' : 'הוסף',
      fields: [
        { name: 'name', label: 'מקור ההכנסה', type: 'text', value: e && e.name, required: true },
        { name: 'amount', label: 'סכום (₪)', type: 'number', value: e && e.amount, required: true },
        { name: 'month', label: 'חודש', type: 'month', value: e ? e.month : V.month, required: true },
        { name: 'rec', label: 'חוזרת כל חודש (משכורת)', type: 'check', value: e ? e.rec : false }
      ],
      onSubmit: (v) => {
        const amount = Number(v.amount), name = String(v.name).trim();
        if (!name) return 'חסר שם למקור ההכנסה';
        if (!(amount > 0)) return 'הסכום חייב להיות גדול מאפס';
        if (!v.month) return 'חסר חודש';
        const item = { id: e ? e.id : uid(), name, amount, month: String(v.month), rec: !!v.rec };
        if (e) S.income = S.income.map((x) => (x.id === e.id ? item : x)); else S.income.push(item);
        if (!item.rec && item.month !== V.month) V.month = item.month;
        commit();
      },
      onDelete: e ? () => { S.income = S.income.filter((x) => x.id !== e.id); commit(); } : null
    });
  }
  function formGoal(g) {
    openSheet({
      title: g ? 'עריכת יעד' : 'יעד חיסכון חדש', submit: g ? 'שמור' : 'הוסף',
      fields: [
        { name: 'name', label: 'שם היעד', type: 'text', value: g && g.name, required: true },
        { name: 'target', label: 'סכום היעד (₪)', type: 'number', value: g && g.target, required: true },
        { name: 'saved', label: 'כבר חסכתי (₪)', type: 'number', value: g ? g.saved : 0, min: 0 },
        { name: 'monthly', label: 'הפקדה חודשית מתוכננת (₪)', type: 'number', value: g ? g.monthly : 0, min: 0 },
        { name: 'deadline', label: 'להשיג עד חודש (לא חובה)', type: 'month', value: g && g.deadline }
      ],
      onSubmit: (v) => {
        const name = String(v.name).trim(), target = Number(v.target);
        if (!name) return 'חסר שם ליעד';
        if (!(target > 0)) return 'סכום היעד חייב להיות גדול מאפס';
        const item = { id: g ? g.id : uid(), name, target, saved: Math.max(0, Number(v.saved) || 0), monthly: Math.max(0, Number(v.monthly) || 0), deadline: String(v.deadline || '') };
        if (g) S.goals = S.goals.map((x) => (x.id === g.id ? item : x)); else S.goals.push(item);
        commit();
      },
      onDelete: g ? () => { S.goals = S.goals.filter((x) => x.id !== g.id); commit(); } : null
    });
  }
  function formDep(g) {
    openSheet({
      title: 'הפקדה ל' + g.name, submit: 'עדכן',
      fields: [{ name: 'amount', label: 'כמה הפקדת (₪)', type: 'number', value: '', required: true }],
      onSubmit: (v) => {
        const a = Number(v.amount);
        if (!(a > 0)) return 'הסכום חייב להיות גדול מאפס';
        g.saved = Math.round((g.saved + a) * 100) / 100;
        commit(); toast('ההפקדה נרשמה');
      }
    });
  }
  function formSettings() {
    openSheet({
      title: 'הגדרות', submit: 'סגור', fields: [],
      extra: '<div class="who-card"><span class="avatar" aria-hidden="true">' + esc(user.name.charAt(0).toUpperCase()) + '</span><div><b>' + esc(user.name) + '</b><div class="muted" style="font-size:.85rem">מחובר</div></div></div>'
        + '<div class="fields"><button type="button" class="setrow" data-sheet="export">' + svg('download') + '<span>הורד גיבוי<small>קובץ JSON עם כל הנתונים שלך</small></span></button>'
        + '<label class="setrow" style="cursor:pointer">' + svg('upload') + '<span>ייבוא מגיבוי<small>מחליף את כל הנתונים הנוכחיים</small></span><input type="file" accept="application/json,.json" data-sheet="import" class="sr"></label>'
        + '<button type="button" class="setrow" data-sheet="logout">' + svg('logout') + '<span>התנתקות</span></button></div>',
      onSubmit: () => {}
    });
  }
  function doExport() {
    const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'budget-backup-' + todayStr + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  async function doImport(file) {
    try {
      const n = normalize(JSON.parse(await file.text()));
      S = n; closeSheet(); commit(); toast('הגיבוי נטען: ' + (n.income.length + n.expenses.length + n.goals.length) + ' רשומות');
    } catch (e) { sheetErr('הקובץ לא תקין'); }
  }
  async function doLogout() {
    closeSheet();
    try { await api('/api/logout', 'POST', {}); } catch (e) { /* ממשיכים */ }
    user = null; S = null; dirty = false; A = { mode: 'login', busy: false, err: '', username: '', invite: '' }; V = { tab: 'home', month: curMonth };
    render();
  }

  /* ---------- אירועים ---------- */
  document.addEventListener('click', (ev) => {
    const sh = ev.target.closest('[data-sheet]');
    if (sh && sh.dataset.sheet !== 'import') {
      const a = sh.dataset.sheet;
      if (a === 'close') closeSheet();
      if (a === 'del' && sheetCfg && sheetCfg.onDelete) {
        if (!delArmed) { delArmed = true; sh.textContent = 'בטוח? לחץ שוב'; return; }
        const f = sheetCfg.onDelete; closeSheet(); f();
      }
      if (a === 'export') doExport();
      if (a === 'logout') doLogout();
      return;
    }
    if (ev.target === $('#sheet')) { closeSheet(); return; }
    const b = ev.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act, id = b.dataset.id;
    if (a === 'auth-mode') { A.mode = b.dataset.v; A.err = ''; render(); return; }
    if (a === 'retry') { fatal = ''; boot(); return; }
    if (!S) return;
    if (a === 'tab') { V.tab = b.dataset.v; render(); window.scrollTo(0, 0); return; }
    if (a === 'mprev') { V.month = addMonths(V.month, -1); render(); return; }
    if (a === 'mnext') { V.month = addMonths(V.month, 1); render(); return; }
    if (a === 'add-exp') return formExp(null);
    if (a === 'add-inc') return formInc(null);
    if (a === 'add-goal') return formGoal(null);
    if (a === 'edit-exp') return formExp(S.expenses.find((x) => x.id === id));
    if (a === 'edit-inc') return formInc(S.income.find((x) => x.id === id));
    if (a === 'edit-goal') return formGoal(S.goals.find((x) => x.id === id));
    if (a === 'dep') return formDep(S.goals.find((x) => x.id === id));
    if (a === 'settings') return formSettings();
  });
  document.addEventListener('change', (ev) => {
    const t = ev.target;
    if (t.matches('[data-sheet=import]') && t.files[0]) { doImport(t.files[0]); return; }
    if (t.id === 'buf' && S) { S.buffer = Math.max(0, Number(t.value) || 0); touch(); setTimeout(render, 0); }
  });
  document.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = ev.target, k = f.dataset.form, fd = new FormData(f);
    if (k === 'sheet' && sheetCfg) {
      const v = {};
      sheetCfg.fields.forEach((x) => { v[x.name] = x.type === 'check' ? fd.has(x.name) : fd.get(x.name); });
      const cfgNow = sheetCfg;
      const err = cfgNow.onSubmit(v);
      if (err) { sheetErr(err); return; }
      if (sheetCfg === cfgNow) closeSheet();
      return;
    }
    if (k === 'auth') {
      if (A.busy) return;
      A.err = ''; A.busy = true; A.username = String(fd.get('username') || ''); A.invite = String(fd.get('invite') || ''); render();
      try {
        const r = await api(A.mode === 'register' ? '/api/register' : '/api/login', 'POST', { username: String(fd.get('username') || ''), password: String(fd.get('password') || ''), invite: String(fd.get('invite') || '') });
        user = r.user; A.busy = false;
        await loadData();
        render();
      } catch (e) {
        A.busy = false; A.err = e.message; if (user && !S) { user = null; }
        render();
      }
    }
  });
  $('#sheet').addEventListener('close', () => { sheetCfg = null; });

  // סנכרון בין מכשירים: כשחוזרים לאפליקציה נטענים הנתונים העדכניים
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState !== 'visible' || !user || !S || dirty || saving || $('#sheet').open) return;
    try {
      const r = await api('/api/data');
      if (r.rev !== rev && !dirty) { rev = r.rev; S = normalize(r.data); render(); }
    } catch (e) { /* בשקט */ }
  });
  window.addEventListener('online', () => { if (dirty) flush(); });

  /* ---------- התחלה ---------- */
  async function boot() {
    try {
      const m = await api('/api/me');
      if (m.user) { user = m.user; await loadData(); }
      else cfg = { invite: !!m.invite, signup: m.signup !== false };
    } catch (e) {
      if (e.status === 401) { user = null; } else fatal = e.message;
    }
    render();
  }
  boot();
})();
