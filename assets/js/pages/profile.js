/* My profile - PHP later: profile.php */
(function () {
  'use strict';
  if (!App.boot({ page: 'profile', title: 'My Profile', crumbs: [['My profile']] })) return;
  var $ = App.$, I = App.icon, esc = App.esc, u = App.user();
  var locs = u.role === 'admin' ? 'All locations' : u.locationIds.map(function (id) { return (DB.location(id) || {}).name; }).join(', ');
  $('#who').innerHTML = '<div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap"><div class="avatar lg">' + App.initials(u.name) + '</div><div style="flex:1"><div class="bold" style="font-size:20px">' + esc(u.name) + '</div><div class="muted">' + esc(u.email) + (u.phone ? ' · ' + esc(u.phone) : '') + '</div></div><span class="badge b-orange no-dot">' + App.roleName(u.role) + '</span></div><dl class="kv mt"><dt>Locations</dt><dd>' + esc(locs) + '</dd><dt>Last sign in</dt><dd>' + App.dateTime(u.lastLogin) + '</dd><dt>What you can do</dt><dd>' + ({ admin: 'Everything, including users, settings, corrections and audit log.', operator: 'Add PSIDs and truck loadings, mark customs check.', viewer: 'View PSIDs, loading register and reports.' })[u.role] + '</dd></dl>';
  var mine = DB.all('audit').filter(function (a) { return a.userId === u.id; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; }).slice(0, 12);
  $('#mine').innerHTML = mine.length ? mine.map(function (a) { return '<div class="tl-item"><div class="tl-ic ic-teal">' + I(a.action === 'blocked' ? 'ban' : a.action === 'customs' ? 'shield' : a.action === 'login' ? 'user' : 'history') + '</div><div class="grow"><div style="font-weight:600;font-size:14px">' + esc(a.details) + '</div><div class="xs muted">' + App.dateTime(a.at) + '</div></div></div>'; }).join('') : App.emptyState('history', 'No activity yet', 'Your actions will show here.');
  $('#pwForm').addEventListener('submit', function (e) {
    e.preventDefault(); App.clearErrs(this); var ok = true;
    if ($('#cur').value !== u.password) { App.setErr($('#cur'), 'Current password is not correct.'); ok = false; }
    if ($('#np').value.length < 6) { App.setErr($('#np'), 'At least 6 characters.'); ok = false; }
    if ($('#np2').value !== $('#np').value) { App.setErr($('#np2'), 'Passwords do not match.'); ok = false; }
    if (!ok) return;
    u.password = $('#np').value; DB.save(); DB.log(u.id, 'update', 'User', u.name + ' changed own password');
    this.reset(); App.toast('Password updated. Use the new password next time.', 'ok', 'Done');
  });
})();
