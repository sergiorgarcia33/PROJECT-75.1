/* PROJECT 75 — tarjeta de resumen para redes (cuerpo con músculos trabajados + métricas) */
'use strict';
window.P70 = window.P70 || {};

P70.MUSCLE_NAMES = {
  chest: 'Pecho', delts_f: 'Hombro anterior', delts_s: 'Hombro lateral', delts_r: 'Hombro posterior', biceps: 'Bíceps', triceps: 'Tríceps',
  forearms: 'Antebrazo', abs: 'Abdomen', obliques: 'Oblicuos', quads: 'Cuádriceps', adductors: 'Aductores', glutes: 'Glúteos',
  hamstrings: 'Femorales', calves: 'Pantorrillas', lats: 'Dorsales', midback: 'Espalda media', traps: 'Trapecio', lowerback: 'Lumbar'
};
/* [principales, secundarios] */
P70.EX_MUSCLES = {
  hack_squat: [['quads', 'glutes'], ['adductors']], prensa_45: [['quads', 'glutes'], ['adductors', 'hamstrings']],
  sentadilla_bulgara: [['quads', 'glutes'], ['adductors', 'hamstrings']], extension_cuadriceps: [['quads'], []], aductores: [['adductors'], []],
  gemelos: [['calves'], []], plancha: [['abs'], ['obliques']],
  press_inclinado: [['chest', 'delts_f'], ['triceps']], press_plano: [['chest'], ['delts_f', 'triceps']], pec_deck: [['chest'], ['delts_f']],
  fondos: [['chest', 'triceps'], ['delts_f']], press_hombro_mancuernas: [['delts_f', 'delts_s'], ['triceps', 'traps']],
  elevaciones_laterales: [['delts_s'], ['traps']], extension_triceps_polea: [['triceps'], []], aperturas_polea: [['chest'], ['delts_f']],
  jalon_neutro: [['lats'], ['biceps', 'midback']], remo_pecho_apoyado: [['midback', 'lats'], ['delts_r', 'biceps']],
  remo_unilateral: [['lats', 'midback'], ['biceps', 'delts_r']], reverse_pec_deck: [['delts_r'], ['midback']],
  curl_inclinado: [['biceps'], ['forearms']], curl_martillo: [['biceps', 'forearms'], []],
  peso_muerto_rumano: [['hamstrings', 'glutes'], ['lowerback']], curl_femoral_sentado: [['hamstrings'], []],
  desplante_largo: [['glutes', 'quads'], ['hamstrings', 'adductors']], curl_femoral_acostado: [['hamstrings'], []],
  pallof: [['obliques', 'abs'], []], elevacion_piernas: [['abs'], ['obliques']],
  casa_sentadilla_tempo: [['quads', 'glutes'], ['adductors']], casa_bulgara_tempo: [['quads', 'glutes'], ['adductors', 'hamstrings']],
  casa_zancada_1y12: [['quads', 'glutes'], ['hamstrings']], casa_sissy: [['quads'], []], casa_salto_sentadilla: [['quads', 'glutes'], ['calves']],
  casa_isometrica_pared: [['quads'], ['glutes']], casa_gemelos_unilateral: [['calves'], []], casa_plancha: [['abs'], ['obliques']],
  casa_flexion_tempo: [['chest'], ['triceps', 'delts_f']], casa_flexion_pies_elevados: [['chest', 'delts_f'], ['triceps']],
  casa_pike_elevado: [['delts_f', 'delts_s'], ['triceps', 'traps']], casa_arquera: [['chest'], ['triceps', 'delts_f']],
  casa_fondos_silla: [['triceps'], ['chest', 'delts_f']], casa_diamante: [['triceps'], ['chest']], casa_plancha_toques: [['abs', 'obliques'], ['delts_f']],
  casa_remo_invertido: [['midback', 'lats'], ['biceps', 'delts_r']], casa_remo_toalla: [['lats', 'midback'], ['biceps']],
  casa_superman: [['lowerback', 'glutes'], ['midback']], casa_ytw: [['delts_r', 'midback'], ['traps']], casa_lateral_iso: [['delts_s'], []],
  casa_curl_toalla: [['biceps'], ['forearms']], casa_hollow: [['abs'], []],
  casa_rumano_unilateral: [['hamstrings', 'glutes'], ['lowerback']], casa_curl_femoral_toalla: [['hamstrings'], ['glutes']],
  casa_nordico_negativo: [['hamstrings'], []], casa_desplante_pausa: [['glutes', 'quads'], ['hamstrings']],
  casa_dead_bug: [['abs'], ['obliques']], elevacion_piernas_casa: [['abs'], ['obliques']]
};
P70.TPL_MUSCLES = {
  A: [['quads'], ['adductors', 'calves', 'abs']], B: [['chest'], ['delts_f', 'delts_s', 'triceps']],
  C: [['lats', 'midback'], ['delts_r', 'biceps']], D: [['hamstrings', 'glutes'], ['calves', 'abs']]
};

P70.Share = (function () {
  /* ---------- geometría del cuerpo (dibujo original, estilizado) ---------- */
  function mir(pts) { return pts.map(function (p) { return [200 - p[0], p[1]]; }).reverse(); }
  function smooth(pts) {
    var n = pts.length, m = function (a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
    var s = m(pts[n - 1], pts[0]); var d = 'M' + s[0].toFixed(1) + ' ' + s[1].toFixed(1);
    for (var i = 0; i < n; i++) { var p = pts[i], q = m(pts[i], pts[(i + 1) % n]); d += ' Q' + p[0] + ' ' + p[1] + ' ' + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }
    return d + ' Z';
  }
  function ellipse(cx, cy, rx, ry) { return 'M' + (cx - rx) + ' ' + cy + ' a' + rx + ' ' + ry + ' 0 1 0 ' + 2 * rx + ' 0 a' + rx + ' ' + ry + ' 0 1 0 ' + (-2 * rx) + ' 0 Z'; }
  function pair(pts) { return [smooth(pts), smooth(mir(pts))]; }

  var BASE = [ellipse(100, 38, 21, 26), smooth([[90, 60], [110, 60], [113, 84], [87, 84]]),
    smooth([[56, 84], [144, 84], [151, 104], [140, 150], [132, 200], [134, 248], [131, 268], [69, 268], [66, 248], [68, 200], [60, 150], [49, 104]])]
    .concat(pair([[50, 90], [64, 96], [62, 130], [58, 186], [53, 262], [48, 290], [32, 290], [30, 262], [36, 186], [40, 128], [42, 100]]))
    .concat(pair([[67, 262], [100, 266], [100, 282], [98, 330], [94, 372], [92, 440], [92, 464], [68, 464], [70, 440], [66, 380], [63, 320], [63, 282]]));

  var FRONT = {
    delts: { keys: ['delts_f', 'delts_s'], d: pair([[52, 88], [70, 86], [70, 110], [58, 126], [46, 116], [46, 98]]) },
    chest: { keys: ['chest'], d: pair([[72, 96], [99, 98], [99, 138], [84, 146], [68, 134], [68, 108]]) },
    biceps: { keys: ['biceps'], d: pair([[44, 130], [60, 124], [60, 176], [48, 184], [40, 160]]) },
    forearms: { keys: ['forearms'], d: pair([[38, 192], [56, 188], [52, 250], [36, 252], [34, 220]]) },
    abs: { keys: ['abs'], d: [smooth([[86, 150], [114, 150], [116, 238], [100, 248], [84, 238]])] },
    obliques: { keys: ['obliques'], d: pair([[68, 148], [82, 152], [82, 232], [72, 242], [66, 196]]) },
    quads: { keys: ['quads'], d: pair([[68, 272], [90, 276], [94, 356], [80, 368], [68, 334], [64, 300]]) },
    adductors: { keys: ['adductors'], d: pair([[91, 278], [99, 280], [99, 322], [95, 336], [92, 306]]) },
    calves: { keys: ['calves'], d: pair([[68, 388], [88, 384], [88, 436], [76, 446], [68, 414]]) }
  };
  var BACK = {
    traps: { keys: ['traps'], d: [smooth([[100, 66], [128, 86], [112, 106], [100, 144], [88, 106], [72, 86]])] },
    delts: { keys: ['delts_r', 'delts_s'], d: pair([[52, 88], [70, 86], [70, 110], [58, 126], [46, 116], [46, 98]]) },
    midback: { keys: ['midback'], d: pair([[80, 104], [98, 112], [98, 152], [86, 140]]) },
    triceps: { keys: ['triceps'], d: pair([[44, 128], [60, 122], [62, 178], [48, 184], [40, 156]]) },
    forearms: { keys: ['forearms'], d: pair([[38, 192], [56, 188], [52, 250], [36, 252], [34, 220]]) },
    lats: { keys: ['lats'], d: pair([[66, 112], [84, 126], [96, 168], [92, 206], [76, 214], [64, 160]]) },
    lowerback: { keys: ['lowerback'], d: [smooth([[88, 206], [112, 206], [114, 244], [100, 250], [86, 244]])] },
    glutes: { keys: ['glutes'], d: pair([[68, 250], [99, 254], [99, 298], [78, 304], [64, 278]]) },
    hamstrings: { keys: ['hamstrings'], d: pair([[66, 308], [98, 310], [94, 364], [80, 372], [66, 340]]) },
    calves: { keys: ['calves'], d: pair([[66, 384], [90, 380], [90, 428], [76, 440], [66, 410]]) }
  };
  var C_BASE = '#1b1b1f', C_LINE = '#34343b', C_OFF = '#28282e', C_P = '#d4af37', C_S = 'rgba(212,175,55,.42)';

  function level(region, m) {
    var lv = 0; region.keys.forEach(function (k) { if (m.primary[k]) lv = 2; else if (m.secondary[k] && lv < 1) lv = 1; }); return lv;
  }
  function fillFor(lv) { return lv === 2 ? C_P : lv === 1 ? C_S : C_OFF; }

  /* ---------- músculos trabajados en la sesión ---------- */
  function sessionMuscles(s) {
    var L = P70.L, pr = {}, se = {}, any = false;
    (s.exercises || []).forEach(function (e) {
      var did = e.status === 'done' || e.status === 'substituted' || L.loggedSets(e).length > 0;
      if (!did) return;
      var map = P70.EX_MUSCLES[e.exId] || P70.TPL_MUSCLES[s.templateId]; if (!map) return;
      any = true; map[0].forEach(function (k) { pr[k] = 1; }); map[1].forEach(function (k) { se[k] = 1; });
    });
    Object.keys(pr).forEach(function (k) { delete se[k]; });
    return { primary: pr, secondary: se, any: any };
  }

  /* ---------- SVG para la app ---------- */
  function figureSvg(regions, m, label) {
    var h = '<g>';
    BASE.forEach(function (d) { h += '<path d="' + d + '" fill="' + C_BASE + '" stroke="' + C_LINE + '" stroke-width="1"/>'; });
    Object.keys(regions).forEach(function (k) { var r = regions[k], f = fillFor(level(r, m)); r.d.forEach(function (d) { h += '<path d="' + d + '" fill="' + f + '" stroke="#0a0a0b" stroke-width="1.2"/>'; }); });
    return h + '<text x="100" y="486" text-anchor="middle" fill="#8f8f96" font-size="13" font-weight="700" letter-spacing="3">' + label + '</text></g>';
  }
  function bodySvg(s) {
    var m = sessionMuscles(s);
    return '<svg class="body-svg" viewBox="0 0 420 495" role="img" aria-label="Músculos trabajados">' + figureSvg(FRONT, m, 'FRENTE') + '<g transform="translate(220 0)">' + figureSvg(BACK, m, 'ESPALDA') + '</g></svg>';
  }

  /* ---------- métricas ---------- */
  function metrics(s) {
    var L = P70.L;
    var dur = L.hasNum(s.durationMin) ? +s.durationMin : (s.startedAt && s.endedAt ? Math.round((s.endedAt - s.startedAt) / 60000) : null);
    var vol = 0, volEst = false, volN = 0, reps = 0, tut = 0, sets = 0, prs = 0, exDone = 0;
    (s.exercises || []).forEach(function (e) {
      var ls = L.loggedSets(e);
      if (e.status === 'done' || e.status === 'substituted' || ls.length) exDone++;
      if (!e.setsUnknown) sets += ls.length;
      ls.forEach(function (st) { if (e.loadType === 'time') tut += +st.reps; else reps += +st.reps; });
      var v = L.volume(e); if (v) { vol += v.kg; volN++; if (v.est) volEst = true; }
      if (L.isPR(e, s)) prs++;
    });
    var cardio = s.cardio && L.hasNum(s.cardio.minutes) ? +s.cardio.minutes : 0;
    return { dur: dur, vol: vol, volEst: volEst, hasVol: volN > 0, reps: reps, tut: tut, sets: sets, prs: prs, exDone: exDone, exTotal: (s.exercises || []).length, cardio: cardio };
  }
  function fmtDur(min) { if (min === null || min === undefined) return '—'; var h = Math.floor(min / 60), m = Math.round(min % 60); return h ? h + 'h ' + (m < 10 ? '0' : '') + m + 'm' : m + ' min'; }
  function fmtK(n) { return n >= 10000 ? (Math.round(n / 100) / 10).toLocaleString('es-MX') + 'k' : Math.round(n).toLocaleString('es-MX'); }
  function tiles(s) {
    var x = metrics(s), t = [];
    t.push(['TIEMPO', fmtDur(x.dur), '']);
    if (x.hasVol) t.push(['VOLUMEN', fmtK(x.vol), x.volEst ? 'kg (est.)' : 'kg']);
    else t.push(['REPETICIONES', String(x.reps), 'totales']);
    t.push(['SERIES', String(x.sets), x.exDone + '/' + x.exTotal + ' ejercicios']);
    if (x.dur) {
      if (x.hasVol) t.push(['DENSIDAD', String(Math.round(x.vol / x.dur)), 'kg/min']);
      else t.push(['DENSIDAD', (Math.round(x.reps / x.dur * 10) / 10).toString(), 'reps/min']);
    } else if (x.tut) t.push(['ISOMETRÍA', Math.round(x.tut) + ' s', 'bajo tensión']);
    else t.push(['EJERCICIOS', String(x.exDone), 'de ' + x.exTotal]);
    t.push(['RÉCORDS', String(x.prs), x.prs === 1 ? 'nuevo' : 'nuevos']);
    if (x.cardio) t.push(['CARDIO', String(x.cardio), 'min']);
    else if (x.tut && x.dur) t.push(['ISOMETRÍA', Math.round(x.tut) + ' s', 'bajo tensión']);
    else t.push(['EJERCICIOS', String(x.exDone), 'de ' + x.exTotal]);
    return t;
  }
  function muscleList(s) {
    var m = sessionMuscles(s);
    return Object.keys(m.primary).map(function (k) { return P70.MUSCLE_NAMES[k]; });
  }

  /* ---------- tarjeta en canvas (1080×1920, formato historia) ---------- */
  var HEAD = '"Avenir Next Condensed", "DIN Condensed", "Arial Narrow", system-ui, sans-serif';
  var BODY = '-apple-system, "SF Pro Text", system-ui, sans-serif';
  function spaced(ctx, text, x, y, sp, align) {
    var w = 0, chars = text.split(''); chars.forEach(function (c) { w += ctx.measureText(c).width + sp; }); w -= sp;
    var cx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    var a = ctx.textAlign; ctx.textAlign = 'left';
    chars.forEach(function (c) { ctx.fillText(c, cx, y); cx += ctx.measureText(c).width + sp; });
    ctx.textAlign = a; return w;
  }
  function wrap(ctx, text, maxW) {
    var words = text.split(' '), lines = [], line = '';
    words.forEach(function (w) { var t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; });
    if (line) lines.push(line); return lines;
  }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function drawFigure(ctx, regions, m, ox, oy, sc, label) {
    ctx.save(); ctx.translate(ox, oy); ctx.scale(sc, sc);
    ctx.lineWidth = 1; ctx.strokeStyle = C_LINE; ctx.fillStyle = C_BASE;
    BASE.forEach(function (d) { var p = new Path2D(d); ctx.fill(p); ctx.stroke(p); });
    Object.keys(regions).forEach(function (k) {
      var r = regions[k], lv = level(r, m);
      r.d.forEach(function (d) {
        var p = new Path2D(d);
        if (lv === 2) { ctx.shadowColor = 'rgba(212,175,55,.55)'; ctx.shadowBlur = 14; } else ctx.shadowBlur = 0;
        ctx.fillStyle = fillFor(lv); ctx.fill(p); ctx.shadowBlur = 0;
        ctx.lineWidth = 1.3; ctx.strokeStyle = '#0a0a0b'; ctx.stroke(p);
      });
    });
    ctx.restore();
    ctx.fillStyle = '#8f8f96'; ctx.font = '700 26px ' + HEAD; spaced(ctx, label, ox + 100 * sc, oy + 492 * sc, 6, 'center');
  }
  function render(s, quote) {
    var L = P70.L, W = 1080, H = 1920;
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var ctx = c.getContext('2d'); ctx.textBaseline = 'alphabetic';
    var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#16140e'); g.addColorStop(0.35, '#0b0b0c'); g.addColorStop(1, '#050505');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    var rg = ctx.createRadialGradient(W / 2, 760, 50, W / 2, 760, 620); rg.addColorStop(0, 'rgba(212,175,55,.10)'); rg.addColorStop(1, 'rgba(212,175,55,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#d4af37'; ctx.fillRect(0, 0, W, 8);
    // marca
    ctx.font = '700 60px ' + HEAD; ctx.fillStyle = '#f4f4f2';
    var wP = spaced(ctx, 'PROJECT ', 80, 140, 10, 'left'); ctx.fillStyle = '#d4af37'; spaced(ctx, '75', 80 + wP + 10, 140, 10, 'left');
    ctx.font = '600 22px ' + HEAD; ctx.fillStyle = '#8f8f96'; spaced(ctx, 'STRENGTH · DISCIPLINE · PERFORMANCE', 82, 182, 7, 'left');
    // fecha y sesión
    ctx.textAlign = 'right'; ctx.font = '600 30px ' + BODY; ctx.fillStyle = '#c9c9cf';
    ctx.fillText(L.fmtDow(s.date).toUpperCase(), W - 80, 140);
    var ph = P70.PHASES[s.phase];
    ctx.textAlign = 'left';
    var title = (s.title || 'Entrenamiento').replace(/\s*\(en casa\)|\s*\(extra\)/i, '').toUpperCase();
    ctx.font = '800 76px ' + HEAD; ctx.fillStyle = '#f4f4f2';
    var tl = wrap(ctx, title, W - 160).slice(0, 2); tl.forEach(function (l, i) { ctx.fillText(l, 80, 290 + i * 78); });
    var y = 290 + (tl.length - 1) * 78 + 58;
    var tags = []; if (ph) tags.push(((s.cycleNo ? 'C' + s.cycleNo + ' · S' + s.weekNo + ' · ' : '') + ph.name).toUpperCase()); if (s.location === 'casa') tags.push('EN CASA · PESO CORPORAL'); if (s.type !== 'scheduled') tags.push(s.type === 'initial' ? 'SESIÓN INICIAL' : 'EXTRAORDINARIO');
    if (L.sessionDone(s)) tags.push('COMPLETADO');
    ctx.font = '700 24px ' + HEAD; var tx = 80;
    tags.forEach(function (t) {
      var w = 0; t.split('').forEach(function (ch) { w += ctx.measureText(ch).width + 3; }); w += 28;
      if (tx + w > W - 80) { tx = 80; y += 56; }
      rr(ctx, tx, y - 30, w, 44, 22); ctx.fillStyle = t === 'COMPLETADO' ? 'rgba(52,209,122,.16)' : 'rgba(212,175,55,.14)'; ctx.fill();
      ctx.fillStyle = t === 'COMPLETADO' ? '#34d17a' : '#d4af37'; spaced(ctx, t, tx + 14, y, 3, 'left'); tx += w + 12;
    });
    // cuerpos
    var m = sessionMuscles(s); var sc = 1.36, top = y + 44;
    drawFigure(ctx, FRONT, m, W / 2 - 200 * sc - 20, top, sc, 'FRENTE');
    drawFigure(ctx, BACK, m, W / 2 + 20, top, sc, 'ESPALDA');
    var ml = muscleList(s);
    var yMus = top + 500 * sc + 30;
    ctx.textAlign = 'center'; ctx.font = '700 34px ' + HEAD; ctx.fillStyle = '#f0d27a';
    var mlines = wrap(ctx, (ml.length ? ml.join(' · ') : 'Músculos sin registrar').toUpperCase(), W - 160).slice(0, 2);
    mlines.forEach(function (l, i) { spaced(ctx, l, W / 2, yMus + i * 44, 3, 'center'); });
    // métricas
    var t = tiles(s); var gx = 80, gy = yMus + mlines.length * 44 + 24, cw = (W - 160 - 2 * 24) / 3, ch = 150;
    t.forEach(function (tt, i) {
      var cx = gx + (i % 3) * (cw + 24), cy = gy + Math.floor(i / 3) * (ch + 20);
      rr(ctx, cx, cy, cw, ch, 24); ctx.fillStyle = 'rgba(255,255,255,.045)'; ctx.fill(); ctx.strokeStyle = 'rgba(212,175,55,.22)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.textAlign = 'left'; ctx.font = '700 22px ' + HEAD; ctx.fillStyle = '#8f8f96'; spaced(ctx, tt[0], cx + 24, cy + 44, 4, 'left');
      ctx.font = '800 62px ' + HEAD; ctx.fillStyle = tt[0] === 'RÉCORDS' && tt[1] !== '0' ? '#d4af37' : '#f4f4f2';
      var v = tt[1]; while (ctx.measureText(v).width > cw - 40 && parseInt(ctx.font, 10) > 34) ctx.font = '800 ' + (parseInt(ctx.font.split(' ')[1], 10) - 4) + 'px ' + HEAD;
      ctx.fillText(v, cx + 24, cy + 104);
      ctx.font = '500 22px ' + BODY; ctx.fillStyle = '#8f8f96'; ctx.fillText(tt[2], cx + 24, cy + 134);
    });
    // frase
    var qy = gy + 2 * (ch + 20) + 36;
    ctx.font = 'italic 600 34px ' + BODY; var ql0 = wrap(ctx, '“' + quote.t + '”', W - 200).slice(0, 3);
    ctx.fillStyle = '#d4af37'; ctx.fillRect(80, qy - 4, 6, ql0.length * 44 + (quote.a ? 40 : 6));
    ctx.textAlign = 'left'; ctx.fillStyle = '#f4f4f2';
    var ql = ql0; ql.forEach(function (l, i) { ctx.fillText(l, 110, qy + 30 + i * 44); });
    if (quote.a) { ctx.font = '600 24px ' + BODY; ctx.fillStyle = '#d4af37'; ctx.fillText('— ' + quote.a, 110, qy + 30 + ql.length * 44 + 4); }
    // pie
    ctx.textAlign = 'center'; ctx.font = '700 24px ' + HEAD; ctx.fillStyle = '#5d5d64';
    spaced(ctx, 'DISCIPLINA ANTES QUE INTENSIDAD', W / 2, H - 56, 6, 'center');
    ctx.fillStyle = '#d4af37'; ctx.fillRect(W / 2 - 40, H - 34, 80, 4);
    return c;
  }

  return { sessionMuscles: sessionMuscles, bodySvg: bodySvg, metrics: metrics, tiles: tiles, muscleList: muscleList, render: render };
})();
