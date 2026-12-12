<template>
  <div class="record-export-card">
    <el-form inline size="default">
      <el-form-item label="筛选方式">
        <el-radio-group v-model="filterType" @change="onFilterChange">
          <el-radio value="all">全部</el-radio>
          <el-radio value="year">按年度</el-radio>
          <el-radio value="device">按设备</el-radio>
        </el-radio-group>
      </el-form-item>

      <el-form-item v-if="filterType === 'year'" label="选择年份">
        <el-select v-model="selectedYear" placeholder="选择年份" style="width: 140px" @change="applyFilter">
          <el-option v-for="y in availableYears" :key="y" :label="y + '年'" :value="y" />
        </el-select>
      </el-form-item>

      <el-form-item v-if="filterType === 'device'" label="选择设备">
        <el-select v-model="selectedDeviceId" placeholder="选择设备" style="width: 280px" @change="applyFilter" filterable>
          <el-option
            v-for="d in devices"
            :key="d.id"
            :label="d.hospitalName + ' - ' + d.machineCode"
            :value="d.id"
          />
        </el-select>
      </el-form-item>
    </el-form>

    <div style="margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center">
      <span class="result-count">共 {{ filteredRecords.length }} 条记录</span>
      <el-button type="primary" :disabled="filteredRecords.length === 0" @click="doExport">
        <el-icon><Download /></el-icon> 导出 Excel
      </el-button>
    </div>

    <el-table :data="filteredRecords" border stripe size="small" max-height="420" v-if="filteredRecords.length > 0">
      <el-table-column prop="maintenanceDate" label="日期" width="120" sortable />
      <el-table-column prop="deviceName" label="设备/所属单位" min-width="160">
        <template #default="{ row }">
          {{ row.deviceName || getDeviceName(row.deviceId) }}
        </template>
      </el-table-column>
      <el-table-column prop="title" label="保养标题" width="130" />
      <el-table-column label="异常问题" min-width="200">
        <template #default="{ row }">
          <template v-if="parsedContent(row.content).type === 'issues'">
            <el-tag size="small" type="warning" style="margin-right: 4px">有异常</el-tag>
            {{ parsedContent(row.content).issues.length }} 个问题点
          </template>
          <template v-else>
            <el-tag size="small" type="success">无异常</el-tag>
          </template>
        </template>
      </el-table-column>
      <el-table-column prop="engineer" label="工程师" width="100" />
      <el-table-column label="附件" width="70">
        <template #default="{ row }">
          {{ getAttCount(row.attachments) }} 个
        </template>
      </el-table-column>
    </el-table>
    <el-empty v-else description="暂无匹配的维保记录" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getAllRecords } from '../api/maintenance'
import { getDevices } from '../api/devices'
import { Download } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import * as XLSX from 'xlsx'

const allRecords = ref([])
const devices = ref([])
const filterType = ref('all')
const selectedYear = ref(new Date().getFullYear())
const selectedDeviceId = ref('')

const availableYears = computed(() => {
  const years = new Set()
  allRecords.value.forEach(r => {
    if (r.maintenanceDate) {
      years.add(new Date(r.maintenanceDate).getFullYear())
    }
  })
  return [...years].sort((a, b) => b - a)
})

const filteredRecords = ref([])

function getDeviceName(deviceId) {
  const d = devices.value.find(x => x.id === deviceId)
  return d ? (d.hospitalName + ' - ' + d.machineCode) : deviceId
}

// PocketBase file 字段: 单文件返回字符串, 多文件返回数组
function getAttCount(att) {
  if (!att) return 0
  if (Array.isArray(att)) return att.length
  if (typeof att === 'string') return att.length > 0 ? 1 : 0
  return 0
}

function parsedContent(raw) {
  if (!raw) return { type: 'text', text: '' }
  try {
    const parsed = JSON.parse(raw)
    if (parsed && parsed.type === 'issues' && Array.isArray(parsed.issues)) {
      return { type: 'issues', issues: parsed.issues }
    }
  } catch {}
  return { type: 'text', text: raw }
}

function applyFilter() {
  if (filterType.value === 'all') {
    filteredRecords.value = [...allRecords.value]
  } else if (filterType.value === 'year') {
    filteredRecords.value = allRecords.value.filter(r => {
      if (!r.maintenanceDate) return false
      return new Date(r.maintenanceDate).getFullYear() === selectedYear.value
    })
  } else if (filterType.value === 'device') {
    filteredRecords.value = allRecords.value.filter(r => r.deviceId === selectedDeviceId.value)
  }
}

function onFilterChange() {
  if (filterType.value === 'device') {
    selectedDeviceId.value = devices.value[0]?.id || ''
  }
  applyFilter()
}

function doExport() {
  if (filteredRecords.value.length === 0) {
    ElMessage.warning('没有可导出的记录')
    return
  }

  const headers = ['日期', '设备/所属单位', '保养标题', '异常情况', '问题点数', '工程师', '附件数']
  const rows = filteredRecords.value.map(r => {
    const pc = parsedContent(r.content)
    let issueInfo = '无异常'
    let issueCount = 0
    if (pc.type === 'issues') {
      issueInfo = pc.issues.map((i, idx) =>
        `[${idx + 1}] ${i.description || ''} | 原因: ${i.cause || ''} | 解决: ${i.solution || ''}`
      ).join('; ')
      issueCount = pc.issues.length
    }
    return {
      '日期': r.maintenanceDate || '',
      '设备/所属单位': r.deviceName || getDeviceName(r.deviceId) || '',
      '保养标题': r.title || '',
      '异常情况': issueInfo,
      '问题点数': issueCount,
      '工程师': r.engineer || '',
      '附件数': getAttCount(r.attachments)
    }
  })

  const ws = XLSX.utils.json_to_sheet(rows, { header: headers })

  ws['!cols'] = [
    { wch: 12 }, { wch: 30 }, { wch: 16 },
    { wch: 50 }, { wch: 10 }, { wch: 12 }, { wch: 8 }
  ]

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, '维保记录')

  const label = filterType.value === 'year' ? `${selectedYear.value}年` :
    filterType.value === 'device' ? getDeviceName(selectedDeviceId.value) : '全部'
  XLSX.writeFile(wb, `维保记录导出_${label}_${new Date().toISOString().split('T')[0]}.xlsx`)
  ElMessage.success('导出成功！')
}

onMounted(async () => {
  try {
    const [records, devs] = await Promise.all([getAllRecords(), getDevices()])
    allRecords.value = records
    devices.value = devs
    filteredRecords.value = [...allRecords.value]
  } catch (e) {
    console.error('加载导出数据失败:', e)
    allRecords.value = []
    devices.value = []
    filteredRecords.value = []
  }
})
</script>

<style scoped>
.result-count {
  font-size: 13px;
  color: #606266;
}
</style>
