/* PROJECT 75 — lógica: fechas, calendario, ciclos, cumplimiento, progresión, récords */
'use strict';
window.P70 = window.P70 || {};

P70.L = (function () {
  var S = null; // estado global (se asigna con bind)
  var DAY = 86400000;
  var MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var MONTHS_S = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  var DOWS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  var DOWS_S = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

  /* ---------- fechas (siempre locales; el teléfono está en America/Merida) ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function today() { return iso(new Date()); }
  function addDays(s, n) { var d = parse(s); d.setDate(d.getDate() + n); return iso(d); }
  function diffDays(a, b) { return Math.round((parse(a) - parse(b)) / DAY); } // a - b
  function dow(s) { return parse(s).getDay(); }
  function monday(s) { var w = dow(s); return addDays(s, w === 0 ? -6 : 1 - w); }
  function monthStart(s) { return s.slice(0, 8) + '01'; }
  function monthEnd(s) { var d = parse(monthStart(s)); d.setMonth(d.getMonth() + 1); d.setDate(0); return iso(d); }
  function fmtLong(s) { var d = parse(s); var t = DOWS[d.getDay()]; return t.charAt(0).toUpperCase() + t.slice(1) + ', ' + d.getDate() + ' de ' + MONTHS[d.getMonth()] + ' de ' + d.getFullYear(); }
  function fmtShort(s) { var d = parse(s); return d.getDate() + ' ' + MONTHS_S[d.getMonth()]; }
  function fmtDow(s) { var d = parse(s); return DOWS_S[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS_S[d.getMonth()]; }
  function monthName(s) { var d = parse(s); var m = MONTHS[d.getMonth()]; return m.charAt(0).toUpperCase() + m.slice(1) + ' ' + d.getFullYear(); }
  function range(a, b) { var out = []; for (var d = a; d <= b; d = addDays(d, 1)) out.push(d); return out; }

  /* ---------- rutinas y ciclos ---------- */
  function routineFor(date) {
    var vs = S.routines.slice().sort(function (a, b) { return a.effectiveFrom < b.effectiveFrom ? -1 : 1; });
    var r = vs[0];
    vs.forEach(function (v) { if (v.effectiveFrom <= date) r = v; });
    return r;
  }
  function templateFor(date) {
    if (date < P70.PROGRAM_START) return null;
    var r = routineFor(date); var w = dow(date); var t = null;
    Object.keys(r.templates).forEach(function (k) { if (r.templates[k].dow === w) t = r.templates[k]; });
    return t;
  }
  function cycleInfo(date) {
    if (date < P70.CYCLE1_START) return null;
    var cs = S.cycles.slice().sort(function (a, b) { return a.start < b.start ? -1 : 1; });
    var c = null; cs.forEach(function (x) { if (x.start <= date) c = x; });
    if (!c) return null;
    var w = Math.floor(diffDays(date, c.start) / 7);
    var defPlan = (S.settings && S.settings.cyclePlan) || [3, 4, 5, 6];
    if (w < c.weeks) return { n: c.n, week: w + 1, start: c.start, plan: c.plan || (c.n === 1 ? P70.RETURN_PLAN : defPlan) };
    var extra = w - c.weeks;
    var n = c.n + 1 + Math.floor(extra / 4);
    var start = addDays(c.start, (c.weeks + Math.floor(extra / 4) * 4) * 7);
    return { n: n, week: (extra % 4) + 1, start: start, implicit: true, plan: defPlan };
  }
  function weekKey(ci) { return ci.n + '-' + ci.week; }
  function phaseFor(date) {
    var ci = cycleInfo(date); if (!ci) return 1;
    var o = S.weekOverrides[weekKey(ci)];
    return o || plannedPhase(ci);
  }
  function plannedPhase(ci) { var p = ci.plan || P70.RETURN_PLAN; return p[Math.min(ci.week, p.length) - 1] || 3; }
  function isCompound(e) { return !!e.compound || P70.COMPOUND_IDS.indexOf(e.exId || e.id) >= 0; }
  /* repeticiones y descanso según el tipo de semana */
  function phaseParams(e, phase) {
    var reps = e.baseReps || e.reps, rest = e.baseRest || e.rest, restText = e.baseRestText !== undefined ? e.baseRestText : e.restText;
    if (P70.PHASES[phase] && P70.PHASES[phase].strength && isCompound(e) && e.loadType !== 'time') {
      reps = e.perSide ? '6-8' : '5-8'; rest = Math.max(rest || 0, 150); restText = '150-180 s';
    }
    return { reps: reps, rest: rest, restText: restText };
  }
  function targetSets(progSets, phase) {
    if (phase === 1) { var t = Math.min(2, progSets); return { min: t, max: t }; }
    if (phase === 2) return { min: Math.min(2, progSets), max: Math.min(3, progSets) };
    if (phase === 6) { var dl = Math.max(1, Math.ceil(progSets / 2)); return { min: dl, max: dl }; }
    return { min: progSets, max: progSets };
  }
  function repRange(r) {
    var m = String(r || '').match(/(\d+)\s*-\s*(\d+)/);
    if (m) return { lo: +m[1], hi: +m[2] };
    var n = parseInt(r, 10); return isNaN(n) ? null : { lo: n, hi: n };
  }

  /* ---------- sesiones ---------- */
  function sessionsOn(date) { return S.sessions.filter(function (s) { return s.date === date; }); }
  function sessionDone(s) { return s.status === 'completed' || s.manualComplete; }
  function isTrainingDay(date) { return !!templateFor(date) || sessionsOn(date).length > 0; }

  function dayStatus(date) {
    var t = today();
    var tpl = templateFor(date);
    var ss = sessionsOn(date);
    var done = ss.some(sessionDone);
    var partial = ss.some(function (s) { return !sessionDone(s) && (s.status === 'partial' || s.status === 'in_progress'); });
    var extra = ss.some(function (s) { return s.type !== 'scheduled'; });
    var st;
    if (tpl) {
      if (done) st = 'done'; else if (partial) st = 'partial';
      else if (date < t) st = 'missed'; else st = 'scheduled';
    } else if (ss.length) {
      st = done ? 'done' : 'partial';
    } else st = date < P70.PROGRAM_START ? 'none' : 'rest';
    return { status: st, extra: extra, scheduled: !!tpl, template: tpl, sessions: ss, isToday: date === t };
  }

  function countSessions(from, to) {
    var res = { completed: 0, partial: 0, scheduled: 0, scheduledToDate: 0 };
    var t = today();
    range(from, to).forEach(function (d) {
      if (d < P70.PROGRAM_START) return;
      var tpl = templateFor(d);
      if (tpl) { res.scheduled++; if (d <= t) res.scheduledToDate++; }
    });
    S.sessions.forEach(function (s) {
      if (s.date < from || s.date > to) return;
      if (sessionDone(s)) res.completed++; else if (s.status === 'partial' || s.status === 'in_progress') res.partial++;
    });
    return res;
  }

  /* ---------- hábitos ---------- */
  function dayRec(date) { return S.days[date] || { date: date, habits: {} }; }
  function habitApplies(h, date) {
    if (h.trainingOnly && !isTrainingDay(date)) {
      var st = (dayRec(date).habits || {})[h.id];
      return st === 'done'; // si lo marcó, cuenta; si no, no aplica en descanso
    }
    return true;
  }
  function compliance(date, cat) {
    var rec = dayRec(date); var hs = rec.habits || {};
    var done = 0, total = 0;
    S.habits.forEach(function (h) {
      if (cat && h.cat !== cat) return;
      if (!habitApplies(h, date)) return;
      var st = hs[h.id];
      if (st === 'na') return;
      total++; if (st === 'done') done++;
    });
    return { done: done, total: total, pct: total ? Math.round(done / total * 100) : null };
  }
  function periodCompliance(from, to, cat) {
    var t = today(); var done = 0, total = 0, days = 0;
    if (from < P70.PROGRAM_START) from = P70.PROGRAM_START;
    if (to > t) to = t;
    if (from > to) return { done: 0, total: 0, pct: null, days: 0 };
    range(from, to).forEach(function (d) { var c = compliance(d, cat); done += c.done; total += c.total; days++; });
    return { done: done, total: total, pct: total ? Math.round(done / total * 100) : null, days: days };
  }
  function habitState(date, id) { return (dayRec(date).habits || {})[id]; }
  function periodHabit(from, to, id) {
    var t = today(); if (from < P70.PROGRAM_START) from = P70.PROGRAM_START; if (to > t) to = t;
    var done = 0, total = 0;
    if (from <= to) range(from, to).forEach(function (d) { var st = habitState(d, id); if (st === 'na') return; total++; if (st === 'done') done++; });
    return { done: done, total: total, pct: total ? Math.round(done / total * 100) : null };
  }
  function streak() {
    var th = S.settings.streakThreshold || 80;
    var d = today(); var n = 0;
    var c = compliance(d); if (!(c.pct !== null && c.pct >= th)) d = addDays(d, -1);
    while (d >= P70.PROGRAM_START) {
      c = compliance(d);
      if (c.pct !== null && c.pct >= th) { n++; d = addDays(d, -1); } else break;
    }
    return n;
  }

  /* ---------- cargas, récords, volumen ---------- */
  var LB = 0.45359237;
  function toKg(w, unit) { return unit === 'lb' ? w * LB : w; }
  function round1(x) { return Math.round(x * 10) / 10; }
  function exKey(e) {
    if (e.status === 'substituted' && e.sub && e.sub.name) return 'sub:' + slug(e.sub.name);
    return e.exId;
  }
  function exDisplayName(e) { return e.status === 'substituted' && e.sub ? e.sub.name + ' (sust. de ' + e.name + ')' : e.name; }
  function slug(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''); }
  function hasNum(v) { return v !== null && v !== undefined && v !== '' && !isNaN(v); }
  function setIsLogged(st) { return hasNum(st.reps) && (st.done || st.reps > 0); }

  /* peso efectivo en kg; devuelve {kg, est} o null */
  function effKg(e, st) {
    if (!hasNum(st.w)) return null;
    var w = toKg(+st.w, e.unit);
    switch (e.loadType) {
      case 'total': case 'db': case 'machine': case 'assist': return { kg: w, est: false };
      case 'side':
        if (e.equip === 'barbell') return { kg: 2 * w + (S.settings.barWeight || 0), est: !S.settings.barConfirmed };
        return { kg: 2 * w, est: false };
      default: return null;
    }
  }
  function fmtNum(x) { return (Math.round(x * 100) / 100).toString(); }
  function fmtSet(e, st) {
    var u = e.unit || 'kg'; var r = hasNum(st.reps) ? st.reps : '—';
    var repU = e.loadType === 'time' ? ' s' : '';
    switch (e.loadType) {
      case 'side': return (hasNum(st.w) ? (e.equip === 'barbell' ? 'barra + ' : '') + fmtNum(st.w) + ' ' + u + '/lado' : '— ') + ' × ' + r;
      case 'db': return (hasNum(st.w) ? fmtNum(st.w) + ' ' + u + '/manc.' : '—') + ' × ' + r;
      case 'assist': return (hasNum(st.w) ? fmtNum(st.w) + ' ' + u + ' asist.' : '—') + ' × ' + r;
      case 'bw': return (hasNum(st.w) && +st.w > 0 ? 'PC + ' + fmtNum(st.w) + ' ' + u : 'PC') + ' × ' + r;
      case 'time': return r + repU;
      default: return (hasNum(st.w) ? fmtNum(st.w) + ' ' + u : '—') + ' × ' + r;
    }
  }
  /* métrica comparable de la mejor serie */
  function topSet(e) {
    var best = null;
    (e.sets || []).forEach(function (st) {
      if (!setIsLogged(st) || !(st.reps > 0)) return;
      var m;
      if (e.loadType === 'bw' || e.loadType === 'time') m = { val: +st.reps, reps: +st.reps, set: st };
      else { var k = effKg(e, st); if (!k) return; m = { val: k.kg, reps: +st.reps, est: k.est, set: st }; }
      if (!best) best = m;
      else if (e.loadType === 'assist') { if (m.val < best.val || (m.val === best.val && m.reps > best.reps)) best = m; }
      else if (m.val > best.val || (m.val === best.val && m.reps > best.reps)) best = m;
    });
    return best;
  }
  function volume(e) {
    if (e.setsUnknown) return null;
    if (['total', 'side', 'db', 'machine'].indexOf(e.loadType) < 0) return null;
    var v = 0, n = 0, est = false;
    (e.sets || []).forEach(function (st) {
      if (!setIsLogged(st) || !(st.reps > 0)) return;
      var k = effKg(e, st); if (!k) return; v += k.kg * st.reps; n++; if (k.est) est = true;
    });
    return n ? { kg: Math.round(v), est: est } : null;
  }
  function loggedSets(e) { return (e.sets || []).filter(function (st) { return setIsLogged(st) && st.reps > 0; }); }

  /* historial por clave de ejercicio, más reciente primero */
  function exerciseHistory(key) {
    var out = [];
    S.sessions.forEach(function (s) {
      (s.exercises || []).forEach(function (e, i) {
        if (exKey(e) === key) out.push({ date: s.date, session: s, ex: e, idx: i });
      });
    });
    out.sort(function (a, b) { return a.date === b.date ? (b.session.createdAt || 0) - (a.session.createdAt || 0) : (a.date < b.date ? 1 : -1); });
    return out;
  }
  function previousEntry(key, session) {
    var h = exerciseHistory(key);
    for (var i = 0; i < h.length; i++) {
      var x = h[i];
      if (x.session.id === session.id) continue;
      if (x.date > session.date) continue;
      if (x.date === session.date && (x.session.createdAt || 0) > (session.createdAt || 0)) continue;
      if (loggedSets(x.ex).length || (x.ex.sets || []).some(function (st) { return hasNum(st.w); })) return x;
    }
    return null;
  }
  function allExerciseKeys() {
    var m = {};
    S.sessions.forEach(function (s) { (s.exercises || []).forEach(function (e) {
      var k = exKey(e); if (!m[k]) m[k] = { key: k, name: e.status === 'substituted' && e.sub ? e.sub.name : e.name, n: 0 };
      if (loggedSets(e).length) m[k].n++;
    }); });
    var r = routineFor(today());
    Object.keys(r.templates).forEach(function (t) { r.templates[t].exercises.forEach(function (e) { if (!m[e.id]) m[e.id] = { key: e.id, name: e.name, n: 0 }; }); });
    return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return a.name.localeCompare(b.name, 'es'); });
  }
  /* récord desde inicio de programa: mejor serie por tipo de carga */
  function bestSince(key, beforeSession) {
    var h = exerciseHistory(key); var best = {};
    h.forEach(function (x) {
      if (x.date < P70.PROGRAM_START) return;
      if (beforeSession && (x.session.id === beforeSession.id || x.date > beforeSession.date ||
        (x.date === beforeSession.date && (x.session.createdAt || 0) > (beforeSession.createdAt || 0)))) return;
      var t = topSet(x.ex); if (!t) return;
      var lt = x.ex.loadType; var b = best[lt];
      var better = !b || (lt === 'assist' ? (t.val < b.val || (t.val === b.val && t.reps > b.reps)) : (t.val > b.val || (t.val === b.val && t.reps > b.reps)));
      if (better) best[lt] = Object.assign({ date: x.date, ex: x.ex }, t);
    });
    return best;
  }
  function isPR(e, session) {
    var t = topSet(e); if (!t) return false;
    var prev = bestSince(exKey(e), session)[e.loadType];
    if (!prev) return false; // sin referencia comparable: no se declara récord
    if (e.loadType === 'assist') return t.val < prev.val || (t.val === prev.val && t.reps > prev.reps);
    return t.val > prev.val + 1e-9 || (Math.abs(t.val - prev.val) < 1e-9 && t.reps > prev.reps);
  }

  /* recomendación de progresión (no cambia nada automáticamente) */
  function recommendation(e, session) {
    var key = exKey(e);
    var prev = previousEntry(key, session);
    if (!prev) return { kind: 'none', text: 'Sin registro anterior: elige una carga cómoda con técnica sólida.' };
    var pe = prev.ex;
    if (pe.setsUnknown) return { kind: 'none', text: 'El registro anterior no incluye número de series; no hay datos suficientes para recomendar un incremento.' };
    if (pe.loadType !== e.loadType) return { kind: 'none', text: 'El registro anterior usa otro tipo de carga; no es comparable.' };
    var rr = repRange(pe.reps || e.reps); if (!rr) return { kind: 'none', text: '' };
    var sets = loggedSets(pe);
    var need = pe.targetSets ? pe.targetSets.min : (e.targetSets ? e.targetSets.min : 1);
    if (sets.length < need) return { kind: 'hold', text: 'Última vez: ' + sets.length + ' de ' + need + ' series. Mantén la carga y completa las series.' };
    var allTop = sets.every(function (st) { return +st.reps >= rr.hi; });
    if (!allTop) return { kind: 'hold', text: 'Mantén la carga hasta completar todas las series en ' + rr.hi + (e.loadType === 'time' ? ' s' : ' reps') + '.' };
    var ph = P70.PHASES[prev.session.phase || 3];
    var rirs = sets.filter(function (st) { return hasNum(st.rir); });
    if (rirs.length && rirs.some(function (st) { return +st.rir < ph.rirMin; })) {
      return { kind: 'hold', text: 'Llegaste al tope de repeticiones, pero con menos RIR del objetivo (' + ph.rir + '). Mantén la carga.' };
    }
    var caveat = rirs.length ? '' : ' (si la técnica y el RIR fueron los adecuados)';
    var t;
    if (e.loadType === 'assist') t = 'Reduce la asistencia al siguiente nivel (≈2.5-5 kg menos).';
    else if (e.loadType === 'time') t = 'Agrega 5-10 s por serie.';
    else if (e.noLoad) t = 'Hazlo más difícil: baja más lento, agrega pausa o pasa a la variante más exigente (sin agregar peso).';
    else if (e.loadType === 'bw') t = 'Agrega repeticiones o una carga ligera.';
    else if (e.loadType === 'machine' || e.equip === 'machine') t = 'Sube al siguiente incremento disponible de la máquina.';
    else {
      var lower = e.region === 'lower';
      if (e.loadType === 'side') t = lower ? 'Sube ≈1.25-2.5 kg por lado (2.5-5 kg total).' : 'Sube ≈0.5-1.25 kg por lado (1-2.5 kg total).';
      else t = lower ? 'Sube ≈2.5-5 kg.' : 'Sube ≈1-2.5 kg' + (e.loadType === 'db' ? ' (siguiente mancuerna).' : '.');
    }
    return { kind: 'up', text: 'Incremento sugerido' + caveat + ': ' + t };
  }

  /* ---------- peso corporal ---------- */
  function bodyweights() {
    return Object.keys(S.days).sort().map(function (d) { return { date: d, v: S.days[d].bodyweight }; }).filter(function (x) { return hasNum(x.v); });
  }

  /* ---------- resúmenes ---------- */
  function avg(arr) { return arr.length ? arr.reduce(function (a, b) { return a + b; }, 0) / arr.length : null; }
  function periodStats(from, to) {
    var t = today(); var end = to > t ? t : to;
    var cs = countSessions(from, to);
    var sets = 0, cardio = 0, durations = [], prs = [];
    S.sessions.forEach(function (s) {
      if (s.date < from || s.date > to) return;
      (s.exercises || []).forEach(function (e) { if (!e.setsUnknown) sets += loggedSets(e).length; if (isPR(e, s)) prs.push(exDisplayName(e)); });
      if (s.cardio && hasNum(s.cardio.minutes)) cardio += +s.cardio.minutes;
      if (hasNum(s.durationMin)) durations.push(+s.durationMin);
    });
    var sl = [], en = [];
    if (from <= end) range(from, end).forEach(function (d) { var r = S.days[d]; if (!r) return; if (hasNum(r.sleepHours)) sl.push(+r.sleepHours); if (hasNum(r.energy)) en.push(+r.energy); });
    var bws = bodyweights().filter(function (x) { return x.date >= from && x.date <= to; });
    return {
      sessions: cs, sets: sets, cardio: cardio, avgDuration: avg(durations),
      sleep: avg(sl), energy: avg(en), nutrition: periodCompliance(from, to, 'meal'), habits: periodCompliance(from, to),
      creatine: periodHabit(from, to, 'creatina'), prs: prs,
      bwStart: bws.length ? bws[0].v : null, bwEnd: bws.length ? bws[bws.length - 1].v : null, bwN: bws.length
    };
  }

  return {
    bind: function (state) { S = state; },
    iso: iso, parse: parse, today: today, addDays: addDays, diffDays: diffDays, dow: dow, monday: monday,
    monthStart: monthStart, monthEnd: monthEnd, fmtLong: fmtLong, fmtShort: fmtShort, fmtDow: fmtDow, monthName: monthName, range: range,
    DOWS: DOWS, DOWS_S: DOWS_S,
    routineFor: routineFor, templateFor: templateFor, cycleInfo: cycleInfo, weekKey: weekKey, phaseFor: phaseFor, plannedPhase: plannedPhase, isCompound: isCompound, phaseParams: phaseParams,
    targetSets: targetSets, repRange: repRange,
    sessionsOn: sessionsOn, sessionDone: sessionDone, isTrainingDay: isTrainingDay, dayStatus: dayStatus, countSessions: countSessions,
    dayRec: dayRec, habitApplies: habitApplies, compliance: compliance, periodCompliance: periodCompliance, periodHabit: periodHabit, streak: streak, habitState: habitState, setIsLogged: setIsLogged,
    toKg: toKg, round1: round1, exKey: exKey, exDisplayName: exDisplayName, slug: slug, hasNum: hasNum, effKg: effKg, fmtSet: fmtSet, fmtNum: fmtNum,
    topSet: topSet, volume: volume, loggedSets: loggedSets, exerciseHistory: exerciseHistory, previousEntry: previousEntry,
    allExerciseKeys: allExerciseKeys, bestSince: bestSince, isPR: isPR, recommendation: recommendation,
    bodyweights: bodyweights, periodStats: periodStats, avg: avg
  };
})();
