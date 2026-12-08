import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export type UserRole = 'requester' | 'staff'

export interface UserAccount {
  username: string
  password?: string
  fullName: string
  department: string
  role: UserRole
  roleLabel: string
}

const STORAGE_KEY = 'gov_vehicle_auth_user_v2'

export const MOCK_ACCOUNTS: UserAccount[] = [
  {
    username: '67160068',
    password: 'deadtrigger01',
    fullName: 'สมชาย ใจดี',
    department: 'คนทั่วไป (ผู้ขอจองเช่ารถ)',
    role: 'requester',
    roleLabel: 'ผู้ขอจองเช่ารถ'
  },
  {
    username: 'staff01',
    password: 'staff1234',
    fullName: 'วิภาดา รักงาน',
    department: 'งานบริหารทั่วไป (เจ้าหน้าที่จัดรถ)',
    role: 'staff',
    roleLabel: 'เจ้าหน้าที่'
  }
]

export const useAuthStore = defineStore('auth', () => {
  const savedRaw = localStorage.getItem(STORAGE_KEY)
  const user = ref<UserAccount | null>(savedRaw ? JSON.parse(savedRaw) : null)

  const isAuthenticated = computed(() => !!user.value)
  const isStaff = computed(() => user.value?.role === 'staff')
  const isRequester = computed(() => user.value?.role === 'requester')

  const login = (usernameInput: string, passwordInput: string) => {
    const cleanUser = usernameInput.trim()
    const found = MOCK_ACCOUNTS.find(
      (acc) => acc.username === cleanUser && acc.password === passwordInput
    )

    if (!found) {
      return {
        success: false,
        message: 'รหัสผู้ใช้งานหรือรหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง'
      }
    }

    const sessionUser: UserAccount = {
      username: found.username,
      fullName: found.fullName,
      department: found.department,
      role: found.role,
      roleLabel: found.roleLabel
    }

    user.value = sessionUser
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessionUser))

    return {
      success: true,
      user: sessionUser
    }
  }

  const logout = () => {
    user.value = null
    localStorage.removeItem(STORAGE_KEY)
  }

  return {
    user,
    isAuthenticated,
    isStaff,
    isRequester,
    login,
    logout
  }
})