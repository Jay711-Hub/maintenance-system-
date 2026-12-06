import { describe, it, expect } from 'vitest'
import {
  freqToStepMonths,
  parseLocalDate,
  fmtLocalDate,
  addMonths,
  calcNextMaintenanceDate,
  getLastMaintenanceDate
} from '../src/utils/maintenance.js'

describe('freqToStepMonths — 频次文本解析为间隔月数', () => {
  it('按次数/年换算', () => {
    expect(freqToStepMonths('12次/年')).toBe(1)
    expect(freqToStepMonths('4次/年')).toBe(3)
    expect(freqToStepMonths('2次/年')).toBe(6)
    expect(freqToStepMonths('1次/年')).toBe(12)
  })

  it('「每N月」按间隔语义而非 12/N', () => {
    expect(freqToStepMonths('每2月')).toBe(2)
    expect(freqToStepMonths('每2个月')).toBe(2)
    expect(freqToStepMonths('每3个月')).toBe(3)
  })

  it('中文频次词', () => {
    expect(freqToStepMonths('每季度一次')).toBe(3)
    expect(freqToStepMonths('半年一次')).toBe(6)
    expect(freqToStepMonths('每月')).toBe(1)
  })

  it('空值回退 12 个月', () => {
    expect(freqToStepMonths('')).toBe(12)
    expect(freqToStepMonths(null)).toBe(12)
  })
})

describe('parseLocalDate — 本地时区安全解析', () => {
  it('纯日期按本地零点解析，不差一天', () => {
    const d = parseLocalDate('2026-08-26')
    expect(d.getFullYear()).toBe(2026)
    expect(d.getMonth()).toBe(7) // 0 基
    expect(d.getDate()).toBe(26)
  })

  it('带时间 ISO 串原样解析', () => {
    const d = parseLocalDate('2026-08-25T16:00:00Z')
    expect(d.getTime()).toBe(Date.parse('2026-08-25T16:00:00Z'))
  })

  it('非法输入返回 null', () => {
    expect(parseLocalDate('')).toBeNull()
    expect(parseLocalDate('garbage')).toBeNull()
    expect(parseLocalDate(null)).toBeNull()
  })
})

describe('fmtLocalDate — 本地时区格式化', () => {
  it('Date → YYYY-MM-DD', () => {
    expect(fmtLocalDate(new Date(2026, 7, 26))).toBe('2026-08-26')
  })
  it('空/非法返回空串', () => {
    expect(fmtLocalDate(null)).toBe('')
    expect(fmtLocalDate(new Date(NaN))).toBe('')
  })
})

describe('addMonths — 月末溢出处理', () => {
  it('1/31 + 1月 → 2/28（非 3/3）', () => {
    const d = addMonths(new Date(2026, 0, 31), 1)
    expect(fmtLocalDate(d)).toBe('2026-02-28')
  })
  it('普通日期正常加', () => {
    expect(fmtLocalDate(addMonths(new Date(2026, 10, 26), 2))).toBe('2027-01-26')
  })
  it('闰年 2/29 + 12月 → 次年 2/28', () => {
    const d = addMonths(new Date(2024, 1, 29), 12)
    expect(fmtLocalDate(d)).toBe('2025-02-28')
  })
})

describe('calcNextMaintenanceDate — 下次维保日期', () => {
  it('8/26 + 4次/年 → 11/26', () => {
    expect(calcNextMaintenanceDate('2026-08-26', '4次/年')).toBe('2026-11-26')
  })
  it('1/31 + 1次/月 → 2/28（月末溢出）', () => {
    expect(calcNextMaintenanceDate('2026-01-31', '1次/月')).toBe('2026-02-28')
  })
  it('8/26 + 每2月 → 10/26', () => {
    expect(calcNextMaintenanceDate('2026-08-26', '每2月')).toBe('2026-10-26')
  })
  it('无基准日期返回 null', () => {
    expect(calcNextMaintenanceDate('', '4次/年')).toBeNull()
    expect(calcNextMaintenanceDate(null, '4次/年')).toBeNull()
  })
})

describe('getLastMaintenanceDate — 取最近保养日', () => {
  it('多记录按日期倒序取最新', () => {
    const records = [
      { maintenanceDate: '2026-03-01' },
      { maintenanceDate: '2026-09-10' },
      { maintenanceDate: '2026-06-15' }
    ]
    expect(getLastMaintenanceDate(records)).toBe('2026-09-10')
  })
  it('空记录返回 null', () => {
    expect(getLastMaintenanceDate([])).toBeNull()
    expect(getLastMaintenanceDate(null)).toBeNull()
  })
})
