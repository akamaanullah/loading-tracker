/* Dashboard - PHP later: dashboard.php with the same blocks filled from SQL */
(function () {
  'use strict';
  if (!App.boot({ page: 'dashboard', title: 'Dashboard' })) return;
  var $ = App.$, I = App.icon, esc = App.esc;

  function greet() {
    var u = App.user(), h = new Date().getHours();
    var g = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
    $('#greet').textContent = g + ', ' + u.name.split(' ')[0];
    var loc = App.currentLoc() === 'all' ? 'all your locations' : DB.location(App.currentLoc()).name;
    $('#greetSub').textContent = App.dateNice(DB.TODAY) + ' · Showing ' + loc + '.';
    var a = '';
    if (App.can('loading.create')) a += '<a class="btn btn-primary btn-lg" href="loading-new.html">' + I('plus') + ' New loading</a>';
    if (App.can('psid.create')) a += '<a class="btn btn-light btn-lg" href="psid-new.html">' + I('psid') + ' Add PSID</a>';
    if (!a) a = '<a class="btn btn-light btn-lg" href="reports.html">' + I('chart') + ' View reports</a>';
    $('#welcomeActions').innerHTML = a;
  }

  function stats() {
    var psids = App.scoped(DB.all('psids')), loads = App.scoped(DB.all('loadings')).filter(function (l) { return l.status === 'active'; });
    var today = loads.filter(function (l) { return l.date === DB.TODAY; });
    var open = psids.filter(function (p) { return DB.balanceState(p.id) !== 'finished'; });
    var low = psids.filter(function (p) { return DB.balanceState(p.id) === 'low'; });
    var fin = psids.filter(function (p) { return DB.balanceState(p.id) === 'finished'; });
    var wk = new Date(); wk.setDate(wk.getDate() - 7);
    var blocked = App.scoped(DB.all('blocked')).filter(function (b) { return new Date(b.at) >= wk; });
    var pend = psids.filter(function (p) { return p.customsStatus !== 'paid'; });
    var card = function (href, ic, cls, lbl, val, sub) { return '<a class="card stat" href="' + href + '"><div class="ic ' + cls + '">' + I(ic) + '</div><div><div class="lbl">' + lbl + '</div><div class="val">' + val + '</div><div class="sub">' + sub + '</div></div></a>'; };
    $('#stats').innerHTML =
      card('loading-list.html?today=1', 'truck', 'ic-orange', "Today's loadings", today.length + ' <small>trucks</small>', today.length ? 'Last at ' + App.time(today[today.length - 1].createdAt) : 'No trucks yet today') +
      card('psid-list.html?f=open', 'psid', 'ic-teal', 'PSIDs with balance', open.length, psids.length + ' PSIDs in total') +
      card('psid-list.html?f=low', 'gauge', 'ic-low', 'Low or finished', (low.length + fin.length), low.length + ' low · ' + fin.length + ' finished') +
      card(App.can('customs.mark') ? 'customs-check.html' : 'psid-list.html?f=customs', 'shield', pend.length ? 'ic-bad' : 'ic-ok', 'Customs to check', pend.length, blocked.length + ' blocked attempt(s) this week');
  }

  function chart() {
    var loads = App.scoped(DB.all('loadings')).filter(function (l) { return l.status === 'active'; });
    var labels = [], vals = [], days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    for (var i = 6; i >= 0; i--) {
      var d = new Date(); d.setDate(d.getDate() - i); var k = DB.iso(d);
      labels.push(i === 0 ? 'Today' : days[d.getDay()] + ' ' + d.getDate());
      vals.push(loads.filter(function (l) { return l.date === k; }).length);
    }
    $('#chartSub').textContent = vals.reduce(function (a, b) { return a + b; }, 0) + ' trucks';
    Charts.bar($('#chart7'), labels, vals, { unit: 'trucks', color: function (i) { return i === 6 ? '#ec6a1e' : '#0f7c86'; }, title: 'Trucks per day', height: innerWidth < 640 ? 220 : 330 });
  }

  function attention() {
    var psids = App.scoped(DB.all('psids'));
    var rows = psids.filter(function (p) { return p.customsStatus === 'not_paid' || DB.balanceState(p.id) === 'low' || p.customsStatus === 'pending'; })
      .sort(function (a, b) { var r = function (p) { return p.customsStatus === 'not_paid' ? 0 : DB.balanceState(p.id) === 'low' ? 1 : 2; }; return r(a) - r(b); }).slice(0, 5);
    if (!rows.length) { $('#attention').innerHTML = App.emptyState('checkCircle', 'All good', 'No low balances or customs issues right now.'); return; }
    $('#attention').innerHTML = rows.map(function (p) {
      var it = DB.item(p.itemId), bal = DB.balance(p.id);
      var tag = p.customsStatus === 'not_paid' ? '<span class="badge b-bad">Customs not paid</span>' : DB.balanceState(p.id) === 'low' ? '<span class="badge b-low">' + App.qty(bal, it.unit) + ' left</span>' : '<span class="badge b-pend">Verify customs</span>';
      return '<a class="list-row" href="psid-detail.html?id=' + p.id + '"><div class="grow"><div class="t1 mono">' + esc(p.number) + '</div><div class="t2">' + esc(it.name) + ' · ' + esc(DB.location(p.locationId).name) + '</div><div class="mt-sm">' + App.progressBar(p.id) + '</div></div>' + tag + '</a>';
    }).join('');
  }

  function recent() {
    var loads = App.scoped(DB.all('loadings')).filter(function (l) { return l.status === 'active'; }).sort(function (a, b) { return a.createdAt < b.createdAt ? 1 : -1; }).slice(0, 6);
    if (!loads.length) { $('#recent').innerHTML = App.emptyState('truck', 'No loadings yet', 'Loadings you add will show here.', App.can('loading.create') ? '<a class="btn btn-primary" href="loading-new.html">' + I('plus') + ' Add first loading</a>' : ''); return; }
    $('#recent').innerHTML = loads.map(function (l) {
      var p = DB.psid(l.psidId), it = DB.item(l.itemId);
      return '<a class="list-row" href="psid-detail.html?id=' + p.id + '"><div class="truck-ic">' + I('truck') + '</div><div class="grow"><div class="t1">' + esc(l.vehicleRegNo) + ' <span class="muted" style="font-weight:500">· ' + esc(l.makeType) + '</span></div><div class="t2">' + esc(it.name) + ' · PSID …' + p.number.slice(-6) + ' · ' + App.ago(l.createdAt) + '</div></div><div class="bold num nowrap">' + App.qty(l.qty, it.unit) + '</div></a>';
    }).join('');
  }

  function blocked() {
    var bl = App.scoped(DB.all('blocked')).sort(function (a, b) { return a.at < b.at ? 1 : -1; }).slice(0, 5);
    if (!bl.length) { $('#blocked').innerHTML = App.emptyState('checkCircle', 'No blocked trucks', 'When a truck is stopped for low balance, it shows here.'); return; }
    $('#blocked').innerHTML = bl.map(function (b) {
      var p = DB.psid(b.psidId), it = DB.item(p.itemId);
      return '<a class="list-row" href="psid-detail.html?id=' + p.id + '"><div class="truck-ic" style="background:var(--bad-50);color:var(--bad)">' + I('ban') + '</div><div class="grow"><div class="t1">' + esc(b.vehicleRegNo) + ' stopped</div><div class="t2">Asked ' + App.qty(b.qty, it.unit) + ' · only ' + App.qty(b.balance, it.unit) + ' left · ' + App.ago(b.at) + '</div></div><span class="badge b-bad">Blocked</span></a>';
    }).join('');
  }

  /* Quick balance check */
  function quickCheck() {
    var inp = $('#qcInput'), list = $('#qcList'), res = $('#qcResult');
    function show(p) {
      list.classList.add('hidden'); inp.value = p.number;
      var it = DB.item(p.itemId), bal = DB.balance(p.id), st = DB.balanceState(p.id);
      res.innerHTML = '<div class="alert ' + (st === 'finished' ? 'alert-bad' : st === 'low' ? 'alert-low' : 'alert-ok') + '">' + I(st === 'finished' ? 'ban' : st === 'low' ? 'alert' : 'checkCircle', 'lg') +
        '<div style="flex:1"><strong style="font-size:16px">' + (st === 'finished' ? 'Finished: no balance left. Do not load.' : App.qty(bal, it.unit) + ' left on this PSID') + '</strong>' + esc(it.name) + ' · Paid ' + App.qty(p.paidQty, it.unit) + ' · Loaded ' + App.qty(DB.loadedQty(p.id), it.unit) + ' in ' + DB.loadingsOf(p.id).length + ' trucks · ' + App.CUSTOMS[p.customsStatus].label +
        '<div class="btn-row mt-sm"><a class="btn btn-light btn-sm" href="psid-detail.html?id=' + p.id + '">' + I('eye', 'sm') + ' Open ledger</a>' + (st !== 'finished' && App.can('loading.create') ? '<a class="btn btn-primary btn-sm" href="loading-new.html?psid=' + p.id + '">' + I('plus', 'sm') + ' Add loading</a>' : '') + '</div></div></div>';
    }
    inp.addEventListener('input', function () {
      var q = inp.value.replace(/\s/g, '').toLowerCase(); res.innerHTML = '';
      if (q.length < 2) { list.classList.add('hidden'); return; }
      var m = App.scoped(DB.all('psids')).filter(function (p) { return p.number.indexOf(q) >= 0 || DB.item(p.itemId).name.toLowerCase().indexOf(q) >= 0; }).slice(0, 6);
      list.innerHTML = m.length ? m.map(function (p) { var it = DB.item(p.itemId); return '<div class="ac-item" data-id="' + p.id + '"><div><div class="mono bold">' + esc(p.number) + '</div><div class="t2">' + esc(it.name) + ' · ' + esc(DB.location(p.locationId).name) + '</div></div>' + App.stateBadge(p.id) + '</div>'; }).join('') : '<div class="sr-empty">No PSID found. Check the number.</div>';
      list.classList.remove('hidden');
      App.$$('.ac-item', list).forEach(function (el) { el.onclick = function () { show(DB.psid(el.dataset.id)); }; });
      var exact = DB.psidByNumber(q); if (exact && App.inScope(exact.locationId)) show(exact);
    });
    document.addEventListener('click', function (e) { if (!e.target.closest('#qcWrap')) list.classList.add('hidden'); });
  }

  function render() { greet(); stats(); chart(); attention(); recent(); blocked(); }
  window.Page = { refresh: render };
  render(); quickCheck();
  window.addEventListener('resize', function () { clearTimeout(window._rz); window._rz = setTimeout(chart, 200); });
})();
