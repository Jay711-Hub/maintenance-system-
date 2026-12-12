// 数据源模式配置
// 'local' = 纯浏览器 IndexedDB (Dexie)，打开即用，不需要后端
// 'pocketbase' = 局域网/服务器共享，依赖 pb/pocketbase.exe 在 8090 端口
// 个人单机使用优先 local；切回 pocketbase 改这两行即可
export const DATA_SOURCE_MODE = 'local'
export const POCKETBASE_URL = 'http://127.0.0.1:8090'

// ============================================================
// 演示种子数据（首次打开且 IndexedDB 为空时自动填充）
// 通用设备维保管理平台，双场景演示：
//   · 工厂设备：示例工厂（机床 / 自动化产线 / 动力设备）
//   · 医疗设备：示例医院（手术台 / 影像 / 生命支持）
// - 全部为虚构单位与设备，不含任何真实客户数据
// - 日期相对「今天」生成：无论何时打开演示，逾期/临期/正常
//   分布与近 12 个月维保趋势都保持鲜活
// - 确定性生成（固定伪随机种子），每次新装看到的数据一致
// 用户可在「数据管理」页清空/导入/导出，永远可恢复
// 注：内部字段 hospitalName 沿用历史命名，语义为「所属单位/客户」
// ============================================================

function fmt(d) {
  const p = x => (x < 10 ? '0' : '') + x
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
function daysFromNow(n) {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return fmt(d)
}
// 确定性伪随机（mulberry32），保证演示数据稳定
function rng(seed) {
  let a = seed >>> 0
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rand = rng(20261212)
const pick = arr => arr[Math.floor(rand() * arr.length)]

export const INDUSTRIES = ['工厂设备', '医疗设备']

const UNITS = {
  factory: [
    { name: '示例工厂A（演示）', addr: '演示工业园 · 1 号厂房（虚构）' },
    { name: '示例工厂B（演示）', addr: '演示工业园 · 3 号厂房（虚构）' }
  ],
  medical: [
    { name: '示例医院A（演示）', addr: '演示市 · 人民路 1 号（虚构）' },
    { name: '示例医院B（演示）', addr: '演示市 · 健康大道 88 号（虚构）' },
    { name: '示例医院C（演示）', addr: '演示市 · 滨江路 12 号（虚构）' }
  ]
}
const ENGINEERS = ['赵师傅', '钱工程师', '孙工', '李工']

// next: 下次维保距今天数（负=逾期），刻意铺开分布让提醒中心有层次
const DEVICE_PLAN = [
  // —— 工厂设备 ——
  { ind: '工厂设备', u: 0, cat: '机床设备', code: 'CNC-01', model: '五轴加工中心 VMC-850', next: -9, freq: '4次/年' },
  { ind: '工厂设备', u: 0, cat: '机床设备', code: 'CNC-02', model: '数控车床 CK6140', next: 6, freq: '4次/年' },
  { ind: '工厂设备', u: 0, cat: '自动化产线', code: 'LINE-A1', model: '装配产线 A 线（PLC+机器人）', next: 15, freq: '12次/年' },
  { ind: '工厂设备', u: 0, cat: '自动化产线', code: 'LINE-A2', model: '检测产线（视觉+打标）', next: 52, freq: '4次/年' },
  { ind: '工厂设备', u: 0, cat: '动力设备', code: 'AIR-01', model: '螺杆空压机 75kW', next: -4, freq: '4次/年' },
  { ind: '工厂设备', u: 1, cat: '机床设备', code: 'CNC-05', model: '立式加工中心 VMC-1160', next: 24, freq: '4次/年' },
  { ind: '工厂设备', u: 1, cat: '自动化产线', code: 'LINE-B1', model: '焊接产线（机器人工作站）', next: 3, freq: '12次/年' },
  { ind: '工厂设备', u: 1, cat: '动力设备', code: 'AIR-02', model: '螺杆空压机 55kW', next: 88, freq: '2次/年' },
  { ind: '工厂设备', u: 1, cat: '起重设备', code: 'CRANE-01', model: '桥式起重机 10t', next: 130, freq: '2次/年' },
  { ind: '工厂设备', u: 1, cat: '机床设备', code: 'GRIND-01', model: '平面磨床 M7130', next: 41, freq: '2次/年' },
  // —— 医疗设备 ——
  { ind: '医疗设备', u: 0, cat: '手术设备', code: '3D-IPU6', model: 'WIL Mate元相（3D 手术台）', next: -12, freq: '4次/年' },
  { ind: '医疗设备', u: 0, cat: '手术设备', code: '2D-AGIL3', model: 'WIL AGIL Max（2D 手术台）', next: 5, freq: '2次/年' },
  { ind: '医疗设备', u: 0, cat: '影像设备', code: 'CT-001', model: 'CT 扫描仪（演示型号）', next: 46, freq: '4次/年' },
  { ind: '医疗设备', u: 1, cat: '生命支持', code: 'VENT-208', model: '呼吸机（演示型号）', next: -3, freq: '12次/年' },
  { ind: '医疗设备', u: 1, cat: '手术设备', code: '3D-MATE2', model: 'WIL Mate元实（3D 手术台）', next: 18, freq: '4次/年' },
  { ind: '医疗设备', u: 1, cat: '检验设备', code: 'BIO-512', model: '全自动生化分析仪（演示型号）', next: 74, freq: '2次/年' },
  { ind: '医疗设备', u: 2, cat: '手术设备', code: '2D-UNIC1', model: 'WIL UniC Compact（2D 手术台）', next: 11, freq: '2次/年' },
  { ind: '医疗设备', u: 2, cat: '影像设备', code: 'MRI-007', model: 'MRI 系统（演示型号）', next: 95, freq: '4次/年' },
  { ind: '医疗设备', u: 2, cat: '生命支持', code: 'MON-330', model: '监护仪中央站（演示型号）', next: 33, freq: '2次/年' },
  { ind: '医疗设备', u: 2, cat: '手术设备', code: '3D-YX01', model: 'WIL Mate天实（3D 手术台）', next: 140, freq: '2次/年' }
]

export const SEED_DEVICES = DEVICE_PLAN.map((p, i) => {
  const unit = UNITS[p.ind === '工厂设备' ? 'factory' : 'medical'][p.u]
  const shipDays = -(400 + Math.floor(rand() * 900))
  return {
    id: `seed-dev-${String(i + 1).padStart(2, '0')}`,
    industry: p.ind,
    hospitalName: unit.name,
    hospitalAddress: unit.addr,
    category: p.cat,
    machineCode: p.code,
    serialNumber: `SN${250100000 + i * 137}`,
    modelConfig: p.model,
    shippingDate: daysFromNow(shipDays),
    acceptanceDate: daysFromNow(shipDays + 21),
    warrantyYears: pick(['1年', '2年', '3年']),
    frequency: p.freq,
    nextMaintenanceDate: daysFromNow(p.next),
    remark: p.next < 0 ? '演示数据：已逾期，待安排维保' : '演示数据'
  }
})

const ROUTINE_BY_INDUSTRY = {
  '工厂设备': [
    '主轴精度与反向间隙检测，导轨润滑，冷却液浓度与液位检查',
    'PLC 程序备份与 I/O 点检，传感器/限位开关逐项确认，气路排水',
    '空压机油位、油滤、空滤检查，排气温度与压力标定',
    '机器人零点复核与轨迹试运行，夹具定位精度抽检',
    '电气柜除尘紧固，接地与绝缘测试，急停回路功能验证'
  ],
  '医疗设备': [
    '升降/倾斜/平移全行程测试正常，丝杆与导轨润滑保养，限位开关复核',
    '台面锁定与刹车功能测试，电池充放电检测，遥控器按键功能逐项确认',
    '液压系统压力检测无渗漏，电机运行电流正常，紧固件复紧',
    '电气安全测试通过，接地电阻合格，控制板固件版本核对',
    '全功能巡检：各轴动作平稳，无异常声响，报警功能验证'
  ]
}
const FAULTS_BY_INDUSTRY = {
  '工厂设备': [
    { desc: '主轴异响，加工表面振纹', fix: '主轴轴承磨损，更换轴承并做动平衡与精度复检' },
    { desc: '产线 PLC 通讯中断，工位停机', fix: '交换机端口接触不良，更换网线并重新组态通讯' },
    { desc: '空压机排气温度过高报警', fix: '冷却器堵塞，清洗换热器并更换油滤，温度恢复正常' },
    { desc: '机器人伺服报警，轨迹偏移', fix: '伺服编码器线缆破损，更换线缆并重新校准零点' },
    { desc: '气缸动作缓慢，夹紧力不足', fix: '气源压力低且电磁阀内漏，更换电磁阀并调整调压阀' },
    { desc: '变频器过流跳闸', fix: '电机绝缘下降，烘干处理后绝缘合格，试运行正常' }
  ],
  '医疗设备': [
    { desc: '升降动作卡滞并伴随异响', fix: '检查丝杆润滑不足，清理后重新注脂并校准行程，恢复正常' },
    { desc: '遥控器按键无反应，台面无法动作', fix: '更换遥控器电池并重新对码，控制通讯恢复' },
    { desc: '电池电量显示异常，充电后仍报警', fix: '检测电池内阻超标，更换电池组并做充放电校准' },
    { desc: '液压升降缓慢，台面下沉', fix: '液压油泵压力不足，更换密封件并补充液压油，保压测试合格' },
    { desc: '倾斜限位传感器报警，动作中断', fix: '限位传感器位置偏移，重新定位校准后报警消除' },
    { desc: '控制面板显示屏闪烁', fix: '显示排线接触不良，重新插接并固定，显示恢复稳定' }
  ]
}

function buildSeedRecords() {
  const records = []
  let seq = 1
  SEED_DEVICES.forEach(dev => {
    const stepMonths = dev.frequency === '12次/年' ? 1
      : dev.frequency === '4次/年' ? 3
      : dev.frequency === '2次/年' ? 6 : 12
    const next = new Date(dev.nextMaintenanceDate)
    for (let k = 1; k <= Math.ceil(12 / stepMonths); k++) {
      const d = new Date(next)
      d.setMonth(d.getMonth() - stepMonths * k)
      d.setDate(Math.max(1, Math.min(28, d.getDate() + Math.floor(rand() * 5) - 2)))
      if (d > new Date()) continue
      records.push({
        id: `seed-rec-${seq++}`,
        deviceId: dev.id,
        deviceName: `${dev.hospitalName} / ${dev.machineCode}`,
        maintenanceDate: fmt(d),
        recordType: '定期保养',
        title: '定期保养',
        content: pick(ROUTINE_BY_INDUSTRY[dev.industry]),
        engineer: pick(ENGINEERS),
        cost: pick([0, 0, 600, 800, 1200]),
        status: '已完成'
      })
    }
    const faultTimes = rand() < 0.4 ? 0 : rand() < 0.7 ? 1 : 2
    for (let k = 0; k < faultTimes; k++) {
      const f = pick(FAULTS_BY_INDUSTRY[dev.industry])
      records.push({
        id: `seed-rec-${seq++}`,
        deviceId: dev.id,
        deviceName: `${dev.hospitalName} / ${dev.machineCode}`,
        maintenanceDate: daysFromNow(-(2 + Math.floor(rand() * 330))),
        recordType: '故障维修',
        title: '故障维修',
        faultDesc: f.desc,
        content: f.fix,
        engineer: pick(ENGINEERS),
        cost: pick([450, 680, 980, 1500, 2200, 3600]),
        status: '已完成'
      })
    }
  })
  // 两条本月工单，保证趋势图当月有数据、最近工单列表鲜活
  const recentPlan = [
    { dev: SEED_DEVICES[2], days: -3, type: '定期保养' },
    { dev: SEED_DEVICES[13], days: -6, type: '故障维修' }
  ]
  recentPlan.forEach(({ dev, days, type }) => {
    const f = FAULTS_BY_INDUSTRY[dev.industry][0]
    records.push({
      id: `seed-rec-${seq++}`,
      deviceId: dev.id,
      deviceName: `${dev.hospitalName} / ${dev.machineCode}`,
      maintenanceDate: daysFromNow(days),
      recordType: type,
      title: type,
      ...(type === '故障维修' ? { faultDesc: f.desc, content: f.fix } : { content: ROUTINE_BY_INDUSTRY[dev.industry][0] }),
      engineer: ENGINEERS[0],
      cost: type === '故障维修' ? 980 : 0,
      status: '已完成'
    })
  })
  return records.sort((a, b) => a.maintenanceDate.localeCompare(b.maintenanceDate))
}

export const SEED_RECORDS = buildSeedRecords()

export const SEED_USERS = [
  { id: 'seed-admin', username: 'admin', password: 'change-me-on-first-run', role: 'admin', name: '系统管理员' },
  { id: 'seed-viewer', username: 'viewer', password: 'change-me-on-first-run', role: 'viewer', name: '只读用户' }
] // Demo accounts — change the passwords before any shared deployment. Do not use these placeholder values in production.
