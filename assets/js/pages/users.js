/* Users & roles - PHP later: users.php (password_hash) */
(function () {
  'use strict';
  if (!App.boot({ page: 'users', title: 'Users & Roles', crumbs: [['Administration'], ['Users & Roles']] })) return;
  var $ = App.$, I = App.icon, esc = App.esc, me = App.user();
  var ROLES = {
    admin: { c: '#0d3442', d: 'Full access: locations, users, items, corrections, settings, all reports and audit log.' },
    operator: { c: '#ec6a1e', d: 'Adds PSIDs and truck loadings, marks customs check, at assigned locations.' },
    viewer: { c: '#0f7c86', d: 'Read only: PSID history, loading register and reports. Cannot change anything.' }
  };
  function roleBadge(r) { return '<span class="badge no-dot" style="background:' + ROLES[r].c + '1a;color:' + ROLES[r].c + ';border-color:' + ROLES[r].c + '40">' + App.roleName(r) + '</span>'; }

  function render() {
    $('#roleCards').innerHTML = Object.keys(ROLES).map(function (r) { var n = DB.all('users').filter(function (x) { return x.role === r; }).length; return '<div class="card stat"><div class="ic" style="background:' + ROLES[r].c + '1a;color:' + ROLES[r].c + '">' + I(r === 'admin' ? 'shield' : r === 'operator' ? 'truck' : 'eye') + '</div><div><div class="lbl">' + App.roleName(r) + ' · ' + n + ' user' + (n === 1 ? '' : 's') + '</div><div class="sub" style="font-size:13px;color:var(--ink-2)">' + ROLES[r].d + '</div></div></div>'; }).join('');
    var q = $('#q').value.trim().toLowerCase(), fr = $('#fRole').value;
    var rows = DB.all('users').filter(function (x) { return (!fr || x.role === fr) && (!q || x.name.toLowerCase().indexOf(q) >= 0 || x.email.toLowerCase().indexOf(q) >= 0); });
    if (!rows.length) { $('#tbl').innerHTML = '<tbody><tr><td>' + App.emptyState('users', 'No user found', 'Try another search.') + '</td></tr></tbody>'; return; }
    $('#tbl').innerHTML = '<thead><tr><th>Name</th><th>Role</th><th>Locations</th><th>Last sign in</th><th>Status</th><th></th></tr></thead><tbody>' + rows.map(function (x) {
      var locs = x.role === 'admin' ? '<span class="chip">All locations</span>' : x.locationIds.map(function (id) { var l = DB.location(id); return l ? '<span class="chip">' + esc(l.code) + '</span>' : ''; }).join(' ');
      return '<tr><td class="card-title" data-label="Name"><div style="display:flex;gap:10px;align-items:center"><div class="avatar" style="background:' + ROLES[x.role].c + '">' + App.initials(x.name) + '</div><div><b>' + esc(x.name) + (x.id === me.id ? ' <span class="xs muted">(you)</span>' : '') + '</b><div class="xs muted">' + esc(x.email) + '</div></div></div></td><td data-label="Role">' + roleBadge(x.role) + '</td><td data-label="Locations">' + locs + '</td><td data-label="Last sign in" class="small">' + (x.lastLogin ? App.ago(x.lastLogin) : '<span class="muted">Never</span>') + '</td><td data-label="Status">' + (x.active ? '<span class="badge b-ok">Active</span>' : '<span class="badge b-pend">Switched off</span>') + '</td><td data-label="" class="r nowrap"><button class="btn btn-light btn-sm" data-edit="' + x.id + '">' + I('edit', 'sm') + ' Edit</button> <button class="btn btn-ghost btn-sm" data-pw="' + x.id + '" title="Reset password">' + I('key', 'sm') + '</button></td></tr>';
    }).join('') + '</tbody>';
    App.$$('[data-edit]').forEach(function (b) { b.onclick = function () { edit(DB.user(b.dataset.edit)); }; });
    App.$$('[data-pw]').forEach(function (b) { b.onclick = function () { var x = DB.user(b.dataset.pw); App.confirm({ title: 'Reset password?', message: 'A new temporary password will be set for <b>' + esc(x.name) + '</b>. In this demo it becomes <b>demo123</b>.', okText: 'Reset password' }).then(function (ok) { if (ok) { x.password = 'demo123'; DB.save(); DB.log(me.id, 'update', 'User', 'Reset password for ' + x.name); App.toast('Password reset for <b>' + esc(x.name) + '</b>.', 'ok'); } }); }; });
  }

  function edit(x) {
    var isNew = !x; x = x || { name: '', email: '', phone: '', role: 'operator', locationIds: [], active: true };
    var m = App.modal({ title: isNew ? 'Add user' : 'Edit ' + x.name, icon: 'user', wide: true,
      body: '<div class="form-grid"><div class="field"><label>Full name <span class="req">*</span></label><input class="input" id="uName" value="' + esc(x.name) + '"><div class="err"></div></div>' +
        '<div class="field"><label>Email (for sign in) <span class="req">*</span></label><input class="input" id="uEmail" type="email" value="' + esc(x.email) + '"><div class="err"></div></div>' +
        '<div class="field"><label>Phone</label><input class="input" id="uPhone" value="' + esc(x.phone || '') + '" inputmode="tel"></div>' +
        (isNew ? '<div class="field"><label>Password <span class="req">*</span></label><input class="input" id="uPw" type="text" value="demo123"><div class="hint">At least 6 characters. User can change it later.</div><div class="err"></div></div>' : '<div></div>') +
        '<div class="field full"><label>Role</label><div class="radio-cards" id="uRoles">' + Object.keys(ROLES).map(function (r) { return '<label class="radio-card ' + (x.role === r ? 'on' : '') + '"><input type="radio" name="ur" value="' + r + '" ' + (x.role === r ? 'checked' : '') + '><strong><span class="role-dot" style="background:' + ROLES[r].c + '"></span>' + App.roleName(r) + '</strong><span>' + ROLES[r].d + '</span></label>'; }).join('') + '</div></div>' +
        '<div class="field full" id="uLocWrap"><label>Locations this user can see <span class="req">*</span></label><div class="btn-row" id="uLocs">' + DB.all('locations').map(function (l) { return '<label class="check chip" style="padding:8px 12px"><input type="checkbox" value="' + l.id + '" ' + (x.locationIds.indexOf(l.id) >= 0 ? 'checked' : '') + '> ' + esc(l.name) + '</label>'; }).join('') + '</div><div class="err"></div></div>' +
        '<label class="check full" style="justify-content:space-between;align-items:center"><span><b>Account active</b><br><span class="muted small">Switch off to stop this user signing in (records are kept).</span></span><span class="switch"><input type="checkbox" id="uAct" ' + (x.active ? 'checked' : '') + (x.id === me.id ? ' disabled' : '') + '><span></span></span></label></div>',
      foot: '<button class="btn btn-light" data-close>Cancel</button><button class="btn btn-primary" id="uSave">' + I('check') + ' Save user</button>' });
    var el = m.el;
    function sync() { var r = el.querySelector('input[name=ur]:checked').value; App.$$('#uRoles .radio-card', el).forEach(function (c) { c.classList.toggle('on', c.querySelector('input').checked); }); el.querySelector('#uLocWrap').style.display = r === 'admin' ? 'none' : ''; }
    App.$$('input[name=ur]', el).forEach(function (r) { r.onchange = sync; }); sync();
    el.querySelector('#uSave').onclick = function () {
      var n = el.querySelector('#uName'), e = el.querySelector('#uEmail'), pw = el.querySelector('#uPw'), ok = true;
      var role = el.querySelector('input[name=ur]:checked').value, locs = App.$$('#uLocs input:checked', el).map(function (c) { return Number(c.value); });
      if (!n.value.trim()) { App.setErr(n, 'Enter the name.'); ok = false; }
      if (!/^[^\s@]+@[^\s@]+$/.test(e.value.trim())) { App.setErr(e, 'Enter a valid email.'); ok = false; }
      else if (DB.all('users').some(function (y) { return y.email.toLowerCase() === e.value.trim().toLowerCase() && y.id !== x.id; })) { App.setErr(e, 'This email is already used.'); ok = false; }
      if (pw && pw.value.length < 6) { App.setErr(pw, 'At least 6 characters.'); ok = false; }
      if (role !== 'admin' && !locs.length) { App.setErr(el.querySelector('#uLocs input'), 'Choose at least one location.'); ok = false; }
      if (x.id === me.id && role !== 'admin') { App.toast('You cannot remove your own Admin role.', 'low'); ok = false; }
      if (!ok) return;
      var row = { id: x.id, name: n.value.trim(), email: e.value.trim().toLowerCase(), phone: el.querySelector('#uPhone').value.trim(), role: role, locationIds: role === 'admin' ? DB.all('locations').map(function (l) { return l.id; }) : locs, active: el.querySelector('#uAct').checked };
      if (isNew) { row.password = pw.value; row.lastLogin = null; }
      DB.upsert('users', row, me.id, 'User');
      m.close(); App.toast('User <b>' + esc(row.name) + '</b> saved.', 'ok'); render();
    };
  }
  $('#addBtn').onclick = function () { edit(null); };
  $('#q').addEventListener('input', render); $('#fRole').onchange = render;
  render();
})();
