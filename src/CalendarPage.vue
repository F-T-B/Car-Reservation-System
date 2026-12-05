<script setup lang="ts">
import { computed, ref } from 'vue'
import { useAuthStore } from './stores/auth'
import { useCalendarStore } from './stores/calendar'

const authStore = useAuthStore()
const calendarStore = useCalendarStore()

const activeNav = ref('dashboard')
const activeTab = ref<'calendar' | 'history' | 'manual'>('calendar')
const slideDirection = ref<'slide-left' | 'slide-right'>('slide-left')
const isFullscreen = ref(false)

// ตัวกรองสำหรับหน้าทะเบียนประวัติการจอง
const searchQuery = ref('')
const statusFilter = ref<'all' | 'approved' | 'pending'>('all')

const navMenus = [
  { id: 'dashboard', label: 'แดชบอร์ด' },
  { id: 'expenses', label: 'รายการค่าใช้จ่าย' },
  { id: 'receipts', label: 'ตรวจสอบใบเสร็จ' },
  { id: 'compare', label: 'เปรียบเทียบ' },
  { id: 'reports', label: 'รายงาน' }
]

const tabOrder: Array<'calendar' | 'history' | 'manual'> = ['calendar', 'history', 'manual']

// ฟังก์ชันเปลี่ยนแท็บพร้อมคำนวณทิศทางการสไลด์ (ซ้าย-ขวา)
const switchTab = (newTab: 'calendar' | 'history' | 'manual') => {
  if (activeTab.value === newTab) return
  const oldIndex = tabOrder.indexOf(activeTab.value)
  const newIndex = tabOrder.indexOf(newTab)
  slideDirection.value = newIndex > oldIndex ? 'slide-left' : 'slide-right'
  activeTab.value = newTab
}

// รายการประวัติการจองที่ผ่านการค้นหาและกรองสถานะ
const filteredBookings = computed(() => {
  return calendarStore.bookings.filter((item) => {
    const matchStatus = statusFilter.value === 'all' || item.status === statusFilter.value
    const q = searchQuery.value.trim().toLowerCase()
    const matchQuery =
      !q ||
      item.id.toLowerCase().includes(q) ||
      item.destination.toLowerCase().includes(q) ||
      item.purpose.toLowerCase().includes(q) ||
      item.licensePlate.toLowerCase().includes(q) ||
      item.driverName.toLowerCase().includes(q)
    return matchStatus && matchQuery
  })
})

const calendarDays = computed(() => {
  const year = calendarStore.currentYear
  const month = calendarStore.currentMonth

  const firstDayOfMonth = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const cells: Array<{ day: number | null; dateStr: string }> = []

  for (let i = 0; i < firstDayOfMonth; i++) {
    cells.push({ day: null, dateStr: '' })
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const mm = String(month + 1).padStart(2, '0')
    const dd = String(d).padStart(2, '0')
    cells.push({
      day: d,
      dateStr: `${year}-${mm}-${dd}`
    })
  }

  while (cells.length % 7 !== 0) {
    cells.push({ day: null, dateStr: '' })
  }

  return cells
})

const handleLogout = () => {
  authStore.logout()
}
</script>

<template>
  <div class="page-wrapper">
    <!-- Navbar -->
    <nav class="navbar">
      <div class="nav-brand">ระบบบริหารยานพาหนะ</div>

      <div class="nav-right">
        <div class="nav-links">
          <button
            v-for="menu in navMenus"
            :key="menu.id"
            class="nav-link-btn"
            :class="{ active: activeNav === menu.id }"
            @click="activeNav = menu.id"
          >
            {{ menu.label }}
          </button>
        </div>

        <div class="nav-divider"></div>

        <!-- ป้ายชื่อผู้ใช้ + ตำแหน่ง (Role) -->
        <div class="nav-user-badge" title="ข้อมูลผู้ใช้งานที่เข้าสู่ระบบ">
          <div class="nav-avatar">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
              <circle cx="12" cy="7" r="4"></circle>
            </svg>
          </div>
          <span class="nav-user-name">{{ authStore.user?.fullName || 'สมชาย ใจดี' }}</span>
          <span class="nav-role-tag">
            {{
              authStore.user?.role === 'user' || !authStore.user?.role
                ? 'เจ้าหน้าที่การเงิน'
                : authStore.user.role
            }}
          </span>
        </div>

        <button class="logout-btn" @click="handleLogout">ออกจากระบบ</button>
      </div>
    </nav>

    <!-- พื้นหลังสีเขียวมิ้นต์ -->
    <div class="top-bg">
      <div class="circle-right"></div>
      <div class="circle-left"></div>
    </div>

    <!-- เนื้อหาหลัก -->
    <main class="main-container">
      <!-- หัวข้อหน้า + ปุ่มย้อนกลับ -->
      <div class="page-header">
        <div>
          <h1 class="page-title">ระบบจองรถ / ปฏิทินการใช้รถ</h1>
          <p class="page-subtitle">ดูรายการตามวัน เวลา และกำหนดการที่เกี่ยวข้อง</p>
        </div>
        <button class="back-btn" @click="handleLogout">← ย้อนกลับ</button>
      </div>

      <!-- แถบปุ่มสลับหน้า (Tabs) -->
      <div class="tab-bar">
        <button
          class="tab-btn"
          :class="{ active: activeTab === 'calendar' }"
          @click="switchTab('calendar')"
        >
          ปฏิทินการใช้รถพยาบาล
        </button>
        <button
          class="tab-btn"
          :class="{ active: activeTab === 'history' }"
          @click="switchTab('history')"
        >
          ทะเบียนประวัติการจอง
        </button>
        <button
          class="tab-btn"
          :class="{ active: activeTab === 'manual' }"
          @click="switchTab('manual')"
        >
          คู่มือ
        </button>
      </div>

      <!-- พื้นที่สไลด์เปลี่ยนหน้าแบบสมูท -->
      <div class="slide-viewport">
        <Transition :name="slideDirection" mode="out-in">
          <!-- หน้าที่ 1: ปฏิทินการใช้รถ -->
          <div
            v-if="activeTab === 'calendar'"
            key="calendar"
            class="content-grid"
            :class="{ fullscreen: isFullscreen }"
          >
            <section class="calendar-card">
              <div class="calendar-card-header">
                <h2 class="card-title">ปฏิทินการขอใช้รถยนต์</h2>
                <div class="header-controls">
                  <span class="control-label">การแสดงผล</span>
                  <select v-model="calendarStore.displayLimit" class="select-limit">
                    <option :value="3">3 รายการ</option>
                    <option :value="5">5 รายการ</option>
                    <option :value="10">ทั้งหมด</option>
                  </select>
                  <button class="outline-btn" @click="isFullscreen = !isFullscreen">
                    ⛶ {{ isFullscreen ? 'ย่อหน้าจอ' : 'ขยายเต็มจอ' }}
                  </button>
                </div>
              </div>

              <div class="calendar-toolbar">
                <div class="nav-month-group">
                  <button class="icon-nav-btn" @click="calendarStore.prevMonth" title="เดือนก่อนหน้า">
                    &lt;
                  </button>
                  <button class="icon-nav-btn" @click="calendarStore.nextMonth" title="เดือนถัดไป">
                    &gt;
                  </button>
                  <button class="today-btn" @click="calendarStore.goToToday">วันนี้</button>
                </div>

                <div class="current-month-title">
                  {{ calendarStore.currentMonthYearLabel }}
                </div>

                <div class="view-mode-group">
                  <button
                    class="view-btn"
                    :class="{ active: calendarStore.viewMode === 'month' }"
                    @click="calendarStore.viewMode = 'month'"
                  >
                    เดือน
                  </button>
                  <button
                    class="view-btn"
                    :class="{ active: calendarStore.viewMode === 'week' }"
                    @click="calendarStore.viewMode = 'week'"
                  >
                    สัปดาห์
                  </button>
                  <button
                    class="view-btn"
                    :class="{ active: calendarStore.viewMode === 'day' }"
                    @click="calendarStore.viewMode = 'day'"
                  >
                    วัน
                  </button>
                </div>
              </div>

              <div class="calendar-grid">
                <div
                  class="weekday-header"
                  v-for="dayName in ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.']"
                  :key="dayName"
                >
                  {{ dayName }}
                </div>

                <div
                  v-for="(cell, index) in calendarDays"
                  :key="index"
                  class="day-cell"
                  :class="{
                    empty: !cell.day,
                    selected: cell.dateStr === calendarStore.selectedDate
                  }"
                  @click="cell.day && calendarStore.selectDate(cell.dateStr)"
                >
                  <div v-if="cell.day" class="day-number">{{ cell.day }}</div>

                  <div v-if="cell.day" class="events-list">
                    <div
                      v-for="event in calendarStore
                        .getBookingsByDate(cell.dateStr)
                        .slice(0, calendarStore.displayLimit)"
                      :key="event.id"
                      class="event-pill"
                      :title="`${event.startTime} - ${event.endTime} น. ${event.destination}`"
                    >
                      <div class="event-time">{{ event.startTime }} - {{ event.endTime }} น.</div>
                      <div class="event-dest">{{ event.destination }}</div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <aside v-if="!isFullscreen" class="side-column">
              <!-- การ์ด 1: พขร. -->
              <div class="side-card">
                <div class="side-card-header">
                  <h3 class="side-card-title">พขร. ไม่พร้อมปฏิบัติงาน</h3>
                  <span class="badge-green">
                    {{ calendarStore.totalDrivers - calendarStore.selectedDayUnavailableDrivers.length }}/{{
                      calendarStore.totalDrivers
                    }}
                    พร้อม
                  </span>
                </div>

                <div class="side-card-subrow">
                  <span>{{ calendarStore.formatThaiShortDate(calendarStore.selectedDate) }}</span>
                  <div class="mini-nav">
                    <button class="mini-nav-btn" @click="calendarStore.prevMonth">&lt;</button>
                    <button class="mini-nav-btn strong" @click="calendarStore.goToToday">วันนี้</button>
                    <button class="mini-nav-btn" @click="calendarStore.nextMonth">&gt;</button>
                  </div>
                </div>

                <div class="driver-status-row">
                  <div class="driver-tags">
                    <span
                      v-for="driver in calendarStore.selectedDayUnavailableDrivers"
                      :key="driver.id"
                      class="tag-leave"
                    >
                      {{ driver.reason }} +1
                    </span>
                    <span v-if="calendarStore.selectedDayUnavailableDrivers.length === 0" class="text-muted">
                      พร้อมปฏิบัติงานทุกนาย
                    </span>
                  </div>
                  <span class="short-date-label">
                    {{ calendarStore.formatThaiShortDate(calendarStore.selectedDate).slice(0, -5) }}
                  </span>
                </div>
              </div>

              <!-- การ์ด 2: การใช้รถวันนี้ -->
              <div class="side-card">
                <div class="side-card-header">
                  <h3 class="side-card-title">
                    <span class="icon-box">📅</span> การใช้รถวันนี้
                  </h3>
                  <span class="badge-green">
                    {{ calendarStore.formatThaiShortDate(calendarStore.selectedDate) }}
                  </span>
                </div>

                <div v-if="calendarStore.selectedDayBookings.length > 0" class="booking-detail-list">
                  <div v-for="item in calendarStore.selectedDayBookings" :key="item.id" class="booking-item">
                    <div class="booking-time">{{ item.startTime }} - {{ item.endTime }} น.</div>
                    <div class="booking-dest">{{ item.destination }}</div>
                    <div class="booking-purpose-row">
                      <span class="booking-purpose">{{ item.purpose }}</span>
                      <span class="plate-badge">{{ item.licensePlate }}</span>
                    </div>
                  </div>
                </div>
                <div v-else class="empty-state">ไม่มีรายการ</div>

                <button class="full-green-btn" @click="switchTab('history')">
                  ⊞ ทะเบียนการจองทั้งหมด
                </button>
              </div>

              <!-- การ์ด 3: การใช้รถพรุ่งนี้ -->
              <div class="side-card">
                <div class="side-card-header">
                  <h3 class="side-card-title">
                    <span class="icon-box">📅</span> การใช้รถพรุ่งนี้
                  </h3>
                  <span class="badge-green">
                    {{ calendarStore.formatThaiShortDate(calendarStore.nextDayDateStr) }}
                  </span>
                </div>

                <div v-if="calendarStore.nextDayBookings.length > 0" class="booking-detail-list">
                  <div v-for="item in calendarStore.nextDayBookings" :key="item.id" class="booking-item">
                    <div class="booking-time">{{ item.startTime }} - {{ item.endTime }} น.</div>
                    <div class="booking-dest">{{ item.destination }}</div>
                    <div class="booking-purpose-row">
                      <span class="booking-purpose">{{ item.purpose }}</span>
                      <span class="plate-badge">{{ item.licensePlate }}</span>
                    </div>
                  </div>
                </div>
                <div v-else class="empty-state">ไม่มีรายการ</div>

                <button class="full-green-btn" @click="switchTab('history')">
                  ⊞ ทะเบียนการจองทั้งหมด
                </button>
              </div>
            </aside>
          </div>

          <!-- หน้าที่ 2: ทะเบียนประวัติการจอง -->
          <div v-else-if="activeTab === 'history'" key="history" class="panel-card">
            <div class="panel-header">
              <div>
                <h2 class="card-title">ทะเบียนประวัติการขอใช้รถยนต์ส่วนกลาง</h2>
                <p class="panel-subtitle">
                  แสดงรายการคำขอใช้รถทั้งหมด ({{ filteredBookings.length }} รายการ)
                </p>
              </div>

              <div class="filter-bar">
                <div class="search-box">
                  <span class="search-icon">🔍</span>
                  <input
                    v-model="searchQuery"
                    type="text"
                    placeholder="ค้นหาสถานที่, ทะเบียนรถ, พขร..."
                    class="search-input"
                  />
                </div>

                <select v-model="statusFilter" class="select-limit">
                  <option value="all">สถานะทั้งหมด</option>
                  <option value="approved">อนุมัติแล้ว</option>
                  <option value="pending">รออนุมัติ</option>
                </select>
              </div>
            </div>

            <div class="table-wrapper">
              <table class="history-table">
                <thead>
                  <tr>
                    <th>รหัสคำขอ</th>
                    <th>วันที่เดินทาง</th>
                    <th>ช่วงเวลา</th>
                    <th>สถานที่ปลายทาง / ภารกิจ</th>
                    <th>ทะเบียนรถ</th>
                    <th>พนักงานขับรถ</th>
                    <th>สถานะ</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="item in filteredBookings" :key="item.id">
                    <td class="font-mono">{{ item.id }}</td>
                    <td class="nowrap">{{ calendarStore.formatThaiShortDate(item.date) }}</td>
                    <td class="nowrap text-green">{{ item.startTime }} - {{ item.endTime }} น.</td>
                    <td>
                      <div class="dest-main">{{ item.destination }}</div>
                      <div class="purpose-sub">{{ item.purpose }}</div>
                    </td>
                    <td class="nowrap">
                      <span class="plate-badge">{{ item.licensePlate }}</span>
                    </td>
                    <td class="nowrap">{{ item.driverName }}</td>
                    <td class="nowrap">
                      <span
                        class="status-pill"
                        :class="item.status === 'approved' ? 'approved' : 'pending'"
                      >
                        {{ item.status === 'approved' ? '✓ อนุมัติแล้ว' : '⏳ รออนุมัติ' }}
                      </span>
                    </td>
                  </tr>

                  <tr v-if="filteredBookings.length === 0">
                    <td colspan="7" class="empty-table-cell">ไม่พบข้อมูลรายการจองที่ค้นหา</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- หน้าที่ 3: คู่มือการใช้งาน -->
          <div v-else-if="activeTab === 'manual'" key="manual" class="panel-card">
            <div class="panel-header">
              <div>
                <h2 class="card-title">คู่มือการใช้งานระบบบริหารยานพาหนะส่วนกลาง</h2>
                <p class="panel-subtitle">ขั้นตอนและแนวทางปฏิบัติในการตรวจสอบและขอใช้รถยนต์ราชการ</p>
              </div>
              <span class="badge-green">เวอร์ชัน 1.0 (พ.ศ. 2569)</span>
            </div>

            <div class="manual-grid">
              <div class="manual-step-card">
                <div class="step-badge">1</div>
                <h3 class="step-title">ตรวจสอบปฏิทินการใช้รถ</h3>
                <p class="step-desc">
                  เลือกดูรายการใช้รถรายเดือน รายสัปดาห์ หรือคลิกที่วันที่ต้องการบนปฏิทินเพื่อตรวจสอบรถว่างและคิวงานของพนักงานขับรถ (พขร.)
                </p>
              </div>

              <div class="manual-step-card">
                <div class="step-badge">2</div>
                <h3 class="step-title">เช็กความพร้อมพนักงานขับรถ</h3>
                <p class="step-desc">
                  ตรวจสอบสถานะ พขร. ที่การ์ดมุมขวาบน เพื่อดูจำนวนพนักงานขับรถที่พร้อมปฏิบัติงานและรายการลาป่วย/ลากิจในแต่ละวัน
                </p>
              </div>

              <div class="manual-step-card">
                <div class="step-badge">3</div>
                <h3 class="step-title">ตรวจสอบทะเบียนประวัติการจอง</h3>
                <p class="step-desc">
                  กดที่แท็บ "ทะเบียนประวัติการจอง" หรือปุ่ม "ทะเบียนการจองทั้งหมด" เพื่อค้นหาเลขทะเบียนรถ ชื่อ พขร. และสถานะการอนุมัติ
                </p>
              </div>

              <div class="manual-step-card">
                <div class="step-badge">4</div>
                <h3 class="step-title">ติดต่อศูนย์เทคโนโลยีสารสนเทศ</h3>
                <p class="step-desc">
                  หากพบปัญหาในการเข้าสู่ระบบ ข้อมูลไม่ตรง หรือต้องการแก้ไขสิทธิ์ผู้ใช้งาน กรุณาติดต่อฝ่ายสนับสนุน โทร. 1234
                </p>
              </div>
            </div>
          </div>
        </Transition>
      </div>
    </main>
  </div>
</template>

<style scoped>
.page-wrapper {
  min-height: 100vh;
  background-color: #f4f7f6;
  font-family: 'Prompt', 'Sarabun', sans-serif;
  color: #1f2937;
  position: relative;
  overflow-x: hidden;
}

/* Transition สไลด์เปลี่ยนหน้าแบบสมูท */
.slide-viewport {
  position: relative;
  overflow: hidden;
}

.slide-left-enter-active,
.slide-left-leave-active,
.slide-right-enter-active,
.slide-right-leave-active {
  transition: all 0.28s cubic-bezier(0.25, 0.8, 0.25, 1);
}

.slide-left-enter-from {
  opacity: 0;
  transform: translateX(36px);
}
.slide-left-leave-to {
  opacity: 0;
  transform: translateX(-36px);
}

.slide-right-enter-from {
  opacity: 0;
  transform: translateX(-36px);
}
.slide-right-leave-to {
  opacity: 0;
  transform: translateX(36px);
}

/* Navbar */
.navbar {
  background-color: #0b3b28;
  color: #ffffff;
  height: 52px;
  padding: 0 1.75rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  position: relative;
  z-index: 10;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.nav-brand {
  font-weight: 700;
  font-size: 0.95rem;
  letter-spacing: 0.2px;
}

.nav-right {
  display: flex;
  align-items: center;
  gap: 0.85rem;
}

.nav-links {
  display: flex;
  align-items: center;
  gap: 0.3rem;
}

.nav-link-btn {
  background: transparent;
  border: none;
  color: #c6e6d8;
  font-size: 0.8rem;
  font-family: inherit;
  padding: 0.38rem 0.75rem;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.22s cubic-bezier(0.4, 0, 0.2, 1);
}

.nav-link-btn:hover {
  color: #ffffff;
  background-color: rgba(255, 255, 255, 0.1);
  transform: translateY(-1px);
}

.nav-link-btn:active {
  transform: scale(0.97);
}

.nav-link-btn.active {
  color: #ffffff;
  font-weight: 600;
  background-color: rgba(255, 255, 255, 0.16);
}

.nav-divider {
  width: 1px;
  height: 22px;
  background-color: rgba(255, 255, 255, 0.2);
}

/* ป้ายชื่อผู้ใช้งาน + ตำแหน่ง บน Navbar */
.nav-user-badge {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  background-color: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.18);
  padding: 0.25rem 0.7rem 0.25rem 0.35rem;
  border-radius: 999px;
  transition: background-color 0.2s ease;
}

.nav-user-badge:hover {
  background-color: rgba(255, 255, 255, 0.16);
}

.nav-avatar {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background-color: #147a55;
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
}

.nav-avatar svg {
  width: 13px;
  height: 13px;
}

.nav-user-name {
  font-size: 0.8rem;
  font-weight: 600;
  color: #ffffff;
}

.nav-role-tag {
  background-color: #d1fae5;
  color: #065f46;
  font-size: 0.7rem;
  font-weight: 600;
  padding: 0.12rem 0.5rem;
  border-radius: 999px;
}

.logout-btn {
  background-color: rgba(255, 255, 255, 0.1);
  color: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.25);
  padding: 0.32rem 0.75rem;
  border-radius: 6px;
  font-size: 0.78rem;
  font-family: inherit;
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
}

.logout-btn:hover {
  background-color: #dc2626;
  border-color: #dc2626;
  transform: translateY(-1px);
}

.logout-btn:active {
  transform: scale(0.96);
}

/* พื้นหลังสีเขียวมิ้นต์ */
.top-bg {
  position: absolute;
  top: 52px;
  left: 0;
  right: 0;
  height: 200px;
  background-color: #d9ece4;
  z-index: 0;
  overflow: hidden;
}

.circle-right {
  position: absolute;
  top: -40px;
  right: 8%;
  width: 220px;
  height: 220px;
  border-radius: 50%;
  background-color: rgba(255, 255, 255, 0.28);
}

.circle-left {
  position: absolute;
  bottom: -90px;
  left: -50px;
  width: 200px;
  height: 200px;
  border-radius: 50%;
  background-color: rgba(255, 255, 255, 0.25);
}

/* Main Container */
.main-container {
  position: relative;
  z-index: 1;
  max-width: 1280px;
  margin: 0 auto;
  padding: 1rem 1.75rem 1.5rem;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.85rem;
}

.page-title {
  font-size: 1.35rem;
  font-weight: 700;
  color: #0d3b28;
  margin: 0 0 0.15rem;
}

.page-subtitle {
  font-size: 0.8rem;
  color: #3d6353;
  margin: 0;
}

.back-btn {
  background-color: #ffffff;
  border: 1px solid #e5e7eb;
  color: #374151;
  padding: 0.4rem 0.9rem;
  border-radius: 8px;
  font-size: 0.8rem;
  font-weight: 500;
  font-family: inherit;
  cursor: pointer;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
}

.back-btn:hover {
  background-color: #f9fafb;
  border-color: #d1d5db;
  transform: translateX(-2px);
}

/* Tabs */
.tab-bar {
  display: flex;
  gap: 0.6rem;
  margin-bottom: 1rem;
}

.tab-btn {
  background-color: #ffffff;
  border: none;
  color: #374151;
  padding: 0.45rem 1rem;
  border-radius: 8px;
  font-size: 0.8rem;
  font-weight: 500;
  font-family: inherit;
  cursor: pointer;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
  transition: all 0.22s cubic-bezier(0.4, 0, 0.2, 1);
}

.tab-btn:hover:not(.active) {
  background-color: #f0fdf4;
  color: #147a55;
  transform: translateY(-1px);
}

.tab-btn:active {
  transform: scale(0.97);
}

.tab-btn.active {
  background-color: #147a55;
  color: #ffffff;
  font-weight: 600;
  box-shadow: 0 3px 8px rgba(20, 122, 85, 0.25);
}

/* Grid 2 คอลัมน์ (หน้าปฏิทิน) */
.content-grid {
  display: grid;
  grid-template-columns: 1fr 330px;
  gap: 1.25rem;
  align-items: start;
}

.content-grid.fullscreen {
  grid-template-columns: 1fr;
}

.calendar-card,
.panel-card {
  background-color: #ffffff;
  border-radius: 12px;
  padding: 1.25rem 1.4rem;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.04);
}

.calendar-card-header,
.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.card-title {
  font-size: 1.05rem;
  font-weight: 700;
  color: #111827;
  margin: 0;
}

.panel-subtitle {
  font-size: 0.8rem;
  color: #6b7280;
  margin: 0.15rem 0 0;
}

.header-controls {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.control-label {
  font-size: 0.75rem;
  color: #6b7280;
}

.select-limit,
.outline-btn {
  background-color: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  padding: 0.3rem 0.65rem;
  font-size: 0.78rem;
  font-family: inherit;
  color: #374151;
  cursor: pointer;
  transition: all 0.2s ease;
}

.select-limit:hover,
.outline-btn:hover {
  border-color: #147a55;
  color: #147a55;
  background-color: #f0fdf4;
}

/* หน้าทะเบียนประวัติการจอง */
.filter-bar {
  display: flex;
  align-items: center;
  gap: 0.65rem;
}

.search-box {
  position: relative;
  display: flex;
  align-items: center;
}

.search-icon {
  position: absolute;
  left: 10px;
  font-size: 0.75rem;
  pointer-events: none;
}

.search-input {
  padding: 0.35rem 0.75rem 0.35rem 2rem;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  font-size: 0.8rem;
  font-family: inherit;
  width: 240px;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.search-input:focus {
  outline: none;
  border-color: #147a55;
  box-shadow: 0 0 0 3px rgba(20, 122, 85, 0.12);
}

.table-wrapper {
  overflow-x: auto;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
}

.history-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.82rem;
  text-align: left;
}

.history-table th {
  background-color: #eef7f3;
  color: #147a55;
  font-weight: 600;
  padding: 0.7rem 0.9rem;
  border-bottom: 1px solid #e5e7eb;
  white-space: nowrap;
}

.history-table td {
  padding: 0.75rem 0.9rem;
  border-bottom: 1px solid #f3f4f6;
  vertical-align: middle;
}

.history-table tbody tr {
  transition: background-color 0.15s ease;
}

.history-table tbody tr:hover {
  background-color: #f8fcfa;
}

.history-table tbody tr:last-child td {
  border-bottom: none;
}

.font-mono {
  font-weight: 600;
  color: #374151;
}

.nowrap {
  white-space: nowrap;
}

.text-green {
  color: #147a55;
  font-weight: 600;
}

.dest-main {
  font-weight: 600;
  color: #111827;
}

.purpose-sub {
  font-size: 0.75rem;
  color: #6b7280;
}

.status-pill {
  display: inline-block;
  padding: 0.2rem 0.6rem;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 600;
}

.status-pill.approved {
  background-color: #d1fae5;
  color: #065f46;
}

.status-pill.pending {
  background-color: #fef3c7;
  color: #92400e;
}

.empty-table-cell {
  text-align: center;
  padding: 2rem !important;
  color: #6b7280;
}

/* หน้าคู่มือการใช้งาน */
.manual-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 1rem;
  margin-top: 0.5rem;
}

.manual-step-card {
  background-color: #f8fcfa;
  border: 1px solid #d9ece4;
  border-radius: 10px;
  padding: 1.2rem;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.manual-step-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 14px rgba(20, 122, 85, 0.08);
}

.step-badge {
  width: 28px;
  height: 28px;
  background-color: #147a55;
  color: #ffffff;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 0.85rem;
  margin-bottom: 0.75rem;
}

.step-title {
  font-size: 0.95rem;
  font-weight: 700;
  color: #0d3b28;
  margin: 0 0 0.4rem;
}

.step-desc {
  font-size: 0.8rem;
  color: #4b5563;
  line-height: 1.5;
  margin: 0;
}

/* Toolbar & ปฏิทิน */
.calendar-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.75rem;
}

.nav-month-group {
  display: flex;
  gap: 0.3rem;
}

.icon-nav-btn,
.today-btn {
  background-color: #f3f4f6;
  border: none;
  border-radius: 6px;
  padding: 0.3rem 0.65rem;
  font-size: 0.8rem;
  font-family: inherit;
  color: #374151;
  cursor: pointer;
  transition: all 0.18s ease;
}

.icon-nav-btn:hover,
.today-btn:hover {
  background-color: #e5e7eb;
  color: #111827;
}

.current-month-title {
  font-size: 1.1rem;
  font-weight: 700;
  color: #111827;
}

.view-mode-group {
  display: flex;
  background-color: #f3f4f6;
  padding: 2px;
  border-radius: 7px;
}

.view-btn {
  background: none;
  border: none;
  padding: 0.25rem 0.75rem;
  border-radius: 5px;
  font-size: 0.75rem;
  font-family: inherit;
  color: #4b5563;
  cursor: pointer;
  transition: all 0.2s ease;
}

.view-btn.active {
  background-color: #147a55;
  color: #ffffff;
  font-weight: 600;
}

.calendar-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  border-top: 1px solid #e5e7eb;
  border-left: 1px solid #e5e7eb;
  border-radius: 8px;
  overflow: hidden;
}

.weekday-header {
  background-color: #eef7f3;
  color: #147a55;
  font-weight: 600;
  font-size: 0.8rem;
  text-align: center;
  padding: 0.45rem 0;
  border-right: 1px solid #e5e7eb;
  border-bottom: 1px solid #e5e7eb;
}

.day-cell {
  min-height: 76px;
  padding: 0.3rem;
  border-right: 1px solid #e5e7eb;
  border-bottom: 1px solid #e5e7eb;
  background-color: #ffffff;
  cursor: pointer;
  transition: background-color 0.2s ease, box-shadow 0.2s ease;
}

.day-cell:hover:not(.empty):not(.selected) {
  background-color: #f4fbf8;
}

.day-cell.selected {
  background-color: #e6f4ee;
  box-shadow: inset 0 0 0 1.5px #147a55;
}

.day-cell.empty {
  background-color: #fafafa;
  cursor: default;
}

.day-number {
  text-align: right;
  font-size: 0.8rem;
  font-weight: 500;
  color: #4b5563;
  margin-bottom: 0.25rem;
}

.day-cell.selected .day-number {
  color: #147a55;
  font-weight: 700;
}

.events-list {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.event-pill {
  background-color: #e6f4ee;
  border-radius: 4px;
  padding: 2px 5px;
  font-size: 0.65rem;
  color: #147a55;
  line-height: 1.2;
  transition: transform 0.15s ease, background-color 0.15s ease;
}

.event-pill:hover {
  background-color: #d1fae5;
  transform: translateY(-1px);
}

.event-time {
  font-weight: 600;
}

.event-dest {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Side Column */
.side-column {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}

.side-card {
  background-color: #ffffff;
  border-radius: 12px;
  padding: 1rem;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.04);
}

.side-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.6rem;
}

.side-card-title {
  font-size: 0.9rem;
  font-weight: 700;
  color: #111827;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

.icon-box {
  background-color: #e6f4ee;
  padding: 3px 5px;
  border-radius: 5px;
  font-size: 0.8rem;
}

.badge-green {
  background-color: #e6f4ee;
  color: #147a55;
  font-size: 0.7rem;
  font-weight: 600;
  padding: 0.2rem 0.55rem;
  border-radius: 999px;
}

.side-card-subrow {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.75rem;
  color: #6b7280;
  margin-bottom: 0.5rem;
}

.mini-nav {
  display: flex;
  gap: 0.25rem;
}

.mini-nav-btn {
  background: none;
  border: none;
  font-size: 0.75rem;
  font-family: inherit;
  color: #4b5563;
  cursor: pointer;
  padding: 1px 4px;
  border-radius: 4px;
}

.mini-nav-btn:hover {
  background-color: #f3f4f6;
}

.mini-nav-btn.strong {
  font-weight: 600;
}

.driver-status-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.tag-leave {
  background-color: #e6f4ee;
  color: #147a55;
  font-size: 0.7rem;
  font-weight: 600;
  padding: 0.2rem 0.55rem;
  border-radius: 999px;
}

.text-muted {
  font-size: 0.75rem;
  color: #6b7280;
}

.short-date-label {
  font-size: 0.75rem;
  color: #6b7280;
}

.booking-detail-list {
  margin-bottom: 0.65rem;
}

.booking-item {
  padding-bottom: 0.5rem;
  border-bottom: 1px solid #f3f4f6;
}

.booking-item:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.booking-time {
  font-size: 0.85rem;
  font-weight: 700;
  color: #147a55;
  margin-bottom: 0.15rem;
}

.booking-dest {
  font-size: 0.8rem;
  font-weight: 600;
  color: #111827;
  margin-bottom: 0.2rem;
}

.booking-purpose-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.4rem;
}

.booking-purpose {
  font-size: 0.75rem;
  color: #6b7280;
}

.plate-badge {
  background-color: #e6f4ee;
  color: #147a55;
  font-size: 0.7rem;
  font-weight: 600;
  padding: 0.15rem 0.45rem;
  border-radius: 999px;
  white-space: nowrap;
}

.empty-state {
  text-align: center;
  color: #6b7280;
  font-size: 0.8rem;
  padding: 1rem 0;
}

.full-green-btn {
  width: 100%;
  background-color: #147a55;
  color: #ffffff;
  border: none;
  border-radius: 7px;
  padding: 0.5rem;
  font-size: 0.8rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
}

.full-green-btn:hover {
  background-color: #0f6244;
  transform: translateY(-1px);
  box-shadow: 0 3px 8px rgba(20, 122, 85, 0.25);
}

.full-green-btn:active {
  transform: scale(0.98);
}
</style>