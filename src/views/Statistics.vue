<template>
  <div class="statistics">
    <div class="page-head">
      <div>
        <h2>维保统计报表</h2>
        <p>完成率、故障构成、单位与类别分布一目了然；工单明细可一键导出 CSV 汇报。</p>
      </div>
      <div class="head-actions">
        <el-radio-group v-model="industry">
          <el-radio-button value="全部">全部场景</el-radio-button>
          <el-radio-button value="工厂设备">工厂设备</el-radio-button>
          <el-radio-button value="医疗设备">医疗设备</el-radio-button>
        </el-radio-group>
        <el-button type="primary" :icon="Download" @click="exportRecords">导出工单 CSV</el-button>
      </div>
    </div>

    <el-row :gutter="14">
      <el-col v-for="card in kpiCards" :key="card.label" :xs="12" :sm="6">
        <div class="kpi-card" :style="{ '--c': card.color }">
          <div class="kpi-value">{{ card.value }}<span class="kpi-unit">{{ card.unit }}</span></div>
          <div class="kpi-label">{{ card.label }}</div>
          <div class="kpi-note">{{ card.note }}</div>
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="14">
      <el-col :xs="24" :lg="14">
        <div class="panel">
          <div class="panel-head"><h3>近 12 个月维保工单趋势</h3></div>
          <TrendBarChart :data="trend" />
        </div>
      </el-col>
      <el-col :xs="24" :lg="10">
        <div class="panel">
          <div class="panel-head"><h3>设备类别分布</h3></div>
          <HBarChart :data="byCategory" />
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="14">
      <el-col :xs="24" :lg="10">
        <div class="panel">
          <div class="panel-head"><h3>故障类型构成</h3></div>
          <HBarChart :data="faults" :colors="['#f56c6c', '#e6a23c', '#a855f7', '#409eff', '#67c23a', '#909399']" />
        </div>
      </el-col>
      <el-col :xs="24" :lg="14">
        <div class="panel">
          <div class="panel-head"><h3>按所属单位汇总</h3></div>
          <el-table :data="byUnit" stripe size="small" empty-text="暂无数据">
            <el-table-column prop="hospital" label="所属单位" min-width="160" show-overflow-tooltip />
            <el-table-column prop="devices" label="设备数" width="80" align="center" />
            <el-table-column label="逾期" width="76" align="center">
              <template #default="{ row }">
                <el-tag v-if="row.overdue" type="danger" size="small" effect="plain">{{ row.overdue }}</el-tag>
                <span v-else class="muted">0</span>
              </template>
            </el-table-column>
            <el-table-column prop="records" label="工单数" width="80" align="center" />
            <el-table-column prop="faults" label="故障数" width="80" align="center" />
            <el-table-column label="维保费用" width="120" align="right">
              <template #default="{ row }">¥{{ row.cost.toLocaleString() }}</template>
            </el-table-column>
          </el-table>
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { Download } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { getDevices } from '../api/devices'
import { getAllRecords } from '../api/maintenance'
import {
  summarize, monthlyTrend, faultBreakdown, hospitalBreakdown,
  groupCount, filterByIndustry, recordsToCsv
} from '../utils/analytics'
import TrendBarChart from '../components/charts/TrendBarChart.vue'
import HBarChart from '../components/charts/HBarChart.vue'

const devices = ref([])
const allRecords = ref([])
const industry = ref('全部')

const view = computed(() => filterByIndustry(devices.value, allRecords.value, industry.value))
const kpi = computed(() => summarize(view.value.devices, view.value.records))
const trend = computed(() => monthlyTrend(view.value.records, 12))
const faults = computed(() => faultBreakdown(view.value.records))
const byCategory = computed(() => groupCount(view.value.devices, d => d.category))
const byUnit = computed(() => hospitalBreakdown(view.value.devices, view.value.records))

const kpiCards = computed(() => [
  { label: '定期维保完成率', value: kpi.value.completionRate, unit: '%', color: '#67c23a', note: `本年计划 ${kpi.value.planTot} 个保养月 · 已完成 ${kpi.value.doneTot}` },
  { label: '本年维保工单', value: kpi.value.yearRecords, unit: '条', color: '#409eff', note: `累计工单 ${kpi.value.totalRecords} 条` },
  { label: '故障维修次数', value: kpi.value.faultCount, unit: '次', color: '#f56c6c', note: `台均故障 ${kpi.value.totalDevices ? (kpi.value.faultCount / kpi.value.totalDevices).toFixed(1) : 0} 次` },
  { label: '维保费用合计', value: '¥' + kpi.value.totalCost.toLocaleString(), unit: '', color: '#14b8a6', note: `单均 ¥${kpi.value.avgCost.toLocaleString()}` }
])

function exportRecords() {
  const csv = recordsToCsv(view.value.records, view.value.devices)
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `维保工单_${industry.value}_${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
  ElMessage.success(`已导出 ${view.value.records.length} 条工单`)
}

onMounted(async () => {
  try { devices.value = await getDevices() } catch (e) { console.error(e) }
  try { allRecords.value = await getAllRecords() } catch (e) { console.error(e) }
})
</script>

<style scoped>
.statistics { display: flex; flex-direction: column; gap: 14px; }
.page-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 14px; flex-wrap: wrap; }
.page-head h2 { font-size: 20px; font-weight: 650; color: #1f2d3d; margin: 0; }
.page-head p { font-size: 13px; color: #909399; margin: 5px 0 0; }
.head-actions { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
.kpi-card {
  background: #fff; border: 1px solid #eef1f6; border-top: 3px solid var(--c);
  border-radius: 12px; padding: 16px; box-shadow: 0 1px 4px rgba(31,45,61,.05);
  margin-bottom: 14px; height: calc(100% - 14px);
}
.kpi-value { font-size: 26px; font-weight: 700; color: #1f2d3d; font-variant-numeric: tabular-nums; }
.kpi-unit { font-size: 12px; color: #909399; margin-left: 3px; font-weight: 500; }
.kpi-label { font-size: 13px; color: #606266; margin-top: 3px; }
.kpi-note { font-size: 12px; color: #a8abb2; margin-top: 5px; }
.panel { background: #fff; border-radius: 12px; padding: 16px 18px; border: 1px solid #eef1f6; box-shadow: 0 1px 4px rgba(31,45,61,.05); height: calc(100% - 14px); margin-bottom: 14px; }
.panel-head { margin-bottom: 14px; }
.panel-head h3 { font-size: 15px; font-weight: 600; color: #1f2d3d; margin: 0; }
.muted { color: #c0c4cc; }
</style>
