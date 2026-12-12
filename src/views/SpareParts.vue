<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h2>备件管理</h2>
        <p>轻量备件清单与库存：工单登记消耗时自动扣减，低于安全库存自动预警。适合无 ERP 的中小企业；大型企业可与 ERP 库存对接。</p>
      </div>
      <el-button v-if="store.canEdit.value" type="primary" :icon="Plus" @click="openForm()">新增备件</el-button>
    </div>

    <div class="metric-strip">
      <div class="metric">
        <div class="v">{{ parts.length }}<small>种</small></div>
        <div class="k">备件种类 · 库存总值 ¥{{ stockValue.toLocaleString() }}</div>
      </div>
      <div class="metric">
        <div class="v" :style="lowStock.length ? 'color: var(--danger)' : ''">{{ lowStock.length }}<small>种</small></div>
        <div class="k">达到/低于安全库存{{ lowStock.length ? '：' + lowStock.map(p => p.name).join('、') : '' }}</div>
      </div>
      <div class="metric">
        <div class="v">¥{{ consumption.total.toLocaleString() }}</div>
        <div class="k">累计备件消耗（工单登记）</div>
      </div>
      <div class="metric">
        <div class="v">¥{{ monthCost.toLocaleString() }}</div>
        <div class="k">本月备件消耗</div>
      </div>
    </div>

    <!-- 库存清单 -->
    <div class="panel">
      <div class="panel-head">
        <h3>库存清单</h3>
        <span class="hint">库存 ≤ 安全库存时标红预警</span>
      </div>
      <el-table v-if="!isMobile" :data="sortedParts" v-loading="loading" empty-text="暂无备件，点击右上角新增">
        <el-table-column prop="name" label="备件名称" min-width="150" />
        <el-table-column prop="spec" label="规格" min-width="130" show-overflow-tooltip />
        <el-table-column label="库存" width="168" align="center">
          <template #default="{ row }">
            <b class="num-tab" :class="{ 'low-stock': isLow(row) }">{{ row.stock }}</b>
            <span class="muted"> {{ row.unit || '个' }} / 安全 {{ row.safetyStock }}</span>
            <el-tag v-if="isLow(row)" type="danger" size="small" effect="dark" style="margin-left: 6px">补货</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="单价" width="110" align="right">
          <template #default="{ row }"><span class="num-tab">¥{{ Number(row.unitPrice || 0).toLocaleString() }}</span></template>
        </el-table-column>
        <el-table-column label="库存金额" width="120" align="right">
          <template #default="{ row }"><span class="num-tab">¥{{ ((row.stock || 0) * (row.unitPrice || 0)).toLocaleString() }}</span></template>
        </el-table-column>
        <el-table-column prop="location" label="库位" width="130" show-overflow-tooltip />
        <el-table-column v-if="store.canEdit.value" label="操作" width="130" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" link @click="openForm(row)">编辑</el-button>
            <el-button v-if="store.canDelete.value" type="danger" size="small" link @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div v-else class="list-rows" v-loading="loading">
        <div v-for="p in sortedParts" :key="p.id" class="list-row" @click="store.canEdit.value && openForm(p)">
          <div class="main">
            <div class="title">{{ p.name }}<span class="muted"> · {{ p.spec }}</span></div>
            <div class="sub">库位 {{ p.location || '—' }} · 单价 ¥{{ Number(p.unitPrice || 0).toLocaleString() }}</div>
          </div>
          <div class="side">
            <div class="when num-tab" :class="{ 'is-danger': isLow(p) }">库存 {{ p.stock }} {{ p.unit || '个' }}</div>
            <div class="sub">安全库存 {{ p.safetyStock }}</div>
          </div>
        </div>
        <div v-if="!sortedParts.length && !loading" class="empty-note">暂无备件</div>
      </div>
    </div>

    <!-- 消耗汇总 -->
    <div class="panel">
      <div class="panel-head">
        <h3>消耗汇总</h3>
        <span class="hint">来自维保工单的备件登记</span>
      </div>
      <el-table v-if="!isMobile" :data="consumption.byPart" empty-text="暂无备件消耗记录" size="small">
        <el-table-column prop="name" label="备件名称" min-width="150" />
        <el-table-column prop="spec" label="规格" min-width="130" show-overflow-tooltip />
        <el-table-column prop="times" label="领用次数" width="100" align="center" />
        <el-table-column prop="qty" label="总数量" width="100" align="center" />
        <el-table-column label="总金额" width="130" align="right">
          <template #default="{ row }"><span class="num-tab">¥{{ row.amount.toLocaleString() }}</span></template>
        </el-table-column>
      </el-table>
      <div v-else class="list-rows">
        <div v-for="p in consumption.byPart" :key="p.name + p.spec" class="list-row">
          <div class="main">
            <div class="title">{{ p.name }}<span class="muted"> · {{ p.spec }}</span></div>
            <div class="sub">领用 {{ p.times }} 次 · 共 {{ p.qty }}</div>
          </div>
          <div class="side"><div class="when num-tab">¥{{ p.amount.toLocaleString() }}</div></div>
        </div>
        <div v-if="!consumption.byPart.length" class="empty-note">暂无备件消耗记录</div>
      </div>

      <template v-if="consumption.detail.length">
        <div class="panel-head" style="margin-top: 20px"><h3>最近消耗</h3></div>
        <div class="list-rows">
          <div v-for="(x, i) in consumption.detail.slice(0, 6)" :key="i" class="list-row" @click="x.deviceId && $router.push(`/devices/${x.deviceId}`)">
            <div class="main">
              <div class="title">{{ x.name }} ×{{ x.qty }}</div>
              <div class="sub">{{ x.date }} · {{ x.deviceName }} · {{ x.recordType }}</div>
            </div>
            <div class="side"><div class="when num-tab">¥{{ x.subtotal.toLocaleString() }}</div></div>
          </div>
        </div>
      </template>
    </div>

    <!-- 新增/编辑备件 -->
    <el-dialog v-model="formOpen" :title="editing ? '编辑备件' : '新增备件'" width="min(480px, 92vw)">
      <el-form :model="form" label-width="92px">
        <el-form-item label="备件名称" required><el-input v-model="form.name" placeholder="如：主轴轴承" /></el-form-item>
        <el-form-item label="规格"><el-input v-model="form.spec" placeholder="如：6208-2RS" /></el-form-item>
        <el-form-item label="单位"><el-input v-model="form.unit" placeholder="个 / 套 / 桶" /></el-form-item>
        <el-form-item label="当前库存"><el-input-number v-model="form.stock" :min="0" style="width: 100%" /></el-form-item>
        <el-form-item label="安全库存"><el-input-number v-model="form.safetyStock" :min="0" style="width: 100%" /></el-form-item>
        <el-form-item label="单价(¥)"><el-input-number v-model="form.unitPrice" :min="0" :precision="2" style="width: 100%" /></el-form-item>
        <el-form-item label="库位"><el-input v-model="form.location" placeholder="如：备件柜 A-01" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="formOpen = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="saveForm">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { getParts, addPart, updatePart, deletePart } from '../api/parts'
import { getDevices } from '../api/devices'
import { getAllRecords } from '../api/maintenance'
import { partsConsumption, parseLocalDate } from '../utils/analytics'
import { useUserStore } from '../stores/user'
import { useIsMobile } from '../composables'
import { Plus } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'

const store = useUserStore()
const isMobile = useIsMobile()
const parts = ref([])
const devices = ref([])
const records = ref([])
const loading = ref(false)

const isLow = p => (Number(p.stock) || 0) <= (Number(p.safetyStock) || 0)
const sortedParts = computed(() =>
  [...parts.value].sort((a, b) => (isLow(b) - isLow(a)) || String(a.name).localeCompare(String(b.name), 'zh'))
)
const lowStock = computed(() => parts.value.filter(isLow))
const stockValue = computed(() => parts.value.reduce((s, p) => s + (p.stock || 0) * (p.unitPrice || 0), 0))
const consumption = computed(() => partsConsumption(records.value, devices.value))
const monthCost = computed(() => {
  const now = new Date()
  return consumption.value.detail
    .filter(x => {
      const d = parseLocalDate(x.date)
      return d && d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
    })
    .reduce((s, x) => s + x.subtotal, 0)
})

const formOpen = ref(false)
const editing = ref(null)
const saving = ref(false)
const form = reactive({ name: '', spec: '', unit: '个', stock: 0, safetyStock: 0, unitPrice: 0, location: '' })

function openForm(row) {
  editing.value = row || null
  Object.assign(form, row
    ? { name: row.name, spec: row.spec || '', unit: row.unit || '个', stock: row.stock || 0, safetyStock: row.safetyStock || 0, unitPrice: row.unitPrice || 0, location: row.location || '' }
    : { name: '', spec: '', unit: '个', stock: 0, safetyStock: 0, unitPrice: 0, location: '' })
  formOpen.value = true
}

async function saveForm() {
  if (!form.name.trim()) { ElMessage.warning('请填写备件名称'); return }
  saving.value = true
  try {
    const data = { ...form, name: form.name.trim(), spec: form.spec.trim() }
    if (editing.value) await updatePart(editing.value.id, data)
    else await addPart(data)
    parts.value = await getParts()
    formOpen.value = false
    ElMessage.success('备件已保存')
  } finally { saving.value = false }
}

function handleDelete(row) {
  ElMessageBox.confirm(`确定要删除备件「${row.name}」吗？`, '确认删除', {
    confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning'
  }).then(async () => {
    await deletePart(row.id)
    parts.value = await getParts()
    ElMessage.success('删除成功')
  }).catch(() => {})
}

onMounted(async () => {
  loading.value = true
  try { parts.value = await getParts() } catch (e) { console.error(e) }
  try { devices.value = await getDevices() } catch (e) { console.error(e) }
  try { records.value = await getAllRecords() } catch (e) { console.error(e) }
  loading.value = false
})
</script>

<style scoped>
.low-stock { color: var(--danger); }
</style>
