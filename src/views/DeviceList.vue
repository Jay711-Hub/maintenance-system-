<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h2>设备台账</h2>
        <p>全部在管设备与年度维保状态：已逾期 / 维保中 / 待维保 / 已完成。共 {{ filtered.length }} 台。</p>
      </div>
      <el-button v-if="store.canEdit.value" type="primary" :icon="Plus" @click="$router.push('/devices/add')">
        新增设备
      </el-button>
    </div>

    <!-- 状态筛选（管理者最常用的切分） -->
    <div class="status-tabs">
      <button v-for="t in statusTabs" :key="t.key" class="status-tab" :class="{ active: statusFilter === t.key }"
        @click="statusFilter = t.key">
        {{ t.label }}<span class="tab-count">{{ t.count }}</span>
      </button>
    </div>

    <div class="panel">
      <div class="filters" style="margin-bottom: 14px">
        <el-input v-model="keyword" placeholder="搜索代号 / 单位 / 型号 / 序列号" :prefix-icon="Search" clearable class="f-search" />
        <el-select v-model="industry" class="f-select" placeholder="行业场景">
          <el-option label="全部场景" value="全部" />
          <el-option label="工厂设备" value="工厂设备" />
          <el-option label="医疗设备" value="医疗设备" />
        </el-select>
      </div>

      <!-- 桌面端表格 -->
      <el-table v-if="!isMobile" :data="paged" v-loading="loading" empty-text="暂无符合条件的设备"
        @row-click="goDetail" class="clickable">
        <el-table-column label="年度维保状态" width="118">
          <template #default="{ row }">
            <span class="status-badge" :class="row._status.key">{{ row._status.label }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="machineCode" label="设备代号" width="118" show-overflow-tooltip sortable />
        <el-table-column prop="modelConfig" label="型号" min-width="170" show-overflow-tooltip />
        <el-table-column label="所属单位" min-width="150" show-overflow-tooltip>
          <template #default="{ row }">{{ row.hospitalName }}<span class="muted"> · {{ industryOf(row) }}</span></template>
        </el-table-column>
        <el-table-column prop="category" label="类别" width="100" show-overflow-tooltip />
        <el-table-column label="本年进度" width="104" align="center">
          <template #default="{ row }">
            <span class="num-tab">{{ row._status.progress.done }}/{{ row._status.progress.plan }} 次</span>
          </template>
        </el-table-column>
        <el-table-column label="下次维保" width="150" sortable sort-by="nextMaintenanceDate">
          <template #default="{ row }">
            <span class="num-tab">{{ row.nextMaintenanceDate || '未设置' }}</span>
            <span class="detail-note" :class="row._status.key">{{ row._status.detail }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" link @click.stop="$router.push(`/devices/${row.id}`)">详情</el-button>
            <el-button v-if="store.canEdit.value" type="primary" size="small" link @click.stop="$router.push(`/devices/${row.id}/edit`)">编辑</el-button>
            <el-button v-if="store.canDelete.value" type="danger" size="small" link @click.stop="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 移动端卡片列表 -->
      <div v-else class="list-rows" v-loading="loading">
        <div v-for="d in paged" :key="d.id" class="list-row" @click="goDetail(d)">
          <div class="main">
            <div class="title">{{ d.machineCode }} · {{ d.modelConfig }}</div>
            <div class="sub">{{ d.hospitalName }} · 本年 {{ d._status.progress.done }}/{{ d._status.progress.plan }} 次</div>
            <div class="sub">下次维保 {{ d.nextMaintenanceDate || '未设置' }} · {{ d._status.detail }}</div>
          </div>
          <span class="status-badge" :class="d._status.key">{{ d._status.label }}</span>
        </div>
        <div v-if="!paged.length && !loading" class="empty-note">暂无符合条件的设备</div>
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
import { useRoute, useRouter } from 'vue-router'
import { getDevices, deleteDevice } from '../api/devices'
import { getAllRecords } from '../api/maintenance'
import { annualStatus, industryOf } from '../utils/analytics'
import { useUserStore } from '../stores/user'
import { useIsMobile } from '../composables'
import { Search, Plus } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'

const store = useUserStore()
const route = useRoute()
const router = useRouter()
const isMobile = useIsMobile()
const list = ref([])
const records = ref([])
const keyword = ref('')
const industry = ref('全部')
const statusFilter = ref(route.query.status || '')
const loading = ref(false)
const page = ref(1)
const pageSize = 12

const withStatus = computed(() =>
  list.value
    .map(d => ({ ...d, _status: annualStatus(d, records.value) }))
    .sort((a, b) => (a._status.order - b._status.order) || String(a.nextMaintenanceDate).localeCompare(String(b.nextMaintenanceDate)))
)
const statusTabs = computed(() => {
  const base = industry.value === '全部' ? withStatus.value : withStatus.value.filter(d => industryOf(d) === industry.value)
  const count = k => base.filter(d => d._status.key === k).length
  return [
    { key: '', label: '全部', count: base.length },
    { key: 'overdue', label: '已逾期', count: count('overdue') },
    { key: 'inprogress', label: '维保中', count: count('inprogress') },
    { key: 'due', label: '待维保', count: count('due') },
    { key: 'done', label: '已完成', count: count('done') }
  ]
})
const filtered = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return withStatus.value.filter(d => {
    if (industry.value !== '全部' && industryOf(d) !== industry.value) return false
    if (statusFilter.value && d._status.key !== statusFilter.value) return false
    if (!kw) return true
    return [d.machineCode, d.hospitalName, d.modelConfig, d.serialNumber, d.category]
      .some(f => String(f || '').toLowerCase().includes(kw))
  })
})
const paged = computed(() => filtered.value.slice((page.value - 1) * pageSize, page.value * pageSize))
watch([keyword, industry, statusFilter], () => { page.value = 1 })

function goDetail(row) { router.push(`/devices/${row.id}`) }

function handleDelete(row) {
  ElMessageBox.confirm(`确定要删除「${row.hospitalName} / ${row.machineCode}」吗？该操作不可恢复。`, '确认删除', {
    confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning'
  }).then(async () => {
    await deleteDevice(row.id)
    list.value = await getDevices()
    ElMessage.success('删除成功')
  }).catch(() => {})
}

onMounted(async () => {
  loading.value = true
  try { list.value = await getDevices() } catch (e) { console.error('加载设备台账失败:', e); list.value = [] }
  try { records.value = await getAllRecords() } catch (e) { console.error('加载工单失败:', e); records.value = [] }
  loading.value = false
})
</script>

<style scoped>
.status-tabs { display: flex; gap: 8px; flex-wrap: wrap; }
.status-tab {
  border: 1px solid var(--line); background: #fff; color: var(--ink-2);
  font-size: 13.5px; font-weight: 560; padding: 7px 16px; border-radius: 999px; cursor: pointer;
  transition: all .15s ease;
}
.status-tab:hover { border-color: #cfd9e6; color: var(--ink); }
.status-tab.active { background: var(--ink); border-color: var(--ink); color: #fff; }
.tab-count { margin-left: 6px; font-variant-numeric: tabular-nums; opacity: .75; font-weight: 650; }
.detail-note { display: block; font-size: 11.5px; margin-top: 1px; color: var(--ink-3); }
.detail-note.overdue { color: var(--danger); font-weight: 600; }
.detail-note.due { color: var(--warn); font-weight: 600; }
@media (max-width: 767px) {
  .status-tabs { flex-wrap: nowrap; overflow-x: auto; padding-bottom: 2px; -webkit-overflow-scrolling: touch; }
  .status-tab { flex-shrink: 0; }
}
</style>
