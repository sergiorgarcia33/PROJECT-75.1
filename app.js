/* PROJECT 75 — aplicación (vistas, eventos, temporizadores, respaldos) */
'use strict';
(function () {
  var P = window.P70, L = P.L, C = P.Charts, DB = P.DB;
  var KV_KEYS = ['settings', 'routines', 'cycles', 'habits', 'goals', 'historical', 'weekOverrides', 'meta', 'timers', 'faq'];
  var S = { settings: null, routines: [], cycles: [], habits: [], goals: [], historical: [], weekOverrides: {}, meta: {}, timers: {}, faq: [], sessions: [], days: {} };
  var ui = {
    tab: 'home', sessionId: null, calMonth: null, calSel: null, habDate: null, range: 'week', progEx: 'press_plano',
    openEx: {}, focus: false, modal: null, settingsTpl: 'B', routineDraft: null, flash: null, faqQ: '', faqOpen: {}, menuOpen: false, manOpen: {}
  };
  var root, viewEl, modalEl, timerEl, navEl;

  /* ============ utilidades ============ */
  function esc(s) { return s === null || s === undefined ? '' : String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function uid(p) { return (p || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function num(v) { if (v === '' || v === null || v === undefined) return ''; var n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? '' : n; }
  function findSession(id) { for (var i = 0; i < S.sessions.length; i++) if (S.sessions[i].id === id) return S.sessions[i]; return null; }
  function mmss(sec) { sec = Math.max(0, Math.round(sec)); var m = Math.floor(sec / 60), s = sec % 60; return m + ':' + (s < 10 ? '0' : '') + s; }
  function hms(ms) { var t = Math.max(0, Math.floor(ms / 1000)); var h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (s < 10 ? '0' : '') + s; }
  function pct(v) { return v === null || v === undefined ? '—' : v + '%'; }
  function fmt1(v) { return v === null || v === undefined ? '—' : (Math.round(v * 10) / 10).toString(); }
  function energyLabel(v) { if (!v) return ''; if (v <= 3) return 'Energía baja'; if (v <= 6) return 'Energía regular'; if (v <= 8) return 'Buena energía'; return 'Energía excelente'; }
  function toast(msg) { ui.flash = msg; renderToast(); clearTimeout(toast._t); toast._t = setTimeout(function () { ui.flash = null; renderToast(); }, 2600); }
  function renderToast() { var t = document.getElementById('toast'); if (!t) return; t.textContent = ui.flash || ''; t.className = 'toast' + (ui.flash ? ' show' : ''); }

  /* ============ persistencia ============ */
  var pending = {};
  function saveKV(key) { return DB.put('kv', { key: key, value: S[key] }).catch(dbErr); }
  function saveSessionNow(s) { s.updatedAt = Date.now(); delete pending['s:' + s.id]; return DB.put('sessions', s).catch(dbErr); }
  function saveSession(s, delay) {
    var k = 's:' + s.id; clearTimeout(pending[k] && pending[k].t);
    pending[k] = { t: setTimeout(function () { saveSessionNow(s); }, delay === undefined ? 350 : delay), fn: function () { saveSessionNow(s); } };
  }
  function ensureDay(date) { if (!S.days[date]) S.days[date] = { date: date, habits: {} }; if (!S.days[date].habits) S.days[date].habits = {}; return S.days[date]; }
  function saveDayNow(date) { delete pending['d:' + date]; if (S.days[date]) return DB.put('days', S.days[date]).catch(dbErr); }
  function saveDay(date, delay) {
    var k = 'd:' + date; clearTimeout(pending[k] && pending[k].t);
    pending[k] = { t: setTimeout(function () { saveDayNow(date); }, delay === undefined ? 350 : delay), fn: function () { saveDayNow(date); } };
  }
  function flushAll() { Object.keys(pending).forEach(function (k) { var p = pending[k]; clearTimeout(p.t); p.fn(); }); }
  function dbErr(e) { console.error(e); toast('Error al guardar: ' + (e && e.message ? e.message : e)); }

  function loadAll() {
    return Promise.all([DB.getAll('kv'), DB.getAll('sessions'), DB.getAll('days')]).then(function (r) {
      var kv = {}; r[0].forEach(function (x) { kv[x.key] = x.value; });
      S.settings = Object.assign({}, P.DEFAULT_SETTINGS, kv.settings || {});
      S.routines = kv.routines || [];
      S.cycles = kv.cycles || [];
      S.habits = kv.habits || [];
      S.goals = kv.goals || [];
      S.historical = kv.historical || [];
      S.weekOverrides = kv.weekOverrides || {};
      S.meta = kv.meta || {};
      S.timers = kv.timers || {};
      S.faq = kv.faq || null;
      S.sessions = r[1] || [];
      S.days = {}; (r[2] || []).forEach(function (d) { S.days[d.date] = d; });
      if (!S.meta.seeded) return seed();
      if (!S.meta.warmV) {
        S.routines.forEach(function (v) { Object.keys(P.WARMUPS).forEach(function (k) { var t = v.templates[k]; if (t && !t.mobility) t.mobility = P.WARMUPS[k]; }); });
        S.meta.warmV = 1; saveKV('routines'); saveKV('meta');
      }
      if (!S.faq) { S.faq = clone(P.DEFAULT_FAQ); S.meta.faqV = 2; return Promise.all([saveKV('faq'), saveKV('meta')]); }
      if ((S.meta.faqV || 1) < 2) {
        var own = S.faq.filter(function (x) { return !/^f\d+$/.test(x.id); });
        var kept = S.faq.filter(function (x) { return /^f\d+$/.test(x.id) && x.id !== 'f2'; });
        P.DEFAULT_FAQ.forEach(function (f) { if (f.id === 'f2' || !kept.some(function (k) { return k.id === f.id; })) kept.push(clone(f)); });
        kept.sort(function (a, b) { return +a.id.slice(1) - +b.id.slice(1); });
        S.faq = kept.concat(own); S.meta.faqV = 2; return Promise.all([saveKV('faq'), saveKV('meta')]);
      }
    });
  }
  function seed() {
    S.settings = Object.assign({}, P.DEFAULT_SETTINGS);
    S.routines = [{ id: 'v1', effectiveFrom: P.CYCLE1_START, createdAt: Date.now(), label: 'Rutina base', templates: clone(P.DEFAULT_TEMPLATES) }];
    S.cycles = [{ n: 1, start: P.CYCLE1_START, weeks: 4, plan: P.RETURN_PLAN.slice() }];
    S.habits = clone(P.DEFAULT_HABITS);
    S.goals = clone(P.DEFAULT_GOALS);
    S.historical = clone(P.DEFAULT_HISTORICAL);
    S.weekOverrides = {};
    S.meta = { seeded: true, seededAt: Date.now(), lastBackup: null };
    S.timers = {};
    S.faq = clone(P.DEFAULT_FAQ); S.meta.faqV = 2; S.meta.warmV = 1;
    var hasSeed = S.sessions.some(function (s) { return s.id === 'seed-2026-12-01'; });
    var ops = KV_KEYS.map(function (k) { return DB.put('kv', { key: k, value: S[k] }); });
    if (!hasSeed) { var ss = P.seedInitialSession(); S.sessions.push(ss); ops.push(DB.put('sessions', ss)); }
    return Promise.all(ops);
  }

  /* ============ sonido / vibración / wake lock ============ */
  var actx = null;
  function unlockAudio() {
    try {
      if (!actx) { var AC = window.AudioContext || window.webkitAudioContext; if (AC) actx = new AC(); }
      if (actx && actx.state === 'suspended') actx.resume();
    } catch (e) { /* sin audio */ }
  }
  function beep(times, freq) {
    if (!S.settings.sound || !actx) return;
    try {
      for (var i = 0; i < (times || 1); i++) {
        var o = actx.createOscillator(), g = actx.createGain(); var t0 = actx.currentTime + i * 0.32;
        o.type = 'sine'; o.frequency.value = freq || 880; o.connect(g); g.connect(actx.destination);
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.35, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
        o.start(t0); o.stop(t0 + 0.25);
      }
    } catch (e) { /* sin audio */ }
    if (navigator.vibrate) try { navigator.vibrate([200, 100, 200]); } catch (e) { /* iOS no soporta vibración web */ }
  }
  var wakeLock = null;
  function updateWakeLock() {
    var s = ui.tab === 'train' && ui.sessionId ? findSession(ui.sessionId) : null;
    var want = !!(s && !s.endedAt && document.visibilityState === 'visible') || !!(S.timers.cardio && !S.timers.cardio.done);
    if (want && !wakeLock && navigator.wakeLock) {
      navigator.wakeLock.request('screen').then(function (w) { wakeLock = w; w.addEventListener('release', function () { wakeLock = null; }); }).catch(function () { });
    } else if (!want && wakeLock) { try { wakeLock.release(); } catch (e) { } wakeLock = null; }
  }

  /* ============ temporizadores (por marcas de tiempo) ============ */
  function startRest(secs, label) {
    secs = Math.max(15, Math.min(600, secs || S.settings.restDefault || 90));
    S.timers.rest = { endAt: Date.now() + secs * 1000, dur: secs, label: label || 'Descanso', notified: false };
    saveKV('timers'); renderTimerBar();
  }
  function stopRest() { S.timers.rest = null; saveKV('timers'); renderTimerBar(); }
  function cardioTotal(type) { return P.CARDIO[type].phases.reduce(function (a, p) { return a + p.secs; }, 0); }
  function cardioElapsed(ct) { var now = ct.pausedAt || Date.now(); return Math.max(0, (now - ct.startAt - (ct.pausedMs || 0)) / 1000); }
  function cardioPhase(ct) {
    var el = cardioElapsed(ct), acc = 0, ph = P.CARDIO[ct.type].phases;
    for (var i = 0; i < ph.length; i++) { if (el < acc + ph[i].secs) return { i: i, p: ph[i], left: acc + ph[i].secs - el, el: el }; acc += ph[i].secs; }
    return { i: ph.length, p: null, left: 0, el: el, finished: true };
  }
  var lastPhase = null;
  function tick() {
    var r = S.timers.rest;
    if (r) {
      var left = (r.endAt - Date.now()) / 1000;
      if (left <= 0 && !r.notified) {
        r.notified = true;
        if (left > -10) { beep(3, 988); toast('Descanso terminado. Siguiente serie.'); }
        S.timers.rest = null; saveKV('timers'); renderTimerBar();
      } else {
        var el = document.getElementById('rest-left'); if (el) el.textContent = mmss(left);
        var bar = document.getElementById('rest-prog'); if (bar) bar.style.width = Math.max(0, Math.min(100, (1 - left / r.dur) * 100)) + '%';
      }
    }
    var sw = document.getElementById('sw-elapsed');
    if (sw) { var s = findSession(sw.getAttribute('data-sid')); if (s && s.startedAt) sw.textContent = hms((s.endedAt || Date.now()) - s.startedAt); }
    var ct = S.timers.cardio;
    if (ct && !ct.done) {
      var cp = cardioPhase(ct);
      if (lastPhase !== null && lastPhase !== cp.i) beep(cp.finished ? 3 : 2, cp.p && cp.p.kind === 'work' ? 1046 : 660);
      lastPhase = cp.i;
      if (cp.finished) finishCardio(true);
      else {
        var a = document.getElementById('ct-phase'); if (a) a.textContent = cp.p.label;
        var b = document.getElementById('ct-left'); if (b) b.textContent = mmss(cp.left);
        var c = document.getElementById('ct-total'); if (c) c.textContent = mmss(cp.el) + ' / ' + mmss(cardioTotal(ct.type));
        var box = document.getElementById('ct-box'); if (box) box.className = 'ct-box ' + (cp.p.kind === 'work' ? 'work' : 'rest');
      }
    }
  }
  function finishCardio(completed) {
    var ct = S.timers.cardio; if (!ct) return;
    var s = findSession(ct.sessionId);
    var el = Math.min(cardioElapsed(ct), cardioTotal(ct.type));
    if (s) {
      if (!s.cardio) s.cardio = {};
      s.cardio.type = ct.type;
      s.cardio.minutes = Math.round(el / 60 * 10) / 10;
      if (ct.type === 'costal') {
        var ph = P.CARDIO.costal.phases, acc = 0, rounds = 0;
        for (var i = 0; i < ph.length; i++) { acc += ph[i].secs; if (ph[i].kind === 'work' && el >= acc) rounds = ph[i].round; }
        s.cardio.rounds = rounds;
      }
      s.cardio.timerUsed = true;
      saveSessionNow(s);
    }
    S.timers.cardio = null; lastPhase = null; saveKV('timers');
    toast(completed ? 'Cardio terminado. Tiempo guardado.' : 'Cardio detenido. Tiempo guardado.');
    render();
  }

  /* ============ sesiones ============ */
  function logFromTemplate(e, phase, date) {
    var prev = L.previousEntry(e.id, { id: '_new', date: date, createdAt: Date.now() });
    var ts = L.targetSets(e.sets, phase);
    var pp = L.phaseParams(e, phase);
    var sets = []; for (var i = 0; i < ts.max; i++) sets.push({ w: '', reps: '', rir: '', done: false });
    return {
      exId: e.id, name: e.name, progSets: e.sets, reps: pp.reps, rest: pp.rest, restText: pp.restText,
      baseReps: e.reps, baseRest: e.rest, baseRestText: e.restText, compound: L.isCompound(e),
      loadType: prev && prev.ex.loadType ? prev.ex.loadType : e.loadType,
      unit: prev && prev.ex.unit ? prev.ex.unit : S.settings.defaultUnit,
      region: e.region, equip: e.equip, perSide: !!e.perSide, cue: e.cue || '', noLoad: !!e.noLoad, targetSets: ts, sets: sets, status: 'pending', sub: null, notes: ''
    };
  }
  function createSession(date, tpl, type) {
    var phase = L.phaseFor(date); var ci = L.cycleInfo(date);
    var s = {
      id: uid('s'), date: date, templateId: tpl ? tpl.id : 'L', type: type,
      title: tpl ? tpl.name : 'Entrenamiento libre', status: 'in_progress', manualComplete: false,
      phase: phase, cycleNo: ci ? ci.n : null, weekNo: ci ? ci.week : null,
      startedAt: date === L.today() ? Date.now() : null, endedAt: null, durationMin: null,
      mobility: tpl ? tpl.mobility : '', mobilityDone: false,
      exercises: tpl ? tpl.exercises.map(function (e) { return logFromTemplate(e, phase, date); }) : [],
      cardio: tpl && tpl.cardio ? { planned: true, type: null, minutes: null, rpe: null, rounds: null, compliance: null } : null,
      notes: '', createdAt: Date.now(), updatedAt: Date.now()
    };
    S.sessions.push(s); saveSessionNow(s);
    return s;
  }
  function autoExStatus(e) {
    if (e.status === 'skipped' || e.status === 'substituted') return;
    var n = L.loggedSets(e).filter(function (st) { return st.done; }).length;
    var need = e.targetSets ? e.targetSets.min : 1;
    e.status = n >= need && n > 0 ? 'done' : 'pending';
  }
  function computeStatus(s) {
    if (!s.exercises.length) return 'partial';
    var all = s.exercises.every(function (e) { return e.status === 'done' || e.status === 'substituted'; });
    return all ? 'completed' : 'partial';
  }
  function openSession(id) { ui.sessionId = id; ui.tab = 'train'; ui.openEx = {}; render(); window.scrollTo(0, 0); }

  /* ============ render principal ============ */
  var NAV = [
    ['home', 'Inicio', '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'],
    ['train', 'Entrenar', '<path d="M2 10h3v4H2zM19 10h3v4h-3zM5 7h3v10H5zM16 7h3v10h-3zM8 11h8v2H8z"/>'],
    ['cal', 'Calendario', '<path d="M4 5h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm-1 5h18M8 3v4M16 3v4"/>'],
    ['habits', 'Hábitos', '<path d="M4 12l5 5L20 6"/>'],
    ['prog', 'Progreso', '<path d="M3 20h18M6 16v-5M11 16V8M16 16v-7M21 4l-5 4-4-2-6 5"/>']
  ];
  function renderNav() {
    navEl.innerHTML = NAV.map(function (n) {
      return '<button class="nav-b' + (ui.tab === n[0] ? ' on' : '') + '" data-a="tab" data-v="' + n[0] + '" aria-label="' + n[1] + '">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + n[2] + '</svg><span>' + n[1] + '</span></button>';
    }).join('');
    document.body.classList.toggle('focus', !!(ui.focus && ui.tab === 'train' && ui.sessionId));
  }
  function header(title, sub) {
    return '<header class="top"><div class="brand"><div class="logo">PROJECT <b>75</b></div><div class="tag">' + esc(sub || 'Strength · Discipline · Performance') + '</div></div>' +
      '<div class="top-r"><button class="icon-b menu-b' + (ui.menuOpen ? ' on' : '') + '" data-a="menu" aria-label="Menú" aria-expanded="' + !!ui.menuOpen + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>' +
      (ui.menuOpen ? '<div class="dd" role="menu">' +
        '<button class="dd-i" data-a="tab" data-v="manual" role="menuitem"><span>📖</span>Manual de usuario</button>' +
        '<button class="dd-i" data-a="tab" data-v="faq" role="menuitem"><span>?</span>Preguntas y respuestas</button>' +
        '<button class="dd-i" data-a="tab" data-v="settings" role="menuitem"><span>⚙</span>Ajustes</button>' +
        '<button class="dd-i" data-a="menuExport" role="menuitem"><span>⤓</span>Exportar respaldo</button></div>' : '') + '</div></header>' +
      (title ? '<h1 class="vt">' + esc(title) + '</h1>' : '');
  }
  function render() {
    var y = window.scrollY;
    var h = '';
    try {
      switch (ui.tab) {
        case 'home': h = vHome(); break;
        case 'train': h = vTrain(); break;
        case 'cal': h = vCal(); break;
        case 'habits': h = vHabits(); break;
        case 'prog': h = vProg(); break;
        case 'settings': h = vSettings(); break;
        case 'faq': h = vFaq(); break;
        case 'manual': h = vManual(); break;
      }
    } catch (err) { console.error(err); h = header('Error') + '<div class="card">Ocurrió un error al mostrar esta sección: ' + esc(err.message) + '</div>'; }
    viewEl.innerHTML = h;
    renderNav(); renderTimerBar(); renderModal();
    window.scrollTo(0, y);
    updateWakeLock();
  }
  function renderTimerBar() {
    var r = S.timers.rest;
    if (!r) { timerEl.innerHTML = ''; timerEl.className = 'timerbar'; return; }
    var left = (r.endAt - Date.now()) / 1000;
    timerEl.className = 'timerbar show';
    timerEl.innerHTML = '<div class="tb-prog"><i id="rest-prog" style="width:' + Math.max(0, Math.min(100, (1 - left / r.dur) * 100)) + '%"></i></div>' +
      '<div class="tb-row"><div><div class="tb-l">' + esc(r.label) + '</div><div class="tb-t" id="rest-left">' + mmss(left) + '</div></div>' +
      '<div class="tb-btns"><button class="btn sm ghost" data-a="restAdj" data-v="-15">−15</button><button class="btn sm ghost" data-a="restAdj" data-v="15">+15</button><button class="btn sm" data-a="restStop">Listo</button></div></div>';
  }

  /* ============ INICIO ============ */
  function nextWorkout(fromDate, includeFrom) {
    for (var i = includeFrom ? 0 : 1; i < 60; i++) {
      var d = L.addDays(fromDate, i); var st = L.dayStatus(d);
      if (st.scheduled && st.status !== 'done') return { date: d, tpl: st.template };
    }
    return null;
  }
  function phaseLine(date) {
    var ci = L.cycleInfo(date); if (!ci) return 'Antes del inicio del programa';
    var ph = L.phaseFor(date);
    return 'Ciclo ' + ci.n + ' · Semana ' + ci.week + ' · ' + P.PHASES[ph].name + (ph !== L.plannedPhase(ci) ? ' (ajustada)' : '');
  }
  function vHome() {
    var t = L.today(); var st = L.dayStatus(t); var rec = L.dayRec(t);
    var q = quoteFor(t);
    var h = header();
    h += '<div class="date-l">' + esc(L.fmtLong(t)) + '</div><div class="pill gold">' + esc(phaseLine(t)) + '</div>';
    h += '<div class="quote">“' + esc(q.t) + '”' + (q.a ? '<span class="q-a">— ' + esc(q.a) + '</span>' : '') + '</div>';

    // entrenamiento de hoy
    var ss = st.sessions;
    h += '<section class="card hero">';
    if (st.template || ss.length) {
      var title = st.template ? st.template.name : ss[0].title;
      var active = ss.filter(function (s) { return !L.sessionDone(s) && s.status === 'in_progress'; })[0];
      var doneS = ss.filter(L.sessionDone)[0];
      h += '<div class="k">Entrenamiento de hoy</div><div class="hero-t">' + esc(title) + '</div>';
      if (st.template) h += objectiveBrief(st.template, L.phaseFor(t));
      if (st.template) h += '<div class="muted">' + st.template.exercises.length + ' ejercicios · ' + (st.template.cardio ? '15 min de cardio' : 'sin cardio adicional') + ' · 7:00 pm</div>';
      if (doneS) h += '<div class="ok-l">✓ Completado</div><button class="btn big ghost" data-a="openSession" data-v="' + doneS.id + '">Ver registro</button>';
      else if (active) h += '<button class="btn big" data-a="openSession" data-v="' + active.id + '">Continuar entrenamiento</button>';
      else if (ss.length && !st.template) h += '<div class="muted">Sesión registrada (' + (ss[0].partialInfo ? 'información parcial' : statusText(ss[0])) + ')</div><button class="btn big ghost" data-a="openSession" data-v="' + ss[0].id + '">Ver registro</button>';
      else h += '<button class="btn big" data-a="startToday">Iniciar entrenamiento</button><button class="btn ghost wide mt" data-a="startHome" data-v="' + t + '">Entrenar en casa</button>';
    } else {
      h += '<div class="k">Hoy</div><div class="hero-t">Descanso</div><div class="muted">La recuperación también es parte del plan.</div>' +
        '<button class="btn ghost" data-a="newExtra" data-v="' + t + '">Registrar sesión adicional</button>';
    }
    h += '</section>';

    // tiles
    var bws = L.bodyweights(); var cur = bws.length ? bws[bws.length - 1] : null;
    var target = S.settings.targetWeight || 70;
    var bwHtml;
    if (cur) {
      var start = bws[0].v; var prog = start >= target ? 100 : Math.max(0, Math.min(100, (cur.v - start) / (target - start) * 100));
      bwHtml = '<div class="tv">' + fmt1(cur.v) + '<small> kg</small></div><div class="bar"><i style="width:' + (bws.length > 1 ? prog : 0) + '%"></i></div><div class="ts">' + (cur.v >= target ? 'Meta alcanzada' : 'Faltan ' + fmt1(target - cur.v) + ' kg para ' + target) + '</div>';
    } else bwHtml = '<div class="tv dim">—</div><div class="ts">Sin registro · meta ' + target + ' kg</div>';
    var mon = L.monday(t); var wk = L.countSessions(mon, L.addDays(mon, 6));
    var mo = L.countSessions(L.monthStart(t), L.monthEnd(t));
    var meal = L.compliance(t, 'meal'); var all = L.compliance(t);
    var cre = L.habitState(t, 'creatina');
    h += '<div class="tiles">';
    h += tile('Peso corporal', bwHtml, 'habits');
    h += tile('Semana', '<div class="tv">' + wk.completed + '<small> / ' + wk.scheduled + '</small></div><div class="ts">completados' + (wk.partial ? ' · ' + wk.partial + ' parcial' + (wk.partial > 1 ? 'es' : '') : '') + '</div>', 'cal');
    h += tile('Mes', '<div class="tv">' + mo.completed + '<small> / ' + mo.scheduled + '</small></div><div class="ts">completados' + (mo.partial ? ' · ' + mo.partial + ' parcial' + (mo.partial > 1 ? 'es' : '') : '') + '</div>', 'cal');
    h += tile('Alimentación hoy', '<div class="tv' + (meal.pct >= 90 ? ' good' : '') + '">' + pct(meal.pct) + '</div><div class="ts">' + meal.done + ' de ' + meal.total + ' comidas · hábitos ' + pct(all.pct) + '</div>', 'habits');
    h += '<button class="tile' + (cre === 'done' ? ' good-b' : '') + '" data-a="toggleCreatine"><div class="tk">Creatina</div><div class="tv' + (cre === 'done' ? ' good' : '') + '">' + (cre === 'done' ? '✓ Tomada' : cre === 'na' ? 'N/A' : 'Pendiente') + '</div><div class="ts">Toca para ' + (cre === 'done' ? 'desmarcar' : 'marcar') + '</div></button>';
    h += tile('Energía', rec.energy ? '<div class="tv">' + rec.energy + '<small>/10</small></div><div class="ts">' + energyLabel(rec.energy) + '</div>' : '<div class="tv dim">—</div><div class="ts">Sin registro</div>', 'habits');
    h += tile('Sueño', L.hasNum(rec.sleepHours) ? '<div class="tv' + (rec.sleepHours >= 7 && rec.sleepHours <= 9 ? ' good' : '') + '">' + fmt1(rec.sleepHours) + '<small> h</small></div><div class="ts">Meta 7-9 h</div>' : '<div class="tv dim">—</div><div class="ts">Sin registro</div>', 'habits');
    var sk = L.streak();
    h += tile('Racha', '<div class="tv' + (sk ? ' gold-t' : '') + '">' + sk + '<small> día' + (sk === 1 ? '' : 's') + '</small></div><div class="ts">≥' + S.settings.streakThreshold + '% de hábitos</div>', 'habits');
    h += '</div>';

    var nw = nextWorkout(t, false);
    if (nw) h += '<section class="card row-c" data-a="calGo" data-v="' + nw.date + '"><div><div class="k">Próximo entrenamiento</div><div class="b">' + esc(nw.tpl.name) + '</div><div class="muted">' + esc(L.fmtLong(nw.date)) + ' · 7:00 pm</div></div><span class="chev">›</span></section>';
    if (!S.meta.lastBackup || Date.now() - S.meta.lastBackup > 7 * 86400000) {
      h += '<section class="card warn-c"><div class="b">Respaldo recomendado</div><div class="muted">' + (S.meta.lastBackup ? 'Último respaldo hace más de 7 días.' : 'Aún no has exportado un respaldo.') + ' Guarda una copia en Archivos o iCloud.</div><button class="btn sm" data-a="exportJSON">Exportar respaldo</button></section>';
    }
    return h;
  }
  function quoteFor(d) { return P.QUOTES[(L.diffDays(d, '2026-01-01') % P.QUOTES.length + P.QUOTES.length) % P.QUOTES.length]; }
  function tile(k, inner, tab) { return '<button class="tile" data-a="tab" data-v="' + tab + '"><div class="tk">' + esc(k) + '</div>' + inner + '</button>'; }
  function statusText(s) {
    if (L.sessionDone(s)) return s.manualComplete && s.status !== 'completed' ? 'completado (manual)' : 'completado';
    if (s.status === 'in_progress') return 'en curso';
    return 'parcial';
  }

  /* ============ ENTRENAR ============ */
  function vTrain() {
    var s = ui.sessionId ? findSession(ui.sessionId) : null;
    if (s) return vSession(s);
    ui.sessionId = null;
    var t = L.today(); var st = L.dayStatus(t);
    var h = header('Entrenar');
    h += '<div class="pill gold">' + esc(phaseLine(t)) + '</div>';
    if (st.template) {
      var ex = st.sessions.filter(function (x) { return x.type === 'scheduled'; })[0];
      h += '<section class="card"><div class="k">Hoy · ' + esc(L.fmtDow(t)) + '</div><div class="hero-t">' + esc(st.template.name) + '</div>' + objectiveBrief(st.template, L.phaseFor(t)) + tplPreview(st.template, L.phaseFor(t)) +
        (ex ? '<button class="btn big" data-a="openSession" data-v="' + ex.id + '">' + (L.sessionDone(ex) ? 'Ver registro' : 'Continuar entrenamiento') + '</button>'
          : '<button class="btn big" data-a="startToday">Iniciar entrenamiento</button><button class="btn ghost wide mt" data-a="startHome" data-v="' + t + '">Entrenar en casa</button>') + '</section>';
    } else {
      h += '<section class="card"><div class="k">Hoy · ' + esc(L.fmtDow(t)) + '</div><div class="hero-t">Día de descanso</div><div class="muted">No hay entrenamiento programado. Puedes registrar una sesión adicional.</div></section>';
    }
    h += '<button class="btn ghost wide" data-a="newExtra" data-v="' + t + '">+ Entrenamiento extraordinario</button>';
    var rec = S.sessions.slice().sort(function (a, b) { return a.date === b.date ? b.createdAt - a.createdAt : (a.date < b.date ? 1 : -1); }).slice(0, 12);
    h += '<h2 class="st">Sesiones recientes</h2>';
    if (!rec.length) h += '<div class="muted card">Aún no hay sesiones.</div>';
    rec.forEach(function (x) {
      h += '<button class="card row-c" data-a="openSession" data-v="' + x.id + '"><div><div class="b">' + esc(x.title) + '</div><div class="muted">' + esc(L.fmtDow(x.date)) + ' · ' + statusText(x) + (x.type !== 'scheduled' ? ' · extraordinario' : '') + '</div></div><span class="badge ' + badgeCls(x) + '">' + statusText(x) + '</span></button>';
    });
    return h;
  }
  function badgeCls(s) { return L.sessionDone(s) ? 'ok' : s.status === 'in_progress' ? 'gold' : 'warn'; }
  function tplPreview(tpl, phase) {
    var h = '<ul class="tpl-l">';
    tpl.exercises.forEach(function (e) { var ts = L.targetSets(e.sets, phase); var pp = L.phaseParams(e, phase); h += '<li><span>' + esc(e.name) + '</span><span class="muted">' + (ts.min === ts.max ? ts.max : ts.min + '-' + ts.max) + ' × ' + esc(pp.reps) + (e.loadType === 'time' ? ' s' : '') + (e.perSide ? '/lado' : '') + '</span></li>'; });
    h += '</ul>';
    if (tpl.mobility) h += '<div class="note">Movilidad: ' + esc(tpl.mobility) + '</div>';
    h += '<div class="note">' + (tpl.cardio ? 'Cardio: 15 min de costal o Air Bike.' : 'Sin cardio adicional.') + '</div>';
    return h;
  }

  function tplFocus(id, tpl) { return (tpl && tpl.focus) || (P.DEFAULT_TEMPLATES[id] && P.DEFAULT_TEMPLATES[id].focus) || ''; }
  function objectiveBrief(tpl, phase) {
    var ph = P.PHASES[phase] || P.PHASES[3];
    return '<div class="obj-b"><span class="badge gold">' + esc(ph.name) + '</span> ' + esc(ph.goal) + '</div>' + (tplFocus(tpl.id, tpl) ? '<div class="muted small">Enfoque: ' + esc(tplFocus(tpl.id, tpl)) + '</div>' : '');
  }
  function objectiveHtml(s) {
    var ph = P.PHASES[s.phase] || P.PHASES[3];
    var tpl = L.routineFor(s.date).templates[s.templateId];
    var focus = s.location === 'casa' && P.HOME_TEMPLATES[s.templateId] ? P.HOME_TEMPLATES[s.templateId].focus : tplFocus(s.templateId, tpl);
    var sets = {}; s.exercises.forEach(function (e) { if (e.targetSets && !e.setsUnknown) { var k = e.targetSets.min === e.targetSets.max ? e.targetSets.max : e.targetSets.min + '-' + e.targetSets.max; sets[k] = 1; } });
    var setsTxt = Object.keys(sets).join(' / ');
    var up = [], prevN = 0;
    if (s.phase !== 6) s.exercises.forEach(function (e) { if (e.status === 'skipped') return; var r = L.recommendation(e, s); if (r.kind === 'up') up.push(e.status === 'substituted' && e.sub ? e.sub.name : e.name); if (r.kind !== 'none' || L.previousEntry(L.exKey(e), s)) prevN++; });
    var h = '<section class="card obj"><div class="k">Objetivo de la sesión</div><div class="obj-t">' + esc(ph.name) + '</div><div>' + esc(ph.goal) + '</div><ul class="obj-l">';
    if (focus) h += '<li><b>Enfoque:</b> ' + esc(focus) + '</li>';
    if (setsTxt) h += '<li><b>Volumen:</b> ' + esc(setsTxt) + ' series por ejercicio · RIR ' + esc(ph.rir) + '</li>';
    if (ph.strength) h += '<li><b>Fuerza:</b> básicos a 5-8 repeticiones con descansos de 150-180 s; aislamientos sin cambios.</li>';
    if (s.phase === 6) h += '<li><b>Descarga:</b> cargas 10-20% más ligeras que la semana pasada. Hoy no se buscan récords.</li>';
    else if (up.length) h += '<li><b>Listos para subir carga:</b> ' + esc(up.join(', ')) + '.</li>';
    else if (prevN) h += '<li><b>Meta concreta:</b> iguala o supera tu sesión anterior en al menos un ejercicio, sin perder técnica.</li>';
    else h += '<li><b>Meta concreta:</b> ' + (s.location === 'casa' ? 'registrar repeticiones de referencia con tempo controlado; las últimas repeticiones deben costar.' : 'registrar cargas de referencia con técnica sólida.') + '</li>';
    if (s.location === 'casa') h += '<li><b>En casa:</b> solo peso corporal. Respeta el tempo y las pausas de cada ejercicio: ahí está la exigencia.</li>';
    if (s.mobility) h += '<li><b>Calentamiento:</b> movilidad (' + esc(s.mobility.replace(/^[^:]*:\s*/, '').replace(/[.]+$/, '')) + ').</li>';
    if (s.cardio) h += '<li><b>Cardio:</b> 15 min al final, intensidad moderada.</li>';
    return h + '</ul></section>';
  }

  function vSession(s) {
    var ph = P.PHASES[s.phase] || P.PHASES[3];
    var h = ui.focus ? '' : header();
    h += '<div class="sess-h"><button class="icon-b back" data-a="closeSession" aria-label="Volver">‹</button><div class="sess-tt"><div class="b">' + esc(s.title) + '</div><div class="muted">' + esc(L.fmtDow(s.date)) + (s.type === 'initial' ? ' · sesión inicial' : s.type === 'extra' ? ' · extraordinario' : '') + '</div></div>' +
      '<button class="btn sm ghost" data-a="toggleFocus">' + (ui.focus ? 'Salir de enfoque' : 'Modo enfoque') + '</button></div>';
    if (s.partialInfo) h += '<div class="card warn-c small">Sesión con información parcial. Solo se registraron las cargas y repeticiones reportadas; el número de series no se registró. El peso de la barra está ' + (S.settings.barConfirmed ? 'confirmado en ' + S.settings.barWeight + ' kg.' : 'pendiente de confirmar (se asume 20 kg solo como estimación).') + '</div>';
    h += objectiveHtml(s);
    // cronómetro / duración
    h += '<section class="card sw"><div><div class="k">Tiempo de entrenamiento</div>';
    if (s.startedAt) h += '<div class="sw-t" id="sw-elapsed" data-sid="' + s.id + '">' + hms((s.endedAt || Date.now()) - s.startedAt) + '</div>';
    else h += '<div class="sw-t dim">—</div>';
    h += '</div><div class="sw-r">';
    if (!s.startedAt && s.date === L.today() && !s.endedAt) h += '<button class="btn sm" data-a="startClock">Iniciar</button>';
    h += '<label class="mini">Duración (min)<input class="in" inputmode="numeric" data-in="sDur" value="' + esc(s.durationMin) + '" placeholder="' + (s.startedAt && !s.endedAt ? 'auto' : 'min') + '"></label></div></section>';
    // fase
    h += '<section class="card"><div class="k">Tipo de semana</div><div class="chips">';
    P.PHASE_ORDER.forEach(function (n) { h += '<button class="chip' + (s.phase === n ? ' on' : '') + '" data-a="setPhase" data-v="' + n + '">' + P.PHASES[n].name + '</button>'; });
    h += '</div><ul class="tips">' + ph.tips.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    var ci = L.cycleInfo(s.date);
    if (ci && s.type === 'scheduled') {
      var ov = S.weekOverrides[L.weekKey(ci)];
      h += '<div class="muted small">Semana ' + ci.week + ' del ciclo ' + ci.n + (ov ? ' · tipo de semana ajustado a ' + P.PHASES[ov].name : ' · planeada: ' + P.PHASES[L.plannedPhase(ci)].name) + '. Cambiar el tipo aquí aplica a toda la semana (por ejemplo, mantener volumen o hacer descarga si la recuperación no es suficiente).</div>';
    }
    h += '</section>';
    if (s.mobility) h += '<button class="card row-c check-row' + (s.mobilityDone ? ' on' : '') + '" data-a="toggleMobility"><div><div class="k">Movilidad · calentamiento</div><div>' + esc(s.mobility) + '</div></div><span class="ck">' + (s.mobilityDone ? '✓' : '') + '</span></button>' + videoLink(null, 'movilidad ' + s.mobility.replace(/^[^:]*:\s*/, '').replace(/[.]+$/, ''), 'Ver ejemplos de movilidad');
    // energía previa
    var drec = L.dayRec(s.date);
    h += '<section class="card"><div class="k">Energía antes del entrenamiento</div>' + scale10('dayScale', 'energyPre', drec.energyPre, s.date) + '</section>';
    // ejercicios
    var firstOpen = -1; s.exercises.forEach(function (e, i) { if (firstOpen < 0 && e.status === 'pending') firstOpen = i; });
    s.exercises.forEach(function (e, i) { h += exCard(s, e, i, firstOpen); });
    h += '<button class="btn ghost wide" data-a="addEx">+ Agregar ejercicio</button>';
    // cardio
    h += cardioBlock(s);
    h += '<section class="card"><div class="k">Energía después del entrenamiento</div>' + scale10('dayScale', 'energyPost', drec.energyPost, s.date) + '</section>';
    h += '<section class="card"><div class="k">Observaciones de la sesión</div><textarea class="in ta" data-in="sNotes" rows="3" placeholder="Opcional">' + esc(s.notes) + '</textarea></section>';
    // acciones
    h += '<div class="actions">';
    if (!s.endedAt) h += '<button class="btn big" data-a="finishSession">Terminar entrenamiento</button>';
    else h += '<button class="btn big" data-a="showSummary">Resumen y compartir</button>';
    h += '<button class="btn ghost wide" data-a="toggleManual">' + (s.manualComplete ? 'Quitar marca de completado manual' : 'Marcar como completado') + '</button>';
    h += '<button class="btn danger wide" data-a="deleteSession">Eliminar sesión</button></div>';
    return h;
  }
  function loadLabel(e) {
    var u = e.unit || 'kg';
    switch (e.loadType) {
      case 'side': return u + '/lado';
      case 'db': return u + '/manc.';
      case 'assist': return u + ' asist.';
      case 'bw': return '+' + u;
      case 'time': return '';
      default: return u;
    }
  }
  function exCard(s, e, i, firstOpen) {
    var key = s.id + ':' + i;
    var open = ui.openEx[key] !== undefined ? ui.openEx[key] : i === firstOpen;
    var logged = L.loggedSets(e); var doneN = logged.filter(function (st) { return st.done; }).length;
    var ts = e.targetSets || { min: e.sets.length, max: e.sets.length };
    var stCls = { done: 'ok', skipped: 'mute', substituted: 'gold', pending: '' }[e.status] || '';
    var stTxt = { done: 'Completado', skipped: 'Omitido', substituted: 'Sustituido', pending: e.setsUnknown ? '' : doneN + '/' + (ts.min === ts.max ? ts.max : ts.min + '-' + ts.max) }[e.status];
    var ph = P.PHASES[s.phase] || P.PHASES[3];
    var h = '<section class="card ex' + (open ? ' open' : '') + ' st-' + e.status + '">';
    h += '<button class="ex-h" data-a="toggleEx" data-i="' + i + '"><div><div class="b">' + esc(e.status === 'substituted' && e.sub ? e.sub.name : e.name) + '</div><div class="muted small">' +
      (e.status === 'substituted' ? 'Programado: ' + esc(e.name) + ' · ' : '') +
      (e.setsUnknown ? 'Series no registradas' : (ts.min === ts.max ? ts.max : ts.min + '-' + ts.max) + ' × ' + esc(e.reps || '—') + (e.loadType === 'time' ? ' s' : '') + (e.perSide ? ' por lado' : '') + ' · RIR ' + ph.rir + (e.restText ? ' · ' + esc(e.restText) : '')) +
      '</div></div><span class="badge ' + stCls + '">' + esc(stTxt || '') + '</span></button>';
    if (!open) return h + '</section>';
    h += '<div class="ex-b">';
    var prev = L.previousEntry(L.exKey(e), s);
    if (prev) {
      h += '<div class="prev"><div><span class="k">Anterior · ' + esc(L.fmtShort(prev.date)) + '</span> ' + esc((prev.ex.sets || []).filter(function (st) { return L.hasNum(st.w) || L.hasNum(st.reps); }).map(function (st) { return L.fmtSet(prev.ex, st); }).join(' · ') || 'sin series') +
        (prev.ex.setsUnknown ? ' <span class="muted">(series no registradas)</span>' : '') + '</div>' +
        (prev.ex.loadType !== 'bw' && prev.ex.loadType !== 'time' ? '<button class="btn sm ghost" data-a="copyPrev" data-i="' + i + '">Copiar cargas</button>' : '') + '</div>';
    } else h += '<div class="prev muted">Sin registro anterior de este ejercicio.</div>';
    if (e.cue && e.status !== 'substituted') h += '<div class="cue">' + esc(e.cue) + '</div>';
    h += videoLink(e.status === 'substituted' && e.sub ? null : e.exId, (e.status === 'substituted' && e.sub ? e.sub.name : e.name) + ' técnica', 'Ver técnica');
    var rec = L.recommendation(e, s);
    if (rec.text) h += '<div class="rec ' + rec.kind + '">' + esc(rec.text) + '</div>';
    var hist = S.historical.filter(function (x) { return x.exIds.indexOf(e.exId) >= 0 && e.status !== 'substituted'; });
    hist.forEach(function (x) { h += '<div class="hist">Marca histórica (antes de la pausa): ' + esc(x.text) + ' — referencia, no carga actual.</div>'; });
    // tipo de carga y unidad
    if (!e.noLoad) {
    h += '<div class="ex-cfg"><select class="in sel" data-ch="loadType" data-i="' + i + '">';
    Object.keys(P.LOAD_TYPES).forEach(function (k) { h += '<option value="' + k + '"' + (e.loadType === k ? ' selected' : '') + '>' + P.LOAD_TYPES[k].label + '</option>'; });
    h += '</select>';
    if (e.loadType !== 'time') h += '<div class="seg"><button class="' + (e.unit !== 'lb' ? 'on' : '') + '" data-a="unit" data-i="' + i + '" data-v="kg">kg</button><button class="' + (e.unit === 'lb' ? 'on' : '') + '" data-a="unit" data-i="' + i + '" data-v="lb">lb</button></div>';
    h += '</div>';
    } else h += '<div class="muted small">Solo peso corporal.</div>';
    if (e.loadType === 'side' && e.equip === 'barbell') h += '<div class="muted small">Total = 2 × peso por lado + barra (' + S.settings.barWeight + ' kg' + (S.settings.barConfirmed ? '' : ', pendiente de confirmar') + ').</div>';
    // series
    var isTime = e.loadType === 'time' || !!e.noLoad;
    h += '<div class="set-hd"><span>#</span><span>Anterior</span>' + (isTime ? '<span></span>' : '<span>Peso ' + esc(loadLabel(e)) + '</span>') + '<span>' + (e.loadType === 'time' ? 'Seg' : 'Reps') + '</span><span>RIR</span><span></span></div>';
    var prevSets = prev ? (prev.ex.sets || []).filter(function (st) { return L.hasNum(st.w) || L.hasNum(st.reps); }) : [];
    e.sets.forEach(function (st, j) {
      var ps = prevSets[j];
      var opt = j >= ts.min && !e.setsUnknown;
      h += '<div class="set-row' + (st.done ? ' done' : '') + '"><span class="set-n">' + (j + 1) + (opt ? '<small>opc</small>' : '') + '</span>' +
        '<span class="set-prev">' + (ps ? esc(shortSet(prev.ex, ps)) : '—') + '</span>' +
        (isTime ? '<span></span>' : '<input class="in" inputmode="decimal" enterkeyhint="next" data-in="w" data-i="' + i + '" data-j="' + j + '" value="' + esc(st.w) + '" placeholder="' + (ps && L.hasNum(ps.w) ? esc(ps.w) : (e.loadType === 'bw' ? '0' : '')) + '" aria-label="Peso serie ' + (j + 1) + '">') +
        '<input class="in" inputmode="numeric" enterkeyhint="next" data-in="reps" data-i="' + i + '" data-j="' + j + '" value="' + esc(st.reps) + '" placeholder="' + (ps && L.hasNum(ps.reps) ? esc(ps.reps) : '') + '" aria-label="Repeticiones serie ' + (j + 1) + '">' +
        '<input class="in rir" inputmode="numeric" data-in="rir" data-i="' + i + '" data-j="' + j + '" value="' + esc(st.rir) + '" placeholder="–" aria-label="RIR serie ' + (j + 1) + '">' +
        '<button class="chk' + (st.done ? ' on' : '') + '" data-a="setDone" data-i="' + i + '" data-j="' + j + '" aria-label="Serie completada">✓</button></div>';
    });
    h += '<div class="row-btns"><button class="btn sm ghost" data-a="addSet" data-i="' + i + '">+ Serie</button>' + (e.sets.length ? '<button class="btn sm ghost" data-a="delSet" data-i="' + i + '">− Serie</button>' : '') + '</div>';
    // descanso
    h += '<div class="rest-r"><span class="k">Descanso</span>';
    [60, 75, 90, 105, 120].forEach(function (sec) { h += '<button class="chip' + ((e.rest || S.settings.restDefault) === sec ? ' on' : '') + '" data-a="restStart" data-i="' + i + '" data-v="' + sec + '">' + sec + 's</button>'; });
    h += '</div>';
    // estado
    h += '<div class="row-btns st-btns"><button class="btn sm' + (e.status === 'done' ? ' okb' : ' ghost') + '" data-a="exStatus" data-i="' + i + '" data-v="done">Completado</button>' +
      '<button class="btn sm' + (e.status === 'skipped' ? ' on-mute' : ' ghost') + '" data-a="exStatus" data-i="' + i + '" data-v="skipped">Omitir</button>' +
      '<button class="btn sm' + (e.status === 'substituted' ? ' on-gold' : ' ghost') + '" data-a="subEx" data-i="' + i + '">' + (e.status === 'substituted' ? 'Cambiar sustituto' : 'Sustituir') + '</button></div>';
    if (e.status === 'substituted') h += '<button class="btn sm ghost" data-a="unsubEx" data-i="' + i + '">Volver al ejercicio programado</button>';
    h += '<textarea class="in ta" rows="2" data-in="exNotes" data-i="' + i + '" placeholder="Observaciones (opcional)">' + esc(e.notes) + '</textarea>';
    if (s.type !== 'scheduled' || !e.progSets) h += '<button class="link danger-t" data-a="removeEx" data-i="' + i + '">Quitar ejercicio de esta sesión</button>';
    h += '</div></section>';
    return h;
  }
  function shortSet(e, st) {
    var w = L.hasNum(st.w) ? L.fmtNum(st.w) : '';
    if (e.loadType === 'time') return (L.hasNum(st.reps) ? st.reps : '—') + 's';
    if (e.loadType === 'bw') return (w && +w > 0 ? '+' + w + '×' : '') + (L.hasNum(st.reps) ? st.reps : '—');
    return (w || '—') + '×' + (L.hasNum(st.reps) ? st.reps : '—');
  }
  function cardioBlock(s) {
    if (!s.cardio) return '<button class="btn ghost wide" data-a="addCardio">+ Agregar cardio</button>';
    var c = s.cardio; var h = '<section class="card"><div class="k">Cardio · 15 min' + (c.planned ? ' programados' : '') + '</div>';
    h += '<div class="chips">';
    ['costal', 'airbike'].forEach(function (k) { h += '<button class="chip' + (c.type === k ? ' on' : '') + '" data-a="cardioType" data-v="' + k + '">' + P.CARDIO[k].label + '</button>'; });
    h += '</div>';
    if (c.type) {
      h += '<div class="muted small">' + esc(P.CARDIO[c.type].desc) + '</div>';
      var ct = S.timers.cardio;
      if (ct && ct.sessionId === s.id) {
        var cp = cardioPhase(ct);
        h += '<div id="ct-box" class="ct-box ' + (cp.p && cp.p.kind === 'work' ? 'work' : 'rest') + '"><div id="ct-phase" class="ct-ph">' + esc(cp.p ? cp.p.label : 'Terminado') + '</div><div id="ct-left" class="ct-left">' + mmss(cp.left) + '</div><div id="ct-total" class="muted">' + mmss(cp.el) + ' / ' + mmss(cardioTotal(ct.type)) + '</div></div>';
        h += '<div class="row-btns"><button class="btn sm ghost" data-a="cardioPause">' + (ct.pausedAt ? 'Reanudar' : 'Pausar') + '</button><button class="btn sm" data-a="cardioStop">Terminar y guardar</button></div>';
      } else h += '<button class="btn wide" data-a="cardioStart">Iniciar temporizador ' + (c.type === 'costal' ? 'de rounds' : 'de Air Bike') + '</button>';
    }
    h += '<div class="grid2"><label class="mini">Duración (min)<input class="in" inputmode="decimal" data-in="cMin" value="' + esc(c.minutes) + '"></label>';
    if (c.type === 'costal') h += '<label class="mini">Rounds completados<input class="in" inputmode="numeric" data-in="cRounds" value="' + esc(c.rounds) + '"></label>';
    h += '</div><div class="k">Intensidad percibida (1-10)</div>' + scale10('cardioRpe', '', c.rpe);
    h += '<div class="k">Cumplimiento</div><div class="chips">';
    [['full', 'Completo'], ['partial', 'Parcial'], ['no', 'No realizado']].forEach(function (x) { h += '<button class="chip' + (c.compliance === x[0] ? ' on' : '') + '" data-a="cardioComp" data-v="' + x[0] + '">' + x[1] + '</button>'; });
    h += '</div>' + (!c.planned ? '<button class="link danger-t" data-a="removeCardio">Quitar cardio</button>' : '') + '</section>';
    return h;
  }
  function scale10(action, field, val, date) {
    var h = '<div class="scale">';
    for (var n = 1; n <= 10; n++) h += '<button class="sc' + (val === n ? ' on' : '') + (n <= 3 ? ' e-lo' : n <= 6 ? ' e-mid' : n <= 8 ? ' e-hi' : ' e-top') + '" data-a="' + action + '" data-f="' + field + '" data-v="' + n + '"' + (date ? ' data-d="' + date + '"' : '') + '>' + n + '</button>';
    return h + '</div>';
  }

  /* resumen de sesión */
  function summaryHtml(s) {
    var dur = L.hasNum(s.durationMin) ? s.durationMin : (s.startedAt && s.endedAt ? Math.round((s.endedAt - s.startedAt) / 60000) : null);
    var exDone = s.exercises.filter(function (e) { return e.status === 'done' || e.status === 'substituted'; }).length;
    var sets = 0; s.exercises.forEach(function (e) { if (!e.setsUnknown) sets += L.loggedSets(e).length; });
    var h = '<div class="sum-g"><div><div class="tk">Duración</div><div class="tv">' + (dur !== null ? dur + '<small> min</small>' : '—') + '</div></div>' +
      '<div><div class="tk">Ejercicios</div><div class="tv">' + exDone + '<small> / ' + s.exercises.length + '</small></div></div>' +
      '<div><div class="tk">Series</div><div class="tv">' + sets + '</div></div>' +
      '<div><div class="tk">Cardio</div><div class="tv">' + (s.cardio && L.hasNum(s.cardio.minutes) ? s.cardio.minutes + '<small> min</small>' : '—') + '</div></div></div>';
    h += '<div class="k">Progreso respecto a la sesión anterior</div><ul class="sum-l">';
    s.exercises.forEach(function (e) {
      var t = L.topSet(e); var prev = L.previousEntry(L.exKey(e), s); var pt = prev ? L.topSet(prev.ex) : null;
      var cmp = '';
      if (t && pt && prev.ex.loadType === e.loadType) {
        var d = t.val - pt.val; var better = e.loadType === 'assist' ? d < 0 : d > 0;
        if (Math.abs(d) < 1e-9) cmp = t.reps > pt.reps ? '<span class="up">+' + (t.reps - pt.reps) + ' reps</span>' : t.reps < pt.reps ? '<span class="down">' + (t.reps - pt.reps) + ' reps</span>' : '<span class="muted">igual</span>';
        else {
          var unit = (e.loadType === 'bw' || e.loadType === 'time') ? (e.loadType === 'time' ? ' s' : ' reps') : ' kg';
          cmp = '<span class="' + (better ? 'up' : 'down') + '">' + (d > 0 ? '+' : '') + L.round1(d) + unit + (e.loadType === 'assist' ? ' asist.' : '') + '</span>';
        }
      } else if (t) cmp = '<span class="muted">sin referencia comparable</span>';
      var pr = L.isPR(e, s) ? ' <span class="badge gold">Récord</span>' : '';
      var vol = L.volume(e);
      h += '<li><div><b>' + esc(L.exDisplayName(e)) + '</b>' + pr + '<div class="muted small">' + (e.status === 'skipped' ? 'Omitido' : esc(L.loggedSets(e).map(function (st) { return L.fmtSet(e, st); }).join(' · ') || 'sin series registradas')) + (vol ? ' · vol. ' + vol.kg + ' kg' + (vol.est ? ' (est.)' : '') : '') + '</div></div><div>' + cmp + '</div></li>';
    });
    h += '</ul>';
    if (s.cardio && s.cardio.type) h += '<div class="muted">Cardio: ' + P.CARDIO[s.cardio.type].label + (L.hasNum(s.cardio.minutes) ? ' · ' + s.cardio.minutes + ' min' : '') + (L.hasNum(s.cardio.rpe) ? ' · RPE ' + s.cardio.rpe : '') + (L.hasNum(s.cardio.rounds) ? ' · ' + s.cardio.rounds + ' rounds' : '') + '</div>';
    return h;
  }

  /* ============ CALENDARIO ============ */
  var ST_TXT = { done: 'Completado', partial: 'Parcial', missed: 'No realizado', scheduled: 'Programado', rest: 'Descanso', none: '' };
  function vCal() {
    var t = L.today();
    if (!ui.calMonth) ui.calMonth = L.monthStart(t);
    if (!ui.calSel) ui.calSel = t;
    var m0 = ui.calMonth, first = L.monday(m0), end = L.monthEnd(m0);
    var h = header('Calendario');
    h += '<div class="cal-nav"><button class="icon-b" data-a="calMonth" data-v="-1" aria-label="Mes anterior">‹</button><div class="b">' + esc(L.monthName(m0)) + '</div><button class="icon-b" data-a="calMonth" data-v="1" aria-label="Mes siguiente">›</button><button class="btn sm ghost" data-a="calToday">Hoy</button></div>';
    h += '<div class="cal"><div class="cal-hd">' + ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div><div class="cal-g">';
    for (var d = first; d <= end || L.dow(d) !== 1; d = L.addDays(d, 1)) {
      var inM = d.slice(0, 7) === m0.slice(0, 7);
      var st = L.dayStatus(d);
      h += '<button class="cd s-' + st.status + (inM ? '' : ' out') + (st.isToday ? ' today' : '') + (st.extra ? ' extra' : '') + (d === ui.calSel ? ' sel' : '') + '" data-a="calSel" data-v="' + d + '"><span class="dn">' + L.parse(d).getDate() + '</span><i></i></button>';
    }
    h += '</div></div>';
    h += '<div class="legend"><span><i class="lg s-scheduled"></i>Programado</span><span><i class="lg s-done"></i>Completado</span><span><i class="lg s-partial"></i>Parcial</span><span><i class="lg s-missed"></i>No realizado</span><span><i class="lg s-rest"></i>Descanso</span><span><i class="lg extra"></i>Extraordinario</span><span><i class="lg today"></i>Hoy</span></div>';
    h += dayDetail(ui.calSel);
    return h;
  }
  function dayDetail(d) {
    var st = L.dayStatus(d); var rec = L.dayRec(d);
    var h = '<section class="card day-d"><div class="k">' + esc(L.fmtLong(d)) + '</div>';
    if (d < P.PROGRAM_START) return h + '<div class="muted">Antes del inicio del programa (1 de diciembre de 2026).</div></section>';
    h += '<div class="muted small">' + esc(phaseLine(d)) + '</div>';
    if (st.template) h += '<div class="b mt">' + esc(st.template.name) + ' <span class="badge ' + ({ done: 'ok', partial: 'warn', missed: 'bad', scheduled: '' }[st.status] || '') + '">' + ST_TXT[st.status] + '</span></div>';
    else h += '<div class="b mt">Descanso' + (st.sessions.length ? ' · con sesión extraordinaria' : '') + '</div>';
    st.sessions.forEach(function (s) {
      var n = s.exercises.filter(function (e) { return e.status === 'done' || e.status === 'substituted'; }).length;
      h += '<button class="sub-c" data-a="openSession" data-v="' + s.id + '"><div><b>' + esc(s.title) + '</b>' + (s.type !== 'scheduled' ? ' <span class="badge gold">' + (s.type === 'initial' ? 'Inicial' : 'Extra') + '</span>' : '') + '<div class="muted small">' + statusText(s) + ' · ' + n + '/' + s.exercises.length + ' ejercicios' + (s.cardio && L.hasNum(s.cardio.minutes) ? ' · cardio ' + s.cardio.minutes + ' min' : '') + (s.partialInfo ? ' · información parcial' : '') + '</div></div><span class="chev">›</span></button>';
    });
    h += '<div class="row-btns">';
    if (st.template) {
      var sch = st.sessions.filter(function (s) { return s.type === 'scheduled'; })[0];
      if (!sch) h += '<button class="btn sm" data-a="startDate" data-v="' + d + '">' + (d === L.today() ? 'Iniciar' : 'Registrar') + ' entrenamiento</button><button class="btn sm ghost" data-a="startHome" data-v="' + d + '">En casa</button>';
      if (d <= L.today()) h += '<button class="btn sm ghost" data-a="markDayDone" data-v="' + d + '">' + (st.status === 'done' ? 'Desmarcar completado' : 'Marcar completado') + '</button>';
    }
    h += '<button class="btn sm ghost" data-a="newExtra" data-v="' + d + '">+ Extraordinario</button></div>';
    if (d <= L.today()) {
      var c = L.compliance(d), m = L.compliance(d, 'meal');
      var pre = { yes: 'Sí', no: 'No', na: 'No aplicaba' }[rec.preworkout] || '—';
      h += '<div class="dd-g">' +
        '<div><span class="tk">Alimentación</span><b>' + pct(m.pct) + '</b></div>' +
        '<div><span class="tk">Hábitos</span><b>' + pct(c.pct) + '</b></div>' +
        '<div><span class="tk">Creatina</span><b>' + ({ done: '✓', na: 'N/A' }[L.habitState(d, 'creatina')] || 'Pendiente') + '</b></div>' +
        '<div><span class="tk">Preentreno</span><b>' + pre + '</b></div>' +
        '<div><span class="tk">Energía</span><b>' + (rec.energy || '—') + '</b></div>' +
        '<div><span class="tk">Sueño</span><b>' + (L.hasNum(rec.sleepHours) ? rec.sleepHours + ' h' : '—') + '</b></div>' +
        '<div><span class="tk">Dolor muscular</span><b>' + (rec.soreness || '—') + '</b></div>' +
        '<div><span class="tk">Peso</span><b>' + (L.hasNum(rec.bodyweight) ? rec.bodyweight + ' kg' : '—') + '</b></div></div>';
      var ml = []; S.habits.forEach(function (hb) { var m = (rec.meals || {})[hb.id]; if (m && m.text) ml.push((m.time ? m.time + ' · ' : '') + hb.label + ': ' + m.text); });
      (rec.extraMeals || []).forEach(function (m) { ml.push((m.time ? m.time + ' · ' : '') + 'Extra: ' + m.text); });
      if (ml.length) h += '<div class="k mt">Comidas registradas</div><ul class="man-l">' + ml.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
      if (rec.notes) h += '<div class="note">' + esc(rec.notes) + '</div>';
      h += '<button class="btn sm ghost" data-a="habitsGo" data-v="' + d + '">Editar hábitos de este día</button>';
    } else h += '<div class="muted small mt">Día futuro: no cuenta como incumplido.</div>';
    return h + '</section>';
  }

  /* ============ HÁBITOS ============ */
  function vHabits() {
    var t = L.today(); if (!ui.habDate) ui.habDate = t; var d = ui.habDate;
    var rec = L.dayRec(d); var training = L.isTrainingDay(d);
    var c = L.compliance(d), m = L.compliance(d, 'meal');
    var mon = L.monday(d);
    var wk = L.periodCompliance(mon, L.addDays(mon, 6)), mo = L.periodCompliance(L.monthStart(d), L.monthEnd(d));
    var h = header('Hábitos');
    h += '<div class="cal-nav"><button class="icon-b" data-a="habDay" data-v="-1" aria-label="Día anterior">‹</button><div class="b center">' + esc(L.fmtDow(d)) + (d === t ? ' · hoy' : '') + '<div class="muted small">' + (training ? 'Día de entrenamiento' : 'Día de descanso') + '</div></div><button class="icon-b" data-a="habDay" data-v="1" aria-label="Día siguiente">›</button>' + (d !== t ? '<button class="btn sm ghost" data-a="habToday">Hoy</button>' : '') + '</div>';
    if (d > t) h += '<div class="card warn-c small">Fecha futura: puedes revisarla, pero no se cuenta en los porcentajes hasta que llegue.</div>';
    h += '<div class="rings"><div class="ring-w"><div class="ring" style="--p:' + (c.pct || 0) + '"><b>' + pct(c.pct) + '</b></div><span>Hoy</span></div>' +
      '<div class="ring-w"><div class="ring" style="--p:' + (m.pct || 0) + '"><b>' + pct(m.pct) + '</b></div><span>Alimentación</span></div>' +
      '<div class="ring-w"><div class="ring" style="--p:' + (wk.pct || 0) + '"><b>' + pct(wk.pct) + '</b></div><span>Semana</span></div>' +
      '<div class="ring-w"><div class="ring" style="--p:' + (mo.pct || 0) + '"><b>' + pct(mo.pct) + '</b></div><span>Mes</span></div></div>';
    h += '<div class="muted small center">Los elementos marcados como N/A no cuentan en el porcentaje.</div>';
    var meals = rec.meals || {};
    h += '<section class="card list">';
    S.habits.forEach(function (hb) {
      var st = (rec.habits || {})[hb.id];
      var applies = L.habitApplies(hb, d) || st === 'na';
      if (hb.trainingOnly && !training && st !== 'done') {
        h += '<div class="hb na"><span class="hb-t">' + esc(hb.time) + '</span><span class="hb-l">' + esc(hb.label) + '<small>Descanso · no aplica</small></span></div>'; return;
      }
      h += '<div class="hb' + (st === 'done' ? ' on' : st === 'na' ? ' na' : '') + '"><span class="hb-t">' + esc(hb.time) + '</span><button class="hb-l" data-a="habit" data-v="' + hb.id + '">' + esc(hb.label) + (st === 'na' ? '<small>No aplica</small>' : (hb.naOnRest && !training ? '<small>Día de descanso: puedes marcar N/A</small>' : '')) + (meals[hb.id] && meals[hb.id].text ? '<small class="meal-t">' + (meals[hb.id].time ? esc(meals[hb.id].time) + ' · ' : '') + esc(meals[hb.id].text) + '</small>' : '') + '</button>' +
        '<button class="na-b' + (st === 'na' ? ' on' : '') + '" data-a="habitNA" data-v="' + hb.id + '">N/A</button>' + (hb.cat === 'meal' ? '<button class="note-b' + (meals[hb.id] && meals[hb.id].text ? ' on' : '') + '" data-a="mealNote" data-v="' + hb.id + '" aria-label="Anotar comida">✎</button>' : '') + '<button class="ck-b' + (st === 'done' ? ' on' : '') + '" data-a="habit" data-v="' + hb.id + '" aria-label="Marcar ' + esc(hb.label) + '">✓</button></div>';
      void applies;
    });
    h += '</section><div class="muted small center">✎ en cada comida: anota qué comiste (opcional, sin contar calorías).</div>';
    h += '<section class="card"><div class="k">Otras comidas o snacks</div>';
    (rec.extraMeals || []).forEach(function (m, i) { h += '<div class="xm"><span class="hb-t">' + esc(m.time || '') + '</span><span class="xm-t">' + esc(m.text) + '</span><button class="icon-b sm danger-t" data-a="delExtraMeal" data-i="' + i + '" aria-label="Eliminar">×</button></div>'; });
    if (!(rec.extraMeals || []).length) h += '<div class="muted small">Sin registros. No afectan el porcentaje de cumplimiento.</div>';
    h += '<button class="btn sm ghost" data-a="addExtraMeal">+ Agregar comida</button></section>';
    h += '<section class="card"><div class="k">Preentreno (opcional, no afecta el cumplimiento)</div><div class="chips">';
    [['yes', 'Sí tomé'], ['no', 'No tomé'], ['na', 'No aplicaba']].forEach(function (x) { h += '<button class="chip' + (rec.preworkout === x[0] ? ' on' : '') + '" data-a="preworkout" data-v="' + x[0] + '">' + x[1] + '</button>'; });
    h += '</div></section>';
    h += '<section class="card"><div class="k">Energía del día ' + (rec.energy ? '· ' + energyLabel(rec.energy) : '') + '</div>' + scale10('dayScale', 'energy', rec.energy, d) +
      '<div class="scale-l"><span>1-3 baja</span><span>4-6 regular</span><span>7-8 buena</span><span>9-10 excelente</span></div></section>';
    h += '<section class="card"><div class="k">Sueño (noche anterior)</div><div class="grid2"><label class="mini">Horas<input class="in" inputmode="decimal" data-in="day" data-f="sleepHours" value="' + esc(rec.sleepHours) + '" placeholder="7.5"></label>' +
      '<label class="mini">Hora en que me dormí<input class="in" type="time" data-ch="dayTime" data-f="sleepTime" value="' + esc(rec.sleepTime || '') + '"></label></div><div class="chips">';
    [6, 6.5, 7, 7.5, 8, 8.5, 9].forEach(function (v) { h += '<button class="chip' + (+rec.sleepHours === v ? ' on' : '') + '" data-a="sleepQuick" data-v="' + v + '">' + v + ' h</button>'; });
    h += '</div></section>';
    h += '<section class="card"><div class="k">Dolor muscular (1-10)</div>' + scale10('dayScale', 'soreness', rec.soreness, d) + '</section>';
    h += '<section class="card"><div class="k">Energía en el entrenamiento</div><div class="grid2"><div><div class="muted small">Antes</div>' + miniScale('energyPre', rec.energyPre, d) + '</div><div><div class="muted small">Después</div>' + miniScale('energyPost', rec.energyPost, d) + '</div></div></section>';
    h += '<section class="card"><div class="k">Peso corporal (kg)</div><input class="in" inputmode="decimal" data-in="day" data-f="bodyweight" value="' + esc(rec.bodyweight) + '" placeholder="Opcional"></section>';
    h += '<section class="card"><div class="k">Observaciones personales</div><textarea class="in ta" rows="3" data-in="day" data-f="notes" placeholder="Opcional">' + esc(rec.notes) + '</textarea></section>';
    return h;
  }
  function miniScale(field, val, d) {
    var o = '<select class="in sel" data-ch="daySel" data-f="' + field + '" data-d="' + d + '"><option value="">—</option>';
    for (var n = 1; n <= 10; n++) o += '<option value="' + n + '"' + (val === n ? ' selected' : '') + '>' + n + '</option>';
    return o + '</select>';
  }

  /* ============ PROGRESO ============ */
  function rangeDates() {
    var t = L.today();
    if (ui.range === 'week') { var m = L.monday(t); return { from: m, to: L.addDays(m, 6) }; }
    if (ui.range === 'month') return { from: L.monthStart(t), to: L.monthEnd(t) };
    var first = P.PROGRAM_START; return { from: first, to: t > first ? t : first };
  }
  function buckets(r) {
    var t = L.today(); var out = [];
    if (ui.range === 'week') { L.range(r.from, r.to).forEach(function (d) { out.push({ label: L.DOWS_S[L.dow(d)], from: d, to: d, future: d > t }); }); return out; }
    var m = L.monday(r.from);
    for (var d = m; d <= r.to; d = L.addDays(d, 7)) out.push({ label: L.fmtShort(d), from: d < r.from ? r.from : d, to: L.addDays(d, 6) > r.to ? r.to : L.addDays(d, 6), future: d > t });
    return out;
  }
  function vProg() {
    var r = rangeDates(); var t = L.today(); var to = r.to > t ? t : r.to;
    var h = header('Progreso');
    h += '<div class="seg wide">' + [['week', 'Semana'], ['month', 'Mes'], ['all', 'Todo']].map(function (x) { return '<button class="' + (ui.range === x[0] ? 'on' : '') + '" data-a="range" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>';
    // resumen automático
    h += '<section class="card"><div class="k">Resumen automático</div>' + summaryText('Esta semana', L.monday(t), L.addDays(L.monday(t), 6)) + summaryText('Este mes', L.monthStart(t), L.monthEnd(t)) + '</section>';
    // metas
    h += '<h2 class="st">Metas <button class="link" data-a="tab" data-v="settings">editar</button></h2><section class="card list">' + S.goals.map(goalRow).join('') + '<div class="muted small">Metas orientativas: no deben alcanzarse a costa de la recuperación.</div></section>';
    // gráficas
    var bs = buckets(r);
    var days = r.from <= to ? L.range(r.from < P.PROGRAM_START ? P.PROGRAM_START : r.from, to) : [];
    h += '<h2 class="st">Gráficas</h2>';
    var bw = L.bodyweights().filter(function (x) { return x.date >= r.from && x.date <= r.to; }).map(function (x) { return { label: L.fmtShort(x.date), y: +x.v }; });
    h += chartCard('Peso corporal (kg)', C.line(bw, { goal: S.settings.targetWeight, title: 'Peso corporal', empty: 'Registra tu peso en Hábitos para ver su evolución.' }));
    h += chartCard('Entrenamientos completados', C.bars(bs.filter(function (b) { return !b.future; }).map(function (b) { return { label: b.label, y: L.countSessions(b.from, b.to).completed }; }), { showZero: true, title: 'Entrenamientos' }));
    var dayOrWeek = function (fn) { return ui.range === 'all' ? bs.filter(function (b) { return !b.future; }).map(function (b) { return { label: b.label, y: fn(b.from, b.to) }; }) : days.map(function (d) { return { label: ui.range === 'week' ? L.DOWS_S[L.dow(d)] : String(L.parse(d).getDate()), y: fn(d, d) }; }); };
    h += chartCard('Cumplimiento de alimentación (%)', C.bars(dayOrWeek(function (a, b) { return L.periodCompliance(a, b, 'meal').pct; }), { goal: 90, max: 100, showZero: true, title: 'Alimentación' }));
    h += chartCard('Cumplimiento de creatina (%)', C.bars(dayOrWeek(function (a, b) { return L.periodHabit(a, b, 'creatina').pct; }), { goal: 100, max: 100, showZero: true, title: 'Creatina' }));
    var sl = days.map(function (d) { var x = S.days[d]; return { label: L.fmtShort(d), y: x && L.hasNum(x.sleepHours) ? +x.sleepHours : null }; });
    h += chartCard('Horas de sueño', C.line(sl, { band: [7, 9], title: 'Sueño', empty: 'Sin registros de sueño en este periodo.' }));
    var en = days.map(function (d) { var x = S.days[d]; return { label: L.fmtShort(d), y: x && x.energy ? x.energy : null }; });
    h += chartCard('Nivel de energía (1-10)', C.line(en, { min: 1, max: 10, title: 'Energía', empty: 'Sin registros de energía en este periodo.' }));
    var cardioB = (ui.range === 'week' ? bs : bs).filter(function (b) { return !b.future; }).map(function (b) {
      var m = 0; S.sessions.forEach(function (s) { if (s.date >= b.from && s.date <= b.to && s.cardio && L.hasNum(s.cardio.minutes)) m += +s.cardio.minutes; }); return { label: b.label, y: m };
    });
    h += chartCard('Minutos de cardio' + (ui.range === 'week' ? '' : ' por semana'), C.bars(cardioB, { goal: ui.range === 'week' ? 0 : 30, title: 'Cardio', empty: 'Sin cardio registrado en este periodo.' }));
    var durs = S.sessions.filter(function (s) { return s.date >= r.from && s.date <= r.to; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; })
      .map(function (s) { var d = L.hasNum(s.durationMin) ? +s.durationMin : (s.startedAt && s.endedAt ? Math.round((s.endedAt - s.startedAt) / 60000) : null); return { label: L.fmtShort(s.date), y: d }; });
    h += chartCard('Duración de entrenamientos (min)', C.line(durs, { band: [60, 90], title: 'Duración', empty: 'Sin duraciones registradas en este periodo.' }));
    var fondos = L.exerciseHistory('fondos').filter(function (x) { return x.ex.loadType === 'assist' && x.date >= r.from && x.date <= r.to; }).reverse()
      .map(function (x) { var tsx = L.topSet(x.ex); return tsx ? { label: L.fmtShort(x.date), y: L.round1(tsx.val) } : null; }).filter(Boolean);
    h += chartCard('Asistencia en fondos (kg · menos es mejor)', C.line(fondos, { goal: 24, min: 0, title: 'Fondos', empty: 'Sin registros de fondos en este periodo.' }));
    h += trends(days);
    // ejercicio
    h += '<h2 class="st">Historial por ejercicio</h2><section class="card"><select class="in sel" data-ch="progEx">';
    L.allExerciseKeys().forEach(function (k) { h += '<option value="' + esc(k.key) + '"' + (k.key === ui.progEx ? ' selected' : '') + '>' + esc(k.name) + (k.n ? ' (' + k.n + ')' : '') + '</option>'; });
    h += '</select>' + exerciseDetail(ui.progEx, r) + '</section>';
    // récords
    h += '<h2 class="st">Récords</h2><section class="card">' + recordsHtml() + '</section>';
    return h;
  }
  function chartCard(title, svg) { return '<section class="card ch"><div class="k">' + esc(title) + '</div>' + svg + '</section>'; }
  function summaryText(label, from, to) {
    var st = L.periodStats(from, to);
    var items = [];
    items.push('Entrenamientos: <b>' + st.sessions.completed + '</b> completados' + (st.sessions.partial ? ', ' + st.sessions.partial + ' parciales' : '') + ' de ' + st.sessions.scheduledToDate + ' programados a la fecha (' + st.sessions.scheduled + ' en total).');
    if (st.sets) items.push('Series registradas: <b>' + st.sets + '</b>.');
    items.push('Alimentación: <b>' + pct(st.nutrition.pct) + '</b> · Hábitos: <b>' + pct(st.habits.pct) + '</b> · Creatina: <b>' + st.creatine.done + '/' + st.creatine.total + '</b> días.');
    if (st.cardio) items.push('Cardio: <b>' + L.round1(st.cardio) + ' min</b>.');
    if (st.sleep !== null) items.push('Sueño promedio: <b>' + fmt1(st.sleep) + ' h</b>.');
    if (st.energy !== null) items.push('Energía promedio: <b>' + fmt1(st.energy) + '/10</b>.');
    if (st.avgDuration !== null) items.push('Duración promedio: <b>' + Math.round(st.avgDuration) + ' min</b>.');
    if (st.bwN >= 2) items.push('Peso corporal: ' + st.bwStart + ' → <b>' + st.bwEnd + ' kg</b> (' + (st.bwEnd - st.bwStart >= 0 ? '+' : '') + L.round1(st.bwEnd - st.bwStart) + ').');
    else if (st.bwN === 1) items.push('Peso corporal: <b>' + st.bwEnd + ' kg</b> (un registro).');
    if (st.prs.length) items.push('Récords: <b>' + esc(st.prs.join(', ')) + '</b>.');
    return '<div class="sum-b"><div class="b">' + label + '</div><ul>' + items.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></div>';
  }
  function goalProgress(g) {
    var t = L.today(); var cur = null, prog = null, text = '';
    if (g.kind === 'lift' || g.kind === 'assist') {
      var h = L.exerciseHistory(g.exId); var best = null, est = false;
      h.forEach(function (x) {
        if (x.ex.loadType !== (g.kind === 'assist' ? 'assist' : x.ex.loadType)) return;
        if (g.kind === 'lift' && (x.ex.loadType === 'assist' || x.ex.loadType === 'bw' || x.ex.loadType === 'time')) return;
        L.loggedSets(x.ex).forEach(function (st) {
          if (+st.reps < (g.minReps || 1)) return; var k = L.effKg(x.ex, st); if (!k) return;
          if (best === null || (g.kind === 'assist' ? k.kg < best : k.kg > best)) { best = k.kg; est = k.est; }
        });
      });
      if (best !== null) {
        cur = L.round1(best);
        prog = g.kind === 'assist' ? (g.startVal - best) / (g.startVal - g.targetVal) : (best - g.startVal) / (g.targetVal - g.startVal);
        text = cur + ' kg' + (g.kind === 'assist' ? ' asist.' : '') + (est ? ' (estimado: barra pendiente)' : '');
      }
    } else if (g.kind === 'bodyweight') {
      var bws = L.bodyweights();
      if (bws.length) { cur = bws[bws.length - 1].v; var st0 = L.hasNum(g.startVal) ? g.startVal : bws[0].v; prog = st0 >= g.targetVal ? 1 : (cur - st0) / (g.targetVal - st0); text = cur + ' kg' + (bws.length < 2 && !L.hasNum(g.startVal) ? ' · punto de partida' : ''); if (bws.length < 2 && !L.hasNum(g.startVal)) prog = 0; }
    } else if (g.kind === 'sessions') {
      var ci = L.cycleInfo(t);
      if (ci) { var c = L.countSessions(ci.start, L.addDays(ci.start, 27)); cur = c.completed; prog = cur / g.targetVal; text = cur + ' de ' + g.targetVal + ' (ciclo ' + ci.n + ')'; }
    } else if (g.kind === 'creatine') {
      var cr = L.periodHabit(L.monthStart(t), L.monthEnd(t), 'creatina'); if (cr.pct !== null) { cur = cr.pct; prog = cr.pct / 100; text = cr.done + '/' + cr.total + ' días este mes'; }
    } else if (g.kind === 'cardio') {
      var m = L.monday(t), mins = 0; S.sessions.forEach(function (s) { if (s.date >= m && s.date <= L.addDays(m, 6) && s.cardio && L.hasNum(s.cardio.minutes)) mins += +s.cardio.minutes; });
      cur = mins; prog = mins / g.targetVal; text = L.round1(mins) + ' min esta semana';
    } else if (g.kind === 'sleep') {
      var arr = []; for (var i = 0; i < 7; i++) { var dd = L.addDays(t, -i); var r = S.days[dd]; if (r && L.hasNum(r.sleepHours)) arr.push(+r.sleepHours); }
      if (arr.length) { cur = L.avg(arr); prog = Math.min(1, cur / g.targetVal); text = fmt1(cur) + ' h promedio (últimos 7 días, ' + arr.length + ' registros)'; }
    } else if (g.kind === 'nutrition') {
      var nu = L.periodCompliance(L.monthStart(t), L.monthEnd(t), 'meal'); if (nu.pct !== null) { cur = nu.pct; prog = nu.pct / g.targetVal; text = nu.pct + '% este mes'; }
    }
    if (prog !== null) prog = Math.max(0, Math.min(1, prog));
    return { cur: cur, prog: prog, text: text };
  }
  function goalRow(g) {
    var p = goalProgress(g);
    return '<div class="goal"><div class="goal-h"><b>' + esc(g.label) + '</b><span class="muted small">' + esc(g.targetText) + '</span></div>' +
      '<div class="bar"><i class="' + (p.prog >= 1 ? 'ok' : '') + '" style="width:' + (p.prog === null ? 0 : Math.round(p.prog * 100)) + '%"></i></div>' +
      '<div class="muted small">Inicio: ' + esc(g.startText) + ' · Actual: ' + (p.text ? esc(p.text) : 'pendiente de registrar') + '</div></div>';
  }
  function trends(days) {
    var hi = [], lo = [], nh = [], nl = [];
    days.forEach(function (d) {
      var r = S.days[d]; if (!r || !r.energy) return;
      if (L.hasNum(r.sleepHours)) (+r.sleepHours >= 7 ? hi : lo).push(r.energy);
      var c = L.compliance(d, 'meal'); if (c.pct !== null) (c.pct >= 90 ? nh : nl).push(r.energy);
    });
    var h = '<section class="card"><div class="k">Tendencias (descriptivas)</div>';
    var any = false;
    if (hi.length >= 3 && lo.length >= 3) { any = true; h += '<p>Días con ≥7 h de sueño: energía promedio <b>' + fmt1(L.avg(hi)) + '</b> (' + hi.length + ' días). Días con &lt;7 h: <b>' + fmt1(L.avg(lo)) + '</b> (' + lo.length + ' días).</p>'; }
    if (nh.length >= 3 && nl.length >= 3) { any = true; h += '<p>Días con ≥90% de alimentación: energía promedio <b>' + fmt1(L.avg(nh)) + '</b> (' + nh.length + '). Días con menos: <b>' + fmt1(L.avg(nl)) + '</b> (' + nl.length + ').</p>'; }
    if (!any) h += '<p class="muted">Se necesitan al menos 3 días en cada grupo para mostrar comparaciones.</p>';
    h += '<div class="muted small">Son coincidencias observadas en tus registros, no diagnósticos ni relaciones causales comprobadas.</div></section>';
    return h;
  }
  function exerciseDetail(key, r) {
    var hist = L.exerciseHistory(key);
    var inR = hist.filter(function (x) { return x.date >= r.from && x.date <= r.to; }).slice().reverse();
    var h = '';
    var lt = inR.length ? inR[inR.length - 1].ex.loadType : null;
    var same = inR.filter(function (x) { return x.ex.loadType === lt; });
    var pts = same.map(function (x) { var t = L.topSet(x.ex); return t ? { label: L.fmtShort(x.date), y: L.round1(t.val), est: t.est } : null; }).filter(Boolean);
    var ylab = lt === 'assist' ? 'Asistencia (kg, menos es mejor)' : lt === 'bw' ? 'Mejores repeticiones' : lt === 'time' ? 'Mejor tiempo (s)' : 'Carga de la mejor serie (kg' + (lt === 'db' ? ' por mancuerna' : lt === 'side' ? ' total' : '') + ')';
    h += '<div class="k mt">' + esc(ylab) + '</div>' + C.line(pts, { title: ylab, empty: 'Sin registros en este periodo.' });
    if (pts.some(function (p) { return p.est; })) h += '<div class="muted small">Puntos huecos: total estimado con barra de ' + S.settings.barWeight + ' kg pendiente de confirmar.</div>';
    var rs = inR.filter(function (x) { return !x.ex.setsUnknown; }).map(function (x) { var ls = L.loggedSets(x.ex); return { label: L.fmtShort(x.date) + ' (' + ls.length + 's)', y: ls.reduce(function (a, st) { return a + (+st.reps || 0); }, 0) }; });
    h += '<div class="k mt">Repeticiones totales por sesión (series entre paréntesis)</div>' + C.bars(rs, { title: 'Repeticiones', empty: 'Sin series completas registradas.' });
    var vols = same.map(function (x) { var v = L.volume(x.ex); return v ? { label: L.fmtShort(x.date), y: v.kg, est: v.est } : null; }).filter(Boolean);
    if (vols.length) h += '<div class="k mt">Volumen (kg × reps)</div>' + C.line(vols, { title: 'Volumen' });
    else if (lt && ['assist', 'bw', 'time'].indexOf(lt) >= 0) h += '<div class="muted small mt">El volumen convencional no se calcula para ejercicios con asistencia, peso corporal o tiempo.</div>';
    var hm = S.historical.filter(function (x) { return x.exIds.indexOf(key) >= 0; });
    hm.forEach(function (x) { h += '<div class="hist">Marca histórica (antes de diciembre): ' + esc(x.name) + ' — ' + esc(x.text) + '</div>'; });
    h += '<div class="k mt">Historial completo (' + hist.length + ')</div><ul class="hl">';
    if (!hist.length) h += '<li class="muted">Sin registros.</li>';
    hist.forEach(function (x) {
      var e = x.ex; var v = L.volume(e);
      h += '<li><div class="hl-h"><b>' + esc(L.fmtDow(x.date)) + '</b><span class="muted small">' + esc(x.session.title) + '</span></div>' +
        '<div class="small">' + ({ done: 'Completado', skipped: 'Omitido', substituted: 'Sustituido', pending: 'Pendiente' }[e.status]) + ' · ' + esc(P.LOAD_TYPES[e.loadType] ? P.LOAD_TYPES[e.loadType].label : e.loadType) + (e.setsUnknown ? ' · series no registradas' : ' · ' + L.loggedSets(e).length + ' series') + '</div>' +
        '<div>' + esc((e.sets || []).filter(function (st) { return L.hasNum(st.w) || L.hasNum(st.reps); }).map(function (st, j) { return (e.setsUnknown ? '' : 'S' + (j + 1) + ': ') + L.fmtSet(e, st) + (L.hasNum(st.rir) ? ' @RIR ' + st.rir : ''); }).join(' · ') || '—') + '</div>' +
        (v ? '<div class="muted small">Volumen: ' + v.kg + ' kg' + (v.est ? ' (estimado)' : '') + '</div>' : '') +
        (e.notes ? '<div class="muted small">' + esc(e.notes) + '</div>' : '') + '</li>';
    });
    return h + '</ul>';
  }
  function recordsHtml() {
    var h = '<div class="k">Desde el inicio del programa (1 dic 2026)</div><ul class="rl">';
    var any = false;
    L.allExerciseKeys().forEach(function (k) {
      var b = L.bestSince(k.key); Object.keys(b).forEach(function (lt) {
        var x = b[lt]; any = true;
        var val = lt === 'bw' ? x.reps + ' reps' : lt === 'time' ? x.reps + ' s' : L.round1(x.val) + ' kg' + (lt === 'assist' ? ' asist.' : lt === 'db' ? '/manc.' : '') + ' × ' + x.reps;
        var n = L.exerciseHistory(k.key).filter(function (e) { return e.ex.loadType === lt && L.topSet(e.ex); }).length;
        h += '<li><span>' + esc(k.name) + '<small class="muted"> · ' + esc(P.LOAD_TYPES[lt].label) + (n < 2 ? ' · un solo registro' : '') + '</small></span><b>' + esc(val) + (x.est ? '*' : '') + '</b><span class="muted small">' + esc(L.fmtShort(x.date)) + '</span></li>';
      });
    });
    if (!any) h += '<li class="muted">Aún no hay récords.</li>';
    h += '</ul><div class="muted small">* Total estimado: peso de barra pendiente de confirmar. Solo se comparan registros con el mismo tipo de carga.</div>';
    h += '<div class="k mt">Marcas históricas (antes de diciembre)</div><ul class="rl">';
    S.historical.forEach(function (x) { h += '<li><span>' + esc(x.name) + '</span><b>' + esc(x.text) + '</b><span class="muted small">sin fecha</span></li>'; });
    return h + '</ul>';
  }

  /* ============ AJUSTES ============ */
  function vSettings() {
    var st = S.settings;
    var h = header('Ajustes');
    h += '<section class="card"><div class="k">General</div>' +
      '<div class="set-l"><span>Unidad predeterminada</span><div class="seg"><button class="' + (st.defaultUnit === 'kg' ? 'on' : '') + '" data-a="setUnit" data-v="kg">kg</button><button class="' + (st.defaultUnit === 'lb' ? 'on' : '') + '" data-a="setUnit" data-v="lb">lb</button></div></div>' +
      '<div class="set-l"><span>Peso de la barra (kg)</span><input class="in sm-in" inputmode="decimal" data-in="setting" data-f="barWeight" value="' + esc(st.barWeight) + '"></div>' +
      '<div class="set-l"><span>Peso de barra confirmado</span><button class="tg' + (st.barConfirmed ? ' on' : '') + '" data-a="toggleSetting" data-v="barConfirmed"><i></i></button></div>' +
      '<div class="set-l"><span>Descanso predeterminado</span><div class="chips">' + [60, 75, 90, 105, 120].map(function (s) { return '<button class="chip' + (st.restDefault === s ? ' on' : '') + '" data-a="setRest" data-v="' + s + '">' + s + 's</button>'; }).join('') + '</div></div>' +
      '<div class="set-l"><span>Iniciar descanso al completar serie</span><button class="tg' + (st.autoRest ? ' on' : '') + '" data-a="toggleSetting" data-v="autoRest"><i></i></button></div>' +
      '<div class="set-l"><span>Sonido de temporizadores</span><button class="tg' + (st.sound ? ' on' : '') + '" data-a="toggleSetting" data-v="sound"><i></i></button></div>' +
      '<div class="set-l"><span>Peso meta (kg)</span><input class="in sm-in" inputmode="decimal" data-in="setting" data-f="targetWeight" value="' + esc(st.targetWeight) + '"></div>' +
      '<div class="set-l"><span>Umbral de racha (%)</span><input class="in sm-in" inputmode="numeric" data-in="setting" data-f="streakThreshold" value="' + esc(st.streakThreshold) + '"></div></section>';
    // hábitos
    h += '<section class="card"><div class="k">Hábitos y horarios</div>';
    S.habits.forEach(function (hb, i) {
      h += '<div class="hb-ed"><input class="in" data-in="habitEd" data-i="' + i + '" data-f="time" value="' + esc(hb.time) + '" aria-label="Horario"><input class="in" data-in="habitEd" data-i="' + i + '" data-f="label" value="' + esc(hb.label) + '" aria-label="Hábito">' +
        '<select class="in sel" data-ch="habitCat" data-i="' + i + '">' + [['meal', 'Comida'], ['supp', 'Suplemento'], ['training', 'Entreno'], ['sleep', 'Sueño'], ['other', 'Otro']].map(function (c) { return '<option value="' + c[0] + '"' + (hb.cat === c[0] ? ' selected' : '') + '>' + c[1] + '</option>'; }).join('') + '</select>' +
        '<button class="icon-b sm danger-t" data-a="delHabit" data-i="' + i + '" aria-label="Eliminar">×</button></div>';
    });
    h += '<button class="btn sm ghost" data-a="addHabit">+ Agregar hábito</button><div class="muted small">“Comida” cuenta en el cumplimiento de alimentación. Eliminar un hábito no borra lo registrado en días anteriores.</div></section>';
    // rutina
    if (!ui.routineDraft) ui.routineDraft = clone(L.routineFor(L.today()).templates);
    var tp = ui.routineDraft[ui.settingsTpl];
    h += '<section class="card"><div class="k">Editar rutina (futuros entrenamientos)</div><div class="chips">' + Object.keys(ui.routineDraft).map(function (k) { return '<button class="chip' + (ui.settingsTpl === k ? ' on' : '') + '" data-a="setTpl" data-v="' + k + '">' + esc(ui.routineDraft[k].short || ui.routineDraft[k].name) + '</button>'; }).join('') + '</div>';
    h += '<label class="mini">Nombre<input class="in" data-in="tplF" data-f="name" value="' + esc(tp.name) + '"></label>' +
      '<div class="grid2"><label class="mini">Día<select class="in sel" data-ch="tplDow">' + L.DOWS.map(function (d, i) { return '<option value="' + i + '"' + (tp.dow === i ? ' selected' : '') + '>' + d + '</option>'; }).join('') + '</select></label>' +
      '<label class="mini">Cardio 15 min<select class="in sel" data-ch="tplCardio"><option value="1"' + (tp.cardio ? ' selected' : '') + '>Sí</option><option value="0"' + (!tp.cardio ? ' selected' : '') + '>No</option></select></label></div>' +
      '<label class="mini">Movilidad<input class="in" data-in="tplF" data-f="mobility" value="' + esc(tp.mobility) + '"></label>';
    tp.exercises.forEach(function (e, i) {
      h += '<div class="rt-ex"><input class="in" data-in="rtEx" data-i="' + i + '" data-f="name" value="' + esc(e.name) + '" aria-label="Ejercicio">' +
        '<div class="rt-g"><label class="mini">Series<input class="in" inputmode="numeric" data-in="rtEx" data-i="' + i + '" data-f="sets" value="' + e.sets + '"></label>' +
        '<label class="mini">Reps<input class="in" data-in="rtEx" data-i="' + i + '" data-f="reps" value="' + esc(e.reps) + '"></label>' +
        '<label class="mini">Desc. (s)<input class="in" inputmode="numeric" data-in="rtEx" data-i="' + i + '" data-f="rest" value="' + e.rest + '"></label>' +
        '<label class="mini">Carga<select class="in sel" data-ch="rtLoad" data-i="' + i + '">' + Object.keys(P.LOAD_TYPES).map(function (k) { return '<option value="' + k + '"' + (e.loadType === k ? ' selected' : '') + '>' + P.LOAD_TYPES[k].label + '</option>'; }).join('') + '</select></label></div>' +
        '<label class="mini">Video (URL opcional)<input class="in" type="url" inputmode="url" data-in="rtEx" data-i="' + i + '" data-f="video" value="' + esc(e.video || '') + '" placeholder="Vacío = buscar en YouTube"></label>' +
        '<div class="row-btns"><button class="btn sm ghost" data-a="rtMove" data-i="' + i + '" data-v="-1">↑</button><button class="btn sm ghost" data-a="rtMove" data-i="' + i + '" data-v="1">↓</button><button class="btn sm ghost danger-t" data-a="rtDel" data-i="' + i + '">Quitar</button></div></div>';
    });
    h += '<button class="btn sm ghost" data-a="rtAdd">+ Agregar ejercicio</button>';
    h += '<label class="mini">Aplicar desde<input class="in" type="date" id="rt-from" value="' + L.today() + '"></label>' +
      '<div class="row-btns"><button class="btn sm" data-a="rtSave">Guardar nueva versión</button><button class="btn sm ghost" data-a="rtReset">Descartar cambios</button></div>' +
      '<div class="muted small">Se crea una versión nueva desde la fecha elegida. Las sesiones ya registradas conservan sus ejercicios originales. Versiones: ' + S.routines.map(function (v) { return esc(L.fmtShort(v.effectiveFrom)); }).join(', ') + '.</div></section>';
    // ciclos
    var ci = L.cycleInfo(L.today());
    h += '<section class="card"><div class="k">Ciclos</div><div>' + (ci ? 'Actual: ciclo ' + ci.n + ', semana ' + ci.week + ' (inicio ' + L.fmtShort(ci.start) + (ci.implicit ? ', continuación automática' : '') + ')' : 'El programa inicia el 1 de diciembre de 2026.') + '</div>' +
      '<ul class="rl">' + S.cycles.map(function (c) { var pl = c.plan || (c.n === 1 ? P.RETURN_PLAN : S.settings.cyclePlan); return '<li><span>Ciclo ' + c.n + '<small class="muted"><br>' + esc(pl.map(function (n) { return P.PHASES[n].name; }).join(' → ')) + '</small></span><b>' + L.fmtShort(c.start) + ' – ' + L.fmtShort(L.addDays(c.start, c.weeks * 7 - 1)) + '</b></li>'; }).join('') + '</ul>' +
      '<div class="k mt">Plan de semanas para los siguientes ciclos</div><div class="plan-g">' + [0, 1, 2, 3].map(function (i) { return '<label class="mini">Semana ' + (i + 1) + '<select class="in sel" data-ch="planWeek" data-i="' + i + '">' + P.PHASE_ORDER.map(function (n) { return '<option value="' + n + '"' + (S.settings.cyclePlan[i] === n ? ' selected' : '') + '>' + esc(P.PHASES[n].name) + '</option>'; }).join('') + '</select></label>'; }).join('') + '</div>' +
      '<div class="muted small">Se aplica a los ciclos automáticos y a los nuevos ciclos. Recomendado: Hipertrofia → Consolidación → Fuerza → Descarga.</div>' +
      '<label class="mini">Iniciar un nuevo ciclo en la semana de<input class="in" type="date" id="cy-from" value="' + L.today() + '"></label><label class="mini">Plan del nuevo ciclo<select class="in sel" id="cy-plan"><option value="std">Plan de arriba</option><option value="ret">Retorno (Readaptación → Recuperación → Hipertrofia → Consolidación)</option></select></label><button class="btn sm" data-a="newCycle">Iniciar nuevo ciclo</button>' +
      '<div class="muted small">Si no inicias uno manualmente, al terminar las 4 semanas comienza automáticamente el siguiente ciclo (por ejemplo, 30 y 31 de diciembre pertenecen al ciclo 2).</div>';
    var ovs = Object.keys(S.weekOverrides);
    if (ovs.length) h += '<div class="k mt">Semanas con volumen mantenido</div><ul class="rl">' + ovs.map(function (k) { var p = k.split('-'); return '<li><span>Ciclo ' + p[0] + ' · semana ' + p[1] + '</span><b>Fase ' + S.weekOverrides[k] + '</b><button class="link" data-a="delOverride" data-v="' + k + '">quitar</button></li>'; }).join('') + '</ul>';
    h += '</section>';
    // metas
    h += '<section class="card"><div class="k">Metas</div>';
    S.goals.forEach(function (g, i) {
      h += '<div class="goal-ed"><input class="in" data-in="goalEd" data-i="' + i + '" data-f="label" value="' + esc(g.label) + '"><div class="grid2"><label class="mini">Punto de partida<input class="in" data-in="goalEd" data-i="' + i + '" data-f="startText" value="' + esc(g.startText) + '"></label><label class="mini">Meta<input class="in" data-in="goalEd" data-i="' + i + '" data-f="targetText" value="' + esc(g.targetText) + '"></label></div>' +
        '<div class="grid2">' + (g.kind === 'lift' || g.kind === 'assist' || g.kind === 'bodyweight' ? '<label class="mini">Valor inicial (num.)<input class="in" inputmode="decimal" data-in="goalEd" data-i="' + i + '" data-f="startVal" value="' + esc(g.startVal) + '" placeholder="' + (g.kind === 'bodyweight' ? 'primer registro' : '') + '"></label>' : '<span></span>') +
        '<label class="mini">Meta (num.)<input class="in" inputmode="decimal" data-in="goalEd" data-i="' + i + '" data-f="targetVal" value="' + esc(g.targetVal) + '"></label></div></div>';
    });
    h += '</section>';
    // marcas históricas
    h += '<section class="card"><div class="k">Marcas históricas (antes de la pausa)</div>';
    S.historical.forEach(function (x, i) { h += '<div class="grid2"><input class="in" data-in="histEd" data-i="' + i + '" data-f="name" value="' + esc(x.name) + '"><input class="in" data-in="histEd" data-i="' + i + '" data-f="text" value="' + esc(x.text) + '"></div>'; });
    h += '<div class="muted small">Se muestran como referencia, separadas de los récords del programa.</div></section>';
    // respaldo
    h += '<section class="card"><div class="k">Respaldos</div><div class="muted small">Último respaldo: ' + (S.meta.lastBackup ? new Date(S.meta.lastBackup).toLocaleString('es-MX') : 'nunca') + '</div>' +
      '<button class="btn wide" data-a="exportJSON">Exportar respaldo completo (JSON)</button><button class="btn ghost wide" data-a="importJSON">Restaurar respaldo (JSON)</button><button class="btn ghost wide" data-a="exportCSV">Exportar entrenamientos (CSV · Excel)</button>' +
      '<input type="file" id="imp-file" accept=".json,application/json" hidden></section>';
    h += '<section class="card"><div class="k">Almacenamiento</div><div id="storage-info" class="muted small">Motor: ' + DB.backend + '. Calculando…</div><button class="btn sm ghost" data-a="persist">Solicitar almacenamiento persistente</button></section>';
    h += '<section class="card"><div class="k">Zona de riesgo</div><button class="btn danger wide" data-a="wipe">Borrar todos los datos</button></section>';
    h += '<div class="muted small center">PROJECT 75 · v' + P.APP_VERSION + ' · datos solo en este dispositivo</div>';
    setTimeout(storageInfo, 0);
    return h;
  }
  function storageInfo() {
    var el = document.getElementById('storage-info'); if (!el) return;
    var parts = ['Motor: ' + DB.backend + '.', 'Sesiones: ' + S.sessions.length + ' · días con registro: ' + Object.keys(S.days).length + '.'];
    var p1 = navigator.storage && navigator.storage.persisted ? navigator.storage.persisted() : Promise.resolve(null);
    var p2 = navigator.storage && navigator.storage.estimate ? navigator.storage.estimate() : Promise.resolve(null);
    Promise.all([p1, p2]).then(function (r) {
      if (r[0] !== null) parts.push('Persistente: ' + (r[0] ? 'sí' : 'no garantizado') + '.');
      if (r[1] && r[1].usage !== undefined) parts.push('Uso: ' + (r[1].usage / 1024).toFixed(0) + ' KB.');
      var e2 = document.getElementById('storage-info'); if (e2) e2.textContent = parts.join(' ');
    }).catch(function () { });
  }

  /* ============ VIDEOS ============ */
  function videoUrl(exId, query) {
    if (exId) {
      var r = L.routineFor(L.today()), url = null;
      Object.keys(r.templates).forEach(function (k) { r.templates[k].exercises.forEach(function (e) { if (e.id === exId && e.video) url = e.video; }); });
      if (url && /^https?:\/\//i.test(url)) return url;
    }
    return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(query);
  }
  function videoLink(exId, query, label) {
    return '<a class="vid" href="' + esc(videoUrl(exId, query)) + '" target="_blank" rel="noopener">▶ ' + esc(label) + '<small>requiere internet</small></a>';
  }

  /* ============ MANUAL ============ */
  function vManual() {
    var h = header('Manual de usuario');
    h += '<div class="muted small">PROJECT 75 · v' + P.APP_VERSION + '. Toca una sección para abrirla.</div>';
    h += '<section class="card list">';
    P.MANUAL.forEach(function (m, i) {
      var open = !!ui.manOpen[i];
      h += '<div class="faq' + (open ? ' open' : '') + '"><button class="faq-q" data-a="manToggle" data-v="' + i + '"><span>' + esc(m.t) + '</span><span class="chev">' + (open ? '−' : '+') + '</span></button>';
      if (open) h += '<ul class="man-l">' + m.b.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
      h += '</div>';
    });
    h += '</section><button class="btn ghost wide" data-a="tab" data-v="faq">Ver preguntas y respuestas</button>';
    return h;
  }

  /* ============ PREGUNTAS Y RESPUESTAS ============ */
  function vFaq() {
    var h = header('Preguntas');
    h += '<input class="in" type="search" id="faq-q" data-in="faqQ" placeholder="Buscar pregunta…" value="' + esc(ui.faqQ) + '">';
    var q = L.slug(ui.faqQ || '').replace(/_/g, ' ').trim();
    var list = S.faq.filter(function (f) { return !q || L.slug(f.q + ' ' + f.a + ' ' + f.cat).replace(/_/g, ' ').indexOf(q) >= 0; });
    var cats = []; list.forEach(function (f) { if (cats.indexOf(f.cat) < 0) cats.push(f.cat); });
    h += '<div id="faq-list">';
    if (!list.length) h += '<div class="card muted">Sin resultados.</div>';
    cats.forEach(function (c) {
      h += '<h2 class="st">' + esc(c) + '</h2><section class="card list">';
      list.filter(function (f) { return f.cat === c; }).forEach(function (f) {
        var open = !!ui.faqOpen[f.id] || !!q;
        h += '<div class="faq' + (open ? ' open' : '') + '"><button class="faq-q" data-a="faqToggle" data-v="' + esc(f.id) + '"><span>' + esc(f.q) + '</span><span class="chev">' + (open ? '−' : '+') + '</span></button>';
        if (open) h += '<div class="faq-a">' + esc(f.a).replace(/\n/g, '<br>') + '<div class="row-btns"><button class="link" data-a="faqEdit" data-v="' + esc(f.id) + '">Editar</button><button class="link danger-t" data-a="faqDel" data-v="' + esc(f.id) + '">Eliminar</button></div></div>';
        h += '</div>';
      });
      h += '</section>';
    });
    h += '</div><button class="btn ghost wide" data-a="faqAdd">+ Agregar pregunta</button>';
    h += '<button class="link" data-a="faqRestore">Restaurar preguntas originales</button>';
    return h;
  }

  /* ============ MODALES ============ */
  var confirmCb = null;
  function confirmDlg(title, msg, okText, cb, danger) { ui.modal = { type: 'confirm', title: title, msg: msg, ok: okText || 'Confirmar', danger: danger !== false }; confirmCb = cb; renderModal(); }
  function renderModal() {
    var m = ui.modal;
    if (!m) { modalEl.className = 'modal'; modalEl.innerHTML = ''; return; }
    var h = '<div class="mb" data-a="modalClose"></div><div class="mc" role="dialog" aria-modal="true">';
    if (m.type === 'confirm') {
      h += '<div class="b">' + esc(m.title) + '</div><p class="muted">' + esc(m.msg) + '</p><div class="row-btns end"><button class="btn ghost" data-a="modalClose">Cancelar</button><button class="btn' + (m.danger ? ' danger' : '') + '" data-a="modalOk">' + esc(m.ok) + '</button></div>';
    } else if (m.type === 'summary') {
      var s = findSession(m.id);
      h += '<div class="b">Resumen · ' + esc(s.title) + '</div><div class="muted small">' + esc(L.fmtLong(s.date)) + ' · ' + statusText(s) + '</div>' +
        '<div class="share-w"><img id="share-img" alt="Tarjeta de resumen para compartir"><div class="share-ph" id="share-ph">Generando tarjeta…</div></div>' +
        '<div class="row-btns"><button class="btn st-g" data-a="shareCard">Compartir</button><button class="btn ghost st-g" data-a="saveCard">Guardar imagen</button></div>' +
        '<div class="muted small center">Formato historia (1080×1920) para Instagram, WhatsApp o Fotos.</div>' +
        summaryHtml(s) + '<div class="row-btns end"><button class="btn" data-a="modalClose">Cerrar</button></div>';
    } else if (m.type === 'extra') {
      h += '<div class="b">Entrenamiento extraordinario</div><label class="mini">Fecha<input class="in" type="date" id="ex-date" value="' + esc(m.date) + '" min="' + P.PROGRAM_START + '"></label><label class="mini">Rutina<select class="in sel" id="ex-tpl">';
      var tps = L.routineFor(m.date).templates;
      Object.keys(tps).forEach(function (k) { h += '<option value="' + k + '">' + esc(tps[k].name) + '</option>'; });
      h += '<option value="L">Libre (agregar ejercicios manualmente)</option></select></label><div class="row-btns end"><button class="btn ghost" data-a="modalClose">Cancelar</button><button class="btn" data-a="createExtra">Crear</button></div>';
    } else if (m.type === 'meal' || m.type === 'mealExtra') {
      var hb = m.type === 'meal' ? S.habits.filter(function (x) { return x.id === m.id; })[0] : null;
      var cur = m.type === 'meal' ? ((L.dayRec(ui.habDate).meals || {})[m.id] || {}) : {};
      var stt = m.type === 'meal' ? L.habitState(ui.habDate, m.id) : null;
      h += '<div class="b">' + (hb ? esc(hb.label) : 'Otra comida o snack') + '</div><div class="muted small">' + esc(L.fmtDow(ui.habDate)) + ' · opcional, sin contar calorías</div>' +
        '<label class="mini">¿Qué comiste?<textarea class="in ta" id="ml-t" rows="3" placeholder="Ej. huevos con frijoles, tortillas y fruta">' + esc(cur.text || '') + '</textarea></label>' +
        '<label class="mini">Hora (opcional)<input class="in" type="time" id="ml-h" value="' + esc(cur.time || '') + '"></label>' +
        (hb ? '<label class="chk-l"><input type="checkbox" id="ml-d"' + (stt === 'done' || stt === undefined ? ' checked' : '') + '> Marcar como cumplida</label>' : '') +
        '<div class="row-btns end">' + (hb && cur.text ? '<button class="btn ghost danger-t" data-a="mealClear">Borrar nota</button>' : '') + '<button class="btn ghost" data-a="modalClose">Cancelar</button><button class="btn" data-a="mealSave">Guardar</button></div>';
    } else if (m.type === 'faq') {
      var f = m.id ? S.faq.filter(function (x) { return x.id === m.id; })[0] : { q: '', a: '', cat: 'Mis notas' };
      h += '<div class="b">' + (m.id ? 'Editar pregunta' : 'Nueva pregunta') + '</div><label class="mini">Pregunta<input class="in" id="fq-q" value="' + esc(f.q) + '"></label>' +
        '<label class="mini">Respuesta<textarea class="in ta" id="fq-a" rows="5">' + esc(f.a) + '</textarea></label><label class="mini">Categoría<input class="in" id="fq-c" value="' + esc(f.cat) + '"></label>' +
        '<div class="row-btns end"><button class="btn ghost" data-a="modalClose">Cancelar</button><button class="btn" data-a="faqSave">Guardar</button></div>';
    } else if (m.type === 'sub' || m.type === 'addEx') {
      h += '<div class="b">' + (m.type === 'sub' ? 'Sustituir ejercicio' : 'Agregar ejercicio') + '</div>' + (m.type === 'sub' ? '<div class="muted small">Programado: ' + esc(m.orig) + ' (se conserva en el registro)</div>' : '') +
        '<label class="mini">Nombre del ejercicio<input class="in" id="sub-name" value="' + esc(m.name || '') + '" autocomplete="off"></label><label class="mini">Tipo de carga<select class="in sel" id="sub-load">' +
        Object.keys(P.LOAD_TYPES).map(function (k) { return '<option value="' + k + '"' + (k === (m.load || 'machine') ? ' selected' : '') + '>' + P.LOAD_TYPES[k].label + '</option>'; }).join('') + '</select></label>' +
        (m.type === 'addEx' ? '<div class="grid2"><label class="mini">Series<input class="in" id="sub-sets" inputmode="numeric" value="3"></label><label class="mini">Reps<input class="in" id="sub-reps" value="10-12"></label></div>' : '') +
        '<div class="row-btns end"><button class="btn ghost" data-a="modalClose">Cancelar</button><button class="btn" data-a="' + (m.type === 'sub' ? 'saveSub' : 'saveAddEx') + '">Guardar</button></div>';
    }
    h += '</div>';
    modalEl.className = 'modal show'; modalEl.innerHTML = h;
    if (m.type === 'summary') prepareCard(findSession(m.id));
  }
  var card = { key: null, blob: null, url: null, file: null };
  function cardName(s) { return 'project75-' + s.date + '-' + L.slug(s.title).slice(0, 30) + '.png'; }
  function prepareCard(s) {
    var key = s.id + ':' + s.updatedAt;
    var img = document.getElementById('share-img'), ph = document.getElementById('share-ph');
    var show = function () { if (img && card.url) { img.src = card.url; img.style.display = 'block'; if (ph) ph.remove(); } };
    if (card.key === key && card.url) { show(); return; }
    try {
      var c = P.Share.render(s, quoteFor(s.date));
      card.key = key; card.url = c.toDataURL('image/png'); card.blob = null; card.file = null; show();
      c.toBlob(function (b) { if (card.key !== key || !b) return; card.blob = b; try { card.file = new File([b], cardName(s), { type: 'image/png' }); } catch (e) { card.file = null; } }, 'image/png');
    } catch (e) { console.error(e); if (ph) ph.textContent = 'No se pudo generar la tarjeta.'; }
  }
  function dataUrlBlob(u) { var p = u.split(','), bin = atob(p[1]), a = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new Blob([a], { type: 'image/png' }); }

  /* ============ RESPALDOS ============ */
  function backupObject() {
    flushAll();
    return {
      app: 'PROJECT75', format: 1, appVersion: P.APP_VERSION, exportedAt: new Date().toISOString(),
      data: {
        kv: KV_KEYS.map(function (k) { return { key: k, value: S[k] }; }),
        sessions: S.sessions, days: Object.keys(S.days).map(function (d) { return S.days[d]; })
      }
    };
  }
  function shareOrDownload(blob, filename) {
    var file = null;
    try { file = new File([blob], filename, { type: blob.type }); } catch (e) { file = null; }
    if (file && navigator.canShare && navigator.canShare({ files: [file] }) && /iPhone|iPad|iPod/.test(navigator.userAgent)) {
      return navigator.share({ files: [file], title: filename }).then(function () { return true; }).catch(function (e) { if (e && e.name === 'AbortError') return false; return download(blob, filename); });
    }
    return Promise.resolve(download(blob, filename));
  }
  function download(blob, filename) {
    var url = URL.createObjectURL(blob); var a = document.createElement('a'); a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 4000); return true;
  }
  function exportJSON() {
    var b = backupObject(); S.meta.lastBackup = Date.now(); b.data.kv.forEach(function (x) { if (x.key === 'meta') x.value = S.meta; });
    var blob = new Blob([JSON.stringify(b, null, 1)], { type: 'application/json' });
    shareOrDownload(blob, 'project75-respaldo-' + L.today() + '.json').then(function (ok) {
      if (ok) { saveKV('meta'); toast('Respaldo exportado.'); render(); } else { S.meta.lastBackup = null; }
    });
  }
  function csvCell(v) { v = v === null || v === undefined ? '' : String(v); return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function buildCSV() {
    var rows = [['Fecha', 'Sesión', 'Tipo de sesión', 'Estado de sesión', 'Fase', 'Duración (min)', 'Ejercicio', 'Ejercicio programado', 'Estado del ejercicio', 'Tipo de carga', 'Serie', 'Peso', 'Unidad', 'Peso efectivo (kg)', 'Estimado', 'Repeticiones', 'RIR', 'Completada', 'Observaciones', 'Cardio', 'Cardio (min)', 'Cardio RPE', 'Rounds']];
    S.sessions.slice().sort(function (a, b) { return a.date === b.date ? a.createdAt - b.createdAt : (a.date < b.date ? -1 : 1); }).forEach(function (s) {
      var dur = L.hasNum(s.durationMin) ? s.durationMin : (s.startedAt && s.endedAt ? Math.round((s.endedAt - s.startedAt) / 60000) : '');
      var c = s.cardio || {};
      var base = [s.date, s.title, { scheduled: 'Programada', extra: 'Extraordinaria', initial: 'Inicial' }[s.type] || s.type, statusText(s), s.phase, dur];
      var cardio = [c.type ? P.CARDIO[c.type].label : '', L.hasNum(c.minutes) ? c.minutes : '', L.hasNum(c.rpe) ? c.rpe : '', L.hasNum(c.rounds) ? c.rounds : ''];
      if (!s.exercises.length) rows.push(base.concat(['', '', '', '', '', '', '', '', '', '', '', '', s.notes || '']).concat(cardio));
      s.exercises.forEach(function (e) {
        var st0 = { done: 'Completado', skipped: 'Omitido', substituted: 'Sustituido', pending: 'Pendiente' }[e.status];
        var name = e.status === 'substituted' && e.sub ? e.sub.name : e.name;
        var sets = (e.sets || []).filter(function (st) { return L.hasNum(st.w) || L.hasNum(st.reps); });
        if (!sets.length) rows.push(base.concat([name, e.name, st0, P.LOAD_TYPES[e.loadType].label, '', '', e.unit, '', '', '', '', '', e.notes]).concat(cardio));
        sets.forEach(function (st, j) {
          var k = L.effKg(e, st);
          rows.push(base.concat([name, e.name, st0, P.LOAD_TYPES[e.loadType].label, e.setsUnknown ? 'no registrada' : j + 1, L.hasNum(st.w) ? st.w : '', e.unit, k ? L.round1(k.kg) : '', k && k.est ? 'Sí' : '', L.hasNum(st.reps) ? st.reps : '', L.hasNum(st.rir) ? st.rir : '', st.done ? 'Sí' : 'No', j === 0 ? e.notes : '']).concat(cardio));
        });
      });
    });
    return '﻿' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n');
  }
  function exportCSV() {
    var blob = new Blob([buildCSV()], { type: 'text/csv;charset=utf-8' });
    shareOrDownload(blob, 'project75-entrenamientos-' + L.today() + '.csv').then(function (ok) { if (ok) toast('CSV exportado.'); });
  }
  function validBackup(b) {
    return b && (b.app === 'PROJECT75' || b.app === 'PROJECT70') && b.data && Array.isArray(b.data.kv) && Array.isArray(b.data.sessions) && Array.isArray(b.data.days) &&
      b.data.sessions.every(function (s) { return s && s.id && s.date && Array.isArray(s.exercises); }) && b.data.days.every(function (d) { return d && d.date; });
  }
  function importFile(file) {
    var fr = new FileReader();
    fr.onload = function () {
      var b; try { b = JSON.parse(fr.result); } catch (e) { toast('El archivo no es un JSON válido.'); return; }
      if (!validBackup(b)) { toast('El archivo no es un respaldo de PROJECT 75.'); return; }
      confirmDlg('Restaurar respaldo', 'Se reemplazarán TODOS los datos actuales por el respaldo del ' + (b.exportedAt ? new Date(b.exportedAt).toLocaleString('es-MX') : 'archivo') + ' (' + b.data.sessions.length + ' sesiones, ' + b.data.days.length + ' días). Te recomendamos exportar antes un respaldo actual.', 'Restaurar', function () {
        var meta = b.data.kv.filter(function (x) { return x.key === 'meta'; })[0];
        if (!meta) b.data.kv.push({ key: 'meta', value: { seeded: true } }); else meta.value.seeded = true;
        DB.replaceAll(b.data).then(loadAll).then(function () { ui.sessionId = null; ui.routineDraft = null; toast('Respaldo restaurado.'); render(); }).catch(dbErr);
      });
    };
    fr.readAsText(file);
  }

  /* ============ ACCIONES (clics) ============ */
  function curSession() { return ui.sessionId ? findSession(ui.sessionId) : null; }
  function I(el) { return +el.getAttribute('data-i'); }
  function V(el) { return el.getAttribute('data-v'); }
  var A = {
    menu: function () { ui.menuOpen = !ui.menuOpen; render(); },
    menuExport: function () { ui.menuOpen = false; render(); exportJSON(); },
    manToggle: function (el) { var k = V(el); ui.manOpen[k] = !ui.manOpen[k]; render(); },
    tab: function (el) { ui.menuOpen = false; ui.tab = V(el); if (ui.tab !== 'train') ui.focus = false; if (ui.tab === 'settings') ui.routineDraft = null; if (ui.tab === 'habits' && !ui.habDate) ui.habDate = L.today(); render(); window.scrollTo(0, 0); },
    openSession: function (el) { openSession(V(el)); },
    closeSession: function () { flushAll(); ui.sessionId = null; ui.focus = false; render(); window.scrollTo(0, 0); },
    startToday: function () { A.startDate({ getAttribute: function () { return L.today(); } }); },
    startHome: function (el) {
      var d = V(el) || L.today(); var tpl = L.templateFor(d); if (!tpl) return;
      var home = P.HOME_TEMPLATES[tpl.id];
      var go = function () {
        var base = home ? { id: tpl.id, name: home.name, mobility: tpl.mobility, cardio: tpl.cardio, exercises: home.exercises } : null;
        var s = createSession(d, base, 'scheduled');
        s.location = 'casa'; if (!home) s.title = tpl.name + ' (en casa)';
        saveSessionNow(s); openSession(s.id);
      };
      var ex = L.sessionsOn(d).filter(function (s) { return s.type === 'scheduled'; })[0];
      if (ex) {
        var hasData = ex.exercises.some(function (e) { return L.loggedSets(e).length; });
        if (ex.location === 'casa' && (hasData || !home || ex.exercises.every(function (e, k) { return home.exercises[k] && e.exId === home.exercises[k].id; }))) { openSession(ex.id); return; }
        if (ex.location === 'casa') { S.sessions = S.sessions.filter(function (x) { return x.id !== ex.id; }); DB.del('sessions', ex.id).catch(dbErr); go(); return; }
        if (hasData) { toast('Ya hay datos en la sesión del gimnasio de ese día. Ábrela y usa "Sustituir".'); return; }
        confirmDlg('Entrenar en casa', 'Se reemplazará la sesión de gimnasio vacía de ese día por la versión en casa.', 'Continuar', function () {
          S.sessions = S.sessions.filter(function (x) { return x.id !== ex.id; }); DB.del('sessions', ex.id).catch(dbErr); go();
        }, false);
        return;
      }
      go();
    },
    startDate: function (el) {
      var d = V(el); var tpl = L.templateFor(d); if (!tpl) return;
      var ex = L.sessionsOn(d).filter(function (s) { return s.type === 'scheduled'; })[0];
      openSession((ex || createSession(d, tpl, 'scheduled')).id);
    },
    newExtra: function (el) { ui.modal = { type: 'extra', date: V(el) || L.today() }; renderModal(); },
    createExtra: function () {
      var d = document.getElementById('ex-date').value || L.today(); var k = document.getElementById('ex-tpl').value;
      if (d < P.PROGRAM_START) { toast('La fecha debe ser desde el 1 de diciembre de 2026.'); return; }
      var tpl = k === 'L' ? null : L.routineFor(d).templates[k];
      ui.modal = null; var s = createSession(d, tpl, 'extra'); if (tpl) s.title = tpl.name + ' (extra)'; saveSessionNow(s); openSession(s.id);
    },
    toggleFocus: function () { ui.focus = !ui.focus; render(); },
    toggleEx: function (el) { var s = curSession(); var i = I(el); var key = s.id + ':' + i; var fo = -1; s.exercises.forEach(function (e, j) { if (fo < 0 && e.status === 'pending') fo = j; }); var cur = ui.openEx[key] !== undefined ? ui.openEx[key] : i === fo; ui.openEx[key] = !cur; render(); },
    setDone: function (el) {
      var s = curSession(); var e = s.exercises[I(el)]; var st = e.sets[+el.getAttribute('data-j')];
      st.done = !st.done;
      if (st.done && !L.hasNum(st.reps)) { st.done = false; toast('Escribe las repeticiones antes de marcar la serie.'); render(); return; }
      autoExStatus(e); saveSessionNow(s);
      if (st.done && S.settings.autoRest) startRest(e.rest || S.settings.restDefault, 'Descanso · ' + (e.sub ? e.sub.name : e.name));
      render();
    },
    addSet: function (el) { var s = curSession(); var e = s.exercises[I(el)]; var last = e.sets[e.sets.length - 1]; e.sets.push({ w: last ? last.w : '', reps: '', rir: '', done: false }); saveSessionNow(s); render(); },
    delSet: function (el) {
      var s = curSession(); var e = s.exercises[I(el)]; var last = e.sets[e.sets.length - 1]; if (!last) return;
      var go = function () { e.sets.pop(); autoExStatus(e); saveSessionNow(s); render(); };
      if (L.hasNum(last.w) || L.hasNum(last.reps)) confirmDlg('Eliminar serie', '¿Eliminar la serie ' + e.sets.length + ' con datos registrados?', 'Eliminar', go); else go();
    },
    copyPrev: function (el) {
      var s = curSession(); var e = s.exercises[I(el)]; var prev = L.previousEntry(L.exKey(e), s); if (!prev) return;
      var ps = (prev.ex.sets || []).filter(function (st) { return L.hasNum(st.w); });
      if (!ps.length) { toast('La sesión anterior no tiene cargas registradas.'); return; }
      e.loadType = prev.ex.loadType; e.unit = prev.ex.unit;
      e.sets.forEach(function (st, j) { var p = ps[Math.min(j, ps.length - 1)]; if (!L.hasNum(st.w)) st.w = p.w; });
      saveSessionNow(s); toast('Cargas copiadas. Las repeticiones quedan para ti.'); render();
    },
    unit: function (el) { var s = curSession(); s.exercises[I(el)].unit = V(el); saveSessionNow(s); render(); },
    restStart: function (el) { var s = curSession(); var e = s.exercises[I(el)]; e.rest = +V(el); saveSessionNow(s); unlockAudio(); startRest(+V(el), 'Descanso · ' + (e.sub ? e.sub.name : e.name)); render(); },
    restAdj: function (el) { var r = S.timers.rest; if (!r) return; r.endAt += +V(el) * 1000; r.dur = Math.max(1, r.dur + +V(el)); if (r.endAt < Date.now()) r.endAt = Date.now() + 1000; saveKV('timers'); tick(); },
    restStop: function () { stopRest(); },
    exStatus: function (el) {
      var s = curSession(); var e = s.exercises[I(el)]; var v = V(el);
      if (e.status === v) { e.status = 'pending'; autoExStatus(e); } else { e.status = v; if (v === 'done' || v === 'skipped') e.sub = e.status === 'substituted' ? e.sub : null; }
      saveSessionNow(s); render();
    },
    subEx: function (el) { var e = curSession().exercises[I(el)]; ui.modal = { type: 'sub', i: I(el), orig: e.name, name: e.sub ? e.sub.name : '', load: e.loadType }; renderModal(); setTimeout(function () { var x = document.getElementById('sub-name'); if (x) x.focus(); }, 50); },
    saveSub: function () {
      var name = document.getElementById('sub-name').value.trim(); if (!name) { toast('Escribe el nombre del ejercicio sustituto.'); return; }
      var s = curSession(); var e = s.exercises[ui.modal.i];
      e.sub = { name: name }; e.status = 'substituted'; e.loadType = document.getElementById('sub-load').value; ui.modal = null; saveSessionNow(s); render();
    },
    unsubEx: function (el) { var s = curSession(); var e = s.exercises[I(el)]; confirmDlg('Quitar sustitución', 'Las series registradas pasarán al ejercicio programado (' + e.name + ').', 'Quitar', function () { e.sub = null; e.status = 'pending'; autoExStatus(e); saveSessionNow(s); render(); }, false); },
    addEx: function () { ui.modal = { type: 'addEx' }; renderModal(); },
    saveAddEx: function () {
      var name = document.getElementById('sub-name').value.trim(); if (!name) { toast('Escribe el nombre del ejercicio.'); return; }
      var s = curSession(); var lt = document.getElementById('sub-load').value; var n = Math.max(1, Math.min(10, parseInt(document.getElementById('sub-sets').value, 10) || 3));
      var reps = document.getElementById('sub-reps').value.trim() || '10';
      var known = null; var r = L.routineFor(s.date); Object.keys(r.templates).forEach(function (k) { r.templates[k].exercises.forEach(function (e) { if (L.slug(e.name) === L.slug(name)) known = e; }); });
      var e = known ? logFromTemplate(Object.assign({}, known, { sets: n, reps: reps }), 3, s.date) : {
        exId: 'custom:' + L.slug(name), name: name, progSets: null, reps: reps, rest: S.settings.restDefault, restText: '', loadType: lt, unit: S.settings.defaultUnit,
        region: 'upper', equip: lt === 'machine' ? 'machine' : lt === 'db' ? 'dumbbell' : 'other', perSide: false, targetSets: { min: n, max: n }, sets: [], status: 'pending', sub: null, notes: ''
      };
      if (known) { e.progSets = null; e.loadType = lt; e.targetSets = { min: n, max: n }; }
      if (!e.sets.length || e.sets.length !== n) { e.sets = []; for (var i = 0; i < n; i++) e.sets.push({ w: '', reps: '', rir: '', done: false }); }
      s.exercises.push(e); ui.modal = null; ui.openEx[s.id + ':' + (s.exercises.length - 1)] = true; saveSessionNow(s); render();
    },
    removeEx: function (el) { var s = curSession(); var i = I(el); confirmDlg('Quitar ejercicio', '¿Quitar "' + s.exercises[i].name + '" y sus series de esta sesión?', 'Quitar', function () { s.exercises.splice(i, 1); ui.openEx = {}; saveSessionNow(s); render(); }); },
    setPhase: function (el) {
      var s = curSession(); var n = +V(el); s.phase = n;
      s.exercises.forEach(function (e) {
        if (!e.progSets || e.setsUnknown) return;
        e.targetSets = L.targetSets(e.progSets, n);
        if (!e.baseReps) { e.baseReps = e.reps; e.baseRest = e.rest; e.baseRestText = e.restText; }
        var pp = L.phaseParams(e, n); e.reps = pp.reps; e.rest = pp.rest; e.restText = pp.restText;
        var empty = function (st) { return !L.hasNum(st.w) && !L.hasNum(st.reps) && !st.done; };
        while (e.sets.length < e.targetSets.max) e.sets.push({ w: '', reps: '', rir: '', done: false });
        while (e.sets.length > e.targetSets.max && empty(e.sets[e.sets.length - 1])) e.sets.pop();
        autoExStatus(e);
      });
      var ci = L.cycleInfo(s.date);
      if (ci && s.type === 'scheduled') {
        var k = L.weekKey(ci);
        if (n === L.plannedPhase(ci)) delete S.weekOverrides[k]; else S.weekOverrides[k] = n;
        saveKV('weekOverrides');
      }
      saveSessionNow(s); render();
    },
    toggleMobility: function () { var s = curSession(); s.mobilityDone = !s.mobilityDone; saveSessionNow(s); render(); },
    startClock: function () { var s = curSession(); s.startedAt = Date.now(); saveSessionNow(s); render(); },
    dayScale: function (el) {
      var d = el.getAttribute('data-d'); var f = el.getAttribute('data-f'); var v = +V(el); var r = ensureDay(d);
      r[f] = r[f] === v ? null : v; saveDayNow(d); render();
    },
    finishSession: function () {
      var s = curSession(); flushAll();
      var go = function () {
        s.endedAt = Date.now();
        if (s.startedAt && !L.hasNum(s.durationMin)) s.durationMin = Math.round((s.endedAt - s.startedAt) / 60000);
        s.status = computeStatus(s); saveSessionNow(s);
        if (S.timers.cardio && S.timers.cardio.sessionId === s.id) finishCardio(false);
        ui.modal = { type: 'summary', id: s.id }; ui.focus = false; render();
      };
      var pend = s.exercises.filter(function (e) { return e.status === 'pending'; }).length;
      if (pend) confirmDlg('Terminar entrenamiento', 'Hay ' + pend + ' ejercicio(s) sin completar. La sesión quedará como parcial (puedes marcarla como completada manualmente).', 'Terminar', go, false); else go();
    },
    shareCard: function () {
      var s = findSession(ui.modal && ui.modal.id); if (!s || !card.url) { toast('La tarjeta aún se está generando.'); return; }
      var blob = card.blob || dataUrlBlob(card.url); var file = card.file;
      if (!file) { try { file = new File([blob], cardName(s), { type: 'image/png' }); } catch (e) { file = null; } }
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file] }).catch(function (e) { if (!e || e.name !== 'AbortError') download(blob, cardName(s)); });
      } else { download(blob, cardName(s)); toast('Imagen descargada.'); }
    },
    saveCard: function () { var s = findSession(ui.modal && ui.modal.id); if (!s || !card.url) return; download(card.blob || dataUrlBlob(card.url), cardName(s)); toast('Si no se guarda sola, usa Compartir → Guardar imagen.'); },
    showSummary: function () { ui.modal = { type: 'summary', id: ui.sessionId }; renderModal(); },
    toggleManual: function () { var s = curSession(); s.manualComplete = !s.manualComplete; if (!s.manualComplete && s.status === 'completed' && !s.endedAt) s.status = 'in_progress'; saveSessionNow(s); render(); },
    deleteSession: function () {
      var s = curSession();
      confirmDlg('Eliminar sesión', 'Se eliminará "' + s.title + '" del ' + L.fmtShort(s.date) + ' con todas sus series. Esta acción no se puede deshacer.', 'Eliminar', function () {
        S.sessions = S.sessions.filter(function (x) { return x.id !== s.id; }); DB.del('sessions', s.id).catch(dbErr);
        if (S.timers.cardio && S.timers.cardio.sessionId === s.id) { S.timers.cardio = null; saveKV('timers'); }
        ui.sessionId = null; ui.focus = false; render();
      });
    },
    addCardio: function () { var s = curSession(); s.cardio = { planned: false, type: null, minutes: null, rpe: null, rounds: null, compliance: null }; saveSessionNow(s); render(); },
    removeCardio: function () { var s = curSession(); confirmDlg('Quitar cardio', '¿Quitar el registro de cardio de esta sesión?', 'Quitar', function () { s.cardio = null; saveSessionNow(s); render(); }); },
    cardioType: function (el) { var s = curSession(); s.cardio.type = V(el); saveSessionNow(s); render(); },
    cardioStart: function () {
      var s = curSession(); unlockAudio();
      if (S.timers.cardio && S.timers.cardio.sessionId !== s.id) { toast('Ya hay un temporizador de cardio activo en otra sesión.'); return; }
      S.timers.cardio = { sessionId: s.id, type: s.cardio.type, startAt: Date.now(), pausedAt: null, pausedMs: 0 }; lastPhase = 0; saveKV('timers'); beep(1, 1046); render();
    },
    cardioPause: function () {
      var ct = S.timers.cardio; if (!ct) return;
      if (ct.pausedAt) { ct.pausedMs += Date.now() - ct.pausedAt; ct.pausedAt = null; } else ct.pausedAt = Date.now();
      saveKV('timers'); render();
    },
    cardioStop: function () { confirmDlg('Terminar cardio', 'Se guardará el tiempo realizado en el registro.', 'Terminar', function () { finishCardio(false); }, false); },
    cardioRpe: function (el) { var s = curSession(); var v = +V(el); s.cardio.rpe = s.cardio.rpe === v ? null : v; saveSessionNow(s); render(); },
    cardioComp: function (el) { var s = curSession(); var v = V(el); s.cardio.compliance = s.cardio.compliance === v ? null : v; saveSessionNow(s); render(); },
    // calendario
    calMonth: function (el) { var d = L.parse(ui.calMonth); d.setMonth(d.getMonth() + +V(el)); ui.calMonth = L.iso(d); render(); },
    calToday: function () { ui.calMonth = L.monthStart(L.today()); ui.calSel = L.today(); render(); },
    calSel: function (el) { ui.calSel = V(el); if (ui.calSel.slice(0, 7) !== ui.calMonth.slice(0, 7)) ui.calMonth = L.monthStart(ui.calSel); render(); },
    calGo: function (el) { ui.tab = 'cal'; ui.calSel = V(el); ui.calMonth = L.monthStart(ui.calSel); render(); window.scrollTo(0, 0); },
    markDayDone: function (el) {
      var d = V(el); var st = L.dayStatus(d);
      if (st.status === 'done') {
        st.sessions.forEach(function (s) { if (s.manualComplete) { s.manualComplete = false; saveSessionNow(s); } });
        if (L.dayStatus(d).status === 'done') toast('La sesión quedó completada por su registro. Ábrela para editarla.');
        render(); return;
      }
      var s = st.sessions.filter(function (x) { return x.type === 'scheduled'; })[0];
      if (!s) { s = createSession(d, st.template, 'scheduled'); s.startedAt = null; s.notes = 'Marcado como completado manualmente sin registro de ejercicios.'; }
      s.manualComplete = true; saveSessionNow(s); render();
    },
    habitsGo: function (el) { ui.habDate = V(el); ui.tab = 'habits'; render(); window.scrollTo(0, 0); },
    // hábitos
    habDay: function (el) { ui.habDate = L.addDays(ui.habDate, +V(el)); render(); },
    habToday: function () { ui.habDate = L.today(); render(); },
    habit: function (el) { var r = ensureDay(ui.habDate); var id = V(el); if (r.habits[id] === 'done') delete r.habits[id]; else r.habits[id] = 'done'; saveDayNow(ui.habDate); render(); },
    habitNA: function (el) { var r = ensureDay(ui.habDate); var id = V(el); if (r.habits[id] === 'na') delete r.habits[id]; else r.habits[id] = 'na'; saveDayNow(ui.habDate); render(); },
    toggleCreatine: function () { var t = L.today(); var r = ensureDay(t); if (r.habits.creatina === 'done') delete r.habits.creatina; else r.habits.creatina = 'done'; saveDayNow(t); render(); },
    preworkout: function (el) { var r = ensureDay(ui.habDate); var v = V(el); r.preworkout = r.preworkout === v ? null : v; saveDayNow(ui.habDate); render(); },
    sleepQuick: function (el) { var r = ensureDay(ui.habDate); var v = +V(el); r.sleepHours = +r.sleepHours === v ? null : v; saveDayNow(ui.habDate); render(); },
    // progreso
    range: function (el) { ui.range = V(el); render(); },
    // ajustes
    setUnit: function (el) { S.settings.defaultUnit = V(el); saveKV('settings'); render(); },
    setRest: function (el) { S.settings.restDefault = +V(el); saveKV('settings'); render(); },
    toggleSetting: function (el) { var k = V(el); S.settings[k] = !S.settings[k]; saveKV('settings'); render(); },
    addHabit: function () { S.habits.push({ id: 'h' + Date.now().toString(36), label: 'Nuevo hábito', time: '', cat: 'other' }); saveKV('habits'); render(); },
    delHabit: function (el) { var i = I(el); confirmDlg('Eliminar hábito', '¿Eliminar "' + S.habits[i].label + '"? Dejará de contarse a partir de ahora en todos los porcentajes; las marcas guardadas se conservan en los datos.', 'Eliminar', function () { S.habits.splice(i, 1); saveKV('habits'); render(); }); },
    setTpl: function (el) { ui.settingsTpl = V(el); render(); },
    rtMove: function (el) { var ex = ui.routineDraft[ui.settingsTpl].exercises; var i = I(el), j = i + +V(el); if (j < 0 || j >= ex.length) return; var t = ex[i]; ex[i] = ex[j]; ex[j] = t; render(); },
    rtDel: function (el) { var ex = ui.routineDraft[ui.settingsTpl].exercises; var i = I(el); confirmDlg('Quitar ejercicio de la rutina', '¿Quitar "' + ex[i].name + '" de la rutina? Solo afecta a la nueva versión al guardar.', 'Quitar', function () { ex.splice(i, 1); render(); }); },
    rtAdd: function () { ui.routineDraft[ui.settingsTpl].exercises.push({ id: 'custom_' + Date.now().toString(36), name: 'Nuevo ejercicio', sets: 3, reps: '10-12', rest: 90, restText: '90 s', loadType: 'machine', region: 'upper', equip: 'machine' }); render(); },
    rtReset: function () { ui.routineDraft = null; render(); },
    rtSave: function () {
      var from = document.getElementById('rt-from').value || L.today();
      var dows = {}; var dup = false; Object.keys(ui.routineDraft).forEach(function (k) { var d = ui.routineDraft[k].dow; if (dows[d]) dup = true; dows[d] = 1; });
      if (dup) { toast('Dos rutinas no pueden estar en el mismo día.'); return; }
      confirmDlg('Guardar nueva versión de rutina', 'Se aplicará a partir del ' + L.fmtLong(from) + '. El historial y las sesiones ya creadas no cambian.', 'Guardar', function () {
        var draft = clone(ui.routineDraft);
        Object.keys(draft).forEach(function (k) { draft[k].exercises.forEach(function (e) { e.restText = e.rest + ' s'; if (/^custom_/.test(e.id)) e.id = L.slug(e.name) || e.id; }); });
        S.routines = S.routines.filter(function (v) { return v.effectiveFrom !== from; });
        S.routines.push({ id: 'v' + Date.now().toString(36), effectiveFrom: from, createdAt: Date.now(), templates: draft });
        saveKV('routines'); ui.routineDraft = null; toast('Rutina guardada.'); render();
      }, false);
    },
    newCycle: function () {
      var d = document.getElementById('cy-from').value || L.today(); var start = L.monday(d);
      if (start < P.CYCLE1_START) { toast('Fecha anterior al programa.'); return; }
      var prev = L.cycleInfo(L.addDays(start, -1)); var n = prev ? prev.n + 1 : 1;
      var plan = document.getElementById('cy-plan').value === 'ret' ? P.RETURN_PLAN.slice() : S.settings.cyclePlan.slice();
      confirmDlg('Iniciar nuevo ciclo', 'El ciclo ' + n + ' comenzará la semana del ' + L.fmtShort(start) + ': ' + plan.map(function (x) { return P.PHASES[x].name; }).join(' → ') + '. Los registros no cambian.', 'Iniciar', function () {
        S.cycles = S.cycles.filter(function (c) { return c.start < start; }); S.cycles.push({ n: n, start: start, weeks: 4, plan: plan }); saveKV('cycles'); render();
      }, false);
    },
    delOverride: function (el) { delete S.weekOverrides[V(el)]; saveKV('weekOverrides'); render(); },
    exportJSON: function () { exportJSON(); },
    exportCSV: function () { exportCSV(); },
    importJSON: function () { var f = document.getElementById('imp-file'); f.value = ''; f.onchange = function () { if (f.files[0]) importFile(f.files[0]); }; f.click(); },
    persist: function () {
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().then(function (ok) { toast(ok ? 'Almacenamiento persistente concedido.' : 'El sistema no concedió persistencia. Exporta respaldos con frecuencia.'); storageInfo(); });
      else toast('Este navegador no permite solicitarlo. Exporta respaldos con frecuencia.');
    },
    wipe: function () {
      confirmDlg('Borrar todos los datos', 'Se eliminarán sesiones, hábitos, ajustes y metas de este dispositivo. Exporta un respaldo antes.', 'Continuar', function () {
        setTimeout(function () {
          confirmDlg('¿Seguro?', 'Esta acción es definitiva. Se restaurará la configuración inicial con la sesión del 1 de diciembre.', 'Borrar todo', function () {
            DB.replaceAll({ kv: [], sessions: [], days: [] }).then(function () { S.sessions = []; S.days = {}; S.meta = {}; return seed(); }).then(loadAll).then(function () { ui.sessionId = null; ui.tab = 'home'; render(); toast('Datos borrados.'); }).catch(dbErr);
          });
        }, 50);
      });
    },
    mealNote: function (el) { ui.modal = { type: 'meal', id: V(el) }; renderModal(); },
    addExtraMeal: function () { ui.modal = { type: 'mealExtra' }; renderModal(); },
    mealSave: function () {
      var t = document.getElementById('ml-t').value.trim(), hh = document.getElementById('ml-h').value; var r = ensureDay(ui.habDate);
      if (ui.modal.type === 'meal') {
        if (!r.meals) r.meals = {};
        if (t || hh) r.meals[ui.modal.id] = { text: t, time: hh }; else delete r.meals[ui.modal.id];
        var dn = document.getElementById('ml-d');
        if (dn && dn.checked) r.habits[ui.modal.id] = 'done'; else if (dn && r.habits[ui.modal.id] === 'done') delete r.habits[ui.modal.id];
      } else {
        if (!t) { toast('Escribe qué comiste.'); return; }
        if (!r.extraMeals) r.extraMeals = []; r.extraMeals.push({ text: t, time: hh });
        r.extraMeals.sort(function (a, b) { return (a.time || '99') < (b.time || '99') ? -1 : 1; });
      }
      ui.modal = null; saveDayNow(ui.habDate); render();
    },
    mealClear: function () { var r = ensureDay(ui.habDate); if (r.meals) delete r.meals[ui.modal.id]; ui.modal = null; saveDayNow(ui.habDate); render(); },
    delExtraMeal: function (el) { var r = ensureDay(ui.habDate); var i = I(el); confirmDlg('Eliminar comida', '¿Eliminar "' + r.extraMeals[i].text + '"?', 'Eliminar', function () { r.extraMeals.splice(i, 1); saveDayNow(ui.habDate); render(); }); },
    faqToggle: function (el) { var id = V(el); ui.faqOpen[id] = !ui.faqOpen[id]; render(); },
    faqAdd: function () { ui.modal = { type: 'faq' }; renderModal(); },
    faqEdit: function (el) { ui.modal = { type: 'faq', id: V(el) }; renderModal(); },
    faqSave: function () {
      var q = document.getElementById('fq-q').value.trim(), a = document.getElementById('fq-a').value.trim(), c = document.getElementById('fq-c').value.trim() || 'Mis notas';
      if (!q) { toast('Escribe la pregunta.'); return; }
      if (ui.modal.id) { var f = S.faq.filter(function (x) { return x.id === ui.modal.id; })[0]; f.q = q; f.a = a; f.cat = c; }
      else { var nf = { id: uid('f'), q: q, a: a, cat: c }; S.faq.push(nf); ui.faqOpen[nf.id] = true; }
      ui.modal = null; saveKV('faq'); render();
    },
    faqDel: function (el) { var id = V(el); var f = S.faq.filter(function (x) { return x.id === id; })[0]; confirmDlg('Eliminar pregunta', '¿Eliminar "' + f.q + '"?', 'Eliminar', function () { S.faq = S.faq.filter(function (x) { return x.id !== id; }); saveKV('faq'); render(); }); },
    faqRestore: function () { confirmDlg('Restaurar preguntas', 'Se reponen las preguntas originales que hayas borrado o editado. Tus preguntas propias se conservan.', 'Restaurar', function () {
      var own = S.faq.filter(function (x) { return !/^f\d+$/.test(x.id); }); S.faq = clone(P.DEFAULT_FAQ).concat(own); saveKV('faq'); render(); }, false); },
    modalClose: function () { ui.modal = null; confirmCb = null; renderModal(); },
    modalOk: function () { var cb = confirmCb; ui.modal = null; confirmCb = null; renderModal(); if (cb) cb(); }
  };

  /* ============ ENTRADAS (escritura) ============ */
  var IN = {
    w: function (el) { var s = curSession(); var st = s.exercises[I(el)].sets[+el.getAttribute('data-j')]; st.w = num(el.value); saveSession(s); },
    reps: function (el) { var s = curSession(); var e = s.exercises[I(el)]; var st = e.sets[+el.getAttribute('data-j')]; st.reps = num(el.value); if (st.reps === '' && st.done) { st.done = false; autoExStatus(e); } saveSession(s); },
    rir: function (el) { var s = curSession(); var st = s.exercises[I(el)].sets[+el.getAttribute('data-j')]; st.rir = num(el.value); saveSession(s); },
    exNotes: function (el) { var s = curSession(); s.exercises[I(el)].notes = el.value; saveSession(s, 600); },
    sNotes: function (el) { var s = curSession(); s.notes = el.value; saveSession(s, 600); },
    sDur: function (el) { var s = curSession(); s.durationMin = num(el.value); saveSession(s); },
    cMin: function (el) { var s = curSession(); s.cardio.minutes = num(el.value); saveSession(s); },
    cRounds: function (el) { var s = curSession(); s.cardio.rounds = num(el.value); saveSession(s); },
    day: function (el) { var f = el.getAttribute('data-f'); var r = ensureDay(ui.habDate); r[f] = f === 'notes' ? el.value : num(el.value); saveDay(ui.habDate, f === 'notes' ? 600 : 350); },
    setting: function (el) { var f = el.getAttribute('data-f'); var v = num(el.value); if (v === '') return; S.settings[f] = v; clearTimeout(IN._st); IN._st = setTimeout(function () { saveKV('settings'); }, 400); },
    habitEd: function (el) { S.habits[I(el)][el.getAttribute('data-f')] = el.value; clearTimeout(IN._hb); IN._hb = setTimeout(function () { saveKV('habits'); }, 400); },
    goalEd: function (el) { var f = el.getAttribute('data-f'); var g = S.goals[I(el)]; g[f] = /Val$/.test(f) ? (num(el.value) === '' ? null : num(el.value)) : el.value; clearTimeout(IN._g); IN._g = setTimeout(function () { saveKV('goals'); }, 400); },
    histEd: function (el) { S.historical[I(el)][el.getAttribute('data-f')] = el.value; clearTimeout(IN._h); IN._h = setTimeout(function () { saveKV('historical'); }, 400); },
    faqQ: function (el) {
      ui.faqQ = el.value; var y = window.scrollY; var tmp = document.createElement('div'); tmp.innerHTML = vFaq();
      var nl = tmp.querySelector('#faq-list'); var ol = document.getElementById('faq-list'); if (nl && ol) ol.replaceWith(nl); window.scrollTo(0, y);
    },
    tplF: function (el) { ui.routineDraft[ui.settingsTpl][el.getAttribute('data-f')] = el.value; },
    rtEx: function (el) { var f = el.getAttribute('data-f'); var e = ui.routineDraft[ui.settingsTpl].exercises[I(el)]; e[f] = (f === 'sets' || f === 'rest') ? (parseInt(el.value, 10) || (f === 'sets' ? 1 : 60)) : el.value; }
  };
  var CH = {
    loadType: function (el) { var s = curSession(); var e = s.exercises[I(el)]; e.loadType = el.value; if (el.value === 'side' && !e.equip) e.equip = 'barbell'; saveSessionNow(s); render(); },
    dayTime: function (el) { var r = ensureDay(ui.habDate); r[el.getAttribute('data-f')] = el.value; saveDayNow(ui.habDate); },
    daySel: function (el) { var d = el.getAttribute('data-d'); var r = ensureDay(d); r[el.getAttribute('data-f')] = el.value ? +el.value : null; saveDayNow(d); },
    progEx: function (el) { ui.progEx = el.value; render(); },
    habitCat: function (el) { S.habits[I(el)].cat = el.value; S.habits[I(el)].trainingOnly = el.value === 'training'; saveKV('habits'); },
    planWeek: function (el) { S.settings.cyclePlan[I(el)] = +el.value; saveKV('settings'); render(); },
    tplDow: function (el) { ui.routineDraft[ui.settingsTpl].dow = +el.value; },
    tplCardio: function (el) { ui.routineDraft[ui.settingsTpl].cardio = el.value === '1'; },
    rtLoad: function (el) { var e = ui.routineDraft[ui.settingsTpl].exercises[I(el)]; e.loadType = el.value; e.equip = el.value === 'db' ? 'dumbbell' : el.value === 'machine' ? 'machine' : el.value === 'side' || el.value === 'total' ? 'barbell' : e.equip; }
  };

  /* ============ arranque ============ */
  function bindEvents() {
    document.addEventListener('click', function (ev) {
      unlockAudio();
      if (ui.menuOpen && !ev.target.closest('.dd, .menu-b')) { ui.menuOpen = false; render(); }
      var el = ev.target.closest('[data-a]'); if (!el) return;
      var a = el.getAttribute('data-a');
      if (A[a]) { ev.preventDefault(); A[a](el, ev); }
      else console.warn('Acción sin manejador:', a);
    });
    document.addEventListener('input', function (ev) { var el = ev.target.closest('[data-in]'); if (el && IN[el.getAttribute('data-in')]) IN[el.getAttribute('data-in')](el); });
    document.addEventListener('change', function (ev) { var el = ev.target.closest('[data-ch]'); if (el && CH[el.getAttribute('data-ch')]) CH[el.getAttribute('data-ch')](el); });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' && ev.target.matches && ev.target.matches('input.in')) {
        var ins = Array.prototype.slice.call(document.querySelectorAll('input.in:not([type=date]):not([type=time])'));
        var i = ins.indexOf(ev.target); if (i >= 0 && ins[i + 1]) { ev.preventDefault(); ins[i + 1].focus(); }
      }
    });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') flushAll();
      else { tick(); if (!document.activeElement || document.activeElement === document.body) render(); }
      updateWakeLock();
    });
    window.addEventListener('pagehide', flushAll);
    // re-render al cambiar de día con la app abierta
    var lastDay = L.today();
    setInterval(function () { tick(); var t = L.today(); if (t !== lastDay) { lastDay = t; if (!document.activeElement || document.activeElement === document.body) render(); } }, 250);
  }

  window.P70App = { S: S, ui: ui, A: A, render: render, buildCSV: buildCSV, backupObject: backupObject, flushAll: flushAll, validBackup: validBackup, importData: function (b) { return DB.replaceAll(b.data).then(loadAll).then(render); } };

  function boot() {
    root = document.getElementById('app');
    root.innerHTML = '<main id="view"></main><div id="timerbar" class="timerbar"></div><nav id="nav" class="nav"></nav><div id="modal" class="modal"></div><div id="toast" class="toast"></div>';
    viewEl = document.getElementById('view'); navEl = document.getElementById('nav'); modalEl = document.getElementById('modal'); timerEl = document.getElementById('timerbar');
    L.bind(S);
    DB.open().then(loadAll).then(function () {
      if (navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(function (p) { if (!p) navigator.storage.persist().catch(function () { }); }).catch(function () { });
      // reanudar sesión en curso de hoy
      var t = L.today();
      var act = S.sessions.filter(function (s) { return s.date === t && s.status === 'in_progress' && !s.endedAt && s.startedAt; })[0];
      if (act && location.hash === '#entrenar') { ui.tab = 'train'; ui.sessionId = act.id; }
      if (S.timers.cardio) { ui.tab = 'train'; ui.sessionId = S.timers.cardio.sessionId; }
      bindEvents(); render();
      document.getElementById('splash') && document.getElementById('splash').remove();
    }).catch(function (e) {
      root.innerHTML = '<div class="card" style="margin:40px 16px">No se pudo abrir el almacenamiento local: ' + esc(e && e.message) + '</div>';
    });
    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      navigator.serviceWorker.register('sw.js').catch(function (e) { console.warn('SW', e); });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
