/* PSID detail / ledger - PHP later: psid-detail.php?id= */
(function () {
  'use strict';
  var id = App.param('id');
  if (!App.boot({ page: 'psid-detail', nav: 'psid-list', title: 'PSID Ledger', crumbs: [['PSID Ledger', 'psid-list.html'], ['PSID details']] })) return;
  var $ = App.$, I = App.icon, esc = App.esc;

  function render() {
    var p = DB.psid(id);
    if (!p || !App.myLocations().some(function (l) { return l.id === p.locationId; })) {
      $('#notFound').classList.remove('hidden'); $('#detail').classList.add('hidden');
      $('#notFound').innerHTML = '<div class="card">' + App.emptyState('psid', 'PSID not found', 'It may have been removed, or it belongs to a location you cannot see.', '<a class="btn btn-primary" href="psid-list.html">Go to PSID list</a>') + '</div>';
      return;
    }
    $('#detail').classList.remove('hidden');
    var it = DB.item(p.itemId), loads = DB.loadingsOf(p.id), loaded = DB.loadedQty(p.id), bal = DB.balance(p.id), st = DB.balanceState(p.id);
    var pct = p.paidQty ? loaded / p.paidQty * 100 : 0;
    document.querySelector('.page-title').textContent = 'PSID · ' + it.name;
    $('#dNumber').textContent = p.number;
    $('#dBadges').innerHTML = App.stateBadge(p.id) + App.customsBadge(p.customsStatus) + '<span class="chip">' + I('pin', 'sm') + esc(DB.location(p.locationId).name) + '</span>';
    $('#dSub').innerHTML = esc(it.name) + ' · PSID date ' + App.dateNice(p.date) + (p.party ? ' · ' + esc(p.party) : '');

    var acts = '';
    if (App.can('loading.create') && st !== 'finished' && p.customsStatus !== 'not_paid') acts += '<a class="btn btn-primary" href="loading-new.html?psid=' + p.id + '">' + I('plus') + ' Add loading</a>';
    else if (App.can('loading.create')) acts += '<a class="btn btn-light" href="loading-new.html?psid=' + p.id + '" title="Try adding: the system will block it">' + I('plus') + ' Add loading</a>';
    if (App.can('psid.edit')) acts += '<a class="btn btn-light" href="psid-new.html?id=' + p.id + '">' + I('edit') + ' Edit</a>';
    acts += '<button class="btn btn-light" id="csvBtn">' + I('download') + ' Export</button><button class="btn btn-light" onclick="window.print()">' + I('printer') + ' Print</button>';
    $('#dActions').innerHTML = acts;

    var al = '';
    if (st === 'finished') al = '<div class="alert alert-bad mb">' + I('ban', 'lg') + '<div><strong style="font-size:16px">This PSID is finished. No more loading allowed.</strong>All ' + App.qty(p.paidQty, it.unit) + ' has been loaded in ' + loads.length + ' trucks. Any new truck on this PSID will be blocked.</div></div>';
    else if (p.customsStatus === 'not_paid') al = '<div class="alert alert-bad mb">' + I('xCircle', 'lg') + '<div><strong style="font-size:16px">Customs NOT PAID</strong>Loading is blocked until customs is verified as paid.</div></div>';
    else if (st === 'low') al = '<div class="alert alert-low mb">' + I('alert', 'lg') + '<div><strong style="font-size:16px">Low balance: only ' + App.qty(bal, it.unit) + ' left</strong>Check quantity carefully before loading the next truck.</div></div>';
    else if (p.customsStatus === 'pending') al = '<div class="alert alert-info mb">' + I('info', 'lg') + '<div><strong>Customs not verified yet</strong>Please check the customs page and mark Paid or Not paid.</div></div>';
    $('#dAlert').innerHTML = al;

    var sc = function (ic, cls, lbl, val, sub) { return '<div class="card stat"><div class="ic ' + cls + '">' + I(ic) + '</div><div><div class="lbl">' + lbl + '</div><div class="val">' + val + '</div><div class="sub">' + sub + '</div></div></div>'; };
    $('#dStats').innerHTML = sc('scale', 'ic-dark', 'Total paid', App.num(p.paidQty) + ' <small>' + it.unit + '</small>', 'Customs paid quantity') +
      sc('truck', 'ic-teal', 'Loaded', App.num(loaded) + ' <small>' + it.unit + '</small>', Math.round(pct) + '% of paid') +
      sc('gauge', st === 'finished' ? 'ic-bad' : st === 'low' ? 'ic-low' : 'ic-ok', 'Balance left', '<span class="' + (st === 'finished' ? 'text-bad' : st === 'low' ? 'text-low' : 'text-ok') + '">' + App.num(bal) + '</span> <small>' + it.unit + '</small>', st === 'finished' ? 'Finished' : 'Available to load') +
      sc('container', 'ic-orange', 'Trucks', loads.length, loads.length ? 'Last: ' + App.dateNice(loads[loads.length - 1].date) : 'No truck yet');
    $('#pctText').textContent = App.qty(loaded, it.unit) + ' loaded of ' + App.qty(p.paidQty, it.unit);
    $('#pctRight').innerHTML = '<span class="' + (st === 'finished' ? 'text-bad' : st === 'low' ? 'text-low' : 'text-ok') + '">' + App.qty(bal, it.unit) + ' left</span>';
    $('#dProgress').innerHTML = App.progressBar(p.id, true);

    // ledger
    $('#vehCount').textContent = loads.length + ' truck' + (loads.length === 1 ? '' : 's');
    if (!loads.length) {
      $('#ledger').innerHTML = App.emptyState('truck', 'No truck loaded yet', 'When you add a loading for this PSID, it shows here with the running balance.', App.can('loading.create') && st !== 'finished' ? '<a class="btn btn-primary" href="loading-new.html?psid=' + p.id + '">' + I('plus') + ' Add first loading</a>' : '');
    } else {
      var run = p.paidQty;
      var trs = loads.map(function (l, i) {
        run -= l.qty;
        return '<tr class="clickable" data-id="' + l.id + '"><td data-label="#" class="c">' + (i + 1) + '</td><td class="card-title" data-label="Vehicle"><b>' + esc(l.vehicleRegNo) + '</b><div class="xs muted">' + esc(l.makeType) + '</div></td><td data-label="Date">' + App.date(l.date) + '</td><td class="r num" data-label="Qty">' + App.qty(l.qty, it.unit) + '</td><td class="r num bold" data-label="Balance after"><span class="' + (run <= 0 ? 'text-bad' : '') + '">' + App.num(run) + '</span></td><td data-label="Bilty">' + esc(l.biltyNo || '-') + '</td><td data-label="By" class="small muted">' + esc((DB.user(l.createdBy) || {}).name || '-') + '</td></tr>';
      }).join('');
      $('#ledger').innerHTML = '<table class="table table-cards"><thead><tr><th class="c">#</th><th>Vehicle</th><th>Date</th><th class="r">Qty</th><th class="r">Balance after</th><th>Bilty</th><th>Entered by</th></tr></thead><tbody><tr><td data-label="" class="c muted">-</td><td colspan="2" class="card-title muted">Paid quantity (start)</td><td class="r" data-label=""></td><td class="r num bold" data-label="Balance">' + App.num(p.paidQty) + '</td><td colspan="2" data-label=""></td></tr>' + trs + '</tbody><tfoot><tr><td data-label=""></td><td data-label="">Total loaded</td><td data-label=""></td><td class="r num" data-label="Loaded">' + App.qty(loaded, it.unit) + '</td><td class="r num" data-label="Balance">' + App.qty(bal, it.unit) + '</td><td colspan="2" data-label=""></td></tr></tfoot></table>';
      App.$$('#ledger tr.clickable').forEach(function (tr) { tr.onclick = function () { App.loadingDetail(DB.find('loadings', tr.dataset.id), render); }; });
    }

    // customs box
    var vb = DB.user(p.verifiedBy);
    var cb = '<div style="display:flex;align-items:center;gap:12px"><div class="big-ic ' + (p.customsStatus === 'paid' ? 'ic-ok' : p.customsStatus === 'not_paid' ? 'ic-bad' : 'ic-dark') + '" style="width:48px;height:48px;border-radius:14px;display:grid;place-items:center">' + I(p.customsStatus === 'paid' ? 'checkCircle' : p.customsStatus === 'not_paid' ? 'xCircle' : 'clock', 'lg') + '</div><div><div class="bold" style="font-size:16px">' + App.CUSTOMS[p.customsStatus].label + '</div><div class="xs muted">' + (vb ? 'By ' + esc(vb.name) + ' · ' + App.dateTime(p.verifiedAt) : 'Not checked yet') + '</div></div></div>';
    if (p.customsNote) cb += '<p class="small mt-sm">“' + esc(p.customsNote) + '”</p>';
    cb += p.screenshot ? '<div class="mt"><div class="label">Screenshot</div><img class="shot" src="' + p.screenshot + '" alt="Customs screenshot" id="shotImg" style="cursor:zoom-in"></div>' : '<div class="small muted mt">' + I('image', 'sm') + ' No screenshot attached.</div>';
    cb += '<div class="btn-row mt"><a class="btn btn-light btn-sm" target="_blank" rel="noopener" href="' + esc(p.verifyLink || DB.settings().verifyUrl) + '" id="openLink">' + I('external', 'sm') + ' Copy PSID &amp; open page</a></div>';
    if (App.can('customs.mark')) cb += '<div class="btn-row mt-sm">' + (p.customsStatus !== 'paid' ? '<button class="btn btn-ok btn-sm" id="mkPaid">' + I('check', 'sm') + ' Mark Paid</button>' : '') + (p.customsStatus !== 'not_paid' ? '<button class="btn ' + (p.customsStatus === 'paid' ? 'btn-light' : 'btn-bad') + ' btn-sm" id="mkNot">' + I('x', 'sm') + ' Mark Not paid</button>' : '') + '</div>';
    $('#customsBox').innerHTML = cb;
    if ($('#shotImg')) $('#shotImg').onclick = function () { App.viewImage(p.screenshot, 'Customs screenshot · ' + p.number); };
    $('#openLink').addEventListener('click', function () { try { navigator.clipboard.writeText(p.number); } catch (e) {} App.toast('PSID copied. Paste it on the customs page.', 'info'); });
    if ($('#mkPaid')) $('#mkPaid').onclick = function () { App.markCustoms(p, 'paid', render); };
    if ($('#mkNot')) $('#mkNot').onclick = function () { App.markCustoms(p, 'not_paid', render); };

    // info
    var cr = DB.user(p.createdBy);
    $('#dInfo').innerHTML = '<dt>Item</dt><dd>' + esc(it.name) + ' (' + it.unit + ')</dd><dt>Location</dt><dd>' + esc(DB.location(p.locationId).name) + '</dd><dt>PSID date</dt><dd>' + App.dateNice(p.date) + '</dd><dt>Party</dt><dd>' + esc(p.party || '-') + '</dd><dt>GD / doc no.</dt><dd>' + esc(p.gdNo || '-') + '</dd><dt>Notes</dt><dd>' + esc(p.notes || '-') + '</dd><dt>Added by</dt><dd>' + esc(cr ? cr.name : '-') + ' · ' + App.dateTime(p.createdAt) + '</dd>';

    // blocked
    var bl = DB.all('blocked').filter(function (b) { return b.psidId === p.id; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    $('#dBlocked').innerHTML = bl.length ? bl.map(function (b) { return '<div class="list-row"><div class="truck-ic" style="background:var(--bad-50);color:var(--bad)">' + I('ban') + '</div><div class="grow"><div class="t1">' + esc(b.vehicleRegNo) + ' · asked ' + App.qty(b.qty, it.unit) + '</div><div class="t2">Balance was ' + App.qty(b.balance, it.unit) + ' · ' + esc((DB.user(b.userId) || {}).name || '') + ' · ' + App.dateTime(b.at) + '</div></div></div>'; }).join('') : '<div class="card-body small muted">No blocked attempts on this PSID.</div>';

    $('#csvBtn').onclick = function () { App.downloadCSV('psid-' + p.number + '.csv', App.registerRows(loads)); };
  }
  $('#copyBtn').onclick = function () { var p = DB.psid(id); try { navigator.clipboard.writeText(p.number); } catch (e) {} App.toast('PSID number copied.', 'ok'); };
  window.Page = { refresh: render };
  render();
})();
