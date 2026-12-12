// 数据源模式配置
// 'local' = 纯浏览器 IndexedDB (Dexie)，打开即用，不需要后端
// 'pocketbase' = 局域网/服务器共享，依赖 pb/pocketbase.exe 在 8090 端口
// 个人单机使用优先 local；切回 pocketbase 改这两行即可
export const DATA_SOURCE_MODE = 'local'
export const POCKETBASE_URL = 'http://127.0.0.1:8090'

// ============================================================
// 演示种子数据 v1.2（首次打开且 IndexedDB 为空时自动填充）
// 通用设备维保管理平台，双场景演示：
//   · 工厂设备：示例工厂（机床 / 自动化产线 / 动力 / 起重）
//   · 医疗设备：示例医院（手术台 / 影像 / 生命支持 / 检验）
// 设计原则（管理者视角，数据做减法）：
//   · 只精选 12 台设备，每台有完整但精炼的履历故事
//     （逾期 / 维保中 / 待维保 / 已完成四态齐全）
//   · 故障工单带故障发生/修复完成时间戳，MTTR/MTBF 可真实计算
//   · 工单含备件消耗，库存为消耗后的当前量（含 2 项低于安全库存）
//   · 日期相对「今天」生成，演示常开常新；全部为虚构单位与设备
// 用户可在「数据管理」页清空/导入/导出，永远可恢复。
// 注：内部字段 hospitalName 沿用历史命名，语义为「所属单位/客户」
// ============================================================

export const SEED_VERSION = '1.2'

function fmt(d) {
  const p = x => (x < 10 ? '0' : '') + x
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
function fmtTs(d) {
  const p = x => (x < 10 ? '0' : '') + x
  return `${fmt(d)}T${p(d.getHours())}:${p(d.getMinutes())}:00`
}
function daysFromNow(n, hour = 9, minute = 0) {
  const d = new Date()
  d.setDate(d.getDate() + n)
  d.setHours(hour, minute, 0, 0)
  return d
}
const dateFromNow = n => fmt(daysFromNow(n))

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

// next: 下次维保距今天数（负=逾期）；status 由工单与日期推导，四态齐全
const DEVICE_PLAN = [
  // —— 工厂设备（6 台）——
  { ind: '工厂设备', u: 0, cat: '机床设备', code: 'CNC-01', model: '五轴加工中心 VMC-850', next: -9, freq: '4次/年', ship: -820, story: '主轴轴承更换后精度恢复，季度保养已逾期' },
  { ind: '工厂设备', u: 0, cat: '自动化产线', code: 'LINE-A1', model: '装配产线 A 线（PLC+机器人）', next: 1, freq: '12次/年', ship: -640, story: '月度保养进行中' },
  { ind: '工厂设备', u: 0, cat: '动力设备', code: 'AIR-01', model: '螺杆空压机 75kW', next: 6, freq: '4次/年', ship: -980, story: '季度保养临近到期' },
  { ind: '工厂设备', u: 0, cat: '机床设备', code: 'CNC-02', model: '数控车床 CK6140', next: 74, freq: '4次/年', ship: -520, story: '运行优良，近一年无故障' },
  { ind: '工厂设备', u: 1, cat: '自动化产线', code: 'LINE-B1', model: '焊接产线（机器人工作站）', next: 18, freq: '4次/年', ship: -760, story: '本月已完成巡检，季度保养待排期' },
  { ind: '工厂设备', u: 1, cat: '起重设备', code: 'CRANE-01', model: '桥式起重机 10t', next: 120, freq: '2次/年', ship: -1250, story: '半年检已完成，状态正常' },
  // —— 医疗设备（6 台）——
  { ind: '医疗设备', u: 0, cat: '手术设备', code: '3D-IPU6', model: '3D 手术台（演示型号）', next: -12, freq: '4次/年', ship: -890, story: '季度保养逾期，需优先排期' },
  { ind: '医疗设备', u: 0, cat: '影像设备', code: 'CT-001', model: 'CT 扫描仪（演示型号）', next: 58, freq: '4次/年', ship: -700, story: '上月球管温度报警，5 小时快速修复' },
  { ind: '医疗设备', u: 1, cat: '生命支持', code: 'VENT-208', model: '呼吸机（演示型号）', next: 3, freq: '12次/年', ship: -580, story: '月度保养 3 天后到期' },
  { ind: '医疗设备', u: 1, cat: '检验设备', code: 'BIO-512', model: '全自动生化分析仪（演示型号）', next: 40, freq: '4次/年', ship: -660, story: '液路故障维修进行中' },
  { ind: '医疗设备', u: 2, cat: '影像设备', code: 'MRI-007', model: 'MRI 系统（演示型号）', next: 95, freq: '4次/年', ship: -1100, story: '季度保养已完成，运行平稳' },
  { ind: '医疗设备', u: 2, cat: '生命支持', code: 'MON-330', model: '监护仪中央站（演示型号）', next: 24, freq: '2次/年', ship: -470, story: '半年保养待排期' }
]

export const SEED_DEVICES = DEVICE_PLAN.map((p, i) => {
  const unit = UNITS[p.ind === '工厂设备' ? 'factory' : 'medical'][p.u]
  return {
    id: `seed-dev-${String(i + 1).padStart(2, '0')}`,
    industry: p.ind,
    hospitalName: unit.name,
    hospitalAddress: unit.addr,
    category: p.cat,
    machineCode: p.code,
    serialNumber: `SN${250100000 + i * 137}`,
    modelConfig: p.model,
    shippingDate: dateFromNow(p.ship),
    acceptanceDate: dateFromNow(p.ship + 21),
    warrantyYears: i % 3 === 0 ? '3年' : i % 3 === 1 ? '2年' : '1年',
    frequency: p.freq,
    nextMaintenanceDate: dateFromNow(p.next),
    remark: `演示数据：${p.story}`
  }
})

const devByCode = Object.fromEntries(SEED_DEVICES.map(d => [d.machineCode, d]))

const ROUTINE_CONTENT = {
  '机床设备': '主轴精度与反向间隙检测，导轨润滑，冷却液浓度与液位检查，电气柜除尘紧固',
  '自动化产线': 'PLC 程序备份与 I/O 点检，传感器/限位开关逐项确认，机器人零点复核，气路排水',
  '动力设备': '油位、油滤、空滤检查，排气温度与压力标定，冷却器清灰',
  '起重设备': '钢丝绳与吊钩探伤检查，制动器间隙调整，限位与超载保护功能验证',
  '手术设备': '升降/倾斜/平移全行程测试，丝杆与导轨润滑，限位开关复核，电池充放电检测',
  '影像设备': '球管/梯度系统状态检查，冷却系统与滤网清理，图像质量模体测试',
  '生命支持': '流量/压力传感器校准，报警功能验证，管路气密性检查，电池检测',
  '检验设备': '液路清洗与定标，光源强度检测，试剂针与搅拌机构保养'
}
const ENGINEERS = ['赵师傅', '钱工程师', '孙工', '李工']

// 故障履历（精选故事）：daysAgo 故障发生距今天数，durH 修复时长（小时）
const FAULT_STORIES = [
  { code: 'CNC-01', daysAgo: 46, hour: 14, durH: 26, desc: '主轴异响，加工表面出现振纹', fix: '主轴轴承磨损，更换轴承并做动平衡与精度复检，试切合格', parts: [{ name: '主轴轴承', spec: '6208-2RS', qty: 1, price: 6800 }], cost: 7200, eng: 0 },
  { code: 'CNC-01', daysAgo: 168, hour: 10, durH: 5, desc: '伺服轴报警，加工中断', fix: '编码器线缆破损，更换线缆并重新校准零点', parts: [{ name: '编码器线缆', spec: '5m 屏蔽型', qty: 1, price: 420 }], cost: 680, eng: 2 },
  { code: 'LINE-A1', daysAgo: 88, hour: 8, durH: 3.5, desc: '产线 PLC 通讯中断，多个工位停机', fix: '交换机端口接触不良，更换网线并重新组态通讯，联机试运行正常', parts: [], cost: 680, eng: 1 },
  { code: 'LINE-A1', daysAgo: 210, hour: 15, durH: 2, desc: '夹紧气缸动作缓慢，夹紧力不足', fix: '电磁阀内漏，更换电磁阀并调整调压阀至 0.6MPa', parts: [{ name: '电磁阀', spec: 'DC24V', qty: 1, price: 260 }], cost: 420, eng: 3 },
  { code: 'AIR-01', daysAgo: 64, hour: 11, durH: 6, desc: '排气温度过高报警，自动停机', fix: '冷却器堵塞，清洗换热器并更换油滤、空滤，温度恢复正常', parts: [{ name: '油滤', spec: '75kW 机型', qty: 1, price: 180 }, { name: '空滤', spec: '75kW 机型', qty: 1, price: 150 }], cost: 860, eng: 2 },
  { code: 'LINE-B1', daysAgo: 39, hour: 13, durH: 8, desc: '焊接机器人伺服报警，轨迹偏移', fix: '伺服编码器线缆破损，更换线缆并重新校准零点，首件检验合格', parts: [{ name: '编码器线缆', spec: '5m 屏蔽型', qty: 1, price: 420 }], cost: 980, eng: 0 },
  { code: 'LINE-B1', daysAgo: 152, hour: 9, durH: 30, desc: '焊接电源无输出，产线停线', fix: '电源功率模块损坏，更换模块并做负载测试，焊接参数复核正常', parts: [{ name: '焊接电源模块', spec: '500A', qty: 1, price: 3900 }], cost: 4500, eng: 1 },
  { code: 'CRANE-01', daysAgo: 300, hour: 10, durH: 12, desc: '起升制动下滑，制动距离超标', fix: '制动片磨损超限，更换制动片并调整间隙，载荷试验合格', parts: [{ name: '制动片', spec: '10t 机型', qty: 1, price: 1500 }], cost: 2100, eng: 3 },
  { code: '3D-IPU6', daysAgo: 58, hour: 9, durH: 9, desc: '升降动作卡滞并伴随异响', fix: '丝杆润滑不足且密封件老化，清理注脂、更换密封圈套件并补充液压油，行程校准正常', parts: [{ name: '密封圈套件', spec: '手术台专用', qty: 1, price: 260 }, { name: '液压油', spec: 'ISO VG46', qty: 2, price: 320 }], cost: 1380, eng: 0 },
  { code: '3D-IPU6', daysAgo: 190, hour: 16, durH: 4, desc: '电池电量显示异常，充电后仍报警', fix: '电池内阻超标，更换电池组并做充放电校准', parts: [{ name: '电池组', spec: '24V', qty: 1, price: 2400 }], cost: 2650, eng: 2 },
  { code: 'CT-001', daysAgo: 33, hour: 10, durH: 5, desc: '球管温度报警，扫描中断', fix: '冷却液不足且滤网堵塞，补充冷却液、清理滤网，模体测试通过', parts: [{ name: '冷却液', spec: 'CT 专用', qty: 4, price: 95 }], cost: 1200, eng: 1 },
  { code: 'VENT-208', daysAgo: 71, hour: 7, durH: 7, desc: '潮气量监测漂移，报警频发', fix: '流量传感器老化漂移，更换传感器并重新校准，监测值恢复准确', parts: [{ name: '流量传感器', spec: '呼吸机专用', qty: 1, price: 1850 }], cost: 2200, eng: 0 },
  { code: 'BIO-512', daysAgo: 120, hour: 11, durH: 10, desc: '比色结果偏差大，质控失控', fix: '光源衰减，更换光源灯并重新定标，质控恢复在控', parts: [{ name: '光源灯', spec: '生化仪专用', qty: 1, price: 2600 }], cost: 3100, eng: 1 },
  { code: 'MRI-007', daysAgo: 145, hour: 6, durH: 18, desc: '冷头温度报警，液氦压力异常', fix: '原厂远程诊断后现场处理冷头吸附器，温度与压力恢复正常', parts: [], cost: 8500, eng: 1 },
  { code: 'MON-330', daysAgo: 52, hour: 14, durH: 2.5, desc: '中央站显示屏闪烁', fix: '显示排线接触不良，重新插接并固定，显示恢复稳定', parts: [{ name: '显示排线', spec: '中央站专用', qty: 1, price: 180 }], cost: 380, eng: 3 }
]

function buildSeedRecords() {
  const records = []
  let seq = 1
  const push = r => records.push({ id: `seed-rec-${seq++}`, status: '已完成', ...r })

  // 定期保养：从下次维保日期按频次往回推，每台最多 4 条（数据做减法）
  SEED_DEVICES.forEach((dev, di) => {
    const stepMonths = dev.frequency === '12次/年' ? 1 : dev.frequency === '4次/年' ? 3 : 6
    const next = new Date(dev.nextMaintenanceDate + 'T09:00:00')
    for (let k = 1; k <= 4; k++) {
      const d = new Date(next)
      d.setMonth(d.getMonth() - stepMonths * k)
      if (d > new Date()) continue
      push({
        deviceId: dev.id,
        deviceName: `${dev.hospitalName} / ${dev.machineCode}`,
        maintenanceDate: fmt(d),
        recordType: '定期保养',
        title: '定期保养',
        content: ROUTINE_CONTENT[dev.category] || '全功能巡检与保养',
        engineer: ENGINEERS[(di + k) % ENGINEERS.length],
        cost: k % 3 === 0 ? 600 : 0
      })
    }
  })

  // 故障维修履历（带故障/修复时间戳与备件消耗）
  FAULT_STORIES.forEach(f => {
    const dev = devByCode[f.code]
    const faultAt = daysFromNow(-f.daysAgo, f.hour)
    const repairedAt = new Date(faultAt.getTime() + f.durH * 3600000)
    push({
      deviceId: dev.id,
      deviceName: `${dev.hospitalName} / ${dev.machineCode}`,
      maintenanceDate: fmt(repairedAt),
      recordType: '故障维修',
      title: '故障维修',
      faultDesc: f.desc,
      content: f.fix,
      faultAt: fmtTs(faultAt),
      repairedAt: fmtTs(repairedAt),
      parts: f.parts.length ? JSON.stringify(f.parts) : '',
      engineer: ENGINEERS[f.eng],
      cost: f.cost
    })
  })

  // 进行中工单 ×2（维保中状态来源）
  const lineA1 = devByCode['LINE-A1']
  push({
    deviceId: lineA1.id,
    deviceName: `${lineA1.hospitalName} / ${lineA1.machineCode}`,
    maintenanceDate: dateFromNow(0),
    recordType: '定期保养',
    title: '月度保养（进行中）',
    content: '月度保养执行中：PLC 点检已完成，机器人零点复核待产线停机窗口',
    engineer: ENGINEERS[0],
    cost: 0,
    status: '进行中'
  })
  const bio = devByCode['BIO-512']
  const bioFaultAt = daysFromNow(-1, 15, 20)
  push({
    deviceId: bio.id,
    deviceName: `${bio.hospitalName} / ${bio.machineCode}`,
    maintenanceDate: dateFromNow(0),
    recordType: '故障维修',
    title: '故障维修（进行中）',
    faultDesc: '试剂针堵塞，液路压力报警，样本检测中断',
    content: '已定位试剂针堵塞，备件已领用，待更换后做液路清洗与定标',
    faultAt: fmtTs(bioFaultAt),
    repairedAt: '',
    parts: JSON.stringify([{ name: '试剂针', spec: '生化仪专用', qty: 1, price: 780 }]),
    engineer: ENGINEERS[1],
    cost: 0,
    status: '进行中'
  })

  // 本月已完成巡检 ×3（本月完成率有真实分子，月中进度合理）
  const inspections = [
    { code: 'LINE-B1', days: -3, title: '月度巡检', content: '机器人轨迹与夹具定位精度抽检正常，焊接参数复核，气路排水', eng: 2 },
    { code: 'AIR-01', days: -2, title: '月度点检', content: '排气温度与压力正常，油位在刻度内，自动排水阀动作正常', eng: 3 },
    { code: 'MON-330', days: -5, title: '月度巡检', content: '中央站与床旁机通讯正常，报警功能验证通过，显示稳定', eng: 0 }
  ]
  inspections.forEach(x => {
    const dev = devByCode[x.code]
    push({
      deviceId: dev.id,
      deviceName: `${dev.hospitalName} / ${dev.machineCode}`,
      maintenanceDate: dateFromNow(x.days),
      recordType: '定期保养',
      title: x.title,
      content: x.content,
      engineer: ENGINEERS[x.eng],
      cost: 0
    })
  })

  return records.sort((a, b) => a.maintenanceDate.localeCompare(b.maintenanceDate))
}

export const SEED_RECORDS = buildSeedRecords()

// 备件库存（轻量模块：适合无 ERP 的中小企业；库存为演示消耗后的当前量）
export const SEED_PARTS = [
  { id: 'seed-part-01', name: '主轴轴承', spec: '6208-2RS', unit: '个', stock: 1, safetyStock: 2, unitPrice: 6800, location: '备件柜 A-01' },
  { id: 'seed-part-02', name: '液压油', spec: 'ISO VG46', unit: '桶', stock: 6, safetyStock: 4, unitPrice: 320, location: '油品区 B-02' },
  { id: 'seed-part-03', name: '密封圈套件', spec: '手术台专用', unit: '套', stock: 8, safetyStock: 5, unitPrice: 260, location: '备件柜 A-03' },
  { id: 'seed-part-04', name: '电池组', spec: '24V', unit: '组', stock: 2, safetyStock: 2, unitPrice: 2400, location: '备件柜 A-05' },
  { id: 'seed-part-05', name: '油滤', spec: '75kW 机型', unit: '个', stock: 10, safetyStock: 6, unitPrice: 180, location: '备件架 C-01' },
  { id: 'seed-part-06', name: '空滤', spec: '75kW 机型', unit: '个', stock: 4, safetyStock: 6, unitPrice: 150, location: '备件架 C-01' },
  { id: 'seed-part-07', name: '电磁阀', spec: 'DC24V', unit: '个', stock: 5, safetyStock: 3, unitPrice: 260, location: '备件柜 A-02' },
  { id: 'seed-part-08', name: '编码器线缆', spec: '5m 屏蔽型', unit: '根', stock: 3, safetyStock: 2, unitPrice: 420, location: '备件柜 A-04' },
  { id: 'seed-part-09', name: '流量传感器', spec: '呼吸机专用', unit: '个', stock: 1, safetyStock: 1, unitPrice: 1850, location: '备件柜 A-06' },
  { id: 'seed-part-10', name: '制动片', spec: '10t 机型', unit: '套', stock: 4, safetyStock: 2, unitPrice: 1500, location: '备件架 C-03' },
  { id: 'seed-part-11', name: '冷却液', spec: 'CT 专用', unit: '桶', stock: 12, safetyStock: 6, unitPrice: 95, location: '油品区 B-01' },
  { id: 'seed-part-12', name: '试剂针', spec: '生化仪专用', unit: '根', stock: 6, safetyStock: 4, unitPrice: 780, location: '备件柜 A-07' }
]

export const SEED_USERS = [
  { id: 'seed-admin', username: 'admin', password: 'change-me-on-first-run', role: 'admin', name: '系统管理员' },
  { id: 'seed-viewer', username: 'viewer', password: 'change-me-on-first-run', role: 'viewer', name: '只读用户' }
] // Demo accounts — change the passwords before any shared deployment. Do not use these placeholder values in production.
