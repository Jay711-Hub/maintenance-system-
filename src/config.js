// 数据源模式配置
// 'local' = 纯浏览器 IndexedDB (Dexie)，打开即用，不需要后端
// 'pocketbase' = 局域网/服务器共享，依赖 pb/pocketbase.exe 在 8090 端口
// 个人单机使用优先 local；切回 pocketbase 改这两行即可
export const DATA_SOURCE_MODE = 'local'
export const POCKETBASE_URL = 'http://127.0.0.1:8090'

// 种子数据：首次打开应用时若 IndexedDB 为空，自动填充示例数据
// 用户可以在「数据管理」页导入/清空/导出，永远可恢复
export const SEED_DEVICES = [
  {
    id: 'seed-ct-001',
    hospitalName: '示例医院A（演示）',
    category: '影像设备',
    machineCode: 'CT-001',
    serialNumber: 'SN20240315A',
    modelConfig: 'Siemens SOMATOM Force',
    purchaseDate: '2022-03-15',
    warrantyEndDate: '2025-03-15',
    nextMaintenanceDate: '2027-01-05',
    location: '影像楼 3 楼 CT 室',
    contactPerson: '张主任',
    contactPhone: '021-6403****',
    notes: '高强度使用，每季度保养'
  },
  {
    id: 'seed-vent-208',
    hospitalName: '示例医院B（演示）',
    category: '生命支持',
    machineCode: 'VENT-208',
    serialNumber: 'MX20231120B',
    modelConfig: 'Mindray SV300',
    purchaseDate: '2021-11-20',
    warrantyEndDate: '2024-11-20',
    nextMaintenanceDate: '2026-12-12',
    location: 'ICU 北区 5 床',
    contactPerson: '李护士长',
    contactPhone: '010-6915****',
    notes: '关键设备，需月度巡检'
  },
  {
    id: 'seed-bio-512',
    hospitalName: '示例医院C（演示）',
    category: '检验设备',
    machineCode: 'BIO-512',
    serialNumber: 'BC20240708C',
    modelConfig: 'Beckman AU5800',
    purchaseDate: '2020-07-08',
    warrantyEndDate: '2023-07-08',
    nextMaintenanceDate: '2027-02-04',
    location: '检验科生化组',
    contactPerson: '王技师',
    contactPhone: '020-8775****',
    notes: '保修已过期，签了延保合同'
  },
  {
    id: 'seed-mri-007',
    hospitalName: '示例医院D（演示）',
    category: '影像设备',
    machineCode: 'MRI-007',
    serialNumber: 'MR20220105D',
    modelConfig: 'GE SIGNA Premier 3.0T',
    purchaseDate: '2019-01-05',
    warrantyEndDate: '2026-01-05',
    nextMaintenanceDate: '2027-03-06',
    location: '影像楼 1 楼 MRI 室',
    contactPerson: '陈工程师',
    contactPhone: '028-8542****',
    notes: '三年保修期内'
  },
  {
    id: 'seed-surg-330',
    hospitalName: '示例医院E（演示）',
    category: '手术设备',
    machineCode: 'SURG-330',
    serialNumber: 'OR20240418E',
    modelConfig: 'Stryker Mako',
    purchaseDate: '2023-04-18',
    warrantyEndDate: '2025-04-18',
    nextMaintenanceDate: '2027-01-20',
    location: '手术室 7 号间',
    contactPerson: '刘主任',
    contactPhone: '0755-2553****',
    notes: '骨科机器人'
  }
]

export const SEED_RECORDS = [
  { id: 'seed-rec-1', deviceName: '示例医院A（演示） / CT-001', deviceId: 'seed-ct-001', maintenanceDate: '2026-03-10', title: '季度保养', technician: '赵师傅', content: '更换球管冷却液、校准探测器', cost: 12000, status: '已完成' },
  { id: 'seed-rec-2', deviceName: '示例医院A（演示） / CT-001', deviceId: 'seed-ct-001', maintenanceDate: '2025-12-10', title: '年度大保养', technician: '赵师傅', content: '球管清洁、机械臂润滑、安全测试', cost: 35000, status: '已完成' },
  { id: 'seed-rec-3', deviceName: '示例医院B（演示） / VENT-208', deviceId: 'seed-vent-208', maintenanceDate: '2026-05-22', title: '月度巡检', technician: '厂家工程师', content: '氧电池更换、流量计校准', cost: 800, status: '已完成' },
  { id: 'seed-rec-4', deviceName: '示例医院C（演示） / BIO-512', deviceId: 'seed-bio-512', maintenanceDate: '2026-06-15', title: '半年保养', technician: '王技师', content: '更换泵管、清洗比色杯', cost: 4500, status: '已完成' },
  { id: 'seed-rec-5', deviceName: '示例医院D（演示） / MRI-007', deviceId: 'seed-mri-007', maintenanceDate: '2026-04-28', title: '季度保养', technician: '厂家工程师', content: '冷头维护、磁场均匀度测试', cost: 18000, status: '已完成' },
  { id: 'seed-rec-6', deviceName: '示例医院E（演示） / SURG-330', deviceId: 'seed-surg-330', maintenanceDate: '2026-07-05', title: '月度巡检', technician: '厂家工程师', content: '机械精度校准、软件升级到 v3.2', cost: 0, status: '已完成' }
]

export const SEED_USERS = [
  { id: 'seed-admin', username: 'admin', password: 'change-me-on-first-run', role: 'admin', name: '系统管理员' },
  { id: 'seed-viewer', username: 'viewer', password: 'change-me-on-first-run', role: 'viewer', name: '只读用户' }
] // Demo accounts — change the passwords before any shared deployment. Do not use these placeholder values in production.
