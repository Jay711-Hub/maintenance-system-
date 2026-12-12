<template>
  <div class="login-page">
    <div class="login-card">
      <div class="login-brand">
        <img :src="logoUrl" alt="" class="login-logo" />
        <h2 class="login-title">设备维保管理平台</h2>
        <p class="login-tagline">设备台账 · 维保计划 · 到期提醒 · 统计报表<br />工厂设备与医疗设备通用</p>
      </div>
      <p class="login-subtitle">{{ isRegister ? '注册新账号' : '用户登录' }}</p>
      <el-form ref="formRef" :model="form" :rules="rules" size="large" @submit.prevent="handleSubmit">
        <el-form-item prop="username">
          <el-input v-model="form.username" placeholder="用户名" :prefix-icon="User" />
        </el-form-item>
        <el-form-item prop="password">
          <el-input v-model="form.password" type="password" placeholder="密码" :prefix-icon="Lock" show-password />
        </el-form-item>
        <el-form-item v-if="isRegister" prop="name">
          <el-input v-model="form.name" placeholder="姓名" :prefix-icon="User" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" native-type="submit" :loading="loading" style="width: 100%">
            {{ isRegister ? '注册' : '登录' }}
          </el-button>
        </el-form-item>
      </el-form>
      <div class="login-switch">
        <el-button text type="primary" @click="isRegister = !isRegister">
          {{ isRegister ? '已有账号？去登录' : '没有账号？去注册' }}
        </el-button>
      </div>
      <div v-if="errorMsg" class="error-msg">
        <el-alert :title="errorMsg" type="error" :closable="false" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useUserStore } from '../stores/user'
import { register } from '../api/user'
import { User, Lock } from '@element-plus/icons-vue'

const logoUrl = import.meta.env.BASE_URL + 'favicon.svg'
const store = useUserStore()
const router = useRouter()
const route = useRoute()

const isRegister = ref(false)
const loading = ref(false)
const errorMsg = ref('')
const formRef = ref(null)
const form = reactive({
  username: '',
  password: '',
  name: ''
})

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 4, max: 64, message: '密码长度为 4–64 位', trigger: 'blur' }
  ]
}

function handleSubmit() {
  if (!formRef.value) return
  formRef.value.validate(async (valid) => {
    if (!valid) return
    loading.value = true
    errorMsg.value = ''

    if (isRegister.value) {
      const result = await register({ username: form.username, password: form.password, name: form.name })
      if (result.error) {
        errorMsg.value = result.error
        loading.value = false
        return
      }
      errorMsg.value = ''
    }

    const result = await store.login(form.username, form.password)
    loading.value = false
    if (result.success) {
      const redirect = route.query.redirect || '/'
      router.push(redirect)
    } else {
      errorMsg.value = result.error
    }
  })
}
</script>

<style scoped>
.login-page {
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: radial-gradient(1100px 600px at 18% 8%, rgba(64,158,255,.45), transparent 60%), radial-gradient(900px 560px at 88% 92%, rgba(20,184,166,.35), transparent 60%), linear-gradient(140deg, #16233a 0%, #24344d 55%, #1a2c44 100%);
}
.login-card {
  background: #fff;
  padding: 38px 40px 30px;
  border-radius: 16px;
  width: 408px;
  box-shadow: 0 24px 64px rgba(0,0,0,0.35);
}
.login-brand { text-align: center; margin-bottom: 6px; }
.login-logo { width: 52px; height: 52px; margin-bottom: 10px; }
.login-title {
  text-align: center;
  color: #1f2d3d;
  font-size: 23px;
  font-weight: 700;
  letter-spacing: 1px;
  margin: 0 0 6px;
}
.login-tagline { color: #909399; font-size: 12.5px; line-height: 1.7; margin: 0 0 10px; }
.login-subtitle {
  text-align: center;
  color: #909399;
  font-size: 14px;
  margin: 0 0 28px;
}
.login-switch {
  text-align: center;
  margin-bottom: 12px;
}
.error-msg {
  margin-top: 8px;
}

@media (max-width: 767px) {
  .login-card {
    margin: 16px;
    padding: 24px;
    width: auto;
  }
  .login-title {
    font-size: 18px;
  }
}
</style>
