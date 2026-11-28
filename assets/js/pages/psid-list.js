/* PSID Ledger list - PHP later: psid-list.php (SQL: paid - SUM(loadings) as balance) */
(function () {
  'use strict';
  if (!App.boot({ page: 'psid-list', title: 'PSID Ledger', crumbs: [['PSID Ledger']] })) return;
  var $ = App.$, I = App.icon, esc = App.esc;
  var state = { f: App.param('f') || 'all', q: App.param('q') || '', item: '', view: localStorage.getItem('psid.view') || (innerWidth < 640 ? 'cards' : 'cards') };

  $('#headActions').innerHTML = (App.can('export') ? '<button class="btn btn-light" id="exp">' + I('download') + ' Export</button>' : '') + (App.can('psid.create') ? '<a class="btn btn-primary" href="psid-new.html">' + I('plus') + ' Add PSID</a>' : '');
  DB.all('items').forEach(function (it) { $('#fItem').insertAdjacentHTML('beforeend', '<option value="' + it.id + '">' + esc(it.name) + ' (' + it.unit + ')</option>'); });
  $('#q').value = state.q;

  var TABS = [
    ['all', 'All', function () { return true; }],
    ['open', 'Has balance', function (p) { return DB.balanceState(p.id) !== 'finished'; }],
    ['low', 'Low', function (p) { return DB.balanceState(p.id) === 'low'; }],
    ['finished', 'Finished', function (p) { return DB.balanceState(p.id) === 'finished'; }],
    ['customs', 'Customs not verified', function (p) { return p.customsStatus === 'pending'; }],
    ['notpaid', 'Not paid', function (p) { return p.customsStatus === 'not_paid'; }]
  ];

  function filtered() {
    var q = state.q.trim().toLowerCase(), qd = q.replace(/\s/g, '');
    var tab = TABS.filter(function (t) { return t[0] === state.f; })[0] || TABS[0];
    return App.scoped(DB.all('psids')).filter(function (p) {
      if (state.item && p.itemId !== Number(state.item)) return false;
      if (!tab[2](p)) return false;
      if (!q) return true;
      return p.number.indexOf(qd) >= 0 || (p.party || '').toLowerCase().indexOf(q) >= 0 || (p.gdNo || '').toLowerCase().indexOf(q) >= 0 || DB.item(p.itemId).name.toLowerCase().indexOf(q) >= 0;
    }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : b.id - a.id; });
  }

  function renderTabs() {
    var base = App.scoped(DB.all('psids'));
    $('#tabs').innerHTML = TABS.map(function (t) { return '<button data-f="' + t[0] + '" class="' + (state.f === t[0] ? 'on' : '') + '">' + t[1] + ' <span class="c">' + base.filter(t[2]).length + '</span></button>'; }).join('');
    App.$$('#tabs button').forEach(function (b) { b.onclick = function () { state.f = b.dataset.f; render(); }; });
    App.$$('#viewSeg button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === state.view); });
  }

  function render() {
    renderTabs();
    var rows = filtered(), area = $('#listArea');
    if (!rows.length) {
      area.innerHTML = App.emptyState('psid', state.q ? 'No PSID matches your search' : 'No PSIDs here', state.q ? 'Check the number or clear the search.' : 'Try another tab or add a new PSID.', App.can('psid.create') ? '<a class="btn btn-primary" href="psid-new.html">' + I('plus') + ' Add PSID</a>' : '');
      return;
    }
    if (state.view === 'cards') {
      area.innerHTML = '<div class="grid g-3">' + rows.map(function (p) {
        var it = DB.item(p.itemId), bal = DB.balance(p.id), loaded = DB.loadedQty(p.id), n = DB.loadingsOf(p.id).length;
        return '<a class="card psid-card" href="psid-detail.html?id=' + p.id + '"><div class="top"><div style="min-width:0"><div class="psid-no">' + esc(p.number) + '</div><div class="muted small">' + esc(it.name) + ' · ' + esc(DB.location(p.locationId).code) + ' · ' + App.date(p.date) + '</div></div>' + App.customsBadge(p.customsStatus, true) + '</div>' +
          '<div style="display:flex;justify-content:space-between;align-items:flex-end;gap:10px"><div><div class="muted xs bold">BALANCE LEFT</div><div class="bal ' + (bal <= 0 ? 'text-bad' : DB.balanceState(p.id) === 'low' ? 'text-low' : '') + '">' + App.num(bal) + ' <small>' + it.unit + '</small></div></div>' + App.stateBadge(p.id) + '</div>' +
          '<div>' + App.progressBar(p.id) + '<div class="progress-meta"><span>Loaded ' + App.qty(loaded, it.unit) + ' of ' + App.num(p.paidQty) + '</span><span>' + n + ' truck' + (n === 1 ? '' : 's') + '</span></div></div></a>';
      }).join('') + '</div>';
    } else {
      area.innerHTML = '<div class="table-wrap" style="margin:0 -20px"><table class="table table-cards"><thead><tr><th>PSID no.</th><th>Date</th><th>Item</th><th>Location</th><th class="r">Paid</th><th class="r">Loaded</th><th class="r">Balance</th><th style="min-width:140px">Progress</th><th>Customs</th><th></th></tr></thead><tbody>' + rows.map(function (p) {
        var it = DB.item(p.itemId);
        return '<tr class="clickable" data-id="' + p.id + '"><td class="card-title" data-label="PSID">' + App.psidLink(p) + '</td><td data-label="Date">' + App.date(p.date) + '</td><td data-label="Item">' + esc(it.name) + '</td><td data-label="Location">' + esc(DB.location(p.locationId).name) + '</td><td class="r num" data-label="Paid">' + App.qty(p.paidQty, it.unit) + '</td><td class="r num" data-label="Loaded">' + App.qty(DB.loadedQty(p.id), it.unit) + '</td><td class="r num bold" data-label="Balance">' + App.qty(DB.balance(p.id), it.unit) + '</td><td data-label="Progress" style="min-width:120px">' + App.progressBar(p.id) + '</td><td data-label="Customs">' + App.customsBadge(p.customsStatus, true) + '</td><td data-label="">' + I('chevronRight', 'sm') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
      App.$$('tr.clickable', area).forEach(function (tr) { tr.onclick = function (e) { if (!e.target.closest('a')) location.href = 'psid-detail.html?id=' + tr.dataset.id; }; });
    }
  }

  $('#q').addEventListener('input', function () { state.q = this.value; render(); });
  $('#fItem').onchange = function () { state.item = this.value; render(); };
  App.$$('#viewSeg button').forEach(function (b) { b.onclick = function () { state.view = b.dataset.v; localStorage.setItem('psid.view', state.view); render(); }; });
  if ($('#exp')) $('#exp').onclick = function () {
    var rows = [['PSID No.', 'Date', 'Item', 'Unit', 'Location', 'Paid Qty', 'Loaded Qty', 'Balance', 'Trucks', 'Customs', 'Party', 'GD No.']];
    filtered().forEach(function (p) { var it = DB.item(p.itemId); rows.push(["'" + p.number, App.date(p.date), it.name, it.unit, DB.location(p.locationId).name, p.paidQty, DB.loadedQty(p.id), DB.balance(p.id), DB.loadingsOf(p.id).length, App.CUSTOMS[p.customsStatus].label, p.party || '', p.gdNo || '']); });
    App.downloadCSV('psid-ledger-' + DB.TODAY + '.csv', rows);
  };
  window.Page = { refresh: render };
  render();
})();
