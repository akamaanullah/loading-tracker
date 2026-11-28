/* Customs verification queue (manual) - PHP later: customs-check.php, screenshot upload to /uploads */
(function () {
  'use strict';
  if (!App.boot({ page: 'customs-check', title: 'Customs Check', crumbs: [['Customs Check']] })) return;
  var $ = App.$, I = App.icon, esc = App.esc, tab = App.param('tab') || 'pending';
  var TABS = [['pending', 'To check', 'clock'], ['not_paid', 'Not paid', 'xCircle'], ['paid', 'Paid', 'checkCircle']];

  function render() {
    var base = App.scoped(DB.all('psids'));
    $('#tabs').innerHTML = TABS.map(function (t) { return '<button data-t="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + I(t[2], 'sm') + t[1] + ' <span class="c">' + base.filter(function (p) { return p.customsStatus === t[0]; }).length + '</span></button>'; }).join('');
    App.$$('#tabs button').forEach(function (b) { b.onclick = function () { tab = b.dataset.t; render(); }; });
    var q = $('#q').value.trim().toLowerCase();
    var rows = base.filter(function (p) { return p.customsStatus === tab && (!q || p.number.indexOf(q.replace(/\s/g, '')) >= 0 || (p.party || '').toLowerCase().indexOf(q) >= 0); })
      .sort(function (a, b) { return tab === 'paid' ? (a.verifiedAt < b.verifiedAt ? 1 : -1) : (a.date < b.date ? -1 : 1); });
    if (!rows.length) {
      $('#queue').innerHTML = tab === 'pending' ? App.emptyState('checkCircle', 'Nothing to check', 'All PSIDs in this location are verified. Good job!') : App.emptyState('shield', 'No PSIDs here', q ? 'Nothing matches your search.' : 'PSIDs will show here when they are marked.');
      return;
    }
    $('#queue').innerHTML = rows.map(function (p) {
      var it = DB.item(p.itemId), vb = DB.user(p.verifiedBy), n = DB.loadingsOf(p.id).length;
      return '<div class="cc" style="border-bottom:1px solid var(--line-2)" data-id="' + p.id + '">' +
        '<div style="min-width:0"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><a class="psid-no" href="psid-detail.html?id=' + p.id + '">' + esc(p.number) + '</a>' + App.customsBadge(p.customsStatus) + (p.screenshot ? '<img src="' + p.screenshot + '" class="shot-thumb" alt="Screenshot" data-shot="' + p.id + '">' : '') + '</div>' +
        '<div class="small muted mt-sm">' + esc(it.name) + ' · <b class="num" style="color:var(--ink)">' + App.qty(p.paidQty, it.unit) + '</b> · ' + esc(DB.location(p.locationId).name) + ' · ' + App.dateNice(p.date) + (p.party ? ' · ' + esc(p.party) : '') + ' · ' + n + ' truck(s) loaded</div>' +
        (vb ? '<div class="xs muted mt-sm">' + I('user', 'sm') + ' Marked by ' + esc(vb.name) + ' · ' + App.dateTime(p.verifiedAt) + (p.customsNote ? ' · “' + esc(p.customsNote) + '”' : '') + '</div>' : '') + '</div>' +
        '<div class="acts"><a class="btn btn-light" target="_blank" rel="noopener" href="' + esc(p.verifyLink || DB.settings().verifyUrl) + '" data-open="' + p.id + '">' + I('external') + ' Copy &amp; open page</a>' +
        (p.customsStatus !== 'paid' ? '<button class="btn btn-ok" data-paid="' + p.id + '">' + I('check') + ' Paid</button>' : '') +
        (p.customsStatus !== 'not_paid' ? '<button class="btn ' + (p.customsStatus === 'paid' ? 'btn-light' : 'btn-bad') + '" data-not="' + p.id + '">' + I('x') + ' Not paid</button>' : '') + '</div></div>';
    }).join('');
    App.$$('[data-open]').forEach(function (a) { a.addEventListener('click', function () { var p = DB.psid(a.dataset.open); try { navigator.clipboard.writeText(p.number); } catch (e) {} App.toast('PSID <b>' + esc(p.number) + '</b> copied. Paste it on the customs page.', 'info'); }); });
    App.$$('[data-paid]').forEach(function (b) { b.onclick = function () { App.markCustoms(DB.psid(b.dataset.paid), 'paid', render); }; });
    App.$$('[data-not]').forEach(function (b) { b.onclick = function () { App.markCustoms(DB.psid(b.dataset.not), 'not_paid', render); }; });
    App.$$('[data-shot]').forEach(function (im) { im.onclick = function () { App.viewImage(DB.psid(im.dataset.shot).screenshot); }; });
  }
  $('#q').addEventListener('input', render);
  window.Page = { refresh: render };
  render();
})();
