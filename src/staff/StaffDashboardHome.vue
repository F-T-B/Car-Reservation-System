<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useCalendarStore } from '../stores/calendar'
import { useStaffFleetStore } from '../stores/staffFleet'

const router = useRouter()
const calendarStore = useCalendarStore()
const staffStore = useStaffFleetStore()

const pendingBookings = computed(() =>
  calendarStore.bookings.filter((b) => b.status === 'รออนุมัติ')
)
</script>

<template>
  <div>
    <div class="kpi-cards-grid">
      <div class="kpi-card clickable-kpi" @click="router.push('/staff/vehicles')">
        <div class="kpi-label">รถทั้งหมด</div>
        <div class="kpi-value">{{ staffStore.totalVehiclesCount }}</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-label">ใช้งานวันนี้</div>
        <div class="kpi-value">{{ staffStore.inUseTodayCount }}</div>
      </div>

      <div class="kpi-card clickable-kpi" @click="router.push('/staff/requests')">
        <div class="kpi-label">คำขอรอจัดสรร ↗</div>
        <div class="kpi-value">{{ pendingBookings.length }}</div>
      </div>

      <div class="kpi-card clickable-kpi" @click="router.push('/staff/mileage')">
        <div class="kpi-label">เลขไมล์รอตรวจ ↗</div>
        <div class="kpi-value">{{ staffStore.pendingMileageCount }}</div>
      </div>
    </div>

    <div class="white-sheet-card">
      <h2 class="sheet-section-title">สถานะรถ</h2>
      <div class="table-scroll">
        <table class="clean-gov-table">
          <thead>
            <tr>
              <th>ทะเบียน</th>
              <th>ประเภท</th>
              <th>ที่นั่ง</th>
              <th>สถานะ</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="car in staffStore.fleetVehicles" :key="car.id">
              <td class="font-medium">{{ car.plate }}</td>
              <td>{{ car.type }}</td>
              <td>{{ car.seats }}</td>
              <td>
                <span class="status-chip" :class="car.status === 'ว่าง' ? 'chip-free' : 'chip-busy'">
                  {{ car.status }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<style scoped>
.kpi-cards-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1.15rem;
  margin-bottom: 1.35rem;
}
.kpi-card {
  background-color: #ffffff;
  border-radius: 14px;
  padding: 1.25rem 1.45rem;
  box-shadow: 0 4px 16px rgba(15, 61, 46, 0.05);
  border: 1px solid #e6efec;
  transition: transform 0.22s ease, box-shadow 0.22s ease;
}
.clickable-kpi {
  cursor: pointer;
}
.clickable-kpi:hover {
  transform: translateY(-2px);
  border-color: #0e6f50;
  box-shadow: 0 10px 22px rgba(14, 111, 80, 0.12);
}
.kpi-label {
  font-size: 0.8rem;
  color: #6b7280;
  margin-bottom: 0.55rem;
}
.kpi-value {
  font-size: 1.85rem;
  font-weight: 700;
  color: #111827;
  line-height: 1.1;
}
</style>