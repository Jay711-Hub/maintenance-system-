<template>
  <!-- 正常情况：显示当前路由页面 -->
  <router-view v-if="!hasError" />

  <!-- 出错情况：显示错误提示，而不是白屏 -->
  <div v-else class="error-boundary">
    <div class="error-boundary__content">
      <div class="error-boundary__icon">⚠️</div>
      <h1 class="error-boundary__title">页面出错了</h1>
      <p class="error-boundary__desc">某个组件加载失败，但系统仍在运行</p>
      <div class="error-boundary__actions">
        <button class="error-boundary__btn error-boundary__btn--primary" @click="reload">
          重新加载
        </button>
        <button class="error-boundary__btn error-boundary__btn--default" @click="goHome">
          返回首页
        </button>
      </div>
      <!-- 开发模式下显示详细错误信息 -->
      <details class="error-boundary__details" v-if="errorMsg">
        <summary>错误详情（给开发者看）</summary>
        <pre>{{ errorMsg }}</pre>
      </details>
    </div>
  </div>
</template>

<script setup>
import { ref, onErrorCaptured } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()

// 是否发生错误
const hasError = ref(false)
// 错误信息
const errorMsg = ref('')

// onErrorCaptured 是 Vue 提供的"保险丝"
// 当任何子组件报错时，这个函数会被触发
// 返回 false 表示"我已经处理了这个错误，不要再往上抛了"
onErrorCaptured((err, instance, info) => {
  // 记录错误到控制台
  console.error('[MMS] 组件错误捕获:', err)
  console.error('[MMS] 错误来源:', info)

  // 保存错误信息，显示在页面上
  hasError.value = true
  errorMsg.value = `${err.message || err}\n\n${info}`

  // 返回 false 阻止错误继续传播（防止白屏）
  return false
})

// 重新加载当前页面
function reload() {
  hasError.value = false
  errorMsg.value = ''
  window.location.reload()
}

// 返回首页
function goHome() {
  hasError.value = false
  errorMsg.value = ''
  router.push('/')
}
</script>

<style>
/* ============ 全局基础样式 ============ */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}
body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -webkit-tap-highlight-color: transparent;
}
#app {
  height: 100vh;
}

/* ============ 错误边界样式 ============ */
.error-boundary {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100vh;
  padding: 20px;
  background: #f5f7fa;
}
.error-boundary__content {
  text-align: center;
  max-width: 480px;
}
.error-boundary__icon {
  font-size: 64px;
  margin-bottom: 16px;
}
.error-boundary__title {
  font-size: 24px;
  color: #303133;
  margin-bottom: 8px;
  font-weight: 600;
}
.error-boundary__desc {
  font-size: 14px;
  color: #909399;
  margin-bottom: 24px;
}
.error-boundary__actions {
  display: flex;
  gap: 12px;
  justify-content: center;
  margin-bottom: 24px;
}
.error-boundary__btn {
  padding: 10px 24px;
  border-radius: 6px;
  border: none;
  cursor: pointer;
  font-size: 14px;
  transition: opacity 0.2s;
}
.error-boundary__btn:hover {
  opacity: 0.8;
}
.error-boundary__btn--primary {
  background: #409eff;
  color: #fff;
}
.error-boundary__btn--default {
  background: #fff;
  color: #606266;
  border: 1px solid #dcdfe6;
}
.error-boundary__details {
  text-align: left;
  background: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  padding: 12px;
  margin-top: 16px;
}
.error-boundary__details summary {
  cursor: pointer;
  color: #909399;
  font-size: 13px;
  margin-bottom: 8px;
}
.error-boundary__details pre {
  font-size: 12px;
  color: #e74c3c;
  white-space: pre-wrap;
  word-break: break-all;
  line-height: 1.6;
}

/* ============ 移动端响应式 ============ */
@media (max-width: 767px) {
  .el-table {
    font-size: 12px;
  }
  .el-dialog {
    width: 92% !important;
  }
  .el-form--inline .el-form-item {
    display: block;
    margin-right: 0;
  }
  .el-message-box {
    width: 90% !important;
  }
}
</style>
