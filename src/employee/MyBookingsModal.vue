<script setup lang="ts">
import { ref, computed } from 'vue'
import { useAuthStore } from '../stores/auth'
import { useCalendarStore, type CarBooking } from '../stores/calendar'

const emit = defineEmits<{
  (e: 'close'): void
}>()

const authStore = useAuthStore()
const calendarStore = useCalendarStore()

const currentUserName = computed(() => authStore.user?.fullName || 'สมชาย ใจดี')
const currentUserDept = computed(() => authStore.user?.department || 'คนทั่วไป (ผู้ขอจองเช่ารถ)')

const myBookings = computed(() => calendarStore.getMyBookings(currentUserName.value))

const statusFilter = ref<'all' | 'pending' | 'approved' | 'rejected' | 'cancelled'>('all')
const selectedDetail = ref<CarBooking | null>(null)
const bookingToCancel = ref<CarBooking | null>(null)

const filteredMyBookings = computed(() => {
  if (statusFilter.value === 'all') return myBookings.value
  return myBookings.value.filter((b) => b.status === statusFilter.value)
})

const summaryCounts = computed(() => {
  const list = myBookings.value
  return {
    all: list.length,
    pending: list.filter((b) => b.status === 'pending').length,
    approved: list.filter((b) => b.status === 'approved').length,
    rejected: list.filter((b) => b.status === 'rejected' || b.status === 'cancelled').length
  }
})

const getStatusLabel = (status: CarBooking['status']) => {
  switch (status) {
    case 'pending':
      return 'รออนุมัติ / รอจัดสรรรถ'
    case 'approved':
      return 'อนุมัติแล้ว'
    case 'rejected':
      return 'ไม่อนุมัติ'
    case 'cancelled':
      return 'ยกเลิกคำขอแล้ว'
  }
}

const openCancelConfirm = (booking: CarBooking) => {
  bookingToCancel.value = booking
}

const confirmCancelBooking = () => {
  if (!bookingToCancel.value) return
  calendarStore.cancelMyBooking(bookingToCancel.value.id, currentUserName.value)
  if (selectedDetail.value?.id === bookingToCancel.value.id) {
    selectedDetail.value = null
  }
  bookingToCancel.value = null
}
</script>

<template>
  <div class="my-bookings-section">
    <!-- ส่วนหัว -->
    <div class="section-header">
      <div>
        <h2 class="section-title">ประวัติและติดตามสถานะคำขอใช้รถยนต์ส่วนกลาง</h2>
        <p class="section-subtitle">
          ผู้ขอใช้บริการ: <strong>{{ currentUserName }}</strong> | หน่วยงาน: {{ currentUserDept }}
        </p>
      </div>
      <button type="button" class="back-cal-btn" @click="emit('close')">
        ← กลับหน้าปฏิทิน
      </button>
    </div>

    <!-- การ์ดสรุปสถานะคำขอของตน -->
    <div class="summary-grid">
      <button
        type="button"
        class="summary-card"
        :class="{ active: statusFilter === 'all' }"
        @click="statusFilter = 'all'"
      >
        <span class="sum-label">คำขอทั้งหมดของฉัน</span>
        <span class="sum-num">{{ summaryCounts.all }}</span>
      </button>

      <button
        type="button"
        class="summary-card pending"
        :class="{ active: statusFilter === 'pending' }"
        @click="statusFilter = 'pending'"
      >
        <span class="sum-label">อยู่ระหว่างรออนุมัติ</span>
        <span class="sum-num">{{ summaryCounts.pending }}</span>
      </button>

      <button
        type="button"
        class="summary-card approved"
        :class="{ active: statusFilter === 'approved' }"
        @click="statusFilter = 'approved'"
      >
        <span class="sum-label">อนุมัติและจัดสรรรถแล้ว</span>
        <span class="sum-num">{{ summaryCounts.approved }}</span>
      </button>

      <button
        type="button"
        class="summary-card rejected"
        :class="{ active: statusFilter === 'rejected' }"
        @click="statusFilter = 'rejected'"
      >
        <span class="sum-label">ไม่อนุมัติ / ยกเลิกคำขอ</span>
        <span class="sum-num">{{ summaryCounts.rejected }}</span>
      </button>
    </div>

    <!-- รายการคำขอของตนเอง -->
    <div v-if="filteredMyBookings.length === 0" class="empty-box">
      ไม่พบรายการคำขอใช้รถยนต์ในหมวดหมู่ที่เลือก
    </div>

    <div v-else class="booking-cards-list">
      <div v-for="item in filteredMyBookings" :key="item.id" class="my-booking-card">
        <div class="card-top-row">
          <div class="id-and-date">
            <span class="booking-id-badge">{{ item.id }}</span>
            <span class="date-text">วันที่เดินทาง: <strong>{{ calendarStore.formatThaiShortDate(item.date) }}</strong></span>
            <span class="time-text">เวลา {{ item.startTime }} - {{ item.endTime }} น.</span>
          </div>

          <span class="status-pill" :class="item.status">
            {{ getStatusLabel(item.status) }}
          </span>
        </div>

        <div class="card-body-grid">
          <div>
            <div class="dest-title">{{ item.destination }}</div>
            <div class="purpose-text">วัตถุประสงค์การเดินทาง: {{ item.purpose }}</div>
            <div class="meta-row">
              <span v-if="item.distance">ระยะทางโดยประมาณ: {{ item.distance }}</span>
              <span>จำนวนผู้ร่วมเดินทาง: {{ item.passengers?.length || 0 }} คน</span>
            </div>
          </div>

          <!-- ข้อมูลการจัดสรรรถ -->
          <div class="allocation-box" :class="item.status">
            <div class="alloc-title">ข้อมูลการจัดสรรยานพาหนะ</div>
            <div class="alloc-line">หมายเลขทะเบียนรถ: <strong>{{ item.licensePlate }}</strong></div>
            <div class="alloc-line">พนักงานขับรถยนต์: <strong>{{ item.driverName }}</strong></div>
          </div>
        </div>

        <div class="card-actions">
          <button type="button" class="detail-btn" @click="selectedDetail = item">
            รายละเอียดคำขอ
          </button>
          <button
            v-if="item.status === 'pending'"
            type="button"
            class="cancel-req-btn"
            @click="openCancelConfirm(item)"
          >
            ยกเลิกคำขอ
          </button>
        </div>
      </div>
    </div>

    <!-- Modal 1: ดูรายละเอียดคำขอรายรายการ -->
    <div v-if="selectedDetail" class="modal-backdrop" @click.self="selectedDetail = null">
      <div class="modal-card">
        <div class="modal-header">
          <h3>รายละเอียดคำขอใช้รถยนต์ส่วนกลาง ({{ selectedDetail.id }})</h3>
          <button type="button" class="close-x-btn" @click="selectedDetail = null">✕</button>
        </div>

        <div class="detail-rows">
          <div class="detail-row">
            <span>สถานะคำขอ:</span>
            <span class="status-pill" :class="selectedDetail.status">
              {{ getStatusLabel(selectedDetail.status) }}
            </span>
          </div>
          <div class="detail-row">
            <span>ผู้ขอใช้บริการ:</span>
            <strong>{{ selectedDetail.requesterName }} ({{ selectedDetail.requesterDepartment }})</strong>
          </div>
          <div class="detail-row">
            <span>วันและเวลาเดินทาง:</span>
            <strong>
              {{ calendarStore.formatThaiShortDate(selectedDetail.date) }}
              เวลา {{ selectedDetail.startTime }} - {{ selectedDetail.endTime }} น.
            </strong>
          </div>
          <div class="detail-row">
            <span>สถานที่ปลายทาง:</span>
            <strong>{{ selectedDetail.destination }}</strong>
          </div>
          <div class="detail-row">
            <span>ระยะทางโดยประมาณ:</span>
            <strong>{{ selectedDetail.distance || '-' }}</strong>
          </div>
          <div class="detail-row">
            <span>วัตถุประสงค์การเดินทาง:</span>
            <strong>{{ selectedDetail.purpose }}</strong>
          </div>
          <div class="detail-row">
            <span>หมายเลขทะเบียนรถ:</span>
            <strong>{{ selectedDetail.licensePlate }}</strong>
          </div>
          <div class="detail-row">
            <span>พนักงานขับรถยนต์:</span>
            <strong>{{ selectedDetail.driverName }}</strong>
          </div>
          <div class="detail-row">
            <span>รายชื่อผู้ร่วมเดินทาง ({{ selectedDetail.passengers?.length || 0 }} คน):</span>
            <strong>
              {{
                selectedDetail.passengers && selectedDetail.passengers.length > 0
                  ? selectedDetail.passengers.join(', ')
                  : 'ไม่มีผู้ร่วมเดินทาง'
              }}
            </strong>
          </div>
        </div>

        <div class="modal-footer">
          <button
            v-if="selectedDetail.status === 'pending'"
            type="button"
            class="cancel-req-btn"
            @click="openCancelConfirm(selectedDetail)"
          >
            ยกเลิกคำขอนี้
          </button>
          <button type="button" class="primary-btn" @click="selectedDetail = null">ปิดหน้าต่าง</button>
        </div>
      </div>
    </div>

    <!-- Modal 2: หน้าต่างยืนยันการยกเลิกคำขอแบบทางการ (แทนที่ window.confirm) -->
    <div v-if="bookingToCancel" class="modal-backdrop" @click.self="bookingToCancel = null">
      <div class="confirm-modal-card">
        <div class="confirm-icon-wrap">
          <span class="confirm-warning-icon">!</span>
        </div>

        <h3 class="confirm-title">ยืนยันการยกเลิกคำขอใช้รถยนต์</h3>
        <p class="confirm-desc">
          คุณต้องการยกเลิกคำขอใช้รถยนต์รายการด้านล่างนี้ใช่หรือไม่? หากดำเนินการยกเลิกแล้วจะไม่สามารถกู้คืนคำขอเดิมได้
        </p>

        <div class="confirm-summary-box">
          <div class="cs-row">
            <span>เลขที่คำขอ:</span>
            <strong>{{ bookingToCancel.id }}</strong>
          </div>
          <div class="cs-row">
            <span>วันและเวลา:</span>
            <strong>
              {{ calendarStore.formatThaiShortDate(bookingToCancel.date) }}
              ({{ bookingToCancel.startTime }} - {{ bookingToCancel.endTime }} น.)
            </strong>
          </div>
          <div class="cs-row">
            <span>สถานที่ปลายทาง:</span>
            <strong>{{ bookingToCancel.destination }}</strong>
          </div>
        </div>

        <div class="confirm-actions">
          <button type="button" class="secondary-btn" @click="bookingToCancel = null">
            ปิด / ไม่ยกเลิก
          </button>
          <button type="button" class="danger-confirm-btn" @click="confirmCancelBooking">
            ยืนยันการยกเลิกคำขอ
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.my-bookings-section {
  background-color: #ffffff;
  border-radius: 14px;
  padding: 1.15rem 1.35rem;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04);
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-bottom: 0.9rem;
}

.section-title {
  font-size: 1.05rem;
  font-weight: 700;
  color: #0d3b28;
  margin: 0 0 0.15rem;
}

.section-subtitle {
  font-size: 0.78rem;
  color: #4b5563;
  margin: 0;
}

.back-cal-btn {
  background-color: #f3f4f6;
  border: 1px solid #d1d5db;
  color: #1f2937;
  padding: 0.4rem 0.85rem;
  border-radius: 8px;
  font-size: 0.78rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
}

.back-cal-btn:hover {
  background-color: #e5e7eb;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 0.65rem;
  margin-bottom: 0.9rem;
}

@media (max-width: 768px) {
  .summary-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

.summary-card {
  background-color: #f9fafb;
  border: 1.5px solid #e5e7eb;
  border-radius: 10px;
  padding: 0.6rem 0.85rem;
  text-align: left;
  font-family: inherit;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
  transition: all 0.15s ease;
}

.summary-card.active {
  border-color: #147a55;
  background-color: #eef7f3;
}

.sum-label {
  font-size: 0.76rem;
  color: #4b5563;
  font-weight: 600;
}

.sum-num {
  font-size: 1.25rem;
  font-weight: 700;
  color: #0d3b28;
}

.summary-card.pending .sum-num {
  color: #d97706;
}

.summary-card.approved .sum-num {
  color: #147a55;
}

.summary-card.rejected .sum-num {
  color: #dc2626;
}

.empty-box {
  background-color: #f9fafb;
  border-radius: 10px;
  padding: 2rem 1rem;
  text-align: center;
  color: #6b7280;
  font-size: 0.85rem;
}

.booking-cards-list {
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
  max-height: calc(100vh - 280px);
  overflow-y: auto;
  padding-right: 0.25rem;
}

.my-booking-card {
  background-color: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 0.85rem 1.1rem;
}

.card-top-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  padding-bottom: 0.55rem;
  border-bottom: 1px solid #f3f4f6;
  margin-bottom: 0.65rem;
}

.id-and-date {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
  font-size: 0.78rem;
  color: #374151;
}

.booking-id-badge {
  background-color: #0d3b28;
  color: #ffffff;
  font-weight: 700;
  padding: 0.15rem 0.55rem;
  border-radius: 5px;
  font-size: 0.72rem;
}

.status-pill {
  font-size: 0.72rem;
  font-weight: 700;
  padding: 0.2rem 0.65rem;
  border-radius: 999px;
}

.status-pill.pending {
  background-color: #fef3c7;
  color: #92400e;
}

.status-pill.approved {
  background-color: #dcfce7;
  color: #166534;
}

.status-pill.rejected,
.status-pill.cancelled {
  background-color: #fee2e2;
  color: #991b1b;
}

.card-body-grid {
  display: grid;
  grid-template-columns: 1.45fr 1fr;
  gap: 0.85rem;
  align-items: center;
}

@media (max-width: 720px) {
  .card-body-grid {
    grid-template-columns: 1fr;
  }
}

.dest-title {
  font-size: 0.92rem;
  font-weight: 700;
  color: #111827;
  margin-bottom: 0.2rem;
}

.purpose-text {
  font-size: 0.8rem;
  color: #374151;
  margin-bottom: 0.35rem;
}

.meta-row {
  display: flex;
  gap: 1rem;
  font-size: 0.74rem;
  color: #6b7280;
}

.allocation-box {
  background-color: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 0.55rem 0.8rem;
  font-size: 0.76rem;
}

.allocation-box.approved {
  background-color: #f0fdf4;
  border-color: #bbf7d0;
}

.alloc-title {
  font-size: 0.7rem;
  font-weight: 600;
  color: #64748b;
  margin-bottom: 0.2rem;
}

.alloc-line {
  color: #1e293b;
  margin-top: 0.15rem;
}

.card-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 0.65rem;
  padding-top: 0.55rem;
  border-top: 1px solid #f3f4f6;
}

.detail-btn {
  background-color: #e6f4ee;
  color: #147a55;
  border: none;
  border-radius: 7px;
  padding: 0.38rem 0.85rem;
  font-size: 0.76rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
}

.detail-btn:hover {
  background-color: #d1ecdf;
}

.cancel-req-btn {
  background-color: #fef2f2;
  color: #dc2626;
  border: 1px solid #fecaca;
  border-radius: 7px;
  padding: 0.38rem 0.85rem;
  font-size: 0.76rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
}

.cancel-req-btn:hover {
  background-color: #fee2e2;
}

/* Modal Backdrop & Detail Modal */
.modal-backdrop {
  position: fixed;
  inset: 0;
  background-color: rgba(15, 23, 42, 0.5);
  backdrop-filter: blur(2px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 120;
  padding: 1rem;
}

.modal-card {
  background-color: #ffffff;
  width: 100%;
  max-width: 520px;
  border-radius: 14px;
  padding: 1.25rem 1.4rem;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.2);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.9rem;
  padding-bottom: 0.65rem;
  border-bottom: 1px solid #e5e7eb;
}

.modal-header h3 {
  margin: 0;
  font-size: 0.98rem;
  color: #0d3b28;
}

.close-x-btn {
  background-color: #f3f4f6;
  border: none;
  color: #374151;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 700;
}

.detail-rows {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  font-size: 0.82rem;
}

.detail-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  padding-bottom: 0.45rem;
  border-bottom: 1px solid #f3f4f6;
}

.detail-row span:first-child {
  color: #6b7280;
  white-space: nowrap;
}

.detail-row strong {
  color: #111827;
  text-align: right;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.6rem;
  margin-top: 1.1rem;
}

.primary-btn {
  background-color: #147a55;
  color: #ffffff;
  border: none;
  border-radius: 8px;
  padding: 0.45rem 1.15rem;
  font-size: 0.8rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
}

/* Official Confirmation Modal */
.confirm-modal-card {
  background-color: #ffffff;
  width: 100%;
  max-width: 440px;
  border-radius: 16px;
  padding: 1.5rem 1.6rem;
  box-shadow: 0 24px 48px rgba(0, 0, 0, 0.22);
  text-align: center;
}

.confirm-icon-wrap {
  width: 48px;
  height: 48px;
  margin: 0 auto 0.85rem;
  border-radius: 50%;
  background-color: #fef2f2;
  border: 2px solid #fecaca;
  display: flex;
  align-items: center;
  justify-content: center;
}

.confirm-warning-icon {
  color: #dc2626;
  font-size: 1.45rem;
  font-weight: 800;
}

.confirm-title {
  margin: 0 0 0.45rem;
  font-size: 1.05rem;
  font-weight: 700;
  color: #111827;
}

.confirm-desc {
  margin: 0 0 1rem;
  font-size: 0.8rem;
  line-height: 1.5;
  color: #4b5563;
}

.confirm-summary-box {
  background-color: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 0.75rem 0.9rem;
  text-align: left;
  font-size: 0.78rem;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  margin-bottom: 1.25rem;
}

.cs-row {
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
}

.cs-row span {
  color: #6b7280;
  white-space: nowrap;
}

.cs-row strong {
  color: #111827;
  text-align: right;
}

.confirm-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.65rem;
}

.secondary-btn {
  background-color: #f3f4f6;
  color: #374151;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  padding: 0.55rem 0.85rem;
  font-size: 0.8rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
}

.secondary-btn:hover {
  background-color: #e5e7eb;
}

.danger-confirm-btn {
  background-color: #dc2626;
  color: #ffffff;
  border: none;
  border-radius: 8px;
  padding: 0.55rem 0.85rem;
  font-size: 0.8rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
}

.danger-confirm-btn:hover {
  background-color: #b91c1c;
}
</style>