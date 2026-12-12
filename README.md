# Equipment Maintenance Platform — 设备维保管理平台

A generic equipment maintenance management web app: equipment register （设备台账）, maintenance plans and work orders （维保计划/工单）, due-date reminders （到期提醒） and statistics reports （统计报表）. It serves both **factory equipment** (machine tools, automation lines, compressors) and **medical devices** (surgical tables, imaging, life support) with a built-in scenario switcher. Built with Vue 3 + Vite; data lives in browser IndexedDB or a shared PocketBase server.

> Built by [Jay Qu](https://github.com/Jay711-Hub) as a personal project, with AI-assisted tooling (Workbuddy). Originally created to support my own medical-device after-sales maintenance work; the generic positioning and dual-scenario demo data are presentation for showcase — demo data is entirely fictional and does not represent any real factory or hospital deployment.

📖 项目指引（定位/功能/架构/运行/变更日志）：[GUIDE.md](GUIDE.md)

## Live demo — 在线演示

**https://jay711-hub.github.io/maintenance-system-/**

The demo runs entirely in your browser (local IndexedDB mode with fictional sample data: 示例工厂A/B and 示例医院A/B/C), so anything you change only affects your own browser. Read-only demo login: username `viewer`, password `change-me-on-first-run`. The curated seed set is deliberately small — 12 devices (6 factory + 6 medical) covering all four annual maintenance states (overdue / in progress / due / done) — with dates generated relative to today so the demo always looks alive.

## What it does — 系统简介

Designed from an equipment-maintenance manager's perspective: the dashboard answers three questions first — what is overdue, what is due within 30 days, and how this month's maintenance completion is tracking — followed by an urgency-sorted pending list. The register shows every device's annual maintenance state (overdue / in progress / due / done) with yearly progress; every fault work order carries fault-occurred and repair-completed timestamps, so MTTR (mean time to repair) and MTBF (mean time between failures, calendar-time basis) are computed from real history, per device and fleet-wide. Weekly/monthly work-order reports and an equipment status table export to CSV for management reporting. It is designed for a small team sharing one local network: the frontend runs in the browser and the data can live entirely in the browser (IndexedDB) or on a shared PocketBase server on the local network.

Sample seed data is included in `src/config.js` so the app opens with demo equipment and work orders; it can be cleared or replaced from the Data Manager page.

## Features — 功能

- **Dashboard （仪表盘）** — manager's first screen: overdue / due-in-30-days / in-progress counts and this-month completion rate, an urgency-sorted pending list, a 6-month work-order trend and the annual-state distribution (two charts only, by design); one-click scenario switcher （全部 / 工厂设备 / 医疗设备）.
- **Equipment register （设备台账）** — every device with its annual maintenance state badge （已逾期/维保中/待维保/已完成）, yearly progress (done/planned), status tabs, search and scenario filter; card list on mobile.
- **Repair history （维修履历）** — all work orders filterable by device / type / status / date range / keyword, with MTTR/MTBF and cost summary that follows the filter; exports weekly report, monthly report and equipment status table as CSV.
- **Due reminders （到期提醒中心）** — severity tiers (overdue / due in 7 days / due in 30 days / normal), filterable list, CSV export of the reminder list; overdue count badge in the sidebar.
- **Statistics （维保统计）** — yearly completion rate, fleet MTTR/MTBF, fault categories, per-device reliability & cost table, per-unit breakdown, equipment-status CSV export.
- **Global search （全局搜索）** — top-bar search across equipment and work orders with grouped results.
- **Maintenance work orders （维保工单）** — full CRUD per device, routine vs. fault-repair types, work-order status （已完成/进行中）, fault-occurred / repair-completed timestamps with live downtime readout, spare-parts consumption picked from inventory (stock auto-deducted on save, delta-adjusted on edit), cost, attachments, automatic next-due-date calculation, history timeline with downtime and parts on the device page.
- **Annual plan matrix （年度维保计划）** — a year view of the maintenance plan per device.
- **Spare parts （备件管理）** — lightweight parts list + inventory with safety-stock alerts and consumption rollup, sized for small/mid-size companies without an ERP (large enterprises would integrate their ERP inventory instead); work-order consumption deducts stock automatically.
- **Three roles （三级权限）** — `admin` (full access, user management, operation logs), `engineer` (edit devices and records, no delete), `viewer` (read-only viewing and export). Enforced by route guards, menu visibility, and button visibility.
- **Data manager （数据管理）** — JSON import / export for backup and migration between machines.
- **Excel / CSV export （导出）** — maintenance records to `.xlsx` (SheetJS) and CSV (UTF-8 BOM, opens cleanly in Excel).
- **Operation logs （操作日志）** — CRUD actions are automatically logged and viewable by admins.
- **PWA / offline （离线）** — installable PWA with a service worker for offline caching; genuinely responsive layout (768px breakpoint: decision cards stack 2-up, tables become card lists, sidebar drawer on mobile). Restrained color discipline: alert colors only for overdue / due / low-stock states.
- **Two data sources （双数据源）** — `local` mode (pure browser IndexedDB via Dexie, works out of the box) or `pocketbase` mode (shared PocketBase server). Switch with one line in `src/config.js`; no view or API changes needed. A `remote` mode is reserved but not implemented.
- **Tests （测试）** — Vitest + jsdom + fake-indexeddb, covering date/maintenance logic, analytics aggregation, seed data and the data-source layer. Tests live in `tests/`.

## Tech stack — 技术栈

| Layer | Technology |
|---|---|
| Framework | Vue 3.5 (Composition API, `<script setup>`) |
| UI | Element Plus 2.14 |
| Router | Vue Router 4 (hash mode) |
| Build | Vite 8 |
| Backend / DB | PocketBase v0.39.4 (SQLite) — binary not included, see below |
| Local DB | Dexie.js (IndexedDB) |
| Export | SheetJS (`xlsx`) |
| Tests | Vitest 4 + jsdom + fake-indexeddb |
| PWA | vite-plugin-pwa |

## How to run — 如何运行

### Frontend (local mode, no backend needed)

```bash
npm install
npm run dev        # → http://localhost:3001
```

Local mode uses the browser's IndexedDB, so the app works immediately with the included sample data.

### With PocketBase (shared mode)

1. Download PocketBase (v0.39.4) from the official PocketBase releases and place the binary in `pb/` — the binary itself is **not** included in this repository.
2. Start it on port 8090:
   ```bash
   cd pb
   ./pocketbase serve --http=0.0.0.0:8090
   ```
   The PocketBase schema is created by the migrations in `pb/pb_migrations/` (collections: `devices`, `maintenance_records`, `accounts`, `operation_logs`).
3. Set `DATA_SOURCE_MODE = 'pocketbase'` in `src/config.js` (it is the default in this snapshot) and start the frontend with `npm run dev`.

On Windows, `startup.bat` starts PocketBase and the frontend preview together, and `backup.bat` copies the PocketBase database file into `backups/`. See `GUIDE.md` and `BACKUP.md` for details.

### Other commands

```bash
npm run build      # production build → dist/
npm run preview    # preview the production build
npm run test       # run the Vitest suite
npm run test:watch # test in watch mode
```

## Project structure — 项目结构

```
src/
├── config.js                 # data-source mode switch + PocketBase URL + seed demo data
├── main.js                   # app entry (detects the PocketBase address from the host)
├── App.vue                   # root component
├── api/
│   ├── db.js                 # Dexie (IndexedDB) wrapper, local mode
│   ├── devices.js            # device API (delegates to the data source)
│   ├── maintenance.js        # maintenance-record API
│   ├── user.js               # user API
│   ├── snapshot.js           # workbench snapshot push
│   └── datasource/
│       ├── index.js          # data-source factory
│       ├── local.js          # IndexedDB implementation
│       ├── pocketbase.js     # PocketBase implementation
│       └── remote.js         # reserved for a future cloud mode
├── components/
│   ├── AppLayout.vue         # main layout (responsive sidebar + permission menu)
│   └── RecordExportCard.vue  # record export card
├── views/                    # Dashboard, DeviceList/Form/Detail, MaintenanceForm,
│                             # History, SpareParts, Statistics, Reminders,
│                             # AnnualMatrix, DataManager, UserManager, OperationLog, Login
├── router/index.js           # hash router + role guards
├── stores/user.js            # user state + permission helpers
├── styles.css                # v1.2 design system (tokens, badges, card lists)
├── composables.js            # useIsMobile / CSV download
└── utils/                    # maintenance.js (dates) + analytics.js (manager metrics:
                              # annual states, MTTR/MTBF, completion, reports)
pb/
└── pb_migrations/            # PocketBase collection migrations (JS only, no data)
tests/                       # Vitest specs (datasource, maintenance, smoke, utils)
```

Additional docs: `GUIDE.md` (usage guide), `BACKUP.md` (backup and restore), `UPGRADE.md` (upgrade flow), `DEVELOPMENT_PLAN.md` (roadmap and known issues), `REFACTOR_PLAN.md` (stability diagnosis), `TEACH_PLAN.md` (a plain-language walkthrough), `WORK_LOG.md` (development log, June 2026).

## Security notes — 安全说明

- **Change the demo passwords.** The seed demo accounts in `src/config.js` use placeholder passwords (`change-me-on-first-run`). Set real passwords before sharing the app, and change the PocketBase superuser password on first deployment. Do not deploy this as-is with the demo credentials.
- **Plaintext password comparison is a known limitation.** Authentication in this snapshot compares passwords in plaintext against the `accounts` collection instead of using PocketBase's official auth API (see `DEVELOPMENT_PLAN.md`). Do not use this for production or sensitive data without fixing that first.
- **No real data is in this repository.** The database files, uploaded attachments, and exported real records are excluded. Only the sample seed data in `src/config.js` is included.

## Built with — 项目说明

This is my personal project. I built it with AI-assisted tooling (Workbuddy) — the tooling helped generate and iterate the code, and I directed the design, tested it on my local network, and fixed issues along the way (see `WORK_LOG.md` for the June 2026 build log). I am now continuing to build with Grok, and I want to use Grok Build and the Grok API to keep improving this system — for example, adding a maintenance calendar view, batch operations, and better error handling (the roadmap in `DEVELOPMENT_PLAN.md`).

## License

MIT — see `pb/LICENSE.md` for the PocketBase license text included with its migrations reference. (The PocketBase binary itself is not distributed here.)
