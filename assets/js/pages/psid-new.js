/* Add / edit PSID - PHP later: psid-save.php (UNIQUE index on psid.number) */
(function () {
  'use strict';
  var editId = App.param('id');
  if (!App.boot({ page: 'psid-new', nav: 'psid-list', title: editId ? 'Edit PSID' : 'Add PSID', crumbs: [['PSID Ledger', 'psid-list.html'], [editId ? 'Edit' : 'Add new']] })) return;
  var $ = App.$, esc = App.esc, u = App.user(), S = DB.settings();
  var editing = editId ? DB.psid(editId) : null;
  if (editId && (!editing || !App.can('psid.edit'))) { App.flash(editing ? 'Only Admin can edit a PSID.' : 'PSID not found.', 'low'); location.replace('psid-list.html'); return; }

  // fill selects
  App.myLocations().forEach(function (l) { $('#locationId').insertAdjacentHTML('beforeend', '<option value="' + l.id + '">' + esc(l.name) + '</option>'); });
  if (App.currentLoc() !== 'all') $('#locationId').value = App.currentLoc();
  DB.all('items').filter(function (i) { return i.active; }).forEach(function (it) { $('#itemId').insertAdjacentHTML('beforeend', '<option value="' + it.id + '">' + esc(it.name) + ' (' + it.unit + ')</option>'); });
  $('#date').value = DB.TODAY;
  $('#verifyLink').value = S.verifyUrl;

  if (editing) {
    $('#formTitle').textContent = 'Edit PSID ' + editing.number;
    ['number', 'date', 'locationId', 'itemId', 'paidQty', 'party', 'gdNo', 'verifyLink', 'notes'].forEach(function (k) { if (editing[k] != null) $('#' + k).value = editing[k]; });
    App.$$('input[name=customs]').forEach(function (r) { r.checked = r.value === editing.customsStatus; });
    $('#saveNew').classList.add('hidden');
    $('#saveBtn').innerHTML = App.icon('check') + ' Save changes';
    if (DB.loadingsOf(editing.id).length) { $('#itemId').disabled = true; $('#unitHint').textContent = 'Item cannot change after trucks are loaded.'; }
  }

  // radio cards
  function syncRadios() { App.$$('.radio-card').forEach(function (c) { c.classList.toggle('on', c.querySelector('input').checked); }); }
  App.$$('input[name=customs]').forEach(function (r) { r.onchange = syncRadios; }); syncRadios();

  function unit() { var it = DB.item($('#itemId').value); return it ? it.unit : 'unit'; }
  function preview() {
    var n = $('#number').value.replace(/\D/g, ''), it = DB.item($('#itemId').value), q = Number($('#paidQty').value) || 0;
    $('#unitSuffix').textContent = unit();
    $('#unitHint').textContent = it ? 'Unit for ' + it.name + ' is fixed: ' + it.unit + '.' : 'Each item has one fixed unit.';
    $('#pvNumber').textContent = n || '----';
    $('#pvItem').textContent = it ? it.name + ' · ' + (DB.location($('#locationId').value) || {}).name : 'Choose an item';
    $('#pvQty').innerHTML = App.num(q) + ' <small>' + unit() + '</small>';
    if (editing) { var loaded = DB.loadedQty(editing.id); App.$('#preview .progress span').style.width = (q ? Math.min(100, loaded / q * 100) : 0) + '%'; App.$('#preview .progress-meta').innerHTML = '<span>Loaded ' + App.num(loaded) + '</span><span>' + App.num(Math.max(0, q - loaded)) + ' left</span>'; }
  }

  // live PSID validation
  function checkNumber(show) {
    var inp = $('#number'), raw = inp.value, n = raw.replace(/\D/g, '');
    if (raw !== n) inp.value = n;
    if (!n) { if (show) App.setErr(inp, 'Please enter the PSID number.'); return false; }
    if (n.length < 10 || n.length > 24) { if (show || n.length > 24) App.setErr(inp, 'PSID should have 10 to 24 digits. You typed ' + n.length + '.'); return false; }
    var dup = DB.psidByNumber(n);
    if (dup && (!editing || dup.id !== editing.id)) { App.setErr(inp, 'This PSID is already saved. <a href="psid-detail.html?id=' + dup.id + '">Open it</a>'); return false; }
    App.setErr(inp, ''); inp.closest('.field').classList.add('valid'); return true;
  }
  $('#number').addEventListener('input', function () { checkNumber(false); preview(); });
  $('#number').addEventListener('blur', function () { if (this.value) checkNumber(true); });
  ['itemId', 'paidQty', 'locationId'].forEach(function (k) { $('#' + k).addEventListener('input', function () { App.setErr(this, ''); preview(); }); });
  preview();

  var nextAction = 'view';
  App.$$('button[type=submit]').forEach(function (b) { b.addEventListener('click', function () { nextAction = b.dataset.next; }); });

  $('#psidForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = checkNumber(true);
    if (!$('#date').value) { App.setErr($('#date'), 'Please choose the date.'); ok = false; }
    if (!$('#locationId').value) { App.setErr($('#locationId'), 'Please choose a location.'); ok = false; }
    if (!$('#itemId').value) { App.setErr($('#itemId'), 'Please choose the item.'); ok = false; }
    var q = Number($('#paidQty').value);
    if (!q || q <= 0) { App.setErr($('#paidQty'), 'Enter the paid quantity (more than 0).'); ok = false; }
    if (editing && q < DB.loadedQty(editing.id)) { App.setErr($('#paidQty'), 'Already ' + App.num(DB.loadedQty(editing.id)) + ' ' + unit() + ' loaded. Paid quantity cannot be less.'); ok = false; }
    if (!ok) { var f = App.$('.field.invalid input, .field.invalid select'); if (f) f.focus(); App.toast('Please fix the fields marked in red.', 'bad'); return; }

    var data = {
      number: $('#number').value, date: $('#date').value, locationId: Number($('#locationId').value), itemId: Number($('#itemId').value),
      paidQty: q, party: $('#party').value.trim(), gdNo: $('#gdNo').value.trim(), verifyLink: $('#verifyLink').value.trim() || S.verifyUrl,
      notes: $('#notes').value.trim(), customsStatus: App.$('input[name=customs]:checked').value
    };
    if (editing) {
      if (data.customsStatus !== editing.customsStatus) { data.verifiedBy = u.id; data.verifiedAt = new Date().toISOString(); }
      DB.updatePsid(editing.id, data, u.id);
      App.flash('PSID changes saved.', 'ok', 'Saved');
      location.href = 'psid-detail.html?id=' + editing.id; return;
    }
    if (data.customsStatus !== 'pending') { data.verifiedBy = u.id; data.verifiedAt = new Date().toISOString(); }
    var p = DB.addPsid(data, u.id);
    if (nextAction === 'new') {
      App.toast('PSID <b>' + esc(p.number) + '</b> saved with ' + App.qty(p.paidQty, unit()) + '.', 'ok', 'Saved');
      $('#psidForm').reset(); $('#date').value = DB.TODAY; $('#verifyLink').value = S.verifyUrl; syncRadios(); App.clearErrs($('#psidForm')); preview(); $('#number').focus();
      return;
    }
    App.flash('PSID saved with <b>' + App.qty(p.paidQty, unit()) + '</b>. You can now add truck loadings.', 'ok', 'PSID saved');
    location.href = 'psid-detail.html?id=' + p.id;
  });
})();
