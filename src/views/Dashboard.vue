<template>
  <div class="dashboard">
    <el-skeleton v-if="loading" :rows="8" animated class="dash-skeleton" />
    <template v-else>
    <!-- ===== 场景切换 + 概览标题 ===== -->
    <div class="dash-head">
      <div>
        <h2 class="dash-title">设备维保概览</h2>
        <p class="dash-sub">{{ todayText }} · 共 {{ kpi.totalDevices }} 台设备 · {{ kpi.hospitalCount }} 个所属单位 · 本年维保工单 {{ kpi.yearRecords }} 条</p>
      </div>
      <el-radio-group v-model="industry" size="default" class="industry-switch">
        <el-radio-button value="全部">全部场景</el-radio-button>
        <el-radio-button value="工厂设备">工厂设备</el-radio-button>
        <el-radio-button value="医疗设备">医疗设备</el-radio-button>
      </el-radio-group>
    </div>

    <!-- ===== KPI 卡片 ===== -->
    <el-row :gutter="14" class="kpi-row">
      <el-col v-for="card in kpiCards" :key="card.label" :xs="12" :sm="8" :lg="4">
        <div class="kpi-card" :style="{ '--c': card.color }" @click="card.to && $router.push(card.to)">
          <div class="kpi-icon"><el-icon :size="20"><component :is="card.icon" /></el-icon></div>
          <div class="kpi-body">
            <div class="kpi-value">{{ card.value }}<span class="kpi-unit">{{ card.unit }}</span></div>
            <div class="kpi-label">{{ card.label }}</div>
            <div v-if="card.trend" class="kpi-trend" :class="card.trend.dir">{{ card.trend.text }}</div>
          </div>
        </div>
      </el-col>
    </el-row>

    <!-- ===== 图表行：状态分布 / 月度趋势 / 故障构成 ===== -->
    <el-row :gutter="14" class="chart-row">
      <el-col :xs="24" :lg="8">
        <div class="panel">
          <div class="panel-head"><h3>维保状态分布</h3></div>
          <DonutChart :data="dist" center-label="设备总数" />
        </div>
      </el-col>
      <el-col :xs="24" :lg="10">
        <div class="panel">
          <div class="panel-head">
            <h3>近 12 个月维保工单趋势</h3>
            <el-button text type="primary" size="small" @click="$router.push('/statistics')">统计报表 ›</el-button>
          </div>
          <TrendBarChart :data="trend" />
        </div>
      </el-col>
      <el-col :xs="24" :lg="6">
        <div class="panel">
          <div class="panel-head"><h3>故障类型构成</h3></div>
          <HBarChart :data="faults" />
          <p class="panel-foot">累计故障维修 {{ kpi.faultCount }} 次 · 维保费用合计 ¥{{ kpi.totalCost.toLocaleString() }}</p>
        </div>
      </el-col>
    </el-row>

    <!-- ===== 提醒中心预览 + 最近工单 ===== -->
    <el-row :gutter="14" class="chart-row">
      <el-col :xs="24" :lg="14">
        <div class="panel">
          <div class="panel-head">
            <h3>到期提醒 <el-tag v-if="kpi.overdue" type="danger" size="small" effect="dark">{{ kpi.overdue }} 台已逾期</el-tag></h3>
            <el-button text type="primary" size="small" @click="$router.push('/reminders')">提醒中心 ›</el-button>
          </div>
          <el-table :data="topReminders" stripe size="small" empty-text="暂无到期提醒" @row-click="goDevice" class="clickable">
            <el-table-column label="级别" width="104">
              <template #default="{ row }">
                <el-tag :type="LEVEL_META[row._reminder.level].tag" size="small" effect="plain">{{ row._reminder.label }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="machineCode" label="设备代号" width="110" show-overflow-tooltip />
            <el-table-column prop="hospitalName" label="所属单位" min-width="140" show-overflow-tooltip />
            <el-table-column prop="category" label="类别" width="96" show-overflow-tooltip />
            <el-table-column prop="nextMaintenanceDate" label="下次维保" width="108" />
          </el-table>
        </div>
      </el-col>
      <el-col :xs="24" :lg="10">
        <div class="panel">
          <div class="panel-head"><h3>最近维保工单</h3></div>
          <el-table :data="recentRecords" stripe size="small" empty-text="暂无维保工单" @row-click="goRecordDevice" class="clickable">
            <el-table-column prop="maintenanceDate" label="日期" width="102" />
            <el-table-column prop="deviceName" label="设备" min-width="150" show-overflow-tooltip />
            <el-table-column label="类型" width="92">
              <template #default="{ row }">
                <el-tag size="small" :type="row.recordType === '故障维修' ? 'danger' : 'success'" effect="plain">
                  {{ row.recordType || '定期保养' }}
                </el-tag>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </el-col>
    </el-row>

    <!-- ===== 年度维保计划矩阵 ===== -->
    <div class="panel matrix-panel">
      <div class="panel-head">
        <h3>年度维保计划</h3>
        <el-button text type="primary" size="small" @click="$router.push('/annual-matrix')">查看完整 ›</el-button>
      </div>
      <AnnualMatrix embedded :devices="viewDevices" :records="viewRecords" />
    </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Monitor, WarningFilled, AlarmClock, CircleCheck, Tools, Money } from '@element-plus/icons-vue'
import { getDevices } from '../api/devices'
import { getAllRecords } from '../api/maintenance'
import {
  summarize, statusDistribution, monthlyTrend, faultBreakdown,
  buildReminders, filterByIndustry, LEVEL_META
} from '../utils/analytics'
import AnnualMatrix from './AnnualMatrix.vue'
import DonutChart from '../components/charts/DonutChart.vue'
import TrendBarChart from '../components/charts/TrendBarChart.vue'
import HBarChart from '../components/charts/HBarChart.vue'

const router = useRouter()
const devices = ref([])
const allRecords = ref([])
const industry = ref('全部')
const loading = ref(true)

const todayText = computed(() => {
  const d = new Date()
  const week = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()]
  return `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日 ${week}`
})

const view = computed(() => filterByIndustry(devices.value, allRecords.value, industry.value))
const viewDevices = computed(() => view.value.devices)
const viewRecords = computed(() => view.value.records)
const kpi = computed(() => summarize(viewDevices.value, viewRecords.value))
const dist = computed(() => statusDistribution(viewDevices.value))
const trend = computed(() => monthlyTrend(viewRecords.value, 12))
const faults = computed(() => faultBreakdown(viewRecords.value))
const topReminders = computed(() => buildReminders(viewDevices.value, { withinDays: 30 }).slice(0, 6))
const recentRecords = computed(() =>
  [...viewRecords.value].sort((a, b) => String(b.maintenanceDate).localeCompare(String(a.maintenanceDate))).slice(0, 6)
)

const trendOf = computed(() => {
  const t = trend.value
  const cur = t[t.length - 1] || { total: 0, fault: 0 }
  const prev = t[t.length - 2] || { total: 0, fault: 0 }
  const diff = (a, b) => a - b
  const fmtDiff = (d, unit) => d === 0 ? `与上月持平` : `${d > 0 ? '▲' : '▼'} 较上月 ${d > 0 ? '+' : ''}${d} ${unit}`
  return {
    orders: { text: fmtDiff(diff(cur.total, prev.total), '条'), dir: cur.total >= prev.total ? 'up' : 'down' },
    faults: { text: fmtDiff(diff(cur.fault, prev.fault), '次'), dir: cur.fault <= prev.fault ? 'up' : 'down' }
  }
})
const kpiCards = computed(() => [
  { label: '设备台账总数', value: kpi.value.totalDevices, unit: '台', color: '#409eff', icon: Monitor, to: '/devices' },
  { label: '已逾期维保', value: kpi.value.overdue, unit: '台', color: '#f56c6c', icon: WarningFilled, to: '/reminders', trend: { text: kpi.value.overdue ? '需优先排期处理' : '无逾期，保持良好', dir: kpi.value.overdue ? 'down' : 'up' } },
  { label: '30 天内到期', value: kpi.value.due30, unit: '台', color: '#e6a23c', icon: AlarmClock, to: '/reminders' },
  { label: '定期维保完成率', value: kpi.value.completionRate, unit: '%', color: '#67c23a', icon: CircleCheck, to: '/statistics', trend: { text: `已完成 ${kpi.value.doneTot}/${kpi.value.planTot} 保养月`, dir: 'flat' } },
  { label: '累计故障维修', value: kpi.value.faultCount, unit: '次', color: '#a855f7', icon: Tools, to: '/statistics', trend: trendOf.value.faults },
  { label: '维保费用合计', value: '¥' + kpi.value.totalCost.toLocaleString(), unit: '', color: '#14b8a6', icon: Money, to: '/statistics', trend: trendOf.value.orders }
])

function goDevice(row) { router.push(`/devices/${row.id}`) }
function goRecordDevice(row) { if (row.deviceId) router.push(`/devices/${row.deviceId}`) }

onMounted(async () => {
  try { devices.value = await getDevices() } catch (e) { console.error('getDevices error:', e) }
  try { allRecords.value = await getAllRecords() } catch (e) { console.error('getAllRecords error:', e) }
  loading.value = false
})
</script>

<style scoped>
.dashboard { display: flex; flex-direction: column; gap: 14px; }
.dash-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 14px; flex-wrap: wrap; }
.dash-title { font-size: 20px; font-weight: 650; color: #1f2d3d; margin: 0; }
.dash-sub { font-size: 13px; color: #909399; margin: 5px 0 0; }
.kpi-row { margin-bottom: -2px; }
.kpi-card {
  display: flex; align-items: center; gap: 12px;
  background: #fff; border-radius: 12px; padding: 16px;
  box-shadow: 0 1px 4px rgba(31,45,61,.05); border: 1px solid #eef1f6;
  cursor: pointer; transition: transform .15s ease, box-shadow .15s ease;
  margin-bottom: 14px; height: calc(100% - 14px);
}
.kpi-card:hover { transform: translateY(-2px); box-shadow: 0 6px 16px rgba(31,45,61,.09); }
.kpi-icon {
  width: 42px; height: 42px; border-radius: 11px; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
  color: var(--c); background: color-mix(in srgb, var(--c) 12%, #fff);
}
.kpi-value { font-size: 23px; font-weight: 700; color: #1f2d3d; line-height: 1.15; font-variant-numeric: tabular-nums; white-space: nowrap; }
.kpi-unit { font-size: 12px; font-weight: 500; color: #909399; margin-left: 3px; }
.kpi-label { font-size: 12.5px; color: #909399; margin-top: 2px; }
.kpi-trend { font-size: 11.5px; margin-top: 5px; color: #a8abb2; white-space: nowrap; }
.kpi-trend.up { color: #67c23a; }
.kpi-trend.down { color: #f56c6c; }
.dash-skeleton { background: #fff; border-radius: 12px; padding: 24px; }
.panel {
  background: #fff; border-radius: 12px; padding: 16px 18px;
  box-shadow: 0 1px 4px rgba(31,45,61,.05); border: 1px solid #eef1f6;
  height: 100%;
}
.chart-row > .el-col { margin-bottom: 14px; }
.panel-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
.panel-head h3 { font-size: 15px; font-weight: 600; color: #1f2d3d; margin: 0; display: flex; align-items: center; gap: 8px; }
.panel-foot { font-size: 12px; color: #a8abb2; margin: 14px 0 0; }
.clickable :deep(.el-table__row) { cursor: pointer; }
.matrix-panel { margin-bottom: 6px; }
@media (max-width: 767px) {
  .dash-title { font-size: 17px; }
  .industry-switch { width: 100%; }
  .kpi-value { font-size: 19px; }
}
</style>
