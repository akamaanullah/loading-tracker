/* Reports - PHP later: reports.php?type=psid|vehicle|date|location with GROUP BY queries */
(function () {
  'use strict';
  if (!App.boot({ page: 'reports', title: 'Reports', crumbs: [['Reports']] })) return;
  var $ = App.$, I = App.icon, esc = App.esc;
  var type = App.param('type') || 'psid', lastRows = [];
  var TYPES = [['psid', 'PSID-wise', 'psid'], ['vehicle', 'Vehicle-wise', 'truck'], ['date', 'Date-wise', 'calendar'], ['location', 'Location-wise', 'pin']];
  DB.all('items').forEach(function (it) { $('#fItem').insertAdjacentHTML('beforeend', '<option value="' + it.id + '">' + esc(it.name) + '</option>'); });

  function loads() {
    var f = $('#dFrom').value, t = $('#dTo').value, item = $('#fItem').value;
    return App.scoped(DB.all('loadings')).filter(function (l) { return l.status === 'active' && (!f || l.date >= f) && (!t || l.date <= t) && (!item || l.itemId === Number(item)); });
  }
  function byUnit(list) { var o = {}; list.forEach(function (l) { var un = DB.item(l.itemId).unit; o[un] = (o[un] || 0) + Number(l.qty); }); return Object.keys(o).map(function (k) { return App.qty(o[k], k); }).join(' · ') || '-'; }
  function group(list, keyFn) { var g = {}; list.forEach(function (l) { var k = keyFn(l); (g[k] = g[k] || []).push(l); }); return g; }

  function render() {
    $('#tabs').innerHTML = TYPES.map(function (t) { return '<button data-t="' + t[0] + '" class="' + (type === t[0] ? 'on' : '') + '">' + I(t[2], 'sm') + t[1] + '</button>'; }).join('');
    App.$$('#tabs button').forEach(function (b) { b.onclick = function () { type = b.dataset.t; history.replaceState(null, '', '?type=' + type); render(); }; });
    var L = loads(), psidIds = Array.from(new Set(L.map(function (l) { return l.psidId; })));
    var f = $('#dFrom').value, t = $('#dTo').value;
    var bl = App.scoped(DB.all('blocked')).filter(function (b) { var d = b.at.slice(0, 10); return (!f || d >= f) && (!t || d <= t); });
    var sc = function (ic, cls, lbl, val, sub) { return '<div class="card stat"><div class="ic ' + cls + '">' + I(ic) + '</div><div><div class="lbl">' + lbl + '</div><div class="val">' + val + '</div><div class="sub">' + sub + '</div></div></div>'; };
    $('#sum').innerHTML = sc('truck', 'ic-orange', 'Trucks loaded', L.length, (f || t) ? App.date(f || '') + ' to ' + App.date(t || DB.TODAY) : 'All time') +
      sc('psid', 'ic-teal', 'PSIDs used', psidIds.length, psidIds.filter(function (id) { return DB.balanceState(id) === 'finished'; }).length + ' finished') +
      sc('scale', 'ic-dark', 'Quantity loaded', '<span style="font-size:17px">' + byUnit(L) + '</span>', 'Grouped by unit') +
      sc('ban', 'ic-bad', 'Blocked attempts', bl.length, 'Over-loading stopped');

    var head, rows = [], chartL = [], chartV = [], csv;
    if (type === 'psid') {
      var g = group(L, function (l) { return l.psidId; });
      head = ['PSID no.', 'Item', 'Location', 'Paid', 'Loaded (period)', 'Balance now', 'Trucks', 'Customs'];
      csv = [['PSID No.', 'Item', 'Unit', 'Location', 'Paid', 'Loaded in period', 'Balance now', 'Trucks', 'Customs']];
      Object.keys(g).map(Number).sort(function (a, b) { return g[b].length - g[a].length; }).forEach(function (id) {
        var p = DB.psid(id), it = DB.item(p.itemId), q = g[id].reduce(function (s, l) { return s + l.qty; }, 0);
        rows.push(['<td class="card-title" data-label="PSID">' + App.psidLink(p) + '</td>', esc(it.name), esc(DB.location(p.locationId).code), '<span class="num">' + App.qty(p.paidQty, it.unit) + '</span>', '<span class="num">' + App.qty(q, it.unit) + '</span>', '<b class="num ' + (DB.balance(id) <= 0 ? 'text-bad' : '') + '">' + App.qty(DB.balance(id), it.unit) + '</b>', g[id].length, App.customsBadge(p.customsStatus, true)]);
        csv.push(["'" + p.number, it.name, it.unit, DB.location(p.locationId).name, p.paidQty, q, DB.balance(id), g[id].length, App.CUSTOMS[p.customsStatus].label]);
        chartL.push('…' + p.number.slice(-5)); chartV.push(g[id].length);
      });
      $('#chartTitle').textContent = 'Trucks per PSID';
    } else if (type === 'vehicle') {
      var gv = group(L, function (l) { return l.vehicleRegNo; });
      head = ['Vehicle', 'Make & type', 'Trips', 'Items', 'Quantity', 'Last trip'];
      csv = [['Vehicle', 'Make & Type', 'Trips', 'Items', 'Quantity', 'Last trip']];
      Object.keys(gv).sort(function (a, b) { return gv[b].length - gv[a].length; }).forEach(function (k) {
        var list = gv[k], items = Array.from(new Set(list.map(function (l) { return DB.item(l.itemId).name; }))).join(', '), last = list.map(function (l) { return l.date; }).sort().pop();
        rows.push(['<td class="card-title" data-label="Vehicle"><b>' + esc(k) + '</b></td>', esc(list[0].makeType), '<b>' + list.length + '</b>', esc(items), '<span class="num">' + byUnit(list) + '</span>', App.date(last)]);
        csv.push([k, list[0].makeType, list.length, items, byUnit(list), App.date(last)]);
        chartL.push(k); chartV.push(list.length);
      });
      chartL = chartL.slice(0, 10); chartV = chartV.slice(0, 10);
      $('#chartTitle').textContent = 'Trips per vehicle (top 10)';
    } else if (type === 'date') {
      var gd = group(L, function (l) { return l.date; });
      head = ['Date', 'Trucks', 'PSIDs', 'Items', 'Quantity'];
      csv = [['Date', 'Trucks', 'PSIDs', 'Items', 'Quantity']];
      var keys = Object.keys(gd).sort();
      keys.slice().reverse().forEach(function (d) {
        var list = gd[d], ps = new Set(list.map(function (l) { return l.psidId; })).size, items = Array.from(new Set(list.map(function (l) { return DB.item(l.itemId).name; }))).join(', ');
        rows.push(['<td class="card-title" data-label="Date"><b>' + App.dateNice(d) + '</b></td>', '<b>' + list.length + '</b>', ps, esc(items), '<span class="num">' + byUnit(list) + '</span>']);
        csv.push([App.date(d), list.length, ps, items, byUnit(list)]);
      });
      keys.slice(-14).forEach(function (d) { chartL.push(App.date(d).slice(0, 5)); chartV.push(gd[d].length); });
      $('#chartTitle').textContent = 'Trucks per day';
    } else {
      var gl = group(L, function (l) { return l.locationId; });
      head = ['Location', 'Trucks', 'PSIDs used', 'Open PSIDs', 'Blocked', 'Quantity'];
      csv = [['Location', 'Trucks', 'PSIDs used', 'Open PSIDs', 'Blocked', 'Quantity']];
      App.myLocations().filter(function (l) { return App.inScope(l.id); }).forEach(function (loc) {
        var list = gl[loc.id] || [], ps = new Set(list.map(function (l) { return l.psidId; })).size;
        var open = DB.all('psids').filter(function (p) { return p.locationId === loc.id && DB.balanceState(p.id) !== 'finished'; }).length;
        var b = bl.filter(function (x) { return x.locationId === loc.id; }).length;
        rows.push(['<td class="card-title" data-label="Location"><b>' + esc(loc.name) + '</b></td>', '<b>' + list.length + '</b>', ps, open, b ? '<span class="badge b-bad">' + b + '</span>' : '0', '<span class="num">' + byUnit(list) + '</span>']);
        csv.push([loc.name, list.length, ps, open, b, byUnit(list)]);
        chartL.push(loc.code); chartV.push(list.length);
      });
      $('#chartTitle').textContent = 'Trucks per location';
    }
    $('#chartSub').textContent = L.length + ' trucks';
    if (chartV.length) Charts.bar($('#chart'), chartL, chartV, { unit: 'trucks', color: '#0f7c86' }); else $('#chart').innerHTML = App.emptyState('chart', 'No data for this period', 'Choose other dates.');

    var cs = { paid: 0, pending: 0, not_paid: 0 };
    (psidIds.length ? psidIds.map(DB.psid) : App.scoped(DB.all('psids'))).forEach(function (p) { cs[p.customsStatus]++; });
    Charts.donut($('#donut'), [{ label: 'Paid', value: cs.paid, color: '#138a4b' }, { label: 'Not verified', value: cs.pending, color: '#94a3b8' }, { label: 'Not paid', value: cs.not_paid, color: '#cc2b2b' }], { centerLabel: 'PSIDs' });

    $('#tblTitle').textContent = TYPES.filter(function (x) { return x[0] === type; })[0][1] + ' report';
    $('#tblSub').textContent = rows.length + ' rows';
    $('#tbl').innerHTML = rows.length ? '<thead><tr>' + head.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return /^<td/.test(String(c)) ? c : '<td data-label="' + head[i] + '">' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody>' : '<tbody><tr><td>' + App.emptyState('chart', 'No loadings in this period', 'Change the dates or item filter.') + '</td></tr></tbody>';
    lastRows = csv;
  }
  App.$$('#quick button').forEach(function (b) { b.onclick = function () {
    App.$$('#quick button').forEach(function (x) { x.classList.toggle('on', x === b); });
    if (b.dataset.r === 'all') { $('#dFrom').value = ''; $('#dTo').value = ''; } else { var d = new Date(); d.setDate(d.getDate() - Number(b.dataset.r) + 1); $('#dFrom').value = DB.iso(d); $('#dTo').value = DB.TODAY; }
    render(); }; });
  ['dFrom', 'dTo', 'fItem'].forEach(function (k) { $('#' + k).addEventListener('input', function () { App.$$('#quick button').forEach(function (x) { x.classList.remove('on'); }); render(); }); });
  $('#exportBtn').onclick = function () { App.downloadCSV('report-' + type + '-' + DB.TODAY + '.csv', lastRows); };
  $('#printBtn').onclick = function () { window.print(); };
  window.Page = { refresh: render };
  render();
  window.addEventListener('resize', function () { clearTimeout(window._rz); window._rz = setTimeout(render, 250); });
})();
