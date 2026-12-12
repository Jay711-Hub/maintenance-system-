import { createRouter, createWebHashHistory } from 'vue-router'
import { getCurrentUser } from '../api/user'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/Login.vue'),
    meta: { title: '登录' }
  },
  {
    path: '/',
    component: () => import('../components/AppLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        name: 'Dashboard',
        component: () => import('../views/Dashboard.vue'),
        meta: { title: '仪表盘' }
      },
      {
        path: 'devices',
        name: 'DeviceList',
        component: () => import('../views/DeviceList.vue'),
        meta: { title: '设备台账' }
      },
      {
        path: 'devices/add',
        name: 'DeviceAdd',
        component: () => import('../views/DeviceForm.vue'),
        meta: { title: '添加设备', roles: ['admin', 'engineer'] }
      },
      {
        path: 'devices/:id/edit',
        name: 'DeviceEdit',
        component: () => import('../views/DeviceForm.vue'),
        meta: { title: '编辑设备', roles: ['admin', 'engineer'] }
      },
      {
        path: 'devices/:id',
        name: 'DeviceDetail',
        component: () => import('../views/DeviceDetail.vue'),
        meta: { title: '设备详情' }
      },
      {
        path: 'devices/:id/maintenance/add',
        name: 'MaintenanceAdd',
        component: () => import('../views/MaintenanceForm.vue'),
        meta: { title: '添加维保记录', roles: ['admin', 'engineer'] }
      },
      {
        path: 'devices/:id/maintenance/:recordId/edit',
        name: 'MaintenanceEdit',
        component: () => import('../views/MaintenanceForm.vue'),
        meta: { title: '编辑维保记录', roles: ['admin', 'engineer'] }
      },
      {
        path: 'history',
        name: 'History',
        component: () => import('../views/History.vue'),
        meta: { title: '维修履历' }
      },
      {
        path: 'spare-parts',
        name: 'SpareParts',
        component: () => import('../views/SpareParts.vue'),
        meta: { title: '备件管理' }
      },
      {
        path: 'annual-matrix',
        name: 'AnnualMatrix',
        component: () => import('../views/AnnualMatrix.vue'),
        meta: { title: '年度维保计划', roles: ['admin', 'engineer', 'viewer'] }
      },
      {
        path: 'reminders',
        name: 'Reminders',
        component: () => import('../views/Reminders.vue'),
        meta: { title: '到期提醒' }
      },
      {
        path: 'statistics',
        name: 'Statistics',
        component: () => import('../views/Statistics.vue'),
        meta: { title: '维保统计' }
      },
      {
        path: 'data',
        name: 'DataManager',
        component: () => import('../views/DataManager.vue'),
        meta: { title: '数据管理' }
      },
      {
        path: 'users',
        name: 'UserManager',
        component: () => import('../views/UserManager.vue'),
        meta: { title: '用户管理', roles: ['admin'] }
      },
      {
        path: 'logs',
        name: 'OperationLog',
        component: () => import('../views/OperationLog.vue'),
        meta: { title: '操作日志', roles: ['admin'] }
      }
    ]
  }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  document.title = (to.meta.title ? to.meta.title + ' - ' : '') + '设备维保管理平台'
  const user = getCurrentUser()

  if (to.matched.some(r => r.meta.requiresAuth) && !user) {
    next({ name: 'Login', query: { redirect: to.fullPath } })
    return
  }

  if (to.name === 'Login' && user) {
    next({ name: 'Dashboard' })
    return
  }

  const requiredRoles = to.meta.roles
  if (requiredRoles && user && !requiredRoles.includes(user.role)) {
    next({ name: 'Dashboard' })
    return
  }

  next()
})

export default router
