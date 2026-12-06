// 维保状态快照推送：把关键概览推给 workbench（个人工作台）
// 由 main.js 在启动时 + 每 5 分钟调用一次；工作台未运行时静默跳过，不影响维保系统。
import { database } from './db'

const WORKBENCH_URL = 'http://localhost:8787/api/snapshot/maintenance'
const PUSH_TIMEOUT = 2000

// 临期阈值：保养日 ≤ 今天 30 天 或已过 = 提醒。30 天是一个人能从容安排一周两次差旅的窗口。
const DUE_WINDOW_DAYS = 30

function daysBetween(a, b) {
  const MS = 86400000
  const da = new Date(a + 'T00:00:00')
  const db = new Date(b + 'T00:00:00')
  return Math.round((db - da) / MS)
}

export async function computeMaintenanceStatus() {
  const devices = await database.collection('devices').getAll()
  const todayStr = new Date().toISOString().slice(0, 10)

  const dueList = []
  let dueSoon = 0
  let overdue = 0
  for (const d of devices) {
    const nd = d.nextMaintenanceDate
    if (!nd) continue
    const diff = daysBetween(todayStr, nd)
    if (diff < 0) {
      overdue++
      dueList.push({ name: d.hospitalName, machine: d.machineCode, next: nd, state: '逾期' })
    } else if (diff <= DUE_WINDOW_DAYS) {
      dueSoon++
      dueList.push({ name: d.hospitalName, machine: d.machineCode, next: nd, state: '临期' })
    }
  }

  return {
    project: 'maintenance',
    deviceCount: devices.length,
    dueSoon,
    overdue,
    dueCount: dueSoon + overdue,
    dueList: dueList.slice(0, 10)
  }
  // 完成率暂不推送：维保记录的 status 字段录入不规范，等数据规范后再加
}

export async function pushWorkbenchSnapshot() {
  try {
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), PUSH_TIMEOUT)
    const status = await computeMaintenanceStatus()
    const res = await fetch(WORKBENCH_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(status),
      signal: ctrl.signal
    })
    clearTimeout(t)
    if (!res.ok) console.warn('[MMS] 推送维保快照到工作台失败:', res.status)
    else console.log('[MMS] 已推送维保快照到工作台')
  } catch (e) {
    // 工作台未运行或网络错误 —— 静默忽略，不影响维保系统本身
    console.debug('[MMS] 工作台快照推送跳过:', e && e.message ? e.message : e)
  }
}
