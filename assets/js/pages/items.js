/* Items & units - PHP later: items.php */
(function () {
  'use strict';
  if (!App.boot({ page: 'items', title: 'Items & Units', crumbs: [['Administration'], ['Items & Units']] })) return;
  var $ = App.$, I = App.icon, esc = App.esc, u = App.user();
  var UNITS = { kg: 'Kilogram (kg)', box: 'Box', pcs: 'Pieces (pcs)' };
  function used(it) { return DB.all('psids').filter(function (p) { return p.itemId === it.id; }).length; }

  function render() {
    var q = $('#q').value.trim().toLowerCase();
    var rows = DB.all('items').filter(function (it) { return !q || it.name.toLowerCase().indexOf(q) >= 0; });
    if (!rows.length) { $('#tbl').innerHTML = '<tbody><tr><td>' + App.emptyState('package', 'No item found', 'Add the item with its unit.') + '</td></tr></tbody>'; return; }
    $('#tbl').innerHTML = '<thead><tr><th>Item / cargo</th><th>Fixed unit</th><th class="r">PSIDs</th><th class="r">Loaded (all time)</th><th>Status</th><th></th></tr></thead><tbody>' + rows.map(function (it) {
      var n = used(it), loaded = DB.all('loadings').filter(function (l) { return l.itemId === it.id && l.status === 'active'; }).reduce(function (s, l) { return s + l.qty; }, 0);
      return '<tr><td class="card-title" data-label="Item"><b>' + esc(it.name) + '</b></td><td data-label="Unit"><span class="badge b-teal no-dot">' + esc(it.unit) + '</span> ' + (n ? '<span class="xs muted" title="Unit is locked because PSIDs use this item">' + I('lock', 'sm') + ' locked</span>' : '') + '</td><td class="r num" data-label="PSIDs">' + n + '</td><td class="r num" data-label="Loaded">' + App.qty(loaded, it.unit) + '</td><td data-label="Status">' + (it.active ? '<span class="badge b-ok">Active</span>' : '<span class="badge b-pend">Hidden</span>') + '</td><td class="r" data-label=""><button class="btn btn-light btn-sm" data-edit="' + it.id + '">' + I('edit', 'sm') + ' Edit</button></td></tr>';
    }).join('') + '</tbody>';
    App.$$('[data-edit]').forEach(function (b) { b.onclick = function () { edit(DB.item(b.dataset.edit)); }; });
  }

  function edit(it) {
    var isNew = !it; it = it || { name: '', unit: 'kg', active: true };
    var locked = !isNew && used(it) > 0;
    var m = App.modal({ title: isNew ? 'Add item' : 'Edit item', icon: 'package',
      body: '<div class="stack"><div class="field"><label>Item / cargo name <span class="req">*</span></label><input class="input" id="iName" value="' + esc(it.name) + '" placeholder="e.g. Crockery"><div class="err"></div></div>' +
        '<div class="field"><label>Fixed unit <span class="req">*</span></label><div class="radio-cards" id="iUnits">' + Object.keys(UNITS).map(function (k) { return '<label class="radio-card ' + (it.unit === k ? 'on' : '') + '" style="' + (locked && it.unit !== k ? 'opacity:.45;cursor:not-allowed' : '') + '"><input type="radio" name="iu" value="' + k + '" ' + (it.unit === k ? 'checked' : '') + (locked ? ' disabled' : '') + '><strong>' + k + '</strong><span>' + UNITS[k] + '</span></label>'; }).join('') + '</div>' +
        '<div class="hint">' + (locked ? I('lock', 'sm') + ' Unit is locked because PSIDs already use this item.' : 'All PSIDs and loadings of this item will use this unit.') + '</div></div>' +
        '<label class="check" style="justify-content:space-between;align-items:center"><span><b>Active</b><br><span class="muted small">Hidden items cannot be chosen for new PSIDs.</span></span><span class="switch"><input type="checkbox" id="iAct" ' + (it.active ? 'checked' : '') + '><span></span></span></label></div>',
      foot: '<button class="btn btn-light" data-close>Cancel</button><button class="btn btn-primary" id="iSave">' + I('check') + ' Save item</button>' });
    App.$$('input[name=iu]', m.el).forEach(function (r) { r.onchange = function () { App.$$('#iUnits .radio-card', m.el).forEach(function (c) { c.classList.toggle('on', c.querySelector('input').checked); }); }; });
    m.el.querySelector('#iSave').onclick = function () {
      var n = m.el.querySelector('#iName'), name = n.value.trim();
      if (!name) { App.setErr(n, 'Enter the item name.'); return; }
      var dup = DB.all('items').filter(function (x) { return x.name.toLowerCase() === name.toLowerCase() && x.id !== it.id; })[0];
      if (dup) { App.setErr(n, 'This item already exists.'); return; }
      DB.upsert('items', { id: it.id, name: name, unit: m.el.querySelector('input[name=iu]:checked').value, active: m.el.querySelector('#iAct').checked }, u.id, 'Item');
      m.close(); App.toast('Item <b>' + esc(name) + '</b> saved.', 'ok'); render();
    };
  }
  $('#addBtn').onclick = function () { edit(null); };
  $('#q').addEventListener('input', render);
  render();
})();
