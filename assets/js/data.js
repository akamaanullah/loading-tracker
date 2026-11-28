/* =====================================================================
   PSID Cargo Tracker - demo data layer (localStorage)
   In the PHP version every function here becomes an API/MySQL call.
   Tables: locations, items, users, vehicles, psids, loadings,
           blocked (blocked attempts), audit, settings
   ===================================================================== */
(function (global) {
  'use strict';
  var KEY = 'psidtracker.db.v1';
  var TODAY = new Date(); // demo uses the real current date

  function iso(d) {
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  }
  var clampN = 0;
  function daysAgo(n, h, min) {
    var d = new Date(TODAY.getTime());
    d.setDate(d.getDate() - n);
    if (h != null) d.setHours(h, min || 0, 0, 0);
    // never create sample records in the future (e.g. "today 12:00" when it is 10 AM)
    if (d.getTime() > TODAY.getTime()) { clampN++; d = new Date(TODAY.getTime() - clampN * 23 * 60000); }
    return d;
  }

  /* ---------------- Seed data ---------------- */
  function seed() {
    var db = {
      version: 1,
      seq: {},
      settings: {
        companyName: 'Your Company Name',
        lowBalancePct: 20,
        verifyUrl: 'https://www.psw.gov.pk/',
        blockUnpaid: true,
        requireBilty: false,
        dateFormat: 'DD-MM-YYYY'
      },
      locations: [
        { id: 1, name: 'Torkham Border', code: 'TKM', city: 'Khyber', active: true },
        { id: 2, name: 'Chaman Border', code: 'CMN', city: 'Chaman', active: true },
        { id: 3, name: 'Karachi Port (West Wharf)', code: 'KHI', city: 'Karachi', active: true },
        { id: 4, name: 'Peshawar Dry Port', code: 'PDP', city: 'Peshawar', active: true }
      ],
      items: [
        { id: 1, name: 'Cloth', unit: 'kg', active: true },
        { id: 2, name: 'Crockery', unit: 'box', active: true },
        { id: 3, name: 'Miscellaneous Items', unit: 'kg', active: true },
        { id: 4, name: 'Petroleum Bitumen (Bulk)', unit: 'kg', active: true },
        { id: 5, name: 'Tyres', unit: 'pcs', active: true },
        { id: 6, name: 'Tea', unit: 'box', active: true }
      ],
      users: [
        { id: 1, name: 'Admin User', email: 'admin@demo', password: 'demo123', role: 'admin', locationIds: [1, 2, 3, 4], active: true, phone: '+92 300 0000001', lastLogin: null },
        { id: 2, name: 'Imran Khan', email: 'operator@demo', password: 'demo123', role: 'operator', locationIds: [1, 3], active: true, phone: '+92 300 0000002', lastLogin: null },
        { id: 3, name: 'Bilal Ahmed', email: 'viewer@demo', password: 'demo123', role: 'viewer', locationIds: [1, 2, 3, 4], active: true, phone: '+92 300 0000003', lastLogin: null },
        { id: 4, name: 'Sajid Afridi', email: 'sajid@demo', password: 'demo123', role: 'operator', locationIds: [2], active: true, phone: '+92 300 0000004', lastLogin: null }
      ],
      vehicles: [
        { id: 1, regNo: 'TLY-750', makeType: 'Truck', driver: 'Gul Khan', phone: '0333-1234567' },
        { id: 2, regNo: 'KHI-1234', makeType: 'Hino, Truck', driver: 'Aslam', phone: '0300-2223344' },
        { id: 3, regNo: 'KHI-5678', makeType: 'Isuzu, Truck', driver: 'Rafiq', phone: '0321-5556677' },
        { id: 4, regNo: 'LES-4321', makeType: 'Hino, Truck', driver: 'Nadeem', phone: '0345-9988776' },
        { id: 5, regNo: 'TKR-2290', makeType: 'Trailer (22 wheeler)', driver: 'Zar Wali', phone: '0312-4455667' },
        { id: 6, regNo: 'PSH-5521', makeType: 'Hino, Truck', driver: 'Shah Faisal', phone: '0301-7788990' },
        { id: 7, regNo: 'QTA-301', makeType: 'Nissan, Truck', driver: 'Abdul Bari', phone: '0333-6677889' },
        { id: 8, regNo: 'KHI-9087', makeType: 'Oil Tanker', driver: 'Javed', phone: '0302-1122334' },
        { id: 9, regNo: 'LHR-7788', makeType: 'Mazda', driver: 'Kashif', phone: '0322-3344556' },
        { id: 10, regNo: 'BLA-889', makeType: 'Shehzore', driver: 'Hameed', phone: '0346-2233445' },
        { id: 11, regNo: 'TLR-118', makeType: 'Trailer (22 wheeler)', driver: 'Noor Agha', phone: '0313-8877665' },
        { id: 12, regNo: 'KHI-4410', makeType: 'Oil Tanker', driver: 'Saleem', phone: '0300-9090901' },
        { id: 13, regNo: 'MNS-2201', makeType: 'Hino, Truck', driver: 'Waheed', phone: '0315-4040402' },
        { id: 14, regNo: 'PSH-9032', makeType: 'Isuzu, Truck', driver: 'Ihsan', phone: '0333-7070703' }
      ],
      psids: [], loadings: [], blocked: [], audit: []
    };
    db.seq = { locations: 4, items: 6, users: 4, vehicles: 14, psids: 0, loadings: 0, blocked: 0, audit: 0 };

    function addPsid(p) {
      db.seq.psids++;
      p.id = db.seq.psids;
      p.createdBy = p.createdBy || 1;
      p.createdAt = p.createdAt || (function () { var a = p.date.split('-'); var d = new Date(+a[0], a[1] - 1, +a[2], 9, 30); if (d > TODAY) d = new Date(TODAY.getTime() - 3 * 3600000); return d.toISOString(); })();
      p.verifyLink = p.verifyLink || db.settings.verifyUrl;
      p.screenshot = p.screenshot || null;
      db.psids.push(p);
      return p;
    }
    function addLoading(psid, vehicleId, qty, dAgo, h, extra) {
      var v = db.vehicles[vehicleId - 1];
      db.seq.loadings++;
      var l = {
        id: db.seq.loadings, date: iso(daysAgo(dAgo)), vehicleRegNo: v.regNo, makeType: v.makeType,
        itemId: psid.itemId, qty: qty, psidId: psid.id, locationId: psid.locationId,
        biltyNo: 'B-' + (4100 + db.seq.loadings), remarks: '', status: 'active',
        createdBy: (extra && extra.by) || 2, createdAt: daysAgo(dAgo, h || 11, (db.seq.loadings * 7) % 60).toISOString()
      };
      db.loadings.push(l);
      return l;
    }

    var p1 = addPsid({ number: '20017160020261114', date: iso(daysAgo(9)), itemId: 4, paidQty: 600000, locationId: 3, customsStatus: 'paid', gdNo: 'KAPW-HC-88214', party: 'Al-Noor Petroleum', notes: 'Bulk bitumen for Kabul.', verifiedBy: 2, verifiedAt: daysAgo(9, 12).toISOString() });
    var p2 = addPsid({ number: '20017160020261101', date: iso(daysAgo(6)), itemId: 1, paidQty: 1000, locationId: 1, customsStatus: 'paid', gdNo: 'TKHM-HC-10233', party: 'Khyber Textiles', notes: 'DEMO: 10 trucks x 100 kg already loaded. Try adding an 11th truck.', verifiedBy: 2, verifiedAt: daysAgo(6, 10).toISOString() });
    var p3 = addPsid({ number: '20017160020261087', date: iso(daysAgo(5)), itemId: 2, paidQty: 500, locationId: 2, customsStatus: 'paid', gdNo: 'CHMN-HC-55120', party: 'Quetta Traders', notes: '', verifiedBy: 4, verifiedAt: daysAgo(5, 13).toISOString() });
    var p4 = addPsid({ number: '20017160020261122', date: iso(daysAgo(1)), itemId: 3, paidQty: 2000, locationId: 1, customsStatus: 'pending', gdNo: 'TKHM-HC-10298', party: 'Pak-Afghan Goods Co.', notes: 'Verification not done yet.' });
    var p5 = addPsid({ number: '20017160020261063', date: iso(daysAgo(12)), itemId: 1, paidQty: 5000, locationId: 3, customsStatus: 'paid', gdNo: 'KAPW-HC-87701', party: 'Karachi Fabrics', notes: '', verifiedBy: 1, verifiedAt: daysAgo(12, 15).toISOString() });
    var p6 = addPsid({ number: '20017160020261130', date: iso(daysAgo(0)), itemId: 5, paidQty: 800, locationId: 4, customsStatus: 'not_paid', gdNo: 'PDPR-HC-30019', party: 'Frontier Tyre House', notes: 'Customs page shows NOT PAID. Do not load.', verifiedBy: 1, verifiedAt: daysAgo(0, 9).toISOString() });
    var p7 = addPsid({ number: '20017160020261095', date: iso(daysAgo(4)), itemId: 1, paidQty: 3000, locationId: 2, customsStatus: 'paid', gdNo: 'CHMN-HC-55187', party: 'Chaman Cloth Market', notes: '', verifiedBy: 4, verifiedAt: daysAgo(4, 11).toISOString() });
    var p8 = addPsid({ number: '20017160020261049', date: iso(daysAgo(13)), itemId: 6, paidQty: 1200, locationId: 3, customsStatus: 'paid', gdNo: 'KAPW-HC-87310', party: 'Green Leaf Tea', notes: '', verifiedBy: 2, verifiedAt: daysAgo(13, 16).toISOString() });
    var p9 = addPsid({ number: '20017160020261127', date: iso(daysAgo(0)), itemId: 2, paidQty: 350, locationId: 1, customsStatus: 'pending', gdNo: 'TKHM-HC-10311', party: 'Jalalabad Crockery', notes: '' });

    // Bitumen: 6 tankers of 87,500 kg  => 75,000 kg left (low)
    [8, 12, 1, 8, 12, 1].forEach(function (v, i) { addLoading(p1, v, 87500, 9 - i, 9 + i); });
    // DEMO cloth 1000 kg => 10 x 100 kg (finished)
    [2, 3, 4, 6, 13, 14, 2, 3, 4, 6].forEach(function (v, i) { addLoading(p2, v, 100, i < 5 ? 5 : (i < 8 ? 3 : 1), 9 + i); });
    // Crockery 500 box => 3 x 120
    [7, 10, 7].forEach(function (v, i) { addLoading(p3, v, 120, 4 - i, 10 + i, { by: 4 }); });
    // Misc pending
    addLoading(p4, 5, 400, 0, 10);
    // Cloth 5000 kg
    [2, 3, 9, 4].forEach(function (v, i) { addLoading(p5, v, 900, 11 - i * 2, 12); });
    // Cloth Chaman
    [11, 7].forEach(function (v, i) { addLoading(p7, v, 1100, 3 - i, 14, { by: 4 }); });
    // Tea: 1150 of 1200 loaded (low)
    [9, 10, 9, 10, 9].forEach(function (v, i) { addLoading(p8, v, 230, 12 - i * 2, 15); });
    // today extra
    addLoading(p5, 13, 700, 0, 12);

    // Blocked attempts
    db.seq.blocked = 2;
    db.blocked.push({ id: 1, at: daysAgo(1, 16, 20).toISOString(), psidId: p2.id, vehicleRegNo: 'TLY-750', qty: 100, balance: 0, userId: 2, locationId: 1, reason: 'Balance finished' });
    db.blocked.push({ id: 2, at: daysAgo(0, 9, 45).toISOString(), psidId: p8.id, vehicleRegNo: 'LHR-7788', qty: 230, balance: 50, userId: 2, locationId: 3, reason: 'Quantity more than balance' });

    // Audit
    var a = [
      [13, 16, 2, 'create', 'PSID', 'Added PSID ' + p8.number + ' (Tea, 1,200 box)'],
      [12, 15, 1, 'create', 'PSID', 'Added PSID ' + p5.number + ' (Cloth, 5,000 kg)'],
      [9, 12, 2, 'customs', 'PSID', 'Marked PSID ' + p1.number + ' as PAID'],
      [6, 10, 2, 'create', 'PSID', 'Added PSID ' + p2.number + ' (Cloth, 1,000 kg)'],
      [5, 9, 1, 'create', 'User', 'Added user Sajid Afridi (Operator, Chaman Border)'],
      [1, 16, 2, 'blocked', 'Loading', 'BLOCKED: TLY-750 on PSID ' + p2.number + ' (asked 100 kg, balance 0 kg)'],
      [0, 9, 1, 'customs', 'PSID', 'Marked PSID ' + p6.number + ' as NOT PAID'],
      [0, 9, 2, 'blocked', 'Loading', 'BLOCKED: LHR-7788 on PSID ' + p8.number + ' (asked 230 box, balance 50 box)'],
      [0, 10, 2, 'create', 'Loading', 'Loading TKR-2290: 400 kg on PSID ' + p4.number]
    ];
    a.forEach(function (r) {
      db.seq.audit++;
      db.audit.push({ id: db.seq.audit, at: daysAgo(r[0], r[1], 5).toISOString(), userId: r[2], action: r[3], entity: r[4], details: r[5] });
    });
    return db;
  }

  /* ---------------- Storage ---------------- */
  var cache = null;
  function load() {
    if (cache) return cache;
    try { cache = JSON.parse(localStorage.getItem(KEY)); } catch (e) { cache = null; }
    if (!cache || cache.version !== 1) { cache = seed(); save(); }
    return cache;
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(cache)); }
  function reset() { cache = seed(); save(); }
  function nextId(table) { var d = load(); d.seq[table] = (d.seq[table] || 0) + 1; return d.seq[table]; }

  /* ---------------- Queries & business rules ---------------- */
  var DB = {
    TODAY: iso(TODAY),
    iso: iso,
    get data() { return load(); },
    save: save,
    reset: reset,
    nextId: nextId,
    all: function (t) { return load()[t]; },
    find: function (t, id) { id = Number(id); return load()[t].filter(function (r) { return r.id === id; })[0] || null; },
    settings: function () { return load().settings; },

    item: function (id) { return DB.find('items', id); },
    location: function (id) { return DB.find('locations', id); },
    user: function (id) { return DB.find('users', id); },
    psid: function (id) { return DB.find('psids', id); },
    psidByNumber: function (num) {
      num = String(num || '').replace(/\D/g, '');
      return load().psids.filter(function (p) { return p.number === num; })[0] || null;
    },
    vehicleByReg: function (reg) {
      reg = DB.normReg(reg);
      return load().vehicles.filter(function (v) { return v.regNo === reg; })[0] || null;
    },
    normReg: function (reg) {
      return String(reg || '').toUpperCase().replace(/\s+/g, '').replace(/^([A-Z]+)(\d+)$/, '$1-$2');
    },

    /** Active loadings for a PSID (cancelled entries do not count) */
    loadingsOf: function (psidId) {
      return load().loadings.filter(function (l) { return l.psidId === Number(psidId) && l.status === 'active'; })
        .sort(function (a, b) { return a.createdAt < b.createdAt ? -1 : 1; });
    },
    loadedQty: function (psidId) {
      return DB.loadingsOf(psidId).reduce(function (s, l) { return s + Number(l.qty); }, 0);
    },
    /** Balance = paid - loaded (the main rule) */
    balance: function (psidId) {
      var p = DB.psid(psidId); if (!p) return 0;
      return Math.max(0, p.paidQty - DB.loadedQty(psidId));
    },
    /** ok | low | finished  (+ customs flags kept separately) */
    balanceState: function (psidId) {
      var p = DB.psid(psidId); if (!p) return 'ok';
      var bal = DB.balance(psidId);
      if (bal <= 0) return 'finished';
      if (bal / p.paidQty * 100 <= DB.settings().lowBalancePct) return 'low';
      return 'ok';
    },
    /**
     * Check a loading BEFORE saving.
     * returns { ok, blocked, reason, balance, after, duplicate }
     */
    checkLoading: function (input) {
      var p = DB.psid(input.psidId);
      var res = { ok: true, blocked: false, reason: '', balance: 0, after: 0, duplicate: null, customs: p ? p.customsStatus : null };
      if (!p) { res.ok = false; res.reason = 'Please choose a PSID.'; return res; }
      var bal = DB.balance(p.id), qty = Number(input.qty);
      res.balance = bal; res.after = bal - qty;
      if (p.customsStatus === 'not_paid' && DB.settings().blockUnpaid) {
        res.ok = false; res.blocked = true; res.reason = 'Customs is NOT PAID on this PSID. Loading is not allowed.'; return res;
      }
      if (bal <= 0) { res.ok = false; res.blocked = true; res.reason = 'Cannot load more on this PSID. Balance left: 0 ' + DB.item(p.itemId).unit + '.'; return res; }
      if (qty > bal) { res.ok = false; res.blocked = true; res.reason = 'Only ' + bal.toLocaleString('en-US') + ' ' + DB.item(p.itemId).unit + ' is left on this PSID. You entered ' + qty.toLocaleString('en-US') + '.'; return res; }
      var reg = DB.normReg(input.vehicleRegNo);
      res.duplicate = load().loadings.filter(function (l) {
        return l.status === 'active' && l.psidId === p.id && l.vehicleRegNo === reg && l.date === input.date && l.id !== input.id;
      })[0] || null;
      return res;
    },

    /* ---- writes (each also writes an audit row) ---- */
    log: function (userId, action, entity, details) {
      var d = load();
      d.audit.push({ id: nextId('audit'), at: new Date().toISOString(), userId: userId, action: action, entity: entity, details: details });
      save();
    },
    addPsid: function (p, userId) {
      var d = load();
      p.id = nextId('psids'); p.createdBy = userId; p.createdAt = new Date().toISOString();
      d.psids.push(p); save();
      DB.log(userId, 'create', 'PSID', 'Added PSID ' + p.number + ' (' + DB.item(p.itemId).name + ', ' + p.paidQty.toLocaleString('en-US') + ' ' + DB.item(p.itemId).unit + ')');
      return p;
    },
    updatePsid: function (id, changes, userId) {
      var p = DB.psid(id); Object.assign(p, changes); save();
      DB.log(userId, 'update', 'PSID', 'Edited PSID ' + p.number);
      return p;
    },
    setCustoms: function (id, status, userId, extra) {
      var p = DB.psid(id);
      p.customsStatus = status; p.verifiedBy = userId; p.verifiedAt = new Date().toISOString();
      if (extra && extra.screenshot !== undefined) p.screenshot = extra.screenshot;
      if (extra && extra.verifyLink) p.verifyLink = extra.verifyLink;
      if (extra && extra.note) p.customsNote = extra.note;
      save();
      DB.log(userId, 'customs', 'PSID', 'Marked PSID ' + p.number + ' as ' + (status === 'paid' ? 'PAID' : status === 'not_paid' ? 'NOT PAID' : 'PENDING'));
      return p;
    },
    ensureVehicle: function (reg, makeType) {
      var v = DB.vehicleByReg(reg);
      if (!v) { v = { id: nextId('vehicles'), regNo: DB.normReg(reg), makeType: makeType || 'Truck', driver: '', phone: '' }; load().vehicles.push(v); save(); }
      else if (makeType && !v.makeType) { v.makeType = makeType; save(); }
      return v;
    },
    addLoading: function (l, userId) {
      var d = load();
      l.id = nextId('loadings'); l.vehicleRegNo = DB.normReg(l.vehicleRegNo); l.status = 'active';
      l.createdBy = userId; l.createdAt = new Date().toISOString();
      DB.ensureVehicle(l.vehicleRegNo, l.makeType);
      d.loadings.push(l); save();
      var p = DB.psid(l.psidId), it = DB.item(l.itemId);
      DB.log(userId, 'create', 'Loading', 'Loading ' + l.vehicleRegNo + ': ' + Number(l.qty).toLocaleString('en-US') + ' ' + it.unit + ' on PSID ' + p.number + ' (balance now ' + DB.balance(p.id).toLocaleString('en-US') + ')');
      return l;
    },
    addBlocked: function (b, userId) {
      var d = load(); var p = DB.psid(b.psidId);
      b.id = nextId('blocked'); b.at = new Date().toISOString(); b.userId = userId;
      d.blocked.push(b); save();
      DB.log(userId, 'blocked', 'Loading', 'BLOCKED: ' + DB.normReg(b.vehicleRegNo || '-') + ' on PSID ' + p.number + ' (asked ' + Number(b.qty).toLocaleString('en-US') + ' ' + DB.item(p.itemId).unit + ', balance ' + Number(b.balance).toLocaleString('en-US') + ')');
    },
    cancelLoading: function (id, reason, userId) {
      var l = DB.find('loadings', id); l.status = 'cancelled'; l.cancelReason = reason; l.cancelledBy = userId; l.cancelledAt = new Date().toISOString(); save();
      DB.log(userId, 'cancel', 'Loading', 'Cancelled loading ' + l.vehicleRegNo + ' (' + l.qty + ') on PSID ' + DB.psid(l.psidId).number + '. Reason: ' + reason);
    },
    upsert: function (table, row, userId, label) {
      var d = load(), isNew = !row.id;
      if (isNew) { row.id = nextId(table); d[table].push(row); }
      else { Object.assign(DB.find(table, row.id), row); }
      save();
      DB.log(userId, isNew ? 'create' : 'update', label, (isNew ? 'Added ' : 'Edited ') + label.toLowerCase() + ' ' + (row.name || row.regNo || row.email || ''));
      return row;
    }
  };

  global.DB = DB;
})(window);
