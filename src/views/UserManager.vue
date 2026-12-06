<template>
  <div class="user-manager">
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px">
      <div>
        <h2 class="section-title">用户管理</h2>
        <p class="section-desc">管理所有账号及其角色权限</p>
      </div>
      <el-button type="primary" @click="showAddDialog = true">
        <el-icon><Plus /></el-icon> 添加用户
      </el-button>
    </div>

    <el-table :data="users" border stripe v-loading="loading" empty-text="暂无用户">
      <el-table-column prop="username" label="用户名" width="140" />
      <el-table-column prop="name" label="姓名" width="120" />
      <el-table-column label="角色" width="120">
        <template #default="{ row }">
          <el-tag :type="roleTag(row.role)" size="small">{{ roleLabel(row.role) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="createdAt" label="创建时间" width="180">
        <template #default="{ row }">
          {{ row.createdAt ? new Date(row.createdAt).toLocaleString('zh-CN') : '-' }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="160">
        <template #default="{ row }">
          <el-button type="primary" size="small" link @click="handleChangePassword(row)">
            改密
          </el-button>
          <el-button
            type="danger"
            size="small"
            link
            :disabled="row.username === currentUsername"
            @click="handleDelete(row)"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 添加用户对话框 -->
    <el-dialog v-model="showAddDialog" title="添加用户" width="420px" @close="resetAddForm">
      <el-form ref="addFormRef" :model="addForm" :rules="addRules" label-width="80px">
        <el-form-item label="用户名" prop="username">
          <el-input v-model="addForm.username" placeholder="登录用户名" />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input v-model="addForm.password" type="password" placeholder="至少4位" show-password />
        </el-form-item>
        <el-form-item label="姓名" prop="name">
          <el-input v-model="addForm.name" placeholder="显示名称" />
        </el-form-item>
        <el-form-item label="角色" prop="role">
          <el-select v-model="addForm.role" style="width: 100%">
            <el-option label="管理员 (全部权限)" value="admin" />
            <el-option label="工程师 (编辑权限)" value="engineer" />
            <el-option label="访客 (只读)" value="viewer" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showAddDialog = false">取消</el-button>
        <el-button type="primary" @click="handleAdd" :loading="adding">确定添加</el-button>
      </template>
    </el-dialog>

    <!-- 修改密码对话框 -->
    <el-dialog v-model="showPwdDialog" title="修改密码" width="360px">
      <el-form ref="pwdFormRef" :model="pwdForm" :rules="pwdRules" label-width="100px">
        <el-form-item label="用户">
          <span>{{ pwdTarget?.username }} ({{ pwdTarget?.name }})</span>
        </el-form-item>
        <el-form-item label="新密码" prop="password">
          <el-input v-model="pwdForm.password" type="password" placeholder="至少4位" show-password />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showPwdDialog = false">取消</el-button>
        <el-button type="primary" @click="handlePwdConfirm" :loading="changingPwd">确认修改</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getUsers, register, deleteUser, changePassword } from '../api/datasource'
import { useUserStore } from '../stores/user'

const store = useUserStore()
const users = ref([])
const loading = ref(false)
const currentUsername = computed(() => store.currentUser.value?.username)

// 添加用户
const showAddDialog = ref(false)
const adding = ref(false)
const addFormRef = ref(null)
const addForm = reactive({ username: '', password: '', name: '', role: 'viewer' })
const addRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur', min: 4 }],
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  role: [{ required: true, message: '请选择角色', trigger: 'change' }]
}

// 修改密码
const showPwdDialog = ref(false)
const pwdTarget = ref(null)
const changingPwd = ref(false)
const pwdFormRef = ref(null)
const pwdForm = reactive({ password: '' })
const pwdRules = {
  password: [{ required: true, message: '请输入新密码', trigger: 'blur', min: 4 }]
}

function roleLabel(role) {
  return { admin: '管理员', engineer: '工程师', viewer: '访客' }[role] || role
}

function roleTag(role) {
  return { admin: 'danger', engineer: 'warning', viewer: 'info' }[role] || ''
}

async function loadUsers() {
  loading.value = true
  users.value = await getUsers()
  loading.value = false
}

function resetAddForm() {
  addFormRef.value?.resetFields()
  addForm.username = ''
  addForm.password = ''
  addForm.name = ''
  addForm.role = 'viewer'
}

async function handleAdd() {
  const valid = await addFormRef.value.validate().catch(() => false)
  if (!valid) return

  adding.value = true
  const result = await register({
    username: addForm.username,
    password: addForm.password,
    name: addForm.name,
    role: addForm.role
  })
  adding.value = false

  if (result.error) {
    ElMessage.error(result.error)
    return
  }
  ElMessage.success('用户添加成功')
  showAddDialog.value = false
  await loadUsers()
}

function handleChangePassword(row) {
  pwdTarget.value = row
  pwdForm.password = ''
  showPwdDialog.value = true
}

async function handlePwdConfirm() {
  const valid = await pwdFormRef.value.validate().catch(() => false)
  if (!valid) return

  changingPwd.value = true
  await changePassword(pwdTarget.value.id, pwdForm.password)
  changingPwd.value = false
  showPwdDialog.value = false
  ElMessage.success('密码修改成功')
}

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(
      `确定删除用户「${row.name || row.username}」吗？删除后不可恢复。`,
      '确认删除',
      { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' }
    )
    await deleteUser(row.id)
    ElMessage.success('删除成功')
    await loadUsers()
  } catch {}
}

onMounted(() => {
  loadUsers().catch(e => {
    console.error('加载用户列表失败:', e)
    users.value = []
    loading.value = false
  })
})
</script>

<style scoped>
.section-title {
  font-size: 16px;
  font-weight: 500;
  color: #303133;
  margin: 0;
}
.section-desc {
  font-size: 13px;
  color: #909399;
  margin: 4px 0 0;
}

@media (max-width: 767px) {
  .user-manager > div:first-child {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
}
</style>
