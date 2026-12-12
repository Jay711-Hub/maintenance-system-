<template>
  <div class="app-layout">
    <el-container>
      <el-aside :width="isCollapse ? '64px' : '224px'" class="sidebar" :class="{ 'sidebar-mobile': isMobile, 'sidebar-open': mobileOpen }">
        <div class="sidebar-header">
          <img :src="logoUrl" alt="设备维保管理平台" class="logo-icon" />
          <div v-show="!isCollapse" class="logo-texts">
            <h1 class="logo-text">设备维保管理</h1>
            <span class="logo-sub">Equipment Maintenance</span>
          </div>
        </div>
        <el-menu
          :default-active="currentRoute"
          :collapse="isCollapse"
          @select="handleMenuSelect"
          background-color="transparent"
          text-color="#b8c4d4"
          active-text-color="#ffffff"
        >
          <el-menu-item index="/">
            <el-icon><Odometer /></el-icon>
            <span>仪表盘</span>
          </el-menu-item>
          <el-menu-item index="/devices">
            <el-icon><Monitor /></el-icon>
            <span>设备台账</span>
          </el-menu-item>
          <el-menu-item index="/history">
            <el-icon><Tickets /></el-icon>
            <span>维修履历</span>
          </el-menu-item>
          <el-menu-item index="/reminders">
            <el-icon><AlarmClock /></el-icon>
            <span>到期提醒</span>
            <el-badge v-if="overdueCount > 0 && !isCollapse" :value="overdueCount" class="menu-badge" />
          </el-menu-item>
          <el-menu-item index="/statistics">
            <el-icon><DataAnalysis /></el-icon>
            <span>维保统计</span>
          </el-menu-item>
          <el-menu-item index="/annual-matrix">
            <el-icon><Calendar /></el-icon>
            <span>年度维保计划</span>
          </el-menu-item>
          <el-menu-item index="/spare-parts">
            <el-icon><Goods /></el-icon>
            <span>备件管理</span>
            <el-badge v-if="lowStockCount > 0 && !isCollapse" :value="lowStockCount" class="menu-badge" />
          </el-menu-item>
          <el-menu-item index="/data">
            <el-icon><FolderOpened /></el-icon>
            <span>数据管理</span>
          </el-menu-item>
          <el-menu-item v-if="store.canManageUsers.value" index="/users">
            <el-icon><UserFilled /></el-icon>
            <span>用户管理</span>
          </el-menu-item>
          <el-menu-item v-if="store.canManageUsers.value" index="/logs">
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
            <div class="global-search" v-if="!isMobile">
              <el-input
                v-model="searchKw"
                placeholder="全局搜索：设备代号 / 单位 / 型号 / 故障…"
                :prefix-icon="Search"
                clearable
                @input="onSearchInput"
                @focus="onSearchInput"
                @blur="hideSearchSoon"
              />
              <div v-if="searchOpen && (searchResult.devices.length || searchResult.records.length)" class="search-dropdown">
                <template v-if="searchResult.devices.length">
                  <div class="search-group">设备台账</div>
                  <div v-for="d in searchResult.devices" :key="d.id" class="search-item" @mousedown.prevent="goDevice(d.id)">
                    <el-tag size="small" effect="plain">{{ industryOf(d) }}</el-tag>
                    <span class="search-main">{{ d.machineCode }} · {{ d.modelConfig }}</span>
                    <span class="search-sub">{{ d.hospitalName }}</span>
                  </div>
                </template>
                <template v-if="searchResult.records.length">
                  <div class="search-group">维保工单</div>
                  <div v-for="r in searchResult.records" :key="r.id" class="search-item" @mousedown.prevent="goDevice(r.deviceId)">
                    <el-tag size="small" :type="r.recordType === '故障维修' ? 'danger' : 'success'" effect="plain">{{ r.recordType || '定期保养' }}</el-tag>
                    <span class="search-main">{{ r.deviceName }}</span>
                    <span class="search-sub">{{ r.maintenanceDate }}</span>
                  </div>
                </template>
              </div>
              <div v-else-if="searchOpen && searchKw.trim()" class="search-dropdown">
                <div class="search-empty">未找到匹配的设备或工单</div>
              </div>
            </div>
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
import {
  Odometer, Monitor, FolderOpened, User, SwitchButton, Fold, Expand,
  UserFilled, Clock, Menu, Goods, Calendar, AlarmClock, DataAnalysis, Search, Tickets
} from '@element-plus/icons-vue'
import { version } from '../../package.json'
import { getDevices } from '../api/devices'
import { getAllRecords } from '../api/maintenance'
import { getParts } from '../api/parts'
import { globalSearch, industryOf, reminderLevel } from '../utils/analytics'
const appVersion = version

const store = useUserStore()
const route = useRoute()
const router = useRouter()
const isCollapse = ref(false)
const currentRoute = computed(() => route.path)
const isMobile = ref(false)
const mobileOpen = ref(false)

// 全局搜索 + 逾期徽标（数据在布局层加载一次，路由切换时刷新徽标）
const allDevices = ref([])
const allRecords = ref([])
const searchKw = ref('')
const searchOpen = ref(false)
const searchResult = computed(() => globalSearch(allDevices.value, allRecords.value, searchKw.value, 6))
const overdueCount = computed(() =>
  allDevices.value.filter(d => reminderLevel(d.nextMaintenanceDate).level === 'overdue').length
)
const allParts = ref([])
const lowStockCount = computed(() =>
  allParts.value.filter(p => (Number(p.stock) || 0) <= (Number(p.safetyStock) || 0)).length
)

async function loadChromeData() {
  try { allDevices.value = await getDevices() } catch { allDevices.value = [] }
  try { allRecords.value = await getAllRecords() } catch { allRecords.value = [] }
  try { allParts.value = await getParts() } catch { allParts.value = [] }
}
function onSearchInput() { searchOpen.value = true }
function hideSearchSoon() { setTimeout(() => { searchOpen.value = false }, 120) }
function goDevice(id) {
  if (!id) return
  searchOpen.value = false
  searchKw.value = ''
  router.push(`/devices/${id}`)
}

function checkMobile() {
  isMobile.value = window.innerWidth < 768
}

function handleMenuSelect(index) {
  router.push(index)
  if (isMobile.value) mobileOpen.value = false
}

function handleLogout() {
  store.logout()
  router.push('/login')
}

onMounted(() => {
  checkMobile()
  window.addEventListener('resize', checkMobile)
  loadChromeData()
})
router.afterEach(() => loadChromeData())

onUnmounted(() => {
  window.removeEventListener('resize', checkMobile)
})
</script>

<style scoped>
.app-layout { height: 100vh; }
.app-layout > .el-container { height: 100%; }

.sidebar {
  background: #1c2733;
  display: flex; flex-direction: column;
  transition: width 0.3s; overflow: hidden;
}
.sidebar-header {
  padding: 18px 16px 14px;
  border-bottom: 1px solid rgba(255,255,255,0.08);
  display: flex; align-items: center; justify-content: center; gap: 10px;
}
.logo-icon { width: 30px; height: 30px; flex-shrink: 0; }
.logo-texts { display: flex; flex-direction: column; }
.logo-text { color: #fff; font-size: 16.5px; font-weight: 650; margin: 0; white-space: nowrap; letter-spacing: .5px; }
.logo-sub { color: #7e90a9; font-size: 10px; letter-spacing: 1.2px; text-transform: uppercase; margin-top: 2px; }
.el-menu { flex: 1; border-right: none; padding: 10px 10px 0; }
.el-menu :deep(.el-menu-item) { border-radius: 9px; margin-bottom: 4px; height: 44px; }
.el-menu :deep(.el-menu-item.is-active) { background: rgba(255,255,255,.12); }
.el-menu :deep(.el-menu-item:hover) { background: rgba(255,255,255,.07); }
.menu-badge { margin-left: auto; }
.menu-badge :deep(.el-badge__content) { border: none; }
.sidebar-footer {
  padding: 12px; border-top: 1px solid rgba(255,255,255,0.08);
  display: flex; align-items: center; justify-content: space-between;
}
.user-info { display: flex; align-items: center; color: #b8c4d4; font-size: 13px; gap: 6px; flex-wrap: wrap; }
.user-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 80px; }

.main-header {
  background: rgba(255,255,255,.92); backdrop-filter: blur(6px);
  border-bottom: 1px solid #e8edf3;
  display: flex; align-items: center; justify-content: space-between;
  padding: 0 18px; min-height: 54px;
}
.header-left { display: flex; align-items: center; gap: 8px; }
.header-right { display: flex; align-items: center; gap: 14px; }
.version-tag { font-size: 11px; color: #c0c4cc; letter-spacing: 0.5px; }
.page-title { font-size: 15.5px; font-weight: 600; color: #1f2d3d; }

.global-search { position: relative; width: 360px; max-width: 42vw; }
.global-search :deep(.el-input__wrapper) { border-radius: 10px; background: #f5f7fa; box-shadow: none; }
.global-search :deep(.el-input__wrapper.is-focus) { background: #fff; box-shadow: 0 0 0 1px #409eff inset; }
.search-dropdown {
  position: absolute; top: calc(100% + 8px); right: 0; width: 460px; max-width: 80vw;
  background: #fff; border: 1px solid #e8edf3; border-radius: 12px;
  box-shadow: 0 12px 32px rgba(31,45,61,.14); padding: 8px; z-index: 1200;
  max-height: 420px; overflow-y: auto;
}
.search-group { font-size: 11.5px; color: #a8abb2; padding: 6px 8px 4px; letter-spacing: .5px; }
.search-item {
  display: flex; align-items: center; gap: 8px; padding: 8px;
  border-radius: 8px; cursor: pointer; font-size: 13px;
}
.search-item:hover { background: #f0f6ff; }
.search-main { color: #303133; font-weight: 550; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.search-sub { color: #a8abb2; margin-left: auto; white-space: nowrap; font-size: 12px; }
.search-empty { padding: 16px; text-align: center; color: #a8abb2; font-size: 13px; }

.main-content { background: var(--bg); padding: 20px; overflow-y: auto; }

@media (max-width: 767px) {
  .sidebar-mobile {
    position: fixed; top: 0; left: 0; bottom: 0; z-index: 1000;
    width: 244px !important; transform: translateX(-100%);
    transition: transform 0.3s ease;
  }
  .sidebar-mobile.sidebar-open { transform: translateX(0); }
  .sidebar-backdrop {
    position: fixed; top: 0; left: 0; right: 0; bottom: 0;
    background: rgba(0,0,0,0.35); z-index: 999;
  }
  .main-content { padding: 12px; }
}
</style>
