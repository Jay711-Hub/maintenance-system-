import { ref, computed } from 'vue'
import { getCurrentUser, login as loginApi, logout as logoutApi } from '../api/user'

const currentUser = ref(getCurrentUser())

export function useUserStore() {
  const isLoggedIn = computed(() => !!currentUser.value)
  const isAdmin = computed(() => currentUser.value?.role === 'admin')
  const isEngineer = computed(() => currentUser.value?.role === 'engineer')
  const isViewer = computed(() => currentUser.value?.role === 'viewer')
  const userName = computed(() => currentUser.value?.name || currentUser.value?.username || '')
  const userRole = computed(() => currentUser.value?.role || 'viewer')

  const canEdit = computed(() => isAdmin.value || isEngineer.value)
  const canDelete = computed(() => isAdmin.value)
  const canManageUsers = computed(() => isAdmin.value)
  const canImportData = computed(() => isAdmin.value)

  async function login(username, password) {
    const user = await loginApi(username, password)
    if (user) {
      currentUser.value = user
      return { success: true, user }
    }
    return { success: false, error: '用户名或密码错误' }
  }

  function logout() {
    logoutApi()
    currentUser.value = null
  }

  return {
    currentUser,
    isLoggedIn,
    isAdmin,
    isEngineer,
    isViewer,
    userName,
    userRole,
    canEdit,
    canDelete,
    canManageUsers,
    canImportData,
    login,
    logout
  }
}
