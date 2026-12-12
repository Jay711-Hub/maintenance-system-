<template>
  <div class="maintenance-form">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>{{ isEdit ? '编辑维保记录' : '添加维保记录' }}</span>
          <el-button @click="$router.back()">返回</el-button>
        </div>
      </template>

      <el-form ref="formRef" :model="form" :rules="rules"
        :label-width="isMobile ? 'auto' : '120px'"
        :label-position="isMobile ? 'top' : 'right'"
        size="default">
        <el-form-item label="保养日期" prop="maintenanceDate">
          <el-date-picker v-model="form.maintenanceDate" type="date" placeholder="选择日期" value-format="YYYY-MM-DD" class="form-field" />
        </el-form-item>

        <el-form-item label="记录类型" prop="recordType">
          <el-radio-group v-model="form.recordType">
            <el-radio value="定期保养">定期保养</el-radio>
            <el-radio value="故障维修">故障维修</el-radio>
          </el-radio-group>
        </el-form-item>

        <el-form-item label="工单状态">
          <el-radio-group v-model="form.status">
            <el-radio value="已完成">已完成</el-radio>
            <el-radio value="进行中">进行中</el-radio>
          </el-radio-group>
          <span class="field-hint">进行中工单会使设备在台账显示「维保中」</span>
        </el-form-item>

        <!-- 故障维修：故障发生/修复完成时间（MTTR/MTBF 计算依据） -->
        <template v-if="form.recordType === '故障维修'">
          <el-form-item label="故障发生时间">
            <el-date-picker v-model="form.faultAt" type="datetime" placeholder="故障发生时刻"
              value-format="YYYY-MM-DDTHH:mm:ss" class="form-field" />
          </el-form-item>
          <el-form-item label="修复完成时间">
            <el-date-picker v-model="form.repairedAt" type="datetime" placeholder="修复完成时刻（进行中可留空）"
              value-format="YYYY-MM-DDTHH:mm:ss" class="form-field" :disabled="form.status === '进行中'" />
            <span v-if="downtimeText" class="field-hint">{{ downtimeText }}</span>
          </el-form-item>
        </template>

        <!-- 定期保养：现场异常问题点（维保过程中发现的问题） -->
        <el-form-item label="现场异常问题点" v-if="form.recordType === '定期保养'">
          <el-radio-group v-model="hasIssue" style="margin-bottom: 12px">
            <el-radio :value="false">无</el-radio>
            <el-radio :value="true">有异常</el-radio>
          </el-radio-group>

          <div v-if="hasIssue" class="issue-table-section">
            <el-table :data="issues" border size="small" style="width: 100%">
              <el-table-column label="问题描述" min-width="200">
                <template #default="{ row }">
                  <el-input v-model="row.description" placeholder="描述问题" size="small" />
                </template>
              </el-table-column>
              <el-table-column label="问题原因" min-width="180">
                <template #default="{ row }">
                  <el-input v-model="row.cause" placeholder="分析原因" size="small" />
                </template>
              </el-table-column>
              <el-table-column label="解决方法" min-width="180">
                <template #default="{ row }">
                  <el-input v-model="row.solution" placeholder="解决方法" size="small" />
                </template>
              </el-table-column>
              <el-table-column label="操作" width="60" fixed="right">
                <template #default="{ $index }">
                  <el-button type="danger" size="small" link @click="removeIssueRow($index)">删除</el-button>
                </template>
              </el-table-column>
            </el-table>
            <el-button type="primary" size="small" plain style="margin-top: 10px" @click="addIssueRow">
              <el-icon><Plus /></el-icon> 添加行
            </el-button>
          </div>
        </el-form-item>

        <!-- 故障维修 / 现场保修：故障描述 + 备件消耗 -->
        <template v-if="form.recordType === '故障维修'">
          <el-form-item label="故障描述">
            <el-input v-model="form.faultDesc" type="textarea" :rows="3" placeholder="描述故障现象与处理过程" class="form-field" />
          </el-form-item>

          <el-form-item label="备件消耗">
            <div class="parts-section">
              <el-table :data="parts" border size="small" style="width: 100%">
                <el-table-column label="备件名称" min-width="170">
                  <template #default="{ row }">
                    <el-autocomplete v-model="row.name" :fetch-suggestions="partSuggestions"
                      placeholder="从库存选择或手填" size="small" style="width: 100%"
                      @select="item => onPartSelect(row, item)" />
                  </template>
                </el-table-column>
                <el-table-column label="规格" min-width="120">
                  <template #default="{ row }">
                    <el-input v-model="row.spec" placeholder="规格型号" size="small" />
                  </template>
                </el-table-column>
                <el-table-column label="数量" width="90">
                  <template #default="{ row }">
                    <el-input-number v-model="row.qty" :min="1" :step="1" size="small" style="width: 100%" />
                  </template>
                </el-table-column>
                <el-table-column label="单价(¥)" width="110">
                  <template #default="{ row }">
                    <el-input-number v-model="row.price" :min="0" :precision="2" :step="1" size="small" style="width: 100%" />
                  </template>
                </el-table-column>
                <el-table-column label="小计" width="100">
                  <template #default="{ row }">
                    ¥{{ ((row.qty || 0) * (row.price || 0)).toFixed(2) }}
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="60" fixed="right">
                  <template #default="{ $index }">
                    <el-button type="danger" size="small" link @click="removePartRow($index)">删除</el-button>
                  </template>
                </el-table-column>
              </el-table>
              <el-button type="primary" size="small" plain style="margin-top: 10px" @click="addPartRow">
                <el-icon><Plus /></el-icon> 添加备件
              </el-button>
              <div class="parts-total" v-if="parts.length">
                备件合计：<strong>¥{{ partsTotal.toFixed(2) }}</strong><span class="field-hint">已建档备件保存时自动扣减库存</span>
              </div>
            </div>
          </el-form-item>
        </template>

        <el-form-item label="工单费用(¥)">
          <el-input-number v-model="form.cost" :min="0" :precision="2" class="form-field" />
          <span class="field-hint">人工/外协等费用，备件金额另行统计</span>
        </el-form-item>

        <el-form-item label="工程师">
          <el-select v-model="form.engineer" class="form-field" filterable allow-create>
            <el-option label="屈小杰" value="屈小杰" />
          </el-select>
        </el-form-item>

        <el-form-item label="上传附件">
          <div class="upload-area">
            <input
              ref="fileInputRef"
              type="file"
              accept="image/*,.pdf"
              multiple
              style="display: none"
              @change="handleFileSelect"
            />
            <el-button type="primary" plain @click="openFilePicker">
              <el-icon><Upload /></el-icon> 选择文件
            </el-button>
            <span class="upload-hint">支持图片和PDF文件（单个文件建议不超过 10MB）</span>
          </div>
          <div v-if="previewFiles.length > 0" class="preview-list">
            <div v-for="(f, idx) in previewFiles" :key="idx" class="preview-item">
              <el-icon><Document /></el-icon>
              <span>{{ f.name }}</span>
              <span class="file-size">({{ formatSize(f.size) }})</span>
              <el-tag v-if="f.size > 10 * 1024 * 1024" type="warning" size="small">大文件</el-tag>
              <el-button type="danger" size="small" link @click="removeFile(idx)">移除</el-button>
            </div>
          </div>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" :loading="saving" @click="handleSave">{{ isEdit ? '保存修改' : '保存记录' }}</el-button>
          <el-button @click="$router.back()">取消</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { addRecord, updateRecord, getRecordById, getRecordsByDevice } from '../api/maintenance'
import { getDeviceById, updateDevice } from '../api/devices'
import { getParts, adjustPartsStock } from '../api/parts'
import { parseParts as parsePartsJson } from '../utils/analytics'
import { calcNextMaintenanceDate, getLastMaintenanceDate } from '../utils/maintenance'
import { Upload, Document, Plus } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'

const route = useRoute()
const router = useRouter()
const formRef = ref(null)
const fileInputRef = ref(null)
const saving = ref(false)
const previewFiles = ref([])
const isEdit = computed(() => !!route.params.recordId)
const hasIssue = ref(false)
const originalParts = ref([])
const issues = ref([])
const isMobile = ref(false)

function checkMobile() {
  isMobile.value = window.innerWidth < 768
}

const form = reactive({
  maintenanceDate: '',
  content: '',
  engineer: '屈小杰',
  attachments: [],
  recordType: '定期保养',
  faultDesc: '',
  status: '已完成',
  faultAt: '',
  repairedAt: '',
  cost: 0,
  parts: []
})

// 保养标题已从表单移除（与记录类型重复）：字段仅作存储兼容，由类型自动生成
function genTitle() {
  return form.recordType === '故障维修' ? '故障维修' : '定期维保'
}

const parts = ref([])

const partsTotal = computed(() =>
  parts.value.reduce((sum, p) => sum + (Number(p.qty) || 0) * (Number(p.price) || 0), 0)
)

const inventory = ref([])
function partSuggestions(query, cb) {
  const q = String(query || '').trim().toLowerCase()
  const list = inventory.value
    .filter(p => !q || p.name.toLowerCase().includes(q) || (p.spec || '').toLowerCase().includes(q))
    .map(p => ({ value: p.name, spec: p.spec || '', price: p.unitPrice || 0, stock: p.stock }))
  cb(list)
}
function onPartSelect(row, item) {
  row.name = item.value
  row.spec = item.spec
  row.price = item.price
}
const downtimeText = computed(() => {
  if (!form.faultAt || !form.repairedAt) return ''
  const h = (new Date(form.repairedAt) - new Date(form.faultAt)) / 3600000
  if (!(h >= 0)) return '修复时间早于故障时间，请检查'
  return `停机时长 ${Math.round(h * 10) / 10} 小时`
})

function addPartRow() {
  parts.value.push({ name: '', spec: '', qty: 1, price: 0 })
}

function removePartRow(idx) {
  parts.value.splice(idx, 1)
}

// 编辑工单时库存按差额调整：新消耗 - 原消耗（负数表示回补）
function stockDelta(oldParts, newParts) {
  const key = p => `${p.name}||${p.spec || ''}`
  const map = new Map()
  ;(oldParts || []).forEach(p => map.set(key(p), { name: p.name, spec: p.spec || '', qty: -(Number(p.qty) || 0) }))
  ;(newParts || []).forEach(p => {
    const k = key(p)
    if (map.has(k)) map.get(k).qty += Number(p.qty) || 0
    else map.set(k, { name: p.name, spec: p.spec || '', qty: Number(p.qty) || 0 })
  })
  return [...map.values()].filter(d => d.qty !== 0)
}

function buildParts() {
  if (!parts.value.length) return ''
  const list = parts.value
    .filter(p => p.name && p.name.trim())
    .map(p => ({ name: p.name.trim(), spec: (p.spec || '').trim(), qty: Number(p.qty) || 0, price: Number(p.price) || 0 }))
  return list.length ? JSON.stringify(list) : ''
}

function parseParts(raw) {
  if (!raw) { parts.value = []; return }
  try {
    const arr = JSON.parse(raw)
    if (Array.isArray(arr)) {
      parts.value = arr.map(p => ({ name: p.name || '', spec: p.spec || '', qty: Number(p.qty) || 0, price: Number(p.price) || 0 }))
      return
    }
  } catch {}
  parts.value = []
}

const rules = {
  maintenanceDate: [{ required: true, message: '请选择保养日期', trigger: 'change' }]
}

function openFilePicker() {
  if (fileInputRef.value) {
    fileInputRef.value.click()
  }
}

function addIssueRow() {
  issues.value.push({ description: '', cause: '', solution: '' })
}

function removeIssueRow(idx) {
  issues.value.splice(idx, 1)
}

function buildContent() {
  if (hasIssue.value && issues.value.length > 0) {
    return JSON.stringify({ type: 'issues', issues: issues.value })
  }
  return '无'
}

function parseContent(raw) {
  if (!raw || raw === '无') {
    hasIssue.value = false
    issues.value = []
    return
  }
  try {
    const parsed = JSON.parse(raw)
    if (parsed && parsed.type === 'issues' && Array.isArray(parsed.issues)) {
      hasIssue.value = true
      issues.value = parsed.issues
      return
    }
  } catch {}
  hasIssue.value = false
  issues.value = []
}

function formatSize(bytes) {
  if (!bytes && bytes !== 0) return ''
  if (bytes < 1024) return bytes + 'B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + 'KB'
  return (bytes / (1024 * 1024)).toFixed(1) + 'MB'
}

function handleFileSelect(e) {
  const files = Array.from(e.target.files)
  files.forEach(file => {
    // 检查文件大小：超过5MB警告
    if (file.size > 10 * 1024 * 1024) {
      ElMessage.warning(`文件 "${file.name}" 超过10MB，可能导致保存缓慢或失败，建议压缩后再上传`)
    }

    const reader = new FileReader()
    reader.onload = (evt) => {
      previewFiles.value.push({
        name: file.name,
        size: file.size,
        type: file.type,
        data: evt.target.result
      })
    }
    reader.onerror = () => {
      ElMessage.error(`文件 "${file.name}" 读取失败`)
    }
    reader.readAsDataURL(file)
  })
  e.target.value = ''
}

function removeFile(idx) {
  previewFiles.value.splice(idx, 1)
}

onMounted(async () => {
  checkMobile()
  try { inventory.value = await getParts() } catch { inventory.value = [] }
  window.addEventListener('resize', checkMobile)
  if (isEdit.value) {
    const record = await getRecordById(route.params.recordId)
    if (record) {
      form.maintenanceDate = record.maintenanceDate
      form.engineer = record.engineer || '屈小杰'
      form.recordType = record.recordType === '现场保修' ? '故障维修' : (record.recordType || '定期保养')
      form.faultDesc = record.faultDesc || ''
      form.status = record.status || '已完成'
      form.faultAt = record.faultAt || ''
      form.repairedAt = record.repairedAt || ''
      form.cost = Number(record.cost) || 0
      originalParts.value = parsePartsJson(record.parts)
      parseContent(record.content)
      parseParts(record.parts)
      if (record.attachments) {
        previewFiles.value = record.attachments
      }
    }
  }
})

onUnmounted(() => {
  window.removeEventListener('resize', checkMobile)
})

async function doSave() {
  const deviceId = route.params.id
  form.content = buildContent()

  if (isEdit.value) {
    const updates = {
      maintenanceDate: form.maintenanceDate,
      title: genTitle(),
      content: form.content,
      engineer: form.engineer,
      recordType: form.recordType,
      faultDesc: form.faultDesc || '',
      status: form.status,
      faultAt: form.recordType === '故障维修' ? form.faultAt : '',
      repairedAt: form.recordType === '故障维修' && form.status !== '进行中' ? form.repairedAt : '',
      cost: Number(form.cost) || 0,
      parts: buildParts(),
      attachments: previewFiles.value.map(({ name, type, data }) => ({ name, type, data }))
    }
    await updateRecord(route.params.recordId, updates)
    await adjustPartsStock(stockDelta(originalParts.value, parsePartsJson(updates.parts)))

    if (form.status !== '进行中') {
      const device = await getDeviceById(deviceId)
      const updatedRecords = await getRecordsByDevice(deviceId)
      const lastDate = getLastMaintenanceDate(updatedRecords.filter(r => r.status !== '进行中'))
      const nextDate = calcNextMaintenanceDate(lastDate, device?.frequency)
      if (nextDate) await updateDevice(deviceId, { nextMaintenanceDate: nextDate })
    }

    ElMessage.success('维保记录修改成功！')
  } else {
    const device = await getDeviceById(deviceId)

    const record = {
      deviceId,
      deviceName: device ? `${device.hospitalName} / ${device.machineCode}` : '',
      maintenanceDate: form.maintenanceDate,
      title: genTitle(),
      content: form.content,
      engineer: form.engineer,
      recordType: form.recordType,
      faultDesc: form.faultDesc || '',
      status: form.status,
      faultAt: form.recordType === '故障维修' ? form.faultAt : '',
      repairedAt: form.recordType === '故障维修' && form.status !== '进行中' ? form.repairedAt : '',
      cost: Number(form.cost) || 0,
      parts: buildParts(),
      attachments: previewFiles.value.map(({ name, type, data }) => ({ name, type, data }))
    }

    await addRecord(record)
    await adjustPartsStock(parsePartsJson(record.parts))

    if (form.status !== '进行中') {
      const updatedRecords = await getRecordsByDevice(deviceId)
      const lastDate = getLastMaintenanceDate(updatedRecords.filter(r => r.status !== '进行中'))
      const nextDate = calcNextMaintenanceDate(lastDate, device?.frequency)
      if (nextDate) await updateDevice(deviceId, { nextMaintenanceDate: nextDate })
      ElMessage.success('维保记录添加成功！下次维保日期已自动更新')
    } else {
      ElMessage.success('进行中工单已创建，设备状态显示为「维保中」')
    }
  }

  router.push(`/devices/${deviceId}`)
}

async function handleSave() {
  if (!formRef.value) {
    ElMessage.error('表单未初始化，请刷新页面后重试')
    return
  }

  formRef.value.validate(async (valid) => {
    if (!valid) return

    saving.value = true

    // 计算数据大小，检查是否可能超过 localStorage 限制
    try {
      const totalAttachmentsSize = previewFiles.value.reduce((sum, f) => sum + (f.size || 0), 0)
      const estimatedStorageSize = totalAttachmentsSize * 1.4 // Base64 约膨胀 1.4 倍

      if (estimatedStorageSize > 10 * 1024 * 1024) {
        saving.value = false
        try {
          await ElMessageBox.confirm(
            `附件总大小约 ${formatSize(estimatedStorageSize)}，存入本地存储可能导致失败。建议减小文件或删除附件后重试。`,
            '文件过大警告',
            { confirmButtonText: '仍然保存', cancelButtonText: '取消', type: 'warning' }
          )
          // 用户选择"仍然保存"
          saving.value = true
        } catch {
          // 用户取消
          saving.value = false
          return
        }
      }

      await doSave()
    } catch (e) {
      if (e?.name === 'QuotaExceededError' || (e?.message && e.message.includes('quota'))) {
        ElMessage.error('存储空间不足！请删除一些旧附件或清空不必要的数据')
      } else {
        ElMessage.error(`保存失败：${e?.message || '未知错误'}`)
      }
      console.error('保存维保记录失败:', e)
    } finally {
      saving.value = false
    }
  })
}
</script>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 16px;
  font-weight: 500;
}
.issue-table-section {
  width: 100%;
}
.parts-section {
  width: 100%;
}
.parts-total {
  margin-top: 10px;
  text-align: right;
  font-size: 14px;
  color: #606266;
}
.parts-total strong {
  color: var(--ink);
  font-size: 16px;
}
.upload-area {
  display: flex;
  align-items: center;
  gap: 12px;
}
.upload-hint {
  font-size: 12px;
  color: #909399;
}
.preview-list {
  margin-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.preview-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  background: #f5f7fa;
  border-radius: 6px;
  font-size: 13px;
}
.file-size {
  color: #909399;
  font-size: 12px;
}
.form-field {
  width: 260px;
}
.field-hint {
  font-size: 12px;
  color: #909399;
  margin-left: 10px;
}

@media (max-width: 767px) {
  .form-field {
    width: 100%;
  }
  .upload-area {
    flex-direction: column;
    align-items: stretch;
  }
  .issue-table-section {
    overflow-x: auto;
  }
  .preview-item {
    flex-wrap: wrap;
  }
}
</style>
