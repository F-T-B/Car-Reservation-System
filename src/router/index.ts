import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import Login from '../Login.vue'
import CalendarPage from '../CalendarPage.vue'
import StaffDashboardPage from '../StaffDashboardPage.vue'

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
      name: 'staff',
      component: StaffDashboardPage,
      meta: { requiresAuth: true, role: 'staff' }
    }
  ]
})

router.beforeEach((to, _from, next) => {
  const authStore = useAuthStore()

  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    next('/')
    return
  }

  if (to.path === '/' && authStore.isAuthenticated) {
    next(authStore.isStaff ? '/staff' : '/calendar')
    return
  }

  if (to.meta.role && authStore.user?.role !== to.meta.role) {
    next(authStore.isStaff ? '/staff' : '/calendar')
    return
  }

  next()
})

export default router