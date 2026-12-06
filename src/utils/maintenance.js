/**
 * 本地时区安全的日期解析
 * 避免 new Date("2026-08-26") 在负时区被当作 UTC 导致差一天
 */
export function parseLocalDate(s) {
  if (!s) return null
  s = String(s).trim()
  if (/^\d{4}-\d{2}-\d{2}T/.test(s)) return new Date(s) // 带时间的 ISO 串（如 2026-08-25T16:00:00Z）
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!m) return null
  return new Date(+m[1], +m[2] - 1, +m[3])
}

/** 按本地时区格式化为 YYYY-MM-DD，避免 GMT+8 下 toISOString 差一天 */
export function fmtLocalDate(d) {
  if (!d || isNaN(d)) return ''
  const p = (x) => (x < 10 ? '0' : '') + x
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate())
}

/** 月份加减，自动处理月末溢出（1/31 + 1月 → 2/28，非 3/3） */
export function addMonths(src, n) {
  const y = src.getFullYear()
  const m = src.getMonth() + n
  const ny = y + Math.floor(m / 12)
  const nm = ((m % 12) + 12) % 12
  const last = new Date(ny, nm + 1, 0).getDate()
  return new Date(ny, nm, Math.min(src.getDate(), last))
}

/**
 * 解析保养频次 → 间隔月数（精确月份，避免 365/n 天在大小月/闰年累积漂移）
 *   "4次/年"    → 3个月      "2次/年"   → 6个月      "1次/年"   → 12个月
 *   "每2月/每2个月" → 2个月（间隔，非 12/2）   "每月" → 1个月
 *   "每季度一次" → 3个月      "半年一次" → 6个月
 */
export function freqToStepMonths(frequencyStr) {
  if (!frequencyStr) return 12
  const str = frequencyStr.trim()
  const timesPerYear = str.match(/(\d+)\s*次\s*\/\s*年/)
  if (timesPerYear) return Math.max(1, Math.round(12 / parseInt(timesPerYear[1])))
  const everyN = str.match(/每\s*(\d+)\s*个?月/) // 每2月 / 每2个月 → 间隔 2 个月（不是 12/2）
  if (everyN) return Math.max(1, parseInt(everyN[1]))
  if (str.includes('半年') || str.includes('6个月')) return 6
  if (str.includes('季度') || str.includes('3个月')) return 3
  if (str.includes('每月') || str.includes('月')) return 1
  return 12
}

/**
 * 根据最近保养日期 + 保养频次计算下次维保日期（精确月份）
 */
export function calcNextMaintenanceDate(lastMaintenanceDate, frequencyStr) {
  if (!lastMaintenanceDate) return null
  const last = parseLocalDate(lastMaintenanceDate)
  if (!last) return null
  return fmtLocalDate(addMonths(last, freqToStepMonths(frequencyStr)))
}

/**
 * 从设备维保记录中找到最近一次保养日期
 */
export function getLastMaintenanceDate(records) {
  if (!records || records.length === 0) return null
  const sorted = [...records].sort((a, b) => {
    const da = parseLocalDate(a.maintenanceDate) || new Date(0)
    const db = parseLocalDate(b.maintenanceDate) || new Date(0)
    return db - da
  })
  return sorted[0].maintenanceDate
}

/**
 * 判断维保是否过期
 */
export function isOverdue(nextMaintenanceDate) {
  if (!nextMaintenanceDate) return false
  const d = parseLocalDate(nextMaintenanceDate)
  return !!d && d < new Date()
}

/**
 * 判断距离下次维保还有多少天
 */
export function daysUntil(nextMaintenanceDate) {
  if (!nextMaintenanceDate) return null
  const d = parseLocalDate(nextMaintenanceDate)
  if (!d) return null
  const diff = d - new Date()
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

/**
 * 获取维保状态标签和颜色
 */
export function getMaintenanceStatus(nextDate) {
  if (!nextDate) return { text: '未设置', type: 'info' }
  const days = daysUntil(nextDate)
  if (days < 0) return { text: `已过期 ${Math.abs(days)} 天`, type: 'danger' }
  if (days <= 15) return { text: `${days} 天后到期`, type: 'warning' }
  if (days <= 30) return { text: `${days} 天后到期`, type: 'primary' }
  return { text: `${days} 天后到期`, type: 'success' }
}

/**
 * 单台设备某一年的「全年保养计划」推导（对齐资料库版 v16 排期铁律）
 *  - 有「定期保养」记录 → 锚点 = 最近一次保养日；无记录（新设备）→ 锚点 = 验收日 + step 个月
 *    （验收当月不算计划月、绝不标红；如买车交车当天不算首保）
 *  - step = round(12 / 频次)，频次取「N次/年」
 *  - 计划月 = 推算月 ∪ 当年有「定期保养」记录的月份（防新增记录后旧月 ✓ 丢失）
 *  - 每月状态：
 *      done  有定期保养记录（绿✓）
 *      over  计划月且已过（红!，逾期未完成）
 *      due   计划月且未来/当月（蓝，待做）
 *      none  非计划月（空白）
 * 关联键用 records.deviceId（精确指向 devices.id），天然规避序列号文本匹配的串台风险。
 * @returns {{plan:Set<number>, done:Set<number>, cells:Array<{m:number,status:string}>, curMonth:number}}
 */
export function deviceAnnual(device, records, year) {
  const step = freqToStepMonths(device.frequency || '')
  const devRecs = (records || []).filter(r => r.deviceId === device.id && r.recordType === '定期保养')
  const recDates = devRecs.map(r => parseLocalDate(r.maintenanceDate)).filter(Boolean)
  const hasRec = recDates.length > 0
  const lastDate = hasRec ? recDates.reduce((a, b) => (b > a ? b : a)) : null
  const acc = parseLocalDate(device.acceptanceDate)
  const anchor = hasRec ? lastDate : (acc ? addMonths(acc, step) : null)
  if (!anchor) return { plan: new Set(), done: new Set(), cells: [], curMonth: 0 }

  const plan = new Set()
  let d = new Date(anchor.getFullYear(), anchor.getMonth(), 1)
  let guard = 0
  while (d.getFullYear() <= year && guard++ < 60) {
    if (d.getFullYear() === year) plan.add(d.getMonth() + 1)
    d = addMonths(d, step)
  }
  // 并入当年有定期保养记录的月份（v16：防旧月 ✓ 丢失）
  recDates.forEach(dt => { if (dt.getFullYear() === year) plan.add(dt.getMonth() + 1) })

  const done = new Set()
  recDates.forEach(dt => { if (dt.getFullYear() === year) done.add(dt.getMonth() + 1) })

  const now = new Date()
  const curMonth = now.getFullYear() === year ? now.getMonth() + 1 : 0

  const cells = []
  for (let m = 1; m <= 12; m++) {
    if (!plan.has(m)) { cells.push({ m, status: 'none' }); continue }
    if (done.has(m)) { cells.push({ m, status: 'done' }); continue }
    let past = false
    if (year < now.getFullYear()) past = true
    else if (year === now.getFullYear()) past = m < curMonth
    cells.push({ m, status: past ? 'over' : 'due' })
  }
  return { plan, done, cells, curMonth }
}
