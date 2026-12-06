# 设备维保管理系统 — 开发计划

## 一、项目概述

**项目名称**: 设备维保管理系统 (Maintenance Management System)
**技术栈**: Vue 3.5 + Element Plus 2.14 + Vite 8 + PocketBase + Dexie.js (IndexedDB)
**当前版本**: v1.0.0
**项目路径**: `D:\Workbuddy\maintenance-system`

### 核心功能
- 设备 CRUD 管理（医疗设备）
- 维保记录管理（含异常问题点、附件上传）
- 维保到期提醒（仪表盘概览）
- 维保记录导出（Excel）
- 数据导入/导出（JSON 备份迁移）
- 用户认证与角色权限（admin/engineer/viewer）
- 操作日志追溯
- PWA 支持（移动端优先设计）

---

## 二、项目架构分析

### 2.1 整体架构

```
前端组件 (Vue SFC) → API 层 (委托) → 数据源层 (工厂模式) → 数据库
                                                          ├── PocketBase (生产)
                                                          ├── IndexedDB/Dexie (本地)
                                                          └── Remote (预留)
```

### 2.2 目录结构

```
src/
├── api/                           # API 层
│   ├── db.js                      # Dexie.js IndexedDB 封装
│   ├── devices.js                 # 设备 API (委托数据源)
│   ├── maintenance.js             # 维保记录 API (委托数据源)
│   ├── user.js                    # 用户 API (委托数据源)
│   └── datasource/                # 数据源层 (工厂模式)
│       ├── index.js               # 数据源工厂
│       ├── local.js               # IndexedDB 实现
│       ├── pocketbase.js          # PocketBase 实现
│       └── remote.js              # 云端预留
├── components/
│   └── AppLayout.vue              # 主布局 (侧边栏 + 顶栏)
├── router/
│   └── index.js                   # Hash 路由 + 权限守卫
├── stores/
│   └── user.js                    # 用户状态 (ref/reactive)
├── utils/
│   └── maintenance.js             # 维保计算工具函数
├── views/
│   ├── Login.vue                  # 登录/注册
│   ├── Dashboard.vue              # 仪表盘概览
│   ├── DeviceList.vue             # 设备列表
│   ├── DeviceForm.vue             # 添加/编辑设备
│   ├── DeviceDetail.vue           # 设备详情 + 维保记录时间线
│   ├── MaintenanceForm.vue        # 添加/编辑维保记录
│   ├── ExportView.vue             # 维保记录导出 (Excel)
│   ├── DataManager.vue            # 数据导入/导出 (JSON)
│   ├── UserManager.vue            # 用户管理
│   └── OperationLog.vue           # 操作日志
├── config.js                      # 数据源配置
├── main.js                        # 入口 (动态检测 PB 地址)
└── App.vue                        # 根组件
```

### 2.3 数据流

```
用户操作 → Vue 组件 → API 层 (devices.js/maintenance.js/user.js)
                    → 数据源工厂 (datasource/index.js)
                    → 具体实现 (local.js / pocketbase.js)
                    → 数据库 (IndexedDB / PocketBase)
```

### 2.4 角色权限

| 角色 | 权限 |
|------|------|
| admin | 全部权限（CRUD + 用户管理 + 数据管理 + 日志） |
| engineer | 编辑权限（设备/维保记录的增删改） |
| viewer | 只读权限（查看仪表盘、设备列表、详情、导出） |

---

## 三、当前状态评估

### ✅ 已完成功能
1. **设备管理**: 完整的 CRUD，含搜索、分类筛选、维保状态标签
2. **维保记录**: 完整的 CRUD，含异常问题点表格、附件上传（Base64）、自动计算下次维保日期
3. **仪表盘**: 概览统计卡片、近期维保提醒列表、最近维保记录
4. **用户系统**: 登录/注册/登出、角色权限、用户管理（CRUD）、密码修改
5. **数据管理**: JSON 导入/导出（含数据迁移）
6. **Excel 导出**: 支持按年度/设备筛选导出
7. **操作日志**: 自动记录关键操作，支持筛选查看
8. **PWA**: 支持离线缓存、移动端适配
9. **双数据源**: IndexedDB（本地）+ PocketBase（局域网服务器），工厂模式切换
10. **测试**: 冒烟测试 + 工具函数测试 + 数据源层测试

### ⚠️ 已知问题 / 待改进

#### 架构层面
1. **`remote.js` 未实现** — 云端模式仅占位，需后续开发
2. **PocketBase 认证不完善** — 使用明文密码比对，未用 PB 的官方 auth API
3. **附件存储** — 当前使用 Base64 存入数据库，大文件会导致性能问题
4. **无字段映射层** — 与试用样机管理系统不同，本项目未实现 snake_case/camelCase 转换

#### 功能层面
5. **无分页** — 设备列表和维保记录列表未实现分页，数据量大时性能差
6. **无批量操作** — 不支持批量删除设备、批量导出等
7. **维保记录筛选有限** — 仅支持按设备/年度筛选，缺少日期范围、状态等筛选
8. **无通知提醒** — 维保到期无推送通知或邮件提醒
9. **附件预览** — 仅支持新窗口打开，无内嵌预览

#### 代码质量
10. **错误处理** — 部分 try/catch 为空或仅 console.error
11. **代码复用** — `parsedContent()`、`getAttCount()` 等函数在多个组件中重复定义
12. **Store 模式** — 使用简单的 ref 导出而非 Pinia，但当前规模下可接受

---

## 四、开发路线图

### 阶段一：基础完善（优先级 P0）— 1-2 周

| # | 任务 | 说明 | 涉及文件 |
|---|------|------|----------|
| 1.1 | 修复 PocketBase 认证 | 使用 PB 官方 `authWithPassword` API，替代明文密码比对 | [`src/api/datasource/pocketbase.js`](src/api/datasource/pocketbase.js) |
| 1.2 | 添加列表分页 | 设备列表、维保记录列表支持后端分页 | [`src/views/DeviceList.vue`](src/views/DeviceList.vue), [`src/api/datasource/local.js`](src/api/datasource/local.js), [`src/api/datasource/pocketbase.js`](src/api/datasource/pocketbase.js) |
| 1.3 | 提取公共工具函数 | 将 `parsedContent()`、`getAttCount()` 等提取到 utils | [`src/utils/maintenance.js`](src/utils/maintenance.js) |
| 1.4 | 增强错误处理 | 统一错误提示，添加用户友好的 Toast 通知 | 全局 |
| 1.5 | 补充单元测试 | 覆盖现有所有 API 函数 | [`tests/`](tests/) |

### 阶段二：功能增强（优先级 P1）— 2-3 周

| # | 任务 | 说明 | 涉及文件 |
|---|------|------|----------|
| 2.1 | 维保日历视图 | 以日历形式展示全年维保计划 | 新文件 [`src/views/MaintenanceCalendar.vue`](src/views/MaintenanceCalendar.vue) |
| 2.2 | 批量操作 | 批量删除设备、批量导出维保记录 | [`src/views/DeviceList.vue`](src/views/DeviceList.vue), [`src/views/ExportView.vue`](src/views/ExportView.vue) |
| 2.3 | 高级筛选 | 日期范围、维保状态、工程师等多维度筛选 | [`src/views/DeviceList.vue`](src/views/DeviceList.vue), [`src/views/ExportView.vue`](src/views/ExportView.vue) |
| 2.4 | 附件优化 | 改用 PocketBase 文件存储（PB 原生支持），本地模式限制文件大小 | [`src/views/MaintenanceForm.vue`](src/views/MaintenanceForm.vue), [`src/api/datasource/pocketbase.js`](src/api/datasource/pocketbase.js) |
| 2.5 | 维保统计图表 | 仪表盘添加年度维保完成率、设备分类统计等图表 | [`src/views/Dashboard.vue`](src/views/Dashboard.vue) |

### 阶段三：高级功能（优先级 P2）— 3-4 周

| # | 任务 | 说明 | 涉及文件 |
|---|------|------|----------|
| 3.1 | 云端模式实现 | 实现 `remote.js`，对接远程 API | [`src/api/datasource/remote.js`](src/api/datasource/remote.js) |
| 3.2 | 维保到期推送 | 集成浏览器 Notification API 或 WebSocket 推送 | 新文件 [`src/utils/notification.js`](src/utils/notification.js) |
| 3.3 | 设备二维码 | 为每台设备生成二维码，扫码查看详情/添加维保 | 新文件 |
| 3.4 | 多语言支持 | 添加英文/中文切换（i18n） | 全局 |
| 3.5 | 性能优化 | 虚拟滚动、懒加载、图片压缩 | 全局 |

### 阶段四：运维与质量（持续）

| # | 任务 | 说明 |
|---|------|------|
| 4.1 | E2E 测试 | 使用 Playwright 编写端到端测试 |
| 4.2 | CI/CD | 配置 GitHub Actions 自动测试和构建 |
| 4.3 | 文档完善 | 补充 API 文档、部署文档、用户手册 |
| 4.4 | 安全审计 | XSS 防护、CSRF 防护、密码哈希升级 |

---

## 五、技术债务与建议

### 短期改进（可立即执行）
1. **修复 `main.js` 中的 URL 拼接 bug** — 第 14 行 `http://host:${DEFAULT_PB_PORT}` 应为 `http://${host}:${DEFAULT_PB_PORT}`
2. **统一日期处理** — 当前部分使用 `value-format="YYYY-MM-DD"`，部分手动格式化，建议统一
3. **提取常量** — 角色标签映射、状态颜色映射等硬编码值应提取为常量

### 架构建议
1. **考虑迁移到 Pinia** — 当 store 逻辑变复杂时，Pinia 提供更好的 DevTools 支持和类型推断
2. **引入 TypeScript** — 长期看可提高代码可维护性，但当前规模下非必需
3. **字段映射层** — 如果未来需要对接外部系统，建议参考试用样机管理系统添加 `field-mapping.js`

---

## 六、测试策略

### 当前测试覆盖
- **单元测试**: 工具函数 (`utils.spec.js`) + 数据源层 (`datasource.spec.js`) + 冒烟测试 (`smoke.spec.js`)
- **测试框架**: Vitest + jsdom + fake-indexeddb
- **测试命令**: `npm run test` (vitest run)

### 建议新增测试
| 测试类型 | 覆盖范围 | 优先级 |
|----------|----------|--------|
| API 层测试 | devices.js, maintenance.js, user.js | P1 |
| 组件测试 | 各视图组件的渲染和交互 | P2 |
| E2E 测试 | 完整用户流程（登录→添加设备→添加维保→导出） | P2 |
| PocketBase 集成测试 | 使用测试 PB 实例验证 | P2 |

---

## 七、部署建议

### 当前部署方式
- **前端**: Vite 构建 → `dist/` 目录 → 任意静态服务器
- **后端**: PocketBase 单文件二进制 (`pb/pocketbase.exe`)
- **启动方式**: `npm run serve` (启动 PocketBase) + `npm run dev` (开发) / `npm run build` (生产)

### 推荐部署架构
```
方案一（当前）：单机部署
  Vite Dev Server (:3001) + PocketBase (:8090) → 同一台电脑

方案二（局域网）：推荐
  Nginx (静态文件 :80) → 反向代理 /api/* → PocketBase (:8090)

方案三（云端）：阶段三实施
  Vercel/Netlify (前端) + PocketBase 云服务器 / Supabase
```

---

## 八、开发规范

### 代码风格
- **组件**: `<script setup>` + Composition API
- **命名**: 组件 PascalCase，变量/函数 camelCase，常量 UPPER_SNAKE_CASE
- **样式**: SCSS + scoped + 响应式 mixins（移动端优先）
- **路由**: Hash 模式 (`createWebHashHistory`)

### 提交规范
```
feat: 新功能
fix: Bug 修复
refactor: 重构
test: 测试
docs: 文档
chore: 构建/工具
```

---

## 九、相关文档

| 文档 | 说明 |
|------|------|
| [`README.md`](README.md) | 项目简介 |
| [`GUIDE.md`](GUIDE.md) | 使用指南 |
| [`BACKUP.md`](BACKUP.md) | 备份说明 |
| [`UPGRADE.md`](UPGRADE.md) | 升级指南 |
| [`WORK_LOG.md`](WORK_LOG.md) | 工作日志 |
| [`pb/CHANGELOG.md`](pb/CHANGELOG.md) | PocketBase 更新日志 |

---

*最后更新: 2026-07-11*
*制定人: AI 架构分析*
