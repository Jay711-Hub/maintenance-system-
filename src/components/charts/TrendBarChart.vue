<template>
  <div class="bar-wrap">
    <svg :viewBox="`0 0 ${W} ${H}`" class="bar-svg" role="img" aria-label="月度维保趋势">
      <line v-for="g in gridLines" :key="g.y" :x1="PAD" :x2="W - 6" :y1="g.y" :y2="g.y" class="grid-line" />
      <text v-for="g in gridLines" :key="'t' + g.y" :x="PAD - 5" :y="g.y + 3" text-anchor="end" class="axis-text">{{ g.v }}</text>
      <g v-for="(b, i) in bars" :key="b.month">
        <rect :x="b.x" :y="b.routineY" :width="barW" :height="b.routineH" rx="2" class="bar-routine">
          <title>{{ b.month }} 定期保养 {{ b.routine }} 次</title>
        </rect>
        <rect v-if="b.fault > 0" :x="b.x" :y="b.faultY" :width="barW" :height="b.faultH" rx="2" class="bar-fault">
          <title>{{ b.month }} 故障维修 {{ b.fault }} 次</title>
        </rect>
        <text :x="b.x + barW / 2" :y="H - 6" text-anchor="middle" class="axis-text">{{ b.label }}</text>
        <text v-if="b.total > 0" :x="b.x + barW / 2" :y="b.topY - 4" text-anchor="middle" class="value-text">{{ b.total }}</text>
      </g>
    </svg>
    <div class="bar-legend">
      <span><i class="dot routine"></i>定期保养</span>
      <span><i class="dot fault"></i>故障维修</span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  data: { type: Array, required: true } // monthlyTrend 输出
})

const W = 640, H = 220, PAD = 30, TOP = 18, BOTTOM = 24
const chartH = H - TOP - BOTTOM
const maxV = computed(() => Math.max(4, ...props.data.map(d => d.total)))
const slot = computed(() => (W - PAD - 10) / Math.max(1, props.data.length))
const barW = computed(() => Math.min(30, slot.value * 0.58))

const gridLines = computed(() => [0, 0.5, 1].map(f => ({
  v: Math.round(maxV.value * f),
  y: TOP + chartH * (1 - f)
})))

const bars = computed(() => props.data.map((d, i) => {
  const routineH = (d.routine / maxV.value) * chartH
  const faultH = (d.fault / maxV.value) * chartH
  const baseY = TOP + chartH
  return {
    ...d,
    x: PAD + i * slot.value + (slot.value - barW.value) / 2,
    routineH, faultH,
    routineY: baseY - routineH,
    faultY: baseY - routineH - faultH,
    topY: baseY - routineH - faultH
  }
}))
</script>

<style scoped>
.bar-svg { width: 100%; height: auto; display: block; }
.grid-line { stroke: #eef1f6; stroke-width: 1; }
.axis-text { font-size: 10.5px; fill: #a8abb2; }
.value-text { font-size: 10.5px; fill: #606266; font-weight: 600; }
.bar-routine { fill: #8db4e2; }
.bar-fault { fill: #d64545; }
.bar-legend { display: flex; gap: 18px; justify-content: center; font-size: 12px; color: #909399; margin-top: 2px; }
.bar-legend .dot { display: inline-block; width: 9px; height: 9px; border-radius: 3px; margin-right: 5px; }
.dot.routine { background: #8db4e2; }
.dot.fault { background: #d64545; }
</style>
