<template>
  <div class="dashboard">
    <!-- ===== 顶部 KPI：前 3 关键数字（扁平圆点风，参考资料库版）+ 后 2 进度环 ===== -->
    <div class="kpi-bar">
      <div class="kpi-keys">
        <div class="kpi-key" style="--c: #409EFF">
          <span class="kdot"></span>
          <div class="kv">{{ stats.totalDevices }}</div>
          <div class="kl">设备总数</div>
        </div>
        <div class="kpi-key" style="--c: #E6A23C">
          <span class="kdot"></span>
          <div class="kv" :class="{ hot: stats.dueThisMonth > 0 }">{{ stats.dueThisMonth }}</div>
          <div class="kl">本月到期</div>
        </div>
        <div class="kpi-key" style="--c: #F56C6C">
          <span class="kdot"></span>
          <div class="kv" :class="{ hot: stats.overdueCount > 0 }">{{ stats.overdueCount }}</div>
          <div class="kl">逾期维保</div>
        </div>
      </div>

      <div class="kpi-rings">
        <div class="ring">
          <svg viewBox="0 0 80 80" class="ring-svg">
            <circle cx="40" cy="40" r="32" class="ring-track" />
            <circle
              cx="40"
              cy="40"
              r="32"
              class="ring-fill ok"
              :stroke-dasharray="ringDash(stats.completionRate)"
              stroke-linecap="round"
              transform="rotate(-90 40 40)"
            />
            <text x="40" y="46" text-anchor="middle" class="ring-text">{{ stats.completionRate }}%</text>
          </svg>
          <div class="ring-cap">定期维保完成率</div>
        </div>
        <div class="ring">
          <svg viewBox="0 0 80 80" class="ring-svg">
            <circle cx="40" cy="40" r="32" class="ring-track" />
            <circle
              cx="40"
              cy="40"
              r="32"
              class="ring-fill fault"
              :stroke-dasharray="ringDash(stats.faultRate)"
              stroke-linecap="round"
              transform="rotate(-90 40 40)"
            />
            <text x="40" y="46" text-anchor="middle" class="ring-text">{{ stats.faultRate }}%</text>
          </svg>
          <div class="ring-cap">设备故障率</div>
        </div>
      </div>
    </div>

    <!-- ===== 主区：左侧年度矩阵（宽）+ 右侧提醒/记录（窄） ===== -->
    <el-row :gutter="16" class="main-row">
      <el-col :xs="24" :lg="16">
        <div class="section-block matrix-block">
          <div class="block-head">
            <h2 class="section-title">年度维保计划</h2>
            <el-button text type="primary" size="small" @click="$router.push('/annual-matrix')">
              查看完整 ›
            </el-button>
          </div>
          <AnnualMatrix embedded :devices="devices" :records="allRecords" />
        </div>
      </el-col>

      <el-col :xs="24" :lg="8" class="right-panels">
        <div class="section-block panel-block">
          <h2 class="section-title">近期维保提醒</h2>
          <el-table :data="upcomingList" stripe style="width: 100%" empty-text="暂无维保提醒" size="small">
            <el-table-column prop="hospitalName" label="医院名称" min-width="110" show-overflow-tooltip />
            <el-table-column prop="nextMaintenanceDate" label="下次维保" width="100" />
            <el-table-column label="状态" width="80">
              <template #default="{ row }">
                <el-tag :type="getStatus(row.nextMaintenanceDate).type" size="small">
                  {{ getStatus(row.nextMaintenanceDate).text }}
                </el-tag>
              </template>
            </el-table-column>
          </el-table>
        </div>

        <div class="section-block panel-block">
          <h2 class="section-title">最近维保记录</h2>
          <el-table :data="recentRecords" stripe style="width: 100%" empty-text="暂无维保记录" size="small">
            <el-table-column prop="maintenanceDate" label="日期" width="100" />
            <el-table-column prop="deviceName" label="设备" min-width="100" show-overflow-tooltip />
            <el-table-column label="类型" width="90">
              <template #default="{ row }">
                <el-tag size="small" :type="row.recordType === '故障维修' ? 'danger' : 'success'">
                  {{ row.recordType || row.title || '—' }}
                </el-tag>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getDevices } from '../api/devices'
import { getRecentRecords, getAllRecords } from '../api/maintenance'
import { getMaintenanceStatus, isOverdue, parseLocalDate, deviceAnnual } from '../utils/maintenance'
import AnnualMatrix from './AnnualMatrix.vue'

const devices = ref([])
const recentRecords = ref([])
const allRecords = ref([])

const stats = computed(() => {
  const today = new Date()
  const y = today.getFullYear()
  const m = today.getMonth() + 1
  const dueThisMonth = devices.value.filter(d => {
    const n = parseLocalDate(d.nextMaintenanceDate)
    return n && n.getFullYear() === y && n.getMonth() + 1 === m
  }).length
  const overdueCount = devices.value.filter(d => isOverdue(d.nextMaintenanceDate)).length
  // 完成率与年度矩阵同口径：复用 deviceAnnual（计划月并入当年有记录的月份）
  let planTot = 0, doneTot = 0
  devices.value.forEach(d => {
    const a = deviceAnnual(d, allRecords.value, y)
    planTot += a.plan.size
    doneTot += a.done.size
  })
  const completionRate = planTot ? Math.round(doneTot / planTot * 100) : 0
  const faultCount = allRecords.value.filter(r => r.recordType === '故障维修').length
  const faultRate = devices.value.length ? Math.round(faultCount / devices.value.length * 100) : 0
  return { totalDevices: devices.value.length, dueThisMonth, overdueCount, completionRate, faultRate }
})

// 进度环 dasharray
const RING_C = 2 * Math.PI * 32
function ringDash(v) {
  const pct = Math.max(0, Math.min(100, v || 0))
  return `${(pct / 100) * RING_C} ${RING_C}`
}

const upcomingList = computed(() => {
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  const start = new Date(now)
  start.setDate(start.getDate() - 60)
  const end = new Date(now)
  end.setDate(end.getDate() + 60)
  return devices.value
    .filter(d => {
      if (!d.nextMaintenanceDate) return false
      const next = new Date(d.nextMaintenanceDate)
      return next >= start && next <= end
    })
    .sort((a, b) => new Date(a.nextMaintenanceDate) - new Date(b.nextMaintenanceDate))
})

function getStatus(date) {
  return getMaintenanceStatus(date)
}

function isIssueFree(raw) {
  if (!raw || raw === '无') return true
  try {
    const parsed = JSON.parse(raw)
    if (parsed && parsed.type === 'none') return true
    if (parsed && parsed.type === 'issues' && Array.isArray(parsed.issues)) {
      return parsed.issues.length === 0
    }
  } catch {}
  return false
}

function formatIssueCount(raw) {
  if (!raw) return '有异常'
  try {
    const parsed = JSON.parse(raw)
    if (parsed && parsed.type === 'issues' && Array.isArray(parsed.issues)) {
      const count = parsed.issues.length
      const firstDesc = parsed.issues[0]?.description || ''
      const summary = firstDesc.length > 12 ? firstDesc.slice(0, 12) + '…' : firstDesc
      return count === 1 ? `1个问题: ${summary}` : `${count}个问题: ${summary} 等`
    }
  } catch {}
  const s = raw.length > 14 ? raw.slice(0, 14) + '…' : raw
  return s
}

onMounted(async () => {
  try { devices.value = await getDevices() } catch (e) { console.error('getDevices error:', e) }
  try { recentRecords.value = await getRecentRecords(10) } catch (e) { console.error('getRecentRecords error:', e) }
  try { allRecords.value = await getAllRecords() } catch (e) { console.error('getAllRecords error:', e) }
})
</script>

<style scoped>
/* ===== KPI 顶部：左 3 关键数字 + 右 2 进度环 ===== */
.kpi-bar {
  display: flex;
  align-items: stretch;
  gap: 16px;
  background: #fff;
  border-radius: 10px;
  padding: 18px 22px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
  flex-wrap: wrap;
}
.kpi-keys {
  display: flex;
  align-items: center;
  gap: 36px;
  flex: 1;
  min-width: 280px;
}
.kpi-key {
  display: flex;
  align-items: center;
  gap: 12px;
}
.kpi-key .kdot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--c);
  flex-shrink: 0;
}
.kpi-key .kv {
  font-size: 30px;
  font-weight: 600;
  line-height: 1;
  color: #303133;
  font-variant-numeric: tabular-nums;
}
/* 语义色只在有异常时点亮：本月到期>0 橙、逾期>0 红；零值保持安静 */
.kpi-key .kv.hot {
  color: var(--c);
}
.kpi-key .kl {
  font-size: 13px;
  color: #909399;
  margin-top: 4px;
}
.kpi-rings {
  display: flex;
  align-items: center;
  gap: 22px;
  padding-left: 16px;
  border-left: 1px solid #f0f0f0;
}
.ring {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}
.ring-svg {
  width: 64px;
  height: 64px;
}
.ring-track {
  fill: none;
  stroke: #f0f2f5;
  stroke-width: 8;
}
.ring-fill {
  fill: none;
  stroke-width: 8;
  transition: stroke-dasharray 0.4s ease;
}
.ring-fill.ok { stroke: #67c23a; }
.ring-fill.fault { stroke: #a855f7; }
.ring-text {
  font-size: 15px;
  font-weight: 600;
  fill: #303133;
  font-variant-numeric: tabular-nums;
}
.ring-cap {
  font-size: 11.5px;
  color: #909399;
  white-space: nowrap;
}

/* ===== 区块 ===== */
.section-block {
  margin-top: 28px;
}
.block-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}
.section-title {
  font-size: 16px;
  font-weight: 500;
  color: #303133;
  margin: 0;
}
.main-row {
  margin-top: 24px;
}
.main-row .section-block {
  margin-top: 0;
}
.matrix-block {
  background: #fff;
  border-radius: 10px;
  padding: 16px 18px 18px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
  min-height: 100%;
}
.right-panels {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.panel-block {
  background: #fff;
  border-radius: 10px;
  padding: 14px 16px 16px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
  flex: 1;
}

@media (max-width: 767px) {
  .kpi-bar {
    padding: 14px 16px;
  }
  .kpi-keys {
    gap: 20px;
    flex-wrap: wrap;
  }
  .kpi-key .kv {
    font-size: 24px;
  }
  .kpi-rings {
    border-left: none;
    padding-left: 0;
    width: 100%;
    justify-content: center;
    margin-top: 8px;
  }
  .section-title {
    font-size: 15px;
  }
}
</style>
