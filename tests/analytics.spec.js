import { describe, it, expect } from 'vitest'
import {
  reminderLevel, statusDistribution, buildReminders, monthlyTrend,
  summarize, hospitalBreakdown, faultCategory, faultBreakdown,
  toCsv, recordsToCsv, globalSearch, filterByIndustry, industryOf,
  annualStatus, annualStatusDistribution, pendingList, monthCompletion,
  reliability, partsConsumption, reportRecordsToCsv, deviceStatusToCsv
} from '../src/utils/analytics'
import { SEED_DEVICES, SEED_RECORDS, SEED_PARTS } from '../src/config'

const TODAY = new Date(2026, 11, 12) // 2026-12-12
const dev = (id, next, extra = {}) => ({
  id, hospitalName: '示例医院A（演示）', machineCode: id.toUpperCase(),
  category: '3D', frequency: '4次/年', nextMaintenanceDate: next, ...extra
})

describe('reminderLevel 分级', () => {
  it('逾期/临期/正常/未设置', () => {
    expect(reminderLevel('2026-12-01', TODAY).level).toBe('overdue')
    expect(reminderLevel('2026-12-12', TODAY)).toMatchObject({ level: 'urgent', days: 0 })
    expect(reminderLevel('2026-12-19', TODAY).level).toBe('urgent')
    expect(reminderLevel('2026-12-25', TODAY).level).toBe('soon')
    expect(reminderLevel('2027-03-01', TODAY).level).toBe('normal')
    expect(reminderLevel('', TODAY).level).toBe('unset')
    expect(reminderLevel(null, TODAY).days).toBeNull()
  })
})

describe('statusDistribution / buildReminders', () => {
  const devices = [dev('a', '2026-12-01'), dev('b', '2026-12-15'), dev('c', '2027-06-01'), dev('d', '')]
  it('分布计数正确', () => {
    const dist = statusDistribution(devices, TODAY)
    expect(dist.find(x => x.level === 'overdue').count).toBe(1)
    expect(dist.find(x => x.level === 'urgent').count).toBe(1)
    expect(dist.find(x => x.level === 'normal').count).toBe(1)
    expect(dist.find(x => x.level === 'unset').count).toBe(1)
  })
  it('提醒清单按严重程度排序，withinDays 过滤', () => {
    const all = buildReminders(devices, { today: TODAY })
    expect(all.map(d => d.id)).toEqual(['a', 'b', 'c', 'd'])
    const within30 = buildReminders(devices, { withinDays: 30, today: TODAY })
    expect(within30.map(d => d.id)).toEqual(['a', 'b'])
  })
})

describe('monthlyTrend', () => {
  it('近12月分桶含类型与费用', () => {
    const records = [
      { maintenanceDate: '2026-12-02', recordType: '定期保养', cost: 600 },
      { maintenanceDate: '2026-12-05', recordType: '故障维修', cost: 980 },
      { maintenanceDate: '2026-01-15', recordType: '定期保养', cost: 0 },
      { maintenanceDate: '2025-01-15', recordType: '定期保养', cost: 0 } // 窗口外
    ]
    const trend = monthlyTrend(records, 12, TODAY)
    expect(trend).toHaveLength(12)
    expect(trend[11]).toMatchObject({ month: '2026-12', total: 2, routine: 1, fault: 1, cost: 1580 })
    expect(trend[0].month).toBe('2026-01')
    expect(trend.reduce((s, b) => s + b.total, 0)).toBe(3)
  })
})

describe('summarize / hospitalBreakdown', () => {
  const devices = [
    dev('a', '2026-12-01'),
    dev('b', '2026-12-20', { hospitalName: '示例医院B（演示）' })
  ]
  const records = [
    { deviceId: 'a', maintenanceDate: '2026-09-01', recordType: '定期保养', cost: 600 },
    { deviceId: 'a', maintenanceDate: '2026-10-01', recordType: '故障维修', faultDesc: '液压漏油', cost: 1500 },
    { deviceId: 'b', maintenanceDate: '2026-11-01', recordType: '定期保养', cost: 0 }
  ]
  it('KPI 汇总口径', () => {
    const s = summarize(devices, records, TODAY)
    expect(s.totalDevices).toBe(2)
    expect(s.hospitalCount).toBe(2)
    expect(s.overdue).toBe(1)
    expect(s.due30).toBe(2)
    expect(s.faultCount).toBe(1)
    expect(s.totalCost).toBe(2100)
  })
  it('按医院汇总', () => {
    const rows = hospitalBreakdown(devices, records, TODAY)
    const a = rows.find(r => r.hospital.includes('医院A'))
    expect(a).toMatchObject({ devices: 1, overdue: 1, records: 2, faults: 1, cost: 2100 })
  })
})

describe('faultCategory', () => {
  it('关键词归类', () => {
    expect(faultCategory({ faultDesc: '液压升降缓慢漏油' })).toBe('液压/气动')
    expect(faultCategory({ faultDesc: '电池充电报警' })).toBe('电池/充电')
    expect(faultCategory({ faultDesc: '丝杆卡滞异响' })).toBe('机械结构')
    expect(faultCategory({ faultDesc: '不明原因' })).toBe('其他')
    expect(faultBreakdown([{ recordType: '故障维修', faultDesc: '电池故障' }, { recordType: '定期保养' }]))
      .toEqual([{ key: '电池/充电', count: 1 }])
  })
})

describe('CSV 导出', () => {
  it('转义与 BOM', () => {
    const csv = toCsv(['a', 'b'], [['x,y', '他说"好"']])
    expect(csv.startsWith('\uFEFF')).toBe(true)
    expect(csv).toContain('"x,y"')
    expect(csv).toContain('"他说""好"""')
  })
  it('记录 CSV 含设备信息', () => {
    const csv = recordsToCsv(
      [{ deviceId: 'a', maintenanceDate: '2026-12-01', recordType: '定期保养', title: '定期保养', content: '无异常', engineer: '赵师傅', cost: 600 }],
      [dev('a', '2027-01-01')]
    )
    expect(csv).toContain('示例医院A（演示）')
    expect(csv).toContain('赵师傅')
  })
})

describe('globalSearch', () => {
  it('设备与记录多字段匹配', () => {
    const devices = [dev('a', '2027-01-01', { serialNumber: 'A025001' })]
    const records = [{ deviceId: 'a', deviceName: '示例医院A / A', maintenanceDate: '2026-12-01', faultDesc: '液压漏油', recordType: '故障维修' }]
    expect(globalSearch(devices, records, 'A025').devices).toHaveLength(1)
    expect(globalSearch(devices, records, '液压').records).toHaveLength(1)
    expect(globalSearch(devices, records, '').devices).toHaveLength(0)
  })
})

describe('演示种子数据 v1.2（精选 12 台）', () => {
  it('规模克制、双场景各 6 台、四态齐全', () => {
    expect(SEED_DEVICES.length).toBe(12)
    expect(SEED_DEVICES.filter(d => d.industry === '工厂设备').length).toBe(6)
    expect(SEED_DEVICES.filter(d => d.industry === '医疗设备').length).toBe(6)
    expect(SEED_RECORDS.length).toBeGreaterThanOrEqual(40)
    expect(SEED_RECORDS.length).toBeLessThanOrEqual(70)
    const dist = annualStatusDistribution(SEED_DEVICES, SEED_RECORDS)
    for (const key of ['overdue', 'inprogress', 'due', 'done']) {
      expect(dist.find(x => x.key === key).count, key).toBeGreaterThan(0)
    }
    const ids = new Set(SEED_DEVICES.map(d => d.id))
    expect(SEED_DEVICES.every(d => d.hospitalName.startsWith('示例'))).toBe(true)
    expect(SEED_RECORDS.every(r => ids.has(r.deviceId) && r.id)).toBe(true)
    expect(new Set(SEED_RECORDS.map(r => r.id)).size).toBe(SEED_RECORDS.length)
  })
  it('故障工单带时间戳，MTTR 可计算；备件含低库存预警', () => {
    const faults = SEED_RECORDS.filter(r => r.recordType === '故障维修' && r.status !== '进行中')
    expect(faults.length).toBeGreaterThanOrEqual(10)
    expect(faults.every(r => r.faultAt && r.repairedAt && r.repairedAt >= r.faultAt)).toBe(true)
    const rel = reliability(SEED_DEVICES, SEED_RECORDS)
    expect(rel.mttrHours).toBeGreaterThan(0)
    expect(rel.mtbfDays).toBeGreaterThan(0)
    expect(SEED_PARTS.length).toBeGreaterThanOrEqual(10)
    expect(SEED_PARTS.some(p => p.stock <= p.safetyStock)).toBe(true)
  })
})

describe('annualStatus 年度四态', () => {
  const base = { id: 'x', frequency: '4次/年', acceptanceDate: '2025-01-01' }
  it('逾期/待维保/已完成/维保中判定', () => {
    expect(annualStatus({ ...base, nextMaintenanceDate: '2026-12-01' }, [], TODAY).key).toBe('overdue')
    expect(annualStatus({ ...base, nextMaintenanceDate: '2026-12-25' }, [], TODAY).key).toBe('due')
    expect(annualStatus({ ...base, nextMaintenanceDate: '2027-06-01' }, [], TODAY).key).toBe('done')
    const open = [{ deviceId: 'x', recordType: '故障维修', status: '进行中', maintenanceDate: '2026-12-11' }]
    const s = annualStatus({ ...base, nextMaintenanceDate: '2026-12-01' }, open, TODAY)
    expect(s.key).toBe('inprogress')
    expect(s.detail).toBe('故障维修进行中')
  })
  it('pendingList 只含待处理且逾期优先', () => {
    const devices = [
      dev('done1', '2027-06-01'), dev('due1', '2026-12-20'), dev('over1', '2026-12-01')
    ]
    expect(pendingList(devices, [], TODAY).map(d => d.id)).toEqual(['over1', 'due1'])
  })
})

describe('monthCompletion 本月完成率', () => {
  it('已完成/本月应完成口径', () => {
    const devices = [dev('a', '2026-12-20'), dev('b', '2026-12-28'), dev('c', '2027-03-01')]
    const records = [{ deviceId: 'a', recordType: '定期保养', status: '已完成', maintenanceDate: '2026-12-05' }]
    const m = monthCompletion(devices, records, TODAY)
    expect(m).toMatchObject({ done: 1, due: 1, total: 2, rate: 50 })
    expect(monthCompletion([dev('c', '2027-03-01')], [], TODAY).rate).toBeNull()
  })
})

describe('reliability MTTR/MTBF', () => {
  it('按故障/修复时间戳计算停机与间隔', () => {
    const device = { id: 'a', acceptanceDate: '2026-01-01' }
    const records = [
      { deviceId: 'a', recordType: '故障维修', maintenanceDate: '2026-06-01', faultAt: '2026-06-01T08:00:00', repairedAt: '2026-06-01T18:00:00' },
      { deviceId: 'a', recordType: '故障维修', maintenanceDate: '2026-09-01', faultAt: '2026-09-01T08:00:00', repairedAt: '2026-09-02T04:00:00' },
      { deviceId: 'a', recordType: '定期保养', maintenanceDate: '2026-10-01' }
    ]
    const rel = reliability([device], records, TODAY)
    expect(rel.faultCount).toBe(2)
    expect(rel.downtimeHours).toBe(30)
    expect(rel.mttrHours).toBe(15)
    expect(rel.mtbfDays).toBeGreaterThan(150)
  })
  it('无故障时 MTBF 为 null，不编造', () => {
    const rel = reliability([{ id: 'a', acceptanceDate: '2026-01-01' }], [], TODAY)
    expect(rel.mtbfDays).toBeNull()
    expect(rel.mttrHours).toBeNull()
  })
})

describe('partsConsumption / 报表 CSV', () => {
  const devices = [dev('a', '2027-01-01')]
  const records = [{
    deviceId: 'a', maintenanceDate: '2026-12-01', recordType: '故障维修', status: '已完成',
    faultDesc: '液压漏油', faultAt: '2026-12-01T08:00:00', repairedAt: '2026-12-01T14:00:00',
    parts: JSON.stringify([{ name: '密封圈套件', spec: '专用', qty: 2, price: 260 }]),
    engineer: '赵师傅', cost: 800
  }]
  it('备件消耗聚合', () => {
    const c = partsConsumption(records, devices)
    expect(c.total).toBe(520)
    expect(c.byPart[0]).toMatchObject({ name: '密封圈套件', qty: 2, amount: 520 })
  })
  it('周报/月报 CSV 含停机时长与备件', () => {
    const csv = reportRecordsToCsv(records, devices)
    expect(csv).toContain('停机(小时)')
    expect(csv).toContain('密封圈套件')
    expect(csv).toContain(',6,')
  })
  it('设备状态表含四态与可靠性列', () => {
    const csv = deviceStatusToCsv(devices, records, TODAY)
    expect(csv).toContain('年度维保状态')
    expect(csv).toContain('MTTR(小时)')
    expect(csv).toContain('待维保')
  })
})

describe('filterByIndustry 双场景', () => {
  it('按行业过滤设备与记录，历史数据默认医疗', () => {
    const devices = [
      { id: 'f1', industry: '工厂设备' }, { id: 'm1', industry: '医疗设备' }, { id: 'old' }
    ]
    const records = [{ deviceId: 'f1' }, { deviceId: 'm1' }, { deviceId: 'old' }]
    expect(industryOf({})).toBe('医疗设备')
    expect(filterByIndustry(devices, records, '工厂设备').devices.map(d => d.id)).toEqual(['f1'])
    expect(filterByIndustry(devices, records, '医疗设备').records).toHaveLength(2)
    expect(filterByIndustry(devices, records, '全部').devices).toHaveLength(3)
  })
})
