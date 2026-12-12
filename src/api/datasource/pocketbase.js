// PocketBase 数据源 — 局域网闲置电脑 / 云服务器 通用
// 切换方式: src/config.js 中设置 DATA_SOURCE_MODE = 'pocketbase'
import PocketBase from 'pocketbase'

let pb = null

function getClient() {
  if (!pb) {
    const PB_URL = window.__MMS_PB_URL__ || 'http://127.0.0.1:8090'
    pb = new PocketBase(PB_URL)
  }
  return pb
}

function inferRecordType(r) {
  if (r.recordType) return r.recordType
  const t = String(r.title || '').trim()
  if (t === '故障维修') return '故障维修'
  if (t === '现场保修') return '现场保修'
  if (t === '定期维保') return '定期保养'
  return '定期保养' // 历史数据默认兜底
}

// 历史脏值归一：现场保修→故障维修（两类制），定期维保→定期保养
const RECORD_TYPE_ALIAS = { '现场保修': '故障维修', '定期维保': '定期保养' }
function normalizeRecordType(t) {
  return RECORD_TYPE_ALIAS[t] || t
}

function mapRecord(record) {
  if (!record) return null
  const { collectionId, collectionName, expand, ...rest } = record
  // 维保记录 title 与 recordType 兜底对齐，避免旧数据/异常保存导致 type 为空
  if (rest.deviceId !== undefined) {
    rest.recordType = inferRecordType(rest)
  }
  // 归一化历史脏值（现场保修→故障维修），底层存储不改，仅读取时归并
  rest.recordType = normalizeRecordType(rest.recordType)
  return rest
}

// 统一错误处理：打印错误到控制台，然后返回默认值
function logError(apiName, err) {
  console.error(`[MMS] ${apiName} 失败:`, err?.message || err, err?.response ? JSON.stringify(err.response) : '')
}

// ============ 设备 CRUD ============
export async function getDevices() {
  try {
    const client = getClient()
    const records = await client.collection('devices').getFullList()
    return records.map(mapRecord)
  } catch (err) {
    logError('getDevices', err)
    return []
  }
}

export async function getDeviceById(id) {
  try {
    const client = getClient()
    const record = await client.collection('devices').getOne(id)
    return mapRecord(record)
  } catch (err) {
    logError('getDeviceById', err)
    return null
  }
}

export async function addDevice(data) {
  try {
    const { id, ...fields } = data
    const client = getClient()
    const record = await client.collection('devices').create(fields)
    writeLog('新增设备', `${data.hospitalName} / ${data.machineCode}`)
    return mapRecord(record)
  } catch (err) {
    logError('addDevice', err)
    throw err // 新增失败应该让上层知道，而不是静默忽略
  }
}

export async function updateDevice(id, data) {
  try {
    const { id: _, ...fields } = data
    const client = getClient()
    const record = await client.collection('devices').update(id, fields)
    writeLog('编辑设备', `${data.hospitalName || ''} / ${data.machineCode || ''}`)
    return mapRecord(record)
  } catch (err) {
    logError('updateDevice', err)
    throw err
  }
}

export async function deleteDevice(id) {
  try {
    const client = getClient()
    let target = ''
    try {
      const d = await client.collection('devices').getOne(id)
      target = `${d.hospitalName} / ${d.machineCode}`
    } catch (err) {
      logError('deleteDevice-获取设备信息', err)
    }
    await client.collection('devices').delete(id)
    writeLog('删除设备', target)
  } catch (err) {
    logError('deleteDevice', err)
    throw err
  }
}

export async function getDeviceCount() {
  try {
    const client = getClient()
    const result = await client.collection('devices').getList(1, 1)
    return result.totalItems
  } catch (err) {
    logError('getDeviceCount', err)
    return 0
  }
}

export async function searchDevices(keyword) {
  try {
    const client = getClient()
    const filter = keyword
      ? `hospitalName~"${keyword}" || machineCode~"${keyword}" || serialNumber~"${keyword}" || modelConfig~"${keyword}"`
      : ''
    const records = await client.collection('devices').getFullList({ filter, sort: '-id' })
    return records.map(mapRecord)
  } catch (err) {
    logError('searchDevices', err)
    return []
  }
}

export async function getUpcomingMaintenance(days = 30) {
  try {
    const client = getClient()
    const records = await client.collection('devices').getFullList()
    const now = new Date()
    const future = new Date()
    future.setDate(future.getDate() + days)
    return records
      .map(mapRecord)
      .filter(d => d.nextMaintenanceDate && new Date(d.nextMaintenanceDate) <= future)
  } catch (err) {
    logError('getUpcomingMaintenance', err)
    return []
  }
}

// ============ 维保记录 CRUD ============
export async function getRecordsByDevice(deviceId) {
  try {
    const client = getClient()
    const records = await client.collection('maintenance_records').getFullList({
      filter: `deviceId="${deviceId}"`,
      sort: '-maintenanceDate'
    })
    return records.map(mapRecord)
  } catch (err) {
    logError('getRecordsByDevice', err)
    return []
  }
}

export async function addRecord(data) {
  try {
    const { id, ...fields } = data
    const client = getClient()
    const record = await client.collection('maintenance_records').create(fields)
    writeLog('新增维保记录', `${data.deviceName || ''}`, `日期: ${data.maintenanceDate || ''}`)
    return mapRecord(record)
  } catch (err) {
    logError('addRecord', err)
    throw err
  }
}

export async function updateRecord(id, data) {
  try {
    const { id: _, ...fields } = data
    const client = getClient()
    const record = await client.collection('maintenance_records').update(id, fields)
    writeLog('编辑维保记录', `${data.deviceName || ''}`, `日期: ${data.maintenanceDate || ''}`)
    return mapRecord(record)
  } catch (err) {
    logError('updateRecord', err)
    throw err
  }
}

export async function deleteRecord(id) {
  try {
    const client = getClient()
    let target = ''
    try {
      const r = await client.collection('maintenance_records').getOne(id)
      target = `${r.deviceName} / ${r.maintenanceDate}`
    } catch (err) {
      logError('deleteRecord-获取记录信息', err)
    }
    await client.collection('maintenance_records').delete(id)
    writeLog('删除维保记录', target)
  } catch (err) {
    logError('deleteRecord', err)
    throw err
  }
}

export async function getRecordById(id) {
  try {
    const client = getClient()
    const record = await client.collection('maintenance_records').getOne(id)
    return mapRecord(record)
  } catch (err) {
    logError('getRecordById', err)
    return null
  }
}

export async function getRecordCount() {
  try {
    const client = getClient()
    const result = await client.collection('maintenance_records').getList(1, 1)
    return result.totalItems
  } catch (err) {
    logError('getRecordCount', err)
    return 0
  }
}

export async function getRecentRecords(limit = 10) {
  try {
    const client = getClient()
    const records = await client.collection('maintenance_records').getFullList({
      sort: '-maintenanceDate',
      perPage: limit
    })
    return records.map(mapRecord).slice(0, limit)
  } catch (err) {
    logError('getRecentRecords', err)
    return []
  }
}

export async function getAllRecords() {
  try {
    const client = getClient()
    const records = await client.collection('maintenance_records').getFullList({ sort: '-maintenanceDate' })
    return records.map(mapRecord)
  } catch (err) {
    logError('getAllRecords', err)
    return []
  }
}

// ============ 用户认证 ============
export async function login(username, password) {
  try {
    const client = getClient()
    const records = await client.collection('accounts').getFullList({
      filter: `username="${username}"`
    })
    const user = records[0]
    if (!user || user.password !== password) return null

    const { password: _, ...safeUser } = mapRecord(user)
    localStorage.setItem('mms_current_user', JSON.stringify(safeUser))
    return safeUser
  } catch (err) {
    logError('login', err)
    return null
  }
}

export function logout() {
  localStorage.removeItem('mms_current_user')
}

export function getCurrentUser() {
  try {
    const data = localStorage.getItem('mms_current_user')
    return data ? JSON.parse(data) : null
  } catch (err) {
    logError('getCurrentUser', err)
    return null
  }
}

export async function register(userData) {
  try {
    const client = getClient()
    const existing = await client.collection('accounts').getFullList({
      filter: `username="${userData.username}"`
    })
    if (existing.length > 0) return { error: '用户名已存在' }

    const record = await client.collection('accounts').create({
      username: userData.username,
      password: userData.password,
      role: userData.role || 'viewer',
      name: userData.name || userData.username
    })
    const { password: _, ...safeUser } = mapRecord(record)
    writeLog('新增用户', `${safeUser.name} (${safeUser.username})`, `角色: ${safeUser.role}`)
    return safeUser
  } catch (err) {
    logError('register', err)
    throw err
  }
}

export async function getUsers() {
  try {
    const client = getClient()
    const records = await client.collection('accounts').getFullList()
    return records.map(mapRecord).map(({ password: _, ...u }) => u)
  } catch (err) {
    logError('getUsers', err)
    return []
  }
}

export async function deleteUser(id) {
  try {
    const client = getClient()
    let target = ''
    try {
      const u = await client.collection('accounts').getOne(id)
      target = `${u.name || u.username} (${u.username})`
    } catch (err) {
      logError('deleteUser-获取用户信息', err)
    }
    await client.collection('accounts').delete(id)
    writeLog('删除用户', target)
  } catch (err) {
    logError('deleteUser', err)
    throw err
  }
}

export async function changePassword(userId, newPassword) {
  try {
    const client = getClient()
    await client.collection('accounts').update(userId, { password: newPassword })
  } catch (err) {
    logError('changePassword', err)
    throw err
  }
}


// ============ 备件库存 ============
// 需在 PocketBase 后台建 spare_parts 集合（字段 name/spec/unit/stock/safetyStock/unitPrice/location）
export async function getParts() {
  try {
    const records = await getClient().collection('spare_parts').getFullList()
    return records.map(mapRecord)
  } catch (err) { logError('getParts', err); return [] }
}
export async function addPart(data) {
  const record = await getClient().collection('spare_parts').create(data)
  return mapRecord(record)
}
export async function updatePart(id, data) {
  const record = await getClient().collection('spare_parts').update(id, data)
  return mapRecord(record)
}
export async function deletePart(id) {
  await getClient().collection('spare_parts').delete(id)
  return true
}
export async function adjustPartsStock(deltaList) {
  const all = await getParts()
  let adjusted = 0
  for (const d of deltaList || []) {
    const qty = Number(d.qty) || 0
    if (!qty || !d.name) continue
    const item = all.find(x => x.name === d.name.trim() && (x.spec || '') === (d.spec || '').trim())
    if (!item) continue
    const next = Math.max(0, (Number(item.stock) || 0) - qty)
    await updatePart(item.id, { stock: next })
    item.stock = next
    adjusted++
  }
  return adjusted
}

// ============ 数据管理 ============
export async function getDataSummary() {
  try {
    const client = getClient()
    const [devices, records, users] = await Promise.all([
      client.collection('devices').getList(1, 1),
      client.collection('maintenance_records').getList(1, 1),
      client.collection('accounts').getList(1, 1)
    ])
    return [
      { label: '设备', count: devices.totalItems },
      { label: '维保记录', count: records.totalItems },
      { label: '用户', count: users.totalItems }
    ]
  } catch (err) {
    logError('getDataSummary', err)
    return [
      { label: '设备', count: 0 },
      { label: '维保记录', count: 0 },
      { label: '用户', count: 0 }
    ]
  }
}

export async function exportAllData() {
  try {
    const client = getClient()
    const data = { version: '1.0', exportedAt: new Date().toISOString(), tables: {} }
    const [devices, records, users] = await Promise.all([
      client.collection('devices').getFullList(),
      client.collection('maintenance_records').getFullList(),
      client.collection('accounts').getFullList()
    ])
    data.tables.devices = devices.map(mapRecord)
    data.tables.maintenance_records = records.map(mapRecord)
    data.tables.users = users.map(mapRecord).map(({ password: _, ...u }) => u)
    return data
  } catch (err) {
    logError('exportAllData', err)
    throw err
  }
}

export async function importData(tables) {
  try {
    const client = getClient()
    const results = []
    const mappings = [
      { name: 'devices', label: '设备', col: client.collection('devices'), uniqueKey: null },
      { name: 'maintenance_records', label: '维保记录', col: client.collection('maintenance_records'), uniqueKey: null },
      { name: 'users', label: '用户', col: client.collection('accounts'), uniqueKey: 'username' }
    ]

    for (const { name, label, col, uniqueKey } of mappings) {
      const records = tables[name] || []
      const existing = await col.getFullList({ perPage: 1000 })
      const existingIds = new Set(existing.map(r => r.id))
      const existingUnique = uniqueKey ? new Map(existing.map(r => [r[uniqueKey], r.id])) : null
      let created = 0, updated = 0

      for (const r of records) {
        const { id: rId, ...fields } = r
        if (rId && existingIds.has(rId)) {
          try { await col.update(rId, fields); updated++ } catch (err) { logError('importData-update', err) }
        } else if (uniqueKey && fields[uniqueKey] && existingUnique.has(fields[uniqueKey])) {
          const existingId = existingUnique.get(fields[uniqueKey])
          try { await col.update(existingId, fields); updated++ } catch (err) { logError('importData-updateByKey', err) }
        } else {
          try { await col.create(fields); created++ } catch (err) { logError('importData-create', err) }
        }
      }
      results.push({ table: label, count: records.length, created, updated })
    }
    return results
  } catch (err) {
    logError('importData', err)
    throw err
  }
}

// ============ 操作日志 ============
function getOperatorName() {
  try {
    const data = localStorage.getItem('mms_current_user')
    if (data) {
      const user = JSON.parse(data)
      return user.name || user.username || '未知'
    }
  } catch (err) {
    logError('getOperatorName', err)
  }
  return '未知'
}

async function writeLog(action, target, detail = '') {
  try {
    const client = getClient()
    await client.collection('operation_logs').create({
      time: new Date().toISOString(),
      user: getOperatorName(),
      action,
      target,
      detail
    })
  } catch (err) {
    // 写日志失败不应该影响主操作，但至少要打印出来
    logError('writeLog', err)
  }
}

export async function getLogs(limit = 100) {
  try {
    const client = getClient()
    const records = await client.collection('operation_logs').getFullList({ sort: '-time', perPage: limit })
    return records.map(mapRecord).slice(0, limit)
  } catch (err) {
    logError('getLogs', err)
    return []
  }
}
