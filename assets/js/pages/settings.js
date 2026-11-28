/* Settings - PHP later: settings.php (settings table key/value) */
(function () {
  'use strict';
  if (!App.boot({ page: 'settings', title: 'Settings', crumbs: [['Administration'], ['Settings']] })) return;
  var $ = App.$, S = DB.settings(), u = App.user();
  $('#companyName').value = S.companyName; $('#lowBalancePct').value = S.lowBalancePct; $('#verifyUrl').value = S.verifyUrl;
  $('#blockUnpaid').checked = S.blockUnpaid; $('#requireBilty').checked = S.requireBilty;
  function stats() { var d = DB.data; $('#dataStats').innerHTML = '<dt>PSIDs</dt><dd>' + d.psids.length + '</dd><dt>Loadings</dt><dd>' + d.loadings.length + '</dd><dt>Vehicles</dt><dd>' + d.vehicles.length + '</dd><dt>Audit rows</dt><dd>' + d.audit.length + '</dd><dt>Storage used</dt><dd>' + Math.round(JSON.stringify(d).length / 1024) + ' KB (browser)</dd>'; }
  stats();
  $('#setForm').addEventListener('submit', function (e) {
    e.preventDefault(); App.clearErrs(this); var ok = true, pct = Number($('#lowBalancePct').value);
    if (!$('#companyName').value.trim()) { App.setErr($('#companyName'), 'Enter the company name.'); ok = false; }
    if (!(pct >= 1 && pct <= 90)) { App.setErr($('#lowBalancePct'), 'Use a number from 1 to 90.'); ok = false; }
    if (!/^https?:\/\/\S+$/.test($('#verifyUrl').value.trim())) { App.setErr($('#verifyUrl'), 'Link must start with http:// or https://'); ok = false; }
    if (!ok) return;
    Object.assign(S, { companyName: $('#companyName').value.trim(), lowBalancePct: pct, verifyUrl: $('#verifyUrl').value.trim(), blockUnpaid: $('#blockUnpaid').checked, requireBilty: $('#requireBilty').checked });
    DB.save(); DB.log(u.id, 'update', 'Settings', 'Settings changed (low balance ' + pct + '%, block unpaid ' + (S.blockUnpaid ? 'on' : 'off') + ')');
    App.toast('Settings saved.', 'ok', 'Saved');
  });
  $('#backupBtn').onclick = function () { var b = new Blob([JSON.stringify(DB.data, null, 2)], { type: 'application/json' }); var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'psid-tracker-backup-' + DB.TODAY + '.json'; a.click(); App.toast('Backup downloaded.', 'ok'); };
  $('#resetBtn').onclick = function () { App.confirm({ title: 'Reset demo data?', danger: true, message: 'All changes made in this demo will be removed and the sample data loaded again.', okText: 'Reset data' }).then(function (ok) { if (ok) { DB.reset(); App.setSession({ userId: u.id, locationId: 'all' }); App.flash('Demo data has been reset.', 'ok'); location.reload(); } }); };
})();
