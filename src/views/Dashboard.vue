<template>
  <div class="page">
    <el-skeleton v-if="loading" :rows="7" animated class="dash-skeleton" />
    <template v-else>
      <!-- ===== 标题 + 场景 ===== -->
      <div class="page-head">
        <div>
          <h2>设备维保概览</h2>
          <p>{{ todayText }} · 共 {{ viewDevices.length }} 台在管设备</p>
        </div>
        <div class="head-actions">
          <el-radio-group v-model="industry">
            <el-radio-button value="全部">全部场景</el-radio-button>
            <el-radio-button value="工厂设备">工厂设备</el-radio-button>
            <el-radio-button value="医疗设备">医疗设备</el-radio-button>
          </el-radio-group>
        </div>
      </div>

      <!-- ===== 决策层：管理者第一眼的四个数字 ===== -->
      <div class="decision-row">
        <div class="decision-card" :class="{ 'is-danger': overdueCount > 0 }" @click="$router.push('/devices?status=overdue')">
          <div class="num">{{ overdueCount }}<small>台</small></div>
          <div class="label">已逾期维保</div>
          <div class="note">{{ overdueCount ? '需优先排期处理' : '无逾期，保持良好' }}</div>
        </div>
        <div class="decision-card" :class="{ 'is-warn': dueCount > 0 }" @click="$router.push('/devices?status=due')">
          <div class="num">{{ dueCount }}<small>台</small></div>
          <div class="label">30 天内待维保</div>
          <div class="note">提前排期，避免漏保</div>
        </div>
        <div class="decision-card" @click="$router.push('/devices?status=inprogress')">
          <div class="num">{{ inprogressCount }}<small>台</small></div>
          <div class="label">维保进行中</div>
          <div class="note">{{ openFaults ? `含 ${openFaults} 台故障维修中` : '工单执行情况' }}</div>
        </div>
        <div class="decision-card" :class="{ 'is-ok': month.rate !== null && month.rate >= 80 }" @click="$router.push('/statistics')">
          <div class="num">{{ month.rate === null ? '—' : month.rate }}<small v-if="month.rate !== null">%</small></div>
          <div class="label">本月维保完成率</div>
          <div class="note">本月已完成 {{ month.done }} 台 · 待完成 {{ month.due }} 台</div>
        </div>
      </div>

      <!-- ===== 待处理清单：按紧急度排序 ===== -->
      <div class="panel">
        <div class="panel-head">
          <h3>待处理清单</h3>
          <el-button text type="primary" size="small" @click="$router.push('/reminders')">到期提醒 ›</el-button>
        </div>
        <div v-if="pending.length" class="list-rows">
          <div v-for="d in pending.slice(0, 6)" :key="d.id" class="list-row" @click="goDevice(d.id)">
            <span class="status-badge" :class="d._status.key">{{ d._status.label }}</span>
            <div class="main">
              <div class="title">{{ d.machineCode }} · {{ d.modelConfig }}</div>
              <div class="sub">{{ d.hospitalName }} · {{ d.category }} · 保养频次 {{ d.frequency }}</div>
            </div>
            <div class="side">
              <div class="when" :class="{ 'is-danger': d._status.key === 'overdue', 'is-warn': d._status.key === 'due' }">
                {{ d._status.detail }}
              </div>
              <div class="sub">下次维保 {{ d.nextMaintenanceDate || '未设置' }}</div>
            </div>
          </div>
        </div>
        <div v-else class="empty-note">暂无待处理事项，全部设备维保正常</div>
        <p v-if="pending.length > 6" class="more-note">另有 {{ pending.length - 6 }} 台待处理，见设备台账</p>
      </div>

      <!-- ===== 分析层：只保留两张图 ===== -->
      <el-row :gutter="14">
        <el-col :xs="24" :lg="13">
          <div class="panel chart-panel">
            <div class="panel-head">
              <h3>近 6 个月维保工单</h3>
              <el-button text type="primary" size="small" @click="$router.push('/history')">维修履历 ›</el-button>
            </div>
            <TrendBarChart :data="trend" />
          </div>
        </el-col>
        <el-col :xs="24" :lg="11">
          <div class="panel chart-panel">
            <div class="panel-head">
              <h3>年度维保状态分布</h3>
              <el-button text type="primary" size="small" @click="$router.push('/annual-matrix')">年度计划 ›</el-button>
            </div>
            <div class="status-bar">
              <div v-for="s in dist" :key="s.key" :style="{ width: pct(s.count) + '%', background: s.color }" />
            </div>
            <div class="status-legend">
              <span v-for="s in dist" :key="s.key" class="item">
                <span class="dot" :style="{ background: s.color }" />{{ s.label }} <b>{{ s.count }} 台</b>
              </span>
            </div>
            <p class="panel-foot">
              本年定期维保完成率 {{ kpi.completionRate }}%（{{ kpi.doneTot }}/{{ kpi.planTot }} 个保养月）
              · 累计故障 {{ rel.faultCount }} 次
              <template v-if="rel.mttrHours !== null">· MTTR {{ rel.mttrHours }} 小时</template>
            </p>
          </div>
        </el-col>
      </el-row>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getDevices } from '../api/devices'
import { getAllRecords } from '../api/maintenance'
import {
  summarize, monthlyTrend, filterByIndustry, annualStatusDistribution,
  pendingList, monthCompletion, reliability
} from '../utils/analytics'
import TrendBarChart from '../components/charts/TrendBarChart.vue'

const router = useRouter()
const devices = ref([])
const allRecords = ref([])
const industry = ref('全部')
const loading = ref(true)

const todayText = computed(() => {
  const d = new Date()
  const week = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()]
  return `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日 ${week}`
})

const view = computed(() => filterByIndustry(devices.value, allRecords.value, industry.value))
const viewDevices = computed(() => view.value.devices)
const viewRecords = computed(() => view.value.records)
const kpi = computed(() => summarize(viewDevices.value, viewRecords.value))
const dist = computed(() => annualStatusDistribution(viewDevices.value, viewRecords.value).filter(s => s.count > 0))
const pending = computed(() => pendingList(viewDevices.value, viewRecords.value))
const month = computed(() => monthCompletion(viewDevices.value, viewRecords.value))
const rel = computed(() => reliability(viewDevices.value, viewRecords.value))
const trend = computed(() => monthlyTrend(viewRecords.value, 6))

const countOf = key => dist.value.find(s => s.key === key)?.count || 0
const overdueCount = computed(() => countOf('overdue'))
const dueCount = computed(() => countOf('due'))
const inprogressCount = computed(() => countOf('inprogress'))
const openFaults = computed(() =>
  viewRecords.value.filter(r => r.status === '进行中' && r.recordType === '故障维修').length
)
const pct = n => (viewDevices.value.length ? Math.round(n / viewDevices.value.length * 1000) / 10 : 0)

function goDevice(id) { router.push(`/devices/${id}`) }

onMounted(async () => {
  try { devices.value = await getDevices() } catch (e) { console.error('getDevices error:', e) }
  try { allRecords.value = await getAllRecords() } catch (e) { console.error('getAllRecords error:', e) }
  loading.value = false
})
</script>

<style scoped>
.dash-skeleton { background: #fff; border-radius: 12px; padding: 24px; }
.chart-panel { height: calc(100% - 14px); margin-bottom: 14px; }
.panel-foot { font-size: 12.5px; color: var(--ink-3); margin: 16px 0 0; line-height: 1.6; }
.more-note { font-size: 12.5px; color: var(--ink-3); margin: 10px 0 0; }
</style>
