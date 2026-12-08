<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useCalendarStore } from '../stores/calendar'
import { useStaffFleetStore } from '../stores/staffFleet'

const calendarStore = useCalendarStore()
const staffStore = useStaffFleetStore()

// ควบคุมโหมดการแสดงผลระหว่าง 2 หน้า:
// 'overview' = หน้าแรก "รายการรออนุมัติ"
// 'detail'   = หน้า "รายละเอียดและอนุมัติคำขอ" (3 การ์ดเต็มรูปแบบ)
const viewMode = ref<'overview' | 'detail'>('overview')

// รายการรออนุมัติสำหรับตารางหน้าแรก
const pendingList = computed(() =>
  calendarStore.bookings.filter((b) => b.status === 'รออนุมัติ')
)

// ตัวกรองสถานะ 3 ปุ่มในหน้า "รายละเอียดและอนุมัติคำขอ"
type StatusFilter = 'รออนุมัติ' | 'อนุมัติแล้ว' | 'ไม่อนุมัติ'
const statusFilter = ref<StatusFilter>('รออนุมัติ')

const filteredBookings = computed(() =>
  calendarStore.bookings.filter((b) => b.status === statusFilter.value)
)

const selectedBookingId = ref<string>(pendingList.value[0]?.id || '')

// กดปุ่ม "ดูรายละเอียด" จากหน้าแรก -> สลับไปยังหน้า 3 การ์ดอย่างนุ่มนวล
const openDetailView = (bookingId: string) => {
  statusFilter.value = 'รออนุมัติ'
  selectedBookingId.value = bookingId
  viewMode.value = 'detail'
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

// กดปุ่มย้อนกลับ -> สลับกลับหน้า "รายการรออนุมัติ"
const backToOverview = () => {
  viewMode.value = 'overview'
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

watch(filteredBookings, (list) => {
  if (list.length > 0 && !list.some((item) => item.id === selectedBookingId.value)) {
    selectedBookingId.value = list[0]?.id || ''
  }
})

const selectedBooking = computed(() =>
  calendarStore.bookings.find((b) => b.id === selectedBookingId.value) || null
)

// ฟอร์มจัดสรรรถและผลการพิจารณา
const assignCarPlate = ref('กย 1234 (รถเก๋ง)')
const assignDriverName = ref('นายสมหมาย ใจซื่อ')
const decisionRemark = ref('')

watch(
  selectedBooking,
  (bk) => {
    if (!bk) return
    assignCarPlate.value = bk.carPlate || 'กย 1234 (รถเก๋ง)'
    assignDriverName.value = bk.driverName || 'นายสมหมาย ใจซื่อ'
    decisionRemark.value = ''
  },
  { immediate: true }
)

const handleApprove = () => {
  if (!selectedBooking.value) return
  const targetId = selectedBooking.value.id
  selectedBooking.value.status = 'อนุมัติแล้ว'
  selectedBooking.value.carPlate = assignCarPlate.value
  selectedBooking.value.driverName = assignDriverName.value

  staffStore.pushNotification(
    'อนุมัติคำขอเรียบร้อย',
    `อนุมัติคำขอ ${targetId} และจัดสรรรถ ${assignCarPlate.value} เรียบร้อยแล้ว`,
    'success'
  )

  // หากไม่เหลือรายการรออนุมัติแล้ว ให้สลับกลับหน้าหลักอย่างนุ่มนวล
  if (pendingList.value.length === 0) {
    setTimeout(() => {
      viewMode.value = 'overview'
    }, 450)
  }
}

const handleReject = () => {
  if (!selectedBooking.value) return
  if (!decisionRemark.value.trim()) {
    staffStore.pushNotification(
      'กรุณาระบุเหตุผลประกอบ',
      'กรุณากรอกความคิดเห็นหรือเหตุผลประกอบก่อนกดไม่อนุมัติ',
      'warning'
    )
    return
  }

  const targetId = selectedBooking.value.id
  selectedBooking.value.status = 'ไม่อนุมัติ'

  staffStore.pushNotification(
    'บันทึกผลการพิจารณาแล้ว',
    `บันทึกสถานะ "ไม่อนุมัติ" สำหรับคำขอ ${targetId} เรียบร้อย`,
    'warning'
  )

  if (pendingList.value.length === 0) {
    setTimeout(() => {
      viewMode.value = 'overview'
    }, 450)
  }
}
</script>

<template>
  <div class="formal-approval-container">
    <!-- สลับระหว่าง 2 หน้าด้วย Smooth Transition -->
    <Transition name="formal-page-morph" mode="out-in">
      <!-- ==================================================== -->
      <!-- ขั้นที่ 1: หน้ารายการรออนุมัติ (ตารางหลักตามภาพแรก)    -->
      <!-- ==================================================== -->
      <div v-if="viewMode === 'overview'" key="overview-step" class="step-wrapper">
        <div class="white-sheet-card formal-elevation">
          <div class="overview-card-bar">
            <div>
              <h2 class="formal-card-heading">รายการรออนุมัติ</h2>
              <p class="formal-card-sub">
                คำขอใช้รถยนต์ส่วนกลางที่อยู่ระหว่างรอตรวจสอบและจัดสรรยานพาหนะ
              </p>
            </div>
            <span class="pending-pill-counter">
              รอพิจารณา {{ pendingList.length }} รายการ
            </span>
          </div>

          <div v-if="pendingList.length === 0" class="empty-state-box">
            ไม่มีรายการคำขอใช้รถที่รออนุมัติในขณะนี้
          </div>

          <div v-else class="table-scroll">
            <table class="clean-gov-table formal-table">
              <thead>
                <tr>
                  <th>เลขคำขอ</th>
                  <th>ผู้ขอ</th>
                  <th>วันที่เดินทาง</th>
                  <th>ผู้โดยสาร</th>
                  <th class="text-center">การดำเนินการ</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="req in pendingList" :key="req.id" class="formal-hover-row">
                  <td class="font-semibold">{{ req.id }}</td>
                  <td>{{ req.requesterName }}</td>
                  <td>{{ calendarStore.formatThaiShortDate(req.date) }}</td>
                  <td>{{ req.passengers.length }} คน</td>
                  <td class="text-center">
                    <button
                      type="button"
                      class="btn-outline-detail gov-btn"
                      @click="openDetailView(req.id)"
                    >
                      ดูรายละเอียด
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- ==================================================== -->
      <!-- ขั้นที่ 2: หน้ารายละเอียดและอนุมัติคำขอ (3 การ์ดทางการ) -->
      <!-- ==================================================== -->
      <div v-else key="detail-step" class="approval-page-stack">
        <!-- แถบหัวข้อทางการ + ปุ่มย้อนกลับ -->
        <div class="detail-top-banner">
          <div>
            <h2 class="detail-main-title">รายละเอียดและอนุมัติคำขอ</h2>
            <p class="detail-main-sub">
              ตรวจสอบข้อมูลคำขอใช้รถ ความพร้อมของยานพาหนะ และบันทึกผลการพิจารณาอนุมัติ
            </p>
          </div>
          <button type="button" class="btn-back-formal gov-btn" @click="backToOverview">
            ← กลับหน้ารายการรออนุมัติ
          </button>
        </div>

        <!-- การ์ดที่ 1: รายการคำขอรออนุมัติ -->
        <div class="white-sheet-card formal-elevation">
          <div class="card-section-header">
            <h3 class="section-numbered-title">1 รายการคำขอรออนุมัติ</h3>

            <div class="status-filter-pills">
              <button
                type="button"
                class="filter-pill-btn gov-btn"
                :class="{ active: statusFilter === 'รออนุมัติ' }"
                @click="statusFilter = 'รออนุมัติ'"
              >
                รออนุมัติ
              </button>
              <button
                type="button"
                class="filter-pill-btn gov-btn"
                :class="{ active: statusFilter === 'อนุมัติแล้ว' }"
                @click="statusFilter = 'อนุมัติแล้ว'"
              >
                อนุมัติแล้ว
              </button>
              <button
                type="button"
                class="filter-pill-btn gov-btn"
                :class="{ active: statusFilter === 'ไม่อนุมัติ' }"
                @click="statusFilter = 'ไม่อนุมัติ'"
              >
                ไม่อนุมัติ
              </button>
            </div>
          </div>

          <div v-if="filteredBookings.length === 0" class="empty-state-box">
            ไม่มีรายการคำขอในสถานะ "{{ statusFilter }}"
          </div>

          <div v-else class="table-scroll">
            <table class="clean-gov-table">
              <thead>
                <tr>
                  <th>เลขที่คำขอ</th>
                  <th>ผู้ขอใช้รถ</th>
                  <th>วันเดินทาง</th>
                  <th>จุดหมาย</th>
                  <th>ผู้โดยสาร</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="item in filteredBookings"
                  :key="item.id"
                  class="selectable-row"
                  :class="{ 'row-selected': selectedBookingId === item.id }"
                  @click="selectedBookingId = item.id"
                >
                  <td class="font-semibold">{{ item.id }}</td>
                  <td>{{ item.requesterName }}</td>
                  <td>{{ calendarStore.formatThaiShortDate(item.date) }}</td>
                  <td>{{ item.destination }}</td>
                  <td>{{ item.passengers.length }} คน</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- การ์ดที่ 2: รายละเอียดคำขอที่เลือก -->
        <div v-if="selectedBooking" class="white-sheet-card formal-elevation">
          <div class="detail-header-row">
            <h3 class="section-numbered-title">
              2 รายละเอียดคำขอที่เลือก • {{ selectedBooking.id }}
            </h3>
            <span
              class="status-chip"
              :class="
                selectedBooking.status === 'อนุมัติแล้ว'
                  ? 'chip-free'
                  : selectedBooking.status === 'ไม่อนุมัติ'
                    ? 'chip-busy'
                    : 'chip-warn'
              "
            >
              {{ selectedBooking.status }}
            </span>
          </div>

          <!-- หมวดย่อย 1: ข้อมูลผู้ขอ -->
          <div class="detail-group-block">
            <div class="group-caption">ข้อมูลผู้ขอ</div>
            <div class="three-col-info">
              <div class="info-cell">
                <span class="cell-label">ชื่อผู้ขอ</span>
                <strong class="cell-val">{{ selectedBooking.requesterName }}</strong>
              </div>
              <div class="info-cell">
                <span class="cell-label">หน่วยงาน</span>
                <strong class="cell-val">{{ selectedBooking.requesterDepartment }}</strong>
              </div>
              <div class="info-cell">
                <span class="cell-label">วันที่ส่งคำขอ</span>
                <strong class="cell-val">{{ calendarStore.formatThaiShortDate(selectedBooking.date) }}</strong>
              </div>
            </div>
          </div>

          <!-- หมวดย่อย 2: ข้อมูลการเดินทาง -->
          <div class="detail-group-block">
            <div class="group-caption">ข้อมูลการเดินทาง</div>
            <div class="three-col-info">
              <div class="info-cell">
                <span class="cell-label">วันเวลาไป-กลับ</span>
                <strong class="cell-val">
                  {{ calendarStore.formatThaiShortDate(selectedBooking.date) }}
                  {{ selectedBooking.startTime }}-{{ selectedBooking.endTime }} น.
                </strong>
              </div>
              <div class="info-cell">
                <span class="cell-label">จุดหมาย</span>
                <strong class="cell-val">{{ selectedBooking.destination }}</strong>
              </div>
              <div class="info-cell">
                <span class="cell-label">วัตถุประสงค์</span>
                <strong class="cell-val">{{ selectedBooking.purpose }}</strong>
              </div>
            </div>
          </div>

          <!-- หมวดย่อย 3: ข้อมูลผู้โดยสาร -->
          <div class="detail-group-block">
            <div class="group-caption">ข้อมูลผู้โดยสาร</div>
            <div class="three-col-info">
              <div class="info-cell">
                <span class="cell-label">จำนวนผู้โดยสาร</span>
                <strong class="cell-val">{{ selectedBooking.passengers.length }} คน</strong>
              </div>
              <div class="info-cell span-two-cols">
                <span class="cell-label">รายชื่อผู้ร่วมเดินทาง</span>
                <strong class="cell-val">{{ selectedBooking.passengers.join(', ') }}</strong>
              </div>
            </div>
          </div>

          <!-- หมวดย่อย 4: ข้อมูลรถและการจัดสรร -->
          <div class="detail-group-block">
            <div class="group-caption">ข้อมูลรถ</div>
            <div class="three-col-info">
              <div class="info-cell">
                <span class="cell-label">ความพร้อมของรถ</span>
                <div>
                  <span class="status-chip chip-free">ว่างในช่วงเวลานี้</span>
                </div>
              </div>
              <div class="info-cell">
                <span class="cell-label">รถที่จัดสรร</span>
                <select
                  v-if="selectedBooking.status === 'รออนุมัติ'"
                  v-model="assignCarPlate"
                  class="gov-input-box compact-select"
                >
                  <option
                    v-for="car in staffStore.fleetVehicles"
                    :key="car.id"
                    :value="`${car.plate} (${car.type})`"
                  >
                    {{ car.plate }} ({{ car.type }} - {{ car.seats }} ที่นั่ง)
                  </option>
                </select>
                <strong v-else class="cell-val">
                  {{ selectedBooking.carPlate || 'ยังไม่จัดสรร' }}
                </strong>
              </div>
              <div class="info-cell">
                <span class="cell-label">พนักงานขับรถ (พขร.)</span>
                <select
                  v-if="selectedBooking.status === 'รออนุมัติ'"
                  v-model="assignDriverName"
                  class="gov-input-box compact-select"
                >
                  <option value="นายสมหมาย ใจซื่อ">นายสมหมาย ใจซื่อ</option>
                  <option value="นายประเสริฐ ขับดี">นายประเสริฐ ขับดี</option>
                  <option value="นายมานะ ปลอดภัย">นายมานะ ปลอดภัย</option>
                </select>
                <strong v-else class="cell-val">
                  {{ selectedBooking.driverName || '-' }}
                </strong>
              </div>
            </div>
          </div>

          <!-- หมวดย่อย 5: ข้อมูลประกอบการพิจารณา -->
          <div class="detail-group-block no-border-bottom">
            <div class="group-caption">ข้อมูลประกอบการพิจารณา</div>
            <div class="three-col-info">
              <div class="info-cell">
                <span class="cell-label">คำขออื่นในวันเดียวกัน</span>
                <strong class="cell-val">ไม่มี</strong>
              </div>
              <div class="info-cell">
                <span class="cell-label">เอกสารแนบ</span>
                <strong class="cell-val">ไม่มีเอกสารแนบ</strong>
              </div>
            </div>
          </div>
        </div>

        <!-- การ์ดที่ 3: ผลการพิจารณาคำขอ -->
        <div
          v-if="selectedBooking && selectedBooking.status === 'รออนุมัติ'"
          class="white-sheet-card formal-elevation"
        >
          <h3 class="section-numbered-title" style="margin-bottom: 0.95rem">
            3 ผลการพิจารณาคำขอ
          </h3>

          <div class="decision-form-box">
            <label class="cell-label">ความคิดเห็น / เหตุผลประกอบ</label>
            <textarea
              v-model="decisionRemark"
              rows="3"
              class="gov-textarea-box"
              placeholder="ระบุเหตุผลหรือรายละเอียดเพิ่มเติม..."
            ></textarea>

            <div class="decision-btn-row">
              <button type="button" class="btn-solid-green gov-btn" @click="handleApprove">
                อนุมัติ
              </button>
              <button type="button" class="btn-outline-green gov-btn" @click="handleReject">
                ไม่อนุมัติ
              </button>
            </div>

            <p class="decision-helper-note">
              ผู้มีอำนาจพิจารณาอนุมัติสามารถตรวจสอบความพร้อมของรถและระบุเหตุผลประกอบการพิจารณาได้ชัดเจน
            </p>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
/* ==================================================== */
/* Smooth Page Transition (นุ่มนวลและเป็นทางการ)         */
/* ==================================================== */
.formal-page-morph-enter-active {
  transition:
    opacity 0.34s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.34s cubic-bezier(0.22, 1, 0.36, 1);
}

.formal-page-morph-leave-active {
  transition:
    opacity 0.22s cubic-bezier(0.4, 0, 1, 1),
    transform 0.22s cubic-bezier(0.4, 0, 1, 1);
}

.formal-page-morph-enter-from {
  opacity: 0;
  transform: translateY(14px) scale(0.992);
}

.formal-page-morph-leave-to {
  opacity: 0;
  transform: translateY(-10px) scale(0.995);
}

/* ==================================================== */
/* ขั้นที่ 1: หน้ารายการรออนุมัติ                        */
/* ==================================================== */
.formal-elevation {
  border: 1px solid #dfece7;
  box-shadow: 0 8px 26px rgba(13, 59, 50, 0.055);
}

.overview-card-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.75rem;
  padding-bottom: 1rem;
  margin-bottom: 0.5rem;
  border-bottom: 1px solid #eef2f3;
}

.formal-card-heading {
  margin: 0;
  font-size: 1.08rem;
  font-weight: 700;
  color: #0d3b32;
}

.formal-card-sub {
  margin: 0.2rem 0 0;
  font-size: 0.78rem;
  color: #6b7280;
}

.pending-pill-counter {
  background-color: #fef3c7;
  color: #92400e;
  border: 1px solid #fde68a;
  font-size: 0.76rem;
  font-weight: 600;
  padding: 0.28rem 0.85rem;
  border-radius: 999px;
}

.formal-hover-row {
  transition: background-color 0.18s ease;
}

.formal-hover-row:hover {
  background-color: #f6fbf9;
}

/* ==================================================== */
/* ขั้นที่ 2: หน้ารายละเอียดและอนุมัติคำขอ                */
/* ==================================================== */
.approval-page-stack {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.detail-top-banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.85rem;
  background-color: rgba(255, 255, 255, 0.88);
  backdrop-filter: blur(6px);
  border: 1px solid #d5e7e0;
  border-radius: 14px;
  padding: 1rem 1.4rem;
}

.detail-main-title {
  margin: 0;
  font-size: 1.15rem;
  font-weight: 700;
  color: #0d3b32;
}

.detail-main-sub {
  margin: 0.2rem 0 0;
  font-size: 0.78rem;
  color: #4b5563;
}

.btn-back-formal {
  background-color: #ffffff;
  color: #0e6f50;
  border: 1px solid #b5d7cb;
  border-radius: 9px;
  padding: 0.48rem 1rem;
  font-size: 0.8rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
}

.btn-back-formal:hover {
  background-color: #f0faf6;
  border-color: #0e6f50;
}

.card-section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.section-numbered-title {
  margin: 0;
  font-size: 1.02rem;
  font-weight: 700;
  color: #0d3b32;
}

.status-filter-pills {
  display: flex;
  align-items: center;
  gap: 0.45rem;
}

.filter-pill-btn {
  background-color: #ffffff;
  border: 1px solid #d5e2dd;
  color: #4b5563;
  border-radius: 999px;
  padding: 0.3rem 0.9rem;
  font-size: 0.76rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
}

.filter-pill-btn:hover {
  border-color: #0e6f50;
  color: #0e6f50;
}

.filter-pill-btn.active {
  background-color: #0e6f50;
  border-color: #0e6f50;
  color: #ffffff;
}

.detail-header-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1.1rem;
}

.detail-group-block {
  padding: 0.95rem 0;
  border-bottom: 1px solid #eef2f3;
}

.detail-group-block.no-border-bottom {
  border-bottom: none;
  padding-bottom: 0.2rem;
}

.group-caption {
  font-size: 0.75rem;
  font-weight: 600;
  color: #6b7280;
  margin-bottom: 0.65rem;
}

.three-col-info {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1rem 1.5rem;
}

.info-cell {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.info-cell.span-two-cols {
  grid-column: span 2;
}

.cell-label {
  font-size: 0.75rem;
  color: #6b7280;
}

.cell-val {
  font-size: 0.88rem;
  font-weight: 600;
  color: #111827;
}

.compact-select {
  height: 36px;
  font-size: 0.82rem;
  max-width: 260px;
}

.decision-form-box {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

.gov-textarea-box {
  width: 100%;
  border: 1px solid #d1d5db;
  border-radius: 10px;
  padding: 0.75rem 0.95rem;
  font-size: 0.85rem;
  font-family: inherit;
  color: #111827;
  resize: vertical;
  box-sizing: border-box;
}

.gov-textarea-box:focus {
  outline: none;
  border-color: #0e6f50;
  box-shadow: 0 0 0 3px rgba(14, 111, 80, 0.12);
}

.decision-btn-row {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  margin-top: 0.35rem;
}

.decision-helper-note {
  margin: 0.25rem 0 0;
  font-size: 0.73rem;
  color: #9ca3af;
}

@media (max-width: 768px) {
  .three-col-info {
    grid-template-columns: 1fr;
  }
  .info-cell.span-two-cols {
    grid-column: span 1;
  }
}
</style>