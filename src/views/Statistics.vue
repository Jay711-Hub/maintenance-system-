<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h2>维保统计报表</h2>
        <p>完成率、可靠性（MTTR/MTBF）、故障构成与单台成本——管理者月度汇报口径。</p>
      </div>
      <div class="head-actions">
        <el-radio-group v-model="industry">
          <el-radio-button value="全部">全部场景</el-radio-button>
          <el-radio-button value="工厂设备">工厂设备</el-radio-button>
          <el-radio-button value="医疗设备">医疗设备</el-radio-button>
        </el-radio-group>
        <el-button type="primary" :icon="Download" @click="exportStatus">导出设备状态表</el-button>
      </div>
    </div>

    <div class="metric-strip">
      <div class="metric">
        <div class="v">{{ kpi.completionRate }}<small>%</small></div>
        <div class="k">本年定期维保完成率（{{ kpi.doneTot }}/{{ kpi.planTot }} 个保养月）</div>
      </div>
      <div class="metric">
        <div class="v">{{ rel.mttrHours === null ? '—' : rel.mttrHours }}<small v-if="rel.mttrHours !== null">小时</small></div>
        <div class="k"><span class="en">MTTR</span> 平均修复时间 · 累计停机 {{ rel.downtimeHours }} 小时</div>
      </div>
      <div class="metric">
        <div class="v">{{ rel.mtbfDays === null ? '暂无故障' : rel.mtbfDays }}<small v-if="rel.mtbfDays !== null">天</small></div>
        <div class="k"><span class="en">MTBF</span> 平均故障间隔（日历时间口径）</div>
      </div>
      <div class="metric">
        <div class="v">¥{{ totalCost.toLocaleString() }}</div>
        <div class="k">累计维保成本（工单 + 备件）· 故障 {{ rel.faultCount }} 次</div>
      </div>
    </div>

    <el-row :gutter="14">
      <el-col :xs="24" :lg="14">
        <div class="panel chart-panel">
          <div class="panel-head"><h3>近 12 个月维保工单趋势</h3></div>
          <TrendBarChart :data="trend" />
        </div>
      </el-col>
      <el-col :xs="24" :lg="10">
        <div class="panel chart-panel">
          <div class="panel-head"><h3>故障类型构成</h3></div>
          <HBarChart :data="faults" :colors="faultColors" />
          <p class="panel-foot">按故障描述关键词归类，用于定位共性问题与备件储备。</p>
        </div>
      </el-col>
    </el-row>

    <!-- 单台设备可靠性与成本 -->
    <div class="panel">
      <div class="panel-head">
        <h3>单台设备可靠性与成本</h3>
        <span class="hint">点击行查看设备履历</span>
      </div>
      <el-table v-if="!isMobile" :data="deviceRows" empty-text="暂无数据" @row-click="goDevice" class="clickable">
        <el-table-column label="年度状态" width="104">
          <template #default="{ row }"><span class="status-badge" :class="row._status.key">{{ row._status.label }}</span></template>
        </el-table-column>
        <el-table-column label="设备" min-width="190" show-overflow-tooltip>
          <template #default="{ row }">{{ row.machineCode }} · {{ row.modelConfig }}</template>
        </el-table-column>
        <el-table-column prop="hospitalName" label="所属单位" min-width="140" show-overflow-tooltip />
        <el-table-column label="故障" width="76" align="center">
          <template #default="{ row }"><span class="num-tab">{{ row._rel.faultCount }} 次</span></template>
        </el-table-column>
        <el-table-column label="MTTR" width="104" align="right">
          <template #default="{ row }"><span class="num-tab">{{ row._rel.mttrHours === null ? '—' : row._rel.mttrHours + ' 小时' }}</span></template>
        </el-table-column>
        <el-table-column label="MTBF" width="104" align="right">
          <template #default="{ row }"><span class="num-tab">{{ row._rel.mtbfDays === null ? '暂无故障' : row._rel.mtbfDays + ' 天' }}</span></template>
        </el-table-column>
        <el-table-column label="备件消耗" width="112" align="right">
          <template #default="{ row }"><span class="num-tab">¥{{ row._cost.partsCost.toLocaleString() }}</span></template>
        </el-table-column>
        <el-table-column label="总成本" width="112" align="right">
          <template #default="{ row }"><b class="num-tab">¥{{ (row._cost.recordCost + row._cost.partsCost).toLocaleString() }}</b></template>
        </el-table-column>
      </el-table>
      <div v-else class="list-rows">
        <div v-for="row in deviceRows" :key="row.id" class="list-row" @click="goDevice(row)">
          <div class="main">
            <div class="title">{{ row.machineCode }} · {{ row.modelConfig }}</div>
            <div class="sub">
              故障 {{ row._rel.faultCount }} 次
              <template v-if="row._rel.mttrHours !== null"> · MTTR {{ row._rel.mttrHours }} 小时</template>
              <template v-if="row._rel.mtbfDays !== null"> · MTBF {{ row._rel.mtbfDays }} 天</template>
            </div>
          </div>
          <div class="side">
            <span class="status-badge" :class="row._status.key">{{ row._status.label }}</span>
            <div class="sub num-tab" style="margin-top: 4px">¥{{ (row._cost.recordCost + row._cost.partsCost).toLocaleString() }}</div>
          </div>
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-head"><h3>按所属单位汇总</h3></div>
      <el-table :data="byUnit" size="small" empty-text="暂无数据">
        <el-table-column prop="hospital" label="所属单位" min-width="160" show-overflow-tooltip />
        <el-table-column prop="devices" label="设备数" width="80" align="center" />
        <el-table-column label="逾期" width="76" align="center">
          <template #default="{ row }">
            <span v-if="row.overdue" class="overdue-num">{{ row.overdue }}</span>
            <span v-else class="muted">0</span>
          </template>
        </el-table-column>
        <el-table-column prop="records" label="工单数" width="80" align="center" />
        <el-table-column prop="faults" label="故障数" width="80" align="center" />
        <el-table-column label="工单费用" width="120" align="right">
          <template #default="{ row }"><span class="num-tab">¥{{ row.cost.toLocaleString() }}</span></template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Download } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { getDevices } from '../api/devices'
import { getAllRecords } from '../api/maintenance'
import {
  summarize, monthlyTrend, faultBreakdown, hospitalBreakdown, filterByIndustry,
  reliability, deviceCostSummary, annualStatus, deviceStatusToCsv, fmtLocalDate
} from '../utils/analytics'
import { useIsMobile, downloadCsv } from '../composables'
import TrendBarChart from '../components/charts/TrendBarChart.vue'
import HBarChart from '../components/charts/HBarChart.vue'

const router = useRouter()
const isMobile = useIsMobile()
const devices = ref([])
const allRecords = ref([])
const industry = ref('全部')
const faultColors = ['#c25e5e', '#d9a05b', '#8db4e2', '#7fb69e', '#a8b3c2', '#c9ced6']

const view = computed(() => filterByIndustry(devices.value, allRecords.value, industry.value))
const kpi = computed(() => summarize(view.value.devices, view.value.records))
const rel = computed(() => reliability(view.value.devices, view.value.records))
const totalCost = computed(() => {
  const c = deviceCostSummary(view.value.records)
  return c.recordCost + c.partsCost
})
const trend = computed(() => monthlyTrend(view.value.records, 12))
const faults = computed(() => faultBreakdown(view.value.records))
const byUnit = computed(() => hospitalBreakdown(view.value.devices, view.value.records))
const deviceRows = computed(() =>
  view.value.devices
    .map(d => {
      const recs = view.value.records.filter(r => r.deviceId === d.id)
      return { ...d, _status: annualStatus(d, recs), _rel: reliability([d], recs), _cost: deviceCostSummary(recs) }
    })
    .sort((a, b) => (b._cost.recordCost + b._cost.partsCost) - (a._cost.recordCost + a._cost.partsCost))
)

function goDevice(row) { router.push(`/devices/${row.id}`) }

function exportStatus() {
  downloadCsv(deviceStatusToCsv(view.value.devices, view.value.records), `设备状态表_${fmtLocalDate(new Date())}.csv`)
  ElMessage.success(`已导出设备状态表：${view.value.devices.length} 台`)
}

onMounted(async () => {
  try { devices.value = await getDevices() } catch (e) { console.error(e) }
  try { allRecords.value = await getAllRecords() } catch (e) { console.error(e) }
})
</script>

<style scoped>
.chart-panel { height: calc(100% - 14px); margin-bottom: 14px; }
.panel-foot { font-size: 12.5px; color: var(--ink-3); margin: 14px 0 0; line-height: 1.6; }
.overdue-num { color: var(--danger); font-weight: 700; }
</style>
