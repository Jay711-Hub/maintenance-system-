<template>
  <div class="device-detail" v-if="device">
    <div class="page-header">
      <el-button :icon="ArrowLeft" @click="$router.back()">返回</el-button>
      <div class="header-right">
        <el-button v-if="store.canEdit.value" type="primary" @click="$router.push(`/devices/${device.id}/maintenance/add`)">
          <el-icon><Edit /></el-icon> 添加维保记录
        </el-button>
        <el-button v-if="store.canEdit.value" @click="$router.push(`/devices/${device.id}/edit`)">
          <el-icon><EditPen /></el-icon> 编辑设备
        </el-button>
      </div>
    </div>

    <el-card style="margin-bottom: 16px">
      <template #header><span class="card-title">基本信息</span></template>
      <el-descriptions :column="3" border>
        <el-descriptions-item label="类别">
          <el-tag :type="device.category === '3D' ? 'success' : ''">{{ device.category }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="设备代号">{{ device.machineCode }}</el-descriptions-item>
        <el-descriptions-item label="产品型号">{{ device.modelConfig }}</el-descriptions-item>
        <el-descriptions-item label="设备序列号">{{ device.serialNumber }}</el-descriptions-item>
        <el-descriptions-item label="所属单位" :span="2">{{ device.hospitalName }}</el-descriptions-item>
        <el-descriptions-item label="单位地址">{{ device.hospitalAddress }}</el-descriptions-item>
      </el-descriptions>
    </el-card>

    <el-card style="margin-bottom: 16px">
      <template #header><span class="card-title">时间与维保</span></template>
      <el-descriptions :column="3" border>
        <el-descriptions-item label="发货时间">{{ device.shippingDate || '-' }}</el-descriptions-item>
        <el-descriptions-item label="验收时间">{{ device.acceptanceDate || '-' }}</el-descriptions-item>
        <el-descriptions-item label="保修年限">{{ device.warrantyYears || '-' }}</el-descriptions-item>
        <el-descriptions-item label="保养频次">{{ device.frequency || '-' }}</el-descriptions-item>
        <el-descriptions-item label="下次维保日期">
          <span v-if="device.nextMaintenanceDate">
            {{ device.nextMaintenanceDate }}
            <el-tag :type="status.type" size="small" style="margin-left: 8px">{{ status.text }}</el-tag>
          </span>
          <span v-else style="color: #c0c4cc">尚未设置</span>
        </el-descriptions-item>
        <el-descriptions-item label="备注">{{ device.remark || '-' }}</el-descriptions-item>
      </el-descriptions>
    </el-card>

    <el-card>
      <template #header>
        <div class="card-title-row">
          <span class="card-title">维保记录</span>
          <span class="record-count">共 {{ records.length }} 条</span>
        </div>
      </template>
      <el-timeline v-if="viewRecords.length > 0">
        <el-timeline-item
          v-for="record in viewRecords"
          :key="record.id"
          :timestamp="record.maintenanceDate"
          placement="top"
          :type="recordTypeMeta(record.recordType).elType"
          :color="recordTypeMeta(record.recordType).color"
        >
          <el-card shadow="hover" class="record-card">
            <div class="record-header">
              <span class="record-title">
                <template v-if="showTitle(record)">{{ record.title }}</template>
                <el-tag :type="recordTypeMeta(record.recordType).tagType" size="small" :style="showTitle(record) ? 'margin-left: 6px' : ''">
                  {{ record.recordType || '定期保养' }}
                </el-tag>
              </span>
              <div class="record-actions">
                <el-button v-if="store.canEdit.value" type="primary" size="small" text @click="$router.push(`/devices/${device.id}/maintenance/${record.id}/edit`)">编辑</el-button>
                <el-button v-if="store.canDelete.value" type="danger" size="small" text @click="handleDeleteRecord(record.id)">删除</el-button>
              </div>
            </div>

            <!-- 故障描述（故障维修 / 现场保修） -->
            <div class="record-content" v-if="record.faultDesc">
              <span class="block-label">故障描述</span>
              <div class="block-body">{{ record.faultDesc }}</div>
            </div>

            <!-- 现场异常问题点（定期保养发现问题，content 为 issues JSON） -->
            <div class="record-content" v-else-if="record._content.type === 'issues'">
              <span class="block-label">现场异常问题点</span>
              <el-table :data="record._content.issues" border size="small" style="margin-top: 4px">
                <el-table-column prop="description" label="问题描述" min-width="150" />
                <el-table-column prop="cause" label="问题原因" min-width="130" />
                <el-table-column prop="solution" label="解决方法" min-width="130" />
              </el-table>
            </div>
            <div class="record-content" v-else>
              {{ (record.content && record.content !== '无') ? record.content : '无异常' }}
            </div>

            <!-- 备件消耗（故障维修 / 现场保修） -->
            <div v-if="record._parts.length" class="parts-block">
              <span class="block-label">备件消耗</span>
              <el-table :data="record._parts" border size="small">
                <el-table-column prop="name" label="备件名称" min-width="160" />
                <el-table-column prop="spec" label="规格" min-width="120" />
                <el-table-column prop="qty" label="数量" width="80" />
                <el-table-column label="单价(¥)" width="100">
                  <template #default="{ row }">{{ (row.price || 0).toFixed(2) }}</template>
                </el-table-column>
                <el-table-column label="小计(¥)" width="110">
                  <template #default="{ row }">{{ ((row.qty || 0) * (row.price || 0)).toFixed(2) }}</template>
                </el-table-column>
              </el-table>
              <div class="parts-sum">合计: ¥{{ record._partsTotal.toFixed(2) }}</div>
            </div>

            <div class="record-meta">
              <span v-if="record.engineer">工程师: {{ record.engineer }}</span>
              <span v-if="getAttCount(record.attachments)">
                附件: {{ getAttCount(record.attachments) }} 个
              </span>
            </div>
            <div v-if="getAttCount(record.attachments)" class="attachments">
              <template v-for="(att, idx) in normalizeAtts(record.attachments, record.id)" :key="idx">
                <div class="attachment-item">
                  <el-icon><Document /></el-icon>
                  <span class="attachment-name">{{ att.name }}</span>
                  <el-button size="small" type="success" link @click="openAttachment(att)">查看</el-button>
                </div>
              </template>
            </div>
          </el-card>
        </el-timeline-item>
      </el-timeline>
      <el-empty v-else description="暂无维保记录" />
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getDeviceById } from '../api/devices'
import { getRecordsByDevice, deleteRecord } from '../api/maintenance'
import { getMaintenanceStatus, parseLocalDate } from '../utils/maintenance'
import { useUserStore } from '../stores/user'
import { ArrowLeft, Edit, EditPen, Document } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'

const route = useRoute()
const router = useRouter()
const store = useUserStore()
const device = ref(null)
const records = ref([])

const status = computed(() => {
  return getMaintenanceStatus(device.value?.nextMaintenanceDate)
})

// 统一时间线：按日期倒序（最新在上），并预解析 content/parts 供模板使用
const viewRecords = computed(() => {
  return [...records.value]
    .sort((a, b) => {
      const da = parseLocalDate(b.maintenanceDate) || new Date(0)
      const db = parseLocalDate(a.maintenanceDate) || new Date(0)
      return da - db
    })
    .map(r => {
      const parts = parseParts(r.parts)
      return {
        ...r,
        _content: parsedContent(r.content),
        _parts: parts,
        _partsTotal: parts.reduce((s, p) => s + (Number(p.qty) || 0) * (Number(p.price) || 0), 0)
      }
    })
})

// title 归一化别名：与记录类型同义（新记录 title 由类型自动生成）时不重复显示
const TITLE_ALIAS = ['定期维保', '定期保养', '故障维修', '现场保修']
function showTitle(record) {
  return !!record.title && !TITLE_ALIAS.includes(record.title)
}

function recordTypeMeta(type) {
  switch (type) {
    case '故障维修': return { tagType: 'danger', elType: 'danger', color: '#F56C6C' }
    default: return { tagType: 'success', elType: 'success', color: '#67C23A' } // 定期保养
  }
}

function parseParts(raw) {
  if (!raw) return []
  try {
    const arr = JSON.parse(raw)
    return Array.isArray(arr) ? arr : []
  } catch {
    return []
  }
}

function handleDeleteRecord(id) {
  ElMessageBox.confirm('确定删除该维保记录吗？', '确认删除', {
    confirmButtonText: '删除',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    await deleteRecord(id)
    records.value = await getRecordsByDevice(route.params.id)
    ElMessage.success('删除成功')
  }).catch(() => {})
}

function getAttCount(att) {
  if (!att) return 0
  if (Array.isArray(att)) return att.length
  if (typeof att === 'string') return att.length > 0 ? 1 : 0
  return 0
}

function normalizeAtts(att, recordId) {
  if (!att) return []
  // PB file 字段: 单文件是字符串, 多文件是数组
  const names = Array.isArray(att) ? att : (att ? [att] : [])
  return names.map(name => ({
    name: name,
    // PB 文件下载 URL 格式: /api/files/集合ID/记录ID/文件名
    url: (window.__MMS_PB_URL__ || 'http://127.0.0.1:8090') + '/api/files/pbc_2782804830/' + recordId + '/' + encodeURIComponent(name)
  }))
}

function openAttachment(att) {
  if (att.url) {
    window.open(att.url, '_blank')
  } else if (att.type && att.type.startsWith('image/')) {
    const win = window.open('', '_blank')
    if (win) {
      win.document.write(`<img src="${att.data}" style="max-width:100%" />`)
    }
  } else if (att.data) {
    const link = document.createElement('a')
    link.href = att.data
    link.download = att.name
    link.click()
  }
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

onMounted(async () => {
  try {
    device.value = await getDeviceById(route.params.id)
  } catch (e) {
    console.error('加载设备失败:', e)
  }
  try {
    records.value = await getRecordsByDevice(route.params.id)
  } catch (e) {
    console.error('加载维保记录失败:', e)
    records.value = []
  }
})
</script>

<style scoped>
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}
.header-right {
  display: flex;
  gap: 8px;
}
.card-title {
  font-size: 14px;
  font-weight: 500;
}
.card-title-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.record-count {
  font-size: 12px;
  color: #909399;
}
.record-card {
  margin-bottom: 4px;
}
.record-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.record-title {
  font-size: 14px;
  font-weight: 500;
}
.record-content {
  font-size: 13px;
  color: #606266;
  margin: 8px 0;
  white-space: pre-wrap;
}
.block-label {
  display: inline-block;
  font-size: 12px;
  font-weight: 500;
  color: #909399;
  margin-bottom: 4px;
}
.block-body {
  font-size: 13px;
  color: #606266;
  white-space: pre-wrap;
}
.parts-block {
  margin-top: 8px;
}
.parts-sum {
  text-align: right;
  font-size: 13px;
  font-weight: 500;
  color: #606266;
  margin-top: 6px;
}
.record-meta {
  font-size: 12px;
  color: #909399;
  display: flex;
  gap: 16px;
}
.attachments {
  margin-top: 8px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.attachment-item {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  background: #f5f7fa;
  border-radius: 4px;
  font-size: 12px;
}
.attachment-name {
  max-width: 150px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 767px) {
  .page-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
  .header-right {
    flex-wrap: wrap;
  }
  .header-right .el-button {
    font-size: 12px;
  }
}
</style>
