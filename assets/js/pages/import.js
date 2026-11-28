/* Excel import wizard - PHP later: import.php using PhpSpreadsheet to read .xlsx,
   same 4 steps; rows saved in one transaction. */
(function () {
  'use strict';
  if (!App.boot({ page: 'import', title: 'Import Excel', crumbs: [['Administration'], ['Import Excel']] })) return;
  var $ = App.$, I = App.icon, esc = App.esc, u = App.user();
  var FIELDS = [
    ['date', 'Date', true, ['date']], ['vehicle', 'Veh Regn No.', true, ['veh', 'vehicle', 'regn']], ['makeType', 'Make & Type', false, ['make']],
    ['item', 'Load / Item / Cargo', true, ['item', 'load', 'cargo']], ['unit', 'A/U (unit)', false, ['a/u', 'unit']], ['qty', 'Qty', true, ['qty', 'quantity']],
    ['psid', 'PSID No.', true, ['psid no', 'psid']], ['customs', 'Customs Paid?', false, ['customs']]
  ];
  var file = null, headers = [], data = [], map = {}, checked = [], step = 1, onlyBad = false;

  function setStep(s) { step = s; App.$$('#steps .step').forEach(function (el) { var n = Number(el.dataset.s); el.classList.toggle('on', n === s); el.classList.toggle('done', n < s); el.querySelector('.n').innerHTML = n < s ? I('check', 'sm') : n; }); }

  function parseCSV(text) {
    var rows = [], row = [], cur = '', q = false;
    text = text.replace(/^\ufeff/, '');
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"') q = true; else if (c === ',') { row.push(cur); cur = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); if (row.some(function (x) { return x.trim(); })) rows.push(row); row = []; cur = ''; }
      else cur += c;
    }
    row.push(cur); if (row.some(function (x) { return x.trim(); })) rows.push(row);
    return rows;
  }

  /* STEP 1 */
  function step1() {
    setStep(1);
    $('#wizard').innerHTML = '<div class="card-body"><label class="dropzone" id="dz"><input type="file" id="fileIn" accept=".csv,.xlsx,.xls" class="hidden"><div class="e-ic" style="width:64px;height:64px;border-radius:20px;background:#fff;display:grid;place-items:center;margin:0 auto 12px;color:var(--primary)">' + I('sheet', 'xl') + '</div><div class="bold" style="font-size:17px">Drop your Excel / CSV file here</div><div class="muted">or tap to choose a file</div><div class="xs muted mt-sm">Columns like your sheet: S.No, Date, Veh Regn No, Make &amp; Type, Load/Item/Cargo, A/U, Qty, PSID No, Customs Paid?, PSID Check</div></label>' +
      '<div class="err mt-sm" id="fileErr" style="color:var(--bad);font-weight:600"></div>' +
      '<div style="text-align:center" class="mt"><span class="muted small">No file ready?</span> <button class="btn btn-ghost btn-sm" id="useSample">' + I('file', 'sm') + ' Try with sample data</button></div></div>';
    var dz = $('#dz'), fi = $('#fileIn');
    fi.onchange = function () { handle(fi.files[0]); };
    ['dragenter', 'dragover'].forEach(function (ev) { dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.add('drag'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.remove('drag'); }); });
    dz.addEventListener('drop', function (e) { handle(e.dataTransfer.files[0]); });
    $('#useSample').onclick = function () { fetch('assets/sample/loading-sample.csv').then(function (r) { return r.text(); }).then(function (t) { load('loading-sample.csv', t); }).catch(function () { load('loading-sample.csv', SAMPLE); }); };
  }
  var SAMPLE = "S. No.,Date,Veh Regn No.,Make & Type,Load / Item / Cargo,A/U,Qty,PSID No.,Customs Paid?,PSID Check\n231,10-11-26,TLY-750,Truck,Petroleum Bitumen (Bulk),Kgs,87500,20017160020251031,Yes,OK\n232,10-11-26,KHI-9087,Oil Tanker,Petroleum Bitumen (Bulk),Kgs,86000,20017160020251031,Yes,OK\n233,11-11-26,KHI-4410,Oil Tanker,Petroleum Bitumen (Bulk),Kgs,88200,20017160020251031,Yes,OK\n234,12-11-26,LES-4321,\"Hino, Truck\",Cloth,Kgs,450,20017160020251044,Yes,OK\n235,12-11-26,KHI-1234,\"Hino, Truck\",Cloth,Kgs,500,20017160020251044,Yes,OK\n236,13-11-26,QTA-301,\"Nissan, Truck\",Crockery,Box,140,20017160020251052,Yes,OK\n237,13-11-26,BLA-889,Shehzore,Crockery,Box,95,20017160020251052,Yes,OK\n238,14-11-26,PSH-5521,\"Hino, Truck\",Tyres,Pcs,220,20017160020251060,No,\n239,14-11-26,,Truck,Cloth,Kgs,300,20017160020251044,Yes,OK\n240,15-11-26,TKR-2290,Trailer (22 wheeler),Cloth,Box,600,20017160020251071,Yes,OK\n241,15-11-26,MNS-2201,\"Hino, Truck\",Tea,Box,abc,20017160020251083,Yes,OK\n242,16-11-26,LHR-7788,Mazda,Miscellaneous Items,Kgs,750,2001716002,Yes,OK\n243,16-11-26,KHI-1234,\"Hino, Truck\",Cloth,Kgs,500,20017160020251044,Yes,OK\n244,17-11-26,PSH-9032,\"Isuzu, Truck\",Miscellaneous Items,Kgs,1200,20017160020251095,Yes,OK\n";
  function handle(f) {
    if (!f) return;
    if (/\.xlsx?$/i.test(f.name)) {
      App.modal({ title: 'Excel file selected', icon: 'sheet', body: '<p><b>' + esc(f.name) + '</b></p><p class="mt-sm">This demo reads <b>CSV</b> files only. The live system reads .xlsx directly.</p><p class="mt-sm muted small">In Excel: File → Save As → CSV, then upload. Or continue with the sample data to see the next steps.</p>', foot: '<button class="btn btn-light" data-close>OK</button><button class="btn btn-primary" data-close id="goSample">Use sample data</button>' });
      setTimeout(function () { var g = document.getElementById('goSample'); if (g) g.addEventListener('click', function () { $('#useSample').click(); }); }, 50);
      return;
    }
    if (!/\.csv$/i.test(f.name)) { $('#fileErr').textContent = 'Please choose a .csv or .xlsx file.'; return; }
    var r = new FileReader(); r.onload = function () { load(f.name, r.result); }; r.readAsText(f);
  }
  function load(name, text) {
    var rows = parseCSV(text);
    if (rows.length < 2) { $('#fileErr').textContent = 'The file looks empty. It needs a header row and at least one data row.'; return; }
    file = name; headers = rows[0].map(function (h) { return h.trim(); }); data = rows.slice(1);
    map = {};
    FIELDS.forEach(function (f) { var idx = headers.findIndex(function (h) { var hl = h.toLowerCase(); return f[3].some(function (k) { return hl.indexOf(k) >= 0; }); }); if (idx >= 0) map[f[0]] = idx; });
    if (map.psid != null && /check/i.test(headers[map.psid])) delete map.psid;
    App.toast('<b>' + esc(name) + '</b>: ' + data.length + ' rows found.', 'ok');
    step2();
  }

  /* STEP 2 */
  function step2() {
    setStep(2);
    var opts = function (sel) { return '<option value="">- Not in file -</option>' + headers.map(function (h, i) { return '<option value="' + i + '" ' + (sel === i ? 'selected' : '') + '>' + esc(h || ('Column ' + (i + 1))) + '</option>'; }).join(''); };
    $('#wizard').innerHTML = '<div class="card-head"><h3>' + I('layers') + ' Match your columns</h3><span class="sub">' + esc(file) + ' · ' + data.length + ' rows · we matched them automatically, please check</span></div><div class="card-body"><div class="form-grid">' +
      FIELDS.map(function (f) { return '<div class="field"><label>' + f[1] + (f[2] ? ' <span class="req">*</span>' : '') + '</label><select class="input" data-map="' + f[0] + '">' + opts(map[f[0]]) + '</select><div class="hint">Example: <b>' + esc(map[f[0]] != null ? (data[0][map[f[0]]] || '-') : '-') + '</b></div><div class="err"></div></div>'; }).join('') +
      '</div></div><div class="card-foot"><button class="btn btn-light" id="back1">' + I('arrowLeft') + ' Choose another file</button><button class="btn btn-primary btn-lg" id="next2">Check rows ' + I('arrowRight') + '</button></div>';
    App.$$('[data-map]').forEach(function (s) { s.onchange = function () { App.setErr(s, ''); if (s.value === '') delete map[s.dataset.map]; else map[s.dataset.map] = Number(s.value); s.closest('.field').querySelector('.hint').innerHTML = 'Example: <b>' + esc(s.value !== '' ? (data[0][Number(s.value)] || '-') : '-') + '</b>'; }; });
    $('#back1').onclick = step1;
    $('#next2').onclick = function () {
      var ok = true; FIELDS.forEach(function (f) { if (f[2] && map[f[0]] == null) { App.setErr(App.$('[data-map=' + f[0] + ']'), 'Required: choose the column.'); ok = false; } });
      if (ok) step3(); else App.toast('Please match the required columns.', 'bad');
    };
  }

  /* STEP 3 */
  function parseDate(s) {
    s = String(s || '').trim(); var m;
    if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) return m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
    if ((m = s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2}|\d{4})$/))) { var y = m[3].length === 2 ? '20' + m[3] : m[3]; if (Number(m[2]) > 12) return null; return y + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2); }
    return null;
  }
  function normUnit(s) { s = String(s || '').toLowerCase().trim(); if (/^kg/.test(s)) return 'kg'; if (/^box/.test(s)) return 'box'; if (/^(pc|pcs|piece)/.test(s)) return 'pcs'; return s; }
  function step3() {
    setStep(3);
    var seen = {}, newPsidTotals = {}, existUse = {};
    checked = data.map(function (r, i) {
      var g = function (k) { return map[k] != null ? String(r[map[k]] || '').trim() : ''; };
      var row = { line: i + 2, date: parseDate(g('date')), rawDate: g('date'), vehicle: DB.normReg(g('vehicle')), makeType: g('makeType') || 'Truck', itemName: g('item'), unit: normUnit(g('unit')), qty: Number(String(g('qty')).replace(/,/g, '')), psid: g('psid').replace(/\D/g, ''), customs: /^y/i.test(g('customs')) ? 'paid' : /^n/i.test(g('customs')) ? 'not_paid' : 'pending', errors: [], warns: [] };
      var it = DB.all('items').filter(function (x) { return x.name.toLowerCase() === row.itemName.toLowerCase(); })[0];
      row.item = it;
      if (!row.date) row.errors.push('Date "' + (row.rawDate || 'empty') + '" not understood');
      if (!row.vehicle) row.errors.push('Vehicle no. is empty');
      if (!it) row.errors.push('Unknown item "' + row.itemName + '" (add it in Items first)');
      else if (row.unit && row.unit !== it.unit) row.errors.push('Unit "' + g('unit') + '" does not match ' + it.name + ' (' + it.unit + ')');
      if (!(row.qty > 0)) row.errors.push('Qty "' + g('qty') + '" is not a number');
      if (row.psid.length < 10 || row.psid.length > 24) row.errors.push('PSID must have 10 to 24 digits');
      var key = [row.psid, row.vehicle, row.date, row.qty].join('|');
      if (!row.errors.length && seen[key]) row.errors.push('Same as row ' + seen[key] + ' (duplicate)');
      if (!row.errors.length) {
        seen[key] = row.line;
        var p = DB.psidByNumber(row.psid);
        if (p) {
          if (p.itemId !== it.id) row.errors.push('PSID is saved with another item (' + DB.item(p.itemId).name + ')');
          else { existUse[p.id] = (existUse[p.id] || 0) + row.qty; if (existUse[p.id] > DB.balance(p.id)) row.errors.push('Would go over PSID balance (' + App.qty(DB.balance(p.id), it.unit) + ' left)'); }
        } else { newPsidTotals[row.psid] = (newPsidTotals[row.psid] || 0) + row.qty; row.warns.push('New PSID: will be created. Please enter its paid quantity later.'); }
      }
      row.ok = !row.errors.length;
      return row;
    });
    checked.newPsids = newPsidTotals;
    drawCheck();
  }
  function drawCheck() {
    var good = checked.filter(function (r) { return r.ok; }), bad = checked.filter(function (r) { return !r.ok; }), warn = good.filter(function (r) { return r.warns.length; });
    var list = onlyBad ? checked.filter(function (r) { return !r.ok || r.warns.length; }) : checked;
    $('#wizard').innerHTML = '<div class="card-head"><h3>' + I('checkCircle') + ' Check rows before import</h3><div class="btn-row"><span class="badge b-ok">' + good.length + ' ready</span><span class="badge b-low">' + warn.length + ' with note</span><span class="badge b-bad">' + bad.length + ' with errors (skipped)</span></div></div>' +
      '<div class="filters"><label class="check small"><input type="checkbox" id="onlyBad" ' + (onlyBad ? 'checked' : '') + '> Show only rows with errors or notes</label></div>' +
      (bad.length ? '<div class="card-body" style="padding-bottom:0"><div class="alert alert-low">' + I('alert') + '<div><strong>' + bad.length + ' row(s) have errors and will be skipped.</strong>Fix them in your Excel file and import again, or continue with the good rows.</div></div></div>' : '') +
      '<div class="table-wrap mt-sm"><table class="table table-cards"><thead><tr><th>Row</th><th>Status</th><th>Date</th><th>Vehicle</th><th>Item</th><th class="r">Qty</th><th>PSID</th><th>Problem / note</th></tr></thead><tbody>' +
      list.map(function (r) { return '<tr class="' + (r.ok ? '' : 'row-bad') + '"><td data-label="Row" class="num">' + r.line + '</td><td data-label="Status">' + (r.ok ? (r.warns.length ? '<span class="badge b-low">Note</span>' : '<span class="badge b-ok">Ready</span>') : '<span class="badge b-bad">Error</span>') + '</td><td data-label="Date">' + esc(r.date ? App.date(r.date) : r.rawDate) + '</td><td class="card-title" data-label="Vehicle"><b>' + esc(r.vehicle || '-') + '</b></td><td data-label="Item">' + esc(r.itemName) + '</td><td data-label="Qty" class="r num">' + esc(isNaN(r.qty) ? '-' : App.num(r.qty)) + ' ' + esc(r.unit) + '</td><td data-label="PSID" class="mono">' + esc(r.psid) + '</td><td data-label="Note" class="small ' + (r.ok ? 'text-low' : 'text-bad') + '" style="font-weight:600">' + esc(r.errors.concat(r.warns).join(' · ') || '-') + '</td></tr>'; }).join('') +
      '</tbody></table></div><div class="card-foot"><button class="btn btn-light" id="back2">' + I('arrowLeft') + ' Back to columns</button><button class="btn btn-primary btn-lg" id="doImp" ' + (good.length ? '' : 'disabled') + '>' + I('upload') + ' Import ' + good.length + ' row(s)</button></div>';
    $('#onlyBad').onchange = function () { onlyBad = this.checked; drawCheck(); };
    $('#back2').onclick = step2;
    $('#doImp').onclick = function () {
      App.confirm({ title: 'Import ' + good.length + ' rows?', message: good.length + ' loadings will be added' + (Object.keys(checked.newPsids).length ? ' and <b>' + Object.keys(checked.newPsids).length + ' new PSID(s)</b> created' : '') + '. ' + bad.length + ' row(s) with errors will be skipped.', okText: 'Yes, import' }).then(function (ok) { if (ok) doImport(good); });
    };
  }

  /* STEP 4 */
  function doImport(rows) {
    var created = 0;
    rows.forEach(function (r) {
      var p = DB.psidByNumber(r.psid);
      if (!p) { p = DB.addPsid({ number: r.psid, date: r.date, itemId: r.item.id, paidQty: checked.newPsids[r.psid], locationId: App.currentLoc() === 'all' ? App.myLocations()[0].id : App.currentLoc(), customsStatus: r.customs, party: '', gdNo: '', verifyLink: DB.settings().verifyUrl, notes: 'Imported from Excel. Paid quantity set to total loaded: please check.' }, u.id); created++; }
      DB.addLoading({ date: r.date, vehicleRegNo: r.vehicle, makeType: r.makeType, itemId: r.item.id, qty: r.qty, psidId: p.id, locationId: p.locationId, biltyNo: '', remarks: 'Imported (row ' + r.line + ')' }, u.id);
    });
    DB.log(u.id, 'create', 'Import', 'Imported ' + rows.length + ' rows from ' + file + ' (' + created + ' new PSIDs)');
    setStep(4); App.$$('#steps .step')[3].classList.add('done');
    $('#wizard').innerHTML = '<div class="card-body" style="text-align:center;padding:40px 20px"><div style="width:72px;height:72px;border-radius:22px;background:var(--ok-50);color:var(--ok);display:grid;place-items:center;margin:0 auto 14px">' + I('checkCircle', 'xl') + '</div><h3 style="font-size:22px">Import finished</h3><p class="muted mt-sm"><b>' + rows.length + '</b> loadings added · <b>' + created + '</b> new PSIDs created · <b>' + (checked.length - rows.length) + '</b> rows skipped</p>' +
      (created ? '<div class="alert alert-low mt" style="max-width:560px;margin-left:auto;margin-right:auto;text-align:left">' + I('alert') + '<div><strong>Please check new PSIDs</strong>Their paid quantity was set to the total loaded in the file. Open each one and correct the paid quantity.</div></div>' : '') +
      '<div class="btn-row mt" style="justify-content:center"><a class="btn btn-light" href="psid-list.html">Open PSID ledger</a><a class="btn btn-primary" href="loading-list.html">Open loading register</a><button class="btn btn-ghost" id="again">Import another file</button></div></div>';
    $('#again').onclick = step1;
    App.toast(rows.length + ' rows imported.', 'ok', 'Import done');
  }
  step1();
})();
