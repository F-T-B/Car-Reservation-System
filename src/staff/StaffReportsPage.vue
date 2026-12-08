<script setup lang="ts">
import { ref, computed } from 'vue'
import { useStaffFleetStore } from '../stores/staffFleet'

const staffStore = useStaffFleetStore()
const reportFilterMonth = ref('ธันวาคม 2569')
const reportFilterVehicle = ref('ทั้งหมด')

const allReportRows = ref([
  { plate: 'กย 1234', trips: 6, totalDistance: 412, totalFuelCost: 3860, avgCostPerKm: 9.4 },
  { plate: 'งจ 5678', trips: 9, totalDistance: 1180, totalFuelCost: 4950, avgCostPerKm: 4.2 },
  { plate: 'ฉช 9012', trips: 4, totalDistance: 336, totalFuelCost: 2670, avgCostPerKm: 7.9 }
])

const filteredReportRows = computed(() => {
  if (reportFilterVehicle.value === 'ทั้งหมด') return allReportRows.value
  return allReportRows.value.filter((r) => r.plate === reportFilterVehicle.value)
})

const exportExpenseReportCsv = () => {
  const headers = ['ทะเบียน', 'จำนวนเที่ยว', 'ระยะทางรวม (กม.)', 'ค่าน้ำมันรวม (บาท)', 'เฉลี่ย บาท/กม.']
  const csvLines = [
    headers.join(','),
    ...filteredReportRows.value.map((r) => [r.plate, r.trips, r.totalDistance, r.totalFuelCost, r.avgCostPerKm].join(','))
  ]
  const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `รายงานค่าใช้จ่าย_${reportFilterMonth.value}.csv`
  link.click()
  URL.revokeObjectURL(url)
  staffStore.pushNotification('ส่งออกรายงานสำเร็จ', `ดาวน์โหลดรายงานประจำเดือน ${reportFilterMonth.value} เรียบร้อยแล้ว`, 'success')
}
</script>

<template>
  <div>
    <div class="white-sheet-card" style="margin-bottom:1.15rem">
      <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:1.25rem;max-width:680px">
        <div style="display:flex;flex-direction:column;gap:0.4rem">
          <label style="font-size:0.78rem;color:#6b7280">เดือน</label>
          <select v-model="reportFilterMonth" class="gov-input-box">
            <option value="ธันวาคม 2569">ธันวาคม 2569</option>
            <option value="พฤศจิกายน 2569">พฤศจิกายน 2569</option>
          </select>
        </div>
        <div style="display:flex;flex-direction:column;gap:0.4rem">
          <label style="font-size:0.78rem;color:#6b7280">รถ</label>
          <select v-model="reportFilterVehicle" class="gov-input-box">
            <option value="ทั้งหมด">ทั้งหมด</option>
            <option v-for="v in staffStore.fleetVehicles" :key="v.id" :value="v.plate">{{ v.plate }}</option>
          </select>
        </div>
      </div>
    </div>

    <div class="white-sheet-card">
      <div class="table-scroll">
        <table class="clean-gov-table">
          <thead>
            <tr>
              <th>ทะเบียน</th>
              <th>จำนวนเที่ยว</th>
              <th>ระยะทางรวม (กม.)</th>
              <th>ค่าน้ำมันรวม (บาท)</th>
              <th>เฉลี่ย บาท/กม.</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="rep in filteredReportRows" :key="rep.plate">
              <td class="font-semibold">{{ rep.plate }}</td>
              <td>{{ rep.trips }}</td>
              <td>{{ rep.totalDistance.toLocaleString() }}</td>
              <td>{{ rep.totalFuelCost.toLocaleString() }}</td>
              <td>{{ rep.avgCostPerKm.toFixed(1) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="below-sheet-actions">
      <button type="button" class="btn-solid-green gov-btn" @click="exportExpenseReportCsv">ส่งออกรายงาน</button>
    </div>
  </div>
</template>