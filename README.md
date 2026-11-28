# PSID Cargo Tracker – Demo UI

Clickable front-end demo for the **PSID Cargo Loading Tracker** (proposal dated 28 Nov 2026).
Plain **HTML + CSS + vanilla JavaScript**. No build step, no framework, no internet needed
(font and icons are bundled). Demo data is saved in the browser (`localStorage`).

Developed by Amaanullah · amaanullah.com

---

## How to open

* Easiest: double-click `index.html` (works from the file system).
* Better (same as a real server): from this folder run `php -S localhost:8000` or
  `python -m http.server 8000`, then open <http://localhost:8000>.

### Demo accounts (also shown on the sign-in page – tap to fill)

| Role     | Email          | Password | Sees |
|----------|----------------|----------|------|
| Admin    | `admin@demo`    | `demo123` | Everything, all locations |
| Operator | `operator@demo` | `demo123` | Torkham + Karachi; adds PSIDs, loadings, customs check |
| Viewer   | `viewer@demo`   | `demo123` | Read-only: PSIDs, register, reports |

**Reset demo data** any time: user menu (top-right) → *Reset demo data*, or Settings → Reset.

---

## Pages (one HTML file + one JS file each)

| Page | File | What it does |
|------|------|--------------|
| Sign in | `index.html` | Login, inline errors, demo accounts |
| Dashboard | `dashboard.html` | Greeting + big actions, **quick PSID balance check**, today's trucks, low/finished PSIDs, customs to check, 7-day chart, latest loadings, blocked attempts |
| PSID Ledger (list) | `psid-list.html` | Card / table view, tabs (Has balance, Low, Finished, Not verified, Not paid), search, item filter, export |
| Add / edit PSID | `psid-new.html` (`?id=` to edit) | Live duplicate-PSID check, item → fixed unit, paid qty, customs status, verification link, preview |
| PSID details | `psid-detail.html?id=` | Total paid / loaded / balance / trucks, progress bar, **vehicle ledger with running balance**, customs proof (link, screenshot, who/when), blocked attempts, export, print |
| New loading | `loading-new.html` (`?psid=` to pre-select) | 3 steps; PSID search; **live balance panel**; “load all remaining”; **blocks** if qty > balance or customs Not paid; **duplicate warning** (same PSID + vehicle + date) |
| Loading register | `loading-list.html` | Same columns as the Excel sheet, filters (dates, item, customs, status), totals per unit, paging, entry details, Admin cancel with reason, CSV export, print |
| Customs check | `customs-check.html` | Manual verification queue: copy PSID & open page, mark Paid / Not paid, attach screenshot + note |
| Vehicles | `vehicles.html` | Vehicle list, trips history, add/edit |
| Items & units | `items.html` | Item + one fixed unit (kg / box / pcs), unit locks once used |
| Locations | `locations.html` | Location cards, add/edit, “show only this location” |
| Users & roles | `users.html` | Admin / Operator / Viewer, locations per user, switch off, reset password |
| Reports | `reports.html` | PSID-wise, vehicle-wise, date-wise, location-wise; date range; charts; CSV export; print |
| Import Excel | `import.html` | 4-step wizard: upload → match columns → check rows (errors/notes) → import |
| Audit log | `audit-log.html` | Who added / edited / cancelled / was blocked, filters, export |
| Settings | `settings.html` | Low-balance %, verification link, block-unpaid, bilty required, backup, reset |
| My profile | `profile.html` | Account info, change password, my activity |

Status colours used everywhere: **green** = balance OK / paid · **amber** = low balance / not verified note ·
**red** = finished, blocked, not paid.

---

## Demo flow to show the client (5 minutes)

1. Sign in as **Admin** (tap the Admin demo account).
2. **Add PSID** → number e.g. `20017160020261199`, item *Cloth* (unit kg is fixed), paid quantity `1000` → Save.
   (Try an existing number like `20017160020261101` – the form stops it.)
3. On the PSID page press **Add loading**. Enter vehicle `TST-101`, make *Hino, Truck*, qty `100` → Save.
   In the success box press **Next truck, same PSID** and repeat until 10 trucks. The balance goes 900 → 0.
4. Try an **11th truck** → red **BLOCKED** box: *“Cannot load more on this PSID. Balance left: 0 kg.”* Nothing is saved; the attempt appears on the dashboard and PSID page.
   (Ready-made example: PSID `20017160020261101` already has 10 × 100 kg.)
5. **Duplicate**: enter the same vehicle again on the same PSID and date → amber *Possible duplicate* question.
6. **Customs Check** → press **Paid** on the new PSID, attach a screenshot → status turns green everywhere.
7. **Reports** → PSID-wise shows 1,000 kg loaded in 10 trucks, balance 0 → *Export Excel (CSV)*.
8. Sign out, sign in as **Operator** / **Viewer** to show the smaller menus.

---

## Folder structure

```
psid-tracker-ui/
├── index.html, dashboard.html, psid-*.html, loading-*.html, ... (17 pages)
├── assets/
│   ├── css/app.css          all styles (design tokens at the top, responsive at the bottom)
│   ├── css/fonts.css        Plus Jakarta Sans (local)
│   ├── fonts/               woff2 font file
│   ├── img/                 logo.png (Amaanullah), favicon.svg
│   ├── sample/loading-sample.csv   sample Excel export for the import wizard
│   └── js/
│       ├── data.js          demo database (localStorage) + business rules (balance, block, duplicate)
│       ├── app.js           layout (sidebar/topbar/bottom nav), auth guard, roles, toasts, modals, helpers
│       ├── charts.js        tiny SVG charts (bar, donut, horizontal bars)
│       └── pages/<page>.js  one script per page
└── README.md
```

---

## Turning this into the PHP + MySQL system

The demo is built so each part maps 1-to-1 to PHP:

1. **Layout** – `App.boot()` in `app.js` injects the sidebar, top bar and mobile bottom bar.
   Move that markup to `partials/header.php`, `partials/sidebar.php`, `partials/topbar.php`, `partials/footer.php`
   and `include` them in each page. Rename `dashboard.html` → `dashboard.php`, etc.
2. **Auth guard / roles** – replace `App.user()` / `App.can()` with a session check at the top of every page
   (`require 'auth.php'; require_role(['admin','operator']);`). Use `password_hash()` / `password_verify()`.
   Role → page rules are in `NAV` and `PERMS` in `app.js`.
3. **Data** – every function in `data.js` becomes a PHP endpoint or a query. Suggested tables:
   `locations`, `items (unit ENUM('kg','box','pcs'))`, `users`, `user_locations`, `vehicles`,
   `psids (number UNIQUE)`, `loadings`, `blocked_attempts`, `audit_log`, `settings`.
   The page scripts already render from plain objects, so they can switch from `DB.*` calls to
   `fetch('api/...php')` JSON with little change, or the tables can be rendered server-side in PHP.
4. **Balance rule (important)** – repeat `DB.checkLoading()` on the server inside a transaction:
   `SELECT ... FROM psids WHERE id=? FOR UPDATE`, compute `paid_qty - SUM(active loadings)`,
   reject if the new qty is bigger, or if customs is Not paid. Never trust only the browser check.
5. **Duplicates** – `UNIQUE(number)` on `psids`; warning query on `loadings (psid_id, vehicle, date)`.
6. **Screenshots** – upload to `/uploads/customs/` (images only, size limit), save the path on the PSID.
7. **Excel import** – read `.xlsx` with PhpSpreadsheet, then use the same 4 steps (the demo reads CSV).
8. **Export** – the CSV exports already use the Excel column names; PhpSpreadsheet can produce real `.xlsx`.
9. **APK (Option B)** – the UI is mobile-first (bottom bar, big buttons, sheet-style dialogs), so the
   Android WebView wrapper can load the live URL directly.

## Demo limits

* Data lives only in this browser (localStorage). Clearing browser data or using another device starts fresh.
* No real server checks, password security or file uploads – those come with the PHP build.
* Import reads CSV only (Excel → *Save As CSV*); the live system will read `.xlsx`.
* Customs verification is manual by design (no public PSID/PSW API). The link opens the page set in Settings.
