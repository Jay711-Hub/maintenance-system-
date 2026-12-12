import { describe, it, expect } from 'vitest'
import {
  reminderLevel, statusDistribution, buildReminders, monthlyTrend,
  summarize, hospitalBreakdown, faultCategory, faultBreakdown,
  toCsv, recordsToCsv, globalSearch, filterByIndustry, industryOf
} from '../src/utils/analytics'
import { SEED_DEVICES, SEED_RECORDS } from '../src/config'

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

describe('演示种子数据', () => {
  it('规模与分布适合展示', () => {
    expect(SEED_DEVICES.length).toBeGreaterThanOrEqual(15)
    expect(SEED_RECORDS.length).toBeGreaterThanOrEqual(40)
    const dist = statusDistribution(SEED_DEVICES)
    expect(dist.find(x => x.level === 'overdue').count).toBeGreaterThan(0)
    expect(dist.find(x => x.level === 'urgent').count).toBeGreaterThan(0)
    expect(dist.find(x => x.level === 'normal').count).toBeGreaterThan(0)
    // 全部虚构医院、记录都关联到种子设备
    const ids = new Set(SEED_DEVICES.map(d => d.id))
    expect(SEED_DEVICES.every(d => d.hospitalName.startsWith('示例'))).toBe(true)
    expect(SEED_DEVICES.filter(d => d.industry === '工厂设备').length).toBeGreaterThanOrEqual(8)
    expect(SEED_DEVICES.filter(d => d.industry === '医疗设备').length).toBeGreaterThanOrEqual(8)
    expect(SEED_RECORDS.every(r => ids.has(r.deviceId) && r.id)).toBe(true)
    expect(new Set(SEED_DEVICES.map(d => d.id)).size).toBe(SEED_DEVICES.length)
    expect(new Set(SEED_RECORDS.map(r => r.id)).size).toBe(SEED_RECORDS.length)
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
