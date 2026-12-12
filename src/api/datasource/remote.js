// 云端数据源 — 预留，阶段三实施
// 切换方式：src/config.js 中设置 DATA_SOURCE_MODE = 'remote'

const NOT_IMPLEMENTED = () => { throw new Error('云端模式尚未实施。请在 src/config.js 中设置 DATA_SOURCE_MODE = \'local\'') }

export const getDevices = NOT_IMPLEMENTED
export const getDeviceById = NOT_IMPLEMENTED
export const addDevice = NOT_IMPLEMENTED
export const updateDevice = NOT_IMPLEMENTED
export const deleteDevice = NOT_IMPLEMENTED
export const getDeviceCount = NOT_IMPLEMENTED
export const searchDevices = NOT_IMPLEMENTED
export const getUpcomingMaintenance = NOT_IMPLEMENTED

export const getRecordsByDevice = NOT_IMPLEMENTED
export const addRecord = NOT_IMPLEMENTED
export const updateRecord = NOT_IMPLEMENTED
export const deleteRecord = NOT_IMPLEMENTED
export const getRecordById = NOT_IMPLEMENTED
export const getRecordCount = NOT_IMPLEMENTED
export const getRecentRecords = NOT_IMPLEMENTED
export const getAllRecords = NOT_IMPLEMENTED

export const login = NOT_IMPLEMENTED
export const logout = NOT_IMPLEMENTED
export const getCurrentUser = NOT_IMPLEMENTED
export const register = NOT_IMPLEMENTED
export const getUsers = NOT_IMPLEMENTED
export const deleteUser = NOT_IMPLEMENTED
export const changePassword = NOT_IMPLEMENTED

export const getDataSummary = NOT_IMPLEMENTED
export const exportAllData = NOT_IMPLEMENTED
export const importData = NOT_IMPLEMENTED

export const getParts = NOT_IMPLEMENTED
export const addPart = NOT_IMPLEMENTED
export const updatePart = NOT_IMPLEMENTED
export const deletePart = NOT_IMPLEMENTED
export const adjustPartsStock = NOT_IMPLEMENTED
export const getLogs = NOT_IMPLEMENTED
