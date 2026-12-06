<template>
  <div class="app-layout">
    <el-container>
      <el-aside :width="isCollapse ? '64px' : '220px'" class="sidebar" :class="{ 'sidebar-mobile': isMobile, 'sidebar-open': mobileOpen }">
        <div class="sidebar-header">
          <img :src="logoUrl" alt="设备维保管理" class="logo-icon" />
          <h1 v-show="!isCollapse" class="logo-text">设备维保管理</h1>
        </div>
        <el-menu
          :default-active="currentRoute"
          :collapse="isCollapse"
          @select="handleMenuSelect"
          background-color="#304156"
          text-color="#bfcbd9"
          active-text-color="#409EFF"
        >
          <el-menu-item index="/">
            <el-icon><Odometer /></el-icon>
            <span>仪表盘</span>
          </el-menu-item>
          <el-menu-item index="/devices">
            <el-icon><Monitor /></el-icon>
            <span>设备管理</span>
          </el-menu-item>
          <el-menu-item v-if="store.canEdit" index="/spare-parts">
            <el-icon><Goods /></el-icon>
            <span>备件消耗</span>
          </el-menu-item>
          <el-menu-item index="/annual-matrix">
            <el-icon><Calendar /></el-icon>
            <span>年度矩阵</span>
          </el-menu-item>
          <el-menu-item index="/data">
            <el-icon><FolderOpened /></el-icon>
            <span>数据管理</span>
          </el-menu-item>
          <el-menu-item v-if="store.canManageUsers" index="/users">
            <el-icon><UserFilled /></el-icon>
            <span>用户管理</span>
          </el-menu-item>
          <el-menu-item v-if="store.canManageUsers" index="/logs">
            <el-icon><Clock /></el-icon>
            <span>操作日志</span>
          </el-menu-item>
        </el-menu>
        <div class="sidebar-footer">
          <div class="user-info" v-show="!isCollapse">
            <el-icon><User /></el-icon>
            <span class="user-name">{{ store.userName.value }}</span>
            <el-tag size="small" :type="store.isAdmin.value ? 'danger' : store.isEngineer.value ? 'warning' : 'info'">
              {{ store.isAdmin.value ? '管理员' : store.isEngineer.value ? '工程师' : '访客' }}
            </el-tag>
          </div>
          <el-button text type="danger" size="small" @click="handleLogout">
            <el-icon><SwitchButton /></el-icon>
            <span v-show="!isCollapse">退出</span>
          </el-button>
        </div>
      </el-aside>

      <el-container>
        <el-header class="main-header">
          <div class="header-left">
            <el-button v-if="isMobile" text class="hamburger-btn" @click="mobileOpen = !mobileOpen">
              <el-icon :size="20"><Menu /></el-icon>
            </el-button>
            <el-button v-else text @click="isCollapse = !isCollapse" class="collapse-btn">
              <el-icon :size="18"><Fold v-if="!isCollapse" /><Expand v-else /></el-icon>
            </el-button>
            <span class="page-title">{{ $route.meta.title }}</span>
          </div>
          <div class="header-right">
            <span class="version-tag">v{{ appVersion }}</span>
          </div>
        </el-header>
        <el-main class="main-content">
          <router-view />
        </el-main>
      </el-container>
    </el-container>

    <div v-if="isMobile && mobileOpen" class="sidebar-backdrop" @click="mobileOpen = false" />
  </div>
</template>

<script setup>
const logoUrl = import.meta.env.BASE_URL + 'favicon.svg'
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '../stores/user'
import { Odometer, Monitor, Download, FolderOpened, User, SwitchButton, Fold, Expand, UserFilled, Clock, Menu, Goods, Calendar } from '@element-plus/icons-vue'
import { version } from '../../package.json'
const appVersion = version

const store = useUserStore()
const route = useRoute()
const router = useRouter()
const isCollapse = ref(false)
const currentRoute = computed(() => route.path)
const isMobile = ref(false)
const mobileOpen = ref(false)

function checkMobile() {
  isMobile.value = window.innerWidth < 768
}

function handleMenuSelect(index) {
  router.push(index)
  if (isMobile.value) {
    mobileOpen.value = false
  }
}

function handleLogout() {
  store.logout()
  router.push('/login')
}

onMounted(() => {
  checkMobile()
  window.addEventListener('resize', checkMobile)
})

onUnmounted(() => {
  window.removeEventListener('resize', checkMobile)
})
</script>

<style scoped>
.app-layout {
  height: 100vh;
}
.app-layout > .el-container {
  height: 100%;
}

.sidebar {
  background-color: #304156;
  display: flex;
  flex-direction: column;
  transition: width 0.3s;
  overflow: hidden;
}
.sidebar-header {
  padding: 16px;
  border-bottom: 1px solid rgba(255,255,255,0.1);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}
.logo-icon {
  width: 24px;
  height: 24px;
  flex-shrink: 0;
}
.logo-text {
  color: #fff;
  font-size: 16px;
  margin: 0;
  white-space: nowrap;
}
.el-menu {
  flex: 1;
  border-right: none;
}
.sidebar-footer {
  padding: 12px;
  border-top: 1px solid rgba(255,255,255,0.1);
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.user-info {
  display: flex;
  align-items: center;
  color: #bfcbd9;
  font-size: 13px;
  gap: 6px;
  flex-wrap: wrap;
}
.user-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 80px;
}

.main-header {
  background: #fff;
  border-bottom: 1px solid #e4e7ed;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  min-height: 48px;
}
.header-left {
  display: flex;
  align-items: center;
  gap: 8px;
}
.header-right {
  display: flex;
  align-items: center;
}
.version-tag {
  font-size: 11px;
  color: #c0c4cc;
  letter-spacing: 0.5px;
}
.page-title {
  font-size: 15px;
  font-weight: 500;
  color: #303133;
}
.main-content {
  background: #f5f7fa;
  padding: 16px;
}

/* 移动端侧边栏 — 浮动覆盖层 */
@media (max-width: 767px) {
  .sidebar-mobile {
    position: fixed;
    top: 0;
    left: 0;
    bottom: 0;
    z-index: 1000;
    width: 240px !important;
    transform: translateX(-100%);
    transition: transform 0.3s ease;
  }
  .sidebar-mobile.sidebar-open {
    transform: translateX(0);
  }
  .sidebar-backdrop {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0,0,0,0.35);
    z-index: 999;
  }
  .main-content {
    padding: 12px;
  }
}

@media (min-width: 768px) {
  .collpase-btn {
    display: inline-flex;
  }
  .main-header {
    padding: 0 20px;
  }
}
</style>
