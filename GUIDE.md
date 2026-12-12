# 设备维保管理平台 — 项目指引

> 本文档是本项目的总指引：定位、功能、技术架构、运行方式、演示说明与变更日志。
> 所有功能优化/变更都应同步记录到文末「变更日志」。

## 项目定位

通用**设备维保管理平台**：设备台账、维保计划与工单、到期提醒、统计报表。
同一套系统服务两类场景，界面内可一键切换：

- **工厂设备**：机床、自动化产线、空压机等生产设备
- **医疗设备**：手术台、影像、生命支持等医疗设备

系统最初为作者本人的医疗设备售后维保工作而建（AI 辅助开发），后扩展为通用定位用于展示；
演示数据为**虚构**的示例工厂/示例医院，不代表任何真实部署。

## 在线演示

- 地址：https://jay711-hub.github.io/maintenance-system-/
- 只读演示账号：`viewer` / `change-me-on-first-run`
- 演示在浏览器本地运行（IndexedDB），改动只影响自己的浏览器
- 种子数据日期相对「今天」生成，逾期/临期分布与近 12 个月趋势常开常新

## 功能清单

| 模块 | 说明 |
|------|------|
| 仪表盘 | KPI 卡片（设备总数/逾期/30天内到期/完成率/故障次数/费用）、维保状态环图、近12月工单趋势柱状图、故障类型构成、到期提醒预览、最近工单、年度计划矩阵；场景切换（全部/工厂设备/医疗设备） |
| 设备台账 | 设备档案增删改查；关键词搜索 + 场景/类别/维保状态筛选；排序、分页 |
| 到期提醒中心 | 分级预警（已逾期/7天内/30天内/正常）、筛选搜索、分页、提醒清单 CSV 导出；侧边栏逾期数徽标 |
| 维保统计 | 完成率/本年工单/故障次数/费用 KPI、月度趋势、类别分布、故障构成、按所属单位汇总；工单 CSV 导出 |
| 年度维保计划 | 按设备×月份的计划矩阵（已完成/逾期/待做） |
| 维保工单 | 每台设备的定期保养/故障维修记录，含故障描述、异常问题点、备件消耗、附件、下次维保日期自动推算；设备详情页历史时间线 |
| 备件消耗 | 与维保工单关联的备件用量统计 |
| 全局搜索 | 顶栏搜索设备与工单，分组下拉直达设备详情 |
| 数据管理 | 全量 JSON 导入/导出备份；维保记录 Excel 导出 |
| 权限 | admin / engineer / viewer 三级（路由守卫 + 菜单 + 按钮三层控制） |
| 操作日志 | 增删改自动记录，管理员可查 |
| PWA | 可安装、离线缓存、移动端响应式（768px 断点，侧边栏抽屉） |

## 技术栈

| 层 | 技术 |
|----|------|
| 框架 | Vue 3.5（Composition API, `<script setup>`） |
| UI | Element Plus 2.14 + 自研 SVG 图表组件（环图/趋势柱状/横条，无重型图表库） |
| 路由 | Vue Router 4（Hash 模式，含角色守卫） |
| 构建 | Vite 8 + vite-plugin-pwa |
| 本地数据 | Dexie.js（IndexedDB），打开即用 |
| 共享数据 | PocketBase（SQLite），局域网多人共享（可选） |
| 导出 | SheetJS（xlsx）+ CSV（UTF-8 BOM） |
| 测试 | Vitest 4 + jsdom + fake-indexeddb（77 个用例） |

## 架构

```
手机/电脑浏览器
      ↓
Vue 前端（开发 :3001 / GitHub Pages 演示）
      ↓
api/devices.js · api/maintenance.js（业务 API）
      ↓
api/datasource/index.js（工厂，按 config.js 选模式）
      ↓
local.js（IndexedDB，默认） / pocketbase.js（PocketBase :8090）
```

统计口径统一收敛在 `src/utils/analytics.js`（提醒分级、状态分布、月度趋势、
KPI 汇总、故障分类、CSV、全局搜索、场景过滤），仪表盘/提醒中心/统计页共用，
纯函数并有单元测试覆盖。

## 项目结构

```
src/
├── config.js                    # 数据源模式 + 双场景演示种子数据（虚构，相对日期生成）
├── api/
│   ├── db.js                    # Dexie 封装（local 模式）
│   ├── datasource/              # index 工厂 / local / pocketbase / remote(预留)
│   ├── devices.js               # 设备 API
│   ├── maintenance.js           # 维保工单 API
│   └── user.js                  # 用户 API
├── components/
│   ├── AppLayout.vue            # 主布局（侧边栏/顶栏全局搜索/逾期徽标）
│   ├── charts/                  # DonutChart / TrendBarChart / HBarChart（SVG）
│   └── RecordExportCard.vue     # 工单 Excel 导出卡片
├── views/
│   ├── Dashboard.vue            # 仪表盘（KPI+图表+场景切换）
│   ├── DeviceList.vue           # 设备台账（筛选/分页）
│   ├── Reminders.vue            # 到期提醒中心
│   ├── Statistics.vue           # 维保统计报表
│   ├── AnnualMatrix.vue         # 年度维保计划矩阵
│   ├── DeviceDetail.vue         # 设备详情 + 工单时间线
│   ├── DeviceForm.vue           # 设备新增/编辑（行业场景/类别）
│   ├── MaintenanceForm.vue      # 工单新增/编辑
│   ├── SpareParts.vue           # 备件消耗
│   ├── DataManager.vue          # 数据导入/导出
│   ├── UserManager.vue          # 用户管理（admin）
│   ├── OperationLog.vue         # 操作日志（admin）
│   └── Login.vue                # 登录/注册
├── stores/user.js               # 用户状态 + 权限计算
├── router/index.js              # 路由（含角色守卫）
└── utils/
    ├── maintenance.js           # 日期/频次/年度计划推导
    └── analytics.js             # 统计分析口径（提醒/趋势/KPI/CSV/搜索）
tests/                           # Vitest：数据源/维保逻辑/分析口径/种子数据/冒烟
```

数据模型要点：设备含 `industry`（工厂设备/医疗设备，历史数据缺失时默认医疗设备）、
`category`、`machineCode`、`hospitalName`（历史字段名，语义为「所属单位」）、
`frequency`、`nextMaintenanceDate`；工单含 `deviceId`、`recordType`
（定期保养/故障维修）、`maintenanceDate`、`cost`、`engineer`。

## 如何运行

```bash
npm install
npm run dev        # 前端开发服务器 → http://localhost:3001（local 模式，无需后端）
npm run build      # 生产构建 → dist/
npm run test       # 自动化测试
```

共享模式（可选）：启动 PocketBase 后把 `src/config.js` 的
`DATA_SOURCE_MODE` 改为 `'pocketbase'`，视图与 API 无需改动。
Windows 下 `startup.bat` 可同时启动 PocketBase 与前端预览，
`backup.bat` 备份 PocketBase 数据库（见 `BACKUP.md`）。

首次打开（IndexedDB 为空）自动填充双场景演示种子数据；
可在「数据管理」清空/导入/导出。默认演示账号密码为占位值，
对外提供服务前必须修改。

## 权限系统

| 操作 | admin | engineer | viewer |
|------|:-----:|:--------:|:------:|
| 查看台账/工单/统计 | ✅ | ✅ | ✅ |
| 新增/编辑设备与工单 | ✅ | ✅ | ❌ |
| 删除设备/工单 | ✅ | ❌ | ❌ |
| 数据导入 | ✅ | ❌ | ❌ |
| 数据导出 | ✅ | ✅ | ✅ |
| 用户管理 / 操作日志 | ✅ | ❌ | ❌ |

## 开发约定

- 路由 Hash 模式，`el-menu` 用 `@select` 事件，不用 `router` 属性
- 所有数据操作通过 `api/datasource/index.js` 入口，不直接调 `db.js`
- 新增数据源实现需与 `local.js` 保持接口一致
- 统计/提醒口径只改 `src/utils/analytics.js` 并补测试，页面不各自计算
- 移动端适配使用 `isMobile` ref + 768px 断点
- PocketBase SDK 的 `sort` 参数只能引用集合中存在的字段

## 已知坑位

1. `el-menu` `router` 属性在 Hash 模式不生效
2. PocketBase 内置 `users` 集合（auth 类）无法添加自定义字段，改用 `accounts` 集合
3. `sort:'-created'` 在 base 集合上失败（无 created 字段）
4. 旧浏览器已缓存的 IndexedDB 演示数据不会被新种子覆盖，需在「数据管理」清空后刷新

## 变更日志

### 2026-12-12 通用化深度优化（简历展示版）

- **定位通用化**：全站术语改为设备台账/维保计划/维保工单/到期提醒/统计报表，
  去除医院专属措辞；平台更名「设备维保管理平台」
- **双场景演示数据**：示例工厂（机床/自动化产线/空压机等 10 台）+
  示例医院（手术台/影像/生命支持等 10 台），109 条近 12 个月工单；
  日期相对今天生成，演示常开常新；全部虚构
- **场景切换**：仪表盘/提醒中心/统计页/台账均可按全部/工厂设备/医疗设备过滤；
  设备表单新增行业场景字段与通用类别选项
- **仪表盘重做**：6 张 KPI 卡片、状态分布环图、12 月工单趋势图、
  故障构成图、提醒预览（自研 SVG 图表组件，无新增依赖）
- **新增到期提醒中心**：分级预警、筛选搜索、分页、CSV 导出、侧边栏逾期徽标
- **新增维保统计页**：完成率/工单/故障/费用 KPI、类别与单位分布、工单 CSV 导出
- **全局搜索**：顶栏跨设备与工单搜索，分组下拉直达详情
- **设备台账升级**：场景/类别/状态三维筛选、排序、分页
- **视觉升级**：深蓝渐变侧边栏、卡片化布局、登录页品牌化
- **分析口径层**：新增 `src/utils/analytics.js` 统一统计口径 + 12 个新测试
  （全套 77 个测试通过）；README 与本指引同步更新

### 2026-12-06 及以前

- 演示上线 GitHub Pages；本地 IndexedDB 模式与种子数据；
  登录校验修复、种子记录 id 修复、演示日期铺开（见 git 历史与 `WORK_LOG.md`）
