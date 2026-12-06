# 开发日志 — 设备维保管理系统

> 2026年6月22日 — 6月24日

---

## 6月24日

### PocketBase 部署上线
- 下载 PocketBase v0.39.4 至 `pb/pocketbase.exe`
- 启动服务端口 8090，创建 4 个集合: devices, maintenance_records, accounts, operation_logs
- 创建管理员账号: admin（初始密码请在首次登录后立即修改为强密码）
- 前端切换到 pocketbase 模式，局域网多设备数据共享验证通过

### 调试修复
- `pocketbase.js` 中 `sort: '-created'` 引用不存在字段 → 移除排序参数
- Dashboard `Promise.all` 单点故障 → 改为独立 try-catch
- 认证集合从 PocketBase 内置 `users`（auth 类，无法自定义字段）→ `accounts`（base 类）

### 数据迁移
- 从 JSON 备份文件导入历史数据至 PocketBase
- 清理重复管理员账号

---

## 6月23日

### 菜单导航修复
- **问题**: 侧边栏菜单点击无响应
- **根因**: `el-menu` `router` 属性在 Element Plus 2.14 + Hash 模式下事件异常
- **修复**: `AppLayout.vue` 改用 `@select="handleMenuSelect"` + `router.push(index)`

### 阶段一: 数据源抽象层
- **目标**: 前端不关心数据来源，通过配置一键切换
- **新增**: `src/config.js`, `src/api/datasource/{index,local,remote}.js`
- **重构**: `api/devices.js`, `api/maintenance.js`, `api/user.js` 委托给数据源层
- **Bug**: `db.js` `getById()` 漏写 `await` 导致 `|| null` 永不生效，已修复
- **Bug**: `DataManager.vue` 重复 `new Dexie()` 实例，已修复

### 自动测试系统
- 引入 Vitest + jsdom + fake-indexeddb
- 3 个测试文件，59 个测试用例，全部通过
- 新增命令: `npm run test` / `test:watch` / `test:ui`

### 阶段二: 3 级权限系统
- **角色**:
  - admin — 全部权限 + 用户管理 + 操作日志
  - engineer — 编辑设备/维保记录，不可删除
  - viewer — 只读查看 + 导出
- **实现**: 路由守卫 (meta.roles) + UI 按钮 (v-if) + 菜单项 (v-if)
- **新增**: `UserManager.vue` 用户管理页面 (admin only)

### 阶段三: 响应式 + PWA
- **响应式**: 768px 断点，移动端侧栏浮动抽屉、表单单列、表格精简列、卡片竖排
- **PWA**: vite-plugin-pwa，Service Worker 自动生成，支持离线缓存
- 手机连公司 WiFi 即可通过局域网 IP 访问

### PocketBase 三模式数据源
- **新增**: `src/api/datasource/pocketbase.js` 完整实现
- **模式**: `local` (IndexedDB 默认) / `pocketbase` (局域网或云) / `remote` (预留)
- 切换方式: 修改 `src/config.js` 一行即生效
- PocketBase SDK 已集成，等服务器部署即可启用

### Excel 导出 + 操作日志
- **导出**: 从 CSV 升级为 .xlsx (SheetJS)，中文无乱码，自动列宽
- **操作日志**: CRUD 操作自动记录，`OperationLog.vue` 管理页面 (admin only)
- `db.js` v2 升级，新增 `operation_logs` 表

### 任务文件清单

| 状态 | 功能 | 文件数 |
|:--:|------|:--:|
| ✅ | 数据源抽象层 | 4 新 / 3 改 |
| ✅ | 3 级权限 | 1 新 / 6 改 |
| ✅ | 响应式 + PWA | 1 新 / 8 改 |
| ✅ | PocketBase 数据源 | 1 新 / 2 改 |
| ✅ | Excel 导出 | 1 改 |
| ✅ | 操作日志 | 1 新 / 4 改 |
| ✅ | 测试系统 | 4 新 / 2 改 |

---

## 待完成

| 项目 | 状态 |
|------|:--:|
| Tailscale / Cloudflare Tunnel 异网访问 | ⬜ 待定 |

---

## 构建 & 测试记录

| 时间 | 构建 | 测试 |
|------|:--:|:--:|
| 2026-06-23 阶段性构建 | ✅ 通过 | ✅ 59/59 |
| 2026-06-24 PocketBase 上线 | ✅ 通过 | ✅ 59/59 |
