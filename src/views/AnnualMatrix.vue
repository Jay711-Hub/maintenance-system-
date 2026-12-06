<template>
  <div class="annual-matrix">
    <div class="head">
      <h2 v-if="!embedded" class="section-title">年度维保计划</h2>
      <div v-else class="spacer"></div>
      <div class="year-box">
        <button class="yn-btn" @click="viewYear--" aria-label="上一年">‹</button>
        <span class="year-label">{{ viewYear }} 年</span>
        <button class="yn-btn" @click="viewYear++" aria-label="下一年">›</button>
      </div>
    </div>

    <div v-if="loadError" class="load-error">
      <el-alert type="error" :closable="false" :title="'数据加载失败'" :description="loadError" />
    </div>

    <div v-else class="matrix-wrap">
      <div class="matrix" :style="gridStyle">
        <div class="mh corner">设备 / 计划</div>
        <div
          v-for="m in 12"
          :key="'h' + m"
          class="mh"
          :class="{ cur: m === curMonth && viewYear === thisYear }"
        >{{ m }}月</div>

        <template v-for="row in rows" :key="row.device.id">
          <div class="mlabel">
            <div class="code">{{ row.device.machineCode || '—' }}</div>
            <div class="hosp">{{ row.device.hospitalName || '未命名设备' }}</div>
          </div>
          <div
            v-for="c in row.cells"
            :key="row.device.id + '-' + c.m"
            class="cell"
            :class="{ cur: c.m === curMonth && viewYear === thisYear }"
          >
            <span v-if="c.status !== 'none'" class="dot" :class="c.status"></span>
          </div>
        </template>
      </div>

      <div class="legend-foot">
        <span class="it"><span class="lg-dot done"></span> 已完成</span>
        <span class="it"><span class="lg-dot due"></span> 待做 / 当月</span>
        <span class="it"><span class="lg-dot over"></span> 逾期</span>
        <span class="it muted">空白 = 当月无计划</span>
      </div>

      <div class="summary">
        <span>全年计划 <b>{{ stats.total }}</b> 次</span>
        <span class="ok">已完成 <b>{{ stats.done }}</b></span>
        <span class="warn">待做 <b>{{ stats.upcoming }}</b></span>
        <span class="danger">逾期 <b>{{ stats.overdue }}</b></span>
        <span class="rate-num">完成率 <b>{{ stats.rate }}%</b></span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getDevices } from '../api/devices'
import { getAllRecords } from '../api/maintenance'
import { deviceAnnual } from '../utils/maintenance'

const props = defineProps({
  embedded: Boolean,
  devices: { type: Array, default: null },
  records: { type: Array, default: null }
})

const localDevices = ref([])
const localRecords = ref([])
const viewYear = ref(new Date().getFullYear())
const loadError = ref('')

// 支持外部传入（首页嵌入）或自己加载（独立页）
const devices = computed(() => props.devices ?? localDevices.value)
const records = computed(() => props.records ?? localRecords.value)

const thisYear = new Date().getFullYear()
const curMonth = computed(() => (viewYear.value === thisYear ? new Date().getMonth() + 1 : 0))

const rows = computed(() =>
  devices.value.map(d => {
    const a = deviceAnnual(d, records.value, viewYear.value)
    const rate = a.plan.size ? Math.round((a.done.size / a.plan.size) * 100) : 0
    return { device: d, cells: a.cells, planSize: a.plan.size, doneSize: a.done.size, rate }
  })
)

const stats = computed(() => {
  let total = 0
  let done = 0
  let upcoming = 0
  let overdue = 0
  rows.value.forEach(r => {
    total += r.planSize
    done += r.doneSize
    r.cells.forEach(c => {
      if (c.status === 'due') upcoming++
      else if (c.status === 'over') overdue++
    })
  })
  return { total, done, upcoming, overdue, rate: total ? Math.round((done / total) * 100) : 0 }
})

const gridStyle = computed(() => ({
  gridTemplateColumns: '190px repeat(12, minmax(36px, 1fr))'
}))

function rateClass(row) {
  if (row.planSize === 0) return 'na'
  if (row.rate >= 100) return 'all-done'
  if (row.rate >= 60) return 'mid'
  return 'low'
}

onMounted(async () => {
  if (!props.devices) {
    try {
      localDevices.value = await getDevices()
    } catch (e) {
      loadError.value = '设备数据加载失败：' + (e?.message || e)
    }
  }
  if (!props.records) {
    try {
      localRecords.value = await getAllRecords()
    } catch (e) {
      loadError.value = '维保记录加载失败：' + (e?.message || e)
    }
  }
})
</script>

<style scoped>
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}
.head .spacer {
  flex: 1;
}
.section-title {
  font-size: 16px;
  font-weight: 500;
  color: #303133;
  margin: 0;
}
.year-box {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #f5f7fa;
  border-radius: 10px;
  padding: 3px;
}
.year-label {
  font-size: 13px;
  font-weight: 500;
  color: #303133;
  min-width: 52px;
  text-align: center;
}
.yn-btn {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  border: 1px solid #dcdfe6;
  background: #fff;
  color: #303133;
  font-size: 16px;
  font-weight: 700;
  line-height: 1;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}
.yn-btn:hover {
  background: #ecf5ff;
  color: #409eff;
  border-color: #409eff;
}
.yn-btn:active {
  transform: scale(0.93);
}

.matrix-wrap {
  overflow-x: auto;
}
.matrix {
  display: grid;
  gap: 4px;
  align-items: center;
  min-width: 720px;
}
.mh {
  font-size: 11.5px;
  color: #909399;
  text-align: center;
  padding-bottom: 3px;
  font-variant-numeric: tabular-nums;
}
.mh.cur {
  color: #409eff;
  font-weight: 700;
  font-size: 13px;
  background: #ecf5ff;
  border-radius: 6px;
  padding: 2px 0;
}
.mh.corner {
  text-align: left;
  padding-left: 4px;
}

.mlabel {
  padding: 6px 0 6px 4px;
  min-width: 0;
}
.mlabel .code {
  font-size: 13px;
  font-weight: 600;
  color: #303133;
}
.mlabel .hosp {
  font-size: 11px;
  color: #909399;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 180px;
  margin-top: 1px;
}
.mlabel .rate {
  font-size: 11px;
  margin-top: 3px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.rate.all-done { color: #67c23a; }
.rate.mid { color: #409eff; }
.rate.low { color: #e6a23c; }
.rate.na { color: #c0c4cc; }

.cell {
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}
.cell.cur::before {
  content: '';
  position: absolute;
  left: -1px;
  top: -2px;
  bottom: -2px;
  width: 3px;
  border-radius: 2px;
  background: #409eff;
}
.dot {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: #fff;
  font-weight: 700;
}
.dot.done { background: #67c23a; }
.dot.done::after { content: '✓'; }
.dot.due { background: #409eff; }
.dot.over { background: #f56c6c; }
.dot.over::after { content: '!'; }

.legend-foot {
  font-size: 11.5px;
  color: #909399;
  margin-top: 12px;
  display: flex;
  flex-wrap: wrap;
  gap: 4px 16px;
}
.legend-foot .it {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.lg-dot {
  width: 11px;
  height: 11px;
  border-radius: 50%;
  display: inline-block;
}
.lg-dot.done { background: #67c23a; }
.lg-dot.due { background: #409eff; }
.lg-dot.over { background: #f56c6c; }
.legend-foot .muted { color: #c0c4cc; }

.summary {
  margin-top: 14px;
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  font-size: 13px;
  color: #606266;
}
.summary b { font-variant-numeric: tabular-nums; }
.summary .ok { color: #67c23a; }
.summary .warn { color: #409eff; }
.summary .danger { color: #f56c6c; }
.summary .rate-num { color: #303133; font-weight: 500; }

@media (max-width: 767px) {
  .section-title { font-size: 15px; }
}
</style>
