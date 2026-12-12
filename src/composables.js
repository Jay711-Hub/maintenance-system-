import { ref, onMounted, onUnmounted } from 'vue'

/** 移动端判断（768px 断点，与全局样式一致） */
export function useIsMobile() {
  const isMobile = ref(typeof window !== 'undefined' && window.innerWidth < 768)
  const check = () => { isMobile.value = window.innerWidth < 768 }
  onMounted(() => { check(); window.addEventListener('resize', check) })
  onUnmounted(() => window.removeEventListener('resize', check))
  return isMobile
}

/** 下载 CSV 文本 */
export function downloadCsv(csv, filename) {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
