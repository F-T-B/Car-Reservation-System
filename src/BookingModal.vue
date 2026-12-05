<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useAuthStore } from './stores/auth'
import { useCalendarStore } from './stores/calendar'

const props = defineProps<{
  initialDate: string
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'submitted'): void
}>()

const authStore = useAuthStore()
const calendarStore = useCalendarStore()

// ข้อมูลผู้ขอจอง (ดึงอัตโนมัติจากผู้ใช้ที่ล็อกอิน)
const requesterName = ref(authStore.user?.fullName || 'สมชาย ใจดี')
const requesterDepartment = ref(authStore.user?.department || 'กองบริหารการคลัง')

// ข้อมูลฟอร์มการเดินทาง
const travelDate = ref(props.initialDate || '2026-11-16')
const startTime = ref('08:00')
const endTime = ref('08:30')
const destination = ref('')
const purpose = ref('')
const calculatedDistance = ref('')

// ข้อมูลผู้ร่วมเดินทาง
const passengerCount = ref(0)
const passengerNames = ref<string[]>([])

// สถานะการเปิด Popup ย่อย
const showCalendarPopup = ref(false)
const showStartTimeDropdown = ref(false)
const showEndTimeDropdown = ref(false)
const showPassengerPopup = ref(false)
const showDestinationPopup = ref(false)

const timeSlots = computed(() => {
  const slots: string[] = []
  for (let h = 0; h < 24; h++) {
    const hh = String(h).padStart(2, '0')
    slots.push(`${hh}:00`)
    slots.push(`${hh}:30`)
  }
  return slots
})

const presetDestinations = [
  { name: 'สำนักงานสาธารณสุขจังหวัดขอนแก่น', distance: '12.5 กม.' },
  { name: 'ศูนย์อนามัยที่ 7 ขอนแก่น', distance: '8.2 กม.' },
  { name: '(ศบส.7) ศูนย์สนับสนุนบริการสุขภาพที่ 7', distance: '9.0 กม.' },
  { name: 'สำนักงานสาธารณสุขจังหวัดมหาสารคาม', distance: '74.0 กม.' },
  { name: 'โรงพยาบาลศรีนครินทร์ มหาวิทยาลัยขอนแก่น', distance: '6.4 กม.' }
]

watch(passengerCount, (newCount) => {
  if (newCount === 0) {
    passengerNames.value = []
  } else {
    const current = [...passengerNames.value]
    while (current.length < newCount) current.push('')
    passengerNames.value = current.slice(0, newCount)
  }
})

const popupYear = ref(Number(travelDate.value.split('-')[0]) || 2026)
const popupMonth = ref((Number(travelDate.value.split('-')[1]) || 11) - 1)

const thaiMonths = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
]

const popupMonthLabel = computed(() => `${thaiMonths[popupMonth.value]} ${popupYear.value + 543}`)

const popupCalendarDays = computed(() => {
  const firstDay = new Date(popupYear.value, popupMonth.value, 1).getDay()
  const daysInMonth = new Date(popupYear.value, popupMonth.value + 1, 0).getDate()
  const cells: Array<{ day: number | null; dateStr: string }> = []

  for (let i = 0; i < firstDay; i++) cells.push({ day: null, dateStr: '' })
  for (let d = 1; d <= daysInMonth; d++) {
    const mm = String(popupMonth.value + 1).padStart(2, '0')
    const dd = String(d).padStart(2, '0')
    cells.push({ day: d, dateStr: `${popupYear.value}-${mm}-${dd}` })
  }
  while (cells.length % 7 !== 0) cells.push({ day: null, dateStr: '' })
  return cells
})

const prevPopupMonth = () => {
  if (popupMonth.value === 0) {
    popupMonth.value = 11
    popupYear.value--
  } else {
    popupMonth.value--
  }
}

const nextPopupMonth = () => {
  if (popupMonth.value === 11) {
    popupMonth.value = 0
    popupYear.value++
  } else {
    popupMonth.value++
  }
}

const selectPopupDate = (dateStr: string) => {
  travelDate.value = dateStr
  showCalendarPopup.value = false
}

const selectPresetPlace = (place: { name: string; distance: string }) => {
  destination.value = place.name
  calculatedDistance.value = place.distance
  showDestinationPopup.value = false
}

const handleDestinationInput = () => {
  if (destination.value.trim()) {
    calculatedDistance.value = '15.0 กม. (โดยประมาณ)'
  } else {
    calculatedDistance.value = ''
  }
}

const selectPassengerNumber = (num: number) => {
  passengerCount.value = num
  showPassengerPopup.value = false
}

const handleSubmit = () => {
  if (!destination.value.trim()) {
    alert('กรุณาระบุสถานที่ปลายทาง')
    return
  }

  calendarStore.addBooking({
    date: travelDate.value,
    startTime: startTime.value,
    endTime: endTime.value,
    destination: destination.value.trim(),
    purpose: purpose.value.trim() || 'ปฏิบัติงานราชการ',
    distance: calculatedDistance.value,
    passengers: passengerNames.value.filter((n) => n.trim() !== ''),
    requesterName: requesterName.value.trim() || 'สมชาย ใจดี',
    requesterDepartment: requesterDepartment.value
  })

  emit('submitted')
}
</script>

<template>
  <div class="booking-overlay">
    <div class="top-mint-bg">
      <div class="circle-deco"></div>
    </div>

    <div class="booking-container">
      <!-- หัวข้อหน้าจองรถ + ป้ายแสดงชื่อผู้ขอจอง -->
      <div class="booking-header">
        <div class="header-left-group">
          <div class="car-icon-square">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M14 16H9m10 0h3v-3.15a1 1 0 0 0-.84-.99L16 11l-2.7-3.6a1 1 0 0 0-.8-.4H5.24a2 2 0 0 0-1.8 1.1l-.8 1.63A6 6 0 0 0 2 12.42V16h2" />
              <circle cx="6.5" cy="16.5" r="2.5" />
              <circle cx="16.5" cy="16.5" r="2.5" />
            </svg>
          </div>
          <div>
            <h1 class="booking-title">จองรถยนต์ส่วนกลาง</h1>
            <p class="booking-subtitle">ระบุข้อมูลการเดินทางและผู้ร่วมเดินทางเพื่อส่งคำขอจองรถ</p>
          </div>
        </div>

        <div class="requester-banner">
          <span class="req-label">ผู้ขอจองรถ:</span>
          <span class="req-name">👤 {{ requesterName }}</span>
          <span class="req-dept">({{ requesterDepartment }})</span>
        </div>
      </div>

      <!-- การ์ดที่ 1: ข้อมูลการเดินทาง -->
      <section class="form-card">
        <div class="card-section-header">
          <span class="section-icon">⇄</span>
          <h2>ข้อมูลการเดินทาง</h2>
        </div>

        <div class="form-grid-top">
          <!-- วันที่เดินทาง -->
          <div class="field-group">
            <label>
              วันที่เดินทาง
              <span class="hint-pill">เลือกจากปฏิทินของรถ</span>
            </label>
            <button type="button" class="input-trigger" @click="showCalendarPopup = true">
              <span class="field-icon">📅</span>
              <span>{{ calendarStore.formatThaiShortDate(travelDate) }}</span>
            </button>
          </div>

          <!-- เวลาออก -->
          <div class="field-group relative">
            <label>เวลาออก</label>
            <button
              type="button"
              class="input-trigger justify-between"
              @click="
                showStartTimeDropdown = !showStartTimeDropdown;
                showEndTimeDropdown = false
              "
            >
              <span class="flex-align">
                <span class="field-icon">🕒</span>
                <span>{{ startTime }}</span>
              </span>
              <span class="chevron">⌄</span>
            </button>

            <div v-if="showStartTimeDropdown" class="time-dropdown-box">
              <div class="time-list">
                <button
                  v-for="t in timeSlots"
                  :key="t"
                  type="button"
                  class="time-option"
                  :class="{ active: startTime === t }"
                  @click="
                    startTime = t;
                    showStartTimeDropdown = false
                  "
                >
                  {{ t }}
                </button>
              </div>
              <div class="time-dropdown-footer" @click="showStartTimeDropdown = false">
                <span>เลื่อนเพื่อดูเวลาอื่น</span>
                <span>✕</span>
              </div>
            </div>
          </div>

          <!-- เวลากลับ -->
          <div class="field-group relative">
            <label>เวลากลับ</label>
            <button
              type="button"
              class="input-trigger justify-between"
              @click="
                showEndTimeDropdown = !showEndTimeDropdown;
                showStartTimeDropdown = false
              "
            >
              <span class="flex-align">
                <span class="field-icon">🕒</span>
                <span>{{ endTime }}</span>
              </span>
              <span class="chevron">⌄</span>
            </button>

            <div v-if="showEndTimeDropdown" class="time-dropdown-box">
              <div class="time-list">
                <button
                  v-for="t in timeSlots"
                  :key="t"
                  type="button"
                  class="time-option"
                  :class="{ active: endTime === t }"
                  @click="
                    endTime = t;
                    showEndTimeDropdown = false
                  "
                >
                  {{ t }}
                </button>
              </div>
              <div class="time-dropdown-footer" @click="showEndTimeDropdown = false">
                <span>เลื่อนเพื่อดูเวลาอื่น</span>
                <span>✕</span>
              </div>
            </div>
          </div>
        </div>

        <div class="form-grid-bottom">
          <!-- สถานที่ปลายทาง -->
          <div class="field-group relative">
            <label>สถานที่ปลายทาง</label>
            <div class="destination-input-box">
              <span class="field-icon">📍</span>
              <input
                v-model="destination"
                type="text"
                placeholder="แตะเพื่อเลือกบนแผนที่..."
                @focus="showDestinationPopup = true"
                @input="handleDestinationInput"
              />
            </div>

            <div v-if="showDestinationPopup" class="place-popup">
              <div class="place-popup-header">
                <span>เลือกสถานที่ปลายทาง หรือพิมพ์ชื่อสถานที่ด้านบน</span>
                <button type="button" @click="showDestinationPopup = false">✕</button>
              </div>
              <button
                v-for="place in presetDestinations"
                :key="place.name"
                type="button"
                class="place-item"
                @click="selectPresetPlace(place)"
              >
                <span>📍 {{ place.name }}</span>
                <span class="place-dist">{{ place.distance }}</span>
              </button>
            </div>
          </div>

          <!-- ระยะทาง -->
          <div class="field-group">
            <label>ระยะทาง (คำนวณจากแผนที่)</label>
            <div class="readonly-mint-box" :class="{ hasValue: !!calculatedDistance }">
              <span>⇄</span>
              <span>{{ calculatedDistance || 'ยังไม่ได้เลือกสถานที่' }}</span>
            </div>
          </div>
        </div>

        <!-- วัตถุประสงค์การใช้รถ -->
        <div class="field-group" style="margin-top: 0.9rem">
          <label>วัตถุประสงค์ / รายละเอียดภารกิจ</label>
          <div class="destination-input-box">
            <span class="field-icon">📝</span>
            <input v-model="purpose" type="text" placeholder="ระบุรายละเอียดการไปราชการ (เช่น ประชุม, ส่งเอกสาร)" />
          </div>
        </div>
      </section>

      <!-- การ์ดที่ 2: ผู้ร่วมเดินทาง -->
      <section class="form-card">
        <div class="card-section-header">
          <span class="section-icon">👥</span>
          <h2>ผู้ร่วมเดินทาง</h2>
        </div>

        <div class="passenger-grid">
          <div class="field-group">
            <label>จำนวนผู้ร่วมเดินทาง</label>
            <button type="button" class="input-trigger justify-between" @click="showPassengerPopup = true">
              <span class="flex-align">
                <span class="field-icon">👥</span>
                <span>{{ passengerCount }} คน</span>
              </span>
              <span class="chevron">⌄</span>
            </button>
          </div>

          <div class="field-group">
            <label>รายชื่อผู้ร่วมเดินทาง</label>
            <div v-if="passengerCount === 0" class="readonly-mint-box">
              <span>👥</span>
              <span>เลือกจำนวนเพื่อแสดงช่องกรอกชื่อผู้ร่วมเดินทาง</span>
            </div>
            <div v-else class="passenger-inputs-grid">
              <input
                v-for="(_, idx) in passengerNames"
                :key="idx"
                v-model="passengerNames[idx]"
                type="text"
                class="passenger-name-input"
                :placeholder="`ชื่อ-นามสกุล ผู้ร่วมเดินทางคนที่ ${idx + 1}`"
              />
            </div>
          </div>
        </div>
      </section>

      <!-- ปุ่มยกเลิก & ส่งคำขอจอง -->
      <div class="action-footer">
        <button type="button" class="cancel-btn" @click="emit('close')">ยกเลิก</button>
        <button type="button" class="submit-booking-btn" @click="handleSubmit">
          <span>➤</span> ส่งคำขอจอง
        </button>
      </div>
    </div>

    <!-- POPUP 1: Calendar Popup เลือกวันที่ -->
    <div v-if="showCalendarPopup" class="modal-backdrop" @click.self="showCalendarPopup = false">
      <div class="calendar-popup-card">
        <div class="popup-top-bar">
          <h3>ปฏิทินการขอใช้รถยนต์</h3>
          <button type="button" class="close-x-btn" @click="showCalendarPopup = false">✕</button>
        </div>

        <div class="popup-cal-toolbar">
          <div class="popup-nav-btns">
            <button type="button" @click="prevPopupMonth">&lt;</button>
            <button type="button" @click="nextPopupMonth">&gt;</button>
            <button type="button" @click="selectPopupDate('2026-11-27')">วันนี้</button>
          </div>
          <div class="popup-month-title">{{ popupMonthLabel }}</div>
          <div class="popup-view-pills">
            <span class="active">เดือน</span>
            <span>สัปดาห์</span>
            <span>วัน</span>
          </div>
        </div>

        <div class="popup-cal-grid">
          <div class="popup-weekday" v-for="d in ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.']" :key="d">
            {{ d }}
          </div>
          <div
            v-for="(cell, i) in popupCalendarDays"
            :key="i"
            class="popup-day-cell"
            :class="{
              empty: !cell.day,
              selected: cell.dateStr === travelDate
            }"
            @click="cell.day && selectPopupDate(cell.dateStr)"
          >
            <div v-if="cell.day" class="popup-day-num">{{ cell.day }}</div>
            <div
              v-for="ev in calendarStore.getBookingsByDate(cell.dateStr).slice(0, 1)"
              :key="ev.id"
              class="popup-mini-event"
            >
              {{ ev.startTime }} - {{ ev.endTime }} น.<br />
              {{ ev.destination }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- POPUP 2: เลือกจำนวนผู้ร่วมเดินทาง -->
    <div v-if="showPassengerPopup" class="modal-backdrop" @click.self="showPassengerPopup = false">
      <div class="passenger-popup-card">
        <div class="passenger-popup-header">
          <div class="flex-align" style="gap: 0.75rem">
            <div class="popup-green-icon">👥</div>
            <div>
              <h3>จำนวนผู้ร่วมเดินทาง</h3>
              <p>เลือกจำนวนคนที่เดินทางไปด้วย</p>
            </div>
          </div>
          <button type="button" class="close-x-btn" @click="showPassengerPopup = false">✕</button>
        </div>

        <div class="passenger-options-list">
          <button
            type="button"
            class="passenger-option-btn"
            :class="{ active: passengerCount === 0 }"
            @click="selectPassengerNumber(0)"
          >
            ไม่มีผู้ร่วมเดินทาง
          </button>
          <button
            v-for="num in [1, 2, 3, 4, 5, 6]"
            :key="num"
            type="button"
            class="passenger-option-btn"
            :class="{ active: passengerCount === num }"
            @click="selectPassengerNumber(num)"
          >
            {{ num }} คน
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.booking-overlay {
  position: relative;
  min-height: calc(100vh - 52px);
  background-color: #f4f7f6;
  padding: 1.5rem 1.75rem 2.5rem;
}

.top-mint-bg {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 220px;
  background-color: #d9ece4;
  z-index: 0;
  overflow: hidden;
}

.circle-deco {
  position: absolute;
  top: -50px;
  right: 10%;
  width: 260px;
  height: 260px;
  border-radius: 50%;
  background-color: rgba(255, 255, 255, 0.28);
}

.booking-container {
  position: relative;
  z-index: 1;
  max-width: 1080px;
  margin: 0 auto;
}

.booking-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.header-left-group {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.requester-banner {
  background-color: #ffffff;
  border: 1px solid #cce3d9;
  padding: 0.5rem 1rem;
  border-radius: 999px;
  font-size: 0.82rem;
  display: flex;
  align-items: center;
  gap: 0.4rem;
  box-shadow: 0 2px 8px rgba(13, 59, 40, 0.06);
}

.req-label {
  color: #6b7280;
}

.req-name {
  font-weight: 700;
  color: #147a55;
}

.req-dept {
  color: #4b5563;
  font-size: 0.75rem;
}

.car-icon-square {
  width: 52px;
  height: 52px;
  background-color: #ffffff;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #0d3b28;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
}

.car-icon-square svg {
  width: 28px;
  height: 28px;
}

.booking-title {
  font-size: 1.5rem;
  font-weight: 700;
  color: #0d3b28;
  margin: 0 0 0.2rem;
}

.booking-subtitle {
  font-size: 0.85rem;
  color: #3d6353;
  margin: 0;
}

.form-card {
  background-color: #ffffff;
  border-radius: 16px;
  padding: 1.5rem 1.75rem;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.04);
  margin-bottom: 1.25rem;
}

.card-section-header {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  margin-bottom: 1.25rem;
}

.section-icon {
  width: 30px;
  height: 30px;
  background-color: #e6f4ee;
  color: #147a55;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.95rem;
}

.card-section-header h2 {
  font-size: 1.05rem;
  font-weight: 700;
  color: #0d3b28;
  margin: 0;
}

.form-grid-top {
  display: grid;
  grid-template-columns: 1.5fr 1fr 1fr;
  gap: 1rem;
  margin-bottom: 1rem;
}

.form-grid-bottom {
  display: grid;
  grid-template-columns: 1fr 1.15fr;
  gap: 1rem;
}

.passenger-grid {
  display: grid;
  grid-template-columns: 280px 1fr;
  gap: 1rem;
}

.field-group {
  display: flex;
  flex-direction: column;
}

.relative {
  position: relative;
}

.field-group label {
  font-size: 0.8rem;
  font-weight: 600;
  color: #374151;
  margin-bottom: 0.45rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.hint-pill {
  background-color: #e6f4ee;
  color: #147a55;
  font-size: 0.7rem;
  font-weight: 500;
  padding: 0.15rem 0.6rem;
  border-radius: 999px;
}

.input-trigger {
  height: 44px;
  background-color: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 0 0.9rem;
  font-size: 0.875rem;
  font-family: inherit;
  color: #1f2937;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  cursor: pointer;
  transition: all 0.2s ease;
}

.input-trigger:hover {
  border-color: #147a55;
  background-color: #f9fdfb;
}

.justify-between {
  justify-content: space-between;
}

.flex-align {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.field-icon {
  color: #147a55;
  font-size: 0.95rem;
}

.chevron {
  color: #6b7280;
  font-size: 1rem;
}

.destination-input-box {
  height: 44px;
  background-color: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 0 0.9rem;
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.destination-input-box:focus-within {
  border-color: #147a55;
  box-shadow: 0 0 0 3px rgba(20, 122, 85, 0.12);
}

.destination-input-box input {
  border: none;
  outline: none;
  width: 100%;
  font-size: 0.875rem;
  font-family: inherit;
  color: #1f2937;
}

.readonly-mint-box {
  min-height: 44px;
  background-color: #e6f4ee;
  border-radius: 10px;
  padding: 0 1rem;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-size: 0.85rem;
  color: #5b8272;
}

.readonly-mint-box.hasValue {
  color: #0d3b28;
  font-weight: 600;
}

.passenger-inputs-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 0.6rem;
}

.passenger-name-input {
  height: 42px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  padding: 0 0.8rem;
  font-size: 0.85rem;
  font-family: inherit;
}

.place-popup {
  position: absolute;
  top: 74px;
  left: 0;
  right: 0;
  background-color: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
  z-index: 30;
  overflow: hidden;
}

.place-popup-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.55rem 0.9rem;
  background-color: #f3f4f6;
  font-size: 0.75rem;
  color: #4b5563;
}

.place-popup-header button {
  background: none;
  border: none;
  cursor: pointer;
}

.place-item {
  width: 100%;
  background: #ffffff;
  border: none;
  border-bottom: 1px solid #f3f4f6;
  padding: 0.6rem 0.9rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.82rem;
  font-family: inherit;
  text-align: left;
  cursor: pointer;
}

.place-item:hover {
  background-color: #eef7f3;
}

.place-dist {
  font-size: 0.75rem;
  color: #147a55;
  font-weight: 600;
}

.time-dropdown-box {
  position: absolute;
  top: 74px;
  left: 0;
  right: 0;
  background-color: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.14);
  z-index: 40;
  overflow: hidden;
}

.time-list {
  max-height: 240px;
  overflow-y: auto;
  padding: 0.35rem 0;
}

.time-option {
  width: 100%;
  background: transparent;
  border: none;
  padding: 0.45rem 1rem;
  text-align: left;
  font-size: 0.85rem;
  font-family: inherit;
  color: #374151;
  cursor: pointer;
}

.time-option:hover,
.time-option.active {
  background-color: #e6f4ee;
  color: #147a55;
  font-weight: 600;
}

.time-dropdown-footer {
  background-color: #e6f4ee;
  color: #147a55;
  padding: 0.45rem 0.85rem;
  font-size: 0.72rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  cursor: pointer;
}

.action-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.85rem;
  margin-top: 1.25rem;
}

.cancel-btn {
  background-color: #ffffff;
  border: 1px solid #e5e7eb;
  color: #374151;
  padding: 0.65rem 1.75rem;
  border-radius: 10px;
  font-size: 0.9rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
}

.submit-booking-btn {
  background-color: #147a55;
  border: none;
  color: #ffffff;
  padding: 0.65rem 2rem;
  border-radius: 10px;
  font-size: 0.9rem;
  font-weight: 600;
  font-family: inherit;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(20, 122, 85, 0.25);
}

.submit-booking-btn:hover {
  background-color: #0f6244;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  background-color: rgba(15, 23, 42, 0.45);
  backdrop-filter: blur(2px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
  padding: 1rem;
}

.calendar-popup-card {
  background-color: #ffffff;
  width: 100%;
  max-width: 680px;
  border-radius: 16px;
  padding: 1.25rem 1.5rem;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.18);
}

.popup-top-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.popup-top-bar h3 {
  margin: 0;
  font-size: 1rem;
}

.close-x-btn {
  background-color: #e6f4ee;
  border: none;
  color: #147a55;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 700;
}

.popup-cal-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.85rem;
}

.popup-nav-btns {
  display: flex;
  gap: 0.3rem;
}

.popup-nav-btns button {
  background-color: #f3f4f6;
  border: none;
  border-radius: 6px;
  padding: 0.3rem 0.65rem;
  font-family: inherit;
  font-size: 0.8rem;
  cursor: pointer;
}

.popup-month-title {
  font-weight: 700;
  font-size: 1.05rem;
}

.popup-view-pills {
  display: flex;
  background-color: #f3f4f6;
  padding: 2px;
  border-radius: 6px;
  font-size: 0.75rem;
}

.popup-view-pills span {
  padding: 0.25rem 0.65rem;
  border-radius: 5px;
  color: #4b5563;
}

.popup-view-pills span.active {
  background-color: #147a55;
  color: #ffffff;
  font-weight: 600;
}

.popup-cal-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  border-top: 1px solid #e5e7eb;
  border-left: 1px solid #e5e7eb;
  border-radius: 8px;
  overflow: hidden;
}

.popup-weekday {
  background-color: #eef7f3;
  color: #147a55;
  font-size: 0.75rem;
  font-weight: 600;
  text-align: center;
  padding: 0.45rem 0;
  border-right: 1px solid #e5e7eb;
  border-bottom: 1px solid #e5e7eb;
}

.popup-day-cell {
  min-height: 68px;
  padding: 0.3rem;
  border-right: 1px solid #e5e7eb;
  border-bottom: 1px solid #e5e7eb;
  cursor: pointer;
}

.popup-day-cell.selected {
  background-color: #e6f4ee;
  box-shadow: inset 0 0 0 1.5px #147a55;
}

.popup-day-cell.empty {
  background-color: #fafafa;
  cursor: default;
}

.popup-day-num {
  text-align: right;
  font-size: 0.75rem;
  color: #4b5563;
  margin-bottom: 0.2rem;
}

.popup-mini-event {
  background-color: #e6f4ee;
  color: #147a55;
  font-size: 0.6rem;
  padding: 2px 4px;
  border-radius: 4px;
  line-height: 1.2;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.passenger-popup-card {
  background-color: #ffffff;
  width: 100%;
  max-width: 340px;
  border-radius: 16px;
  padding: 1.25rem;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.18);
}

.passenger-popup-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 1rem;
}

.popup-green-icon {
  width: 36px;
  height: 36px;
  background-color: #e6f4ee;
  color: #147a55;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.passenger-popup-header h3 {
  margin: 0;
  font-size: 0.95rem;
}

.passenger-popup-header p {
  margin: 0.15rem 0 0;
  font-size: 0.75rem;
  color: #6b7280;
}

.passenger-options-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.passenger-option-btn {
  width: 100%;
  background-color: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 0.65rem 1rem;
  text-align: left;
  font-size: 0.85rem;
  font-family: inherit;
  color: #374151;
  cursor: pointer;
}

.passenger-option-btn.active {
  background-color: #e6f4ee;
  border-color: #147a55;
  color: #147a55;
  font-weight: 600;
}
</style>