<template>
  <div class="spare-parts">
    <h2 class="section-title">备件消耗</h2>

    <!-- 概览卡 -->
    <div class="stat-row">
      <el-card shadow="hover" class="stat-card">
        <div class="stat-value">¥{{ totalCost.toFixed(2) }}</div>
        <div class="stat-label">累计备件消耗</div>
      </el-card>
      <el-card shadow="hover" class="stat-card stat-month">
        <div class="stat-value">¥{{ monthCost.toFixed(2) }}</div>
        <div class="stat-label">本月消耗</div>
      </el-card>
      <el-card shadow="hover" class="stat-card stat-count">
        <div class="stat-value">{{ recordCount }}</div>
        <div class="stat-label">含备件记录数</div>
      </el-card>
    </div>

    <!-- TOP 备件 -->
    <h2 class="section-title" style="margin-top: 28px">TOP 备件</h2>
    <el-table :data="topParts" stripe style="width: 100%" empty-text="暂无备件消耗记录" :default-sort="{ prop: 'amount', order: 'descending' }">
      <el-table-column type="index" label="#" width="60" />
      <el-table-column prop="name" label="备件名称" min-width="180" />
      <el-table-column prop="spec" label="规格" min-width="140" />
      <el-table-column prop="qty" label="总数量" width="100" sortable />
      <el-table-column prop="amount" label="总金额(¥)" width="140" sortable>
        <template #default="{ row }">¥{{ row.amount.toFixed(2) }}</template>
      </el-table-column>
    </el-table>

    <!-- 消耗明细 -->
    <h2 class="section-title" style="margin-top: 28px">消耗明细</h2>
    <el-table :data="detailList" stripe style="width: 100%" empty-text="暂无备件消耗记录">
      <el-table-column prop="date" label="日期" width="120" sortable />
      <el-table-column prop="deviceName" label="设备" min-width="160" />
      <el-table-column prop="name" label="备件名称" min-width="160" />
      <el-table-column prop="spec" label="规格" min-width="120" />
      <el-table-column prop="qty" label="数量" width="80" />
      <el-table-column prop="price" label="单价(¥)" width="100">
        <template #default="{ row }">{{ row.price.toFixed(2) }}</template>
      </el-table-column>
      <el-table-column prop="subtotal" label="小计(¥)" width="120">
        <template #default="{ row }">{{ row.subtotal.toFixed(2) }}</template>
      </el-table-column>
      <el-table-column label="类型" width="100">
        <template #default="{ row }">
          <el-tag size="small" :type="row.recordType === '定期保养' ? 'success' : 'danger'">{{ row.recordType }}</el-tag>
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getAllRecords } from '../api/maintenance'
import { parseLocalDate } from '../utils/maintenance'

const records = ref([])

function parseParts(raw) {
  if (!raw) return []
  try {
    const arr = JSON.parse(raw)
    return Array.isArray(arr) ? arr : []
  } catch {
    return []
  }
}

const detailList = computed(() => {
  const list = []
  records.value.forEach(r => {
    const parts = parseParts(r.parts)
    parts.forEach(p => {
      const qty = Number(p.qty) || 0
      const price = Number(p.price) || 0
      list.push({
        date: r.maintenanceDate,
        deviceName: r.deviceName || '',
        recordType: r.recordType || '定期保养',
        name: p.name || '',
        spec: p.spec || '',
        qty,
        price,
        subtotal: qty * price
      })
    })
  })
  return list.sort((a, b) => {
    const da = parseLocalDate(b.date) || new Date(0)
    const db = parseLocalDate(a.date) || new Date(0)
    return da - db
  })
})

const totalCost = computed(() => detailList.value.reduce((s, x) => s + x.subtotal, 0))

const recordCount = computed(() => {
  const s = new Set()
  records.value.forEach(r => {
    if (parseParts(r.parts).length) s.add(r.id)
  })
  return s.size
})

const monthCost = computed(() => {
  const now = new Date()
  const y = now.getFullYear()
  const m = now.getMonth() + 1
  return detailList.value
    .filter(x => {
      const d = parseLocalDate(x.date)
      return d && d.getFullYear() === y && d.getMonth() + 1 === m
    })
    .reduce((s, x) => s + x.subtotal, 0)
})

const topParts = computed(() => {
  const map = {}
  detailList.value.forEach(x => {
    const key = (x.name || '未命名') + '||' + (x.spec || '')
    if (!map[key]) map[key] = { name: x.name || '未命名', spec: x.spec || '', qty: 0, amount: 0 }
    map[key].qty += x.qty
    map[key].amount += x.subtotal
  })
  return Object.values(map).sort((a, b) => b.amount - a.amount)
})

onMounted(async () => {
  try {
    records.value = await getAllRecords()
  } catch (e) {
    console.error('getAllRecords error:', e)
  }
})
</script>

<style scoped>
.section-title {
  font-size: 16px;
  font-weight: 500;
  color: #303133;
  margin: 0 0 16px;
}
.stat-row {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}
.stat-card {
  flex: 1;
  min-width: 150px;
  text-align: center;
  cursor: default;
}
.stat-value {
  font-size: 28px;
  font-weight: 500;
  color: #409eff;
}
.stat-month .stat-value { color: #e6a23c; }
.stat-count .stat-value { color: #909399; }
.stat-label {
  font-size: 13px;
  color: #909399;
  margin-top: 4px;
}
@media (max-width: 767px) {
  .stat-value { font-size: 22px; }
  .stat-label { font-size: 12px; }
}
</style>
