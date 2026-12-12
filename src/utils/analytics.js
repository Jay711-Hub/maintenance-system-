/**
 * 维保数据分析工具（纯函数，可单测）
 * 供仪表盘 / 到期提醒中心 / 维保统计页共用，统一口径。
 */
import { parseLocalDate, fmtLocalDate, daysUntil, deviceAnnual } from './maintenance'

export { parseLocalDate, fmtLocalDate }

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
  overdue: { label: '已逾期', color: '#d64545', tag: 'danger', order: 0 },
  urgent: { label: '7 天内到期', color: '#d97706', tag: 'warning', order: 1 },
  soon: { label: '30 天内到期', color: '#7a8aa0', tag: 'primary', order: 2 },
  normal: { label: '正常', color: '#3d9970', tag: 'success', order: 3 },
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

/* ============================================================
 * v1.2 管理者口径：年度维保状态 / 可靠性指标 / 本月完成率 / 报表
 * ============================================================ */

/**
 * 单台设备「年度维保状态」——管理者台账上的四态：
 *   inprogress 维保中  有进行中工单（保养或故障维修未完工）
 *   overdue    已逾期  下次维保日期已过且无进行中工单
 *   due        待维保  30 天内到期（含今日）
 *   done       已完成  本周期已完成，下次维保在 30 天之后
 *   unset      未设置  无下次维保日期
 * 附带本年计划进度（已完成保养月 / 计划保养月，口径同 deviceAnnual）。
 */
export const ANNUAL_STATUS_META = {
  overdue: { label: '已逾期', color: '#d64545', tag: 'danger', order: 0 },
  inprogress: { label: '维保中', color: '#2f6fd6', tag: 'primary', order: 1 },
  due: { label: '待维保', color: '#d97706', tag: 'warning', order: 2 },
  done: { label: '已完成', color: '#3d9970', tag: 'success', order: 3 },
  unset: { label: '未设置', color: '#b6bcc6', tag: 'info', order: 4 }
}

export function annualStatus(device, records, today = new Date()) {
  const devRecs = (records || []).filter(r => r.deviceId === device.id)
  const open = devRecs.filter(r => r.status === '进行中')
  const annual = deviceAnnual(device, devRecs, today.getFullYear())
  const progress = { done: annual.done.size, plan: annual.plan.size }
  const rl = reminderLevel(device.nextMaintenanceDate, today)
  let key
  if (open.length) key = 'inprogress'
  else if (rl.level === 'overdue') key = 'overdue'
  else if (rl.level === 'urgent' || rl.level === 'soon') key = 'due'
  else if (rl.level === 'normal') key = 'done'
  else key = 'unset'
  const meta = ANNUAL_STATUS_META[key]
  let detail
  if (key === 'inprogress') detail = open.some(r => r.recordType === '故障维修') ? '故障维修进行中' : '保养进行中'
  else if (key === 'overdue') detail = `逾期 ${-rl.days} 天`
  else if (key === 'due') detail = rl.days === 0 ? '今日到期' : `${rl.days} 天后到期`
  else if (key === 'done') detail = `下次 ${device.nextMaintenanceDate}`
  else detail = '未设置下次维保'
  return { key, label: meta.label, color: meta.color, tag: meta.tag, order: meta.order, days: rl.days, detail, progress, openCount: open.length }
}

/** 四态分布计数（仪表盘状态条） */
export function annualStatusDistribution(devices, records, today = new Date()) {
  const counts = { overdue: 0, inprogress: 0, due: 0, done: 0, unset: 0 }
  ;(devices || []).forEach(d => { counts[annualStatus(d, records, today).key]++ })
  return Object.keys(counts)
    .map(key => ({ key, label: ANNUAL_STATUS_META[key].label, color: ANNUAL_STATUS_META[key].color, count: counts[key] }))
    .sort((a, b) => ANNUAL_STATUS_META[a.key].order - ANNUAL_STATUS_META[b.key].order)
}

/**
 * 待处理清单：逾期 → 维保中 → 待维保，组内按到期日升序。
 * 管理者第一屏只看这个清单（已完成的不进来）。
 */
export function pendingList(devices, records, today = new Date()) {
  return (devices || [])
    .map(d => ({ ...d, _status: annualStatus(d, records, today) }))
    .filter(d => ['overdue', 'inprogress', 'due'].includes(d._status.key))
    .sort((a, b) => (a._status.order - b._status.order) || ((a._status.days ?? 9999) - (b._status.days ?? 9999)))
}

/**
 * 本月维保完成率：本月应完成 = 下次维保日期 ≤ 本月末（含逾期）且本月尚无定期保养记录的设备
 * + 本月已完成定期保养的设备；完成率 = 已完成 / 应完成。无应完成项时返回 null（显示 —）。
 */
export function monthCompletion(devices, records, today = new Date()) {
  const y = today.getFullYear(), m = today.getMonth()
  const monthEnd = new Date(y, m + 1, 0)
  const doneIds = new Set()
  ;(records || []).forEach(r => {
    if (r.recordType !== '定期保养' || r.status === '进行中') return
    const d = parseLocalDate(r.maintenanceDate)
    if (d && d.getFullYear() === y && d.getMonth() === m) doneIds.add(r.deviceId)
  })
  let dueCount = 0
  ;(devices || []).forEach(d => {
    if (doneIds.has(d.id)) return
    const nd = parseLocalDate(d.nextMaintenanceDate)
    if (nd && nd <= monthEnd) dueCount++
  })
  const done = doneIds.size
  const total = done + dueCount
  return { done, due: dueCount, total, rate: total ? Math.round(done / total * 100) : null }
}

/** 解析工单备件消耗 JSON（历史格式：[{name, spec, qty, price}]） */
export function parseParts(raw) {
  if (!raw) return []
  if (Array.isArray(raw)) return raw
  try {
    const arr = JSON.parse(raw)
    return Array.isArray(arr) ? arr : []
  } catch { return [] }
}

export function partsTotalOf(record) {
  return parseParts(record?.parts).reduce((s, p) => s + (Number(p.qty) || 0) * (Number(p.price) || 0), 0)
}

/** 备件消耗汇总：明细 + 按备件聚合 + 总额 */
export function partsConsumption(records, devices) {
  const devById = new Map((devices || []).map(d => [d.id, d]))
  const detail = []
  ;(records || []).forEach(r => {
    parseParts(r.parts).forEach(p => {
      const qty = Number(p.qty) || 0, price = Number(p.price) || 0
      detail.push({
        date: r.maintenanceDate, deviceId: r.deviceId,
        deviceName: devById.get(r.deviceId)
          ? `${devById.get(r.deviceId).hospitalName} / ${devById.get(r.deviceId).machineCode}`
          : (r.deviceName || ''),
        recordType: r.recordType || '定期保养',
        name: p.name || '', spec: p.spec || '', qty, price, subtotal: qty * price
      })
    })
  })
  detail.sort((a, b) => String(b.date).localeCompare(String(a.date)))
  const byPart = new Map()
  detail.forEach(x => {
    const k = `${x.name}||${x.spec}`
    if (!byPart.has(k)) byPart.set(k, { name: x.name, spec: x.spec, qty: 0, amount: 0, times: 0 })
    const row = byPart.get(k)
    row.qty += x.qty; row.amount += x.subtotal; row.times++
  })
  return {
    detail,
    byPart: [...byPart.values()].sort((a, b) => b.amount - a.amount),
    total: detail.reduce((s, x) => s + x.subtotal, 0)
  }
}

/**
 * 可靠性指标（故障维修口径）：
 *   MTTR 平均修复时间 = Σ(修复完成 − 故障发生) / 有完整时间戳的故障次数（小时）
 *   MTBF 平均故障间隔 = (观察期日历小时 − 累计停机小时) / 故障次数
 * 观察期：设备验收日（无则最早工单日）→ 今天；多台汇总时按台求和。
 * 无故障时 MTBF 为 null（界面显示「暂无故障」），不编造。
 * 注：日历时间口径，未剔除非生产时段，适合趋势与横向比较，非 OEE 口径。
 */
export function reliability(devices, records, today = new Date()) {
  const devs = devices || []
  const recs = records || []
  let faultCount = 0, timedFaults = 0, downtimeHours = 0, windowHours = 0
  devs.forEach(dev => {
    const devRecs = recs.filter(r => r.deviceId === dev.id)
    const faults = devRecs.filter(r => r.recordType === '故障维修')
    faultCount += faults.length
    let devDown = 0
    faults.forEach(r => {
      const a = r.faultAt ? new Date(r.faultAt) : null
      const b = r.repairedAt ? new Date(r.repairedAt) : null
      if (a && b && !isNaN(a) && !isNaN(b) && b >= a) {
        timedFaults++
        devDown += (b - a) / 3600000
      }
    })
    downtimeHours += devDown
    let start = parseLocalDate(dev.acceptanceDate) || parseLocalDate(dev.shippingDate)
    if (!start && devRecs.length) {
      const dates = devRecs.map(r => parseLocalDate(r.maintenanceDate)).filter(Boolean)
      if (dates.length) start = dates.reduce((a, b) => (b < a ? b : a))
    }
    if (start) windowHours += Math.max(0, (today - start) / 3600000)
  })
  const mttr = timedFaults ? downtimeHours / timedFaults : null
  const mtbf = faultCount && windowHours > downtimeHours
    ? (windowHours - downtimeHours) / faultCount : null
  return {
    faultCount, timedFaults,
    downtimeHours: Math.round(downtimeHours * 10) / 10,
    mttrHours: mttr === null ? null : Math.round(mttr * 10) / 10,
    mtbfHours: mtbf === null ? null : Math.round(mtbf),
    mtbfDays: mtbf === null ? null : Math.round(mtbf / 24)
  }
}

/** 单台设备费用汇总：工单费用 + 备件消耗（cost 字段与备件金额分开呈现，避免重复计） */
export function deviceCostSummary(records) {
  const recs = records || []
  return {
    recordCost: recs.reduce((s, r) => s + (Number(r.cost) || 0), 0),
    partsCost: recs.reduce((s, r) => s + partsTotalOf(r), 0),
    faultCount: recs.filter(r => r.recordType === '故障维修').length,
    routineCount: recs.filter(r => r.recordType !== '故障维修').length
  }
}

/** 报表 CSV：工单周报/月报（按期间过滤由调用方完成，列含故障/修复时间与停机时长） */
export function reportRecordsToCsv(records, devices) {
  const devById = new Map((devices || []).map(d => [d.id, d]))
  const headers = ['日期', '所属单位', '设备代号', '型号', '类型', '状态', '故障/工作内容', '故障发生', '修复完成', '停机(小时)', '备件消耗', '备件金额(元)', '工单费用(元)', '工程师']
  const fmtTs = s => (s ? String(s).replace('T', ' ').slice(0, 16) : '')
  const rows = [...(records || [])]
    .sort((a, b) => String(a.maintenanceDate).localeCompare(String(b.maintenanceDate)))
    .map(r => {
      const d = devById.get(r.deviceId) || {}
      const a = r.faultAt ? new Date(r.faultAt) : null
      const b = r.repairedAt ? new Date(r.repairedAt) : null
      const down = a && b && b >= a ? Math.round((b - a) / 360000) / 10 : ''
      const parts = parseParts(r.parts)
      return [
        r.maintenanceDate || '', d.hospitalName || '', d.machineCode || '', d.modelConfig || '',
        r.recordType || '定期保养', r.status || '已完成',
        r.faultDesc || (r.content && r.content !== '无' && !String(r.content).startsWith('{') ? r.content : '定期保养完成'),
        fmtTs(r.faultAt), fmtTs(r.repairedAt), down,
        parts.map(p => `${p.name}${p.spec ? '(' + p.spec + ')' : ''}×${p.qty}`).join('；'),
        partsTotalOf(r) || 0, Number(r.cost) || 0, r.engineer || ''
      ]
    })
  return toCsv(headers, rows)
}

/** 设备状态表 CSV：台账四态 + 年度进度 + 可靠性 + 费用（管理者月度汇报口径） */
export function deviceStatusToCsv(devices, records, today = new Date()) {
  const headers = ['所属单位', '行业场景', '设备代号', '型号', '类别', '保养频次', '年度维保状态', '状态说明', '本年计划(次)', '本年完成(次)', '下次维保', '故障次数', 'MTTR(小时)', 'MTBF(天)', '备件消耗(元)', '工单费用(元)']
  const rows = [...(devices || [])]
    .map(d => ({ d, s: annualStatus(d, records, today) }))
    .sort((a, b) => a.s.order - b.s.order)
    .map(({ d, s }) => {
      const rel = reliability([d], records, today)
      const cost = deviceCostSummary((records || []).filter(r => r.deviceId === d.id))
      return [
        d.hospitalName || '', industryOf(d), d.machineCode || '', d.modelConfig || '', d.category || '',
        d.frequency || '', s.label, s.detail, s.progress.plan, s.progress.done,
        d.nextMaintenanceDate || '', rel.faultCount,
        rel.mttrHours === null ? '' : rel.mttrHours,
        rel.mtbfDays === null ? '' : rel.mtbfDays,
        cost.partsCost, cost.recordCost
      ]
    })
  return toCsv(headers, rows)
}
