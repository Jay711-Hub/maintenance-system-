// ============ 动态检测 PocketBase 后端地址 ============
// 根据当前访问前端的 URL 自动推导后端地址，解决切换 WiFi 后连不上后端的问题
;(function detectPBUrl() {
  const host = window.location.hostname
  // 前端默认端口 3001，后端默认端口 8090
  const DEFAULT_PB_PORT = '8090'

  let pbUrl

  if (host === 'localhost' || host === '127.0.0.1' || host === '::1') {
    pbUrl = `http://localhost:${DEFAULT_PB_PORT}`
  } else {
    // 局域网IP / Tailscale IP / 其他网络 — 用同一 host + 默认端口
    pbUrl = `http://${host}:${DEFAULT_PB_PORT}`
  }

  window.__MMS_PB_URL__ = pbUrl
  console.log('[MMS] PocketBase 后端地址:', pbUrl)
})()

import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import './styles.css'
import zhCn from 'element-plus/dist/locale/zh-cn.mjs'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import App from './App.vue'
import router from './router'
import { database } from './api/db'
import { pushWorkbenchSnapshot } from './api/snapshot'

async function bootstrap() {
  // 第1步：先创建应用实例，注册所有插件
  const app = createApp(App)

  // 注册所有图标
  for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
    app.component(key, component)
  }

  app.use(ElementPlus, { locale: zhCn })
  app.use(router)

  // 第2步：等数据库初始化完成（包括数据迁移）
  // 用 try/catch 捕获初始化失败的情况
  try {
    await database.init()
    console.log('[MMS] 数据库初始化成功')
  } catch (err) {
    // 如果数据库初始化失败，在控制台和页面上都显示错误
    console.error('[MMS] 数据库初始化失败:', err)

    // 在页面 body 上显示错误信息，让用户知道发生了什么
    document.body.innerHTML = `
      <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;font-family:sans-serif;padding:20px;text-align:center;">
        <h1 style="color:#e74c3c;margin-bottom:16px;">⚠️ 系统启动失败</h1>
        <p style="color:#555;margin-bottom:8px;">数据库初始化出错，无法加载系统</p>
        <p style="color:#999;font-size:14px;margin-bottom:24px;">${err.message || '未知错误'}</p>
        <button onclick="location.reload()" style="padding:10px 24px;background:#409eff;color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:16px;">重新加载</button>
      </div>
    `
    return // 停止执行，不挂载应用
  }

  // 第3步：数据库准备好了，再显示页面
  app.mount('#app')
  console.log('[MMS] 应用启动完成')

  // 推送维保状态快照到工作台（若工作台在运行；未运行则静默跳过）
  pushWorkbenchSnapshot().catch(() => {})
  setInterval(() => pushWorkbenchSnapshot().catch(() => {}), 5 * 60 * 1000)
}

// PWA 自动更新：新 Service Worker 激活后自动刷新，避免用户看到旧缓存
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    window.location.reload()
  })
}

// 启动应用
bootstrap()
