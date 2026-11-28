/* Vehicles - PHP later: vehicles.php */
(function () {
  'use strict';
  if (!App.boot({ page: 'vehicles', title: 'Vehicles', crumbs: [['Vehicles']] })) return;
  var $ = App.$, I = App.icon, esc = App.esc, u = App.user();
  if (App.can('vehicle.edit')) $('#headActions').innerHTML = '<button class="btn btn-primary" id="addBtn">' + I('plus') + ' Add vehicle</button>';

  function trips(v) { return App.scoped(DB.all('loadings')).filter(function (l) { return l.vehicleRegNo === v.regNo && l.status === 'active'; }).sort(function (a, b) { return a.createdAt < b.createdAt ? 1 : -1; }); }

  function render() {
    var q = $('#q').value.trim().toLowerCase(), qd = q.replace(/[\s-]/g, '');
    var rows = DB.all('vehicles').filter(function (v) { return !q || v.regNo.toLowerCase().replace(/-/g, '').indexOf(qd) >= 0 || (v.makeType || '').toLowerCase().indexOf(q) >= 0 || (v.driver || '').toLowerCase().indexOf(q) >= 0; })
      .map(function (v) { return { v: v, t: trips(v) }; }).sort(function (a, b) { return b.t.length - a.t.length; });
    if (!rows.length) { $('#tbl').innerHTML = '<tbody><tr><td>' + App.emptyState('truck', 'No vehicle found', 'Check the number, or add the vehicle.') + '</td></tr></tbody>'; return; }
    $('#tbl').innerHTML = '<thead><tr><th>Vehicle no.</th><th>Make &amp; type</th><th>Driver</th><th>Phone</th><th class="r">Trips</th><th>Last trip</th><th></th></tr></thead><tbody>' + rows.map(function (r) {
      var v = r.v, last = r.t[0];
      return '<tr class="clickable" data-id="' + v.id + '"><td class="card-title" data-label="Vehicle"><span class="truck-ic" style="display:inline-grid;width:32px;height:32px;margin-right:10px;vertical-align:middle">' + I('truck', 'sm') + '</span><b>' + esc(v.regNo) + '</b></td><td data-label="Make & type">' + esc(v.makeType || '-') + '</td><td data-label="Driver">' + esc(v.driver || '-') + '</td><td data-label="Phone">' + (v.phone ? '<a href="tel:' + esc(v.phone) + '">' + esc(v.phone) + '</a>' : '-') + '</td><td class="r num bold" data-label="Trips">' + r.t.length + '</td><td data-label="Last trip">' + (last ? App.dateNice(last.date) : '<span class="muted">No trip</span>') + '</td><td data-label="" class="r">' + (App.can('vehicle.edit') ? '<button class="btn btn-light btn-sm" data-edit="' + v.id + '">' + I('edit', 'sm') + ' Edit</button>' : '') + '</td></tr>';
    }).join('') + '</tbody>';
    App.$$('tr.clickable').forEach(function (tr) { tr.onclick = function (e) { if (e.target.closest('[data-edit],a')) return; show(DB.find('vehicles', tr.dataset.id)); }; });
    App.$$('[data-edit]').forEach(function (b) { b.onclick = function () { edit(DB.find('vehicles', b.dataset.edit)); }; });
  }

  function show(v) {
    var t = trips(v);
    App.modal({ title: v.regNo + ' · trips', icon: 'truck', wide: true,
      body: '<div class="mini-stats mb"><div><b>' + t.length + '</b><span>Trips</span></div><div><b>' + esc(v.makeType || '-') + '</b><span>Make &amp; type</span></div><div><b>' + esc(v.driver || '-') + '</b><span>Driver</span></div></div>' +
        (t.length ? '<div class="table-wrap"><table class="table table-cards"><thead><tr><th>Date</th><th>Item</th><th class="r">Qty</th><th>PSID</th><th>Location</th></tr></thead><tbody>' + t.map(function (l) { var it = DB.item(l.itemId), p = DB.psid(l.psidId); return '<tr><td data-label="Date">' + App.date(l.date) + '</td><td data-label="Item">' + esc(it.name) + '</td><td class="r num" data-label="Qty">' + App.qty(l.qty, it.unit) + '</td><td data-label="PSID">' + App.psidLink(p) + '</td><td data-label="Location">' + esc(DB.location(l.locationId).code) + '</td></tr>'; }).join('') + '</tbody></table></div>' : App.emptyState('truck', 'No trips yet', 'This vehicle has no loading in your locations.')),
      foot: '<a class="btn btn-light" href="loading-list.html?q=' + encodeURIComponent(v.regNo) + '">Open in register</a><button class="btn btn-dark" data-close>Close</button>' });
  }

  function edit(v) {
    var isNew = !v; v = v || { regNo: '', makeType: '', driver: '', phone: '' };
    var m = App.modal({ title: isNew ? 'Add vehicle' : 'Edit ' + v.regNo, icon: 'truck',
      body: '<div class="form-grid"><div class="field"><label>Vehicle registration no. <span class="req">*</span></label><input class="input" id="vReg" value="' + esc(v.regNo) + '" placeholder="e.g. TLY-750" style="text-transform:uppercase"><div class="err"></div></div>' +
        '<div class="field"><label>Make &amp; type <span class="req">*</span></label><input class="input" id="vMake" value="' + esc(v.makeType) + '" placeholder="e.g. Hino, Truck"><div class="err"></div></div>' +
        '<div class="field"><label>Driver name</label><input class="input" id="vDrv" value="' + esc(v.driver) + '"></div><div class="field"><label>Driver phone</label><input class="input" id="vPh" value="' + esc(v.phone) + '" inputmode="tel" placeholder="03xx-xxxxxxx"><div class="err"></div></div></div>',
      foot: '<button class="btn btn-light" data-close>Cancel</button><button class="btn btn-primary" id="vSave">' + I('check') + ' Save vehicle</button>' });
    m.el.querySelector('#vSave').onclick = function () {
      var r = m.el.querySelector('#vReg'), mk = m.el.querySelector('#vMake'), ph = m.el.querySelector('#vPh'), ok = true, reg = DB.normReg(r.value);
      if (!reg) { App.setErr(r, 'Enter the vehicle number.'); ok = false; }
      else { var d = DB.vehicleByReg(reg); if (d && d.id !== v.id) { App.setErr(r, 'This vehicle is already saved.'); ok = false; } }
      if (!mk.value.trim()) { App.setErr(mk, 'Enter make & type.'); ok = false; }
      if (ph.value && !/^[0-9+\-\s]{10,15}$/.test(ph.value)) { App.setErr(ph, 'Phone number looks wrong.'); ok = false; }
      if (!ok) return;
      var old = v.regNo;
      DB.upsert('vehicles', { id: v.id, regNo: reg, makeType: mk.value.trim(), driver: m.el.querySelector('#vDrv').value.trim(), phone: ph.value.trim() }, u.id, 'Vehicle');
      if (!isNew && old !== reg) { DB.all('loadings').forEach(function (l) { if (l.vehicleRegNo === old) l.vehicleRegNo = reg; }); DB.save(); }
      m.close(); App.toast('Vehicle <b>' + esc(reg) + '</b> saved.', 'ok'); render();
    };
  }
  if ($('#addBtn')) $('#addBtn').onclick = function () { edit(null); };
  $('#q').addEventListener('input', render);
  window.Page = { refresh: render };
  render();
})();
