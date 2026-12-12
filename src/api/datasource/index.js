// 数据源工厂 — 根据配置返回对应实现
// 切换模式：修改 src/config.js 中的 DATA_SOURCE_MODE
import { DATA_SOURCE_MODE, POCKETBASE_URL } from '../../config'
import * as local from './local'
import * as pocketbase from './pocketbase'
import * as remote from './remote'

let ds
if (DATA_SOURCE_MODE === 'pocketbase') {
  ds = pocketbase
} else if (DATA_SOURCE_MODE === 'remote') {
  ds = remote
} else {
  ds = local
}

// 重新导出所有函数（统一入口，调用方无感知）
export const {
  getDevices, getDeviceById, addDevice, updateDevice, deleteDevice,
  getDeviceCount, searchDevices, getUpcomingMaintenance,
  getRecordsByDevice, addRecord, updateRecord, deleteRecord,
  getRecordById, getRecordCount, getRecentRecords, getAllRecords,
  login, logout, getCurrentUser, register, getUsers, deleteUser, changePassword,
  getParts, addPart, updatePart, deletePart, adjustPartsStock,
  getDataSummary, exportAllData, importData,
  getLogs
} = ds
