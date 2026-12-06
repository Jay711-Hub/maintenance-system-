# 设备维保管理系统 — 稳定性诊断与重构方案

## 问题一：界面打不开 / 打开无数据

### 🔍 根因分析

#### 1.1 致命 Bug：PocketBase URL 拼接错误（第 1 优先级）

**文件**: [`src/main.js:14`](src/main.js:14)

```javascript
// ❌ 当前代码
pbUrl = `http://host:${DEFAULT_PB_PORT}`  // 硬编码字符串 "host"！

// ✅ 应该为
pbUrl = `http://${host}:${DEFAULT_PB_PORT}`
```

**影响**: 当通过局域网 IP（如 `192.168.1.100:3001`）访问时，PocketBase 请求发到 `http://host:8090`，DNS 解析失败 → **所有数据请求返回 `[]` 或 `null`** → 界面显示"无数据"。

**触发条件**: 任何非 localhost 的访问方式（局域网手机访问、Tailscale 等）。

---

#### 1.2 数据源覆盖冲突（第 2 优先级）

**文件**: [`src/main.js:9`](src/main.js:9) vs [`src/api/datasource/index.js:9`](src/api/datasource/index.js:9)

```
main.js 第 9 行:  IIFE 中设置 window.__MMS_PB_URL__
datasource/index.js 第 9 行: 再次设置 window.__MMS_PB_URL__ = POCKETBASE_URL（来自 config.js 的硬编码）
```

**冲突流程**:
1. `main.js` 的 IIFE 先执行，根据 `location.hostname` 动态设置 `__MMS_PB_URL__`
2. `datasource/index.js` 在 import 阶段执行，**覆盖**为 `config.js` 中的硬编码 `http://127.0.0.1:8090`
3. 最终 `__MMS_PB_URL__` 始终是 `http://127.0.0.1:8090`

**影响**: 动态检测 IP 的机制完全失效，局域网其他设备访问时永远连到 `127.0.0.1`（本机回环地址）。

---

#### 1.3 IndexedDB 迁移竞态条件（第 3 优先级）

**文件**: [`src/api/db.js:37-88`](src/api/db.js:37-88)

```javascript
// main.js
database.init()  // 异步迁移，不 await

// 紧接着 router 和组件开始渲染
app.use(router)
app.mount('#app')
```

**问题**: `database.init()` 返回的 Promise **没有被 await**。当组件在 `onMounted` 中调用 `getDevices()` 时，`ensureMigration()` 可能尚未完成。虽然 `ensureMigration` 会等待，但：

- 如果迁移过程中 Dexie 版本升级（从 v1 到 v2），Dexie 会触发 `upgrade` 事件
- 在升级完成前访问表，Dexie 可能抛出 `VersionError`
- 所有 `catch {}` 静默吞掉错误 → 返回空数组 → **界面显示无数据**

---

#### 1.4 空 catch 吞掉所有错误（第 4 优先级）

**整个 [`pocketbase.js`](src/api/datasource/pocketbase.js) 中所有 `catch {}` 和 `catch { return [] }`**

这是最严重的设计问题。**所有网络错误、数据库错误、权限错误全部被静默吞掉**，用户和开发者都无法知道发生了什么。

```javascript
// 遍布整个文件的模式
export async function getDevices() {
  try {
    // ...
  } catch {
    return []  // ❌ 错误被吞掉，UI 显示"无数据"
  }
}
```

**影响**: 
- PocketBase 服务未启动 → 静默返回 `[]` → 用户看到空列表
- 网络断开 → 静默返回 `[]` → 用户看到空列表
- 集合不存在 → 静默返回 `[]` → 用户看到空列表
- 权限不足 → 静默返回 `[]` → 用户看到空列表

---

#### 1.5 附件 Base64 导致 localStorage 溢出（第 5 优先级）

**文件**: [`src/views/MaintenanceForm.vue:192-207`](src/views/MaintenanceForm.vue:192-207)

附件通过 `FileReader.readAsDataURL` 转为 Base64 后存入数据库。一个 5MB 的照片转 Base64 后约 7MB。

- **PocketBase 模式**: PB 的 SQLite 对单条记录大小有限制，大 Base64 字符串导致写入失败
- **本地模式**: IndexedDB 也有存储上限（通常 50MB-无限，取决于浏览器）

**影响**: 上传大附件后，保存维保记录失败 → 整个页面可能卡死或白屏。

---

### 🛠️ 修复方案

| # | 问题 | 修复方式 | 难度 |
|---|------|----------|------|
| 1.1 | URL 拼接错误 | 改 `http://host:` 为 `http://${host}:` | ⭐ |
| 1.2 | 数据源覆盖冲突 | 移除 `datasource/index.js` 中的覆盖赋值 | ⭐ |
| 1.3 | 迁移竞态 | `main.js` 中 `await database.init()` 后再 mount | ⭐⭐ |
| 1.4 | 空 catch | 所有 API 函数添加错误上报，区分"网络错误"和"无数据" | ⭐⭐ |
| 1.5 | 附件过大 | PocketBase 模式使用 PB 文件上传 API，本地模式限制单文件 ≤2MB | ⭐⭐⭐ |

---

## 问题二：修 A 坏 B — 系统性不稳定

### 🔍 根因分析

#### 2.1 没有分层架构，API 层直接透传（架构缺陷）

**文件**: [`src/api/devices.js`](src/api/devices.js), [`src/api/maintenance.js`](src/api/maintenance.js), [`src/api/user.js`](src/api/user.js)

```javascript
// devices.js — 完全透传，没有任何业务逻辑
import { getDevices, ... } from './datasource'
export { getDevices, ... }  // 仅仅是 re-export
```

**问题**: API 层本应是业务逻辑的守护者，但现在它只是一个"透明代理"。任何对数据源层的修改都会直接暴露给所有组件。例如：

- 修改 `local.js` 中 `getDevices` 的返回格式 → 所有使用 `getDevices` 的组件都需要修改
- 在 `pocketbase.js` 中添加新字段 → 组件可能因为字段不存在而崩溃

**对比**: 试用样机管理系统有 `field-mapping.js` 做隔离，而本项目完全没有。

---

#### 2.2 组件直接依赖数据源层（耦合严重）

**文件**: [`src/views/DataManager.vue:69`](src/views/DataManager.vue:69), [`src/views/OperationLog.vue:41`](src/views/OperationLog.vue:41), [`src/views/UserManager.vue:92`](src/views/UserManager.vue:92)

```javascript
// DataManager.vue — 跳过 API 层，直接调用数据源层！
import { getDataSummary, exportAllData, importData } from '../api/datasource'

// OperationLog.vue — 同样跳过 API 层
import { getLogs } from '../api/datasource'
```

**影响**: 
- API 层（`devices.js`/`maintenance.js`/`user.js`）形同虚设
- 修改数据源层接口 → 需要修改所有直接引用的组件
- 无法在 API 层做统一的错误处理、数据转换、缓存

---

#### 2.3 无状态管理，组件间数据不一致

**文件**: [`src/stores/user.js`](src/stores/user.js)

Store 只管理了用户状态。设备列表、维保记录等数据**没有全局状态管理**，每个组件各自独立加载：

- `DeviceList.vue` 加载一次设备列表
- `Dashboard.vue` 又加载一次
- 添加维保记录后，`DeviceDetail.vue` 重新加载，但 `Dashboard.vue` 不会刷新

**影响**: 
- 在 A 页面修改数据 → 切换到 B 页面看到旧数据
- 多次重复请求浪费带宽
- 数据一致性无法保证

---

#### 2.4 无错误边界，一个组件崩溃拖垮整个页面

**文件**: [`src/App.vue`](src/App.vue)

```vue
<template>
  <router-view />  <!-- 没有错误边界 -->
</template>
```

Vue 3 提供了 `onErrorCaptured` 生命周期，但项目没有使用。任何一个子组件抛出未捕获的错误，都会导致整个页面白屏。

**典型场景**:
- `DeviceDetail.vue` 中 `parsedContent()` 解析失败 → 模板渲染错误 → 整个页面白屏
- `Dashboard.vue` 中 `getStatus()` 传入无效日期 → 计算属性抛出异常 → 仪表盘白屏

---

#### 2.5 无单元测试覆盖核心业务逻辑

**测试现状**: 只有 3 个测试文件，覆盖了工具函数和数据源层的基础 CRUD。

**未覆盖的关键路径**:
- 路由守卫逻辑（`router/index.js`）
- Store 状态管理（`stores/user.js`）
- 所有视图组件的渲染逻辑
- 附件上传和 Base64 转换
- 维保日期自动计算与设备更新的联动

**影响**: 修改任何代码都无法通过测试验证是否破坏了其他功能。

---

#### 2.6 副作用函数重新赋值（危险模式）

**文件**: [`src/api/datasource/local.js:172-223`](src/api/datasource/local.js:172-223)

```javascript
// 极其危险的模式：重新赋值已导出的函数
const _addDevice = addDevice
addDevice = async function(data) {  // ❌ 重新赋值 import 的函数
  const result = await _addDevice(data)
  await writeLog('新增设备', ...)
  return result
}
```

**问题**: 
- ES Module 的 `export` 是只读绑定，运行时重新赋值可能不生效
- 不同模块的 import 顺序不同，可能导致某些模块拿到的是原始函数（无日志记录）
- 调试时极难追踪：`addDevice` 指向哪个版本取决于模块加载顺序

---

### 🛠️ 修复方案

| # | 问题 | 修复方式 | 难度 |
|---|------|----------|------|
| 2.1 | API 层透传 | API 层添加数据校验、错误处理、日志记录 | ⭐⭐ |
| 2.2 | 组件直接依赖数据源 | 所有组件统一通过 `src/api/` 下的模块访问数据 | ⭐ |
| 2.3 | 无状态管理 | 添加设备/维保记录的 Store，实现数据共享和自动刷新 | ⭐⭐⭐ |
| 2.4 | 无错误边界 | App.vue 添加 `onErrorCaptured` + 全局错误提示 | ⭐ |
| 2.5 | 测试覆盖不足 | 补充核心业务流程的单元测试 | ⭐⭐⭐ |
| 2.6 | 函数重新赋值 | 改用装饰器模式或显式调用日志函数 | ⭐ |

---

## 三、重构方案对比

### 方案 A：渐进式重构（推荐 ✅）

在现有代码基础上，分阶段修复问题，最小化业务中断。

| 阶段 | 内容 | 预计工时 | 风险 |
|------|------|----------|------|
| **S1** | 修复致命 Bug（URL、覆盖冲突、迁移竞态） | 1 天 | 低 |
| **S2** | 添加错误边界 + 统一错误处理 | 2 天 | 低 |
| **S3** | 重构 API 层（添加校验/转换/日志） | 3 天 | 中 |
| **S4** | 添加全局状态管理（设备/维保 Store） | 3 天 | 中 |
| **S5** | 补充测试 + 修复函数重赋值 | 3 天 | 低 |
| **S6** | UI 界面优化 | 5 天 | 低 |
| **合计** | | **约 17 天** | |

### 方案 B：局部替换（中等力度）

保留后端 PocketBase 和数据库结构，前端使用更成熟的 UI 框架替换 Element Plus。

| 替换方向 | 说明 | 优点 | 缺点 |
|----------|------|------|------|
| **Element Plus → Naive UI** | 同级别的 Vue 3 UI 库 | 组件更现代，TypeScript 支持更好 | 需要重写所有模板 |
| **Element Plus → Ant Design Vue** | 企业级设计语言 | 设计一致性更好，表格功能强大 | 学习成本，迁移成本 |
| **Vite 8 保持不变** | 构建工具无需更换 | 已经是较新版本 | — |

### 方案 C：框架级更换（大力度）

| 方向 | 说明 | 适用场景 |
|------|------|----------|
| **Vue 3 → React 18 + Ant Design** | 完全更换前端框架 | 团队 React 经验更丰富 |
| **Vue 3 → Nuxt 3** | 添加 SSR/SSG 能力 | 需要 SEO 或更快的首屏加载 |
| **PocketBase → Supabase** | 更换后端 | 需要更完善的后端能力（RLS、实时订阅） |

**不建议采用方案 C**，原因：
1. 当前系统规模不大，框架级更换投入产出比低
2. 核心问题在代码质量而非框架选择
3. Vue 3 + Element Plus 完全能满足需求

---

## 四、推荐方案：渐进式重构 + UI 优化

### 4.1 第一阶段：修复致命 Bug（1 天）

#### 修复 1：URL 拼接错误

[`src/main.js:14`](src/main.js:14) 修改：
```javascript
// 修复前
pbUrl = `http://host:${DEFAULT_PB_PORT}`

// 修复后
pbUrl = `http://${host}:${DEFAULT_PB_PORT}`
```

#### 修复 2：移除数据源覆盖冲突

[`src/api/datasource/index.js:9`](src/api/datasource/index.js:9) 移除：
```javascript
// 删除这一行 — main.js 的 IIFE 已经设置了正确的 URL
// window.__MMS_PB_URL__ = POCKETBASE_URL
```

#### 修复 3：确保迁移完成后再挂载

[`src/main.js:31`](src/main.js:31) 修改：
```javascript
// 修复前
database.init()

// 修复后
database.init().then(() => {
  app.use(ElementPlus, { locale: zhCn })
  app.use(router)
  app.mount('#app')
}).catch(err => {
  console.error('[MMS] 数据库初始化失败:', err)
  // 显示错误页面而不是白屏
  document.body.innerHTML = `<div style="...">数据库初始化失败: ${err.message}</div>`
})
```

#### 修复 4：空 catch 改为错误上报

[`src/api/datasource/pocketbase.js`](src/api/datasource/pocketbase.js) 全局修改：
```javascript
// 修复前
catch { return [] }

// 修复后
catch (err) {
  console.error(`[PB] getDevices 失败:`, err?.message || err)
  // 开发环境抛出错误，生产环境返回空数组
  if (import.meta.env.DEV) throw err
  return []
}
```

### 4.2 第二阶段：架构加固（5 天）

#### 2.1 添加全局错误边界

[`src/App.vue`](src/App.vue) 新增：
```vue
<script setup>
import { onErrorCaptured, ref } from 'vue'
import { ElMessage } from 'element-plus'

const hasError = ref(false)
const errorMessage = ref('')

onErrorCaptured((err, instance, info) => {
  console.error('[App] 未捕获错误:', err, info)
  errorMessage.value = err.message || '未知错误'
  hasError.value = true
  ElMessage.error(`系统异常: ${err.message}`)
  return false  // 阻止错误继续传播
})
</script>

<template>
  <router-view v-if="!hasError" />
  <div v-else class="error-page">
    <h2>系统出现异常</h2>
    <p>{{ errorMessage }}</p>
    <el-button @click="hasError = false; errorMessage = ''">重试</el-button>
  </div>
</template>
```

#### 2.2 修复函数重赋值问题

[`src/api/datasource/local.js`](src/api/datasource/local.js) 重构：
```javascript
// 修复前：重新赋值导出函数
const _addDevice = addDevice
addDevice = async function(data) { ... }

// 修复后：使用包装函数模式
export async function addDevice(data) {
  const result = await addDeviceInternal(data)
  await writeLog('新增设备', ...)
  return result
}

async function addDeviceInternal(data) {
  return devicesCol.add(data)
}
```

#### 2.3 统一组件数据访问路径

所有组件统一通过 `src/api/` 访问，禁止直接引用 `src/api/datasource/`：

```javascript
// ✅ 正确
import { getDevices } from '@/api/devices'
import { getLogs } from '@/api/user'  // 需要在 user.js 中导出 getLogs

// ❌ 禁止
import { getLogs } from '@/api/datasource'
```

### 4.3 第三阶段：UI 界面优化（5 天）

#### 3.1 整体视觉升级

| 模块 | 当前问题 | 优化方案 |
|------|----------|----------|
| **登录页** | 紫色渐变略显过时 | 改为医疗行业风格的蓝白渐变 + 设备图标装饰 |
| **侧边栏** | 深色主题偏沉闷 | 改为浅色主题 + 蓝色高亮，或提供主题切换 |
| **仪表盘** | 纯数字卡片，信息密度低 | 添加趋势箭头、迷你图表、进度环 |
| **设备列表** | 表格样式简陋 | 添加卡片视图模式（移动端默认）、状态标签彩色化 |
| **设备详情** | 时间线样式简单 | 添加步骤条、状态时间线动画 |
| **维保表单** | 字段排列松散 | 分组卡片化、智能默认值、联动提示 |
| **空状态** | 无数据时显示空表格 | 添加插画风格的空状态引导 |

#### 3.2 具体 UI 改造建议

**仪表盘改造**:
```
当前: 4 个数字卡片 + 2 个表格
改造后:
├── 顶部: 统计卡片（带趋势箭头和迷你柱状图）
├── 中部: 维保日历（本月到期高亮标记）
├── 下部左: 近期维保提醒（表格）
└── 下部右: 最近维保记录（列表）
```

**设备列表改造**:
```
当前: 纯表格
改造后:
├── 桌面端: 增强表格（可自定义列、行内编辑）
├── 移动端: 卡片列表（滑动操作：编辑/删除）
└── 顶部: 高级筛选栏（状态、类别、日期范围）
```

**颜色系统优化**:
```scss
// 当前: 使用 Element Plus 默认色
// 优化后: 医疗行业配色方案
$primary: #2B6CB0;      // 深蓝 — 专业感
$success: #38A169;      // 绿色 — 正常/已完成
$warning: #D69E2E;      // 橙色 — 即将到期
$danger: #E53E3E;       // 红色 — 已过期
$info: #718096;         // 灰色 — 未设置
```

#### 3.3 交互体验优化

| 优化点 | 说明 |
|--------|------|
| **骨架屏** | 数据加载时显示骨架屏，而非 loading 旋转 |
| **乐观更新** | 添加/编辑/删除操作先更新 UI，再发请求 |
| **键盘快捷键** | Ctrl+S 保存、ESC 取消、Enter 提交 |
| **批量操作** | 表格支持多选后批量删除/导出 |
| **拖拽排序** | 维保记录支持拖拽调整顺序 |
| **无限滚动** | 移动端列表使用无限滚动替代分页 |
| **过渡动画** | 页面切换、弹窗、列表更新添加平滑过渡 |

---

## 五、实施路线图

```
第 1 天  ── 修复致命 Bug（URL、覆盖冲突、迁移竞态）
              ↓
第 2-3 天 ── 添加错误边界 + 统一错误处理 + 修复空 catch
              ↓
第 4-6 天 ── 重构 API 层 + 修复函数重赋值 + 统一数据访问路径
              ↓
第 7-9 天 ── 添加全局状态管理（设备/维保 Store）
              ↓
第 10-12天 ─ 补充单元测试 + 集成测试
              ↓
第 13-17天 ─ UI 界面优化（主题、布局、交互、移动端）
```

---

## 六、总结

| 问题 | 严重程度 | 根因 | 修复难度 |
|------|----------|------|----------|
| 界面无数据 | 🔴 致命 | URL 拼接错误 + 空 catch 吞错误 | ⭐ 简单 |
| 界面打不开 | 🔴 致命 | 无错误边界 + 迁移竞态 | ⭐ 简单 |
| 修 A 坏 B | 🟠 严重 | API 层透传 + 组件直接依赖数据源 | ⭐⭐ 中等 |
| 修 A 坏 B | 🟠 严重 | 无状态管理 + 数据不一致 | ⭐⭐⭐ 较复杂 |
| 修 A 坏 B | 🟡 一般 | 函数重赋值 + 测试覆盖不足 | ⭐⭐ 中等 |

**核心建议**: 
1. **不要更换框架** — Vue 3 + Element Plus 完全够用，问题在代码质量
2. **先修致命 Bug** — URL 错误和空 catch 是导致"无数据"的元凶
3. **再加架构防护** — 错误边界、统一错误处理、API 层加固
4. **最后优化 UI** — 在系统稳定后再进行视觉升级

详细代码修改方案见 [`DEVELOPMENT_PLAN.md`](DEVELOPMENT_PLAN.md) 的阶段一内容。
