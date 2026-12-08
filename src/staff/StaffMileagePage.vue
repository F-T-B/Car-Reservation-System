<script setup lang="ts">
import { ref } from 'vue'
import { useStaffFleetStore } from '../stores/staffFleet'

const staffStore = useStaffFleetStore()
const selectedMileageId = ref('ML-01')

const confirmSelectedMileage = () => {
  const target = staffStore.mileageLogs.find((m) => m.id === selectedMileageId.value)
  if (!target) return
  target.checkResult = 'ยืนยันแล้ว'
  target.statusType = 'ok'
  staffStore.pushNotification('ยืนยันความถูกต้องเรียบร้อย', `ยืนยันเลขไมล์รถทะเบียน ${target.plate} ถูกต้องแล้ว`, 'success')
}

const returnSelectedMileage = () => {
  const target = staffStore.mileageLogs.find((m) => m.id === selectedMileageId.value)
  if (!target) return
  target.checkResult = 'ส่งกลับแก้ไข'
  target.statusType = 'returned'
  staffStore.pushNotification('ส่งกลับให้แก้ไขแล้ว', `ส่งรายการเลขไมล์ทะเบียน ${target.plate} กลับไปยังผู้บันทึกแล้ว`, 'warning')
}
</script>

<template>
  <div>
    <div class="white-sheet-card">
      <div class="table-scroll">
        <table class="clean-gov-table">
          <thead>
            <tr>
              <th>วันที่</th>
              <th>ทะเบียน</th>
              <th>ก่อนเดินทาง</th>
              <th>หลังเดินทาง</th>
              <th>ระยะทาง</th>
              <th>ผลตรวจ</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="log in staffStore.mileageLogs"
              :key="log.id"
              class="selectable-row"
              :class="{ 'row-selected': selectedMileageId === log.id }"
              @click="selectedMileageId = log.id"
            >
              <td>{{ log.dateLabel }}</td>
              <td class="font-semibold">{{ log.plate }}</td>
              <td>{{ log.beforeMileage.toLocaleString() }}</td>
              <td>{{ log.afterMileage.toLocaleString() }}</td>
              <td>{{ log.distance }}</td>
              <td>
                <span
                  class="status-chip"
                  :class="log.statusType === 'ok' ? 'chip-free' : log.statusType === 'warn' ? 'chip-warn' : 'chip-busy'"
                >
                  {{ log.checkResult }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="below-sheet-actions">
      <button type="button" class="btn-solid-green gov-btn" @click="confirmSelectedMileage">ยืนยันความถูกต้อง</button>
      <button type="button" class="btn-outline-green gov-btn" @click="returnSelectedMileage">ส่งกลับให้แก้ไข</button>
    </div>
  </div>
</template>