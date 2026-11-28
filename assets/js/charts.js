/* Tiny SVG charts (no library). PHP later: keep as is, feed JSON from the server. */
(function (global) {
  'use strict';
  function nice(n) { if (n <= 0) return 1; var p = Math.pow(10, Math.floor(Math.log10(n))); var f = n / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; }
  function short(n) { return n >= 1e6 ? (n / 1e6).toFixed(n % 1e6 ? 1 : 0) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(n % 1e3 ? 1 : 0) + 'k' : String(n); }

  /** bar(el, labels, values, {color, unit, height}) */
  function bar(el, labels, values, o) {
    o = o || {};
    var W = Math.max(320, el.clientWidth || 600), H = o.height || 240, pl = 44, pr = 10, pt = 16, pb = 34;
    var max = nice(Math.max.apply(null, values.concat([1])));
    var n = labels.length, cw = (W - pl - pr) / n, bw = Math.min(46, cw * .58);
    var s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" style="height:' + H + 'px" role="img" aria-label="' + (o.title || 'Chart') + '">';
    for (var g = 0; g <= 4; g++) {
      var y = pt + (H - pt - pb) * g / 4, v = max * (1 - g / 4);
      s += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y + '" y2="' + y + '" stroke="#e8eef1" />';
      s += '<text x="' + (pl - 8) + '" y="' + (y + 4) + '" text-anchor="end" font-size="11" fill="#8a9aa3">' + short(Math.round(v)) + '</text>';
    }
    values.forEach(function (v, i) {
      var h = (H - pt - pb) * v / max, x = pl + cw * i + (cw - bw) / 2, y = H - pb - h;
      var col = typeof o.color === 'function' ? o.color(i, v) : (o.color || '#0f7c86');
      s += '<g><title>' + labels[i] + ': ' + Number(v).toLocaleString('en-US') + ' ' + (o.unit || '') + '</title>';
      s += '<rect x="' + x + '" y="' + y + '" width="' + bw + '" height="' + Math.max(h, v ? 2 : 0) + '" rx="6" fill="' + col + '"/>';
      if (v && o.showValues !== false && n <= 14) s += '<text x="' + (x + bw / 2) + '" y="' + (y - 5) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#3c4f59">' + short(v) + '</text>';
      s += '</g>';
      var lab = String(labels[i]); if (lab.length > 12) lab = lab.slice(0, 11) + '…';
      s += '<text x="' + (x + bw / 2) + '" y="' + (H - 12) + '" text-anchor="middle" font-size="11.5" fill="#6b7d87">' + lab + '</text>';
    });
    el.innerHTML = s + '</svg>';
  }

  /** donut(el, [{label, value, color}]) */
  function donut(el, parts, o) {
    o = o || {};
    var total = parts.reduce(function (a, p) { return a + p.value; }, 0) || 1, r = 52, c = 2 * Math.PI * r, off = 0;
    var s = '<div style="display:flex;align-items:center;gap:22px;flex-wrap:wrap"><svg viewBox="0 0 140 140" width="140" height="140" role="img" aria-label="' + (o.title || 'Chart') + '"><circle cx="70" cy="70" r="' + r + '" fill="none" stroke="#edf2f4" stroke-width="18"/>';
    parts.forEach(function (p) {
      var len = c * p.value / total;
      s += '<circle cx="70" cy="70" r="' + r + '" fill="none" stroke="' + p.color + '" stroke-width="18" stroke-dasharray="' + len + ' ' + (c - len) + '" stroke-dashoffset="' + (-off) + '" transform="rotate(-90 70 70)"><title>' + p.label + ': ' + p.value + '</title></circle>';
      off += len;
    });
    s += '<text x="70" y="68" text-anchor="middle" font-size="22" font-weight="800" fill="#12222b">' + (o.center != null ? o.center : total) + '</text><text x="70" y="86" text-anchor="middle" font-size="11" fill="#6b7d87">' + (o.centerLabel || 'total') + '</text></svg><div class="stack" style="flex:1;min-width:140px">';
    parts.forEach(function (p) { s += '<div style="display:flex;justify-content:space-between;gap:10px;font-size:13.5px;margin-top:8px"><span><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:' + p.color + ';margin-right:8px"></i>' + p.label + '</span><b>' + p.value + '</b></div>'; });
    el.innerHTML = s + '</div></div>';
  }

  /** hbars(el, [{label, value, sub}], unit) */
  function hbars(el, rows, unit) {
    var max = Math.max.apply(null, rows.map(function (r) { return r.value; }).concat([1]));
    el.innerHTML = rows.map(function (r) {
      return '<div class="hbar"><div class="name" title="' + r.label + '">' + r.label + '</div><div class="track"><span style="width:' + (r.value / max * 100).toFixed(1) + '%"></span></div><div class="r num bold" style="text-align:right">' + short(r.value) + (unit ? ' <span class="muted xs">' + unit + '</span>' : '') + '</div></div>';
    }).join('');
  }
  global.Charts = { bar: bar, donut: donut, hbars: hbars, short: short };
})(window);
