/* Locations - PHP later: locations.php */
(function () {
  'use strict';
  if (!App.boot({ page: 'locations', title: 'Locations', crumbs: [['Administration'], ['Locations']] })) return;
  var $ = App.$, I = App.icon, esc = App.esc, u = App.user();

  function render() {
    var locs = DB.all('locations');
    $('#grid').innerHTML = locs.map(function (l) {
      var users = DB.all('users').filter(function (x) { return x.role === 'admin' || x.locationIds.indexOf(l.id) >= 0; }).length;
      var psids = DB.all('psids').filter(function (p) { return p.locationId === l.id; });
      var today = DB.all('loadings').filter(function (x) { return x.locationId === l.id && x.date === DB.TODAY && x.status === 'active'; }).length;
      var open = psids.filter(function (p) { return DB.balanceState(p.id) !== 'finished'; }).length;
      return '<div class="card loc-card" style="' + (l.active ? '' : 'opacity:.6') + '"><div style="display:flex;gap:14px;align-items:center"><div class="code">' + esc(l.code) + '</div><div style="flex:1;min-width:0"><div class="bold" style="font-size:16px">' + esc(l.name) + '</div><div class="small muted">' + I('pin', 'sm') + ' ' + esc(l.city || '-') + '</div></div>' + (l.active ? '<span class="badge b-ok">Active</span>' : '<span class="badge b-pend">Off</span>') + '</div>' +
        '<div class="mini-stats mt"><div><b>' + today + '</b><span>Trucks today</span></div><div><b>' + open + '</b><span>Open PSIDs</span></div><div><b>' + users + '</b><span>Users</span></div></div>' +
        '<div class="btn-row mt"><button class="btn btn-light btn-sm" data-edit="' + l.id + '">' + I('edit', 'sm') + ' Edit</button><button class="btn btn-ghost btn-sm" data-view="' + l.id + '">' + I('eye', 'sm') + ' Show only this location</button></div></div>';
    }).join('') + '<button class="card loc-card" id="addCard" style="border:2px dashed #c6d3da;background:#fafcfd;cursor:pointer;display:grid;place-items:center;min-height:190px;color:var(--teal);font-weight:700">' + '<div style="text-align:center">' + I('plus', 'xl') + '<div class="mt-sm">Add location</div></div></button>';
    App.$$('[data-edit]').forEach(function (b) { b.onclick = function () { edit(DB.location(b.dataset.edit)); }; });
    App.$$('[data-view]').forEach(function (b) { b.onclick = function () { var s = App.session(); s.locationId = Number(b.dataset.view); App.setSession(s); App.flash('Showing only <b>' + esc(DB.location(b.dataset.view).name) + '</b>. Change it any time from the top bar.', 'info'); location.href = 'dashboard.html'; }; });
    $('#addCard').onclick = function () { edit(null); };
  }

  function edit(l) {
    var isNew = !l; l = l || { name: '', code: '', city: '', active: true };
    var m = App.modal({ title: isNew ? 'Add location' : 'Edit location', icon: 'pin',
      body: '<div class="form-grid"><div class="field full"><label>Location name <span class="req">*</span></label><input class="input" id="lName" value="' + esc(l.name) + '" placeholder="e.g. Torkham Border"><div class="err"></div></div>' +
        '<div class="field"><label>Short code <span class="req">*</span></label><input class="input" id="lCode" value="' + esc(l.code) + '" maxlength="4" placeholder="e.g. TKM" style="text-transform:uppercase"><div class="hint">2 to 4 letters, shown in lists.</div><div class="err"></div></div>' +
        '<div class="field"><label>City</label><input class="input" id="lCity" value="' + esc(l.city) + '"></div>' +
        '<label class="check full" style="justify-content:space-between;align-items:center"><span><b>Active</b><br><span class="muted small">Switched-off locations are hidden from new entries.</span></span><span class="switch"><input type="checkbox" id="lAct" ' + (l.active ? 'checked' : '') + '><span></span></span></label></div>',
      foot: '<button class="btn btn-light" data-close>Cancel</button><button class="btn btn-primary" id="lSave">' + I('check') + ' Save location</button>' });
    m.el.querySelector('#lSave').onclick = function () {
      var n = m.el.querySelector('#lName'), c = m.el.querySelector('#lCode'), ok = true, code = c.value.trim().toUpperCase();
      if (!n.value.trim()) { App.setErr(n, 'Enter the location name.'); ok = false; }
      if (!/^[A-Z]{2,4}$/.test(code)) { App.setErr(c, 'Use 2 to 4 letters.'); ok = false; }
      else if (DB.all('locations').some(function (x) { return x.code === code && x.id !== l.id; })) { App.setErr(c, 'This code is already used.'); ok = false; }
      if (!ok) return;
      DB.upsert('locations', { id: l.id, name: n.value.trim(), code: code, city: m.el.querySelector('#lCity').value.trim(), active: m.el.querySelector('#lAct').checked }, u.id, 'Location');
      m.close(); App.toast('Location <b>' + esc(n.value.trim()) + '</b> saved.', 'ok'); render();
    };
  }
  $('#addBtn').onclick = function () { edit(null); };
  render();
})();
