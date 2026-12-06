// 工具函数单元测试（依赖「当前时间」的状态判断类）
// 纯算法（排期/时区/月末溢出）见 maintenance.spec.js
import { describe, it, expect } from 'vitest'
import {
  isOverdue,
  daysUntil,
  getMaintenanceStatus
} from '../src/utils/maintenance'

describe('isOverdue', () => {
  it('昨天到期 — 已过期', () => {
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    expect(isOverdue(yesterday.toISOString().split('T')[0])).toBe(true)
  })

  it('明天到期 — 未过期', () => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    expect(isOverdue(tomorrow.toISOString().split('T')[0])).toBe(false)
  })

  it('null — 未过期', () => {
    expect(isOverdue(null)).toBe(false)
  })
})

describe('daysUntil', () => {
  it('明天到期', () => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    expect(daysUntil(tomorrow.toISOString().split('T')[0])).toBe(1)
  })

  it('昨天到期 — 负数', () => {
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    expect(daysUntil(yesterday.toISOString().split('T')[0])).toBeLessThan(0)
  })

  it('null 返回 null', () => {
    expect(daysUntil(null)).toBeNull()
  })
})

describe('getMaintenanceStatus', () => {
  it('未设置', () => {
    expect(getMaintenanceStatus(null)).toEqual({ text: '未设置', type: 'info' })
  })

  it('已过期', () => {
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 5)
    const status = getMaintenanceStatus(yesterday.toISOString().split('T')[0])
    expect(status.type).toBe('danger')
    expect(status.text).toContain('已过期')
  })

  it('15天内 — warning', () => {
    const soon = new Date()
    soon.setDate(soon.getDate() + 10)
    const status = getMaintenanceStatus(soon.toISOString().split('T')[0])
    expect(status.type).toBe('warning')
  })

  it('30天内 — primary', () => {
    const mid = new Date()
    mid.setDate(mid.getDate() + 20)
    const status = getMaintenanceStatus(mid.toISOString().split('T')[0])
    expect(status.type).toBe('primary')
  })

  it('30天以上 — success', () => {
    const far = new Date()
    far.setDate(far.getDate() + 60)
    const status = getMaintenanceStatus(far.toISOString().split('T')[0])
    expect(status.type).toBe('success')
  })
})
