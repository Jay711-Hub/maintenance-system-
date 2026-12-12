<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h2>到期提醒中心</h2>
        <p>按逾期 → 7 天内 → 30 天内分级预警，提前排期、避免漏保。点击任意一行查看设备台账与维保历史。</p>
      </div>
      <el-radio-group v-model="industry">
        <el-radio-button value="全部">全部场景</el-radio-button>
        <el-radio-button value="工厂设备">工厂设备</el-radio-button>
        <el-radio-button value="医疗设备">医疗设备</el-radio-button>
      </el-radio-group>
    </div>

    <el-row :gutter="14" class="level-cards">
      <el-col v-for="lv in levelCards" :key="lv.level" :xs="12" :sm="6">
        <div class="level-card" :class="{ active: levelFilter === lv.level }" :style="{ '--c': lv.color }" @click="toggleLevel(lv.level)">
          <div class="level-count">{{ lv.count }}</div>
          <div class="level-label">{{ lv.label }}</div>
        </div>
      </el-col>
    </el-row>

    <div class="panel">
      <div class="panel-tools">
        <el-input v-model="keyword" placeholder="搜索设备代号 / 所属单位 / 型号" :prefix-icon="Search" clearable class="search" />
        <el-button :icon="Download" @click="exportCsv">导出提醒清单 CSV</el-button>
      </div>
      <el-table v-if="!isMobile" :data="paged" empty-text="暂无符合条件的提醒" @row-click="goDevice" class="clickable">
        <el-table-column label="预警级别" width="128">
          <template #default="{ row }">
            <el-tag :type="LEVEL_META[row._reminder.level].tag" effect="dark" size="small">{{ row._reminder.label }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="machineCode" label="设备代号" width="120" show-overflow-tooltip />
        <el-table-column prop="modelConfig" label="型号" min-width="170" show-overflow-tooltip />
        <el-table-column label="行业场景" width="96">
          <template #default="{ row }"><el-tag size="small" effect="plain">{{ industryOf(row) }}</el-tag></template>
        </el-table-column>
        <el-table-column prop="category" label="类别" width="104" show-overflow-tooltip />
        <el-table-column prop="hospitalName" label="所属单位" min-width="150" show-overflow-tooltip />
        <el-table-column prop="frequency" label="保养频次" width="96" />
        <el-table-column prop="nextMaintenanceDate" label="下次维保日期" width="126" sortable />
      </el-table>
      <div v-else class="list-rows">
        <div v-for="d in paged" :key="d.id" class="list-row" @click="goDevice(d)">
          <div class="main">
            <div class="title">{{ d.machineCode }} · {{ d.modelConfig }}</div>
            <div class="sub">{{ d.hospitalName }} · 下次维保 {{ d.nextMaintenanceDate || '未设置' }}</div>
          </div>
          <el-tag :type="LEVEL_META[d._reminder.level].tag" effect="plain" size="small">{{ d._reminder.label }}</el-tag>
        </div>
        <div v-if="!paged.length" class="empty-note">暂无符合条件的提醒</div>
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
import { Search, Download } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { getDevices } from '../api/devices'
import { buildReminders, statusDistribution, filterByIndustry, industryOf, LEVEL_META, toCsv } from '../utils/analytics'
import { useIsMobile } from '../composables'

const router = useRouter()
const isMobile = useIsMobile()
const devices = ref([])
const industry = ref('全部')
const levelFilter = ref('')
const keyword = ref('')
const page = ref(1)
const pageSize = 12

const viewDevices = computed(() => filterByIndustry(devices.value, [], industry.value).devices)
const levelCards = computed(() =>
  statusDistribution(viewDevices.value).filter(d => d.level !== 'unset')
)
const reminders = computed(() => buildReminders(viewDevices.value))
const filtered = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return reminders.value.filter(d => {
    if (levelFilter.value && d._reminder.level !== levelFilter.value) return false
    if (!kw) return true
    return [d.machineCode, d.hospitalName, d.modelConfig, d.category]
      .some(f => String(f || '').toLowerCase().includes(kw))
  })
})
const paged = computed(() => filtered.value.slice((page.value - 1) * pageSize, page.value * pageSize))
watch([industry, levelFilter, keyword], () => { page.value = 1 })

function toggleLevel(level) {
  levelFilter.value = levelFilter.value === level ? '' : level
}
function goDevice(row) { router.push(`/devices/${row.id}`) }

function exportCsv() {
  const csv = toCsv(
    ['预警级别', '设备代号', '型号', '行业场景', '类别', '所属单位', '保养频次', '下次维保日期'],
    filtered.value.map(d => [
      d._reminder.label, d.machineCode, d.modelConfig, industryOf(d),
      d.category, d.hospitalName, d.frequency, d.nextMaintenanceDate
    ])
  )
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `到期提醒清单_${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
  ElMessage.success(`已导出 ${filtered.value.length} 条提醒`)
}

onMounted(async () => {
  try { devices.value = await getDevices() } catch (e) { console.error(e) }
})
</script>

<style scoped>
.level-cards > .el-col { margin-bottom: 2px; }
.level-card {
  background: #fff; border: 1px solid var(--line);
  border-radius: 12px; padding: 14px 16px; cursor: pointer;
  box-shadow: var(--shadow); transition: border-color .15s ease;
}
.level-card:hover { border-color: #cfd9e6; }
.level-card.active { outline: 2px solid var(--c); outline-offset: -2px; }
.level-count { font-size: 26px; font-weight: 700; color: var(--ink); line-height: 1.1; font-variant-numeric: tabular-nums; }
.level-label { font-size: 12.5px; color: var(--ink-3); margin-top: 3px; }
.panel-tools { display: flex; justify-content: space-between; gap: 12px; margin-bottom: 14px; flex-wrap: wrap; }
.search { width: 320px; max-width: 100%; }
@media (max-width: 767px) { .search { width: 100%; } }
</style>
