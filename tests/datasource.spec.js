// 数据源层单元测试 (local.js)
import { describe, it, expect, beforeEach } from 'vitest'
import * as ds from '../src/api/datasource/local'
import { database } from '../src/api/db'

// 每个测试前重置数据库状态
beforeEach(async () => {
  await database.reset()
})

// ==================== 设备 CRUD ====================
describe('设备管理', () => {
  const sampleDevice = {
    id: 'dev-001',
    hospitalName: '北京协和医院',
    machineCode: '3D-001',
    modelConfig: 'Model-X100',
    serialNumber: 'SN-2024-001',
    category: '3D',
    hospitalAddress: '北京市东城区',
    nextMaintenanceDate: '2026-07-15',
    frequency: '4次/年'
  }

  it('新增设备', async () => {
    const device = await ds.addDevice(sampleDevice)
    expect(device.id).toBe('dev-001')
    expect(device.hospitalName).toBe('北京协和医院')
    expect(device.createdAt).toBeDefined()
  })

  it('查询所有设备', async () => {
    await ds.addDevice(sampleDevice)
    const devices = await ds.getDevices()
    expect(devices).toHaveLength(1)
    expect(devices[0].hospitalName).toBe('北京协和医院')
  })

  it('按 ID 查询设备', async () => {
    await ds.addDevice(sampleDevice)
    const device = await ds.getDeviceById('dev-001')
    expect(device).toBeDefined()
    expect(device.machineCode).toBe('3D-001')
  })

  it('查询不存在的设备返回 null', async () => {
    const device = await ds.getDeviceById('nonexistent')
    expect(device).toBeNull()
  })

  it('更新设备', async () => {
    await ds.addDevice(sampleDevice)
    const updated = await ds.updateDevice('dev-001', { hospitalName: '上海瑞金医院' })
    expect(updated.hospitalName).toBe('上海瑞金医院')
    expect(updated.machineCode).toBe('3D-001') // 未修改字段保持不变
  })

  it('更新不存在的设备返回 null', async () => {
    const result = await ds.updateDevice('nonexistent', { hospitalName: 'test' })
    expect(result).toBeNull()
  })

  it('删除设备', async () => {
    await ds.addDevice(sampleDevice)
    await ds.deleteDevice('dev-001')
    const device = await ds.getDeviceById('dev-001')
    expect(device).toBeNull()
  })

  it('设备计数', async () => {
    expect(await ds.getDeviceCount()).toBe(0)
    await ds.addDevice(sampleDevice)
    await ds.addDevice({ ...sampleDevice, id: 'dev-002', machineCode: '3D-002' })
    expect(await ds.getDeviceCount()).toBe(2)
  })

  it('搜索设备 - 按医院名', async () => {
    await ds.addDevice(sampleDevice)
    await ds.addDevice({ ...sampleDevice, id: 'dev-002', hospitalName: '武汉同济医院' })
    const results = await ds.searchDevices('协和')
    expect(results).toHaveLength(1)
    expect(results[0].hospitalName).toBe('北京协和医院')
  })

  it('搜索设备 - 按机器代号', async () => {
    await ds.addDevice(sampleDevice)
    const results = await ds.searchDevices('3D-001')
    expect(results).toHaveLength(1)
  })

  it('搜索设备 - 空关键词返回全部', async () => {
    await ds.addDevice(sampleDevice)
    const results = await ds.searchDevices('')
    expect(results).toHaveLength(1)
  })

  it('即将到期维保', async () => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    await ds.addDevice({ ...sampleDevice, nextMaintenanceDate: tomorrow.toISOString().split('T')[0] })
    // 一年后的日期
    const farAway = new Date()
    farAway.setFullYear(farAway.getFullYear() + 1)
    await ds.addDevice({ ...sampleDevice, id: 'dev-002', nextMaintenanceDate: farAway.toISOString().split('T')[0] })
    const upcoming = await ds.getUpcomingMaintenance(30)
    expect(upcoming).toHaveLength(1)
  })
})

// ==================== 维保记录 CRUD ====================
describe('维保记录', () => {
  const sampleRecord = {
    id: 'rec-001',
    deviceId: 'dev-001',
    deviceName: '北京协和医院 - 3D-001',
    maintenanceDate: '2026-06-15',
    title: '季度保养',
    content: JSON.stringify({ type: 'none' }),
    engineer: '张工'
  }

  it('新增维保记录', async () => {
    const record = await ds.addRecord(sampleRecord)
    expect(record.id).toBe('rec-001')
    expect(record.engineer).toBe('张工')
  })

  it('按设备查询维保记录', async () => {
    await ds.addRecord(sampleRecord)
    await ds.addRecord({
      ...sampleRecord,
      id: 'rec-002',
      deviceId: 'dev-002',
      maintenanceDate: '2026-05-20'
    })
    const records = await ds.getRecordsByDevice('dev-001')
    expect(records).toHaveLength(1)
    expect(records[0].id).toBe('rec-001')
  })

  it('最近维保记录（按日期倒序）', async () => {
    await ds.addRecord(sampleRecord)
    await ds.addRecord({
      ...sampleRecord,
      id: 'rec-002',
      maintenanceDate: '2026-06-20',
      title: '月度保养'
    })
    const recent = await ds.getRecentRecords(10)
    expect(recent[0].maintenanceDate).toBe('2026-06-20')
    expect(recent[1].maintenanceDate).toBe('2026-06-15')
  })

  it('按 ID 查询记录', async () => {
    await ds.addRecord(sampleRecord)
    const record = await ds.getRecordById('rec-001')
    expect(record.engineer).toBe('张工')
  })

  it('更新维保记录', async () => {
    await ds.addRecord(sampleRecord)
    const updated = await ds.updateRecord('rec-001', { engineer: '李工' })
    expect(updated.engineer).toBe('李工')
  })

  it('删除维保记录', async () => {
    await ds.addRecord(sampleRecord)
    await ds.deleteRecord('rec-001')
    const record = await ds.getRecordById('rec-001')
    expect(record).toBeNull()
  })

  it('维保记录计数', async () => {
    await ds.addRecord(sampleRecord)
    await ds.addRecord({ ...sampleRecord, id: 'rec-002' })
    expect(await ds.getRecordCount()).toBe(2)
  })

  it('获取全部记录', async () => {
    await ds.addRecord(sampleRecord)
    const all = await ds.getAllRecords()
    expect(all).toHaveLength(1)
  })
})

// ==================== 用户认证 ====================
describe('用户认证', () => {
  beforeEach(() => {
    ds.logout()
  })

  it('登录成功', async () => {
    // admin 账号在 db.init() 时已创建
    const user = await ds.login('admin', 'admin123')
    expect(user).not.toBeNull()
    expect(user.username).toBe('admin')
    expect(user.password).toBeUndefined() // 密码不返回
  })

  it('登录失败 - 错误密码', async () => {
    const user = await ds.login('admin', 'wrong')
    expect(user).toBeNull()
  })

  it('登录失败 - 不存在的用户', async () => {
    const user = await ds.login('nobody', '123')
    expect(user).toBeNull()
  })

  it('获取当前登录用户', async () => {
    await ds.login('admin', 'admin123')
    const user = ds.getCurrentUser()
    expect(user).not.toBeNull()
    expect(user.username).toBe('admin')
  })

  it('退出登录', async () => {
    await ds.login('admin', 'admin123')
    ds.logout()
    expect(ds.getCurrentUser()).toBeNull()
  })

  it('注册新用户', async () => {
    const user = await ds.register({ username: 'test', password: '123456', name: '测试', role: 'engineer' })
    expect(user.username).toBe('test')
    expect(user.role).toBe('engineer')
    expect(user.password).toBeUndefined()
  })

  it('注册默认角色为 viewer', async () => {
    const user = await ds.register({ username: 'viewer1', password: '123456', name: '访客' })
    expect(user.role).toBe('viewer')
  })

  it('注册重复用户名', async () => {
    await ds.register({ username: 'duplicate', password: '123456', name: 'A' })
    const result = await ds.register({ username: 'duplicate', password: '123456', name: 'B' })
    expect(result.error).toBe('用户名已存在')
  })

  it('获取用户列表（不含密码）', async () => {
    await ds.register({ username: 'user1', password: '123456', name: 'U1' })
    await ds.register({ username: 'user2', password: '123456', name: 'U2' })
    const users = await ds.getUsers()
    expect(users.length).toBeGreaterThanOrEqual(3) // admin + user1 + user2
    users.forEach(u => expect(u.password).toBeUndefined())
  })

  it('删除用户', async () => {
    await ds.register({ username: 'toDelete', password: '123', name: 'Del' })
    const users = await ds.getUsers()
    const target = users.find(u => u.username === 'toDelete')
    await ds.deleteUser(target.id)
    const after = await ds.getUsers()
    expect(after.find(u => u.username === 'toDelete')).toBeUndefined()
  })

  it('修改密码后可以登录', async () => {
    await ds.register({ username: 'chg', password: 'old', name: 'Pwd' })
    const users = await ds.getUsers()
    const target = users.find(u => u.username === 'chg')
    await ds.changePassword(target.id, 'new')
    const login = await ds.login('chg', 'new')
    expect(login).not.toBeNull()
  })
})

// ==================== 数据导入导出 ====================
describe('数据管理', () => {
  it('获取数据摘要', async () => {
    await ds.addDevice({ id: 'd1', hospitalName: 'H1', machineCode: 'M1' })
    await ds.addRecord({ id: 'r1', deviceId: 'd1', deviceName: 'H1-M1', maintenanceDate: '2026-01-01', title: 'T1', content: '{}', engineer: 'E1' })
    const summary = await ds.getDataSummary()
    expect(summary).toHaveLength(4)
    expect(summary[0]).toEqual({ label: '设备', count: 1 })
    expect(summary[1]).toEqual({ label: '维保记录', count: 1 })
  })

  it('导出全部数据', async () => {
    await ds.addDevice({ id: 'd1', hospitalName: 'H1', machineCode: 'M1' })
    const data = await ds.exportAllData()
    expect(data.version).toBe('1.0')
    expect(data.exportedAt).toBeDefined()
    expect(data.tables.devices).toHaveLength(1)
    expect(data.tables.maintenance_records).toHaveLength(0)
  })

  it('导入数据', async () => {
    const tables = {
      devices: [{ id: 'import-1', hospitalName: '导入医院', machineCode: 'IMP-1' }],
      maintenance_records: [],
      users: []
    }
    const results = await ds.importData(tables)
    expect(results[0]).toEqual({ table: '设备', count: 1 })
    const device = await ds.getDeviceById('import-1')
    expect(device.hospitalName).toBe('导入医院')
  })
})


// ==================== 备件库存 ====================
describe('备件库存', () => {
  it('新增/查询/更新/删除备件', async () => {
    const part = await ds.addPart({ name: '滤芯', spec: 'A型', unit: '个', stock: 10, safetyStock: 3, unitPrice: 120, location: '柜1' })
    expect(part.id).toBeDefined()
    expect(await ds.getParts()).toHaveLength(1)
    const updated = await ds.updatePart(part.id, { stock: 8 })
    expect(updated.stock).toBe(8)
    await ds.deletePart(part.id)
    expect(await ds.getParts()).toHaveLength(0)
  })

  it('工单消耗扣减库存，负数回补，未建档不调整', async () => {
    await ds.addPart({ id: 'p1', name: '密封圈套件', spec: '专用', stock: 5, safetyStock: 2, unitPrice: 260 })
    const n = await ds.adjustPartsStock([
      { name: '密封圈套件', spec: '专用', qty: 2 },
      { name: '未建档备件', spec: '', qty: 1 }
    ])
    expect(n).toBe(1)
    expect((await ds.getParts())[0].stock).toBe(3)
    await ds.adjustPartsStock([{ name: '密封圈套件', spec: '专用', qty: -1 }])
    expect((await ds.getParts())[0].stock).toBe(4)
    // 扣减不超过库存下限 0
    await ds.adjustPartsStock([{ name: '密封圈套件', spec: '专用', qty: 99 }])
    expect((await ds.getParts())[0].stock).toBe(0)
  })
})
