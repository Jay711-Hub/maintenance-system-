<template>
  <div class="device-list">
    <div class="page-header">
      <div class="header-actions">
        <el-input
          v-model="keyword"
          placeholder="搜索..."
          :prefix-icon="Search"
          class="search-input"
          clearable
          @input="doSearch"
        />
        <el-button v-if="store.canEdit.value" type="primary" :icon="Plus" @click="$router.push('/devices/add')">
          添加设备
        </el-button>
      </div>
      <div class="header-stats">
        <span>共 <strong>{{ list.length }}</strong> 台设备</span>
      </div>
    </div>

    <div class="table-wrap">
    <el-table :data="list" stripe border style="width: 100%" v-loading="loading" empty-text="暂无设备数据"
      :size="isMobile ? 'small' : 'default'">
      <el-table-column type="index" label="#" :width="isMobile ? 40 : 60" />
      <el-table-column prop="category" label="类别" :width="isMobile ? 50 : 70">
        <template #default="{ row }">
          <el-tag :type="row.category === '3D' ? 'success' : ''" :size="isMobile ? 'small' : 'small'">{{ row.category }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="machineCode" label="代号" :width="isMobile ? 70 : 110" show-overflow-tooltip />
      <el-table-column prop="hospitalName" label="医院名称" min-width="100" show-overflow-tooltip />
      <el-table-column v-if="!isMobile" prop="modelConfig" label="产品型号/配置" min-width="120" show-overflow-tooltip />
      <el-table-column v-if="!isMobile" prop="serialNumber" label="序列号" width="130" show-overflow-tooltip />
      <el-table-column v-if="!isMobile" prop="shippingDate" label="发货日期" width="110">
        <template #default="{ row }">
          <span>{{ row.shippingDate || '-' }}</span>
        </template>
      </el-table-column>
      <el-table-column v-if="!isMobile" prop="acceptanceDate" label="验收日期" width="110">
        <template #default="{ row }">
          <span>{{ row.acceptanceDate || '-' }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="nextMaintenanceDate" label="下次维保" :width="isMobile ? 90 : 120" show-overflow-tooltip>
        <template #default="{ row }">
          <span v-if="row.nextMaintenanceDate" :style="isMobile ? 'font-size:12px' : ''">{{ row.nextMaintenanceDate }}</span>
          <span v-else style="color: #c0c4cc;font-size:12px">未设置</span>
        </template>
      </el-table-column>
      <el-table-column :label="isMobile ? '状态' : '维保状态'" :width="isMobile ? 80 : 120">
        <template #default="{ row }">
          <el-tag :type="getStatus(row.nextMaintenanceDate).type" size="small" effect="plain">
            {{ isMobile ? getStatus(row.nextMaintenanceDate).text.slice(0, 6) : getStatus(row.nextMaintenanceDate).text }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" :width="isMobile ? 110 : 200" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" size="small" link @click="$router.push(`/devices/${row.id}`)">
            详情
          </el-button>
          <el-button type="primary" size="small" link @click="$router.push(`/devices/${row.id}/edit`)"
            v-if="store.canEdit.value && !isMobile">
            编辑
          </el-button>
          <el-button v-if="store.canDelete.value && !isMobile" type="danger" size="small" link @click="handleDelete(row)">
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { getDevices, searchDevices, deleteDevice } from '../api/devices'
import { getMaintenanceStatus } from '../utils/maintenance'
import { useUserStore } from '../stores/user'
import { Search, Plus } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'

const store = useUserStore()

const list = ref([])
const keyword = ref('')
const loading = ref(false)
const isMobile = ref(false)

function checkMobile() {
  isMobile.value = window.innerWidth < 768
}

async function doSearch() {
  list.value = await searchDevices(keyword.value)
}

function getStatus(date) {
  return getMaintenanceStatus(date)
}

function handleDelete(row) {
  ElMessageBox.confirm(`确定要删除「${row.hospitalName} / ${row.machineCode}」吗？该操作不可恢复。`, '确认删除', {
    confirmButtonText: '删除',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    await deleteDevice(row.id)
    list.value = await getDevices()
    ElMessage.success('删除成功')
  }).catch(() => {})
}

onMounted(async () => {
  checkMobile()
  window.addEventListener('resize', checkMobile)
  try {
    list.value = await getDevices()
  } catch (e) {
    console.error('加载设备列表失败:', e)
    list.value = []
  }
})

onUnmounted(() => {
  window.removeEventListener('resize', checkMobile)
})
</script>

<style scoped>
.page-header {
  margin-bottom: 16px;
}
.header-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}
.header-stats {
  font-size: 13px;
  color: #909399;
}
.search-input {
  width: 320px;
}
.table-wrap {
  overflow-x: auto;
}

@media (max-width: 767px) {
  .header-actions {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }
  .search-input {
    width: 100%;
  }
}
</style>
