# Equipment Maintenance Platform — 设备维保管理平台

A generic equipment maintenance management web app: equipment register （设备台账）, maintenance plans and work orders （维保计划/工单）, due-date reminders （到期提醒） and statistics reports （统计报表）. It serves both **factory equipment** (machine tools, automation lines, compressors) and **medical devices** (surgical tables, imaging, life support) with a built-in scenario switcher. Built with Vue 3 + Vite; data lives in browser IndexedDB or a shared PocketBase server.

> Built by [Jay Qu](https://github.com/Jay711-Hub) as a personal project, with AI-assisted tooling (Workbuddy). Originally created to support my own medical-device after-sales maintenance work; the generic positioning and dual-scenario demo data are presentation for showcase — demo data is entirely fictional and does not represent any real factory or hospital deployment.

📖 项目指引（定位/功能/架构/运行/变更日志）：[GUIDE.md](GUIDE.md)

## Live demo — 在线演示

**https://jay711-hub.github.io/maintenance-system-/**

The demo runs entirely in your browser (local IndexedDB mode with fictional sample data: 示例工厂A/B and 示例医院A/B/C), so anything you change only affects your own browser. Read-only demo login: username `viewer`, password `change-me-on-first-run`. Seed dates are generated relative to today, so overdue / due-soon / normal distribution and the 12-month trend always look alive.

## What it does — 系统简介

The platform keeps a register of equipment (owning unit, industry scenario, category, model, serial number, warranty, maintenance frequency and next due date), records every maintenance work order (routine maintenance, fault repair, cost, engineer, attachments), warns before equipment goes overdue, and summarizes completion rate, fault mix and cost in reports. It is designed for a small team sharing one local network: the frontend runs in the browser and the data can live entirely in the browser (IndexedDB) or on a shared PocketBase server on the local network.

Sample seed data is included in `src/config.js` so the app opens with demo equipment and work orders; it can be cleared or replaced from the Data Manager page.

## Features — 功能

- **Dashboard （仪表盘）** — KPI cards (fleet size, overdue, due within 30 days, completion rate, faults, cost), maintenance-status donut, 12-month work-order trend, fault-mix chart, reminder preview, annual plan matrix; one-click scenario switcher （全部 / 工厂设备 / 医疗设备）.
- **Equipment register （设备台账）** — full CRUD with keyword search, scenario / category / status filters, sorting and pagination.
- **Due reminders （到期提醒中心）** — severity tiers (overdue / due in 7 days / due in 30 days / normal), filterable list, CSV export of the reminder list; overdue count badge in the sidebar.
- **Statistics （维保统计）** — completion rate, yearly work orders, fault categories, per-unit and per-category breakdowns, cost summary, work-order CSV export.
- **Global search （全局搜索）** — top-bar search across equipment and work orders with grouped results.
- **Maintenance work orders （维保工单）** — full CRUD per device, fault-repair vs. routine-maintenance types, problem notes, spare-parts usage, attachment upload, automatic next-due-date calculation, history timeline on the device page.
- **Annual plan matrix （年度维保计划）** — a year view of the maintenance plan per device.
- **Spare parts （备件消耗）** — track spare-parts usage linked to maintenance work.
- **Three roles （三级权限）** — `admin` (full access, user management, operation logs), `engineer` (edit devices and records, no delete), `viewer` (read-only viewing and export). Enforced by route guards, menu visibility, and button visibility.
- **Data manager （数据管理）** — JSON import / export for backup and migration between machines.
- **Excel / CSV export （导出）** — maintenance records to `.xlsx` (SheetJS) and CSV (UTF-8 BOM, opens cleanly in Excel).
- **Operation logs （操作日志）** — CRUD actions are automatically logged and viewable by admins.
- **PWA / offline （离线）** — installable PWA with a service worker for offline caching; responsive layout for phones (768px breakpoint, floating sidebar drawer on mobile).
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
│                             # SpareParts, AnnualMatrix, DataManager, UserManager,
│                             # OperationLog, Login
├── router/index.js           # hash router + role guards
├── stores/user.js            # user state + permission helpers
└── utils/maintenance.js      # maintenance-date helpers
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
