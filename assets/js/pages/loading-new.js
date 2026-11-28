/* New vehicle loading - the main screen.
   PHP later: loading-save.php must repeat the same balance check on the server
   inside a DB transaction (SELECT ... FOR UPDATE) so two users cannot over-load. */
(function () {
  'use strict';
  if (!App.boot({ page: 'loading-new', title: 'New Loading', crumbs: [['Loading Register', 'loading-list.html'], ['New loading']] })) return;
  var $ = App.$, I = App.icon, esc = App.esc, u = App.user();
  var sel = null; // selected PSID

  // selects / lists
  function fillLocations() {
    $('#locationId').innerHTML = App.myLocations().map(function (l) { return '<option value="' + l.id + '">' + esc(l.name) + '</option>'; }).join('');
    if (App.currentLoc() !== 'all') $('#locationId').value = App.currentLoc();
  }
  fillLocations();
  $('#vehList').innerHTML = DB.all('vehicles').map(function (v) { return '<option value="' + esc(v.regNo) + '">' + esc(v.makeType) + '</option>'; }).join('');
  $('#date').value = DB.TODAY;
  if (DB.settings().requireBilty) App.$('label[for=biltyNo]').innerHTML = 'Bilty no. <span class="req">*</span>';

  /* ---------- Step 1: PSID search ---------- */
  var inp = $('#psidSearch'), list = $('#psidList'), focusIdx = -1;
  function candidates(q) {
    q = q.trim().toLowerCase(); var qd = q.replace(/\s/g, '');
    return App.scoped(DB.all('psids')).filter(function (p) {
      if (!q) return true;
      return p.number.indexOf(qd) >= 0 || DB.item(p.itemId).name.toLowerCase().indexOf(q) >= 0 || (p.party || '').toLowerCase().indexOf(q) >= 0;
    }).sort(function (a, b) { var fa = DB.balanceState(a.id) === 'finished', fb = DB.balanceState(b.id) === 'finished'; return fa - fb || (a.date < b.date ? 1 : -1); }).slice(0, 8);
  }
  function showList() {
    var c = candidates(inp.value);
    list.innerHTML = c.length ? c.map(function (p) {
      var it = DB.item(p.itemId);
      return '<div class="ac-item" data-id="' + p.id + '"><div style="min-width:0"><div class="mono bold">' + esc(p.number) + '</div><div class="t2">' + esc(it.name) + ' · ' + esc(DB.location(p.locationId).code) + ' · ' + App.qty(DB.balance(p.id), it.unit) + ' left</div></div>' + (p.customsStatus === 'not_paid' ? '<span class="badge b-bad">Not paid</span>' : App.stateBadge(p.id)) + '</div>';
    }).join('') : '<div class="sr-empty">No PSID found.' + (App.can('psid.create') ? '<br><a href="psid-new.html">+ Add a new PSID</a>' : '') + '</div>';
    list.classList.remove('hidden'); focusIdx = -1;
    App.$$('.ac-item', list).forEach(function (el) { el.onmousedown = function (e) { e.preventDefault(); choose(DB.psid(el.dataset.id)); }; });
  }
  inp.addEventListener('focus', showList);
  inp.addEventListener('input', function () {
    showList();
    var exact = DB.psidByNumber(inp.value);
    if (exact && App.inScope(exact.locationId)) choose(exact);
  });
  inp.addEventListener('blur', function () { setTimeout(function () { list.classList.add('hidden'); }, 120); });
  inp.addEventListener('keydown', function (e) {
    var items = App.$$('.ac-item', list); if (!items.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); focusIdx = (focusIdx + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; items.forEach(function (x, i) { x.classList.toggle('focus', i === focusIdx); }); }
    if (e.key === 'Enter') { e.preventDefault(); choose(DB.psid((items[focusIdx] || items[0]).dataset.id)); }
  });

  function choose(p) {
    sel = p; list.classList.add('hidden');
    App.setErr(inp, '');
    var it = DB.item(p.itemId);
    $('#psidAc').classList.add('hidden');
    var box = $('#psidSelected'); box.classList.remove('hidden');
    box.innerHTML = '<div class="selected-psid"><div class="truck-ic" style="background:#fff">' + I('psid') + '</div><div class="grow"><div class="mono bold" style="word-break:break-all">' + esc(p.number) + '</div><div class="small muted">' + esc(it.name) + ' · unit: <b>' + it.unit + '</b> · ' + esc(DB.location(p.locationId).name) + '</div><div class="small mt-sm" id="selBal"></div></div><button type="button" class="btn btn-light btn-sm" id="chg">Change</button></div>';
    $('#chg').onclick = function () { sel = null; box.classList.add('hidden'); $('#psidAc').classList.remove('hidden'); inp.value = ''; inp.focus(); update(); };
    if (App.myLocations().some(function (l) { return l.id === p.locationId; })) $('#locationId').value = p.locationId;
    $('#qtyUnit').textContent = it.unit;
    update();
    if (!$('#vehicle').value) setTimeout(function () { $('#vehicle').focus(); }, 30);
  }

  /* ---------- Step 2: vehicle auto-fill ---------- */
  $('#vehicle').addEventListener('input', function () {
    App.setErr(this, '');
    var v = DB.vehicleByReg(this.value);
    if (v) { $('#makeType').value = v.makeType; App.setErr($('#makeType'), ''); $('#vehHint').innerHTML = '<span class="text-ok bold">' + I('checkCircle', 'sm') + ' Saved vehicle</span>' + (v.driver ? ' · Driver: ' + esc(v.driver) : ''); }
    else if (this.value.trim().length >= 3) $('#vehHint').innerHTML = 'New vehicle: it will be saved automatically. Please enter make &amp; type.';
    else $('#vehHint').innerHTML = 'Saved vehicles fill make &amp; type automatically.';
    update();
  });
  $('#vehicle').addEventListener('blur', function () { if (this.value) this.value = DB.normReg(this.value); });
  ['makeType', 'date', 'biltyNo', 'locationId'].forEach(function (k) { $('#' + k).addEventListener('input', function () { App.setErr(this, ''); update(); }); });

  /* ---------- Step 3: qty + live check ---------- */
  $('#qty').addEventListener('input', function () { App.setErr(this, ''); update(); });
  $('#fullBtn').onclick = function () { if (!sel) return; $('#qty').value = DB.balance(sel.id); update(); $('#qty').focus(); };

  function update() {
    var panel = $('#livePanel'), fa = $('#formAlert');
    if (!sel) {
      panel.innerHTML = '<div class="card-head"><h3>' + I('gauge') + ' PSID balance</h3></div><div class="live-empty"><div class="e-ic" style="width:64px;height:64px;border-radius:20px;background:var(--bg);display:grid;place-items:center;margin:0 auto 12px;color:var(--teal)">' + I('search', 'xl') + '</div><b style="color:var(--ink)">Choose a PSID first</b><p class="small">The live balance will show here, and it updates as you type the quantity.</p></div>';
      $('#mobAfter').innerHTML = '';
      $('#qtyHint').textContent = 'Choose a PSID first.'; $('#fullBtn').disabled = true; $('#qtyUnit').textContent = 'unit'; fa.innerHTML = '';
      return;
    }
    var p = DB.psid(sel.id), it = DB.item(p.itemId), bal = DB.balance(p.id), loaded = DB.loadedQty(p.id), n = DB.loadingsOf(p.id).length;
    var q = Number($('#qty').value) || 0, chk = DB.checkLoading({ psidId: p.id, qty: q, vehicleRegNo: $('#vehicle').value, date: $('#date').value });
    var after = bal - q, st = DB.balanceState(p.id);
    var afterBox;
    if (p.customsStatus === 'not_paid' && DB.settings().blockUnpaid) afterBox = '<div class="after-box bad">' + I('xCircle') + ' Customs NOT PAID: loading blocked</div>';
    else if (bal <= 0) afterBox = '<div class="after-box bad">' + I('ban') + ' Finished. Cannot load more on this PSID.</div>';
    else if (!q) afterBox = '<div class="after-box ' + (st === 'low' ? 'low' : 'ok') + '">' + I('info') + ' Enter quantity to see the balance after this truck</div>';
    else if (q > bal) afterBox = '<div class="after-box bad">' + I('ban') + ' Too much! Only ' + App.qty(bal, it.unit) + ' left</div>';
    else afterBox = '<div class="after-box ' + (after === 0 ? 'low' : (after / p.paidQty * 100 <= DB.settings().lowBalancePct ? 'low' : 'ok')) + '">' + I(after === 0 ? 'alert' : 'checkCircle') + ' After this truck: ' + App.qty(after, it.unit) + ' left' + (after === 0 ? ' (PSID will be finished)' : '') + '</div>';

    var newLoaded = Math.min(p.paidQty, loaded + (q > 0 && q <= bal ? q : 0)), pct = loaded / p.paidQty * 100, pct2 = newLoaded / p.paidQty * 100;
    panel.innerHTML = '<div class="card-head"><h3>' + I('gauge') + ' PSID balance</h3>' + App.customsBadge(p.customsStatus, true) + '</div><div class="card-body stack">' +
      '<div><div class="muted small bold">BALANCE LEFT NOW</div><div class="big-bal ' + (bal <= 0 ? 'text-bad' : st === 'low' ? 'text-low' : 'text-ok') + '" id="liveBal">' + App.num(bal) + ' <small>' + it.unit + '</small></div></div>' +
      '<div><div class="progress lg ' + st + '" style="position:relative"><span style="width:' + pct.toFixed(1) + '%"></span>' + (pct2 > pct ? '<span style="position:absolute;top:0;left:' + pct.toFixed(1) + '%;width:' + (pct2 - pct).toFixed(1) + '%;background:repeating-linear-gradient(45deg,#ec6a1e,#ec6a1e 6px,#f59a5d 6px,#f59a5d 12px);border-radius:0 20px 20px 0"></span>' : '') + '</div><div class="progress-meta"><span>Loaded ' + App.num(loaded) + ' of ' + App.num(p.paidQty) + ' ' + it.unit + '</span><span>' + n + ' truck' + (n === 1 ? '' : 's') + '</span></div></div>' +
      afterBox +
      '<div class="mini-stats"><div><b>' + App.num(p.paidQty) + '</b><span>Paid (' + it.unit + ')</span></div><div><b>' + App.num(loaded) + '</b><span>Loaded</span></div><div><b>' + n + '</b><span>Trucks</span></div></div>' +
      '<a class="btn btn-ghost btn-sm" href="psid-detail.html?id=' + p.id + '" target="_blank">' + I('eye', 'sm') + ' See all trucks on this PSID</a></div>';

    if ($('#selBal')) $('#selBal').innerHTML = '<span class="badge ' + (bal <= 0 ? 'b-bad' : st === 'low' ? 'b-low' : 'b-ok') + '">Balance: ' + App.qty(bal, it.unit) + ' left</span> <span class="muted xs">of ' + App.qty(p.paidQty, it.unit) + ' · ' + n + ' trucks</span>';
    $('#mobAfter').innerHTML = afterBox;
    $('#qtyHint').innerHTML = bal > 0 ? 'Maximum you can load: <b>' + App.qty(bal, it.unit) + '</b>' : '<span class="text-bad bold">No balance left on this PSID.</span>';
    $('#fullBtn').disabled = bal <= 0 || p.customsStatus === 'not_paid';
    $('#fullBtn').textContent = bal > 0 ? 'Load all remaining (' + App.qty(bal, it.unit) + ')' : 'No balance left';
    if (q > bal && bal > 0) App.setErr($('#qty'), 'Only ' + App.qty(bal, it.unit) + ' is left on this PSID.');

    var alerts = '';
    if (chk.blocked) alerts += '<div class="alert alert-bad">' + I('ban') + '<div><strong>This loading will be blocked</strong>' + esc(chk.reason) + '</div></div>';
    else if (p.customsStatus === 'pending') alerts += '<div class="alert alert-low">' + I('alert') + '<div><strong>Customs not verified yet</strong>You can save, but please verify this PSID in Customs Check soon.</div></div>';
    if (chk.duplicate) alerts += '<div class="alert alert-low mt-sm">' + I('copy') + '<div><strong>Possible duplicate</strong>' + esc(chk.duplicate.vehicleRegNo) + ' was already loaded on this PSID today (' + App.qty(chk.duplicate.qty, it.unit) + ', ' + App.time(chk.duplicate.createdAt) + ').</div></div>';
    fa.innerHTML = alerts;
  }

  /* ---------- Save ---------- */
  function validate() {
    var ok = true;
    if (!sel) { App.setErr(inp, 'Please choose a PSID from the list.'); ok = false; }
    var reg = $('#vehicle').value.trim();
    if (!reg) { App.setErr($('#vehicle'), 'Please enter the vehicle number.'); ok = false; }
    else if (DB.normReg(reg).replace(/[^A-Z0-9]/g, '').length < 4) { App.setErr($('#vehicle'), 'Vehicle number looks too short.'); ok = false; }
    if (!$('#makeType').value.trim()) { App.setErr($('#makeType'), 'Please enter make & type (e.g. Hino, Truck).'); ok = false; }
    if (!$('#date').value) { App.setErr($('#date'), 'Please choose the date.'); ok = false; }
    else if ($('#date').value > DB.TODAY) { App.setErr($('#date'), 'Date cannot be in the future.'); ok = false; }
    var q = Number($('#qty').value);
    if (!q || q <= 0) { App.setErr($('#qty'), 'Please enter the quantity (more than 0).'); ok = false; }
    if (DB.settings().requireBilty && !$('#biltyNo').value.trim()) { App.setErr($('#biltyNo'), 'Bilty no. is required.'); ok = false; }
    return ok;
  }

  function doSave() {
    var p = DB.psid(sel.id), it = DB.item(p.itemId);
    var l = DB.addLoading({ date: $('#date').value, vehicleRegNo: $('#vehicle').value, makeType: $('#makeType').value.trim(), itemId: p.itemId, qty: Number($('#qty').value), psidId: p.id, locationId: Number($('#locationId').value), biltyNo: $('#biltyNo').value.trim(), remarks: $('#remarks').value.trim() }, u.id);
    var bal = DB.balance(p.id), n = DB.loadingsOf(p.id).length;
    var m = App.modal({
      title: 'Loading saved', tone: 'ok',
      body: '<p style="font-size:15px"><b>' + esc(l.vehicleRegNo) + '</b> · ' + App.qty(l.qty, it.unit) + ' of ' + esc(it.name) + ' saved on PSID <b class="mono">' + esc(p.number) + '</b>.</p>' +
        '<div class="mini-stats mt"><div><b>' + n + '</b><span>Trucks on PSID</span></div><div><b>' + App.num(DB.loadedQty(p.id)) + '</b><span>Loaded (' + it.unit + ')</span></div><div><b class="' + (bal <= 0 ? 'text-bad' : '') + '">' + App.num(bal) + '</b><span>Balance (' + it.unit + ')</span></div></div>' +
        (bal <= 0 ? '<div class="alert alert-low mt">' + I('alert') + '<div><strong>This PSID is now finished.</strong>The next truck on this PSID will be blocked.</div></div>' : ''),
      foot: '<a class="btn btn-light" href="psid-detail.html?id=' + p.id + '">View PSID ledger</a><button class="btn btn-light" id="newPsid">New loading (other PSID)</button>' + (bal > 0 ? '<button class="btn btn-primary" id="samePsid">' + I('plus') + ' Next truck, same PSID</button>' : '')
    });
    var keep = function (same) {
      m.close();
      ['vehicle', 'makeType', 'qty', 'biltyNo', 'remarks'].forEach(function (k) { $('#' + k).value = ''; });
      $('#vehHint').innerHTML = 'Saved vehicles fill make &amp; type automatically.';
      $('#vehList').innerHTML = DB.all('vehicles').map(function (v) { return '<option value="' + esc(v.regNo) + '">' + esc(v.makeType) + '</option>'; }).join('');
      App.clearErrs($('#loadForm'));
      if (same) { choose(DB.psid(p.id)); $('#vehicle').focus(); } else { sel = null; $('#psidSelected').classList.add('hidden'); $('#psidAc').classList.remove('hidden'); inp.value = ''; update(); inp.focus(); }
    };
    if (m.el.querySelector('#samePsid')) m.el.querySelector('#samePsid').onclick = function () { keep(true); };
    m.el.querySelector('#newPsid').onclick = function () { keep(false); };
  }

  $('#loadForm').addEventListener('submit', function (e) {
    e.preventDefault();
    if (!validate()) { var f = App.$('.field.invalid input, .field.invalid select'); if (f) f.focus(); App.toast('Please fix the fields marked in red.', 'bad'); return; }
    var p = DB.psid(sel.id), it = DB.item(p.itemId), q = Number($('#qty').value);
    var chk = DB.checkLoading({ psidId: p.id, qty: q, vehicleRegNo: $('#vehicle').value, date: $('#date').value });
    if (chk.blocked) {
      DB.addBlocked({ psidId: p.id, vehicleRegNo: DB.normReg($('#vehicle').value), qty: q, balance: chk.balance, locationId: Number($('#locationId').value), reason: chk.reason }, u.id);
      App.modal({
        title: 'BLOCKED: loading not saved', tone: 'bad', icon: 'ban',
        body: '<p style="font-size:17px;font-weight:700;color:var(--bad)">' + esc(chk.reason) + '</p>' +
          '<div class="mini-stats mt"><div><b>' + App.num(p.paidQty) + '</b><span>Paid (' + it.unit + ')</span></div><div><b>' + App.num(DB.loadedQty(p.id)) + '</b><span>Loaded in ' + DB.loadingsOf(p.id).length + ' trucks</span></div><div><b class="text-bad">' + App.num(chk.balance) + '</b><span>Balance (' + it.unit + ')</span></div></div>' +
          '<p class="mt">Truck <b>' + esc(DB.normReg($('#vehicle').value)) + '</b> asked for <b>' + App.qty(q, it.unit) + '</b>. Nothing was saved. This attempt is recorded for the admin.</p>' +
          '<p class="small muted mt-sm">Use another PSID with balance, or reduce the quantity.</p>',
        foot: '<a class="btn btn-light" href="psid-detail.html?id=' + p.id + '">See PSID ledger</a><button class="btn btn-dark" data-close>OK, go back</button>'
      });
      update();
      return;
    }
    if (chk.duplicate) {
      App.confirm({ title: 'Possible duplicate entry', tone: 'low', icon: 'copy', message: '<b>' + esc(chk.duplicate.vehicleRegNo) + '</b> was already loaded today on PSID <b class="mono">' + esc(p.number) + '</b> (' + App.qty(chk.duplicate.qty, it.unit) + ' at ' + App.time(chk.duplicate.createdAt) + ').<br><br>Is this a <b>second trip</b> of the same truck? If yes, save it. If it is the same trip, go back.', okText: 'Yes, save as new trip', cancelText: 'Go back', okClass: 'btn-primary' })
        .then(function (ok) { if (ok) { DB.log(u.id, 'update', 'Loading', 'Duplicate warning accepted for ' + chk.duplicate.vehicleRegNo + ' on PSID ' + p.number); doSave(); } });
      return;
    }
    doSave();
  });
  $('#clearBtn').addEventListener('click', function (e) {
    e.preventDefault();
    App.confirm({ title: 'Clear the form?', message: 'Everything you typed will be removed.', okText: 'Clear form', okClass: 'btn-dark' }).then(function (ok) {
      if (!ok) return; $('#loadForm').reset(); $('#date').value = DB.TODAY; fillLocations(); sel = null; $('#psidSelected').classList.add('hidden'); $('#psidAc').classList.remove('hidden'); App.clearErrs($('#loadForm')); update();
    });
  });

  window.Page = { refresh: function () { fillLocations(); update(); } };
  var pre = App.param('psid'); if (pre && DB.psid(pre)) choose(DB.psid(pre)); else update();
})();
