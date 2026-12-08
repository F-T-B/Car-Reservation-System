<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useCalendarStore } from '../stores/calendar'
import { useStaffFleetStore } from '../stores/staffFleet'

const calendarStore = useCalendarStore()
const staffStore = useStaffFleetStore()

// ตัวกรองสถานะ 3 ปุ่มมุมขวาบนของการ์ดที่ 1
type StatusFilter = 'รออนุมัติ' | 'อนุมัติแล้ว' | 'ไม่อนุมัติ'
const statusFilter = ref<StatusFilter>('รออนุมัติ')

const filteredBookings = computed(() =>
  calendarStore.bookings.filter((b) => b.status === statusFilter.value)
)

// รายการคำขอที่ถูกคลิกเลือกจากตาราง
const selectedBookingId = ref<string>(filteredBookings.value[0]?.id || '')

watch(
  filteredBookings,
  (list) => {
    if (!list.some((item) => item.id === selectedBookingId.value)) {
      selectedBookingId.value = list[0]?.id || ''
    }
  },
  { immediate: true }
)

const selectedBooking = computed(() =>
  calendarStore.bookings.find((b) => b.id === selectedBookingId.value) || null
)

// ฟอร์มจัดสรรรถและบันทึกผลการพิจารณา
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
}
</script>

<template>
  <div class="approval-page-stack">
    <!-- ==================================================== -->
    <!-- การ์ดที่ 1: รายการคำขอรออนุมัติ                         -->
    <!-- ==================================================== -->
    <div class="white-sheet-card">
      <div class="card-section-header">
        <h2 class="section-numbered-title">1 รายการคำขอรออนุมัติ</h2>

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

    <!-- ==================================================== -->
    <!-- การ์ดที่ 2: รายละเอียดคำขอที่เลือก                    -->
    <!-- ==================================================== -->
    <div v-if="selectedBooking" class="white-sheet-card">
      <div class="detail-header-row">
        <h2 class="section-numbered-title">
          2 รายละเอียดคำขอที่เลือก • {{ selectedBooking.id }}
        </h2>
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

    <!-- ==================================================== -->
    <!-- การ์ดที่ 3: ผลการพิจารณาคำขอ (แสดงเมื่อสถานะรออนุมัติ)  -->
    <!-- ==================================================== -->
    <div v-if="selectedBooking && selectedBooking.status === 'รออนุมัติ'" class="white-sheet-card">
      <h2 class="section-numbered-title" style="margin-bottom: 0.95rem">
        3 ผลการพิจารณาคำขอ
      </h2>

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
</template>

<style scoped>
.approval-page-stack {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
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