<template>
  <div class="donut-wrap">
    <svg viewBox="0 0 120 120" class="donut-svg" role="img" :aria-label="centerLabel">
      <circle cx="60" cy="60" r="46" fill="none" stroke="#f0f2f5" stroke-width="16" />
      <circle
        v-for="seg in segments"
        :key="seg.level || seg.label"
        cx="60" cy="60" r="46" fill="none"
        :stroke="seg.color" stroke-width="16"
        :stroke-dasharray="seg.dash"
        :stroke-dashoffset="seg.offset"
        transform="rotate(-90 60 60)"
        class="donut-seg"
      >
        <title>{{ seg.label }}：{{ seg.count }}</title>
      </circle>
      <text x="60" y="58" text-anchor="middle" class="donut-center-value">{{ total }}</text>
      <text x="60" y="76" text-anchor="middle" class="donut-center-label">{{ centerLabel }}</text>
    </svg>
    <ul class="donut-legend">
      <li v-for="seg in segments" :key="'lg-' + (seg.level || seg.label)">
        <span class="legend-dot" :style="{ background: seg.color }"></span>
        <span class="legend-label">{{ seg.label }}</span>
        <span class="legend-count">{{ seg.count }}</span>
        <span class="legend-pct">{{ total ? Math.round(seg.count / total * 100) : 0 }}%</span>
      </li>
    </ul>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  data: { type: Array, required: true }, // [{label, count, color}]
  centerLabel: { type: String, default: '总计' }
})

const C = 2 * Math.PI * 46
const total = computed(() => props.data.reduce((s, d) => s + (d.count || 0), 0))
const segments = computed(() => {
  let acc = 0
  return props.data.filter(d => d.count > 0).map(d => {
    const frac = total.value ? d.count / total.value : 0
    const seg = { ...d, dash: `${frac * C} ${C}`, offset: -acc * C }
    acc += frac
    return seg
  })
})
</script>

<style scoped>
.donut-wrap { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; }
.donut-svg { width: 132px; height: 132px; flex-shrink: 0; }
.donut-seg { transition: stroke-dasharray .5s ease, stroke-dashoffset .5s ease; }
.donut-center-value { font-size: 24px; font-weight: 700; fill: #1f2d3d; }
.donut-center-label { font-size: 11px; fill: #909399; }
.donut-legend { list-style: none; margin: 0; padding: 0; flex: 1; min-width: 150px; }
.donut-legend li { display: flex; align-items: center; gap: 8px; padding: 5px 0; font-size: 13px; color: #606266; }
.legend-dot { width: 9px; height: 9px; border-radius: 3px; flex-shrink: 0; }
.legend-label { flex: 1; }
.legend-count { font-weight: 600; color: #303133; font-variant-numeric: tabular-nums; }
.legend-pct { color: #c0c4cc; width: 38px; text-align: right; font-variant-numeric: tabular-nums; }
</style>
