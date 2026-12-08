import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import Login from '../employee/Login.vue'
import CalendarPage from '../employee/CalendarPage.vue'
import StaffLayout from '../layouts/StaffLayout.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'login',
      component: Login
    },
    {
      path: '/calendar',
      name: 'calendar',
      component: CalendarPage,
      meta: { requiresAuth: true, role: 'requester' }
    },
    {
      path: '/staff',
      component: StaffLayout,
      redirect: '/staff/dashboard',
      meta: { requiresAuth: true, role: 'staff' },
      children: [
        {
          path: 'dashboard',
          name: 'staff-dashboard',
          component: () => import('../staff/StaffDashboardHome.vue'),
          meta: { title: 'แดชบอร์ดรถยนต์' }
        },
        {
          path: 'requests',
          name: 'staff-requests',
          component: () => import('../staff/StaffRequestsPage.vue'),
          meta: { title: 'จัดการคำขอใช้รถ' }
        },
        {
          path: 'schedule',
          name: 'staff-schedule',
          component: () => import('../staff/StaffSchedulePage.vue'),
          meta: { title: 'ปฏิทินจัดสรรรถ' }
        },
        {
          path: 'vehicles',
          name: 'staff-vehicles',
          component: () => import('../staff/StaffVehiclesPage.vue'),
          meta: { title: 'จัดการรถยนต์' }
        },
        {
          path: 'mileage',
          name: 'staff-mileage',
          component: () => import('../staff/StaffMileagePage.vue'),
          meta: { title: 'ตรวจสอบเลขไมล์' }
        },
        {
          path: 'trip-record',
          name: 'staff-trip-record',
          component: () => import('../staff/StaffTripRecordPage.vue'),
          meta: { title: 'บันทึกการเดินทางและค่าใช้จ่าย' }
        },
        {
          path: 'expenses',
          name: 'staff-expenses',
          component: () => import('../staff/StaffExpensesPage.vue'),
          meta: { title: 'รายการค่าใช้จ่ายจากการเดินทาง' }
        },
        {
          path: 'reports',
          name: 'staff-reports',
          component: () => import('../staff/StaffReportsPage.vue'),
          meta: { title: 'รายงานค่าใช้จ่าย' }
        }
      ]
    }
  ]
})

router.beforeEach((to) => {
  const authStore = useAuthStore()

  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    return '/'
  }

  if (to.path === '/' && authStore.isAuthenticated) {
    return authStore.isStaff ? '/staff/dashboard' : '/calendar'
  }

  if (to.meta.role && authStore.user?.role !== to.meta.role) {
    return authStore.isStaff ? '/staff/dashboard' : '/calendar'
  }

  return true
})

export default router