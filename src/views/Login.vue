<template>
  <div class="login-page">
    <div class="login-card">
      <h2 class="login-title">设备维保管理系统</h2>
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
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}
.login-card {
  background: #fff;
  padding: 40px;
  border-radius: 12px;
  width: 400px;
  box-shadow: 0 10px 40px rgba(0,0,0,0.15);
}
.login-title {
  text-align: center;
  color: #303133;
  font-size: 22px;
  margin: 0 0 4px;
}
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
