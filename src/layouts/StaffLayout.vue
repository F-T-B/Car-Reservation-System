<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  Check,
  AlertCircle,
  X,
  User,
  ChevronDown,
  Settings,
  LogOut
} from 'lucide-vue-next'
import { useAuthStore } from '../stores/auth'
import { useCalendarStore } from '../stores/calendar'
import { useStaffFleetStore } from '../stores/staffFleet'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const calendarStore = useCalendarStore()
const staffStore = useStaffFleetStore()

const showProfileMenu = ref(false)
const showAccountModal = ref(false)

const staffName = computed(() => authStore.user?.fullName || 'วิภาดา รักงาน')
const staffDept = computed(() => authStore.user?.department || 'งานบริหารทั่วไป (เจ้าหน้าที่จัดรถ)')

const accountForm = ref({
  fullName: '',
  department: '',
  phone: '081-234-5678'
})

const openAccountSettings = () => {
  showProfileMenu.value = false
  accountForm.value = {
    fullName: staffName.value,
    department: staffDept.value,
    phone: '081-234-5678'
  }
  showAccountModal.value = true
}

const saveAccountSettings = () => {
  if (!accountForm.value.fullName.trim()) {
    staffStore.pushNotification('ข้อมูลไม่ครบถ้วน', 'กรุณาระบุชื่อ-นามสกุลผู้ใช้งาน', 'warning')
    return
  }
  if (authStore.user) {
    authStore.user.fullName = accountForm.value.fullName.trim()
    authStore.user.department = accountForm.value.department.trim()
  }
  showAccountModal.value = false
  staffStore.pushNotification('บันทึกข้อมูลสำเร็จ', 'อัปเดตข้อมูลบัญชีผู้ใช้เรียบร้อยแล้ว', 'success')
}

const pendingBookingsCount = computed(
  () => calendarStore.bookings.filter((b) => b.status === 'รออนุมัติ').length
)

const pageHeadingText = computed(() => String(route.meta.title || 'แดชบอร์ดรถยนต์'))

const handleLogout = () => {
  showProfileMenu.value = false
  authStore.logout()
  router.push('/')
}
</script>

<template>
  <div class="staff-wrapper" @click="showProfileMenu = false">
    <!-- Floating Notification Stack -->
    <div class="notification-stack" aria-live="polite">
      <TransitionGroup name="notif-slide">
        <div
          v-for="item in staffStore.notifications"
          :key="item.id"
          class="toast-card"
          :class="item.type"
        >
          <div class="toast-icon-wrap">
            <Check v-if="item.type === 'success'" :size="15" :stroke-width="2.5" />
            <AlertCircle v-else-if="item.type === 'warning'" :size="15" :stroke-width="2.5" />
            <X v-else :size="15" :stroke-width="2.5" />
          </div>
          <div class="toast-content">
            <div class="toast-title">{{ item.title }}</div>
            <div class="toast-msg">{{ item.message }}</div>
          </div>
          <button
            type="button"
            class="toast-dismiss"
            @click="staffStore.removeNotification(item.id)"
          >
            <X :size="14" :stroke-width="2.2" />
          </button>
          <div class="toast-progress-track">
            <div class="toast-progress-bar"></div>
          </div>
        </div>
      </TransitionGroup>
    </div>

    <!-- Top Navbar -->
    <header class="staff-navbar">
      <RouterLink to="/staff/dashboard" class="brand-title gov-nav-btn">
        ระบบบริหารยานพาหนะ
      </RouterLink>

      <nav class="staff-nav-links">
        <RouterLink to="/staff/dashboard" class="nav-item gov-nav-btn" active-class="active">
          แดชบอร์ด
        </RouterLink>
        <RouterLink to="/staff/requests" class="nav-item gov-nav-btn" active-class="active">
          รายการคำขออนุมัติ
          <span v-if="pendingBookingsCount > 0" class="nav-count-badge">
            {{ pendingBookingsCount }}
          </span>
        </RouterLink>
        <RouterLink to="/staff/schedule" class="nav-item gov-nav-btn" active-class="active">
          ปฏิทินจัดสรร
        </RouterLink>
        <RouterLink to="/staff/vehicles" class="nav-item gov-nav-btn" active-class="active">
          จัดการรถยนต์
        </RouterLink>
        <RouterLink to="/staff/mileage" class="nav-item gov-nav-btn" active-class="active">
          ตรวจสอบเลขไมล์
        </RouterLink>
        <RouterLink to="/staff/trip-record" class="nav-item gov-nav-btn" active-class="active">
          บันทึกการเดินทาง
          <span v-if="staffStore.unrecordedTripOptions.length > 0" class="nav-count-badge">
            {{ staffStore.unrecordedTripOptions.length }}
          </span>
        </RouterLink>
        <RouterLink to="/staff/expenses" class="nav-item gov-nav-btn" active-class="active">
          รายการค่าใช้จ่าย
        </RouterLink>
        <RouterLink to="/staff/reports" class="nav-item gov-nav-btn" active-class="active">
          รายงาน
        </RouterLink>
        <span class="role-indicator-nav">เจ้าหน้าที่</span>
      </nav>
    </header>

    <!-- Mint Hero Banner + RouterView -->
    <section class="mint-hero-area">
      <div class="hero-inner">
        <div class="hero-top-row">
          <h1 class="hero-heading">{{ pageHeadingText }}</h1>

          <div class="profile-box" @click.stop>
            <button
              type="button"
              class="user-pill-btn gov-btn"
              :class="{ open: showProfileMenu }"
              @click="showProfileMenu = !showProfileMenu"
            >
              <span class="user-avatar-badge">
                <User :size="15" :stroke-width="2" />
              </span>
              <span>{{ staffName }}</span>
              <ChevronDown
                :size="15"
                :stroke-width="2.2"
                class="profile-chevron"
                :class="{ rotated: showProfileMenu }"
              />
            </button>

            <Transition name="profile-smooth">
              <div v-if="showProfileMenu" class="profile-dropdown">
                <div class="pd-header">
                  <div class="pd-avatar">
                    <User :size="18" :stroke-width="2" />
                  </div>
                  <div class="pd-info">
                    <div class="pd-name">{{ staffName }}</div>
                    <div class="pd-role">{{ staffDept }}</div>
                  </div>
                </div>
                <div class="pd-line"></div>
                <button type="button" class="pd-item gov-btn" @click="openAccountSettings">
                  <Settings :size="16" :stroke-width="2" />
                  <span>ตั้งค่าบัญชีผู้ใช้</span>
                </button>
                <button type="button" class="pd-logout gov-btn" @click="handleLogout">
                  <LogOut :size="16" :stroke-width="2" />
                  <span>ออกจากระบบ</span>
                </button>
              </div>
            </Transition>
          </div>
        </div>

        <RouterView />
      </div>
    </section>

    <!-- Modal ตั้งค่าบัญชีผู้ใช้ -->
    <div v-if="showAccountModal" class="modal-overlay" @click.self="showAccountModal = false">
      <div class="inspect-modal-card">
        <div class="modal-head">
          <div>
            <span class="modal-code">ข้อมูลผู้ใช้งานระบบ (เจ้าหน้าที่)</span>
            <h3>ตั้งค่าบัญชีผู้ใช้</h3>
          </div>
          <button type="button" class="btn-close-x gov-btn" @click="showAccountModal = false">
            <X :size="16" :stroke-width="2.2" />
          </button>
        </div>

        <div class="modal-body-info">
          <div class="form-row">
            <label>ชื่อ - นามสกุล</label>
            <input v-model="accountForm.fullName" type="text" class="gov-input-box" />
          </div>
          <div class="form-row">
            <label>หน่วยงาน / ตำแหน่ง</label>
            <input v-model="accountForm.department" type="text" class="gov-input-box" />
          </div>
          <div class="form-row">
            <label>เบอร์โทรศัพท์ติดต่อ</label>
            <input v-model="accountForm.phone" type="text" class="gov-input-box" />
          </div>
        </div>

        <div class="modal-footer-btns">
          <button type="button" class="btn-outline-green gov-btn" @click="showAccountModal = false">ยกเลิก</button>
          <button type="button" class="btn-solid-green gov-btn" @click="saveAccountSettings">บันทึกข้อมูล</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style>
.gov-btn {
  position: relative;
  transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.24s ease, background-color 0.22s ease, border-color 0.22s ease, color 0.22s ease;
}
.gov-btn:hover:not(:disabled) { transform: translateY(-1.5px); }
.gov-btn:active:not(:disabled) { transform: translateY(0.5px) scale(0.975); }

.gov-nav-btn {
  position: relative;
  text-decoration: none;
  transition: color 0.22s ease;
}
.gov-nav-btn::after {
  content: '';
  position: absolute;
  left: 0.4rem;
  right: 0.4rem;
  bottom: -2px;
  height: 2px;
  background-color: #a7f3d0;
  border-radius: 2px;
  transform: scaleX(0);
  transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1);
}
.gov-nav-btn:hover::after,
.gov-nav-btn.active::after { transform: scaleX(1); }

.notification-stack {
  position: fixed;
  top: 58px;
  right: 22px;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  width: 360px;
  max-width: calc(100vw - 32px);
  pointer-events: none;
}
.toast-card {
  pointer-events: auto;
  position: relative;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.97);
  border-radius: 14px;
  padding: 0.85rem 1rem 0.95rem;
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  border: 1px solid #d7e9e1;
  box-shadow: 0 18px 36px -10px rgba(15, 61, 46, 0.2);
}
.toast-card.success { border-left: 4px solid #0e6f50; }
.toast-card.warning { border-left: 4px solid #d97706; border-color: #fde68a; }
.toast-icon-wrap { width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.toast-card.success .toast-icon-wrap { background-color: #dcfce7; color: #0e6f50; }
.toast-card.warning .toast-icon-wrap { background-color: #fef3c7; color: #b45309; }
.toast-content { flex: 1; }
.toast-title { font-size: 0.85rem; font-weight: 700; color: #111827; }
.toast-msg { font-size: 0.76rem; color: #4b5563; margin-top: 0.18rem; }
.toast-dismiss { background: transparent; border: none; color: #9ca3af; cursor: pointer; display: inline-flex; align-items: center; }
.toast-progress-track { position: absolute; left: 0; right: 0; bottom: 0; height: 3px; }
.toast-progress-bar { height: 100%; width: 100%; transform-origin: left; animation: toast-countdown 4.2s linear forwards; }
.toast-card.success .toast-progress-bar { background-color: #0e6f50; }
.toast-card.warning .toast-progress-bar { background-color: #d97706; }
@keyframes toast-countdown { from { transform: scaleX(1); } to { transform: scaleX(0); } }
.notif-slide-enter-active { transition: all 0.32s cubic-bezier(0.22, 1, 0.36, 1); }
.notif-slide-leave-active { transition: all 0.22s ease; }
.notif-slide-enter-from { opacity: 0; transform: translateX(36px) scale(0.95); }
.notif-slide-leave-to { opacity: 0; transform: translateX(28px) scale(0.95); }

.staff-wrapper { min-height: 100vh; background-color: #f3f7f6; font-family: 'Prompt', 'Sarabun', sans-serif; color: #1f2937; }
.staff-navbar { background-color: #0f3d2e; color: #ffffff; height: 44px; padding: 0 1.5rem; display: flex; align-items: center; justify-content: space-between; font-size: 0.8rem; }
.brand-title { font-weight: 600; color: #ffffff; cursor: pointer; white-space: nowrap; }
.staff-nav-links { display: flex; align-items: center; gap: 0.85rem; }
.nav-item { color: #d1e7dd; font-size: 0.78rem; padding: 0.25rem 0.4rem; display: inline-flex; align-items: center; gap: 0.35rem; white-space: nowrap; }
.nav-item:hover, .nav-item.active { color: #ffffff; }
.nav-count-badge { background-color: #ef4444; color: #ffffff; font-size: 0.66rem; font-weight: 700; padding: 0.04rem 0.4rem; border-radius: 999px; }
.role-indicator-nav { background-color: rgba(255, 255, 255, 0.14); color: #a7f3d0; padding: 0.2rem 0.7rem; border-radius: 999px; font-size: 0.74rem; font-weight: 600; }

.mint-hero-area { background: linear-gradient(180deg, #cdebe3 0%, #e4f3ef 230px, #f3f7f6 230px); padding: 1.65rem 2rem 3rem; }
.hero-inner { max-width: 1180px; margin: 0 auto; }
.hero-top-row { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1.35rem; gap: 1rem; }
.hero-heading { margin: 0; font-size: 1.75rem; font-weight: 700; color: #0d3b32; }

.profile-box { position: relative; }
.user-pill-btn { background-color: #ffffff; border: 1px solid #e2ece7; border-radius: 999px; padding: 0.38rem 0.95rem 0.38rem 0.45rem; font-size: 0.84rem; font-weight: 600; font-family: inherit; color: #1f2937; display: inline-flex; align-items: center; gap: 0.5rem; cursor: pointer; box-shadow: 0 3px 10px rgba(15, 61, 46, 0.08); }
.user-pill-btn:hover, .user-pill-btn.open { border-color: #0e6f50; }
.user-avatar-badge { width: 26px; height: 26px; border-radius: 50%; background-color: #dcfce7; color: #0e6f50; display: inline-flex; align-items: center; justify-content: center; }
.profile-chevron { color: #6b7280; transition: transform 0.25s ease; }
.profile-chevron.rotated { transform: rotate(180deg); color: #0e6f50; }
.profile-dropdown { position: absolute; top: calc(100% + 8px); right: 0; width: 250px; background-color: #ffffff; border-radius: 14px; border: 1px solid #dce9e3; box-shadow: 0 18px 36px -8px rgba(15, 61, 46, 0.2); padding: 0.55rem; z-index: 95; }
.pd-header { display: flex; align-items: center; gap: 0.65rem; padding: 0.45rem 0.55rem; }
.pd-avatar { width: 36px; height: 36px; border-radius: 50%; background-color: #dcfce7; color: #0e6f50; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.pd-name { font-size: 0.84rem; font-weight: 700; color: #111827; }
.pd-role { font-size: 0.72rem; color: #6b7280; }
.pd-line { height: 1px; background-color: #eef2f0; margin: 0.4rem 0; }
.pd-item { width: 100%; background: transparent; border: none; border-radius: 9px; padding: 0.52rem 0.65rem; display: flex; align-items: center; gap: 0.6rem; color: #1f2937; font-size: 0.8rem; font-weight: 600; font-family: inherit; cursor: pointer; margin-bottom: 0.2rem; }
.pd-item:hover { background-color: #f0faf6; color: #0e6f50; }
.pd-logout { width: 100%; background: transparent; border: none; border-radius: 9px; padding: 0.52rem 0.65rem; display: flex; align-items: center; gap: 0.6rem; color: #dc2626; font-size: 0.8rem; font-weight: 600; font-family: inherit; cursor: pointer; }
.pd-logout:hover { background-color: #fef2f2; }

.profile-smooth-enter-active { transition: all 0.22s cubic-bezier(0.22, 1, 0.36, 1); }
.profile-smooth-leave-active { transition: all 0.16s ease; }
.profile-smooth-enter-from,
.profile-smooth-leave-to { opacity: 0; transform: translateY(-6px) scale(0.97); }

/* Shared Card, Table & Form Components */
.white-sheet-card { background-color: #ffffff; border-radius: 16px; padding: 1.45rem 1.85rem; box-shadow: 0 6px 24px rgba(15, 61, 46, 0.05); border: 1px solid #e6efec; }
.sheet-section-title { margin: 0 0 1rem; font-size: 1rem; font-weight: 700; color: #0d3b32; }
.empty-state-box { text-align: center; padding: 2.5rem 1rem; color: #6b7280; font-size: 0.88rem; display: flex; align-items: center; justify-content: center; gap: 0.45rem; }
.table-scroll { overflow-x: auto; }
.clean-gov-table { width: 100%; border-collapse: collapse; font-size: 0.86rem; }
.clean-gov-table thead th { text-align: left; padding: 0.8rem 1rem; color: #6b7280; font-weight: 500; border-bottom: 1px solid #eef2f3; }
.clean-gov-table tbody td { padding: 0.95rem 1rem; border-bottom: 1px solid #f3f5f6; color: #1f2937; }
.selectable-row { cursor: pointer; }
.selectable-row:hover { background-color: #f8fcfa; }
.row-selected { background-color: #eef8f4 !important; }
.text-center { text-align: center !important; }
.font-semibold { font-weight: 600; color: #111827; }
.font-medium { font-weight: 500; color: #111827; }

.status-chip { display: inline-block; font-size: 0.75rem; font-weight: 600; padding: 0.22rem 0.78rem; border-radius: 999px; }
.chip-free { background-color: #e6f6ef; color: #147a55; }
.chip-busy { background-color: #fde8e8; color: #c81e1e; }
.chip-warn { background-color: #fef3c7; color: #b45309; }

.gov-input-box { height: 40px; border: 1px solid #d1d5db; border-radius: 9px; padding: 0 0.9rem; font-size: 0.85rem; font-family: inherit; color: #111827; background-color: #ffffff; box-sizing: border-box; }
.gov-input-box:focus { outline: none; border-color: #0e6f50; box-shadow: 0 0 0 3px rgba(14, 111, 80, 0.12); }
.readonly-mint-box { background-color: #e6f4ee; border-color: #cde6dc; color: #0d3b32; font-weight: 600; }

.below-sheet-actions { margin-top: 1.25rem; display: flex; flex-wrap: wrap; gap: 0.75rem; }
.btn-solid-green { background: linear-gradient(135deg, #16795f 0%, #0e5c47 100%); color: #ffffff; border: none; border-radius: 9px; padding: 0.62rem 1.4rem; font-size: 0.85rem; font-weight: 600; font-family: inherit; cursor: pointer; box-shadow: 0 4px 14px rgba(14, 111, 80, 0.25); display: inline-flex; align-items: center; gap: 0.45rem; }
.btn-outline-green { background-color: #ffffff; color: #0e6f50; border: 1px solid #6ab39b; border-radius: 9px; padding: 0.62rem 1.35rem; font-size: 0.85rem; font-weight: 600; font-family: inherit; cursor: pointer; display: inline-flex; align-items: center; gap: 0.45rem; }
.btn-outline-green:hover { background-color: #f0faf6; border-color: #0e6f50; }
.btn-outline-detail { background-color: #ffffff; color: #0e6f50; border: 1.5px solid #0e6f50; border-radius: 8px; padding: 0.35rem 0.95rem; font-size: 0.78rem; font-weight: 600; font-family: inherit; cursor: pointer; display: inline-flex; align-items: center; gap: 0.35rem; }
.btn-outline-detail:hover { background-color: #0e6f50; color: #ffffff; }
.btn-reject { background-color: #ffffff; color: #dc2626; border: 1px solid #fecaca; border-radius: 8px; padding: 0.5rem 1rem; font-size: 0.82rem; font-weight: 600; font-family: inherit; cursor: pointer; display: inline-flex; align-items: center; gap: 0.4rem; }
.btn-approve { background: linear-gradient(135deg, #137a58 0%, #0b5a40 100%); color: #ffffff; border: none; border-radius: 8px; padding: 0.5rem 1.2rem; font-size: 0.82rem; font-weight: 600; font-family: inherit; cursor: pointer; display: inline-flex; align-items: center; gap: 0.4rem; }

.modal-overlay { position: fixed; inset: 0; background-color: rgba(15, 23, 42, 0.48); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 120; padding: 1rem; }
.inspect-modal-card { background-color: #ffffff; width: 100%; max-width: 480px; border-radius: 16px; padding: 1.4rem 1.6rem; box-shadow: 0 24px 48px rgba(0, 0, 0, 0.2); }
.modal-head { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1rem; }
.modal-code { font-size: 0.76rem; font-weight: 700; color: #0e6f50; }
.modal-head h3 { margin: 0.15rem 0 0; font-size: 1.15rem; color: #111827; }
.btn-close-x { background-color: #f3f4f6; border: none; width: 34px; height: 34px; border-radius: 50%; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; color: #4b5563; }
.modal-body-info { display: flex; flex-direction: column; gap: 0.65rem; font-size: 0.84rem; }
.form-row { display: flex; flex-direction: column; gap: 0.3rem; }
.form-row label { font-size: 0.78rem; font-weight: 600; color: #374151; }
.modal-footer-btns { display: flex; justify-content: flex-end; gap: 0.65rem; margin-top: 1.25rem; }
</style>