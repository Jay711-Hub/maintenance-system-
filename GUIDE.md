# 设备维保管理系统 — 项目指引

## 快速开始

```bash
# 启动 PocketBase 数据库（必需）
cd pb && ./pocketbase.exe serve --http=0.0.0.0:8090

# 启动前端开发服务器
npm run dev          # → http://localhost:3001

# 其他命令
npm run build        # 生产构建 → dist/
npm run test         # 运行自动化测试 (59 个)
npm run test:watch   # 测试监视模式
```

默认管理员账号为 `admin`（初始密码请在首次启动后立即修改，不要使用默认密码对外提供服务）

局域网手机访问: `http://<your-lan-ip>:3001`

---

## 技术栈

| 层 | 技术 |
|----|------|
| 框架 | Vue 3 (Composition API) |
| UI | Element Plus 2.x |
| 路由 | Vue Router 4 (Hash 模式) |
| 数据库 | PocketBase v0.39.4 (SQLite) |
| 本地备选 | Dexie.js (IndexedDB) |
| 构建 | Vite 8 |
| 测试 | Vitest + jsdom |
| PWA | vite-plugin-pwa |

---

## 架构

```
手机/电脑浏览器
      ↓
Vue 前端 (:3001)
      ↓
datasource 工厂 → config.js 选择模式
      ↓
pocketbase.js (当前) / local.js (备选)
      ↓
PocketBase (:8090) → SQLite 数据库
```

---

## 项目结构

```
src/
├── config.js                    # 核心配置 — 模式切换 + URL
├── api/
│   ├── db.js                    # Dexie 封装 (local 模式用)
│   ├── datasource/
│   │   ├── index.js             # 工厂函数
│   │   ├── local.js             # IndexedDB 实现
│   │   ├── pocketbase.js        # PocketBase 实现 ← 当前生效
│   │   └── remote.js            # 通用云端预留
│   ├── devices.js               # 设备 API (委托数据源)
│   ├── maintenance.js           # 维保记录 API
│   └── user.js                  # 用户 API
├── components/
│   └── AppLayout.vue            # 主布局 (响应式 + 权限菜单)
├── views/
│   ├── Dashboard.vue            # 仪表盘
│   ├── DeviceList.vue           # 设备列表
│   ├── DeviceForm.vue           # 设备新增/编辑
│   ├── DeviceDetail.vue         # 设备详情 + 维保记录
│   ├── MaintenanceForm.vue      # 维保记录新增/编辑
│   ├── ExportView.vue           # 维保记录导出 (.xlsx)
│   ├── DataManager.vue          # 数据导入/导出 (admin)
│   ├── UserManager.vue          # 用户管理 (admin)
│   ├── OperationLog.vue         # 操作日志 (admin)
│   └── Login.vue                # 登录/注册
├── stores/user.js               # 用户状态 + 权限计算
├── router/index.js              # 路由 (含角色守卫)
└── utils/maintenance.js         # 维保工具函数
pb/
├── pocketbase.exe               # PocketBase 二进制
└── pb_data/                     # SQLite 数据库文件
tests/
├── datasource.spec.js           # 数据源测试 (34 个)
└── utils.spec.js                # 工具函数测试 (23 个)
```

---

## 数据源模式切换

编辑 `src/config.js`:

```javascript
// 当前: PocketBase 模式
export const DATA_SOURCE_MODE = 'pocketbase'
export const POCKETBASE_URL = 'http://<your-pocketbase-host>:8090'

// 切回本地模式:
// DATA_SOURCE_MODE = 'local'
```

切换后无需修改任何视图或 API 文件，刷新即生效。

---

## 权限系统

| 操作 | admin | engineer | viewer |
|------|:-----:|:--------:|:------:|
| 查看设备/记录 | ✅ | ✅ | ✅ |
| 新增/编辑设备 | ✅ | ✅ | ❌ |
| 新增/编辑维保记录 | ✅ | ✅ | ❌ |
| 删除设备/记录 | ✅ | ❌ | ❌ |
| 数据导入 | ✅ | ❌ | ❌ |
| 数据导出 | ✅ | ✅ | ✅ |
| 用户管理 | ✅ | ❌ | ❌ |
| 操作日志 | ✅ | ❌ | ❌ |

控制层级: 路由守卫 → 菜单项 → 页面按钮，三层防护。

---

## PocketBase 管理后台

- 地址: `http://localhost:8090/_/`
- 超管账号: 请在首次部署 PocketBase 时自行创建，并使用强密码（不要把真实超管账号写进文档或代码）
- 集合: devices, maintenance_records, accounts, operation_logs
- 认证使用独立的 `accounts` 集合（base 类型），非 PocketBase 内置 users

---

## 开发约定

- 路由 Hash 模式，`el-menu` 用 `@select` 事件，不要用 `router` 属性
- 所有数据操作通过 `api/datasource/index.js` 入口，不直接调 `db.js`
- 新增数据源实现需与 `local.js` 保持接口一致
- 移动端适配使用 `isMobile` ref + 768px 断点
- PocketBase SDK 的 `sort` 参数只能引用集合中存在的字段

---

## 已知坑位

1. `el-menu` `router` 属性在 Hash 模式不生效
2. PocketBase 内置 `users` 集合（auth 类）无法添加自定义字段，改用 `accounts` 集合
3. `sort:'-created'` 在 base 集合上失败（无 created 字段）
4. `db.js` `getById()` 曾漏写 `await`
