import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { useRouter } from 'vue-router'

// กำหนดโครงสร้างข้อมูลผู้ใช้งาน
export interface UserProfile {
  employeeId: string
  fullName: string
  department: string
  role: 'user' | 'admin' | 'driver'
}

export const useAuthStore = defineStore('auth', () => {
  const router = useRouter()

  // 1. State: ดึงค่าเริ่มต้นจาก localStorage หรือ sessionStorage
  const token = ref<string | null>(localStorage.getItem('token') || sessionStorage.getItem('token'))
  const user = ref<UserProfile | null>(
    JSON.parse(localStorage.getItem('user') || sessionStorage.getItem('user') || 'null')
  )
  const isLoading = ref(false)
  const errorMessage = ref<string | null>(null)

  // 2. Getters: เช็กสถานะว่าล็อกอินอยู่หรือไม่
  const isAuthenticated = computed(() => !!token.value)

  // 3. Actions: ฟังก์ชันเข้าสู่ระบบ
  const login = async (employeeId: string, password: string, rememberMe: boolean) => {
    isLoading.value = true
    errorMessage.value = null

    try {
      // จำลองการรอ API 0.8 วินาที (ลบออกเมื่อเชื่อมต่อ API จริง)
      await new Promise((resolve) => setTimeout(resolve, 800))

      // ตรวจสอบรหัสพนักงานและรหัสผ่าน
      if (employeeId !== '67160068' || password !== 'deadtrigger01') {
        throw new Error('รหัสพนักงานหรือรหัสผ่านไม่ถูกต้อง')
      }

      // จำลองข้อมูลที่ได้กลับมาจาก Backend
      const mockToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.mocktoken67160068'
      const mockUser: UserProfile = {
        employeeId: '67160068',
        fullName: 'นายสมชาย ใจดี',
        department: 'กองบริหารการคลัง',
        role: 'user'
      }

      // บันทึกค่าลง State
      token.value = mockToken
      user.value = mockUser

      // เลือกที่เก็บข้อมูลตามการติ๊ก "จดจำฉันไว้"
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

  // 4. Actions: ฟังก์ชันออกจากระบบ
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