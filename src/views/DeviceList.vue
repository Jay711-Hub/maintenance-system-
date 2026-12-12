<template>
  <div class="device-list">
    <div class="page-head">
      <div>
        <h2>设备台账</h2>
        <p>全部在管设备档案：所属单位、类别型号、维保频次与下次维保日期。共 {{ filtered.length }} 台。</p>
      </div>
      <el-button v-if="store.canEdit.value" type="primary" :icon="Plus" @click="$router.push('/devices/add')">
        新增设备
      </el-button>
    </div>

    <div class="panel">
      <div class="filters">
        <el-input v-model="keyword" placeholder="搜索代号 / 单位 / 型号 / 序列号" :prefix-icon="Search" clearable class="f-search" />
        <el-select v-model="industry" class="f-select" placeholder="行业场景">
          <el-option label="全部场景" value="全部" />
          <el-option label="工厂设备" value="工厂设备" />
          <el-option label="医疗设备" value="医疗设备" />
        </el-select>
        <el-select v-model="category" class="f-select" placeholder="设备类别" clearable>
          <el-option v-for="c in categories" :key="c" :label="c" :value="c" />
        </el-select>
        <el-select v-model="level" class="f-select" placeholder="维保状态" clearable>
          <el-option label="已逾期" value="overdue" />
          <el-option label="7 天内到期" value="urgent" />
          <el-option label="30 天内到期" value="soon" />
          <el-option label="正常" value="normal" />
        </el-select>
      </div>

      <el-table :data="paged" stripe v-loading="loading" empty-text="暂无符合条件的设备"
        :size="isMobile ? 'small' : 'default'" @row-click="goDetail" class="clickable">
        <el-table-column type="index" label="#" :width="isMobile ? 40 : 52" />
        <el-table-column prop="machineCode" label="设备代号" :width="isMobile ? 84 : 118" show-overflow-tooltip sortable />
        <el-table-column prop="modelConfig" label="型号" min-width="160" show-overflow-tooltip />
        <el-table-column v-if="!isMobile" label="行业场景" width="96">
          <template #default="{ row }"><el-tag size="small" effect="plain">{{ industryOf(row) }}</el-tag></template>
        </el-table-column>
        <el-table-column prop="category" label="类别" width="104" show-overflow-tooltip />
        <el-table-column prop="hospitalName" label="所属单位" min-width="150" show-overflow-tooltip />
        <el-table-column v-if="!isMobile" prop="serialNumber" label="序列号" width="140" show-overflow-tooltip />
        <el-table-column v-if="!isMobile" prop="frequency" label="保养频次" width="92" />
        <el-table-column prop="nextMaintenanceDate" label="下次维保" width="112" sortable>
          <template #default="{ row }">{{ row.nextMaintenanceDate || '未设置' }}</template>
        </el-table-column>
        <el-table-column label="维保状态" width="128">
          <template #default="{ row }">
            <el-tag :type="LEVEL_META[reminderLevel(row.nextMaintenanceDate).level].tag" size="small" effect="plain">
              {{ reminderLevel(row.nextMaintenanceDate).label }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" :width="isMobile ? 64 : 170" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" link @click.stop="$router.push(`/devices/${row.id}`)">详情</el-button>
            <el-button v-if="store.canEdit.value && !isMobile" type="primary" size="small" link @click.stop="$router.push(`/devices/${row.id}/edit`)">编辑</el-button>
            <el-button v-if="store.canDelete.value && !isMobile" type="danger" size="small" link @click.stop="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        v-if="filtered.length > pageSize"
        v-model:current-page="page" :page-size="pageSize" :total="filtered.length"
        layout="total, prev, pager, next" class="pager"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { getDevices, deleteDevice } from '../api/devices'
import { reminderLevel, industryOf, LEVEL_META } from '../utils/analytics'
import { useUserStore } from '../stores/user'
import { Search, Plus } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'

const store = useUserStore()
const router = useRouter()
const list = ref([])
const keyword = ref('')
const industry = ref('全部')
const category = ref('')
const level = ref('')
const loading = ref(false)
const isMobile = ref(false)
const page = ref(1)
const pageSize = 12

const categories = computed(() => [...new Set(list.value.map(d => d.category).filter(Boolean))].sort())
const filtered = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return list.value.filter(d => {
    if (industry.value !== '全部' && industryOf(d) !== industry.value) return false
    if (category.value && d.category !== category.value) return false
    if (level.value && reminderLevel(d.nextMaintenanceDate).level !== level.value) return false
    if (!kw) return true
    return [d.machineCode, d.hospitalName, d.modelConfig, d.serialNumber, d.category]
      .some(f => String(f || '').toLowerCase().includes(kw))
  })
})
const paged = computed(() => filtered.value.slice((page.value - 1) * pageSize, page.value * pageSize))
watch([keyword, industry, category, level], () => { page.value = 1 })

function checkMobile() { isMobile.value = window.innerWidth < 768 }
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
  checkMobile()
  window.addEventListener('resize', checkMobile)
  loading.value = true
  try { list.value = await getDevices() } catch (e) { console.error('加载设备台账失败:', e); list.value = [] }
  loading.value = false
})
onUnmounted(() => window.removeEventListener('resize', checkMobile))
</script>

<style scoped>
.device-list { display: flex; flex-direction: column; gap: 14px; }
.page-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 14px; flex-wrap: wrap; }
.page-head h2 { font-size: 20px; font-weight: 650; color: #1f2d3d; margin: 0; }
.page-head p { font-size: 13px; color: #909399; margin: 5px 0 0; }
.panel { background: #fff; border-radius: 12px; padding: 16px 18px; border: 1px solid #eef1f6; box-shadow: 0 1px 4px rgba(31,45,61,.05); }
.filters { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 14px; }
.f-search { width: 300px; max-width: 100%; }
.f-select { width: 148px; }
.clickable :deep(.el-table__row) { cursor: pointer; }
.pager { margin-top: 14px; justify-content: flex-end; }
@media (max-width: 767px) {
  .f-search, .f-select { width: 100%; }
}
</style>
