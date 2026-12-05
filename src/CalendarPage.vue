<script setup lang="ts">
import { ref, computed } from 'vue'
import { useAuthStore } from './stores/auth'
import { useCalendarStore, type BookingItem } from './stores/calendar'
import BookingModal from './BookingModal.vue'

const authStore = useAuthStore()
const calendarStore = useCalendarStore()

const currentUserName = computed(() => authStore.user?.fullName || 'สมชาย ใจดี')

const activeTab = ref<'calendar' | 'history' | 'manual'>('calendar')
const viewMode = ref<'month' | 'week' | 'day'>('month')
const showBookingModal = ref(false)
const toastMessage = ref('')

// ควบคุมเดือน/ปี บนปฏิทิน
const currentYear = ref(2026)
const currentMonth = ref(10)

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
  currentYear.value = 2026
  currentMonth.value = 10
  calendarStore.setSelectedDate('2026-11-16')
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

const showToast = (msg: string) => {
  toastMessage.value = msg
  setTimeout(() => {
    toastMessage.value = ''
  }, 4000)
}

const handleBookingSubmitted = () => {
  showBookingModal.value = false
  showToast('ส่งคำขอจองรถยนต์ส่วนกลางเรียบร้อยแล้ว')
}

// ==========================================
// ตัวกรองและ Frame รายละเอียด / แก้ไขคำขอ (หน้าทะเบียนประวัติการจอง)
// ==========================================
const statusFilter = ref<'ทั้งหมด' | 'รออนุมัติ' | 'อนุมัติแล้ว' | 'ไม่อนุมัติ' | 'ยกเลิก'>('ทั้งหมด')
const filterDateFrom = ref('2026-11-01')
const filterDateTo = ref('2026-12-31')
const searchBookingQuery = ref('')

const filteredHistoryBookings = computed(() => {
  return calendarStore.bookings.filter((b) => {
    if (b.requesterName !== currentUserName.value) return false
    if (statusFilter.value !== 'ทั้งหมด' && b.status !== statusFilter.value) return false
    if (filterDateFrom.value && b.date < filterDateFrom.value) return false
    if (filterDateTo.value && b.date > filterDateTo.value) return false

    const q = searchBookingQuery.value.trim().toLowerCase()
    if (q) {
      const matchId = b.id.toLowerCase().includes(q)
      const matchDest = b.destination.toLowerCase().includes(q)
      if (!matchId && !matchDest) return false
    }
    return true
  })
})

const activeDetailBooking = ref<BookingItem | null>(null)
const isEditingBooking = ref(false)
const editForm = ref({
  date: '',
  startTime: '',
  endTime: '',
  destination: '',
  purpose: '',
  passengerCount: 0,
  passengersText: ''
})
const editErrorMsg = ref('')

const openDetailDrawer = (item: BookingItem) => {
  activeDetailBooking.value = item
  isEditingBooking.value = false
  editErrorMsg.value = ''
}

const startEditDrawer = () => {
  if (!activeDetailBooking.value) return
  const b = activeDetailBooking.value
  editForm.value = {
    date: b.date,
    startTime: b.startTime,
    endTime: b.endTime,
    destination: b.destination,
    purpose: b.purpose,
    passengerCount: b.passengers.length,
    passengersText: b.passengers.join('\n')
  }
  editErrorMsg.value = ''
  isEditingBooking.value = true
}

const saveEditedBooking = () => {
  if (!activeDetailBooking.value) return
  const passengerLines = editForm.value.passengersText
    .split('\n')
    .map((line) => line.replace(/^[•\-*]\s*/, '').trim())
    .filter(Boolean)

  const res = calendarStore.updateBooking(activeDetailBooking.value.id, {
    date: editForm.value.date,
    startTime: editForm.value.startTime,
    endTime: editForm.value.endTime,
    destination: editForm.value.destination.trim(),
    purpose: editForm.value.purpose.trim(),
    passengers: passengerLines
  })

  if (!res.success) {
    editErrorMsg.value = res.message || 'ไม่สามารถบันทึกการแก้ไขได้'
    return
  }

  const updated = calendarStore.bookings.find((b) => b.id === activeDetailBooking.value?.id) || null
  activeDetailBooking.value = updated
  isEditingBooking.value = false
  showToast('บันทึกการแก้ไขคำขอเรียบร้อยแล้ว')
}

const handleCancelBooking = (id: string) => {
  calendarStore.cancelBooking(id)
  const updated = calendarStore.bookings.find((b) => b.id === id) || null
  activeDetailBooking.value = updated
  showToast(`ยกเลิกคำขอ ${id} เรียบร้อยแล้ว`)
}

const getStatusBadgeClass = (status: string) => {
  if (status === 'อนุมัติแล้ว') return 'st-approved'
  if (status === 'รออนุมัติ') return 'st-pending'
  if (status === 'ไม่อนุมัติ') return 'st-rejected'
  return 'st-cancelled'
}
</script>

<template>
  <div class="page-wrapper">
    <!-- Top Dark Green Navbar -->
    <header class="top-navbar">
      <div class="nav-brand">ระบบบริหารยานพาหนะ</div>

      <nav class="nav-links">
        <button type="button" class="nav-link-item" @click="activeTab = 'calendar'">แดชบอร์ด</button>
        <button type="button" class="nav-link-item" @click="showBookingModal = true">จองรถยนต์</button>
        <button type="button" class="nav-link-item" @click="activeTab = 'history'">ติดตามคำขอของฉัน</button>
      </nav>
    </header>

    <!-- หน้าฟอร์มจองรถยนต์ส่วนกลาง -->
    <BookingModal
      v-if="showBookingModal"
      :initial-date="calendarStore.selectedDate"
      @close="showBookingModal = false"
      @submitted="handleBookingSubmitted"
    />

    <!-- หน้าหลัก -->
    <main v-else class="main-container">
      <div v-if="toastMessage" class="toast-banner">
        <span>✅ {{ toastMessage }}</span>
        <button type="button" class="toast-close" @click="toastMessage = ''">✕</button>
      </div>

      <!-- แถบแสดงชื่อคน Login ด้านบนขวา (ตรงตามภาพต้นแบบ) -->
      <div class="top-user-bar">
        <div class="login-user-pill">
          <span class="login-user-icon">👤</span>
          <span>{{ currentUserName }}</span>
        </div>
      </div>

      <!-- แบนเนอร์ส่วนหัวสีเขียวมิ้นต์ -->
      <section class="header-card">
        <div class="header-top-row">
          <div>
            <h1 class="page-title">
              {{ activeTab === 'history' ? 'สถานะคำขอ / ทะเบียนประวัติการจอง' : 'ระบบจองรถ / ปฏิทินการใช้รถ' }}
            </h1>
            <p class="page-subtitle">ดูรายการตามวัน เวลา และกำหนดการที่เกี่ยวข้อง</p>
          </div>

          <div class="header-actions">
            <button type="button" class="btn-primary-green" @click="showBookingModal = true">
              + จองรถยนต์
            </button>
            <button
              v-if="activeTab !== 'calendar'"
              type="button"
              class="btn-outline-white"
              @click="activeTab = 'calendar'"
            >
              ← ย้อนกลับ
            </button>
          </div>
        </div>

        <!-- ปุ่มสลับแท็บย่อย -->
        <div class="sub-tabs">
          <button
            type="button"
            class="sub-tab-btn"
            :class="{ active: activeTab === 'calendar' }"
            @click="activeTab = 'calendar'"
          >
            ปฏิทินการใช้รถพยาบาล
          </button>
          <button
            type="button"
            class="sub-tab-btn"
            :class="{ active: activeTab === 'history' }"
            @click="activeTab = 'history'"
          >
            ทะเบียนประวัติการจอง
          </button>
          <button
            type="button"
            class="sub-tab-btn"
            :class="{ active: activeTab === 'manual' }"
            @click="activeTab = 'manual'"
          >
            คู่มือ
          </button>
        </div>
      </section>

      <!-- ==================================================== -->
      <!-- แท็บ 1: ปฏิทินและรายการจองประจำวัน                     -->
      <!-- ==================================================== -->
      <section v-if="activeTab === 'calendar'" class="calendar-content-grid">
        <div class="calendar-card">
          <div class="calendar-toolbar">
            <div class="nav-btn-group">
              <button type="button" class="tool-btn" @click="prevMonth">&lt;</button>
              <button type="button" class="tool-btn" @click="nextMonth">&gt;</button>
              <button type="button" class="tool-btn today-btn" @click="goToday">วันนี้</button>
            </div>

            <h2 class="month-heading">{{ currentMonthLabel }}</h2>

            <div class="view-btn-group">
              <button
                type="button"
                class="view-btn"
                :class="{ active: viewMode === 'month' }"
                @click="viewMode = 'month'"
              >
                เดือน
              </button>
              <button
                type="button"
                class="view-btn"
                :class="{ active: viewMode === 'week' }"
                @click="viewMode = 'week'"
              >
                สัปดาห์
              </button>
              <button
                type="button"
                class="view-btn"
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
                selected: cell.dateStr === calendarStore.selectedDate
              }"
              @click="handleSelectDate(cell.dateStr)"
            >
              <div v-if="cell.day" class="day-number">{{ cell.day }}</div>

              <div v-if="cell.day" class="cell-events">
                <div
                  v-for="ev in calendarStore.getBookingsByDate(cell.dateStr)"
                  :key="ev.id"
                  class="event-chip"
                >
                  <div class="event-chip-time">{{ ev.startTime }} - {{ ev.endTime }} น.</div>
                  <div class="event-chip-dest">{{ ev.destination }}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <aside class="side-detail-card">
          <h3 class="side-title">
            รายการวันที่ {{ calendarStore.formatThaiFullDate(calendarStore.selectedDate) }}
          </h3>

          <div v-if="selectedDayBookings.length === 0" class="empty-day-box">
            ไม่มีรายการขอใช้รถในวันที่เลือก
          </div>

          <div v-else class="booking-list">
            <div v-for="item in selectedDayBookings" :key="item.id" class="booking-item-card">
              <div class="booking-item-top">
                <span class="time-badge">🕒 {{ item.startTime }} - {{ item.endTime }} น.</span>
                <span class="status-badge-pill" :class="getStatusBadgeClass(item.status)">
                  <span class="dot"></span> {{ item.status }}
                </span>
              </div>

              <div class="booking-dest">📍 {{ item.destination }}</div>
              <div class="booking-meta">ผู้ขอใช้: {{ item.requesterName }} ({{ item.requesterDepartment }})</div>
              <div class="booking-meta">วัตถุประสงค์: {{ item.purpose }}</div>
              <div v-if="item.carPlate" class="booking-meta">
                รถยนต์: {{ item.carPlate }} • พขร. {{ item.driverName }}
              </div>
            </div>
          </div>
        </aside>
      </section>

      <!-- ==================================================== -->
      <!-- แท็บ 2: ทะเบียนประวัติการจอง / สถานะคำขอ (ตรงตามภาพ) -->
      <!-- ==================================================== -->
      <section v-else-if="activeTab === 'history'" class="status-page-wrapper">
        <!-- แถบปุ่มกรองสถานะ 5 ปุ่ม -->
        <div class="status-filter-pills">
          <button
            v-for="st in (['ทั้งหมด', 'รออนุมัติ', 'อนุมัติแล้ว', 'ไม่อนุมัติ', 'ยกเลิก'] as const)"
            :key="st"
            type="button"
            class="filter-pill-btn"
            :class="{ active: statusFilter === st }"
            @click="statusFilter = st"
          >
            {{ st }}
          </button>
        </div>

        <!-- การ์ดตัวกรองวันที่และช่องค้นหา -->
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

        <!-- การ์ดตารางรายการคำขอ -->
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
                  <th>จุดหมาย</th>
                  <th>ผู้โดยสาร</th>
                  <th>สถานะ</th>
                  <th class="text-center">การดำเนินการ</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="b in filteredHistoryBookings" :key="b.id">
                  <td class="bk-id-cell">{{ b.id }}</td>
                  <td>{{ calendarStore.formatThaiShortDate(b.date) }}</td>
                  <td class="bk-dest-cell">{{ b.destination }}</td>
                  <td>{{ b.passengers.length }} คน</td>
                  <td>
                    <span class="status-badge-pill" :class="getStatusBadgeClass(b.status)">
                      <span class="dot"></span> {{ b.status }}
                    </span>
                  </td>
                  <td class="text-center">
                    <button
                      type="button"
                      class="btn-view-detail"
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
      <!-- แท็บ 3: คู่มือและระเบียบปฏิบัติการขอใช้รถยนต์ส่วนกลาง   -->
      <!-- ==================================================== -->
      <section v-else-if="activeTab === 'manual'" class="manual-formal-wrapper">
        <div class="manual-doc-header">
          <div class="doc-emblem">🏛️</div>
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
              <li>
                <strong>กรณีเร่งด่วนฉุกเฉิน:</strong> หากมีความจำเป็นเร่งด่วนไม่สามารถจองล่วงหน้าตามกำหนดได้ ให้บันทึกคำขอในระบบพร้อมแจ้งหัวหน้างานยานพาหนะเพื่อพิจารณาจัดสรรรถสำรอง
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
                <strong>ตรวจสอบตารางว่างบนปฏิทิน:</strong> เข้าสู่หน้า <em>"ปฏิทินการใช้รถพยาบาล / รถส่วนกลาง"</em> เลือกวันที่ต้องการเดินทาง และตรวจสอบช่วงเวลาที่ยังไม่มีรายการจอง
              </li>
              <li>
                <strong>บันทึกแบบฟอร์มคำขอจองรถ:</strong> กดปุ่ม <strong>+ จองรถยนต์</strong> ระบุวันที่เดินทาง เวลาออก-เวลากลับ ปักหมุดสถานที่ปลายทางบนแผนที่เพื่อคำนวณระยะทาง กรอกวัตถุประสงค์ และรายชื่อผู้ร่วมเดินทางให้ครบถ้วน
              </li>
              <li>
                <strong>การพิจารณาอนุมัติและจัดสรรรถ:</strong> หัวหน้างานบริหารทั่วไป / ผู้มีอำนาจอนุมัติ จะตรวจสอบคำขอ จัดสรรหมายเลขทะเบียนรถยนต์ และมอบหมายพนักงานขับรถยนต์ประจำเที่ยววิ่ง
              </li>
              <li>
                <strong>ตรวจสอบผลการอนุมัติก่อนเดินทาง:</strong> ผู้ขอใช้สามารถตรวจสอบสถานะคำขอ ชื่อพนักงานขับรถ หมายเลขโทรศัพท์ติดต่อ และทะเบียนรถได้ที่แท็บ <strong>ทะเบียนประวัติการจอง</strong>
              </li>
            </ol>
          </div>
        </div>

        <div class="manual-footer-grid">
          <div class="manual-section-card">
            <div class="sec-title-bar">
              <span class="sec-num">หมวดที่ 3</span>
              <h3>ข้อปฏิบัติสำคัญระหว่างการเดินทางและหลังเสร็จสิ้นภารกิจ</h3>
            </div>
            <ul class="formal-list compact">
              <li>ผู้ขอใช้รถยนต์และผู้ร่วมเดินทางต้องมาพร้อมกัน ณ จุดนัดหมายก่อนเวลาออกเดินทางอย่างน้อย <strong>10 นาที</strong></li>
              <li>ห้ามมิให้เปลี่ยนแปลงเส้นทางหรือแวะสถานที่นอกเหนือจากที่ระบุในคำขอ เว้นแต่ได้รับอนุมัติจากผู้บังคับบัญชา</li>
              <li>หากมีการยกเลิกหรือเลื่อนกำหนดการเดินทาง กรุณาดำเนินการยกเลิกคำขอในระบบล่วงหน้าอย่างน้อย <strong>2 ชั่วโมง</strong> เพื่อให้หน่วยงานอื่นสามารถใช้รถทดแทนได้</li>
              <li>เมื่อเสร็จสิ้นภารกิจ ให้ผู้ขอใช้รถลงนามรับรองการใช้รถและเลขไมล์ในสมุดบันทึกประจำรถร่วมกับพนักงานขับรถทุกครั้ง</li>
            </ul>
          </div>

          <div class="contact-official-card">
            <h4>ศูนย์ประสานงานยานพาหนะ</h4>
            <p class="contact-dept">งานบริหารทั่วไป ฝ่ายบริหารทรัพยากร</p>
            <div class="contact-item">
              <span>📞 โทรศัพท์ภายใน:</span>
              <strong>1104, 1105</strong>
            </div>
            <div class="contact-item">
              <span>📱 สายด่วนจัดรถฉุกเฉิน:</span>
              <strong>081-989-XXXX</strong>
            </div>
            <div class="contact-item">
              <span>🕒 เวลาทำการ:</span>
              <strong>จันทร์ – ศุกร์ (08.30 – 16.30 น.)</strong>
            </div>
            <div class="official-note">
              * กรณีเดินทางนอกเวลาราชการหรือวันหยุดนักขัตฤกษ์ ต้องแนบสำเนาหนังสืออนุมัติไปราชการประกอบการพิจารณา
            </div>
          </div>
        </div>
      </section>
    </main>

    <!-- ==================================================== -->
    <!-- DRAWER: Frame รายละเอียดคำขอ & Frame แก้ไขคำขอ         -->
    <!-- ==================================================== -->
    <Transition name="drawer-fade">
      <div
        v-if="activeDetailBooking"
        class="drawer-backdrop"
        @click.self="activeDetailBooking = null"
      >
        <div class="drawer-panel">
          <!-- โหมดที่ 1: Frame รายละเอียดคำขอ -->
          <template v-if="!isEditingBooking">
            <div class="drawer-header">
              <div>
                <div class="drawer-bk-id">{{ activeDetailBooking.id }}</div>
                <h2 class="drawer-title">{{ activeDetailBooking.destination }}</h2>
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
                class="drawer-close-btn"
                @click="activeDetailBooking = null"
              >
                ✕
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

              <!-- ความคืบหน้า (Timeline) -->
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

                  <div class="timeline-item">
                    <div
                      class="tl-dot"
                      :class="
                        activeDetailBooking.status === 'อนุมัติแล้ว'
                          ? 'green'
                          : activeDetailBooking.status === 'ไม่อนุมัติ'
                            ? 'red'
                            : 'gray'
                      "
                    ></div>
                    <div class="tl-content">
                      <div class="tl-step-name">ผู้อนุมัติ</div>
                      <div class="tl-step-sub">
                        {{
                          activeDetailBooking.status === 'รออนุมัติ'
                            ? 'รอดำเนินการ'
                            : activeDetailBooking.status
                        }}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div
              v-if="activeDetailBooking.status === 'รออนุมัติ'"
              class="drawer-footer-actions"
            >
              <button
                type="button"
                class="btn-cancel-req"
                @click="handleCancelBooking(activeDetailBooking.id)"
              >
                ยกเลิกคำขอ
              </button>
              <button type="button" class="btn-edit-req" @click="startEditDrawer">
                ✎ แก้ไขคำขอ
              </button>
            </div>
          </template>

          <!-- โหมดที่ 2: Frame แก้ไขคำขอ -->
          <template v-else>
            <div class="drawer-header">
              <div>
                <div class="drawer-bk-id">{{ activeDetailBooking.id }}</div>
                <h2 class="drawer-title">แก้ไขคำขอ</h2>
                <div class="drawer-sub-place">{{ activeDetailBooking.destination }}</div>
              </div>
              <button
                type="button"
                class="drawer-close-btn"
                @click="isEditingBooking = false"
              >
                ✕
              </button>
            </div>

            <div class="drawer-body">
              <div v-if="editErrorMsg" class="edit-alert">{{ editErrorMsg }}</div>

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
                <label class="edit-label">สถานที่</label>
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
                class="btn-cancel-req"
                @click="isEditingBooking = false"
              >
                ยกเลิก
              </button>
              <button type="button" class="btn-save-edit" @click="saveEditedBooking">
                ✓ บันทึกการแก้ไข
              </button>
            </div>
          </template>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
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

.nav-brand {
  font-weight: 600;
  letter-spacing: 0.2px;
}

.nav-links {
  display: flex;
  align-items: center;
  gap: 1.25rem;
}

.nav-link-item {
  background: transparent;
  border: none;
  color: #d1e7dd;
  font-size: 0.78rem;
  font-family: inherit;
  cursor: pointer;
  padding: 0.25rem 0.4rem;
}

.nav-link-item:hover {
  color: #ffffff;
}

.main-container {
  max-width: 1260px;
  margin: 0 auto;
  padding: 0.9rem 1.5rem 2.5rem;
}

/* แถบชื่อคน Login ด้านบนขวาตามต้นแบบ */
.top-user-bar {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 0.65rem;
}

.login-user-pill {
  background-color: #ffffff;
  padding: 0.4rem 1.05rem;
  border-radius: 999px;
  font-size: 0.84rem;
  font-weight: 600;
  color: #1f2937;
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  box-shadow: 0 3px 10px rgba(15, 61, 46, 0.08);
  border: 1px solid #e2ece7;
}

.login-user-icon {
  color: #4f46e5;
  font-size: 0.95rem;
}

.toast-banner {
  background-color: #d1fae5;
  border: 1px solid #10b981;
  color: #065f46;
  padding: 0.7rem 1rem;
  border-radius: 10px;
  margin-bottom: 0.85rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.88rem;
  font-weight: 500;
}

.toast-close {
  background: transparent;
  border: none;
  color: #065f46;
  cursor: pointer;
  font-weight: bold;
}

.header-card {
  background: linear-gradient(120deg, #d7ede3 0%, #e6f4ee 65%, #d9efe5 100%);
  border-radius: 14px;
  padding: 1.2rem 1.5rem;
  margin-bottom: 1.15rem;
}

.header-top-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  margin-bottom: 0.95rem;
}

.page-title {
  margin: 0;
  font-size: 1.35rem;
  font-weight: 700;
  color: #0f3d2e;
}

.page-subtitle {
  margin: 0.2rem 0 0;
  font-size: 0.82rem;
  color: #4b6b5e;
}

.header-actions {
  display: flex;
  gap: 0.5rem;
}

.btn-primary-green {
  background-color: #0e6f50;
  color: #ffffff;
  border: none;
  border-radius: 8px;
  padding: 0.5rem 1rem;
  font-size: 0.82rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  box-shadow: 0 2px 6px rgba(14, 111, 80, 0.25);
}

.btn-primary-green:hover {
  background-color: #0b573e;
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
}

.sub-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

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
  transition: all 0.15s;
}

.sub-tab-btn.active {
  background-color: #0e6f50;
  color: #ffffff;
  border-color: #0e6f50;
  font-weight: 600;
}

/* ปฏิทิน */
.calendar-content-grid {
  display: grid;
  grid-template-columns: 1fr 310px;
  gap: 1.25rem;
  align-items: start;
}

.calendar-card,
.side-detail-card {
  background-color: #ffffff;
  border-radius: 14px;
  padding: 1.25rem;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.04);
}

.calendar-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
  gap: 0.5rem;
}

.nav-btn-group,
.view-btn-group {
  display: flex;
  gap: 0.3rem;
}

.tool-btn {
  background-color: #f3f4f6;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  padding: 0.3rem 0.65rem;
  font-size: 0.78rem;
  font-family: inherit;
  cursor: pointer;
  color: #374151;
}

.today-btn {
  background-color: #e6f4ee;
  color: #147a55;
  border-color: #cce3d9;
  font-weight: 600;
}

.month-heading {
  margin: 0;
  font-size: 1.15rem;
  font-weight: 700;
  color: #111827;
}

.view-btn {
  background-color: #f3f4f6;
  border: none;
  border-radius: 6px;
  padding: 0.32rem 0.7rem;
  font-size: 0.78rem;
  font-family: inherit;
  cursor: pointer;
  color: #4b5563;
}

.view-btn.active {
  background-color: #0e6f50;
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
  font-weight: 700;
  font-size: 0.78rem;
  text-align: center;
  padding: 0.55rem 0;
  border-right: 1px solid #e5e7eb;
  border-bottom: 1px solid #e5e7eb;
}

.day-cell {
  min-height: 92px;
  padding: 0.35rem;
  border-right: 1px solid #e5e7eb;
  border-bottom: 1px solid #e5e7eb;
  background-color: #ffffff;
  cursor: pointer;
  transition: background-color 0.15s;
}

.day-cell:hover:not(.empty) {
  background-color: #f7fcf9;
}

.day-cell.selected {
  background-color: #e6f4ee;
}

.day-number {
  text-align: right;
  font-size: 0.78rem;
  color: #4b5563;
  margin-bottom: 0.25rem;
}

.cell-events {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.event-chip {
  background-color: #e6f4ee;
  border-left: 3px solid #147a55;
  color: #147a55;
  border-radius: 4px;
  padding: 0.18rem 0.32rem;
  font-size: 0.66rem;
  line-height: 1.25;
}

.event-chip-time {
  font-weight: 700;
}

.event-chip-dest {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.side-title {
  margin: 0 0 0.85rem;
  font-size: 0.96rem;
  font-weight: 700;
  color: #0f3d2e;
}

.empty-day-box {
  background-color: #f9fafb;
  border: 1px dashed #d1d5db;
  border-radius: 10px;
  padding: 2.2rem 1rem;
  text-align: center;
  font-size: 0.82rem;
  color: #6b7280;
}

.booking-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.booking-item-card {
  border: 1px solid #e5e7eb;
  border-left: 4px solid #0e6f50;
  border-radius: 10px;
  padding: 0.75rem;
  background-color: #fafdfc;
}

.booking-item-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.4rem;
}

.time-badge {
  font-size: 0.78rem;
  font-weight: 700;
  color: #0f3d2e;
}

.booking-dest {
  font-size: 0.85rem;
  font-weight: 600;
  color: #111827;
  margin-bottom: 0.25rem;
}

.booking-meta {
  font-size: 0.76rem;
  color: #4b5563;
  margin-top: 0.15rem;
}

/* ==================================================== */
/* หน้าทะเบียนประวัติการจอง / สถานะคำขอ (image_535788)    */
/* ==================================================== */
.status-page-wrapper {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.status-filter-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 0.55rem;
}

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
  transition: all 0.15s ease;
}

.filter-pill-btn:hover {
  border-color: #0e6f50;
  color: #0e6f50;
}

.filter-pill-btn.active {
  background-color: #0e6f50;
  color: #ffffff;
  border-color: #0e6f50;
}

.filter-box-card {
  background-color: #ffffff;
  border-radius: 14px;
  padding: 1.15rem 1.35rem;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.04);
}

.filter-inputs-grid {
  display: grid;
  grid-template-columns: 1fr 1fr 1.35fr;
  gap: 1rem;
}

.f-label {
  display: block;
  font-size: 0.76rem;
  font-weight: 600;
  color: #4b5563;
  margin-bottom: 0.35rem;
}

.f-input {
  width: 100%;
  height: 40px;
  border: 1px solid #d1d5db;
  border-radius: 9px;
  padding: 0 0.85rem;
  font-size: 0.82rem;
  font-family: inherit;
  color: #1f2937;
  box-sizing: border-box;
}

.f-input:focus {
  outline: none;
  border-color: #0e6f50;
}

.status-table-card {
  background-color: #ffffff;
  border-radius: 14px;
  padding: 1.25rem;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.04);
}

.table-responsive {
  overflow-x: auto;
}

.status-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.84rem;
}

.status-table thead th {
  background-color: #eef6f2;
  color: #1f2937;
  font-weight: 700;
  padding: 0.85rem 1rem;
  text-align: left;
}

.status-table thead th:first-child {
  border-top-left-radius: 8px;
  border-bottom-left-radius: 8px;
}

.status-table thead th:last-child {
  border-top-right-radius: 8px;
  border-bottom-right-radius: 8px;
}

.status-table tbody td {
  padding: 0.9rem 1rem;
  border-bottom: 1px solid #f1f5f9;
  color: #374151;
}

.bk-id-cell {
  font-weight: 700;
  color: #111827;
}

.bk-dest-cell {
  font-weight: 500;
}

.text-center {
  text-align: center !important;
}

/* Status Badges ตรงตามต้นแบบ */
.status-badge-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.74rem;
  font-weight: 700;
  padding: 0.22rem 0.75rem;
  border-radius: 999px;
}

.status-badge-pill .dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}

.st-pending {
  background-color: #fef3c7;
  color: #b45309;
}
.st-pending .dot {
  background-color: #f59e0b;
}

.st-approved {
  background-color: #d1fae5;
  color: #065f46;
}
.st-approved .dot {
  background-color: #10b981;
}

.st-rejected {
  background-color: #f3f4f6;
  color: #4b5563;
}
.st-rejected .dot {
  background-color: #6b7280;
}

.st-cancelled {
  background-color: #fee2e2;
  color: #b91c1c;
}
.st-cancelled .dot {
  background-color: #ef4444;
}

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
  transition: all 0.15s ease;
}

.btn-view-detail:hover {
  background-color: #0e6f50;
  color: #ffffff;
}

/* ==================================================== */
/* DRAWER: Frame รายละเอียดคำขอ & Frame แก้ไขคำขอ         */
/* ==================================================== */
.drawer-backdrop {
  position: fixed;
  inset: 0;
  background-color: rgba(15, 23, 42, 0.45);
  backdrop-filter: blur(3px);
  z-index: 120;
  display: flex;
  justify-content: flex-end;
}

.drawer-panel {
  width: 100%;
  max-width: 440px;
  height: 100%;
  background-color: #ffffff;
  box-shadow: -10px 0 30px rgba(0, 0, 0, 0.14);
  display: flex;
  flex-direction: column;
  overflow-y: auto;
}

.drawer-header {
  padding: 1.35rem 1.5rem 1rem;
  border-bottom: 1px solid #eef2f6;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.drawer-bk-id {
  font-size: 0.8rem;
  font-weight: 600;
  color: #6b7280;
}

.drawer-title {
  margin: 0.15rem 0 0.45rem;
  font-size: 1.4rem;
  font-weight: 700;
  color: #111827;
}

.drawer-sub-place {
  font-size: 0.84rem;
  color: #6b7280;
}

.drawer-close-btn {
  background-color: #f3f4f6;
  border: none;
  color: #374151;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  font-size: 1rem;
  cursor: pointer;
}

.drawer-close-btn:hover {
  background-color: #e5e7eb;
}

.drawer-body {
  padding: 1.25rem 1.5rem;
  flex: 1;
}

.drawer-date-heading {
  font-size: 1.05rem;
  font-weight: 700;
  color: #111827;
  padding-bottom: 0.85rem;
  border-bottom: 1px solid #eef2f6;
  margin-bottom: 0.85rem;
}

.detail-spec-table {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.spec-row {
  display: grid;
  grid-template-columns: 115px 1fr;
  font-size: 0.84rem;
  align-items: start;
}

.spec-label {
  color: #6b7280;
}

.spec-val {
  color: #111827;
  font-weight: 500;
}

.passenger-bullets {
  margin: 0.3rem 0 0;
  padding-left: 1.1rem;
  color: #4b5563;
  font-weight: 400;
  line-height: 1.6;
}

/* Timeline ความคืบหน้า */
.progress-section {
  margin-top: 1.4rem;
  padding-top: 1rem;
  border-top: 1px solid #eef2f6;
}

.progress-title {
  font-size: 0.88rem;
  font-weight: 700;
  color: #111827;
  margin-bottom: 0.85rem;
}

.timeline-list {
  position: relative;
  padding-left: 1.35rem;
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
}

.timeline-list::before {
  content: '';
  position: absolute;
  left: 5px;
  top: 6px;
  bottom: 12px;
  width: 2px;
  background-color: #d1d5db;
}

.timeline-item {
  position: relative;
}

.tl-dot {
  position: absolute;
  left: -1.35rem;
  top: 4px;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 2px solid #ffffff;
  box-shadow: 0 0 0 1.5px #d1d5db;
}

.tl-dot.green {
  background-color: #0e6f50;
  box-shadow: 0 0 0 1.5px #0e6f50;
}

.tl-dot.red {
  background-color: #ef4444;
  box-shadow: 0 0 0 1.5px #ef4444;
}

.tl-dot.gray {
  background-color: #cbd5e1;
}

.tl-step-name {
  font-size: 0.84rem;
  font-weight: 700;
  color: #111827;
}

.tl-step-sub {
  font-size: 0.76rem;
  color: #6b7280;
  margin-top: 0.1rem;
}

/* ฟอร์มใน Frame แก้ไขคำขอ */
.edit-alert {
  background-color: #fef2f2;
  color: #dc2626;
  border: 1px solid #fecaca;
  padding: 0.45rem 0.75rem;
  border-radius: 8px;
  font-size: 0.78rem;
  margin-bottom: 0.85rem;
}

.edit-field-group {
  margin-bottom: 0.85rem;
}

.edit-row-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
}

.edit-label {
  display: block;
  font-size: 0.78rem;
  font-weight: 600;
  color: #374151;
  margin-bottom: 0.3rem;
}

.edit-input {
  width: 100%;
  height: 40px;
  border: 1px solid #d1d5db;
  border-radius: 9px;
  padding: 0 0.8rem;
  font-size: 0.84rem;
  font-family: inherit;
  box-sizing: border-box;
}

.edit-input.readonly {
  background-color: #f9fafb;
  color: #6b7280;
}

.edit-textarea {
  width: 100%;
  border: 1px solid #d1d5db;
  border-radius: 9px;
  padding: 0.55rem 0.75rem;
  font-size: 0.8rem;
  font-family: inherit;
  line-height: 1.5;
  box-sizing: border-box;
  resize: vertical;
}

.drawer-footer-actions {
  padding: 1rem 1.5rem;
  border-top: 1px solid #eef2f6;
  display: flex;
  justify-content: flex-end;
  gap: 0.65rem;
  background-color: #fafcfb;
}

.btn-cancel-req {
  background-color: #ffffff;
  color: #374151;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  padding: 0.5rem 1.1rem;
  font-size: 0.82rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
}

.btn-edit-req,
.btn-save-edit {
  background-color: #0e6f50;
  color: #ffffff;
  border: none;
  border-radius: 8px;
  padding: 0.5rem 1.2rem;
  font-size: 0.82rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
}

.drawer-fade-enter-active,
.drawer-fade-leave-active {
  transition: opacity 0.22s ease;
}
.drawer-fade-enter-from,
.drawer-fade-leave-to {
  opacity: 0;
}

/* หน้าคู่มือ */
.manual-formal-wrapper {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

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
  background-color: #e6f4ee;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.65rem;
  flex-shrink: 0;
}

.doc-ref-tag {
  display: inline-block;
  font-size: 0.7rem;
  font-weight: 700;
  color: #147a55;
  background-color: #e6f4ee;
  padding: 0.15rem 0.65rem;
  border-radius: 999px;
  margin-bottom: 0.3rem;
}

.doc-main-title {
  margin: 0;
  font-size: 1.2rem;
  font-weight: 700;
  color: #0f3d2e;
}

.doc-subtitle {
  margin: 0.2rem 0 0;
  font-size: 0.82rem;
  color: #4b5563;
}

.manual-grid-2col {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

.manual-footer-grid {
  display: grid;
  grid-template-columns: 1.65fr 1fr;
  gap: 1rem;
}

.manual-section-card {
  background-color: #ffffff;
  border-radius: 14px;
  padding: 1.25rem 1.4rem;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.04);
  border: 1px solid #e5ece9;
}

.sec-title-bar {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding-bottom: 0.7rem;
  margin-bottom: 0.85rem;
  border-bottom: 1px solid #eef2f0;
}

.sec-num {
  background-color: #0e6f50;
  color: #ffffff;
  font-size: 0.72rem;
  font-weight: 700;
  padding: 0.2rem 0.6rem;
  border-radius: 6px;
  white-space: nowrap;
}

.sec-title-bar h3 {
  margin: 0;
  font-size: 0.96rem;
  font-weight: 700;
  color: #0f3d2e;
}

.formal-list,
.formal-step-list {
  margin: 0;
  padding-left: 1.25rem;
  font-size: 0.82rem;
  line-height: 1.68;
  color: #374151;
}

.formal-list li,
.formal-step-list li {
  margin-bottom: 0.55rem;
}

.formal-list ul {
  margin-top: 0.25rem;
  padding-left: 1.2rem;
}

.formal-list.compact li {
  margin-bottom: 0.45rem;
}

.contact-official-card {
  background: linear-gradient(160deg, #0f3d2e 0%, #14533e 100%);
  color: #ffffff;
  border-radius: 14px;
  padding: 1.25rem 1.4rem;
  box-shadow: 0 4px 14px rgba(15, 61, 46, 0.16);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.contact-official-card h4 {
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
}

.contact-dept {
  margin: 0.2rem 0 0.85rem;
  font-size: 0.78rem;
  color: #a7f3d0;
}

.contact-item {
  display: flex;
  justify-content: space-between;
  font-size: 0.8rem;
  padding: 0.42rem 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12);
}

.official-note {
  margin-top: 0.85rem;
  background-color: rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  padding: 0.55rem 0.75rem;
  font-size: 0.72rem;
  line-height: 1.45;
  color: #ecfdf5;
}

@media (max-width: 960px) {
  .calendar-content-grid,
  .filter-inputs-grid,
  .manual-grid-2col,
  .manual-footer-grid {
    grid-template-columns: 1fr;
  }
}
</style>