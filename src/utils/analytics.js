/**
 * 维保数据分析工具（纯函数，可单测）
 * 供仪表盘 / 到期提醒中心 / 维保统计页共用，统一口径。
 */
import { parseLocalDate, daysUntil, deviceAnnual } from './maintenance'

/** 提醒严重程度分级：overdue 逾期 / urgent 7天内 / soon 30天内 / normal 正常 / unset 未设置 */
export function reminderLevel(nextMaintenanceDate, today = new Date()) {
  if (!nextMaintenanceDate) return { level: 'unset', label: '未设置', days: null }
  const d = parseLocalDate(nextMaintenanceDate)
  if (!d) return { level: 'unset', label: '未设置', days: null }
  const t = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const days = Math.round((d - t) / 86400000)
  if (days < 0) return { level: 'overdue', label: `已逾期 ${-days} 天`, days }
  if (days === 0) return { level: 'urgent', label: '今日到期', days }
  if (days <= 7) return { level: 'urgent', label: `${days} 天后到期`, days }
  if (days <= 30) return { level: 'soon', label: `${days} 天后到期`, days }
  return { level: 'normal', label: `${days} 天后到期`, days }
}

export const LEVEL_META = {
  overdue: { label: '已逾期', color: '#f56c6c', tag: 'danger', order: 0 },
  urgent: { label: '7 天内到期', color: '#e6a23c', tag: 'warning', order: 1 },
  soon: { label: '30 天内到期', color: '#409eff', tag: 'primary', order: 2 },
  normal: { label: '正常', color: '#67c23a', tag: 'success', order: 3 },
  unset: { label: '未设置', color: '#c0c4cc', tag: 'info', order: 4 }
}

/** 设备按提醒级别分组计数（仪表盘环图 / 状态分布） */
export function statusDistribution(devices, today = new Date()) {
  const counts = { overdue: 0, urgent: 0, soon: 0, normal: 0, unset: 0 }
  ;(devices || []).forEach(d => { counts[reminderLevel(d.nextMaintenanceDate, today).level]++ })
  return Object.keys(counts).map(level => ({
    level,
    label: LEVEL_META[level].label,
    color: LEVEL_META[level].color,
    count: counts[level]
  }))
}

/** 提醒清单：按严重程度 + 到期日排序，可选只看 days<=withinDays（含逾期） */
export function buildReminders(devices, { withinDays = Infinity, today = new Date() } = {}) {
  return (devices || [])
    .map(d => ({ ...d, _reminder: reminderLevel(d.nextMaintenanceDate, today) }))
    .filter(d => d._reminder.days === null ? withinDays === Infinity : d._reminder.days <= withinDays)
    .sort((a, b) => {
      const oa = LEVEL_META[a._reminder.level].order
      const ob = LEVEL_META[b._reminder.level].order
      if (oa !== ob) return oa - ob
      return (a._reminder.days ?? 9999) - (b._reminder.days ?? 9999)
    })
}

/** 通用分组计数：[{key, count}] 按 count 降序 */
export function groupCount(items, keyFn) {
  const map = new Map()
  ;(items || []).forEach(it => {
    const k = keyFn(it) || '未分类'
    map.set(k, (map.get(k) || 0) + 1)
  })
  return [...map.entries()].map(([key, count]) => ({ key, count })).sort((a, b) => b.count - a.count)
}

/** 最近 N 个月维保记录趋势：[{month:'YYYY-MM', label:'M月', total, routine, fault, cost}] */
export function monthlyTrend(records, months = 12, today = new Date()) {
  const buckets = []
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth() - i, 1)
    buckets.push({
      month: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: `${d.getMonth() + 1}月`,
      total: 0, routine: 0, fault: 0, cost: 0
    })
  }
  const byMonth = new Map(buckets.map(b => [b.month, b]))
  ;(records || []).forEach(r => {
    const d = parseLocalDate(r.maintenanceDate)
    if (!d) return
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const b = byMonth.get(key)
    if (!b) return
    b.total++
    if (r.recordType === '故障维修') b.fault++
    else b.routine++
    b.cost += Number(r.cost) || 0
  })
  return buckets
}

/** 核心 KPI 汇总（仪表盘与统计页共用口径） */
export function summarize(devices, records, today = new Date()) {
  const devs = devices || []
  const recs = records || []
  const dist = statusDistribution(devs, today)
  const get = lv => dist.find(x => x.level === lv)?.count || 0
  const year = today.getFullYear()
  let planTot = 0, doneTot = 0
  devs.forEach(d => {
    const a = deviceAnnual(d, recs, year)
    planTot += a.plan.size
    doneTot += a.done.size
  })
  const faultRecords = recs.filter(r => r.recordType === '故障维修')
  const yearRecords = recs.filter(r => {
    const d = parseLocalDate(r.maintenanceDate)
    return d && d.getFullYear() === year
  })
  const totalCost = recs.reduce((s, r) => s + (Number(r.cost) || 0), 0)
  const hospitals = new Set(devs.map(d => d.hospitalName).filter(Boolean))
  return {
    totalDevices: devs.length,
    hospitalCount: hospitals.size,
    overdue: get('overdue'),
    urgent: get('urgent'),
    soon: get('soon'),
    due30: get('overdue') + get('urgent') + get('soon'),
    completionRate: planTot ? Math.round(doneTot / planTot * 100) : 0,
    planTot, doneTot,
    totalRecords: recs.length,
    yearRecords: yearRecords.length,
    faultCount: faultRecords.length,
    faultRate: devs.length ? Math.round(faultRecords.length / devs.length * 100) : 0,
    totalCost,
    avgCost: recs.length ? Math.round(totalCost / recs.length) : 0
  }
}

/** 按医院汇总：设备数 / 逾期数 / 记录数 / 费用 */
export function hospitalBreakdown(devices, records, today = new Date()) {
  const devById = new Map((devices || []).map(d => [d.id, d]))
  const map = new Map()
  const ensure = name => {
    if (!map.has(name)) map.set(name, { hospital: name, devices: 0, overdue: 0, due30: 0, records: 0, faults: 0, cost: 0 })
    return map.get(name)
  }
  ;(devices || []).forEach(d => {
    const row = ensure(d.hospitalName || '未命名医院')
    row.devices++
    const lv = reminderLevel(d.nextMaintenanceDate, today).level
    if (lv === 'overdue') row.overdue++
    if (['overdue', 'urgent', 'soon'].includes(lv)) row.due30++
  })
  ;(records || []).forEach(r => {
    const dev = devById.get(r.deviceId)
    const name = dev?.hospitalName || (r.deviceName || '').split('/')[0].trim() || '未命名医院'
    const row = ensure(name)
    row.records++
    if (r.recordType === '故障维修') row.faults++
    row.cost += Number(r.cost) || 0
  })
  return [...map.values()].sort((a, b) => b.devices - a.devices)
}

/** 故障分类：按故障描述/内容关键词归类（统计页故障构成） */
const FAULT_KEYWORDS = [
  ['液压/气动', ['液压', '油泵', '油管', '漏油', '气动', '气缸', '空压', '气源', '电磁阀']],
  ['电池/充电', ['电池', '充电', '电量']],
  ['电气/控制', ['电气', '控制', '电路', '电源', '传感器', '限位', '遥控', '按键', '显示', '报警', 'PLC', '伺服', '变频器', '编码器', '绝缘']],
  ['机械结构', ['机械', '丝杆', '轴承', '齿轮', '升降', '倾斜', '卡滞', '异响', '磨损', '松动', '主轴', '振纹']],
  ['软件/系统', ['软件', '系统', '升级', '程序', '通讯', '连接', '组态']]
]
export function faultCategory(record) {
  const text = `${record.faultDesc || ''} ${record.content || ''} ${record.title || ''}`
  for (const [cat, words] of FAULT_KEYWORDS) {
    if (words.some(w => text.includes(w))) return cat
  }
  return '其他'
}
export function faultBreakdown(records) {
  return groupCount((records || []).filter(r => r.recordType === '故障维修'), faultCategory)
}

/** CSV 生成（带 BOM，Excel 直接打开不乱码） */
export function toCsv(headers, rows) {
  const esc = v => {
    const s = v === null || v === undefined ? '' : String(v)
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
  }
  return '\uFEFF' + [headers.map(esc).join(','), ...rows.map(r => r.map(esc).join(','))].join('\r\n')
}

export function recordsToCsv(records, devices) {
  const devById = new Map((devices || []).map(d => [d.id, d]))
  const headers = ['维保日期', '所属单位', '行业场景', '设备代号', '类别', '型号', '记录类型', '标题', '内容/故障描述', '工程师', '费用(元)']
  const rows = [...(records || [])]
    .sort((a, b) => String(b.maintenanceDate).localeCompare(String(a.maintenanceDate)))
    .map(r => {
      const d = devById.get(r.deviceId) || {}
      return [
        r.maintenanceDate || '', d.hospitalName || (r.deviceName || '').split('/')[0].trim(),
        industryOf(d), d.machineCode || '', d.category || '', d.modelConfig || '',
        r.recordType || '定期保养', r.title || '',
        r.faultDesc || (r.content && r.content !== '无' ? r.content : '无异常'),
        r.engineer || r.technician || '', Number(r.cost) || 0
      ]
    })
  return toCsv(headers, rows)
}

/** 全局搜索：设备 + 记录，按关键词匹配多字段 */
export function globalSearch(devices, records, keyword, limit = 12) {
  const kw = String(keyword || '').trim().toLowerCase()
  if (!kw) return { devices: [], records: [] }
  const hit = (...fields) => fields.some(f => String(f || '').toLowerCase().includes(kw))
  const devs = (devices || [])
    .filter(d => hit(d.hospitalName, d.machineCode, d.serialNumber, d.modelConfig, d.category, d.industry))
    .slice(0, limit)
  const devById = new Map((devices || []).map(d => [d.id, d]))
  const recs = (records || [])
    .filter(r => hit(r.deviceName, r.title, r.content, r.faultDesc, r.engineer, r.recordType))
    .sort((a, b) => String(b.maintenanceDate).localeCompare(String(a.maintenanceDate)))
    .slice(0, limit)
    .map(r => ({ ...r, _device: devById.get(r.deviceId) || null }))
  return { devices: devs, records: recs }
}

export { daysUntil }

/** 行业场景：历史数据无 industry 字段时按医疗设备归类（系统起源场景） */
export function industryOf(device) {
  return device?.industry || '医疗设备'
}
/** 按场景过滤设备与记录（'全部' 不过滤） */
export function filterByIndustry(devices, records, industry) {
  if (!industry || industry === '全部') return { devices: devices || [], records: records || [] }
  const devs = (devices || []).filter(d => industryOf(d) === industry)
  const ids = new Set(devs.map(d => d.id))
  return { devices: devs, records: (records || []).filter(r => ids.has(r.deviceId)) }
}
