// 本地数据源 — 基于 Dexie.js IndexedDB
import { database } from '../db'

const devicesCol = database.collection('devices')
const recordsCol = database.collection('maintenance_records')
const usersCol = database.collection('users')
const partsCol = database.collection('spare_parts')

// 历史脏值归一：现场保修→故障维修（两类制），读取时归并，底层 IndexedDB 不改
const RECORD_TYPE_ALIAS = { '现场保修': '故障维修', '定期维保': '定期保养' }
function normalizeRec(r) {
  if (!r) return r
  const t = r.recordType
  if (RECORD_TYPE_ALIAS[t]) return { ...r, recordType: RECORD_TYPE_ALIAS[t] }
  return r
}

// --- 设备 ---
export function getDevices() { return devicesCol.getAll() }
export function getDeviceById(id) { return devicesCol.getById(id) }
export function addDevice(data) { return devicesCol.add(data) }
export function updateDevice(id, data) { return devicesCol.update(id, data) }
export function deleteDevice(id) { return devicesCol.remove(id) }
export function getDeviceCount() { return devicesCol.count() }

export async function searchDevices(keyword) {
  const all = await devicesCol.getAll()
  if (!keyword) return all
  const kw = keyword.toLowerCase()
  return all.filter(d =>
    (d.hospitalName && d.hospitalName.toLowerCase().includes(kw)) ||
    (d.machineCode && d.machineCode.toLowerCase().includes(kw)) ||
    (d.serialNumber && d.serialNumber.toLowerCase().includes(kw)) ||
    (d.modelConfig && d.modelConfig.toLowerCase().includes(kw))
  )
}

export async function getUpcomingMaintenance(days = 30) {
  const all = await devicesCol.getAll()
  const now = new Date()
  const future = new Date()
  future.setDate(future.getDate() + days)
  return all.filter(d => {
    if (!d.nextMaintenanceDate) return false
    return new Date(d.nextMaintenanceDate) <= future
  })
}

// --- 维保记录 ---
export async function getRecordsByDevice(deviceId) {
  const all = await recordsCol.getAll()
  return all
    .filter(r => r.deviceId === deviceId)
    .sort((a, b) => new Date(a.maintenanceDate) - new Date(b.maintenanceDate))
    .map(normalizeRec)
}

export function addRecord(data) { return recordsCol.add(data) }
export function updateRecord(id, data) { return recordsCol.update(id, data) }
export function deleteRecord(id) { return recordsCol.remove(id) }
export function getRecordById(id) { return recordsCol.getById(id) }
export function getRecordCount() { return recordsCol.count() }

export async function getRecentRecords(limit = 10) {
  const all = await recordsCol.getAll()
  return all
    .sort((a, b) => new Date(b.maintenanceDate) - new Date(a.maintenanceDate))
    .slice(0, limit)
    .map(normalizeRec)
}

export async function getAllRecords() {
  const all = await recordsCol.getAll()
  return all
    .sort((a, b) => new Date(b.maintenanceDate) - new Date(a.maintenanceDate))
    .map(normalizeRec)
}

// --- 用户认证 ---
export async function login(username, password) {
  const all = await usersCol.getAll()
  const user = all.find(u => u.username === username && u.password === password)
  if (!user) return null
  const { password: _, ...safeUser } = user
  localStorage.setItem('mms_current_user', JSON.stringify(safeUser))
  return safeUser
}

export function logout() {
  localStorage.removeItem('mms_current_user')
}

export function getCurrentUser() {
  try {
    const data = localStorage.getItem('mms_current_user')
    return data ? JSON.parse(data) : null
  } catch {
    return null
  }
}

export async function register(userData) {
  const all = await usersCol.getAll()
  if (all.find(u => u.username === userData.username)) return { error: '用户名已存在' }
  const newUser = await usersCol.add({
    username: userData.username,
    password: userData.password,
    role: userData.role || 'viewer',
    name: userData.name || userData.username
  })
  const { password: _, ...safeUser } = newUser
  return safeUser
}

export async function getUsers() {
  const all = await usersCol.getAll()
  return all.map(({ password: _, ...u }) => u)
}

export function deleteUser(id) { return usersCol.remove(id) }
export function changePassword(userId, newPassword) { return usersCol.update(userId, { password: newPassword }) }

// --- 数据管理（导入/导出） ---
export async function getDataSummary() {
  return [
    { label: '设备', count: await devicesCol.count() },
    { label: '维保记录', count: await recordsCol.count() },
    { label: '备件', count: await partsCol.count() },
    { label: '用户', count: await usersCol.count() }
  ]
}

export async function exportAllData() {
  const data = { version: '1.0', exportedAt: new Date().toISOString(), tables: {} }
  for (const [name, col] of [['devices', devicesCol], ['maintenance_records', recordsCol], ['spare_parts', partsCol], ['users', usersCol]]) {
    data.tables[name] = await col.getAll()
  }
  return data
}

export async function importData(tables) {
  const results = []
  const names = ['devices', 'maintenance_records', 'spare_parts', 'users']
  const cols = [devicesCol, recordsCol, partsCol, usersCol]
  const labels = ['设备', '维保记录', '备件', '用户']

  for (let i = 0; i < names.length; i++) {
    const records = tables[names[i]] || []
    if (records.length > 0) {
      for (const r of records) {
        try { await cols[i].add(r) } catch { await cols[i].update(r.id, r) }
      }
    }
    results.push({ table: labels[i], count: records.length })
  }
  return results
}


// --- 备件库存（轻量模块：清单/库存/安全库存；工单消耗保存时扣减） ---
export function getParts() { return partsCol.getAll() }
export function addPart(data) { return partsCol.add(data) }
export function updatePart(id, data) { return partsCol.update(id, data) }
export function deletePart(id) { return partsCol.remove(id) }

/**
 * 按工单备件消耗调整库存：deltaList = [{name, spec, qty}]，qty 为正表示消耗（扣减），
 * 为负表示回补。按名称+规格匹配库存项；未建档的备件只记消耗、不动库存。
 * 返回实际调整的库存项数。
 */
export async function adjustPartsStock(deltaList) {
  const all = await partsCol.getAll()
  let adjusted = 0
  for (const d of deltaList || []) {
    const qty = Number(d.qty) || 0
    if (!qty || !d.name) continue
    const item = all.find(p => p.name === d.name.trim() && (p.spec || '') === (d.spec || '').trim())
    if (!item) continue
    const next = Math.max(0, (Number(item.stock) || 0) - qty)
    await partsCol.update(item.id, { stock: next })
    item.stock = next
    adjusted++
  }
  return adjusted
}

// --- 操作日志 ---
const logsCol = database.collection('operation_logs')

function getOperator() {
  const user = getCurrentUser()
  return user ? user.name || user.username : '系统'
}

async function writeLog(action, target, detail = '') {
  await logsCol.add({
    time: new Date().toISOString(),
    user: getOperator(),
    action,
    target,
    detail
  })
}

export async function getLogs(limit = 100) {
  const all = await logsCol.getAll()
  return all.sort((a, b) => b.time.localeCompare(a.time)).slice(0, limit)
}

// 包装设备操作（自动记录日志）
const _addDevice = addDevice
const _updateDevice = updateDevice
const _deleteDevice = deleteDevice

addDevice = async function(data) {
  const result = await _addDevice(data)
  await writeLog('新增设备', `${data.hospitalName} / ${data.machineCode}`)
  return result
}
updateDevice = async function(id, data) {
  const old = await _updateDevice(id, data)
  if (old) await writeLog('编辑设备', `${old.hospitalName} / ${old.machineCode}`, '已更新设备信息')
  return old
}
deleteDevice = async function(id) {
  const dev = await devicesCol.getById(id)
  if (dev) await writeLog('删除设备', `${dev.hospitalName} / ${dev.machineCode}`)
  return _deleteDevice(id)
}

// 包装维保记录操作
const _addRecord = addRecord
const _updateRecord = updateRecord
const _deleteRecord = deleteRecord

addRecord = async function(data) {
  const result = await _addRecord(data)
  await writeLog('新增维保记录', `${data.deviceName}`, `保养日期: ${data.maintenanceDate}`)
  return result
}
updateRecord = async function(id, data) {
  const result = await _updateRecord(id, data)
  if (result) await writeLog('编辑维保记录', `${result.deviceName}`, `保养日期: ${data.maintenanceDate}`)
  return result
}
deleteRecord = async function(id) {
  const rec = await recordsCol.getById(id)
  if (rec) await writeLog('删除维保记录', `${rec.deviceName}`, `保养日期: ${rec.maintenanceDate}`)
  return _deleteRecord(id)
}

// 包装用户操作
const _register = register
const _deleteUser = deleteUser

register = async function(userData) {
  const result = await _register(userData)
  if (!result.error) await writeLog('新增用户', `${result.name} (${result.username})`, `角色: ${result.role}`)
  return result
}
deleteUser = async function(id) {
  const users = await usersCol.getAll()
  const u = users.find(x => x.id === id)
  if (u) await writeLog('删除用户', `${u.name || u.username} (${u.username})`)
  return _deleteUser(id)
}
