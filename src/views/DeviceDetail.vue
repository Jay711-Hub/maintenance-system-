<template>
  <div class="page" v-if="device">
    <!-- 头部：设备身份 + 年度状态 + 操作 -->
    <div class="detail-head">
      <el-button :icon="ArrowLeft" @click="$router.back()">返回台账</el-button>
      <div class="head-actions">
        <el-button v-if="store.canEdit.value" @click="$router.push(`/devices/${device.id}/edit`)">编辑设备</el-button>
        <el-button v-if="store.canEdit.value" type="primary" @click="$router.push(`/devices/${device.id}/maintenance/add`)">
          添加维保记录
        </el-button>
      </div>
    </div>

    <div class="panel identity">
      <div class="identity-main">
        <div class="identity-title">
          <h2>{{ device.machineCode }} · {{ device.modelConfig }}</h2>
          <span class="status-badge" :class="status.key">{{ status.label }}</span>
        </div>
        <p class="identity-sub">
          {{ device.hospitalName }} · {{ industryOf(device) }} / {{ device.category }}
          · 序列号 {{ device.serialNumber || '—' }}
        </p>
        <p class="identity-sub">
          下次维保 <b class="num-tab">{{ device.nextMaintenanceDate || '未设置' }}</b>（{{ status.detail }}）
          · 保养频次 {{ device.frequency || '—' }}
          · 本年进度 {{ status.progress.done }}/{{ status.progress.plan }} 次
        </p>
      </div>
    </div>

    <!-- 可靠性与成本指标 -->
    <div class="metric-strip">
      <div class="metric">
        <div class="v">{{ rel.mttrHours === null ? '—' : rel.mttrHours }}<small v-if="rel.mttrHours !== null">小时</small></div>
        <div class="k"><span class="en">MTTR</span> 平均修复时间</div>
      </div>
      <div class="metric">
        <div class="v">{{ rel.mtbfDays === null ? '暂无故障' : rel.mtbfDays }}<small v-if="rel.mtbfDays !== null">天</small></div>
        <div class="k"><span class="en">MTBF</span> 平均故障间隔</div>
      </div>
      <div class="metric">
        <div class="v">{{ rel.faultCount }}<small>次</small></div>
        <div class="k">累计故障维修 · 停机 {{ rel.downtimeHours }} 小时</div>
      </div>
      <div class="metric">
        <div class="v">¥{{ (cost.recordCost + cost.partsCost).toLocaleString() }}</div>
        <div class="k">累计维保成本（工单 ¥{{ cost.recordCost.toLocaleString() }} + 备件 ¥{{ cost.partsCost.toLocaleString() }}）</div>
      </div>
    </div>

    <!-- 基本信息 -->
    <div class="panel">
      <div class="panel-head"><h3>设备档案</h3></div>
      <div class="info-grid">
        <div><span>所属单位</span>{{ device.hospitalName }}</div>
        <div><span>单位地址</span>{{ device.hospitalAddress || '—' }}</div>
        <div><span>发货 / 验收</span>{{ device.shippingDate || '—' }} / {{ device.acceptanceDate || '—' }}</div>
        <div><span>保修年限</span>{{ device.warrantyYears || '—' }}</div>
        <div class="wide"><span>备注</span>{{ device.remark || '—' }}</div>
      </div>
    </div>

    <!-- 维修履历时间线 -->
    <div class="panel">
      <div class="panel-head">
        <h3>维修履历</h3>
        <span class="hint">共 {{ records.length }} 条 · 故障 {{ cost.faultCount }} 次 · 保养 {{ cost.routineCount }} 次</span>
      </div>
      <div v-if="viewRecords.length" class="timeline">
        <div v-for="record in viewRecords" :key="record.id" class="tl-item">
          <div class="tl-dot" :class="record.recordType === '故障维修' ? 'fault' : 'routine'" />
          <div class="tl-body">
            <div class="tl-head">
              <span class="tl-date num-tab">{{ record.maintenanceDate }}</span>
              <el-tag size="small" :type="record.recordType === '故障维修' ? 'danger' : 'success'" effect="plain">
                {{ record.recordType || '定期保养' }}
              </el-tag>
              <el-tag v-if="record.status === '进行中'" size="small" type="primary" effect="dark">进行中</el-tag>
              <span v-if="record._downtime !== null" class="tl-down">停机 {{ record._downtime }} 小时</span>
              <span class="tl-actions">
                <el-button v-if="store.canEdit.value" type="primary" size="small" text
                  @click="$router.push(`/devices/${device.id}/maintenance/${record.id}/edit`)">编辑</el-button>
                <el-button v-if="store.canDelete.value" type="danger" size="small" text
                  @click="handleDeleteRecord(record.id)">删除</el-button>
              </span>
            </div>
            <div v-if="record.faultDesc" class="tl-text"><b>故障：</b>{{ record.faultDesc }}</div>
            <div class="tl-text muted-text">{{ record._text }}</div>
            <div v-if="record.faultAt" class="tl-meta num-tab">
              故障发生 {{ fmtTs(record.faultAt) }}<template v-if="record.repairedAt"> → 修复完成 {{ fmtTs(record.repairedAt) }}</template>
            </div>
            <div v-if="record._parts.length" class="tl-parts">
              备件消耗：{{ record._parts.map(p => `${p.name}${p.spec ? '（' + p.spec + '）' : ''} ×${p.qty}`).join('、') }}
              <b>¥{{ record._partsTotal.toLocaleString() }}</b>
            </div>
            <div class="tl-meta">
              <span v-if="record.engineer">工程师 {{ record.engineer }}</span>
              <span v-if="record.cost">工单费用 ¥{{ Number(record.cost).toLocaleString() }}</span>
              <span v-if="getAttCount(record.attachments)">附件 {{ getAttCount(record.attachments) }} 个</span>
            </div>
            <div v-if="getAttCount(record.attachments)" class="attachments">
              <span v-for="(att, idx) in normalizeAtts(record.attachments, record.id)" :key="idx" class="attachment-item">
                <el-icon><Document /></el-icon>{{ att.name }}
                <el-button size="small" type="primary" link @click="openAttachment(att)">查看</el-button>
              </span>
            </div>
          </div>
        </div>
      </div>
      <div v-else class="empty-note">暂无维保记录</div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getDeviceById } from '../api/devices'
import { getRecordsByDevice, deleteRecord } from '../api/maintenance'
import { annualStatus, reliability, deviceCostSummary, parseParts, partsTotalOf, industryOf } from '../utils/analytics'
import { useUserStore } from '../stores/user'
import { ArrowLeft, Document } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'

const route = useRoute()
const router = useRouter()
const store = useUserStore()
const device = ref(null)
const records = ref([])

const status = computed(() => device.value
  ? annualStatus(device.value, records.value)
  : { key: 'unset', label: '未设置', detail: '', progress: { done: 0, plan: 0 } })
const rel = computed(() => reliability(device.value ? [device.value] : [], records.value))
const cost = computed(() => deviceCostSummary(records.value))

function recordText(r) {
  if (r.content && r.content !== '无') {
    try {
      const parsed = JSON.parse(r.content)
      if (parsed && parsed.type === 'issues') {
        return parsed.issues.map(i => `异常：${i.description}（原因：${i.cause}；处理：${i.solution}）`).join('；')
      }
    } catch { /* 普通文本 */ }
    return r.content
  }
  return r.recordType === '故障维修' ? '' : '定期保养完成，无异常'
}

const viewRecords = computed(() =>
  [...records.value]
    .sort((a, b) => String(b.maintenanceDate).localeCompare(String(a.maintenanceDate)))
    .map(r => {
      const a = r.faultAt ? new Date(r.faultAt) : null
      const b = r.repairedAt ? new Date(r.repairedAt) : null
      return {
        ...r,
        _text: recordText(r),
        _parts: parseParts(r.parts),
        _partsTotal: partsTotalOf(r),
        _downtime: a && b && b >= a ? Math.round((b - a) / 360000) / 10 : null
      }
    })
)

const fmtTs = s => String(s || '').replace('T', ' ').slice(0, 16)
const getAttCount = atts => (Array.isArray(atts) ? atts.length : 0)
const normalizeAtts = atts => (Array.isArray(atts) ? atts : [])
function openAttachment(att) {
  if (!att?.data) return
  const win = window.open()
  if (win) win.document.write(`<img src="${att.data}" style="max-width:100%" />`)
}

function handleDeleteRecord(id) {
  ElMessageBox.confirm('确定要删除这条维保记录吗？', '确认删除', {
    confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning'
  }).then(async () => {
    await deleteRecord(id)
    records.value = await getRecordsByDevice(device.value.id)
    ElMessage.success('删除成功')
  }).catch(() => {})
}

onMounted(async () => {
  device.value = await getDeviceById(route.params.id)
  if (!device.value) { router.push('/devices'); return }
  records.value = await getRecordsByDevice(device.value.id)
})
</script>

<style scoped>
.detail-head { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
.identity { padding: 20px; }
.identity-title { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.identity-title h2 { font-size: 20px; font-weight: 650; margin: 0; color: var(--ink); }
.identity-sub { font-size: 13.5px; color: var(--ink-2); margin: 7px 0 0; line-height: 1.6; }
.info-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px 28px; font-size: 13.5px; color: var(--ink); }
.info-grid span { display: inline-block; width: 84px; color: var(--ink-3); flex-shrink: 0; }
.info-grid > div { display: flex; }
.info-grid .wide { grid-column: 1 / -1; }
.timeline { display: flex; flex-direction: column; }
.tl-item { display: flex; gap: 14px; position: relative; padding-bottom: 20px; }
.tl-item::before {
  content: ''; position: absolute; left: 5px; top: 16px; bottom: 0;
  width: 1px; background: var(--line);
}
.tl-item:last-child { padding-bottom: 2px; }
.tl-item:last-child::before { display: none; }
.tl-dot { width: 11px; height: 11px; border-radius: 50%; margin-top: 4px; flex-shrink: 0; z-index: 1; }
.tl-dot.routine { background: var(--ok); }
.tl-dot.fault { background: var(--danger); }
.tl-body { flex: 1; min-width: 0; }
.tl-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.tl-date { font-size: 13.5px; font-weight: 650; color: var(--ink); }
.tl-down { font-size: 12px; color: var(--danger); font-weight: 600; }
.tl-actions { margin-left: auto; }
.tl-text { font-size: 13.5px; color: var(--ink); margin-top: 6px; line-height: 1.65; }
.muted-text { color: var(--ink-2); }
.tl-meta { display: flex; gap: 16px; flex-wrap: wrap; font-size: 12.5px; color: var(--ink-3); margin-top: 6px; }
.tl-parts { font-size: 13px; color: var(--ink-2); margin-top: 6px; }
.attachments { display: flex; flex-direction: column; gap: 4px; margin-top: 6px; }
.attachment-item { display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; color: var(--ink-2); }
@media (max-width: 767px) {
  .info-grid { grid-template-columns: 1fr; }
  .identity-title h2 { font-size: 17px; }
}
</style>
