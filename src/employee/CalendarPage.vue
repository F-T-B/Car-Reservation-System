<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import {
  Check,
  AlertCircle,
  X,
  User,
  ChevronDown,
  Settings,
  LogOut,
  Plus,
  ArrowLeft,
  Maximize2,
  Minimize2,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Clock,
  MapPin,
  ArrowRight,
  Landmark,
  Pencil,
  AlertTriangle
} from 'lucide-vue-next'
import { useAuthStore } from '../stores/auth.ts'
import { useCalendarStore, getLocalIsoDate, type BookingItem } from '../stores/calendar.ts'
import BookingModal from './BookingModal.vue'

const router = useRouter()
const authStore = useAuthStore()
const calendarStore = useCalendarStore()

const currentUserName = computed(() => authStore.user?.fullName || 'สมชาย ใจดี')
const currentUserDept = computed(() => authStore.user?.department || 'คนทั่วไป')

const activeTab = ref<'calendar' | 'history' | 'manual'>('calendar')
const viewMode = ref<'month' | 'week' | 'day'>('month')
const showBookingModal = ref(false)

// ==========================================
// ระบบ Floating Notification (มุมขวาบน)
// ==========================================
interface ToastNotification {
  id: number
  type: 'success' | 'warning' | 'error'
  title: string
  message: string
}

const notifications = ref<ToastNotification[]>([])
let notifSeed = 1

const pushNotification = (
  title: string,
  message: string,
  type: 'success' | 'warning' | 'error' = 'success'
) => {
  const id = notifSeed++
  notifications.value.push({ id, type, title, message })
  setTimeout(() => {
    removeNotification(id)
  }, 4200)
}

const removeNotification = (id: number) => {
  notifications.value = notifications.value.filter((n) => n.id !== id)
}

const maxEventsPerCell = ref(3)
const showLimitDropdown = ref(false)
const isCalendarExpanded = ref(false)

// ==========================================
// 1. ระบบซิงก์วันเวลาเรียลไทม์ (Real-Time Clock & Date)
// ==========================================
const realTodayStr = computed(() => calendarStore.todayStr)
const driverStatusDate = ref(getLocalIsoDate(0))

let realtimeTimer: ReturnType<typeof setInterval> | null = null

onMounted(() => {
  calendarStore.refreshRealtimeDate()
  driverStatusDate.value = calendarStore.todayStr

  realtimeTimer = setInterval(() => {
    const prevToday = calendarStore.todayStr
    calendarStore.refreshRealtimeDate()
    if (calendarStore.todayStr !== prevToday && driverStatusDate.value === prevToday) {
      driverStatusDate.value = calendarStore.todayStr
    }
  }, 30000)
})

onUnmounted(() => {
  if (realtimeTimer) clearInterval(realtimeTimer)
})

const unavailableDrivers = computed(() => [
  {
    date: realTodayStr.value,
    readyRatio: '6/7 พร้อม',
    badgeText: 'ลาป่วย +1',
    drivers: [
      {
        name: 'นายวิชัย ขับดี',
        reason: 'ลาป่วย',
        note: `ลาป่วย 1 วัน (${calendarStore.formatThaiShortDate(realTodayStr.value)})`
      }
    ]
  }
])

const currentDriverSummary = computed(() => {
  return (
    unavailableDrivers.value.find((d) => d.date === driverStatusDate.value) || {
      date: driverStatusDate.value,
      readyRatio: '7/7 พร้อม',
      badgeText: 'พร้อมปฏิบัติงานทุกนาย',
      drivers: []
    }
  )
})

const formatShortDayMonth = (dateStr: string) => {
  const shortMonths = [
    'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
    'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'
  ]
  const parts = dateStr.split('-').map(Number)
  return `${parts[2]} ${shortMonths[parts[1] - 1]}`
}

const tomorrowDateStr = computed(() => {
  const parts = realTodayStr.value.split('-').map(Number)
  const dt = new Date(parts[0], parts[1] - 1, parts[2] + 1)
  const y = dt.getFullYear()
  const m = String(dt.getMonth() + 1).padStart(2, '0')
  const d = String(dt.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
})

const tomorrowBookings = computed(() => {
  return calendarStore.getBookingsByDate(tomorrowDateStr.value)
})

// ==========================================
// 2. เมนูโปรไฟล์ Dropdown + ตั้งค่าบัญชีผู้ใช้
// ==========================================
const showProfileMenu = ref(false)
const showProfileSettingsModal = ref(false)
const profileForm = ref({
  fullName: '',
  department: ''
})

const openProfileSettings = () => {
  showProfileMenu.value = false
  profileForm.value = {
    fullName: currentUserName.value,
    department: currentUserDept.value
  }
  showProfileSettingsModal.value = true
}

const saveProfileSettings = () => {
  const newName = profileForm.value.fullName.trim()
  const newDept = profileForm.value.department.trim()
  if (!newName) return

  if (authStore.user) {
    authStore.user.fullName = newName
    authStore.user.department = newDept || 'คนทั่วไป (ผู้ขอจองเช่ารถ)'
  }
  showProfileSettingsModal.value = false
  pushNotification('บันทึกข้อมูลสำเร็จ', 'อัปเดตการตั้งค่าบัญชีผู้ใช้งานเรียบร้อยแล้ว', 'success')
}

const handleLogout = () => {
  showProfileMenu.value = false
  if (typeof (authStore as any).logout === 'function') {
    ;(authStore as any).logout()
  }
  router.push('/')
}

// ==========================================
// 3. ควบคุมเดือน/ปี บนปฏิทินตามเวลาจริง
// ==========================================
const nowInit = new Date()
const currentYear = ref(nowInit.getFullYear())
const currentMonth = ref(nowInit.getMonth())

const thaiMonths = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
]
const thaiWeekdays = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.']

const currentMonthLabel = computed(() => {
  return `${thaiMonths[currentMonth.value]} ${currentYear.value + 543}`
})

const prevMonth = () => {
  if (currentMonth.value === 0) {
    currentMonth.value = 11
    currentYear.value -= 1
  } else {
    currentMonth.value -= 1
  }
}

const nextMonth = () => {
  if (currentMonth.value === 11) {
    currentMonth.value = 0
    currentYear.value += 1
  } else {
    currentMonth.value += 1
  }
}

const goToday = () => {
  const d = new Date()
  currentYear.value = d.getFullYear()
  currentMonth.value = d.getMonth()
  calendarStore.refreshRealtimeDate()
  calendarStore.setSelectedDate(calendarStore.todayStr)
}

interface CalendarCell {
  day: number | null
  dateStr: string
}

const calendarCells = computed<CalendarCell[]>(() => {
  const firstDayOfWeek = new Date(currentYear.value, currentMonth.value, 1).getDay()
  const daysInMonth = new Date(currentYear.value, currentMonth.value + 1, 0).getDate()
  const cells: CalendarCell[] = []

  for (let i = 0; i < firstDayOfWeek; i++) {
    cells.push({ day: null, dateStr: '' })
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const mm = String(currentMonth.value + 1).padStart(2, '0')
    const dd = String(d).padStart(2, '0')
    cells.push({
      day: d,
      dateStr: `${currentYear.value}-${mm}-${dd}`
    })
  }

  while (cells.length % 7 !== 0) {
    cells.push({ day: null, dateStr: '' })
  }

  return cells
})

const selectedDayBookings = computed(() => {
  return calendarStore.getBookingsByDate(calendarStore.selectedDate)
})

const handleSelectDate = (dateStr: string) => {
  if (!dateStr) return
  calendarStore.setSelectedDate(dateStr)
}

const handleBookingSubmitted = () => {
  showBookingModal.value = false
  activeTab.value = 'calendar'
  const parts = calendarStore.selectedDate.split('-').map(Number)
  if (parts.length === 3) {
    currentYear.value = parts[0]
    currentMonth.value = parts[1] - 1
  }
  pushNotification(
    'ส่งคำขอจองรถยนต์สำเร็จ',
    `บันทึกคำขอเดินทางวันที่ ${calendarStore.formatThaiShortDate(calendarStore.selectedDate)} เข้าสู่ระบบแล้ว`,
    'success'
  )
}

// ==========================================
// 4. ตัวกรอง, Frame รายละเอียด / แก้ไข และยืนยันการยกเลิก
// ==========================================
const statusFilter = ref<'ทั้งหมด' | 'รออนุมัติ' | 'อนุมัติแล้ว' | 'ไม่อนุมัติ' | 'ยกเลิก'>('ทั้งหมด')
const filterDateFrom = ref(getLocalIsoDate(-30))
const filterDateTo = ref(getLocalIsoDate(60))
const searchBookingQuery = ref('')

const filteredHistoryBookings = computed(() => {
  return calendarStore.bookings.filter((b) => {
    if (statusFilter.value !== 'ทั้งหมด' && b.status !== statusFilter.value) return false
    if (filterDateFrom.value && b.date < filterDateFrom.value) return false
    if (filterDateTo.value && b.date > filterDateTo.value) return false

    const q = searchBookingQuery.value.trim().toLowerCase()
    if (q) {
      const matchId = b.id.toLowerCase().includes(q)
      const matchOrigin = (b.origin || '').toLowerCase().includes(q)
      const matchDest = b.destination.toLowerCase().includes(q)
      if (!matchId && !matchOrigin && !matchDest) return false
    }
    return true
  })
})

const activeDetailBooking = ref<BookingItem | null>(null)
const isEditingBooking = ref(false)
const confirmCancelTarget = ref<BookingItem | null>(null)

const editForm = ref({
  date: '',
  startTime: '',
  endTime: '',
  origin: '',
  destination: '',
  purpose: '',
  passengersText: ''
})

const openDetailDrawer = (item: BookingItem) => {
  activeDetailBooking.value = item
  isEditingBooking.value = false
  confirmCancelTarget.value = null
}

const closeDetailDrawer = () => {
  activeDetailBooking.value = null
  isEditingBooking.value = false
  confirmCancelTarget.value = null
}

const startEditDrawer = () => {
  if (!activeDetailBooking.value) return
  const b = activeDetailBooking.value
  editForm.value = {
    date: b.date,
    startTime: b.startTime,
    endTime: b.endTime,
    origin: b.origin || '',
    destination: b.destination,
    purpose: b.purpose,
    passengersText: b.passengers.join('\n')
  }
  isEditingBooking.value = true
}

const saveEditedBooking = () => {
  if (!activeDetailBooking.value) return
  const targetId = activeDetailBooking.value.id

  const passengerLines = editForm.value.passengersText
    .split('\n')
    .map((line) => line.replace(/^[•\-*]\s*/, '').trim())
    .filter(Boolean)

  const res = calendarStore.updateBooking(targetId, {
    date: editForm.value.date,
    startTime: editForm.value.startTime,
    endTime: editForm.value.endTime,
    origin: editForm.value.origin.trim(),
    destination: editForm.value.destination.trim(),
    purpose: editForm.value.purpose.trim(),
    passengers: passengerLines
  })

  if (!res.success) {
    pushNotification('ไม่สามารถบันทึกการแก้ไขได้', res.message || 'กรุณาตรวจสอบข้อมูลอีกครั้ง', 'error')
    return
  }

  isEditingBooking.value = false
  activeDetailBooking.value = null

  pushNotification('บันทึกการแก้ไขสำเร็จ', `อัปเดตรายละเอียดคำขอ ${targetId} เรียบร้อยแล้ว`, 'success')
}

const requestCancelBooking = (item: BookingItem) => {
  confirmCancelTarget.value = item
}

const confirmCancelBooking = () => {
  if (!confirmCancelTarget.value) return
  const targetId = confirmCancelTarget.value.id
  calendarStore.cancelBooking(targetId)

  confirmCancelTarget.value = null
  activeDetailBooking.value = null
  isEditingBooking.value = false

  pushNotification('ยกเลิกคำขอเรียบร้อย', `รายการคำขอเลขที่ ${targetId} ถูกยกเลิกออกจากระบบแล้ว`, 'warning')
}

const getStatusBadgeClass = (status: string) => {
  if (status === 'อนุมัติแล้ว') return 'st-approved'
  if (status === 'รออนุมัติ') return 'st-pending'
  if (status === 'ไม่อนุมัติ') return 'st-rejected'
  return 'st-cancelled'
}
</script>

<template>
  <div class="page-wrapper" @click="showProfileMenu = false; showLimitDropdown = false">
    <!-- Floating Notification Stack (มุมขวาบน) -->
    <div class="notification-stack" aria-live="polite">
      <TransitionGroup name="notif-slide">
        <div
          v-for="item in notifications"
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
            aria-label="ปิดการแจ้งเตือน"
            @click="removeNotification(item.id)"
          >
            <X :size="14" :stroke-width="2.2" />
          </button>

          <div class="toast-progress-track">
            <div class="toast-progress-bar"></div>
          </div>
        </div>
      </TransitionGroup>
    </div>

    <!-- Top Dark Green Navbar -->
    <header class="top-navbar">
      <div class="nav-brand gov-nav-btn" @click="showBookingModal = false; activeTab = 'calendar'">
        ระบบบริหารยานพาหนะ
      </div>

      <nav class="nav-links">
        <button
          type="button"
          class="nav-link-item gov-nav-btn"
          :class="{ active: activeTab === 'calendar' && !showBookingModal }"
          @click="showBookingModal = false; activeTab = 'calendar'"
        >
          แดชบอร์ด
        </button>
        <button
          type="button"
          class="nav-link-item gov-nav-btn"
          :class="{ active: showBookingModal }"
          @click="showBookingModal = true"
        >
          จองรถยนต์
        </button>
        <button
          type="button"
          class="nav-link-item gov-nav-btn"
          :class="{ active: activeTab === 'history' && !showBookingModal }"
          @click="showBookingModal = false; activeTab = 'history'"
        >
          ติดตามคำขอของฉัน
        </button>
      </nav>
    </header>

    <!-- หน้าฟอร์มจองรถยนต์ส่วนกลาง -->
    <BookingModal
      v-if="showBookingModal"
      :initial-date="calendarStore.selectedDate"
      @close="showBookingModal = false"
      @submitted="handleBookingSubmitted"
      @notify="pushNotification"
    />

    <!-- หน้าเนื้อหาหลัก -->
    <main v-else class="main-container">
      <!-- แถบโปรไฟล์ด้านบนขวา + Smooth Dropdown -->
      <div class="top-user-bar">
        <div class="profile-dropdown-wrapper" @click.stop>
          <button
            type="button"
            class="login-user-pill gov-btn"
            :class="{ open: showProfileMenu }"
            @click="showProfileMenu = !showProfileMenu"
          >
            <span class="login-user-badge">
              <User :size="15" :stroke-width="2" />
            </span>
            <span>{{ currentUserName }}</span>
            <ChevronDown
              :size="15"
              :stroke-width="2.2"
              class="profile-chevron"
              :class="{ rotated: showProfileMenu }"
            />
          </button>

          <Transition name="profile-smooth">
            <div v-if="showProfileMenu" class="profile-menu-card">
              <div class="profile-menu-head">
                <div class="pm-avatar">
                  <User :size="18" :stroke-width="2" />
                </div>
                <div class="pm-info">
                  <div class="pm-name">{{ currentUserName }}</div>
                  <div class="pm-dept">{{ currentUserDept }}</div>
                </div>
              </div>

              <div class="pm-divider"></div>

              <button type="button" class="pm-action-btn gov-btn" @click="openProfileSettings">
                <Settings :size="16" :stroke-width="2" />
                <span>ตั้งค่าบัญชีผู้ใช้</span>
              </button>

              <button type="button" class="pm-action-btn logout gov-btn" @click="handleLogout">
                <LogOut :size="16" :stroke-width="2" />
                <span>ออกจากระบบ</span>
              </button>
            </div>
          </Transition>
        </div>
      </div>

      <!-- แบนเนอร์ส่วนหัวสีเขียวมิ้นต์ -->
      <section class="header-card">
        <div class="header-top-row">
          <div>
            <h1 class="page-title">
              {{
                activeTab === 'history'
                  ? 'สถานะคำขอ / ทะเบียนประวัติการจอง'
                  : 'ระบบจองรถ / ปฏิทินการใช้รถ'
              }}
            </h1>
            <p class="page-subtitle">ดูรายการตามวัน เวลา และกำหนดการที่เกี่ยวข้อง</p>
          </div>

          <div class="header-actions">
            <button type="button" class="btn-primary-green gov-btn" @click="showBookingModal = true">
              <Plus :size="16" :stroke-width="2.4" />
              <span>จองรถยนต์</span>
            </button>
            <button
              v-if="activeTab !== 'calendar'"
              type="button"
              class="btn-outline-white gov-btn"
              @click="activeTab = 'calendar'"
            >
              <ArrowLeft :size="15" :stroke-width="2.2" />
              <span>ย้อนกลับ</span>
            </button>
          </div>
        </div>

        <div class="sub-tabs">
          <button
            type="button"
            class="sub-tab-btn gov-btn"
            :class="{ active: activeTab === 'calendar' }"
            @click="activeTab = 'calendar'"
          >
            ปฏิทินการใช้รถพยาบาล
          </button>
          <button
            type="button"
            class="sub-tab-btn gov-btn"
            :class="{ active: activeTab === 'history' }"
            @click="activeTab = 'history'"
          >
            ทะเบียนประวัติการจอง
          </button>
          <button
            type="button"
            class="sub-tab-btn gov-btn"
            :class="{ active: activeTab === 'manual' }"
            @click="activeTab = 'manual'"
          >
            คู่มือ
          </button>
        </div>
      </section>

      <!-- ==================================================== -->
      <!-- แท็บ 1: ปฏิทินเรียลไทม์ + แถบด้านข้างขวา                -->
      <!-- ==================================================== -->
      <section
        v-if="activeTab === 'calendar'"
        class="calendar-content-grid"
        :class="{ expanded: isCalendarExpanded }"
      >
        <div class="calendar-card">
          <div class="cal-card-top-bar">
            <div class="cal-title-with-live">
              <h2 class="cal-card-title">ปฏิทินการขอใช้รถยนต์</h2>
              <span class="live-date-badge" title="อิงตามวันที่ปัจจุบันจากระบบ">
                <span class="live-dot"></span> วันนี้ {{ calendarStore.formatThaiShortDate(realTodayStr) }}
              </span>
            </div>

            <div class="cal-card-controls" @click.stop>
              <span class="control-label">การแสดงผล</span>
              <div class="limit-dropdown-wrap">
                <button
                  type="button"
                  class="control-pill-btn gov-btn"
                  @click="showLimitDropdown = !showLimitDropdown"
                >
                  <span>{{ maxEventsPerCell }} รายการ</span>
                  <ChevronDown
                    :size="14"
                    :stroke-width="2.2"
                    class="small-chevron"
                    :class="{ rotated: showLimitDropdown }"
                  />
                </button>
                <Transition name="dropdown-pop">
                  <div v-if="showLimitDropdown" class="limit-menu">
                    <button
                      v-for="num in [2, 3, 5, 10]"
                      :key="num"
                      type="button"
                      class="limit-opt"
                      :class="{ active: maxEventsPerCell === num }"
                      @click="maxEventsPerCell = num; showLimitDropdown = false"
                    >
                      {{ num }} รายการ
                    </button>
                  </div>
                </Transition>
              </div>

              <button
                type="button"
                class="control-pill-btn gov-btn"
                @click="isCalendarExpanded = !isCalendarExpanded"
              >
                <Minimize2 v-if="isCalendarExpanded" :size="14" :stroke-width="2" />
                <Maximize2 v-else :size="14" :stroke-width="2" />
                <span>{{ isCalendarExpanded ? 'ย่อขนาดปกติ' : 'ขยายเต็มจอ' }}</span>
              </button>
            </div>
          </div>

          <div class="calendar-toolbar">
            <div class="nav-btn-group">
              <button type="button" class="tool-btn gov-btn" @click="prevMonth">
                <ChevronLeft :size="15" :stroke-width="2.2" />
              </button>
              <button type="button" class="tool-btn gov-btn" @click="nextMonth">
                <ChevronRight :size="15" :stroke-width="2.2" />
              </button>
              <button type="button" class="tool-btn today-btn gov-btn" @click="goToday">วันนี้</button>
            </div>

            <h2 class="month-heading">{{ currentMonthLabel }}</h2>

            <div class="view-btn-group">
              <button
                type="button"
                class="view-btn gov-btn"
                :class="{ active: viewMode === 'month' }"
                @click="viewMode = 'month'"
              >
                เดือน
              </button>
              <button
                type="button"
                class="view-btn gov-btn"
                :class="{ active: viewMode === 'week' }"
                @click="viewMode = 'week'"
              >
                สัปดาห์
              </button>
              <button
                type="button"
                class="view-btn gov-btn"
                :class="{ active: viewMode === 'day' }"
                @click="viewMode = 'day'"
              >
                วัน
              </button>
            </div>
          </div>

          <div class="calendar-grid">
            <div v-for="dayName in thaiWeekdays" :key="dayName" class="weekday-header">
              {{ dayName }}
            </div>

            <div
              v-for="(cell, index) in calendarCells"
              :key="index"
              class="day-cell"
              :class="{
                empty: !cell.day,
                selected: cell.dateStr === calendarStore.selectedDate,
                'is-real-today': cell.dateStr === realTodayStr
              }"
              @click="handleSelectDate(cell.dateStr)"
            >
              <div v-if="cell.day" class="day-number-row">
                <span v-if="cell.dateStr === realTodayStr" class="today-tag-mini">วันนี้</span>
                <span
                  class="day-number"
                  :class="{
                    active: cell.dateStr === calendarStore.selectedDate,
                    'today-circle': cell.dateStr === realTodayStr
                  }"
                >
                  {{ cell.day }}
                </span>
              </div>

              <div v-if="cell.day" class="cell-events">
                <div
                  v-for="ev in calendarStore.getBookingsByDate(cell.dateStr).slice(0, maxEventsPerCell)"
                  :key="ev.id"
                  class="event-chip"
                  :title="`${ev.startTime} - ${ev.endTime} น. | ${ev.origin} → ${ev.destination}`"
                >
                  <div class="event-chip-time">{{ ev.startTime }} - {{ ev.endTime }} น.</div>
                  <div class="event-chip-dest">{{ ev.origin }} → {{ ev.destination }}</div>
                </div>

                <div
                  v-if="calendarStore.getBookingsByDate(cell.dateStr).length > maxEventsPerCell"
                  class="more-events-label"
                >
                  + อีก {{ calendarStore.getBookingsByDate(cell.dateStr).length - maxEventsPerCell }} รายการ
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- แถบด้านข้างขวา -->
        <aside v-if="!isCalendarExpanded" class="right-sidebar-stack">
          <div class="side-card-box">
            <div class="dash-driver-top">
              <div>
                <h3 class="side-card-heading">พขร. ไม่พร้อมปฏิบัติงาน</h3>
                <div class="side-sub-date">
                  {{ calendarStore.formatThaiShortDate(driverStatusDate) }}
                </div>
              </div>

              <div class="dash-driver-right">
                <span class="ready-pill-green">{{ currentDriverSummary.readyRatio }}</span>
              </div>
            </div>

            <div class="dash-driver-bottom">
              <span class="leave-pill-green">{{ currentDriverSummary.badgeText }}</span>
              <span class="short-date-right">{{ formatShortDayMonth(driverStatusDate) }}</span>
            </div>

            <div v-if="currentDriverSummary.drivers.length > 0" class="driver-leave-detail">
              <div v-for="drv in currentDriverSummary.drivers" :key="drv.name">
                <strong>{{ drv.name }}</strong> — <span>{{ drv.note }}</span>
              </div>
            </div>
          </div>

          <div class="side-card-box">
            <div class="side-card-header-row">
              <h3 class="side-card-heading with-icon">
                <span class="mini-mint-icon">
                  <Calendar :size="15" :stroke-width="2" />
                </span>
                <span>รายการวันที่ {{ calendarStore.formatThaiShortDate(calendarStore.selectedDate) }}</span>
              </h3>
            </div>

            <div v-if="selectedDayBookings.length === 0" class="empty-day-box">
              ไม่มีรายการขอใช้รถในวันที่เลือก
            </div>

            <div v-else class="booking-list">
              <div v-for="item in selectedDayBookings" :key="item.id" class="booking-item-card">
                <div class="booking-item-top">
                  <span class="time-badge">
                    <Clock :size="13" :stroke-width="2.2" />
                    <span>{{ item.startTime }} - {{ item.endTime }} น.</span>
                  </span>
                  <span class="status-badge-pill" :class="getStatusBadgeClass(item.status)">
                    <span class="dot"></span> {{ item.status }}
                  </span>
                </div>

                <div class="booking-dest">
                  <MapPin :size="14" :stroke-width="2.2" class="inline-green-icon" />
                  <span>{{ item.origin }}</span>
                  <ArrowRight :size="13" :stroke-width="2.4" class="route-arrow-icon" />
                  <span>{{ item.destination }}</span>
                </div>
                <div class="booking-meta">ผู้ขอใช้: {{ item.requesterName }} ({{ item.requesterDepartment }})</div>
                <div class="booking-meta">วัตถุประสงค์: {{ item.purpose }}</div>
                <div v-if="item.carPlate" class="booking-meta">
                  รถยนต์: {{ item.carPlate }} • พขร. {{ item.driverName }}
                </div>
              </div>
            </div>
          </div>

          <div class="side-card-box">
            <div class="side-card-header-row">
              <h3 class="side-card-heading with-icon">
                <span class="mini-mint-icon">
                  <Calendar :size="15" :stroke-width="2" />
                </span>
                <span>การใช้รถพรุ่งนี้</span>
              </h3>
              <span class="tomorrow-date-pill">
                {{ calendarStore.formatThaiShortDate(tomorrowDateStr) }}
              </span>
            </div>

            <div v-if="tomorrowBookings.length === 0" class="dash-empty-center">
              ไม่มีรายการ
            </div>

            <div v-else class="booking-list">
              <div v-for="item in tomorrowBookings" :key="item.id" class="booking-item-card">
                <div class="booking-item-top">
                  <span class="time-badge">
                    <Clock :size="13" :stroke-width="2.2" />
                    <span>{{ item.startTime }} - {{ item.endTime }} น.</span>
                  </span>
                  <span class="status-badge-pill" :class="getStatusBadgeClass(item.status)">
                    <span class="dot"></span> {{ item.status }}
                  </span>
                </div>
                <div class="booking-dest">
                  <MapPin :size="14" :stroke-width="2.2" class="inline-green-icon" />
                  <span>{{ item.origin }}</span>
                  <ArrowRight :size="13" :stroke-width="2.4" class="route-arrow-icon" />
                  <span>{{ item.destination }}</span>
                </div>
                <div class="booking-meta">{{ item.purpose }}</div>
              </div>
            </div>
          </div>
        </aside>
      </section>

      <!-- ==================================================== -->
      <!-- แท็บ 2: ทะเบียนประวัติการจอง / สถานะคำขอ              -->
      <!-- ==================================================== -->
      <section v-else-if="activeTab === 'history'" class="status-page-wrapper">
        <div class="status-filter-pills">
          <button
            v-for="st in (['ทั้งหมด', 'รออนุมัติ', 'อนุมัติแล้ว', 'ไม่อนุมัติ', 'ยกเลิก'] as const)"
            :key="st"
            type="button"
            class="filter-pill-btn gov-btn"
            :class="{ active: statusFilter === st }"
            @click="statusFilter = st"
          >
            {{ st }}
          </button>
        </div>

        <div class="filter-box-card">
          <div class="filter-inputs-grid">
            <div>
              <label class="f-label">ตั้งแต่วันที่</label>
              <input v-model="filterDateFrom" type="date" class="f-input" />
            </div>

            <div>
              <label class="f-label">ถึงวันที่</label>
              <input v-model="filterDateTo" type="date" class="f-input" />
            </div>

            <div>
              <label class="f-label">ค้นหาเลขที่คำขอหรือจุดหมาย</label>
              <input
                v-model="searchBookingQuery"
                type="text"
                class="f-input"
                placeholder="พิมพ์เลขที่คำขอ (เช่น BK-001) หรือชื่อสถานที่..."
              />
            </div>
          </div>
        </div>

        <div class="status-table-card">
          <div v-if="filteredHistoryBookings.length === 0" class="empty-day-box">
            ไม่พบรายการคำขอตามเงื่อนไขที่เลือก
          </div>

          <div v-else class="table-responsive">
            <table class="status-table">
              <thead>
                <tr>
                  <th>เลขที่คำขอ</th>
                  <th>วันเดินทาง</th>
                  <th>เส้นทาง (เริ่มต้น → จุดหมาย)</th>
                  <th>ผู้โดยสาร</th>
                  <th>สถานะ</th>
                  <th class="text-center">การดำเนินการ</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="b in filteredHistoryBookings" :key="b.id">
                  <td class="bk-id-cell">{{ b.id }}</td>
                  <td>{{ calendarStore.formatThaiShortDate(b.date) }}</td>
                  <td class="bk-dest-cell">
                    <div class="route-cell-main">
                      <span class="origin-tag">{{ b.origin || 'สำนักงาน' }}</span>
                      <ArrowRight :size="13" :stroke-width="2.3" class="route-arrow-icon" />
                      <span class="dest-tag">{{ b.destination }}</span>
                    </div>
                    <div v-if="b.distance" class="route-dist-sub">ระยะทางประมาณ {{ b.distance }}</div>
                  </td>
                  <td>{{ b.passengers.length }} คน</td>
                  <td>
                    <span class="status-badge-pill" :class="getStatusBadgeClass(b.status)">
                      <span class="dot"></span> {{ b.status }}
                    </span>
                  </td>
                  <td class="text-center">
                    <button
                      type="button"
                      class="btn-view-detail gov-btn"
                      @click="openDetailDrawer(b)"
                    >
                      ดูรายละเอียด
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <!-- ==================================================== -->
      <!-- แท็บ 3: คู่มือ                                       -->
      <!-- ==================================================== -->
      <section v-else-if="activeTab === 'manual'" class="manual-formal-wrapper">
        <div class="manual-doc-header">
          <div class="doc-emblem">
            <Landmark :size="26" :stroke-width="1.9" />
          </div>
          <div>
            <span class="doc-ref-tag">ระเบียบปฏิบัติงานยานพาหนะ • งานบริหารทั่วไป</span>
            <h2 class="doc-main-title">คู่มือและหลักเกณฑ์การขอใช้รถยนต์ส่วนกลาง</h2>
            <p class="doc-subtitle">
              แนวทางปฏิบัติสำหรับบุคลากรในการยื่นคำขออนุมัติใช้ยานพาหนะเพื่อปฏิบัติราชการนอกสถานที่
            </p>
          </div>
        </div>

        <div class="manual-grid-2col">
          <div class="manual-section-card">
            <div class="sec-title-bar">
              <span class="sec-num">หมวดที่ 1</span>
              <h3>หลักเกณฑ์และเงื่อนไขการขอใช้รถยนต์ส่วนกลาง</h3>
            </div>
            <ul class="formal-list">
              <li>
                <strong>วัตถุประสงค์การใช้งาน:</strong> อนุญาตให้ใช้เฉพาะการเดินทางไปปฏิบัติราชการ การประชุม สัมมนา ตรวจราชการ หรือติดต่อประสานงานตามคำสั่งหรือภารกิจของหน่วยงานเท่านั้น
              </li>
              <li>
                <strong>ระยะเวลาการยื่นคำขอ:</strong>
                <ul>
                  <li>การเดินทางภายในเขตอำเภอเมือง / พื้นที่ใกล้เคียง: ยื่นคำขอล่วงหน้าอย่างน้อย <strong>1 วันทำการ</strong></li>
                  <li>การเดินทางต่างอำเภอ หรือต่างจังหวัด: ยื่นคำขอล่วงหน้าอย่างน้อย <strong>3 วันทำการ</strong></li>
                </ul>
              </li>
              <li>
                <strong>การตรวจสอบความซ้ำซ้อน:</strong> ระบบจะตรวจสอบช่วงเวลาการจองโดยอัตโนมัติ หากช่วงเวลาทับซ้อนกับรายการที่ขอใช้ไว้ก่อนหน้า ผู้ขอใช้ต้องปรับเปลี่ยนช่วงเวลาหรือประสานงานเจ้าหน้าที่จัดรถโดยตรง
              </li>
            </ul>
          </div>

          <div class="manual-section-card">
            <div class="sec-title-bar">
              <span class="sec-num">หมวดที่ 2</span>
              <h3>ขั้นตอนการยื่นคำขอและติดตามสถานะ</h3>
            </div>
            <ol class="formal-step-list">
              <li>
                <strong>ตรวจสอบตารางว่างบนปฏิทิน:</strong> เข้าสู่หน้า <em>"ปฏิทินการใช้รถพยาบาล"</em> เลือกวันที่ต้องการเดินทาง และตรวจสอบช่วงเวลาที่ยังไม่มีรายการจอง
              </li>
              <li>
                <strong>บันทึกแบบฟอร์มคำขอจองรถ:</strong> กดปุ่ม <strong>+ จองรถยนต์</strong> ระบุวันที่เดินทาง เวลาออก-เวลากลับ จุดเริ่มต้น และปักหมุดสถานที่ปลายทางบนแผนที่เพื่อคำนวณระยะทาง
              </li>
              <li>
                <strong>ตรวจสอบผลการอนุมัติก่อนเดินทาง:</strong> ผู้ขอใช้สามารถตรวจสอบสถานะคำขอ ชื่อพนักงานขับรถ และทะเบียนรถได้ที่แท็บ <strong>ทะเบียนประวัติการจอง</strong>
              </li>
            </ol>
          </div>
        </div>
      </section>
    </main>

    <!-- MODAL ตั้งค่าบัญชีผู้ใช้ -->
    <Transition name="drawer-fade">
      <div
        v-if="showProfileSettingsModal"
        class="settings-modal-mask"
        @click.self="showProfileSettingsModal = false"
      >
        <div class="settings-modal-card">
          <div class="settings-modal-top">
            <h3 class="settings-title-with-icon">
              <span class="mini-mint-icon">
                <Settings :size="16" :stroke-width="2" />
              </span>
              <span>ตั้งค่าบัญชีผู้ใช้</span>
            </h3>
            <button type="button" class="drawer-close-btn gov-btn" @click="showProfileSettingsModal = false">
              <X :size="18" :stroke-width="2.1" />
            </button>
          </div>

          <div class="edit-field-group">
            <label class="edit-label">ชื่อ-นามสกุลผู้ใช้งาน</label>
            <input v-model="profileForm.fullName" type="text" class="edit-input" />
          </div>

          <div class="edit-field-group">
            <label class="edit-label">กอง / ฝ่าย / หน่วยงาน</label>
            <input v-model="profileForm.department" type="text" class="edit-input" />
          </div>

          <div class="settings-modal-footer">
            <button
              type="button"
              class="btn-cancel-req gov-btn"
              @click="showProfileSettingsModal = false"
            >
              ยกเลิก
            </button>
            <button type="button" class="btn-save-edit gov-btn" @click="saveProfileSettings">
              <Check :size="15" :stroke-width="2.4" />
              <span>บันทึกการตั้งค่า</span>
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- DRAWER: Frame รายละเอียดคำขอ & Frame แก้ไขคำขอ -->
    <Transition name="drawer-fade">
      <div
        v-if="activeDetailBooking"
        class="drawer-backdrop"
        @click.self="closeDetailDrawer"
      >
        <div class="drawer-panel">
          <template v-if="!isEditingBooking">
            <div class="drawer-header">
              <div class="drawer-header-left">
                <div class="drawer-bk-id">{{ activeDetailBooking.id }}</div>
                <h2 class="drawer-title">
                  {{ activeDetailBooking.destination }}
                </h2>
                <div class="drawer-status-row">
                  <span
                    class="status-badge-pill"
                    :class="getStatusBadgeClass(activeDetailBooking.status)"
                  >
                    <span class="dot"></span> {{ activeDetailBooking.status }}
                  </span>
                </div>
              </div>
              <button
                type="button"
                class="drawer-close-square gov-btn"
                aria-label="ปิดรายละเอียด"
                @click="closeDetailDrawer"
              >
                <X :size="20" :stroke-width="2" />
              </button>
            </div>

            <div class="drawer-body">
              <div class="drawer-date-heading">
                {{ calendarStore.formatThaiShortDate(activeDetailBooking.date) }}
              </div>

              <div class="detail-spec-table">
                <div class="spec-row">
                  <span class="spec-label">เวลา</span>
                  <span class="spec-val">
                    {{ activeDetailBooking.startTime }} - {{ activeDetailBooking.endTime }} น.
                  </span>
                </div>

                <div class="spec-row">
                  <span class="spec-label">สถานที่</span>
                  <span class="spec-val">{{ activeDetailBooking.destination }}</span>
                </div>

                <div class="spec-row">
                  <span class="spec-label">ผู้โดยสาร</span>
                  <div class="spec-val">
                    <div>{{ activeDetailBooking.passengers.length }} คน</div>
                    <ul v-if="activeDetailBooking.passengers.length > 0" class="passenger-bullets">
                      <li v-for="(p, i) in activeDetailBooking.passengers" :key="i">{{ p }}</li>
                    </ul>
                  </div>
                </div>

                <div class="spec-row">
                  <span class="spec-label">วัตถุประสงค์</span>
                  <span class="spec-val">{{ activeDetailBooking.purpose }}</span>
                </div>

                <div class="spec-row">
                  <span class="spec-label">รถที่จัดสรร</span>
                  <span class="spec-val">{{ activeDetailBooking.carPlate || '-' }}</span>
                </div>

                <div class="spec-row">
                  <span class="spec-label">พนักงานขับ</span>
                  <span class="spec-val">{{ activeDetailBooking.driverName || '-' }}</span>
                </div>
              </div>

              <div class="progress-section">
                <div class="progress-title">ความคืบหน้า</div>

                <div class="timeline-list">
                  <div class="timeline-item done">
                    <div class="tl-dot green"></div>
                    <div class="tl-content">
                      <div class="tl-step-name">ส่งคำขอ</div>
                      <div class="tl-step-sub">{{ activeDetailBooking.submittedAt }}</div>
                    </div>
                  </div>

                  <div
                    v-if="
                      activeDetailBooking.status === 'อนุมัติแล้ว' ||
                      activeDetailBooking.status === 'ไม่อนุมัติ'
                    "
                    class="timeline-item"
                  >
                    <div
                      class="tl-dot"
                      :class="activeDetailBooking.status === 'อนุมัติแล้ว' ? 'green' : 'red'"
                    ></div>
                    <div class="tl-content">
                      <div class="tl-step-name">ผู้อนุมัติ</div>
                      <div class="tl-step-sub">{{ activeDetailBooking.status }}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- แถบด้านล่างของ Drawer -->
            <div
              v-if="activeDetailBooking.status === 'รออนุมัติ'"
              class="drawer-footer-actions"
            >
              <button
                type="button"
                class="btn-cancel-req danger-outline gov-btn"
                @click="requestCancelBooking(activeDetailBooking)"
              >
                ยกเลิกคำขอ
              </button>
              <button type="button" class="btn-edit-req gov-btn" @click="startEditDrawer">
                <Pencil :size="14" :stroke-width="2.1" />
                <span>แก้ไขคำขอ</span>
              </button>
            </div>
            <div v-else class="drawer-footer-note">
              <div class="footer-note-main">
                {{
                  activeDetailBooking.status === 'ยกเลิก'
                    ? 'เหตุผล: เปลี่ยนแผนการเดินทาง'
                    : `สถานะรายการ: ${activeDetailBooking.status}`
                }}
              </div>
              <div class="footer-note-sub">
                {{
                  activeDetailBooking.status === 'ยกเลิก'
                    ? `ยกเลิกเมื่อ ${activeDetailBooking.submittedAt}`
                    : `ยื่นคำขอเมื่อ ${activeDetailBooking.submittedAt}`
                }}
              </div>
            </div>
          </template>

          <template v-else>
            <div class="drawer-header">
              <div>
                <div class="drawer-bk-id">{{ activeDetailBooking.id }}</div>
                <h2 class="drawer-title">แก้ไขคำขอ</h2>
                <div class="drawer-sub-place">
                  {{ activeDetailBooking.destination }}
                </div>
              </div>
              <button
                type="button"
                class="drawer-close-square gov-btn"
                @click="isEditingBooking = false"
              >
                <X :size="20" :stroke-width="2" />
              </button>
            </div>

            <div class="drawer-body">
              <div class="edit-field-group">
                <label class="edit-label">วันที่เดินทาง</label>
                <input v-model="editForm.date" type="date" class="edit-input" />
              </div>

              <div class="edit-row-2">
                <div class="edit-field-group">
                  <label class="edit-label">เวลาออกเดินทาง</label>
                  <input v-model="editForm.startTime" type="time" class="edit-input" />
                </div>

                <div class="edit-field-group">
                  <label class="edit-label">เวลากลับ</label>
                  <input v-model="editForm.endTime" type="time" class="edit-input" />
                </div>
              </div>

              <div class="edit-field-group">
                <label class="edit-label">จุดเริ่มต้น</label>
                <input v-model="editForm.origin" type="text" class="edit-input" />
              </div>

              <div class="edit-field-group">
                <label class="edit-label">จุดหมายปลายทาง</label>
                <input v-model="editForm.destination" type="text" class="edit-input" />
              </div>

              <div class="edit-row-2">
                <div>
                  <div class="edit-field-group">
                    <label class="edit-label">จำนวนผู้โดยสาร</label>
                    <input
                      :value="
                        editForm.passengersText
                          .split('\n')
                          .map((s) => s.trim())
                          .filter(Boolean).length
                      "
                      type="number"
                      readonly
                      class="edit-input readonly"
                    />
                  </div>

                  <div class="edit-field-group">
                    <label class="edit-label">วัตถุประสงค์</label>
                    <input v-model="editForm.purpose" type="text" class="edit-input" />
                  </div>
                </div>

                <div class="edit-field-group">
                  <label class="edit-label">ผู้โดยสาร (บรรทัดละ 1 คน)</label>
                  <textarea
                    v-model="editForm.passengersText"
                    rows="5"
                    class="edit-textarea"
                    placeholder="ระบุรายชื่อผู้โดยสาร..."
                  ></textarea>
                </div>
              </div>
            </div>

            <div class="drawer-footer-actions">
              <button
                type="button"
                class="btn-cancel-req gov-btn"
                @click="isEditingBooking = false"
              >
                ยกเลิก
              </button>
              <button type="button" class="btn-save-edit gov-btn" @click="saveEditedBooking">
                <Check :size="15" :stroke-width="2.4" />
                <span>บันทึกการแก้ไข</span>
              </button>
            </div>
          </template>
        </div>
      </div>
    </Transition>

    <!-- MODAL ยืนยันก่อนยกเลิกคำขอ -->
    <Transition name="confirm-pop">
      <div
        v-if="confirmCancelTarget"
        class="confirm-mask"
        @click.self="confirmCancelTarget = null"
      >
        <div class="confirm-dialog-card">
          <div class="confirm-icon-circle">
            <AlertTriangle :size="24" :stroke-width="2.1" />
          </div>
          <h3 class="confirm-title">ยืนยันการยกเลิกคำขอจองรถ</h3>
          <p class="confirm-desc">
            คุณต้องการยกเลิกรายการคำขอเลขที่ <strong>{{ confirmCancelTarget.id }}</strong> ใช่หรือไม่?
          </p>

          <div class="confirm-summary-box">
            <div class="cs-row">
              <span>วันเดินทาง:</span>
              <strong>{{ calendarStore.formatThaiShortDate(confirmCancelTarget.date) }} ({{ confirmCancelTarget.startTime }} - {{ confirmCancelTarget.endTime }} น.)</strong>
            </div>
            <div class="cs-row">
              <span>เส้นทาง:</span>
              <strong>{{ confirmCancelTarget.origin }} → {{ confirmCancelTarget.destination }}</strong>
            </div>
          </div>

          <div class="confirm-actions">
            <button
              type="button"
              class="btn-cancel-req gov-btn"
              @click="confirmCancelTarget = null"
            >
              ไม่ยกเลิก
            </button>
            <button
              type="button"
              class="btn-confirm-danger gov-btn"
              @click="confirmCancelBooking"
            >
              ยืนยันการยกเลิกคำขอ
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
/* ==================================================== */
/* Floating Notification Toast                          */
/* ==================================================== */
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
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-radius: 14px;
  padding: 0.85rem 1rem 0.95rem;
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  border: 1px solid #d7e9e1;
  box-shadow:
    0 18px 36px -10px rgba(15, 61, 46, 0.2),
    0 6px 14px -4px rgba(15, 61, 46, 0.08);
}

.toast-card.success { border-left: 4px solid #0e6f50; }
.toast-card.warning { border-left: 4px solid #d97706; border-color: #fde68a; }
.toast-card.error { border-left: 4px solid #dc2626; border-color: #fecaca; }

.toast-icon-wrap {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 1px;
}

.toast-card.success .toast-icon-wrap { background-color: #dcfce7; color: #0e6f50; }
.toast-card.warning .toast-icon-wrap { background-color: #fef3c7; color: #b45309; }
.toast-card.error .toast-icon-wrap { background-color: #fee2e2; color: #dc2626; }

.toast-content { flex: 1; min-width: 0; }
.toast-title { font-size: 0.85rem; font-weight: 700; color: #111827; line-height: 1.3; }
.toast-msg { font-size: 0.76rem; color: #4b5563; margin-top: 0.18rem; line-height: 1.4; }

.toast-dismiss {
  background: transparent;
  border: none;
  color: #9ca3af;
  cursor: pointer;
  padding: 0.2rem;
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.toast-dismiss:hover { background-color: #f3f4f6; color: #374151; }

.toast-progress-track {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 3px;
  background-color: rgba(0, 0, 0, 0.04);
}

.toast-progress-bar {
  height: 100%;
  width: 100%;
  transform-origin: left;
  animation: toast-countdown 4.2s linear forwards;
}

.toast-card.success .toast-progress-bar { background-color: #0e6f50; }
.toast-card.warning .toast-progress-bar { background-color: #d97706; }
.toast-card.error .toast-progress-bar { background-color: #dc2626; }

@keyframes toast-countdown {
  from { transform: scaleX(1); }
  to { transform: scaleX(0); }
}

.notif-slide-enter-active { transition: all 0.32s cubic-bezier(0.22, 1, 0.36, 1); }
.notif-slide-leave-active { transition: all 0.22s ease; }
.notif-slide-enter-from { opacity: 0; transform: translateX(36px) scale(0.95); }
.notif-slide-leave-to { opacity: 0; transform: translateX(28px) scale(0.95); }

/* ==================================================== */
/* Modal ยืนยันก่อนยกเลิกคำขอ                           */
/* ==================================================== */
.confirm-mask {
  position: fixed;
  inset: 0;
  background-color: rgba(15, 23, 42, 0.52);
  backdrop-filter: blur(5px);
  -webkit-backdrop-filter: blur(5px);
  z-index: 250;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}

.confirm-dialog-card {
  background-color: #ffffff;
  width: 100%;
  max-width: 420px;
  border-radius: 18px;
  padding: 1.5rem 1.6rem;
  text-align: center;
  border: 1px solid #fee2e2;
  box-shadow: 0 24px 48px -12px rgba(15, 23, 42, 0.28);
}

.confirm-icon-circle {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  background-color: #fef3c7;
  color: #b45309;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 0.85rem;
}

.confirm-title { margin: 0; font-size: 1.12rem; font-weight: 700; color: #111827; }
.confirm-desc { margin: 0.4rem 0 1rem; font-size: 0.84rem; color: #4b5563; line-height: 1.5; }

.confirm-summary-box {
  background-color: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 0.75rem 0.9rem;
  text-align: left;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  margin-bottom: 1.2rem;
}

.cs-row { font-size: 0.78rem; color: #4b5563; display: flex; flex-direction: column; }
.cs-row strong { color: #111827; font-weight: 600; }
.confirm-actions { display: flex; justify-content: center; gap: 0.65rem; }

.btn-confirm-danger {
  background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%);
  color: #ffffff;
  border: none;
  border-radius: 9px;
  padding: 0.55rem 1.25rem;
  font-size: 0.82rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(220, 38, 38, 0.26);
}

.confirm-pop-enter-active { transition: opacity 0.2s ease; }
.confirm-pop-leave-active { transition: opacity 0.16s ease; }
.confirm-pop-enter-from,
.confirm-pop-leave-to { opacity: 0; }
.confirm-pop-enter-active .confirm-dialog-card {
  animation: confirm-bounce-in 0.26s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

@keyframes confirm-bounce-in {
  from { opacity: 0; transform: translateY(10px) scale(0.95); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

/* ==================================================== */
/* Smooth Tactile Government Button System              */
/* ==================================================== */
.gov-btn {
  position: relative;
  transition:
    transform 0.24s cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 0.24s cubic-bezier(0.22, 1, 0.36, 1),
    background-color 0.22s ease,
    border-color 0.22s ease,
    color 0.22s ease;
  will-change: transform;
}

.gov-btn:hover:not(:disabled) { transform: translateY(-1.5px); }
.gov-btn:active:not(:disabled) { transform: translateY(0.5px) scale(0.975); transition-duration: 0.1s; }

.gov-nav-btn {
  position: relative;
  transition: color 0.22s ease, opacity 0.22s ease, transform 0.2s ease;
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
  transform-origin: center;
  transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1);
}

.gov-nav-btn:hover::after,
.gov-nav-btn.active::after { transform: scaleX(1); }

.page-wrapper {
  min-height: 100vh;
  background-color: #f3f7f5;
  font-family: 'Prompt', 'Sarabun', sans-serif;
  color: #1f2937;
}

.top-navbar {
  background-color: #0f3d2e;
  color: #ffffff;
  height: 44px;
  padding: 0 1.5rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.8rem;
}

.nav-brand { font-weight: 600; letter-spacing: 0.2px; cursor: pointer; }
.nav-links { display: flex; align-items: center; gap: 1.25rem; }

.nav-link-item {
  background: transparent;
  border: none;
  color: #d1e7dd;
  font-size: 0.78rem;
  font-family: inherit;
  cursor: pointer;
  padding: 0.25rem 0.4rem;
}

.nav-link-item:hover,
.nav-link-item.active { color: #ffffff; }

.main-container {
  max-width: 1260px;
  margin: 0 auto;
  padding: 0.9rem 1.5rem 2.5rem;
}

.top-user-bar { display: flex; justify-content: flex-end; margin-bottom: 0.65rem; }
.profile-dropdown-wrapper { position: relative; }

.login-user-pill {
  background-color: #ffffff;
  padding: 0.38rem 0.95rem 0.38rem 0.45rem;
  border-radius: 999px;
  font-size: 0.84rem;
  font-weight: 600;
  font-family: inherit;
  color: #1f2937;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  box-shadow: 0 3px 10px rgba(15, 61, 46, 0.08);
  border: 1px solid #e2ece7;
  cursor: pointer;
}

.login-user-pill:hover,
.login-user-pill.open { border-color: #0e6f50; box-shadow: 0 8px 18px rgba(14, 111, 80, 0.14); }

.login-user-badge {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background-color: #dcfce7;
  color: #0e6f50;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.profile-chevron {
  color: #6b7280;
  transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
}

.profile-chevron.rotated { transform: rotate(180deg); color: #0e6f50; }

.profile-menu-card {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  width: 248px;
  background-color: #ffffff;
  border: 1px solid #dce9e3;
  border-radius: 14px;
  box-shadow: 0 18px 36px -8px rgba(15, 61, 46, 0.2);
  padding: 0.55rem;
  z-index: 95;
  transform-origin: top right;
}

.profile-menu-head { display: flex; align-items: center; gap: 0.65rem; padding: 0.45rem 0.55rem; }

.pm-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background-color: #dcfce7;
  color: #0e6f50;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.pm-info { min-width: 0; }
.pm-name { font-size: 0.84rem; font-weight: 700; color: #111827; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pm-dept { font-size: 0.72rem; color: #6b7280; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pm-divider { height: 1px; background-color: #eef2f0; margin: 0.4rem 0; }

.pm-action-btn {
  width: 100%;
  background: transparent;
  border: none;
  border-radius: 9px;
  padding: 0.52rem 0.65rem;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-size: 0.8rem;
  font-weight: 600;
  font-family: inherit;
  color: #374151;
  cursor: pointer;
}

.pm-action-btn:hover { background-color: #eef7f3; color: #0e6f50; }
.pm-action-btn.logout { color: #dc2626; }
.pm-action-btn.logout:hover { background-color: #fef2f2; color: #b91c1c; }

.profile-smooth-enter-active { transition: all 0.22s cubic-bezier(0.22, 1, 0.36, 1); }
.profile-smooth-leave-active { transition: all 0.15s ease; }
.profile-smooth-enter-from,
.profile-smooth-leave-to { opacity: 0; transform: translateY(-8px) scale(0.95); }

.settings-modal-mask {
  position: fixed;
  inset: 0;
  background-color: rgba(15, 23, 42, 0.45);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 140;
  padding: 1rem;
}

.settings-modal-card {
  background-color: #ffffff;
  width: 100%;
  max-width: 420px;
  border-radius: 16px;
  padding: 1.35rem 1.5rem;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.18);
}

.settings-modal-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
.settings-title-with-icon { margin: 0; font-size: 1.05rem; color: #0f3d2e; display: inline-flex; align-items: center; gap: 0.55rem; }
.settings-modal-footer { display: flex; justify-content: flex-end; gap: 0.6rem; margin-top: 1.1rem; }

.header-card {
  background: linear-gradient(120deg, #d7ede3 0%, #e6f4ee 65%, #d9efe5 100%);
  border-radius: 14px;
  padding: 1.2rem 1.5rem;
  margin-bottom: 1.15rem;
}

.header-top-row { display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; margin-bottom: 0.95rem; }
.page-title { margin: 0; font-size: 1.35rem; font-weight: 700; color: #0f3d2e; }
.page-subtitle { margin: 0.2rem 0 0; font-size: 0.82rem; color: #4b6b5e; }
.header-actions { display: flex; gap: 0.5rem; }

.btn-primary-green {
  background: linear-gradient(135deg, #137a58 0%, #0b5a40 100%);
  color: #ffffff;
  border: none;
  border-radius: 8px;
  padding: 0.5rem 1.05rem;
  font-size: 0.82rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  box-shadow: 0 3px 10px rgba(14, 111, 80, 0.26);
}

.btn-outline-white {
  background-color: #ffffff;
  color: #374151;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  padding: 0.5rem 0.9rem;
  font-size: 0.82rem;
  font-weight: 500;
  font-family: inherit;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}

.btn-outline-white:hover { border-color: #0e6f50; color: #0e6f50; }

.sub-tabs { display: flex; flex-wrap: wrap; gap: 0.5rem; }

.sub-tab-btn {
  background-color: #ffffff;
  color: #1f2937;
  border: 1px solid #d8e6df;
  border-radius: 8px;
  padding: 0.42rem 0.95rem;
  font-size: 0.8rem;
  font-weight: 500;
  font-family: inherit;
  cursor: pointer;
}

.sub-tab-btn:hover:not(.active) { border-color: #0e6f50; color: #0e6f50; background-color: #f8fcf9; }
.sub-tab-btn.active { background-color: #0e6f50; color: #ffffff; border-color: #0e6f50; font-weight: 600; box-shadow: 0 4px 12px rgba(14, 111, 80, 0.24); }

.calendar-content-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 330px;
  gap: 1.25rem;
  align-items: start;
}

.calendar-content-grid.expanded { grid-template-columns: 1fr; }

.calendar-card {
  background-color: #ffffff;
  border-radius: 14px;
  padding: 1.25rem 1.35rem;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.04);
  border: 1px solid #e8f0ec;
}

.cal-card-top-bar { display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; margin-bottom: 1rem; flex-wrap: wrap; }
.cal-title-with-live { display: flex; align-items: center; gap: 0.65rem; }
.cal-card-title { margin: 0; font-size: 1.05rem; font-weight: 700; color: #111827; }

.live-date-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  background-color: #eef7f3;
  color: #147a55;
  border: 1px solid #cce3d9;
  font-size: 0.72rem;
  font-weight: 600;
  padding: 0.2rem 0.65rem;
  border-radius: 999px;
}

.live-dot { width: 7px; height: 7px; border-radius: 50%; background-color: #10b981; box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.2); }
.cal-card-controls { display: flex; align-items: center; gap: 0.55rem; }
.control-label { font-size: 0.78rem; color: #6b7280; }
.limit-dropdown-wrap { position: relative; }

.control-pill-btn {
  background-color: #f3f7f5;
  border: 1px solid #e2ece7;
  color: #147a55;
  border-radius: 8px;
  padding: 0.34rem 0.75rem;
  font-size: 0.78rem;
  font-weight: 600;
  font-family: inherit;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  cursor: pointer;
}

.control-pill-btn:hover { background-color: #e6f4ee; border-color: #b7dcd0; }
.small-chevron { transition: transform 0.22s ease; }
.small-chevron.rotated { transform: rotate(180deg); }

.dropdown-pop-enter-active { transition: all 0.2s cubic-bezier(0.22, 1, 0.36, 1); }
.dropdown-pop-leave-active { transition: all 0.14s ease; }
.dropdown-pop-enter-from,
.dropdown-pop-leave-to { opacity: 0; transform: translateY(-6px) scale(0.97); }

.limit-menu {
  position: absolute;
  top: calc(100% + 4px);
  right: 0;
  background-color: #ffffff;
  border: 1px solid #d1e3db;
  border-radius: 9px;
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.12);
  padding: 0.25rem;
  z-index: 40;
  min-width: 110px;
}

.limit-opt {
  width: 100%;
  background: transparent;
  border: none;
  text-align: left;
  padding: 0.35rem 0.65rem;
  font-size: 0.78rem;
  font-family: inherit;
  border-radius: 6px;
  cursor: pointer;
}

.limit-opt:hover,
.limit-opt.active { background-color: #e6f4ee; color: #147a55; font-weight: 700; }

.right-sidebar-stack { display: flex; flex-direction: column; gap: 0.95rem; }

.side-card-box {
  background-color: #ffffff;
  border-radius: 14px;
  padding: 1.15rem 1.25rem;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.04);
  border: 1px solid #e8f0ec;
}

.side-card-header-row { display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; margin-bottom: 0.75rem; }
.side-card-heading { margin: 0; font-size: 0.98rem; font-weight: 700; color: #111827; }
.side-card-heading.with-icon { display: inline-flex; align-items: center; gap: 0.5rem; }

.mini-mint-icon {
  width: 26px;
  height: 26px;
  border-radius: 7px;
  background-color: #dcfce7;
  color: #0e6f50;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.side-sub-date { font-size: 0.8rem; color: #6b7280; margin-top: 0.18rem; }
.dash-driver-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 0.5rem; margin-bottom: 0.95rem; }
.dash-driver-right { display: flex; flex-direction: column; align-items: flex-end; gap: 0.45rem; }

.ready-pill-green {
  background-color: #e6f4ee;
  color: #147a55;
  font-size: 0.74rem;
  font-weight: 700;
  padding: 0.2rem 0.75rem;
  border-radius: 999px;
  white-space: nowrap;
}

.dash-driver-bottom { display: flex; justify-content: space-between; align-items: center; }

.leave-pill-green {
  background-color: #e6f4ee;
  color: #147a55;
  font-size: 0.78rem;
  font-weight: 700;
  padding: 0.26rem 0.85rem;
  border-radius: 999px;
}

.short-date-right { font-size: 0.82rem; color: #6b7280; font-weight: 500; }
.driver-leave-detail { margin-top: 0.7rem; padding-top: 0.6rem; border-top: 1px dashed #e5e7eb; font-size: 0.75rem; color: #4b5563; }

.tomorrow-date-pill {
  background-color: #e6f4ee;
  color: #147a55;
  font-size: 0.74rem;
  font-weight: 700;
  padding: 0.2rem 0.7rem;
  border-radius: 999px;
  white-space: nowrap;
}

.dash-empty-center { text-align: center; color: #6b7280; font-size: 0.84rem; padding: 1.15rem 0 0.45rem; }

.calendar-toolbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.9rem; gap: 0.5rem; }
.nav-btn-group,
.view-btn-group { display: flex; gap: 0.3rem; }

.tool-btn {
  background-color: #f3f7f5;
  border: 1px solid #e2ece7;
  border-radius: 7px;
  padding: 0.28rem 0.55rem;
  font-size: 0.82rem;
  font-family: inherit;
  cursor: pointer;
  color: #4b5563;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.tool-btn:hover { background-color: #e6f4ee; color: #0e6f50; border-color: #b7dcd0; }
.today-btn { background-color: #f3f7f5; color: #0e6f50; font-weight: 600; font-size: 0.78rem; padding: 0.28rem 0.7rem; }
.month-heading { margin: 0; font-size: 1.2rem; font-weight: 700; color: #1f2937; }

.view-btn {
  background-color: #f3f7f5;
  border: none;
  border-radius: 7px;
  padding: 0.32rem 0.75rem;
  font-size: 0.78rem;
  font-family: inherit;
  cursor: pointer;
  color: #4b5563;
}

.view-btn:hover:not(.active) { background-color: #e6f4ee; color: #0e6f50; }
.view-btn.active { background-color: #0e6f50; color: #ffffff; font-weight: 600; box-shadow: 0 3px 10px rgba(14, 111, 80, 0.24); }

.calendar-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  border-top: 1px solid #e5ece9;
  border-left: 1px solid #e5ece9;
  border-radius: 10px;
  overflow: hidden;
}

.weekday-header {
  background-color: #f1f8f5;
  color: #147a55;
  font-weight: 700;
  font-size: 0.8rem;
  text-align: center;
  padding: 0.6rem 0;
  border-right: 1px solid #e5ece9;
  border-bottom: 1px solid #e5ece9;
}

.day-cell {
  min-height: 92px;
  padding: 0.4rem 0.45rem;
  border-right: 1px solid #e5ece9;
  border-bottom: 1px solid #e5ece9;
  background-color: #ffffff;
  cursor: pointer;
  transition: background-color 0.2s ease, box-shadow 0.2s ease;
  min-width: 0;
}

.day-cell:hover:not(.empty) { background-color: #f4fbf7; }
.day-cell.selected { background-color: #e6f4ee; }
.day-cell.is-real-today { box-shadow: inset 0 2px 0 #147a55; }

.day-number-row { display: flex; justify-content: flex-end; align-items: center; gap: 0.3rem; margin-bottom: 0.28rem; }
.today-tag-mini { font-size: 0.6rem; font-weight: 700; color: #0e6f50; background-color: #d1fae5; padding: 0.05rem 0.35rem; border-radius: 999px; }
.day-number { font-size: 0.82rem; color: #4b5563; }
.day-number.active { color: #0e6f50; font-weight: 700; }
.day-number.today-circle { background-color: #0e6f50; color: #ffffff; font-weight: 700; width: 22px; height: 22px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; }

.cell-events { display: flex; flex-direction: column; gap: 0.22rem; min-width: 0; }
.event-chip { background-color: #e4f3ec; color: #147a55; border-radius: 6px; padding: 0.24rem 0.42rem; font-size: 0.68rem; line-height: 1.3; min-width: 0; }
.event-chip-time { font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.event-chip-dest { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.more-events-label { font-size: 0.64rem; color: #147a55; font-weight: 600; padding-left: 0.2rem; }

.empty-day-box {
  background-color: #f9fafb;
  border: 1px dashed #d1d5db;
  border-radius: 10px;
  padding: 1.4rem 0.85rem;
  text-align: center;
  font-size: 0.8rem;
  color: #6b7280;
}

.booking-list { display: flex; flex-direction: column; gap: 0.65rem; }

.booking-item-card {
  border: 1px solid #e5e7eb;
  border-left: 4px solid #0e6f50;
  border-radius: 10px;
  padding: 0.75rem;
  background-color: #fafdfc;
}

.booking-item-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.4rem; }

.time-badge {
  font-size: 0.76rem;
  font-weight: 700;
  color: #0f3d2e;
  display: inline-flex;
  align-items: center;
  gap: 0.32rem;
}

.booking-dest {
  font-size: 0.82rem;
  font-weight: 600;
  color: #111827;
  margin-bottom: 0.22rem;
  line-height: 1.4;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.25rem;
}

.inline-green-icon { color: #0e6f50; flex-shrink: 0; }
.route-arrow-icon { color: #0e6f50; flex-shrink: 0; }
.booking-meta { font-size: 0.74rem; color: #4b5563; margin-top: 0.14rem; }

/* หน้าทะเบียนประวัติการจอง */
.status-page-wrapper { display: flex; flex-direction: column; gap: 1rem; }
.status-filter-pills { display: flex; flex-wrap: wrap; gap: 0.55rem; }

.filter-pill-btn {
  background-color: #ffffff;
  color: #374151;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 0.48rem 1.05rem;
  font-size: 0.8rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
}

.filter-pill-btn:hover:not(.active) { border-color: #0e6f50; color: #0e6f50; }
.filter-pill-btn.active { background-color: #0e6f50; color: #ffffff; border-color: #0e6f50; box-shadow: 0 4px 10px rgba(14, 111, 80, 0.22); }

.filter-box-card { background-color: #ffffff; border-radius: 14px; padding: 1.15rem 1.35rem; box-shadow: 0 2px 10px rgba(0, 0, 0, 0.04); }
.filter-inputs-grid { display: grid; grid-template-columns: 1fr 1fr 1.35fr; gap: 1rem; }
.f-label { display: block; font-size: 0.76rem; font-weight: 600; color: #4b5563; margin-bottom: 0.35rem; }
.f-input { width: 100%; height: 40px; border: 1px solid #d1d5db; border-radius: 9px; padding: 0 0.85rem; font-size: 0.82rem; font-family: inherit; color: #1f2937; box-sizing: border-box; }

.status-table-card { background-color: #ffffff; border-radius: 14px; padding: 1.25rem; box-shadow: 0 2px 10px rgba(0, 0, 0, 0.04); }
.table-responsive { overflow-x: auto; }
.status-table { width: 100%; border-collapse: collapse; font-size: 0.84rem; }
.status-table thead th { background-color: #eef6f2; color: #1f2937; font-weight: 700; padding: 0.85rem 1rem; text-align: left; }
.status-table tbody td { padding: 0.9rem 1rem; border-bottom: 1px solid #f1f5f9; color: #374151; }
.bk-id-cell { font-weight: 700; color: #111827; white-space: nowrap; }
.route-cell-main { display: flex; align-items: center; flex-wrap: wrap; gap: 0.3rem; }
.origin-tag { color: #4b5563; }
.dest-tag { font-weight: 600; color: #111827; }
.route-dist-sub { font-size: 0.72rem; color: #147a55; margin-top: 0.15rem; }
.text-center { text-align: center !important; }

.status-badge-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.74rem;
  font-weight: 700;
  padding: 0.24rem 0.78rem;
  border-radius: 999px;
  white-space: nowrap;
}

.status-badge-pill .dot { width: 6px; height: 6px; border-radius: 50%; }
.st-pending { background-color: #fef3c7; color: #b45309; }
.st-pending .dot { background-color: #f59e0b; }
.st-approved { background-color: #d1fae5; color: #065f46; }
.st-approved .dot { background-color: #10b981; }
.st-rejected { background-color: #f3f4f6; color: #4b5563; }
.st-rejected .dot { background-color: #6b7280; }
.st-cancelled { background-color: #f3f4f6; color: #4b5563; }
.st-cancelled .dot { background-color: #9ca3af; }

.btn-view-detail {
  background-color: #ffffff;
  color: #0e6f50;
  border: 1.5px solid #0e6f50;
  border-radius: 8px;
  padding: 0.35rem 0.85rem;
  font-size: 0.78rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  white-space: nowrap;
}

.btn-view-detail:hover { background-color: #0e6f50; color: #ffffff; }

/* ==================================================== */
/* DRAWER รายละเอียดคำขอ (เต็มสูง 100vh + 50% กว้าง)       */
/* ==================================================== */
.drawer-backdrop {
  position: fixed;
  inset: 0;
  background-color: rgba(15, 23, 42, 0.55);
  backdrop-filter: blur(2px);
  z-index: 200;
  display: flex;
  justify-content: flex-end;
}

.drawer-panel {
  width: 50%;
  min-width: 480px;
  max-width: 680px;
  height: 100vh;
  background-color: #ffffff;
  box-shadow: -12px 0 36px rgba(0, 0, 0, 0.22);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.drawer-header {
  padding: 1.5rem 1.85rem 1.25rem;
  border-bottom: 1px solid #e5e7eb;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  flex-shrink: 0;
}

.drawer-header-left { flex: 1; min-width: 0; }
.drawer-bk-id { font-size: 0.9rem; font-weight: 500; color: #6b7280; }
.drawer-title { margin: 0.25rem 0 0.7rem; font-size: 1.35rem; font-weight: 700; color: #111827; line-height: 1.3; }
.drawer-sub-place { font-size: 0.85rem; color: #6b7280; }

.drawer-close-square {
  background-color: #ffffff;
  border: 1px solid #e2e8f0;
  color: #4b5563;
  width: 44px;
  height: 44px;
  border-radius: 12px;
  cursor: pointer;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.04);
}

.drawer-close-square:hover {
  background-color: #f8fafc;
  border-color: #cbd5e1;
  color: #111827;
}

.drawer-close-btn {
  background-color: #f3f4f6;
  border: none;
  color: #374151;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.drawer-body {
  flex: 1;
  min-height: 0;
  padding: 1.4rem 1.85rem 1.2rem;
  overflow-y: auto;
}

.drawer-body::-webkit-scrollbar {
  width: 7px;
}

.drawer-body::-webkit-scrollbar-track {
  background: transparent;
}

.drawer-body::-webkit-scrollbar-thumb {
  background-color: #9ca3af;
  border-radius: 999px;
}

.drawer-date-heading {
  font-size: 1.18rem;
  font-weight: 700;
  color: #111827;
  margin-bottom: 1.15rem;
}

.detail-spec-table {
  display: flex;
  flex-direction: column;
  gap: 0.95rem;
}

.spec-row {
  display: grid;
  grid-template-columns: 165px 1fr;
  font-size: 0.95rem;
  align-items: start;
}

.spec-label { color: #6b7280; }
.spec-val { color: #111827; font-weight: 500; }

.passenger-bullets {
  margin: 0.35rem 0 0;
  padding-left: 1.15rem;
  color: #6b7280;
  font-weight: 400;
  font-size: 0.9rem;
  line-height: 1.7;
}

.progress-section {
  margin-top: 1.35rem;
  padding-top: 0.4rem;
}

.progress-title {
  font-size: 0.95rem;
  font-weight: 700;
  color: #6b7280;
  margin-bottom: 0.9rem;
}

.timeline-list {
  position: relative;
  padding-left: 1.75rem;
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
}

.timeline-list::before {
  content: '';
  position: absolute;
  left: 6px;
  top: 8px;
  bottom: -8px;
  width: 2px;
  background-color: #e2e8f0;
}

.timeline-item { position: relative; }

.tl-dot {
  position: absolute;
  left: -1.75rem;
  top: 3px;
  width: 15px;
  height: 15px;
  border-radius: 50%;
  background-color: #ffffff;
  border: 3.5px solid #cbd5e1;
  box-sizing: border-box;
}

.tl-dot.green { border-color: #0e6f50; }
.tl-dot.red { border-color: #ef4444; }
.tl-dot.gray { border-color: #cbd5e1; }

.tl-step-name { font-size: 0.95rem; font-weight: 700; color: #111827; }
.tl-step-sub { font-size: 0.86rem; color: #6b7280; margin-top: 0.15rem; }

.edit-field-group { margin-bottom: 0.85rem; }
.edit-row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }
.edit-label { display: block; font-size: 0.78rem; font-weight: 600; color: #374151; margin-bottom: 0.3rem; }
.edit-input { width: 100%; height: 40px; border: 1px solid #d1d5db; border-radius: 9px; padding: 0 0.8rem; font-size: 0.84rem; font-family: inherit; box-sizing: border-box; }
.edit-input.readonly { background-color: #f9fafb; color: #6b7280; }
.edit-textarea { width: 100%; border: 1px solid #d1d5db; border-radius: 9px; padding: 0.55rem 0.75rem; font-size: 0.8rem; font-family: inherit; line-height: 1.5; box-sizing: border-box; resize: vertical; }

.drawer-footer-actions {
  padding: 1.1rem 1.85rem;
  border-top: 1px solid #e5e7eb;
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  background-color: #ffffff;
  flex-shrink: 0;
}

.drawer-footer-note {
  padding: 1.1rem 1.85rem;
  border-top: 1px solid #e5e7eb;
  background-color: #ffffff;
  flex-shrink: 0;
}

.footer-note-main { font-size: 0.95rem; font-weight: 600; color: #1f2937; }
.footer-note-sub { font-size: 0.82rem; color: #6b7280; margin-top: 0.18rem; }

.btn-cancel-req {
  background-color: #ffffff;
  color: #374151;
  border: 1px solid #d1d5db;
  border-radius: 9px;
  padding: 0.55rem 1.2rem;
  font-size: 0.84rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
}

.btn-cancel-req.danger-outline { color: #dc2626; border-color: #fecaca; }
.btn-cancel-req.danger-outline:hover { background-color: #fef2f2; border-color: #ef4444; }

.btn-edit-req,
.btn-save-edit {
  background-color: #0e6f50;
  color: #ffffff;
  border: none;
  border-radius: 9px;
  padding: 0.55rem 1.25rem;
  font-size: 0.84rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
}

.drawer-fade-enter-active,
.drawer-fade-leave-active { transition: opacity 0.22s ease; }
.drawer-fade-enter-from,
.drawer-fade-leave-to { opacity: 0; }

/* คู่มือ */
.manual-formal-wrapper { display: flex; flex-direction: column; gap: 1rem; }

.manual-doc-header {
  background-color: #ffffff;
  border-radius: 14px;
  padding: 1.25rem 1.5rem;
  border-left: 5px solid #0e6f50;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.04);
  display: flex;
  align-items: center;
  gap: 1rem;
}

.doc-emblem {
  width: 52px;
  height: 52px;
  background-color: #dcfce7;
  color: #0e6f50;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.doc-ref-tag { display: inline-block; font-size: 0.7rem; font-weight: 700; color: #147a55; background-color: #e6f4ee; padding: 0.15rem 0.65rem; border-radius: 999px; margin-bottom: 0.3rem; }
.doc-main-title { margin: 0; font-size: 1.2rem; font-weight: 700; color: #0f3d2e; }
.doc-subtitle { margin: 0.2rem 0 0; font-size: 0.82rem; color: #4b5563; }

.manual-grid-2col { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
.manual-section-card { background-color: #ffffff; border-radius: 14px; padding: 1.25rem 1.4rem; box-shadow: 0 2px 10px rgba(0, 0, 0, 0.04); }
.sec-title-bar { display: flex; align-items: center; gap: 0.6rem; padding-bottom: 0.7rem; margin-bottom: 0.85rem; border-bottom: 1px solid #eef2f0; }
.sec-num { background-color: #0e6f50; color: #ffffff; font-size: 0.72rem; font-weight: 700; padding: 0.2rem 0.6rem; border-radius: 6px; }
.sec-title-bar h3 { margin: 0; font-size: 0.96rem; font-weight: 700; color: #0f3d2e; }
.formal-list,
.formal-step-list { margin: 0; padding-left: 1.25rem; font-size: 0.82rem; line-height: 1.68; color: #374151; }

@media (max-width: 960px) {
  .calendar-content-grid,
  .filter-inputs-grid,
  .manual-grid-2col { grid-template-columns: 1fr; }
}

@media (max-width: 768px) {
  .drawer-panel {
    width: 100%;
    min-width: 0;
    max-width: 100%;
  }
}
</style>