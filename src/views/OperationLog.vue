<template>
  <div class="operation-log">
    <h2 class="section-title">操作日志</h2>
    <p class="section-desc">记录系统所有重要操作，便于追溯</p>

    <div style="margin-bottom: 16px">
      <el-radio-group v-model="filterAction" @change="doFilter" size="small">
        <el-radio-button value="">全部</el-radio-button>
        <el-radio-button value="新增设备">新增设备</el-radio-button>
        <el-radio-button value="编辑设备">编辑设备</el-radio-button>
        <el-radio-button value="删除设备">删除设备</el-radio-button>
        <el-radio-button value="新增维保记录">维保记录</el-radio-button>
        <el-radio-button value="新增用户">用户</el-radio-button>
      </el-radio-group>
    </div>

    <el-table :data="filteredLogs" border stripe v-loading="loading" empty-text="暂无操作记录" size="small">
      <el-table-column prop="time" label="时间" width="160">
        <template #default="{ row }">
          {{ new Date(row.time).toLocaleString('zh-CN') }}
        </template>
      </el-table-column>
      <el-table-column prop="user" label="操作人" width="100" />
      <el-table-column label="操作" width="120">
        <template #default="{ row }">
          <el-tag :type="actionTag(row.action)" size="small">{{ row.action }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="target" label="目标" min-width="160" show-overflow-tooltip />
      <el-table-column prop="detail" label="详情" min-width="120" show-overflow-tooltip />
    </el-table>

    <div style="margin-top: 12px; font-size: 12px; color: #909399">
      共 {{ logs.length }} 条记录（最近 100 条）
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getLogs } from '../api/datasource'

const logs = ref([])
const loading = ref(false)
const filterAction = ref('')

const filteredLogs = computed(() => {
  if (!filterAction.value) return logs.value
  if (filterAction.value === '维保记录') {
    return logs.value.filter(l => l.action.includes('维保记录'))
  }
  if (filterAction.value === '用户') {
    return logs.value.filter(l => l.action.includes('用户'))
  }
  return logs.value.filter(l => l.action === filterAction.value)
})

function actionTag(action) {
  if (action.includes('新增')) return 'success'
  if (action.includes('编辑')) return 'warning'
  if (action.includes('删除')) return 'danger'
  return 'info'
}

onMounted(async () => {
  loading.value = true
  logs.value = await getLogs(100)
  loading.value = false
})
</script>

<style scoped>
.section-title {
  font-size: 16px;
  font-weight: 500;
  color: #303133;
  margin: 0 0 4px;
}
.section-desc {
  font-size: 13px;
  color: #909399;
  margin: 0 0 16px;
}
</style>
