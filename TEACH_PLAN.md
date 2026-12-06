# 🎓 设备维保管理系统 — 从零学会用AI开发

> 屈工您好！这份文档是专门为您写的，不用代码基础也能看懂。
> 我会用修机器的比喻来解释软件概念，让您不仅会用AI修Bug，还能真正理解系统是怎么工作的。

---

## 第1课：这个系统是干什么的？🗺️

### 用修机器的比喻理解

想象您有一个**工具箱**（就是这个系统），里面有几个工具：

| 工具 | 对应系统功能 | 干什么用 |
|------|-------------|----------|
| 📋 **设备台账本** | 设备管理 | 记录每台设备的信息：叫什么、在哪家医院、什么型号、什么时候该保养 |
| 📝 **保养记录本** | 维保记录 | 每次去保养设备，记下来：哪天去的、做了啥、有没有问题 |
| ⏰ **闹钟提醒** | 仪表盘 | 提醒你哪些设备快到期该保养了、哪些已经过期了 |
| 📊 **报表工具** | Excel导出 | 把保养记录导出成表格，发给领导或存档 |
| 🔐 **门禁系统** | 用户权限 | 谁可以登录、谁能添加/修改/删除数据 |
| 📦 **搬家工具** | 数据导入导出 | 换电脑时把数据打包带走 |

### 系统长什么样？

```
┌─────────────────────────────────────────────┐
│  登录页面 ──→ 输入用户名密码进入系统          │
└─────────────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────┐
│  主界面（左侧菜单 + 右侧内容区）              │
│  ┌──────────┐  ┌──────────────────────────┐ │
│  │ 📊 仪表盘 │  │  这里显示具体内容          │ │
│  │ 📋 设备   │  │  比如：设备列表、保养记录   │ │
│  │ 📤 导出   │  │  添加设备表单等            │ │
│  │ ⚙️ 管理   │  │                          │ │
│  └──────────┘  └──────────────────────────┘ │
└─────────────────────────────────────────────┘
```

---

## 第2课：系统的"骨架"是什么样的？🏗️

### 用工厂流水线来比喻

想象一条**设备维修流水线**：

```
┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐
│  操作面板  │ → │  控制台   │ → │  仓库管理  │ → │  实际仓库  │
│ (网页界面) │   │ (API层)  │   │ (数据源层) │   │ (数据库)  │
└──────────┘    └──────────┘    └──────────┘    └──────────┘
```

### 每一层是干什么的？

#### 第1层：操作面板（网页界面）— `src/views/` 文件夹

```
就像工厂里的触摸屏操作面板
你点按钮、填表单、看数据，都是在这一层
```

**包含的文件**（每个文件就是一个"操作面板"）：
- [`Login.vue`](src/views/Login.vue) — 登录界面
- [`Dashboard.vue`](src/views/Dashboard.vue) — 仪表盘（概览）
- [`DeviceList.vue`](src/views/DeviceList.vue) — 设备列表
- [`DeviceForm.vue`](src/views/DeviceForm.vue) — 添加/编辑设备
- [`DeviceDetail.vue`](src/views/DeviceDetail.vue) — 设备详情
- [`MaintenanceForm.vue`](src/views/MaintenanceForm.vue) — 添加/编辑维保记录
- [`ExportView.vue`](src/views/ExportView.vue) — 导出Excel
- [`DataManager.vue`](src/views/DataManager.vue) — 数据导入导出
- [`UserManager.vue`](src/views/UserManager.vue) — 用户管理
- [`OperationLog.vue`](src/views/OperationLog.vue) — 操作日志

#### 第2层：控制台（API层）— `src/api/` 文件夹

```
就像工厂里的中控台
操作面板把指令发给中控台，中控台决定怎么处理
```

**包含的文件**：
- [`devices.js`](src/api/devices.js) — 处理"设备"相关的指令
- [`maintenance.js`](src/api/maintenance.js) — 处理"维保记录"相关的指令
- [`user.js`](src/api/user.js) — 处理"用户"相关的指令
- [`db.js`](src/api/db.js) — 本地数据库的管理员

#### 第3层：仓库管理（数据源层）— `src/api/datasource/` 文件夹

```
就像工厂的仓库管理员
中控台告诉仓库管理员"我要这个数据"，管理员去仓库取
```

**包含的文件**：
- [`index.js`](src/api/datasource/index.js) — 仓库调度员（决定用哪个仓库）
- [`local.js`](src/api/datasource/local.js) — 本地仓库（IndexedDB，存在浏览器里）
- [`pocketbase.js`](src/api/datasource/pocketbase.js) — 服务器仓库（PocketBase，存在另一台电脑上）
- [`remote.js`](src/api/datasource/remote.js) — 云端仓库（还没建好）

#### 第4层：实际仓库（数据库）

```
真正的数据存在这里
```

两种选择：
1. **IndexedDB** — 存在你当前用的这台电脑的浏览器里（本地模式）
2. **PocketBase** — 存在另一台电脑上（服务器模式），大家都能访问

### 数据是怎么流动的？

```
你点"查看设备列表"
    ↓
DeviceList.vue 喊：getDevices() 我要设备数据！
    ↓
devices.js（中控台）接到指令
    ↓
datasource/index.js（仓库调度员）看看用哪个仓库
    ↓
如果是 local 模式 → local.js（本地仓库管理员）去 IndexedDB 取数据
如果是 pocketbase 模式 → pocketbase.js（服务器仓库管理员）去 PocketBase 取数据
    ↓
数据原路返回 → 显示在网页上
```

---

## 第3课：为什么界面会打不开/无数据？🔍

### Bug 1：URL 写错了（最致命的错误）

#### 用修机器的比喻

```
想象你有一台对讲机，要跟仓库管理员通话
对讲机上有个拨号盘，你要拨对号码才能通话

现在的情况是：
你在车间（电脑）里用对讲机拨号，拨的是 "host" 这个单词
而不是拨 "192.168.1.100" 这个号码
所以永远打不通！
```

#### 具体是哪里错了？

**文件**: [`src/main.js`](src/main.js) **第14行**

```javascript
// ❌ 写错了（当前代码）
pbUrl = `http://host:${DEFAULT_PB_PORT}`
// 这行代码的意思是：去连接一个叫 "host" 的电脑
// 但世界上没有叫 "host" 的电脑，所以永远连不上

// ✅ 应该这样写
pbUrl = `http://${host}:${DEFAULT_PB_PORT}`
// 这行代码的意思是：去连接 "当前这台电脑"（比如 192.168.1.100）
// ${host} 外面的花括号意思是"把变量的值填在这里"
```

#### 为什么会出现这个错误？

写代码的人想用变量 `host`（它存着当前电脑的IP地址），但忘了加 `$` 符号。

在 JavaScript 中：
- `http://host:8090` → 字符串 "host"，就是单词 host
- `http://${host}:8090` → 变量 host 的值，比如 `http://192.168.1.100:8090`

#### 什么时候会触发这个Bug？

| 访问方式 | 会不会出问题 | 原因 |
|----------|-------------|------|
| 在本机用 `localhost:3001` 访问 | ✅ 正常 | 第11行有单独的判断 |
| 在本机用 `127.0.0.1:3001` 访问 | ✅ 正常 | 同上 |
| **用局域网IP访问**（如 `192.168.1.100:3001`） | ❌ **无数据** | 走到第14行，连不上 "host" |
| **用手机访问** | ❌ **无数据** | 同上 |
| **用Tailscale远程访问** | ❌ **无数据** | 同上 |

### Bug 2：两个调度员在打架

#### 用修机器的比喻

```
系统启动时，有两个人在设置对讲机的频道：
1. main.js 说："我根据当前网络情况，自动设置频道为 192.168.1.100:8090"
2. datasource/index.js 说："不行！我就要用 127.0.0.1:8090！"

结果是：第2个人覆盖了第1个人的设置
最终频道永远是 127.0.0.1:8090（本机地址）
局域网其他设备永远连不上
```

#### 具体是哪里错了？

**文件**: [`src/api/datasource/index.js`](src/api/datasource/index.js) **第9行**

```javascript
// ❌ 这行代码覆盖了 main.js 中动态检测到的正确地址
window.__MMS_PB_URL__ = POCKETBASE_URL
// POCKETBASE_URL 在 config.js 中写死了：'http://127.0.0.1:8090'
```

**文件**: [`src/config.js`](src/config.js) **第3行**

```javascript
// 这里写死了地址
export const POCKETBASE_URL = 'http://127.0.0.1:8090'
```

#### 修复方法

**删除** [`src/api/datasource/index.js`](src/api/datasource/index.js) 的第9行，让 `main.js` 中动态检测的地址生效。

### Bug 3：数据库还没准备好就干活

#### 用修机器的比喻

```
你刚打开仓库门，还没把货架摆好
就有人冲进来说"我要拿货！"
仓库管理员说"货架都没好，拿什么拿"
然后就不理你了，你看到的是空荡荡的仓库
```

#### 具体是哪里错了？

**文件**: [`src/main.js`](src/main.js) **第31行**

```javascript
// ❌ 当前代码
database.init()  // 说"去初始化数据库"
// 但没等它完成，就继续往下走了

app.use(ElementPlus)
app.use(router)
app.mount('#app')  // 页面开始显示
// 这时候数据库可能还没准备好！
```

#### 修复方法

```javascript
// ✅ 修复后
database.init().then(() => {
  // 等数据库准备好了，再显示页面
  app.use(ElementPlus)
  app.use(router)
  app.mount('#app')
}).catch(err => {
  // 如果数据库初始化失败，显示错误信息，而不是白屏
  console.error('数据库初始化失败:', err)
  document.body.innerHTML = `<div style="...">数据库启动失败: ${err.message}</div>`
})
```

### Bug 4：所有错误都被"静音"了

#### 用修机器的比喻

```
仓库管理员有个坏习惯：
每次去取货，如果出了什么问题（比如货架倒了、路不通）
他就不声不响地回来，告诉你"仓库是空的"
而不是说"货架倒了，我拿不到货！"

所以你永远不知道仓库到底有没有货
还是仓库出了问题
```

#### 具体是哪里错了？

**整个文件** [`src/api/datasource/pocketbase.js`](src/api/datasource/pocketbase.js) 里，**每个函数**都有这个问题：

```javascript
// 以 getDevices 为例（第22-30行）
export async function getDevices() {
  try {
    const client = getClient()
    const records = await client.collection('devices').getFullList()
    return records.map(mapRecord)
  } catch {
    return []  // ❌ 不管什么错误，都返回空数组
    // PocketBase 没启动 → 返回 []
    // 网络断了 → 返回 []
    // 权限不够 → 返回 []
    // 集合不存在 → 返回 []
    // 你永远不知道是哪种情况！
  }
}
```

#### 修复方法

```javascript
// ✅ 修复后
export async function getDevices() {
  try {
    const client = getClient()
    const records = await client.collection('devices').getFullList()
    return records.map(mapRecord)
  } catch (err) {
    // 把错误打印到控制台，方便排查
    console.error('[PocketBase] 获取设备列表失败:', err.message || err)
    // 开发时让错误显示出来，方便调试
    if (import.meta.env.DEV) throw err
    return []
  }
}
```

---

## 第4课：为什么修A坏B？🔄

### 用修机器的比喻

```
想象一台复杂的机器，所有零件都直接焊在一起：
你要换一个螺丝（修A），结果把旁边的电线扯断了（坏B）
因为所有东西都连在一起，没有"接口"可以单独拆装
```

### 根本原因1：API层只是个"透明管道"

**文件**: [`src/api/devices.js`](src/api/devices.js)

```javascript
// 整个文件就这几行
import { getDevices, ... } from './datasource'
export { getDevices, ... }
// 就像一根透明水管，水（数据）直接流过去，没有任何处理
```

**问题**：如果数据源层改了数据格式，所有用这些数据的组件都要改。

**打个比方**：
```
仓库管理员说："以后设备编号不叫 id 了，叫 deviceId"
↓
因为中间没有转换层
↓
所有显示设备编号的地方都要改代码
↓
漏改一个地方就出Bug
```

### 根本原因2：组件直接找仓库管理员

**文件**: [`src/views/DataManager.vue`](src/views/DataManager.vue) **第69行**

```javascript
// ❌ 跳过中控台，直接找仓库管理员
import { getDataSummary, exportAllData, importData } from '../api/datasource'
// 应该通过 API 层访问
```

**打个比方**：
```
操作面板不通过中控台，直接对仓库管理员喊话
中控台完全不知道发生了什么
以后想在中控台加个"操作日志"功能，根本加不了
```

### 根本原因3：没有"保险丝"

**文件**: [`src/App.vue`](src/App.vue)

```vue
<template>
  <router-view />  <!-- 没有保险丝！ -->
</template>
```

**打个比方**：
```
整个电路没有保险丝
任何一个灯泡烧了（组件崩溃）
整个房子的电都断了（页面白屏）
```

### 根本原因4：函数"狸猫换太子"

**文件**: [`src/api/datasource/local.js`](src/api/datasource/local.js) **第168-186行**

```javascript
// 先把原来的函数存起来
const _addDevice = addDevice

// 然后用新函数替换原来的
addDevice = async function(data) {
  const result = await _addDevice(data)  // 调用原来的
  await writeLog('新增设备', ...)        // 加了个日志功能
  return result
}
```

**问题**：这种"狸猫换太子"的做法，在 JavaScript 中可能不生效，取决于其他文件什么时候引入这个模块。有时候有日志，有时候没日志，非常难排查。

---

## 第5课：手把手修复计划 📋

### 准备工作：认识你的工具

#### VS Code 插件推荐

| 插件名 | 干什么用 | 为什么需要 |
|--------|---------|-----------|
| **Chinese Language Pack** | VS Code 中文界面 | 看菜单不费劲 |
| **Vue Language Features** | Vue 代码高亮和提示 | 写 Vue 文件时能自动补全 |
| **GitLens** | 查看代码修改历史 | 知道谁改了哪行代码 |
| **Error Lens** | 错误信息直接显示在代码行上 | 不用鼠标悬停就能看到错误 |

#### 怎么安装插件？

1. 打开 VS Code
2. 点击左侧的"扩展"图标（四个方块）
3. 在搜索框输入插件名
4. 点击"安装"

### 修复步骤（按顺序来）

#### 第1步：修复URL错误（5分钟）

**改什么**: [`src/main.js`](src/main.js) 第14行

```
改前: pbUrl = `http://host:${DEFAULT_PB_PORT}`
改后: pbUrl = `http://${host}:${DEFAULT_PB_PORT}`
```

**怎么改**:
1. 在 VS Code 中打开 `src/main.js`
2. 找到第14行
3. 在 `host` 前面加一个 `$` 符号
4. 保存文件

#### 第2步：删除冲突的代码（1分钟）

**改什么**: [`src/api/datasource/index.js`](src/api/datasource/index.js) 第9行

```
删除这一整行: window.__MMS_PB_URL__ = POCKETBASE_URL
```

#### 第3步：让数据库初始化完成后再显示页面（10分钟）

**改什么**: [`src/main.js`](src/main.js) 第31-42行

把原来的：
```javascript
database.init()

const app = createApp(App)
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}
app.use(ElementPlus, { locale: zhCn })
app.use(router)
app.mount('#app')
```

改成：
```javascript
const app = createApp(App)
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}
app.use(ElementPlus, { locale: zhCn })
app.use(router)

// 等数据库准备好了再显示页面
database.init().then(() => {
  app.mount('#app')
}).catch(err => {
  console.error('数据库初始化失败:', err)
  document.body.innerHTML = '数据库启动失败，请刷新页面重试'
})
```

#### 第4步：让错误"说话"（30分钟）

**改什么**: [`src/api/datasource/pocketbase.js`](src/api/datasource/pocketbase.js) 中所有的 `catch {` 

把每个 `catch {` 改成 `catch (err) { console.error(...)`

比如：
```javascript
// 改前
catch { return [] }

// 改后
catch (err) {
  console.error('[PB] 获取设备列表失败:', err?.message || err)
  return []
}
```

#### 第5步：添加"保险丝"（15分钟）

**改什么**: [`src/App.vue`](src/App.vue)

在 `<script setup>` 中添加：
```javascript
import { onErrorCaptured, ref } from 'vue'

const hasError = ref(false)
const errorMessage = ref('')

onErrorCaptured((err, instance, info) => {
  console.error('捕获到错误:', err, info)
  errorMessage.value = err.message || '未知错误'
  hasError.value = true
  return false
})
```

在 `<template>` 中修改：
```vue
<template>
  <div v-if="hasError" class="error-page">
    <h2>系统出了点问题</h2>
    <p>{{ errorMessage }}</p>
    <button @click="hasError = false">重试</button>
  </div>
  <router-view v-else />
</template>
```

---

## 第6课：教您怎么用AI继续开发 🎯

### 核心原则

```
您 = 提出需求的人 + 检查结果的人
AI = 写代码的人 + 解释代码的人

您不需要会写代码
但您需要学会：
1. 怎么把需求说清楚
2. 怎么检查AI做得好不好
3. 怎么让AI解释它做了什么
```

### 怎么跟AI提需求（模板）

```
【我要做什么】
在设备列表页面，添加一个"按医院名称筛选"的功能

【具体描述】
1. 在搜索框旁边加一个下拉菜单
2. 下拉菜单里显示所有医院名称
3. 选中某个医院后，表格只显示该医院的设备

【相关文件】
src/views/DeviceList.vue（设备列表页面）
src/api/devices.js（设备相关的API）
```

### 怎么让AI解释代码

```
"请用大白话解释一下这段代码是干什么的"
"这行代码为什么要这样写？"
"如果我把这个数字从10改成20，会有什么影响？"
"这个函数是做什么用的？"
```

### 怎么检查AI的工作

```
1. 让AI先解释它要改什么（不要直接改）
2. 你理解了再让AI动手
3. 改完后让AI总结改了哪些文件、每处改了什么
4. 运行测试看看有没有问题
```

### 常用命令速查

| 命令 | 干什么用 | 在哪里运行 |
|------|---------|-----------|
| `npm run dev` | 启动开发服务器，预览系统 | VS Code 终端 |
| `npm run test` | 运行所有测试 | VS Code 终端 |
| `npm run build` | 打包系统，生成最终文件 | VS Code 终端 |
| `npm run serve` | 启动 PocketBase 服务器 | VS Code 终端 |

### 怎么运行这些命令

1. 在 VS Code 中按 `Ctrl + ``（反引号）打开终端
2. 输入 `cd D:\Workbuddy\maintenance-system` 按回车（进入项目目录）
3. 输入 `npm run dev` 按回车（启动开发服务器）
4. 浏览器会自动打开 `http://localhost:3001`

---

## 附录：常见术语解释

| 术语 | 大白话解释 |
|------|-----------|
| **Bug** | 程序里的错误/毛病 |
| **Debug** | 找Bug、修Bug的过程 |
| **前端** | 你看到的网页界面 |
| **后端** | 藏在背后的服务器，处理数据 |
| **API** | 前端和后端之间的"接口"、"协议" |
| **数据库** | 存数据的地方，就像Excel表格 |
| **路由** | 网址和页面的对应关系 |
| **组件** | 页面上的一个独立模块，比如一个表格、一个按钮 |
| **变量** | 存数据的小盒子，比如 `host` 存着IP地址 |
| **函数** | 一段有名字的代码，可以反复调用 |
| **异步** | 不等结果就先干别的，等结果回来了再处理 |
| **Promise** | 异步操作的"承诺"，保证会给你结果 |
| **import/export** | 在不同文件之间"借"和"给"代码 |

---

> 💡 **记住**：您不需要记住所有东西。这份文档就是您的"操作手册"，遇到问题随时翻翻。
> 下次遇到Bug，您可以直接说："我用的是设备维保管理系统，出现了XXX问题，帮我看看怎么修。"
> AI会帮您分析问题、定位到具体文件和行号、解释原因、给出修复方案。
