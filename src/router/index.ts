import { createRouter, createWebHistory } from 'vue-router'
import Login from '../Login.vue'
import CalendarPage from '../CalendarPage.vue'
import { useAuthStore } from '../stores/auth'
import MyBookingsModal from '../MyBookingsModal.vue'
const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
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
      meta: { requiresAuth: true }
    },
    {
  path: '/my-bookings',
  name: 'my-bookings',
  component: MyBookingsModal
  },
  ]
})

router.beforeEach((to) => {
  const authStore = useAuthStore()
  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    return '/'
  }
})

export default router