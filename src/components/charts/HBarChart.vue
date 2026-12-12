<template>
  <div class="hbars">
    <div v-for="row in rows" :key="row.key" class="hbar-row">
      <span class="hbar-label" :title="row.key">{{ row.key }}</span>
      <div class="hbar-track">
        <div class="hbar-fill" :style="{ width: row.pct + '%', background: row.color }"></div>
      </div>
      <span class="hbar-count">{{ row.count }}</span>
    </div>
    <el-empty v-if="!rows.length" description="暂无数据" :image-size="56" />
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  data: { type: Array, required: true }, // [{key, count}]
  colors: { type: Array, default: () => ['#409eff', '#67c23a', '#e6a23c', '#a855f7', '#f56c6c', '#909399'] }
})

const rows = computed(() => {
  const max = Math.max(1, ...props.data.map(d => d.count))
  return props.data.map((d, i) => ({
    ...d,
    pct: Math.max(4, Math.round(d.count / max * 100)),
    color: props.colors[i % props.colors.length]
  }))
})
</script>

<style scoped>
.hbars { display: flex; flex-direction: column; gap: 11px; padding: 4px 0; }
.hbar-row { display: flex; align-items: center; gap: 10px; font-size: 13px; }
.hbar-label { width: 92px; flex-shrink: 0; color: #606266; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hbar-track { flex: 1; height: 12px; background: #f0f2f5; border-radius: 6px; overflow: hidden; }
.hbar-fill { height: 100%; border-radius: 6px; transition: width .5s ease; }
.hbar-count { width: 34px; text-align: right; font-weight: 600; color: #303133; font-variant-numeric: tabular-nums; }
</style>
