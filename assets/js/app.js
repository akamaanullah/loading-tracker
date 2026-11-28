/* =====================================================================
   PSID Cargo Tracker - shared UI (layout, auth, toasts, modals, helpers)
   PHP later: sidebar/topbar become includes/header.php + sidebar.php,
   auth guard becomes a session check at the top of every page.
   ===================================================================== */
(function (global) {
  'use strict';
  var SKEY = 'psidtracker.session';

  /* ---------------- Icons (Lucide-style, inline SVG) ---------------- */
  var P = {
    dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    psid: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    truck: '<path d="M10 17h4V5H2v12h3"/><path d="M20 17h2v-3.34a4 4 0 0 0-1.17-2.83L19 9h-5v8h1"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    package: '<path d="M16.5 9.4 7.5 4.21"/><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.27 6.96 12 12.01l8.73-5.05M12 22.08V12"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 16v-4M12 16V8M17 16v-7"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5M12 3v12"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
    history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5M12 7v5l4 2"/>',
    settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    checkCircle: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    xCircle: '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3z"/><path d="M12 9v4M12 17h.01"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    ban: '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    chevronRight: '<path d="m9 18 6-6-6-6"/>',
    chevronLeft: '<path d="m15 18-6-6 6-6"/>',
    arrowRight: '<path d="M5 12h14M12 5l7 7-7 7"/>',
    arrowLeft: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
    printer: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6M10 14 21 3"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
    filter: '<path d="M22 3H2l8 9.46V19l4 2v-8.54z"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    scale: '<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1zM2 16l3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1z"/><path d="M7 21h10M12 3v18M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    file: '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5z"/><path d="M14 2v6h6"/>',
    sheet: '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5z"/><path d="M14 2v6h6M8 13h8M8 17h8M12 11v8"/>',
    container: '<path d="M22 7.7c0-.6-.4-1.2-.8-1.5l-6.3-3.9a1.72 1.72 0 0 0-1.7 0l-10.3 6c-.5.2-.9.8-.9 1.4v6.6c0 .5.4 1.2.8 1.5l6.3 3.9a1.72 1.72 0 0 0 1.7 0l10.3-6c.5-.3.9-1 .9-1.5Z"/><path d="M10 21.9V14L2.1 9.1M10 14l11.9-6.9M14 19.8v-8.1M18 17.5V9.4"/>',
    gauge: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
    key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>',
    home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
    more: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/><path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"/>',
    hash: '<path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18"/>',
    layers: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>'
  };
  /* fill <svg data-icon="name"> placeholders used in the HTML pages */
  function hydrateIcons(root) {
    Array.prototype.forEach.call((root || document).querySelectorAll('svg[data-icon]'), function (el) {
      if (!el.innerHTML.trim()) el.innerHTML = P[el.getAttribute('data-icon')] || P.info;
    });
  }
  function icon(name, cls) { return '<svg class="i ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (P[name] || P.info) + '</svg>'; }

  /* ---------------- Helpers ---------------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function num(n) { return Number(n || 0).toLocaleString('en-US'); }
  function qty(n, unit) { return num(n) + ' ' + (unit || ''); }
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function date(d) { if (!d) return '-'; var p = String(d).slice(0, 10).split('-'); return p[2] + '-' + p[1] + '-' + p[0]; }
  function dateNice(d) { if (!d) return '-'; var p = String(d).slice(0, 10).split('-'); return Number(p[2]) + ' ' + MON[Number(p[1]) - 1] + ' ' + p[0]; }
  function time(ts) { var d = new Date(ts); var h = d.getHours(), m = d.getMinutes(); return (h % 12 || 12) + ':' + (m < 10 ? '0' : '') + m + (h < 12 ? ' AM' : ' PM'); }
  function dateTime(ts) { if (!ts) return '-'; var d = new Date(ts); return dateNice(DB.iso(d)) + ', ' + time(ts); }
  function ago(ts) {
    var s = (Date.now() - new Date(ts).getTime()) / 1000;
    if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago';
    if (s < 86400) return Math.floor(s / 3600) + ' hr ago'; if (s < 172800) return 'yesterday';
    return Math.floor(s / 86400) + ' days ago';
  }
  function param(k) { return new URLSearchParams(location.search).get(k); }
  function initials(n) { return String(n || '?').split(' ').map(function (w) { return w[0]; }).slice(0, 2).join('').toUpperCase(); }

  /* ---------------- Session / auth ---------------- */
  function session() { try { return JSON.parse(localStorage.getItem(SKEY)) || null; } catch (e) { return null; } }
  function setSession(s) { localStorage.setItem(SKEY, JSON.stringify(s)); }
  function currentUser() { var s = session(); return s ? DB.user(s.userId) : null; }
  function login(email, pw) {
    email = String(email || '').trim().toLowerCase();
    var u = DB.all('users').filter(function (x) { return x.email.toLowerCase() === email; })[0];
    if (!u) return { ok: false, field: 'email', msg: 'No account with this email.' };
    if (!u.active) return { ok: false, field: 'email', msg: 'This account is switched off. Ask the admin.' };
    if (u.password !== pw) return { ok: false, field: 'password', msg: 'Wrong password. Try again.' };
    u.lastLogin = new Date().toISOString(); DB.save();
    setSession({ userId: u.id, locationId: 'all' });
    DB.log(u.id, 'login', 'User', u.name + ' signed in');
    return { ok: true, user: u };
  }
  function logout() { var u = currentUser(); if (u) DB.log(u.id, 'logout', 'User', u.name + ' signed out'); localStorage.removeItem(SKEY); location.href = 'index.html'; }

  /* Permissions per role */
  var PERMS = {
    admin: ['psid.create', 'psid.edit', 'loading.create', 'loading.cancel', 'customs.mark', 'vehicle.edit', 'master.edit', 'users.edit', 'import', 'audit', 'settings', 'export'],
    operator: ['psid.create', 'loading.create', 'customs.mark', 'vehicle.edit', 'export'],
    viewer: ['export']
  };
  function can(perm) { var u = currentUser(); return !!u && PERMS[u.role].indexOf(perm) >= 0; }

  /* Locations the user may see, and the current switcher value */
  function myLocations() {
    var u = currentUser(); if (!u) return [];
    return DB.all('locations').filter(function (l) { return l.active && (u.role === 'admin' || u.locationIds.indexOf(l.id) >= 0); });
  }
  function currentLoc() { var s = session(); return s ? s.locationId : 'all'; }
  function inScope(locationId) {
    var cur = currentLoc();
    if (cur !== 'all') return Number(locationId) === Number(cur);
    return myLocations().some(function (l) { return l.id === Number(locationId); });
  }
  function scoped(rows, key) { key = key || 'locationId'; return rows.filter(function (r) { return inScope(r[key]); }); }

  /* ---------------- Status helpers ---------------- */
  var STATE = {
    ok: { label: 'Balance OK', cls: 'b-ok' },
    low: { label: 'Low balance', cls: 'b-low' },
    finished: { label: 'Finished', cls: 'b-bad' }
  };
  var CUSTOMS = {
    paid: { label: 'Customs paid', short: 'Paid', cls: 'b-ok' },
    not_paid: { label: 'Not paid', short: 'Not paid', cls: 'b-bad' },
    pending: { label: 'Not verified', short: 'Not verified', cls: 'b-pend' }
  };
  function stateBadge(psidId) { var s = STATE[DB.balanceState(psidId)]; return '<span class="badge ' + s.cls + '">' + s.label + '</span>'; }
  function customsBadge(st, short) { var c = CUSTOMS[st] || CUSTOMS.pending; return '<span class="badge ' + c.cls + '">' + (short ? c.short : c.label) + '</span>'; }
  function progressBar(psidId, big) {
    var p = DB.psid(psidId), loaded = DB.loadedQty(psidId), pct = p.paidQty ? Math.min(100, loaded / p.paidQty * 100) : 0;
    return '<div class="progress ' + DB.balanceState(psidId) + (big ? ' lg' : '') + '" role="progressbar" aria-valuenow="' + Math.round(pct) + '" aria-valuemin="0" aria-valuemax="100"><span style="width:' + pct.toFixed(1) + '%"></span></div>';
  }
  function psidLink(p) { return '<a class="mono bold" href="psid-detail.html?id=' + p.id + '">' + esc(p.number) + '</a>'; }

  /* ---------------- Toasts ---------------- */
  function toast(msg, type, title) {
    var box = $('.toasts'); if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    var ic = { ok: 'checkCircle', bad: 'xCircle', low: 'alert' }[type] || 'info';
    var t = document.createElement('div'); t.className = 'toast ' + (type || '');
    t.innerHTML = icon(ic, 't-ic') + '<div class="t-body">' + (title ? '<div class="t-title">' + esc(title) + '</div>' : '') + '<div>' + msg + '</div></div><button class="t-x" aria-label="Close">' + icon('x', 'sm') + '</button>';
    box.appendChild(t);
    while (box.children.length > 3) box.removeChild(box.firstChild);
    var kill = function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 250); };
    t.querySelector('.t-x').onclick = kill; setTimeout(kill, type === 'bad' ? 6500 : 4200);
  }
  /* Flash toast that survives a page change */
  function flash(msg, type, title) { sessionStorage.setItem('psid.flash', JSON.stringify({ msg: msg, type: type, title: title })); }
  function showFlash() { var f = sessionStorage.getItem('psid.flash'); if (f) { sessionStorage.removeItem('psid.flash'); f = JSON.parse(f); toast(f.msg, f.type, f.title); } }

  /* ---------------- Modals ---------------- */
  function modal(opts) {
    var back = document.createElement('div'); back.className = 'modal-back';
    var tones = { bad: ['ic-bad', 'ban'], low: ['ic-low', 'alert'], ok: ['ic-ok', 'checkCircle'] };
    var head = opts.tone && tones[opts.tone] ? '<div class="big-ic ' + tones[opts.tone][0] + '">' + icon(opts.icon || tones[opts.tone][1], 'lg') + '</div>' : (opts.icon ? icon(opts.icon, 'lg') : '');
    back.innerHTML = '<div class="modal ' + (opts.wide ? 'wide ' : '') + (opts.tone ? 'tone-' + opts.tone : '') + '" role="dialog" aria-modal="true">' +
      '<div class="modal-head">' + head + '<h3>' + esc(opts.title || '') + '</h3><button class="icon-btn" data-close aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-body">' + (opts.body || '') + '</div>' +
      (opts.foot !== false ? '<div class="modal-foot">' + (opts.foot || '<button class="btn btn-light" data-close>Close</button>') + '</div>' : '') + '</div>';
    document.body.appendChild(back);
    var api = {
      el: back,
      close: function () { back.remove(); document.removeEventListener('keydown', onKey); if (opts.onClose) opts.onClose(); }
    };
    function onKey(e) { if (e.key === 'Escape') api.close(); }
    document.addEventListener('keydown', onKey);
    back.addEventListener('click', function (e) { if (e.target === back || e.target.closest('[data-close]')) api.close(); });
    var f = back.querySelector('.modal-body input, .modal-body select, .modal-body textarea'); if (f) setTimeout(function () { f.focus(); }, 50);
    if (opts.onOpen) opts.onOpen(back, api);
    return api;
  }
  function confirmBox(o) {
    return new Promise(function (resolve) {
      var done = false;
      var m = modal({
        title: o.title, tone: o.tone || (o.danger ? 'bad' : null), icon: o.icon,
        body: '<div style="font-size:15px">' + o.message + '</div>' + (o.reason ? '<div class="field mt"><label>' + esc(o.reason) + ' <span class="req">*</span></label><textarea class="input" id="cfReason" placeholder="Write the reason..."></textarea><div class="err">' + icon('alert', 'sm') + 'Reason is required.</div></div>' : ''),
        foot: '<button class="btn btn-light" data-close>' + esc(o.cancelText || 'Cancel') + '</button><button class="btn ' + (o.danger ? 'btn-bad' : (o.okClass || 'btn-primary')) + '" data-ok>' + esc(o.okText || 'Yes, continue') + '</button>',
        onClose: function () { if (!done) resolve(false); }
      });
      m.el.querySelector('[data-ok]').onclick = function () {
        if (o.reason) {
          var r = m.el.querySelector('#cfReason'); if (!r.value.trim()) { r.parentNode.classList.add('invalid'); r.focus(); return; }
          done = true; m.close(); resolve(r.value.trim()); return;
        }
        done = true; m.close(); resolve(true);
      };
    });
  }

  /* ---------------- Form validation helpers ---------------- */
  function setErr(input, msg) {
    var f = input.closest('.field'); if (!f) return;
    var e = f.querySelector('.err'); if (!e) { e = document.createElement('div'); e.className = 'err'; f.appendChild(e); }
    if (msg) { e.innerHTML = icon('alert', 'sm') + '<span>' + msg + '</span>'; f.classList.add('invalid'); f.classList.remove('valid'); }
    else { f.classList.remove('invalid'); }
  }
  function clearErrs(form) { $$('.field.invalid', form).forEach(function (f) { f.classList.remove('invalid'); }); }

  /* ---------------- CSV export ---------------- */
  function downloadCSV(name, rows) {
    var csv = rows.map(function (r) { return r.map(function (c) { c = String(c == null ? '' : c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\r\n');
    var blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    toast('File <b>' + esc(name) + '</b> downloaded. It opens in Excel.', 'ok', 'Exported');
  }

  /* Excel-style register rows for a list of loadings */
  function registerRows(list) {
    var rows = [['S. No.', 'Date', 'Veh Regn No.', 'Make & Type', 'Load / Item / Cargo', 'A/U', 'Qty', 'PSID No.', 'Customs Paid?', 'PSID Check', 'Location', 'Bilty No.', 'Remarks', 'Status']];
    list.forEach(function (l, i) {
      var p = DB.psid(l.psidId), it = DB.item(l.itemId);
      rows.push([i + 1, date(l.date), l.vehicleRegNo, l.makeType, it.name, it.unit, l.qty, "'" + p.number, p.customsStatus === 'paid' ? 'Yes' : p.customsStatus === 'not_paid' ? 'No' : 'Not verified', p.customsStatus === 'paid' ? 'OK' : '-', DB.location(l.locationId).name, l.biltyNo || '', l.remarks || '', l.status === 'active' ? 'Active' : 'Cancelled']);
    });
    return rows;
  }

  /* ---------------- Simple pager ---------------- */
  function paginate(list, page, size) { var pages = Math.max(1, Math.ceil(list.length / size)); page = Math.min(Math.max(1, page), pages); return { rows: list.slice((page - 1) * size, page * size), page: page, pages: pages, total: list.length, from: list.length ? (page - 1) * size + 1 : 0, to: Math.min(page * size, list.length) }; }
  function pagerHTML(pg) {
    return '<div>Showing <b>' + pg.from + '-' + pg.to + '</b> of <b>' + pg.total + '</b></div><div class="btn-row"><button class="btn btn-light btn-sm" data-pg="' + (pg.page - 1) + '" ' + (pg.page <= 1 ? 'disabled' : '') + '>' + icon('chevronLeft', 'sm') + ' Prev</button><span class="chip">Page ' + pg.page + ' / ' + pg.pages + '</span><button class="btn btn-light btn-sm" data-pg="' + (pg.page + 1) + '" ' + (pg.page >= pg.pages ? 'disabled' : '') + '>Next ' + icon('chevronRight', 'sm') + '</button></div>';
  }

  function emptyState(ic, title, text, btn) {
    return '<div class="empty"><div class="e-ic">' + icon(ic) + '</div><h4>' + esc(title) + '</h4><p>' + text + '</p>' + (btn || '') + '</div>';
  }

  /* Read an image file -> small dataURL (for screenshots in demo) */
  function readImage(file, maxW) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type)) { reject(new Error('Please choose an image file (JPG or PNG).')); return; }
      var r = new FileReader();
      r.onload = function () {
        var img = new Image();
        img.onload = function () {
          var w = Math.min(maxW || 900, img.width), h = Math.round(img.height * w / img.width);
          var c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h);
          resolve(c.toDataURL('image/jpeg', .72));
        };
        img.onerror = function () { reject(new Error('Could not read this image.')); };
        img.src = r.result;
      };
      r.readAsDataURL(file);
    });
  }
  function viewImage(src, title) { modal({ title: title || 'Screenshot', wide: true, body: '<img src="' + src + '" alt="" style="width:100%;border-radius:10px">' }); }


  /* Mark customs Paid / Not paid with optional screenshot + note (used on PSID page & Customs Check) */
  function markCustoms(p, status, done) {
    var it = DB.item(p.itemId), isPaid = status === 'paid', shot = p.screenshot || null;
    var m = modal({
      title: isPaid ? 'Mark customs as PAID' : 'Mark customs as NOT PAID', tone: isPaid ? 'ok' : 'bad', icon: isPaid ? 'checkCircle' : 'xCircle',
      body: '<p>PSID <b class="mono">' + esc(p.number) + '</b> · ' + esc(it.name) + ' · ' + qty(p.paidQty, it.unit) + '</p>' +
        (isPaid ? '' : '<div class="alert alert-bad mt-sm">' + icon('alert') + '<div>New loadings on this PSID will be <b>blocked</b> until it is marked Paid.</div></div>') +
        '<div class="field mt"><label>Screenshot of the customs page <span class="muted">(optional)</span></label>' +
        '<label class="dropzone" style="display:block;padding:18px" id="mcDrop"><input type="file" accept="image/*" id="mcFile" class="hidden">' + icon('image', 'lg') + '<div class="bold mt-sm">Tap to attach screenshot</div><div class="xs muted">JPG or PNG</div></label>' +
        '<div id="mcPrev" class="mt-sm"></div><div class="err"></div></div>' +
        '<div class="field mt"><label for="mcNote">Note <span class="muted">(optional)</span></label><input class="input" id="mcNote" placeholder="e.g. Checked on PSW, amount matches"></div>' +
        '<p class="xs muted mt">Saved with your name (' + esc(currentUser().name) + ') and the current time.</p>',
      foot: '<button class="btn btn-light" data-close>Cancel</button><button class="btn ' + (isPaid ? 'btn-ok' : 'btn-bad') + '" id="mcSave">' + icon(isPaid ? 'check' : 'x') + (isPaid ? ' Yes, mark Paid' : ' Yes, mark Not paid') + '</button>'
    });
    var el = m.el;
    function prev() { el.querySelector('#mcPrev').innerHTML = shot ? '<div style="display:flex;gap:10px;align-items:center"><img src="' + shot + '" class="shot-thumb" alt="Screenshot"><span class="small bold text-ok">Screenshot attached</span><button class="btn btn-ghost btn-sm" id="mcRm" type="button">Remove</button></div>' : ''; var rm = el.querySelector('#mcRm'); if (rm) rm.onclick = function () { shot = null; prev(); }; }
    prev();
    el.querySelector('#mcFile').onchange = function () {
      var f = this.files[0], input = this;
      readImage(f, 900).then(function (d) { shot = d; setErr(input, ''); prev(); }).catch(function (er) { setErr(input, er.message); });
    };
    el.querySelector('#mcSave').onclick = function () {
      DB.setCustoms(p.id, status, currentUser().id, { screenshot: shot, note: el.querySelector('#mcNote').value.trim() });
      m.close();
      toast('PSID <b>' + esc(p.number) + '</b> marked <b>' + (isPaid ? 'PAID' : 'NOT PAID') + '</b>.', isPaid ? 'ok' : 'bad', 'Customs updated');
      if (done) done();
    };
  }


  /* Loading entry details + Admin cancel (used on register & PSID page) */
  function loadingDetail(l, done) {
    var p = DB.psid(l.psidId), it = DB.item(l.itemId), by = DB.user(l.createdBy) || { name: '-' };
    var body = (l.status === 'cancelled' ? '<div class="alert alert-bad mb">' + icon('ban') + '<div><strong>Cancelled</strong>' + esc(l.cancelReason || '') + ' · by ' + esc((DB.user(l.cancelledBy) || {}).name || '-') + ', ' + dateTime(l.cancelledAt) + '</div></div>' : '') +
      '<dl class="kv"><dt>Vehicle</dt><dd>' + esc(l.vehicleRegNo) + ' · ' + esc(l.makeType) + '</dd><dt>Date</dt><dd>' + dateNice(l.date) + '</dd><dt>Item</dt><dd>' + esc(it.name) + '</dd><dt>Quantity</dt><dd class="num">' + qty(l.qty, it.unit) + '</dd>' +
      '<dt>PSID</dt><dd>' + psidLink(p) + ' ' + customsBadge(p.customsStatus, true) + '</dd><dt>Location</dt><dd>' + esc(DB.location(l.locationId).name) + '</dd><dt>Bilty no.</dt><dd>' + esc(l.biltyNo || '-') + '</dd><dt>Remarks</dt><dd>' + esc(l.remarks || '-') + '</dd>' +
      '<dt>Entered by</dt><dd>' + esc(by.name) + ' · ' + dateTime(l.createdAt) + '</dd></dl>';
    var canCancel = l.status === 'active' && can('loading.cancel');
    var m = modal({
      title: 'Loading entry #' + l.id, icon: 'truck', body: body,
      foot: (canCancel ? '<button class="btn btn-bad" id="ldCancel">' + icon('ban') + ' Cancel this entry</button>' : '') + '<a class="btn btn-light" href="psid-detail.html?id=' + p.id + '">Open PSID ledger</a><button class="btn btn-dark" data-close>Close</button>'
    });
    var b = m.el.querySelector('#ldCancel');
    if (b) b.onclick = function () {
      m.close();
      confirmBox({ title: 'Cancel this loading?', danger: true, message: 'Entry <b>' + esc(l.vehicleRegNo) + '</b> · ' + qty(l.qty, it.unit) + ' will be cancelled and <b>' + qty(l.qty, it.unit) + '</b> will go back to the PSID balance. This is recorded in the audit log.', reason: 'Reason for cancelling', okText: 'Cancel entry' })
        .then(function (reason) { if (!reason) return; DB.cancelLoading(l.id, reason, currentUser().id); toast('Entry cancelled. PSID balance is now <b>' + qty(DB.balance(p.id), it.unit) + '</b>.', 'ok', 'Cancelled'); if (done) done(); });
    };
  }

  /* ---------------- Layout (sidebar + topbar + bottom nav) ---------------- */
  var NAV = [
    { label: 'Overview', items: [
      { page: 'dashboard', href: 'dashboard.html', icon: 'dashboard', text: 'Dashboard', roles: 'admin,operator,viewer' }
    ] },
    { label: 'Daily work', items: [
      { page: 'loading-new', href: 'loading-new.html', icon: 'truck', text: 'New Loading', roles: 'admin,operator' },
      { page: 'loading-list', href: 'loading-list.html', icon: 'list', text: 'Loading Register', roles: 'admin,operator,viewer' },
      { page: 'psid-list', href: 'psid-list.html', icon: 'psid', text: 'PSID Ledger', roles: 'admin,operator,viewer' },
      { page: 'customs-check', href: 'customs-check.html', icon: 'shield', text: 'Customs Check', roles: 'admin,operator', count: 'customs' }
    ] },
    { label: 'Records', items: [
      { page: 'vehicles', href: 'vehicles.html', icon: 'container', text: 'Vehicles', roles: 'admin,operator' },
      { page: 'reports', href: 'reports.html', icon: 'chart', text: 'Reports', roles: 'admin,operator,viewer' }
    ] },
    { label: 'Administration', items: [
      { page: 'items', href: 'items.html', icon: 'package', text: 'Items & Units', roles: 'admin' },
      { page: 'locations', href: 'locations.html', icon: 'pin', text: 'Locations', roles: 'admin' },
      { page: 'users', href: 'users.html', icon: 'users', text: 'Users & Roles', roles: 'admin' },
      { page: 'import', href: 'import.html', icon: 'upload', text: 'Import Excel', roles: 'admin' },
      { page: 'audit-log', href: 'audit-log.html', icon: 'history', text: 'Audit Log', roles: 'admin' },
      { page: 'settings', href: 'settings.html', icon: 'settings', text: 'Settings', roles: 'admin' }
    ] }
  ];
  // pages that are allowed but not in the menu
  var EXTRA = { 'psid-new': 'admin,operator', 'psid-detail': 'admin,operator,viewer', 'profile': 'admin,operator,viewer' };

  function allowed(page, role) {
    var r = EXTRA[page];
    NAV.forEach(function (g) { g.items.forEach(function (it) { if (it.page === page) r = it.roles; }); });
    return !r || r.split(',').indexOf(role) >= 0;
  }
  function customsCount() { return scoped(DB.all('psids')).filter(function (p) { return p.customsStatus === 'pending'; }).length; }

  function renderLayout(cfg) {
    var u = currentUser();
    var activePage = cfg.nav || cfg.page;
    var side = '<aside class="sidebar" id="sidebar"><div class="side-brand"><div class="brand-mark">' + icon('truck') + '</div><div><div class="brand-name">PSID Cargo<br>Tracker</div></div></div><nav class="side-nav">';
    NAV.forEach(function (g) {
      var items = g.items.filter(function (it) { return it.roles.split(',').indexOf(u.role) >= 0; });
      if (!items.length) return;
      side += '<div class="nav-label">' + g.label + '</div>';
      items.forEach(function (it) {
        var c = it.count === 'customs' ? customsCount() : 0;
        side += '<a class="nav-link' + (it.page === activePage ? ' active' : '') + '" href="' + it.href + '">' + icon(it.icon) + '<span>' + it.text + '</span>' + (c ? '<span class="count" title="Waiting for verification">' + c + '</span>' : '') + '</a>';
      });
    });
    side += '</nav><div class="side-foot"><span class="role-pill">' + icon('shield', 'sm') + ' ' + roleName(u.role) + '</span><div style="margin-top:8px">Demo version · data saved in this browser</div></div></aside><div class="scrim" id="scrim"></div>';

    var locs = myLocations();
    var shortLbl = innerWidth < 640;
    var locOpts = (locs.length > 1 ? '<option value="all">' + (shortLbl ? 'All' : 'All locations') + '</option>' : '') + locs.map(function (l) { return '<option value="' + l.id + '">' + esc(shortLbl ? l.code : l.name) + '</option>'; }).join('');
    var crumbs = '<a href="dashboard.html">Home</a>' + (cfg.crumbs || []).map(function (c) { return ' / ' + (c[1] ? '<a href="' + c[1] + '">' + esc(c[0]) + '</a>' : esc(c[0])); }).join('');
    var top = '<header class="topbar">' +
      '<button class="icon-btn only-mobile" id="navToggle" aria-label="Open menu">' + icon('menu') + '</button>' +
      '<div class="top-title"><div class="crumbs">' + crumbs + '</div><h1 class="page-title">' + esc(cfg.title) + '</h1></div>' +
      '<div class="top-search" id="topSearch">' + icon('search') + '<input type="search" id="globalSearch" placeholder="Search PSID, vehicle no., item..." autocomplete="off" aria-label="Search"><div class="search-results hidden" id="searchResults"></div></div>' +
      '<div class="top-actions">' +
      '<button class="icon-btn only-mobile" id="searchToggle" aria-label="Search" style="margin-left:auto">' + icon('search') + '</button>' +
      '<label class="loc-switch" title="Choose location">' + icon('pin') + '<select id="locSwitch" aria-label="Location">' + locOpts + '</select></label>' +
      (can('loading.create') && cfg.page !== 'loading-new' ? '<a class="btn btn-primary hide-mobile" href="loading-new.html">' + icon('plus') + ' New Loading</a>' : '') +
      '<div class="user-chip" id="userChip" tabindex="0"><div class="avatar">' + initials(u.name) + '</div><div class="u-txt"><div class="u-name">' + esc(u.name) + '</div><div class="u-role">' + roleName(u.role) + '</div></div>' + icon('chevronDown', 'sm hide-mobile') +
      '<div class="menu hidden" id="userMenu"><a href="profile.html">' + icon('user') + ' My profile</a>' + (can('settings') ? '<a href="settings.html">' + icon('settings') + ' Settings</a>' : '') + '<button id="resetDemo">' + icon('refresh') + ' Reset demo data</button><hr><button id="logoutBtn" style="color:var(--bad)">' + icon('logout') + ' Sign out</button></div></div>' +
      '</div></header>';

    var bn = '<nav class="bottom-nav" aria-label="Quick menu">' +
      '<a href="dashboard.html" class="' + (activePage === 'dashboard' ? 'on' : '') + '">' + icon('home') + 'Home</a>' +
      '<a href="psid-list.html" class="' + (activePage === 'psid-list' ? 'on' : '') + '">' + icon('psid') + 'PSIDs</a>' +
      (can('loading.create') ? '<a href="loading-new.html" class="fab-wrap"><span class="fab">' + icon('plus', 'lg') + '</span>Loading</a>' : '<a href="loading-list.html" class="' + (activePage === 'loading-list' ? 'on' : '') + '">' + icon('list') + 'Register</a>') +
      (can('customs.mark') ? '<a href="customs-check.html" class="' + (activePage === 'customs-check' ? 'on' : '') + '">' + icon('shield') + 'Customs</a>' : '<a href="reports.html" class="' + (activePage === 'reports' ? 'on' : '') + '">' + icon('chart') + 'Reports</a>') +
      '<button id="bnMenu">' + icon('menu') + 'Menu</button></nav>';

    var shell = $('#appShell');
    var main = $('main.main', shell);
    shell.insertAdjacentHTML('afterbegin', side);
    main.insertAdjacentHTML('afterbegin', top);
    main.insertAdjacentHTML('beforeend', '<footer class="app-foot">PSID Cargo Tracker · Demo UI · Built by Amaanullah (amaanullah.com)</footer>');
    document.body.insertAdjacentHTML('beforeend', bn);
    document.title = cfg.title + ' · PSID Cargo Tracker';

    // events
    var ls = $('#locSwitch'); ls.value = String(currentLoc());
    if (!ls.value && ls.options.length) { ls.selectedIndex = 0; var s0 = session(); s0.locationId = ls.value === 'all' ? 'all' : Number(ls.value); setSession(s0); }
    ls.onchange = function () { var s = session(); s.locationId = ls.value === 'all' ? 'all' : Number(ls.value); setSession(s); toast('Showing data for <b>' + esc(ls.options[ls.selectedIndex].text) + '</b>', 'info'); if (global.Page && Page.refresh) Page.refresh(); else location.reload(); };
    var openNav = function () { document.body.classList.add('nav-open'); }, closeNav = function () { document.body.classList.remove('nav-open'); };
    $('#navToggle').onclick = openNav; $('#bnMenu').onclick = openNav; $('#scrim').onclick = closeNav;
    var chip = $('#userChip'), menu = $('#userMenu');
    chip.onclick = function (e) { if (e.target.closest('#userMenu')) return; menu.classList.toggle('hidden'); };
    document.addEventListener('click', function (e) { if (!e.target.closest('#userChip')) menu.classList.add('hidden'); if (!e.target.closest('#topSearch') && !e.target.closest('#searchToggle')) { $('#searchResults').classList.add('hidden'); document.body.classList.remove('search-open'); } });
    $('#logoutBtn').onclick = function () { confirmBox({ title: 'Sign out?', message: 'You will go back to the sign-in page.', okText: 'Sign out', okClass: 'btn-dark' }).then(function (ok) { if (ok) logout(); }); };
    $('#resetDemo').onclick = function () { confirmBox({ title: 'Reset demo data?', message: 'All changes you made in this demo will be removed and the sample data will come back.', okText: 'Reset data', danger: true }).then(function (ok) { if (ok) { var uid = currentUser().id; DB.reset(); flash('Demo data has been reset.', 'ok'); setSession({ userId: uid, locationId: 'all' }); location.reload(); } }); };
    $('#searchToggle').onclick = function () { document.body.classList.add('search-open'); setTimeout(function () { $('#globalSearch').focus(); }, 30); };
    initSearch();
  }
  function roleName(r) { return { admin: 'Admin', operator: 'Operator', viewer: 'Viewer' }[r] || r; }

  /* Global search: PSIDs, vehicles, loadings */
  function initSearch() {
    var inp = $('#globalSearch'), box = $('#searchResults'), focusIdx = -1;
    function run() {
      var q = inp.value.trim().toLowerCase(); if (q.length < 2) { box.classList.add('hidden'); return; }
      var qd = q.replace(/[\s-]/g, '');
      var ps = scoped(DB.all('psids')).filter(function (p) { var it = DB.item(p.itemId); return p.number.indexOf(qd) >= 0 || it.name.toLowerCase().indexOf(q) >= 0 || (p.party || '').toLowerCase().indexOf(q) >= 0 || (p.gdNo || '').toLowerCase().indexOf(q) >= 0; }).slice(0, 6);
      var vs = DB.all('vehicles').filter(function (v) { return v.regNo.toLowerCase().replace(/-/g, '').indexOf(qd) >= 0 || (v.driver || '').toLowerCase().indexOf(q) >= 0; }).slice(0, 5);
      var html = '';
      if (ps.length) { html += '<div class="sr-group">PSIDs</div>' + ps.map(function (p) { var it = DB.item(p.itemId); return '<a class="sr-item" href="psid-detail.html?id=' + p.id + '">' + icon('psid') + '<div class="grow"><div class="mono bold">' + esc(p.number) + '</div><div class="xs muted">' + esc(it.name) + ' · Balance ' + qty(DB.balance(p.id), it.unit) + '</div></div>' + stateBadge(p.id) + '</a>'; }).join(''); }
      if (vs.length) { html += '<div class="sr-group">Vehicles</div>' + vs.map(function (v) { var n = DB.all('loadings').filter(function (l) { return l.vehicleRegNo === v.regNo && l.status === 'active'; }).length; return '<a class="sr-item" href="loading-list.html?q=' + encodeURIComponent(v.regNo) + '">' + icon('truck') + '<div class="grow"><div class="bold">' + esc(v.regNo) + '</div><div class="xs muted">' + esc(v.makeType) + ' · ' + n + ' loading(s)</div></div>' + icon('chevronRight', 'sm') + '</a>'; }).join(''); }
      if (!html) html = '<div class="sr-empty">Nothing found for "<b>' + esc(inp.value) + '</b>".<br><span class="xs">Try a PSID number, vehicle number or item name.</span></div>';
      box.innerHTML = html; box.classList.remove('hidden'); focusIdx = -1;
    }
    inp.addEventListener('input', run);
    inp.addEventListener('focus', run);
    inp.addEventListener('keydown', function (e) {
      var items = $$('.sr-item', box); if (!items.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); focusIdx = (focusIdx + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; items.forEach(function (x, i) { x.classList.toggle('focus', i === focusIdx); }); }
      if (e.key === 'Enter') { e.preventDefault(); (items[focusIdx] || items[0]).click(); }
      if (e.key === 'Escape') { box.classList.add('hidden'); inp.blur(); }
    });
  }

  /* ---------------- Page boot ---------------- */
  function boot(cfg) {
    var u = currentUser();
    if (!u) { location.replace('index.html'); return false; }
    if (!allowed(cfg.page, u.role)) {
      flash('Your role (' + roleName(u.role) + ') cannot open that page.', 'low', 'No access');
      location.replace('dashboard.html'); return false;
    }
    renderLayout(cfg);
    hydrateIcons();
    showFlash();
    return true;
  }

  global.App = {
    icon: icon, esc: esc, $: $, $$: $$, num: num, qty: qty, date: date, dateNice: dateNice, time: time, dateTime: dateTime, ago: ago, param: param, initials: initials,
    session: session, setSession: setSession, user: currentUser, login: login, logout: logout, can: can, roleName: roleName,
    myLocations: myLocations, currentLoc: currentLoc, inScope: inScope, scoped: scoped,
    STATE: STATE, CUSTOMS: CUSTOMS, stateBadge: stateBadge, customsBadge: customsBadge, progressBar: progressBar, psidLink: psidLink,
    toast: toast, flash: flash, showFlash: showFlash, modal: modal, confirm: confirmBox, setErr: setErr, clearErrs: clearErrs,
    downloadCSV: downloadCSV, registerRows: registerRows, paginate: paginate, pagerHTML: pagerHTML, emptyState: emptyState,
    readImage: readImage, viewImage: viewImage, boot: boot, hydrateIcons: hydrateIcons, markCustoms: markCustoms, loadingDetail: loadingDetail
  };
})(window);
