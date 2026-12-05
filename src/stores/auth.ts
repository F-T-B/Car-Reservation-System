import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { useRouter } from 'vue-router'

export interface UserProfile {
  employeeId: string
  fullName: string
  department: string
  role: string
}

export const useAuthStore = defineStore('auth', () => {
  const router = useRouter()

  const token = ref<string | null>(localStorage.getItem('token') || sessionStorage.getItem('token'))
  const user = ref<UserProfile | null>(
    JSON.parse(localStorage.getItem('user') || sessionStorage.getItem('user') || 'null')
  )
  const isLoading = ref(false)
  const errorMessage = ref<string | null>(null)

  const isAuthenticated = computed(() => !!token.value)

  const login = async (employeeId: string, password: string, rememberMe: boolean) => {
    isLoading.value = true
    errorMessage.value = null

    try {
      await new Promise((resolve) => setTimeout(resolve, 600))

      if (employeeId !== '67160068' || password !== 'deadtrigger01') {
        throw new Error('รหัสพนักงานหรือรหัสผ่านไม่ถูกต้อง')
      }

      const mockToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.mocktoken67160068'
      const mockUser: UserProfile = {
        employeeId: '67160068',
        fullName: 'สมชาย ใจดี',
        department: 'กองบริหารการคลัง',
        role: 'เจ้าหน้าที่การเงิน'
      }

      token.value = mockToken
      user.value = mockUser

      const storage = rememberMe ? localStorage : sessionStorage
      storage.setItem('token', mockToken)
      storage.setItem('user', JSON.stringify(mockUser))

      return true
    } catch (error: any) {
      errorMessage.value = error.message || 'รหัสพนักงานหรือรหัสผ่านไม่ถูกต้อง'
      return false
    } finally {
      isLoading.value = false
    }
  }

  const logout = () => {
    token.value = null
    user.value = null
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    sessionStorage.removeItem('token')
    sessionStorage.removeItem('user')
    router.push('/')
  }

  return {
    token,
    user,
    isLoading,
    errorMessage,
    isAuthenticated,
    login,
    logout
  }
})