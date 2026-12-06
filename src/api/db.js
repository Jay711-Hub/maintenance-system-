import Dexie from 'dexie'
import { SEED_DEVICES, SEED_RECORDS, SEED_USERS } from '../config'

const STORAGE_PREFIX = 'mms_'

const db = new Dexie('MaintenanceSystem')

db.version(1).stores({
  devices: 'id, hospitalName, category, nextMaintenanceDate',
  maintenance_records: 'id, deviceId, maintenanceDate, title',
  users: 'id, username, role'
})

db.version(2).stores({
  devices: 'id, hospitalName, category, nextMaintenanceDate',
  maintenance_records: 'id, deviceId, maintenanceDate, title',
  users: 'id, username, role',
  operation_logs: '++id, time, user, action'
})

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

function migrateFromLocalStorage(tableName) {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + tableName)
    if (!raw) return []
    const data = JSON.parse(raw)
    if (Array.isArray(data) && data.length > 0) {
      return data
    }
  } catch {}
  return []
}

// 首次加载时从 localStorage 迁移数据到 IndexedDB
async function initMigration() {
  const migratedFlag = localStorage.getItem('mms_migrated_to_indexeddb')

  // 关键修复：即使标志存在，也要验证数据是否真的迁移成功
  if (migratedFlag) {
    const dbHasData = await db.devices.count() > 0 || await db.maintenance_records.count() > 0
    if (dbHasData) return
    // 标志存在但数据库为空 — 上次迁移可能失败，清除标志重新迁移
    console.warn('[DB] 迁移标志存在但数据库无数据，重新执行迁移...')
    localStorage.removeItem('mms_migrated_to_indexeddb')
  }

  console.log('[DB] 开始从 localStorage 迁移数据到 IndexedDB...')
  let totalMigrated = 0
  for (const name of ['devices', 'maintenance_records', 'users']) {
    try {
      const items = migrateFromLocalStorage(name)
      if (items.length > 0) {
        await db.table(name).bulkAdd(items)
        totalMigrated += items.length
        console.log(`[DB] ${name}: 迁移 ${items.length} 条记录`)
      }
    } catch (err) {
      console.error(`[DB] 迁移 ${name} 失败:`, err)
    }
  }

  // 首次启动种子数据：本地数据源（local）下，如果 IndexedDB 全空，自动填充演示数据
  // 用户在「数据管理」可随时清空、导入、导出，永远可恢复
  if (!migratedFlag) {
    const hasAny = (await db.devices.count()) > 0 || (await db.maintenance_records.count()) > 0 || (await db.users.count()) > 0
    if (!hasAny) {
      console.log('[DB] 首次启动，填充演示种子数据...')
      try { await db.devices.bulkAdd(SEED_DEVICES); console.log(`[DB] 设备: 种子 ${SEED_DEVICES.length} 条`) } catch (e) { console.error('[DB] 种子设备失败:', e) }
      try { await db.maintenance_records.bulkAdd(SEED_RECORDS); console.log(`[DB] 维保记录: 种子 ${SEED_RECORDS.length} 条`) } catch (e) { console.error('[DB] 种子记录失败:', e) }
      try { await db.users.bulkAdd(SEED_USERS); console.log(`[DB] 用户: 种子 ${SEED_USERS.length} 条`) } catch (e) { console.error('[DB] 种子用户失败:', e) }
    }
  }

  // 初始化默认管理员账号（如果不存在）
  const existingAdmin = await db.users.where('username').equals('admin').first()
  if (!existingAdmin) {
    await db.users.add({
      id: 'admin-001',
      username: 'admin',
      password: 'admin123',
      role: 'admin',
      name: '系统管理员',
      createdAt: new Date().toISOString()
    })
  }

  localStorage.setItem('mms_migrated_to_indexeddb', '1')
  console.log(`[DB] 迁移完成，共迁移 ${totalMigrated} 条记录`)
}

// 应用启动后立即执行迁移
let migrationPromise = null
function ensureMigration() {
  if (!migrationPromise) {
    migrationPromise = initMigration()
  }
  return migrationPromise
}

function collection(name) {
  const table = db.table(name)

  return {
    async getAll() {
      await ensureMigration()
      return table.toArray()
    },

    async getById(id) {
      await ensureMigration()
      return (await table.get(id)) || null
    },

    async query(predicate) {
      const all = await this.getAll()
      return all.filter(predicate)
    },

    async add(item) {
      await ensureMigration()
      const newItem = {
        ...item,
        id: item.id || generateId(),
        createdAt: new Date().toISOString()
      }
      await table.add(newItem)
      return newItem
    },

    async update(id, updates) {
      await ensureMigration()
      const existing = await table.get(id)
      if (!existing) return null
      const updated = { ...existing, ...updates, updatedAt: new Date().toISOString() }
      await table.put(updated)
      return updated
    },

    async remove(id) {
      await ensureMigration()
      await table.delete(id)
      return true
    },

    async count() {
      await ensureMigration()
      return table.count()
    },

    async clear() {
      await table.clear()
    }
  }
}

export const database = {
  collection,

  init() {
    return ensureMigration()
  },

  // 测试专用：清空所有数据并重置迁移标志
  async reset() {
    await ensureMigration()
    await db.devices.clear()
    await db.maintenance_records.clear()
    await db.users.clear()
    localStorage.removeItem('mms_migrated_to_indexeddb')
    // 清空后重新初始化默认管理员
    await db.users.add({
      id: 'admin-001',
      username: 'admin',
      password: 'admin123',
      role: 'admin',
      name: '系统管理员',
      createdAt: new Date().toISOString()
    })
    localStorage.setItem('mms_migrated_to_indexeddb', '1')
  }
}
