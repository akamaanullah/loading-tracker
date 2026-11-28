/* Audit log (read only) - PHP later: audit-log.php */
(function () {
  'use strict';
  if (!App.boot({ page: 'audit-log', title: 'Audit Log', crumbs: [['Administration'], ['Audit Log']] })) return;
  var $ = App.$, I = App.icon, esc = App.esc, page = 1;
  var A = { create: ['plus', 'ic-ok', 'Added'], update: ['edit', 'ic-teal', 'Edited'], cancel: ['ban', 'ic-low', 'Cancelled'], customs: ['shield', 'ic-dark', 'Customs'], blocked: ['ban', 'ic-bad', 'Blocked'], login: ['user', 'ic-teal', 'Sign in'], logout: ['logout', 'ic-teal', 'Sign out'] };
  DB.all('users').forEach(function (x) { $('#fUser').insertAdjacentHTML('beforeend', '<option value="' + x.id + '">' + esc(x.name) + '</option>'); });
  function filtered() {
    var q = $('#q').value.trim().toLowerCase(), fu = $('#fUser').value, fa = $('#fAction').value, d = $('#dOn').value;
    return DB.all('audit').filter(function (a) {
      if (fu && a.userId !== Number(fu)) return false;
      if (fa && !(a.action === fa || (fa === 'login' && a.action === 'logout'))) return false;
      if (d && DB.iso(new Date(a.at)) !== d) return false;
      return !q || a.details.toLowerCase().indexOf(q) >= 0;
    }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
  }
  function render() {
    var all = filtered(), pg = App.paginate(all, page, 20); page = pg.page;
    if (!all.length) { $('#list').innerHTML = App.emptyState('history', 'No activity found', 'Try other filters.'); $('#pager').innerHTML = ''; return; }
    $('#list').innerHTML = pg.rows.map(function (a) {
      var m = A[a.action] || A.update, usr = DB.user(a.userId);
      return '<div class="tl-item"><div class="tl-ic ' + m[1] + '">' + I(m[0]) + '</div><div class="grow"><div style="font-weight:600">' + esc(a.details) + '</div><div class="xs muted">' + esc(usr ? usr.name : 'System') + ' · ' + App.dateTime(a.at) + ' · ' + esc(a.entity) + '</div></div><span class="badge no-dot ' + (a.action === 'blocked' ? 'b-bad' : a.action === 'cancel' ? 'b-low' : a.action === 'create' ? 'b-ok' : 'b-pend') + '">' + m[2] + '</span></div>';
    }).join('');
    $('#pager').innerHTML = App.pagerHTML(pg);
    App.$$('#pager [data-pg]').forEach(function (b) { b.onclick = function () { page = Number(b.dataset.pg); render(); }; });
  }
  ['q', 'fUser', 'fAction', 'dOn'].forEach(function (k) { $('#' + k).addEventListener('input', function () { page = 1; render(); }); });
  $('#exportBtn').onclick = function () { var rows = [['Date & time', 'User', 'Action', 'Record', 'Details']]; filtered().forEach(function (a) { rows.push([App.dateTime(a.at), (DB.user(a.userId) || {}).name || '', a.action, a.entity, a.details]); }); App.downloadCSV('audit-log-' + DB.TODAY + '.csv', rows); };
  render();
})();
