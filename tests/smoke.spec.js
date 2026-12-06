// 冒烟测试 — 验证测试环境可用
import { describe, it, expect } from 'vitest'

describe('测试环境', () => {
  it('indexedDB 可用', () => {
    expect(indexedDB).toBeDefined()
  })

  it('basic assertions', () => {
    expect(1 + 1).toBe(2)
  })
})
