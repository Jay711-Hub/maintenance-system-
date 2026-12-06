<template>
  <div class="data-manager">
    <h2 class="section-title">数据管理</h2>
    <p class="section-desc">导出维保记录 Excel、导出/导入全量数据备份。用于日常汇报与跨设备迁移。</p>

    <el-row :gutter="16">
      <!-- 维保记录 Excel 导出（所有登录用户可用） -->
      <el-col :xs="24" :sm="24">
        <el-card shadow="hover" style="margin-bottom: 16px">
          <template #header>
            <div class="card-title">
              <el-icon><Download /></el-icon>
              <span>维保记录导出（Excel）</span>
            </div>
          </template>
          <p class="card-desc">按全部 / 年度 / 设备筛选维保记录，导出为 Excel 文件用于汇报</p>
          <RecordExportCard />
        </el-card>
      </el-col>

      <!-- 以下仅管理员可见 -->
      <template v-if="store.canManageUsers.value">
        <el-col :xs="24" :sm="12">
          <el-card shadow="hover">
            <template #header>
              <div class="card-title">
                <el-icon><Download /></el-icon>
                <span>导出全部数据（备份）</span>
              </div>
            </template>
            <p class="card-desc">将设备、维保记录、用户数据打包为 JSON 文件下载</p>
            <el-table :data="summary" border size="small" style="margin-bottom: 16px">
              <el-table-column prop="label" label="数据表" width="140" />
              <el-table-column prop="count" label="记录数" width="100" align="center" />
            </el-table>
            <el-button type="primary" :icon="Download" @click="handleExport" :loading="exporting">
              导出全部数据
            </el-button>
          </el-card>
        </el-col>

        <el-col :xs="24" :sm="12">
          <el-card shadow="hover">
            <template #header>
              <div class="card-title">
                <el-icon><Upload /></el-icon>
                <span>导入数据</span>
              </div>
            </template>
            <p class="card-desc" style="margin-bottom: 8px">
              选择之前导出的 JSON 文件，数据将合并到当前数据库
            </p>
            <el-alert
              title="注意：导入会覆盖同名ID的现有记录，不会删除已有数据"
              type="warning"
              :closable="false"
              show-icon
              style="margin-bottom: 16px"
            />
            <input
              ref="fileInput"
              type="file"
              accept=".json"
              style="display: none"
              @change="handleFileChange"
            />
            <el-button type="success" :icon="Upload" @click="openFilePicker" :loading="importing">
              选择文件并导入
            </el-button>
            <div v-if="importResult" class="import-result">
              <el-tag v-for="r in importResult" :key="r.table" style="margin-right: 8px; margin-top: 8px">
                {{ r.table }}: {{ r.count }} 条
              </el-tag>
            </div>
          </el-card>
        </el-col>
      </template>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { Download, Upload } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getDataSummary, exportAllData, importData } from '../api/datasource'
import { useUserStore } from '../stores/user'
import RecordExportCard from '../components/RecordExportCard.vue'

const store = useUserStore()
const summary = ref([])
const exporting = ref(false)
const importing = ref(false)
const fileInput = ref(null)
const importResult = ref(null)

async function loadSummary() {
  summary.value = await getDataSummary()
}

async function handleExport() {
  exporting.value = true
  try {
    const data = await exportAllData()
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `维保系统数据备份_${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    ElMessage.success('数据导出成功')
  } catch (err) {
    ElMessage.error('导出失败: ' + err.message)
  } finally {
    exporting.value = false
  }
}

function openFilePicker() {
  fileInput.value?.click()
}

async function handleFileChange(e) {
  const file = e.target.files?.[0]
  if (!file) return

  importing.value = true
  importResult.value = null
  try {
    const text = await file.text()
    const data = JSON.parse(text)

    if (!data.tables) {
      throw new Error('无效的数据文件格式')
    }

    const devicesCount = (data.tables.devices || []).length
    const recordsCount = (data.tables.maintenance_records || []).length
    const usersCount = (data.tables.users || []).length

    await ElMessageBox.confirm(
      `即将导入数据（设备: ${devicesCount} 条, 维保记录: ${recordsCount} 条, 用户: ${usersCount} 条）。\n\n已存在的同ID记录将被更新，新记录将被添加。是否继续？`,
      '确认导入',
      { confirmButtonText: '确定导入', cancelButtonText: '取消', type: 'warning' }
    )

    importResult.value = await importData(data.tables)
    await loadSummary()
    ElMessage.success('数据导入成功，刷新页面后生效')
  } catch (err) {
    if (err !== 'cancel') {
      ElMessage.error('导入失败: ' + (err.message || err))
    }
  } finally {
    importing.value = false
    if (fileInput.value) fileInput.value.value = ''
  }
}

onMounted(() => {
  loadSummary().catch(e => {
    console.error('加载数据概览失败:', e)
  })
})
</script>

<style scoped>
.section-title {
  font-size: 16px;
  font-weight: 500;
  color: #303133;
  margin: 0 0 8px;
}
.section-desc {
  font-size: 13px;
  color: #909399;
  margin: 0 0 20px;
}
.card-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 500;
}
.card-desc {
  font-size: 13px;
  color: #606266;
  margin: 0 0 12px;
  min-height: 40px;
}
.import-result {
  margin-top: 12px;
}
</style>
