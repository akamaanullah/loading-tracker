/* Loading register (Excel-like) - PHP later: loading-list.php with GET filters + LIMIT/OFFSET */
(function () {
  'use strict';
  if (!App.boot({ page: 'loading-list', title: 'Loading Register', crumbs: [['Loading Register']] })) return;
  var $ = App.$, I = App.icon, esc = App.esc;
  var page = 1, SIZE = 25;
  $('#headActions').innerHTML = (App.can('export') ? '<button class="btn btn-light" id="exp">' + I('download') + ' Export Excel (CSV)</button>' : '') + '<button class="btn btn-light hide-mobile" onclick="window.print()">' + I('printer') + ' Print</button>' + (App.can('loading.create') ? '<a class="btn btn-primary" href="loading-new.html">' + I('plus') + ' New loading</a>' : '');
  DB.all('items').forEach(function (it) { $('#fItem').insertAdjacentHTML('beforeend', '<option value="' + it.id + '">' + esc(it.name) + '</option>'); });
  if (App.param('q')) $('#q').value = App.param('q');
  if (App.param('psid')) $('#q').value = DB.psid(App.param('psid')) ? DB.psid(App.param('psid')).number : '';
  if (App.param('today')) { $('#dFrom').value = DB.TODAY; $('#dTo').value = DB.TODAY; }

  function filtered() {
    var q = $('#q').value.trim().toLowerCase(), qd = q.replace(/[\s-]/g, ''), from = $('#dFrom').value, to = $('#dTo').value, item = $('#fItem').value, cus = $('#fCustoms').value, stt = $('#fStatus').value;
    return App.scoped(DB.all('loadings')).filter(function (l) {
      var p = DB.psid(l.psidId);
      if (stt && l.status !== stt) return false;
      if (from && l.date < from) return false; if (to && l.date > to) return false;
      if (item && l.itemId !== Number(item)) return false;
      if (cus && p.customsStatus !== cus) return false;
      if (!q) return true;
      return l.vehicleRegNo.toLowerCase().replace(/-/g, '').indexOf(qd) >= 0 || p.number.indexOf(qd) >= 0 || DB.item(l.itemId).name.toLowerCase().indexOf(q) >= 0 || (l.biltyNo || '').toLowerCase().indexOf(q) >= 0 || (l.makeType || '').toLowerCase().indexOf(q) >= 0;
    }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : (a.createdAt < b.createdAt ? 1 : -1); });
  }

  function render() {
    var all = filtered(), pg = App.paginate(all, page, SIZE); page = pg.page;
    var tbl = $('#tbl');
    if (!all.length) {
      tbl.innerHTML = '<tbody><tr><td>' + App.emptyState('list', 'No loadings found', 'Try clearing the filters or search.', '<button class="btn btn-light" onclick="document.getElementById(\'clearF\').click()">Clear filters</button>') + '</td></tr></tbody>';
      $('#pager').innerHTML = ''; return;
    }
    var totals = {};
    all.filter(function (l) { return l.status === 'active'; }).forEach(function (l) { var un = DB.item(l.itemId).unit; totals[un] = (totals[un] || 0) + Number(l.qty); });
    tbl.innerHTML = '<thead><tr><th>S. No.</th><th>Date</th><th>Veh Regn No.</th><th>Make &amp; Type</th><th>Load / Item / Cargo</th><th>A/U</th><th class="r">Qty</th><th>PSID No.</th><th>Customs Paid?</th><th>PSID Check</th><th class="hide-mobile">Location</th></tr></thead><tbody>' +
      pg.rows.map(function (l, i) {
        var p = DB.psid(l.psidId), it = DB.item(l.itemId), cancelled = l.status === 'cancelled';
        var paid = p.customsStatus === 'paid' ? '<span class="badge b-ok no-dot">Yes</span>' : p.customsStatus === 'not_paid' ? '<span class="badge b-bad no-dot">No</span>' : '<span class="badge b-pend no-dot">Not verified</span>';
        var check = cancelled ? '<span class="badge b-pend">Cancelled</span>' : p.customsStatus === 'paid' ? '<span class="text-ok bold">OK</span>' : '<span class="text-bad bold">Check</span>';
        return '<tr class="clickable ' + (cancelled ? 'row-cancel' : p.customsStatus === 'not_paid' ? 'row-bad' : '') + '" data-id="' + l.id + '"><td data-label="S. No." class="num hide-sm">' + (pg.from + i) + '</td><td data-label="Date" class="nowrap">' + App.date(l.date) + '</td><td class="card-title" data-label="Vehicle"><b>' + esc(l.vehicleRegNo) + '</b></td><td data-label="Make & Type" class="hide-sm">' + esc(l.makeType) + '</td><td data-label="Item">' + esc(it.name) + '</td><td data-label="A/U" class="hide-sm">' + it.unit + '</td><td class="r num bold" data-label="Qty">' + '<span>' + App.num(l.qty) + ' <span class="unit-sm">' + it.unit + '</span></span></td><td data-label="PSID No." class="mono"><a href="psid-detail.html?id=' + p.id + '">' + esc(p.number) + '</a></td><td data-label="Customs Paid?">' + paid + '</td><td data-label="PSID Check" class="hide-sm">' + check + '</td><td data-label="Location" class="hide-mobile">' + esc(DB.location(l.locationId).code) + '</td></tr>';
      }).join('') + '</tbody><tfoot><tr><td colspan="6" data-label="">' + all.length + ' entries</td><td class="r num" colspan="5" data-label="Total" style="text-align:left">' + Object.keys(totals).map(function (k) { return App.qty(totals[k], k); }).join(' · ') + '</td></tr></tfoot>';
    App.$$('tr.clickable', tbl).forEach(function (tr) { tr.onclick = function (e) { if (e.target.closest('a')) return; App.loadingDetail(DB.find('loadings', tr.dataset.id), render); }; });
    $('#pager').innerHTML = App.pagerHTML(pg);
    App.$$('#pager [data-pg]').forEach(function (b) { b.onclick = function () { page = Number(b.dataset.pg); render(); window.scrollTo({ top: 0, behavior: 'smooth' }); }; });
  }
  ['q', 'dFrom', 'dTo', 'fItem', 'fCustoms', 'fStatus'].forEach(function (k) { $('#' + k).addEventListener('input', function () { page = 1; render(); }); });
  $('#clearF').onclick = function () { ['q', 'dFrom', 'dTo', 'fItem', 'fCustoms'].forEach(function (k) { $('#' + k).value = ''; }); $('#fStatus').value = 'active'; page = 1; render(); };
  if ($('#exp')) $('#exp').onclick = function () { App.downloadCSV('loading-register-' + DB.TODAY + '.csv', App.registerRows(filtered().slice().reverse())); };
  window.Page = { refresh: render };
  render();
})();
