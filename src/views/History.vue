<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h2>维修履历</h2>
        <p>全部维保与故障工单，可按设备 / 类型 / 时间筛选；可靠性指标与报表由此导出。</p>
      </div>
      <div class="head-actions">
        <el-button :icon="Download" @click="exportReport('week')">导出周报</el-button>
        <el-button :icon="Download" @click="exportReport('month')">导出月报</el-button>
        <el-button type="primary" :icon="Download" @click="exportStatus">设备状态表</el-button>
      </div>
    </div>

    <!-- 可靠性汇总（随筛选变化） -->
    <div class="metric-strip">
      <div class="metric">
        <div class="v">{{ rel.mttrHours === null ? '—' : rel.mttrHours }}<small v-if="rel.mttrHours !== null">小时</small></div>
        <div class="k"><span class="en">MTTR</span> 平均修复时间（{{ rel.timedFaults }} 次有完整时间戳）</div>
      </div>
      <div class="metric">
        <div class="v">{{ rel.mtbfDays === null ? '暂无故障' : rel.mtbfDays }}<small v-if="rel.mtbfDays !== null">天</small></div>
        <div class="k"><span class="en">MTBF</span> 平均故障间隔（日历时间口径）</div>
      </div>
      <div class="metric">
        <div class="v">{{ filtered.length }}<small>条</small></div>
        <div class="k">筛选工单 · 故障 {{ faultInFilter }} 次 · 停机 {{ rel.downtimeHours }} 小时</div>
      </div>
      <div class="metric">
        <div class="v">¥{{ (cost.recordCost + cost.partsCost).toLocaleString() }}</div>
        <div class="k">筛选范围成本（工单 + 备件）</div>
      </div>
    </div>

    <div class="panel">
      <div class="filters" style="margin-bottom: 14px">
        <el-select v-model="deviceId" class="f-select" placeholder="全部设备" clearable filterable>
          <el-option v-for="d in devices" :key="d.id" :label="`${d.machineCode} · ${d.hospitalName}`" :value="d.id" />
        </el-select>
        <el-select v-model="recordType" class="f-select" placeholder="全部类型" clearable>
          <el-option label="定期保养" value="定期保养" />
          <el-option label="故障维修" value="故障维修" />
        </el-select>
        <el-select v-model="status" class="f-select" placeholder="全部状态" clearable>
          <el-option label="已完成" value="已完成" />
          <el-option label="进行中" value="进行中" />
        </el-select>
        <el-date-picker v-model="range" type="daterange" range-separator="至"
          start-placeholder="开始日期" end-placeholder="结束日期"
          value-format="YYYY-MM-DD" class="f-date" clearable />
        <el-input v-model="keyword" placeholder="搜索故障 / 内容 / 工程师" :prefix-icon="Search" clearable class="f-search" />
      </div>

      <!-- 桌面端表格 -->
      <el-table v-if="!isMobile" :data="paged" v-loading="loading" empty-text="暂无符合条件的工单"
        @row-click="goDevice" class="clickable">
        <el-table-column prop="maintenanceDate" label="日期" width="108" sortable />
        <el-table-column label="设备" min-width="170" show-overflow-tooltip>
          <template #default="{ row }">{{ row._deviceLabel }}</template>
        </el-table-column>
        <el-table-column label="类型" width="96">
          <template #default="{ row }">
            <el-tag size="small" :type="row.recordType === '故障维修' ? 'danger' : 'success'" effect="plain">
              {{ row.recordType || '定期保养' }}
            </el-tag>
            <el-tag v-if="row.status === '进行中'" size="small" type="primary" effect="dark" style="margin-left: 4px">进行中</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="故障 / 工作内容" min-width="240" show-overflow-tooltip>
          <template #default="{ row }">{{ row.faultDesc || row._text }}</template>
        </el-table-column>
        <el-table-column label="停机" width="92" align="right">
          <template #default="{ row }">
            <span v-if="row._downtime !== null" class="downtime num-tab">{{ row._downtime }} 小时</span>
            <span v-else class="muted">—</span>
          </template>
        </el-table-column>
        <el-table-column label="备件金额" width="104" align="right">
          <template #default="{ row }"><span class="num-tab">{{ row._partsTotal ? '¥' + row._partsTotal.toLocaleString() : '—' }}</span></template>
        </el-table-column>
        <el-table-column label="工单费用" width="104" align="right">
          <template #default="{ row }"><span class="num-tab">{{ row.cost ? '¥' + Number(row.cost).toLocaleString() : '—' }}</span></template>
        </el-table-column>
        <el-table-column prop="engineer" label="工程师" width="92" />
      </el-table>

      <!-- 移动端卡片 -->
      <div v-else class="list-rows" v-loading="loading">
        <div v-for="r in paged" :key="r.id" class="list-row" @click="goDevice(r)">
          <div class="main">
            <div class="title">{{ r._deviceLabel }}</div>
            <div class="sub">{{ r.faultDesc || r._text }}</div>
            <div class="sub num-tab">
              {{ r.maintenanceDate }} · {{ r.recordType || '定期保养' }}
              <template v-if="r._downtime !== null"> · 停机 {{ r._downtime }} 小时</template>
              <template v-if="r.status === '进行中'"> · 进行中</template>
            </div>
          </div>
          <div class="side">
            <div class="when num-tab">{{ (r.cost || r._partsTotal) ? '¥' + (Number(r.cost || 0) + r._partsTotal).toLocaleString() : '—' }}</div>
          </div>
        </div>
        <div v-if="!paged.length && !loading" class="empty-note">暂无符合条件的工单</div>
      </div>

      <el-pagination
        v-if="filtered.length > pageSize"
        v-model:current-page="page" :page-size="pageSize" :total="filtered.length"
        layout="total, prev, pager, next" class="pager"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { getDevices } from '../api/devices'
import { getAllRecords } from '../api/maintenance'
import {
  reliability, deviceCostSummary, partsTotalOf, filterByIndustry,
  reportRecordsToCsv, deviceStatusToCsv, parseLocalDate, fmtLocalDate
} from '../utils/analytics'
import { useIsMobile, downloadCsv } from '../composables'
import { Search, Download } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

const router = useRouter()
const isMobile = useIsMobile()
const devices = ref([])
const records = ref([])
const loading = ref(false)
const deviceId = ref('')
const recordType = ref('')
const status = ref('')
const range = ref(null)
const keyword = ref('')
const page = ref(1)
const pageSize = 12

const devById = computed(() => new Map(devices.value.map(d => [d.id, d])))

function recordText(r) {
  if (r.content && r.content !== '无' && !String(r.content).startsWith('{')) return r.content
  return r.recordType === '故障维修' ? '' : '定期保养完成'
}

const enriched = computed(() =>
  [...records.value]
    .sort((a, b) => String(b.maintenanceDate).localeCompare(String(a.maintenanceDate)))
    .map(r => {
      const d = devById.value.get(r.deviceId)
      const a = r.faultAt ? new Date(r.faultAt) : null
      const b = r.repairedAt ? new Date(r.repairedAt) : null
      return {
        ...r,
        _deviceLabel: d ? `${d.machineCode} · ${d.hospitalName}` : (r.deviceName || ''),
        _text: recordText(r),
        _partsTotal: partsTotalOf(r),
        _downtime: a && b && b >= a ? Math.round((b - a) / 360000) / 10 : null
      }
    })
)

const filtered = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return enriched.value.filter(r => {
    if (deviceId.value && r.deviceId !== deviceId.value) return false
    if (recordType.value && (r.recordType || '定期保养') !== recordType.value) return false
    if (status.value && (r.status || '已完成') !== status.value) return false
    if (range.value?.length === 2) {
      if (r.maintenanceDate < range.value[0] || r.maintenanceDate > range.value[1]) return false
    }
    if (kw && ![r.faultDesc, r._text, r.engineer, r._deviceLabel].some(f => String(f || '').toLowerCase().includes(kw))) return false
    return true
  })
})
const paged = computed(() => filtered.value.slice((page.value - 1) * pageSize, page.value * pageSize))
watch([deviceId, recordType, status, range, keyword], () => { page.value = 1 })

// 可靠性口径：筛选到单台时按该台算；否则按全部在管设备算（故障数取筛选范围）
const relDevices = computed(() =>
  deviceId.value ? devices.value.filter(d => d.id === deviceId.value) : devices.value
)
const rel = computed(() => reliability(relDevices.value, filtered.value))
const cost = computed(() => deviceCostSummary(filtered.value))
const faultInFilter = computed(() => filtered.value.filter(r => r.recordType === '故障维修').length)

function goDevice(row) { if (row.deviceId) router.push(`/devices/${row.deviceId}`) }

function exportReport(kind) {
  const today = new Date()
  let from, label
  if (kind === 'week') {
    const d = new Date(today)
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7)) // 本周一
    from = fmtLocalDate(d)
    label = '维保周报'
  } else {
    from = fmtLocalDate(new Date(today.getFullYear(), today.getMonth(), 1))
    label = '维保月报'
  }
  const to = fmtLocalDate(today)
  const rows = records.value.filter(r => r.maintenanceDate >= from && r.maintenanceDate <= to)
  downloadCsv(reportRecordsToCsv(rows, devices.value), `${label}_${from}_${to}.csv`)
  ElMessage.success(`已导出${label}：${rows.length} 条工单（${from} 至 ${to}）`)
}

function exportStatus() {
  downloadCsv(deviceStatusToCsv(devices.value, records.value), `设备状态表_${fmtLocalDate(new Date())}.csv`)
  ElMessage.success(`已导出设备状态表：${devices.value.length} 台`)
}

onMounted(async () => {
  loading.value = true
  try { devices.value = await getDevices() } catch (e) { console.error(e) }
  try { records.value = await getAllRecords() } catch (e) { console.error(e) }
  loading.value = false
})
</script>

<style scoped>
.downtime { color: var(--danger); font-weight: 600; }
</style>
