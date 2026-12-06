# Maintenance System — 设备维保管理系统

A personal device maintenance management web app for tracking medical equipment, maintenance records, and annual maintenance plans. Built with Vue 3 + Vite on the frontend and PocketBase (SQLite) or browser IndexedDB as the data layer.

> Built by [Jay Qu](https://github.com/Jay711-Hub) as a personal project, with AI-assisted tooling (Workbuddy). I am continuing to build with Grok — see [Built with](#built-with-项目说明) below.

## Live demo — 在线演示

**https://jay711-hub.github.io/maintenance-system-/**

The demo runs entirely in your browser (local IndexedDB mode with sample data), so anything you change only affects your own browser. Read-only demo login: username `viewer`, password `change-me-on-first-run`. Sample hospitals are fictional (示例医院A–E（演示）).

## What it does — 系统简介

The app keeps a register of devices (which hospital / department they belong to, model, serial number, warranty and next maintenance date), records every maintenance visit (routine maintenance, fault repair, cost, technician, attachments), and shows what is due soon on a dashboard. It is designed for a small team sharing one local network: the frontend runs in the browser and the data can live entirely in the browser (IndexedDB) or on a shared PocketBase server on the local network.

Sample seed data is included in `src/config.js` so the app opens with demo devices and records; it can be cleared or replaced from the Data Manager page.

## Features — 功能

- **Device management （设备管理）** — full CRUD for devices, with search, category filter, and maintenance-status labels.
- **Maintenance records （维保记录）** — full CRUD per device, including fault-repair vs. routine-maintenance types, problem notes, attachment upload, and automatic calculation of the next maintenance date.
- **Dashboard （仪表盘）** — overview statistics, upcoming-maintenance reminders, and recent records.
- **Annual matrix （年度矩阵）** — a year view of the maintenance plan per device.
- **Spare parts （备件消耗）** — track spare-parts usage linked to maintenance work.
- **Three roles （三级权限）** — `admin` (full access, user management, operation logs), `engineer` (edit devices and records, no delete), `viewer` (read-only viewing and export). Enforced by route guards, menu visibility, and button visibility.
- **Data manager （数据管理）** — JSON import / export for backup and migration between machines.
- **Excel export （导出）** — export maintenance records to `.xlsx` (SheetJS), with Chinese text and auto column widths.
- **Operation logs （操作日志）** — CRUD actions are automatically logged and viewable by admins.
- **PWA / offline （离线）** — installable PWA with a service worker for offline caching; responsive layout for phones (768px breakpoint, floating sidebar drawer on mobile).
- **Two data sources （双数据源）** — `local` mode (pure browser IndexedDB via Dexie, works out of the box) or `pocketbase` mode (shared PocketBase server). Switch with one line in `src/config.js`; no view or API changes needed. A `remote` mode is reserved but not implemented.
- **Tests （测试）** — Vitest + jsdom + fake-indexeddb; 65 test cases pass (verified locally on 2026-12-06; the work log records an earlier 59-case run, see `WORK_LOG.md`). Tests live in `tests/`.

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
