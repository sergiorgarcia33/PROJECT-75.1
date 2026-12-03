/* PROJECT 70 — gráficas SVG ligeras, sin librerías externas */
'use strict';
window.P70 = window.P70 || {};

P70.Charts = (function () {
  var W = 340, H = 170, PL = 34, PR = 10, PT = 12, PB = 24;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function nice(v) { return Math.abs(v) >= 100 ? Math.round(v) : Math.round(v * 10) / 10; }

  function empty(msg) {
    return '<div class="chart-empty">' + esc(msg || 'Aún no hay datos registrados para esta gráfica.') + '</div>';
  }

  /* points: [{label, y, est?}] en orden cronológico */
  function line(points, opt) {
    opt = opt || {};
    points = points.filter(function (p) { return p.y !== null && p.y !== undefined && !isNaN(p.y); });
    if (!points.length) return empty(opt.empty);
    var ys = points.map(function (p) { return p.y; });
    if (opt.goal !== undefined && opt.goal !== null) ys.push(opt.goal);
    if (opt.band) { ys.push(opt.band[0]); ys.push(opt.band[1]); }
    var min = Math.min.apply(null, ys), max = Math.max.apply(null, ys);
    if (opt.min !== undefined) min = Math.min(min, opt.min);
    if (opt.max !== undefined) max = Math.max(max, opt.max);
    if (max === min) { max += 1; min -= 1; }
    var pad = (max - min) * 0.1; max += pad; min -= pad;
    if (opt.min !== undefined && min < opt.min) min = opt.min;
    var iw = W - PL - PR, ih = H - PT - PB;
    function X(i) { return PL + (points.length === 1 ? iw / 2 : i * iw / (points.length - 1)); }
    function Y(v) { return PT + ih - (v - min) / (max - min) * ih; }
    var s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opt.title || 'Gráfica') + '">';
    for (var g = 0; g <= 3; g++) {
      var gv = min + (max - min) * g / 3; var gy = Y(gv);
      s += '<line x1="' + PL + '" x2="' + (W - PR) + '" y1="' + gy + '" y2="' + gy + '" class="grid"/>';
      s += '<text x="' + (PL - 4) + '" y="' + (gy + 3) + '" class="ax" text-anchor="end">' + nice(gv) + '</text>';
    }
    if (opt.band) {
      s += '<rect x="' + PL + '" width="' + iw + '" y="' + Y(opt.band[1]) + '" height="' + Math.max(0, Y(opt.band[0]) - Y(opt.band[1])) + '" class="band"/>';
    }
    if (opt.goal !== undefined && opt.goal !== null) {
      s += '<line x1="' + PL + '" x2="' + (W - PR) + '" y1="' + Y(opt.goal) + '" y2="' + Y(opt.goal) + '" class="goal"/>';
      s += '<text x="' + (W - PR) + '" y="' + (Y(opt.goal) - 4) + '" class="ax goal-t" text-anchor="end">Meta ' + nice(opt.goal) + '</text>';
    }
    var d = points.map(function (p, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(p.y).toFixed(1); }).join(' ');
    if (points.length > 1) s += '<path d="' + d + '" class="ln"/>';
    points.forEach(function (p, i) {
      s += '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(p.y).toFixed(1) + '" r="3.2" class="pt' + (p.est ? ' est' : '') + (p.hl ? ' hl' : '') + '"><title>' + esc(p.label + ': ' + nice(p.y)) + '</title></circle>';
    });
    var step = Math.max(1, Math.ceil(points.length / 5));
    points.forEach(function (p, i) {
      if (i % step === 0 || i === points.length - 1) s += '<text x="' + X(i) + '" y="' + (H - 6) + '" class="ax" text-anchor="middle">' + esc(p.label) + '</text>';
    });
    s += '</svg>';
    return s;
  }

  /* bars: [{label, y}] */
  function bars(items, opt) {
    opt = opt || {};
    var has = items.some(function (b) { return b.y !== null && b.y !== undefined && b.y > 0; });
    if (!items.length || (!has && !opt.showZero)) return empty(opt.empty);
    var max = Math.max.apply(null, items.map(function (b) { return b.y || 0; }).concat([opt.goal || 0, opt.max || 0]));
    if (max <= 0) max = 1;
    var iw = W - PL - PR, ih = H - PT - PB;
    var bw = iw / items.length;
    var s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opt.title || 'Gráfica') + '">';
    for (var g = 0; g <= 2; g++) {
      var gv = max * g / 2; var gy = PT + ih - gv / max * ih;
      s += '<line x1="' + PL + '" x2="' + (W - PR) + '" y1="' + gy + '" y2="' + gy + '" class="grid"/>';
      s += '<text x="' + (PL - 4) + '" y="' + (gy + 3) + '" class="ax" text-anchor="end">' + nice(gv) + '</text>';
    }
    if (opt.goal) {
      var yy = PT + ih - opt.goal / max * ih;
      s += '<line x1="' + PL + '" x2="' + (W - PR) + '" y1="' + yy + '" y2="' + yy + '" class="goal"/>';
    }
    var step = Math.max(1, Math.ceil(items.length / 7));
    items.forEach(function (b, i) {
      var v = b.y || 0; var h = v / max * ih; var x = PL + i * bw + bw * 0.18;
      var cls = 'bar' + (opt.goal && v >= opt.goal ? ' ok' : '') + (b.cls ? ' ' + b.cls : '');
      if (b.y !== null && b.y !== undefined) s += '<rect x="' + x.toFixed(1) + '" y="' + (PT + ih - h).toFixed(1) + '" width="' + (bw * 0.64).toFixed(1) + '" height="' + Math.max(h, v > 0 ? 1 : 0).toFixed(1) + '" rx="2" class="' + cls + '"><title>' + esc(b.label + ': ' + nice(v)) + '</title></rect>';
      if (i % step === 0 || i === items.length - 1) s += '<text x="' + (PL + i * bw + bw / 2).toFixed(1) + '" y="' + (H - 6) + '" class="ax" text-anchor="middle">' + esc(b.label) + '</text>';
    });
    s += '</svg>';
    return s;
  }

  return { line: line, bars: bars, empty: empty };
})();
