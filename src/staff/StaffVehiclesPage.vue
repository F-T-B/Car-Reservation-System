<script setup lang="ts">
import { ref } from 'vue'
import { useStaffFleetStore } from '../stores/staffFleet'

const staffStore = useStaffFleetStore()
const selectedVehicleId = ref('V-01')
const showVehicleModal = ref(false)
const vehicleModalMode = ref<'add' | 'edit'>('add')
const vehicleForm = ref({ id: '', plate: '', type: 'รถเก๋ง', seats: 4, latestMileage: 0, status: 'ว่าง' as 'ว่าง' | 'ใช้งานอยู่' })

const openAddModal = () => {
  vehicleModalMode.value = 'add'
  vehicleForm.value = { id: `V-0${staffStore.fleetVehicles.length + 1}`, plate: '', type: 'รถเก๋ง', seats: 4, latestMileage: 0, status: 'ว่าง' }
  showVehicleModal.value = true
}

const openEditModal = () => {
  const target = staffStore.fleetVehicles.find((v) => v.id === selectedVehicleId.value) || staffStore.fleetVehicles[0]
  if (!target) return
  vehicleModalMode.value = 'edit'
  vehicleForm.value = { ...target }
  showVehicleModal.value = true
}

const submitVehicleForm = () => {
  if (!vehicleForm.value.plate.trim()) {
    staffStore.pushNotification('ข้อมูลไม่ครบถ้วน', 'กรุณาระบุเลขทะเบียนรถยนต์', 'warning')
    return
  }
  if (vehicleModalMode.value === 'add') {
    staffStore.fleetVehicles.push({ ...vehicleForm.value })
    selectedVehicleId.value = vehicleForm.value.id
    staffStore.pushNotification('เพิ่มรถยนต์สำเร็จ', `เพิ่มรถทะเบียน ${vehicleForm.value.plate} เข้าสู่ระบบแล้ว`, 'success')
  } else {
    const idx = staffStore.fleetVehicles.findIndex((v) => v.id === vehicleForm.value.id)
    if (idx !== -1) staffStore.fleetVehicles[idx] = { ...vehicleForm.value }
    staffStore.pushNotification('แก้ไขข้อมูลสำเร็จ', `อัปเดตข้อมูลรถทะเบียน ${vehicleForm.value.plate} เรียบร้อยแล้ว`, 'success')
  }
  showVehicleModal.value = false
}
</script>

<template>
  <div>
    <div class="white-sheet-card">
      <div class="table-scroll">
        <table class="clean-gov-table">
          <thead>
            <tr>
              <th>ทะเบียน</th>
              <th>ประเภท</th>
              <th>ที่นั่ง</th>
              <th>เลขไมล์ล่าสุด</th>
              <th>สถานะ</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="car in staffStore.fleetVehicles"
              :key="car.id"
              class="selectable-row"
              :class="{ 'row-selected': selectedVehicleId === car.id }"
              @click="selectedVehicleId = car.id"
            >
              <td class="font-semibold">{{ car.plate }}</td>
              <td>{{ car.type }}</td>
              <td>{{ car.seats }}</td>
              <td>{{ car.latestMileage.toLocaleString() }}</td>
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

    <div class="below-sheet-actions">
      <button type="button" class="btn-solid-green gov-btn" @click="openAddModal">เพิ่มรถยนต์</button>
      <button type="button" class="btn-outline-green gov-btn" @click="openEditModal">แก้ไข</button>
    </div>

    <div v-if="showVehicleModal" class="modal-overlay" @click.self="showVehicleModal = false">
      <div class="inspect-modal-card">
        <div class="modal-head">
          <div>
            <span class="modal-code">ทะเบียนยานพาหนะส่วนกลาง</span>
            <h3>{{ vehicleModalMode === 'add' ? 'เพิ่มรถยนต์ใหม่' : 'แก้ไขข้อมูลรถยนต์' }}</h3>
          </div>
          <button type="button" class="btn-close-x gov-btn" @click="showVehicleModal = false">✕</button>
        </div>

        <div class="modal-body-info">
          <div class="form-row">
            <label>เลขทะเบียนรถยนต์</label>
            <input v-model="vehicleForm.plate" type="text" class="gov-input-box" placeholder="เช่น กย 1234" />
          </div>
          <div class="form-row">
            <label>ประเภทรถยนต์</label>
            <select v-model="vehicleForm.type" class="gov-input-box">
              <option value="รถเก๋ง">รถเก๋ง</option>
              <option value="รถตู้">รถตู้</option>
              <option value="รถกระบะ">รถกระบะ</option>
            </select>
          </div>
          <div class="form-row">
            <label>จำนวนที่นั่ง</label>
            <input v-model.number="vehicleForm.seats" type="number" class="gov-input-box" />
          </div>
          <div class="form-row">
            <label>เลขไมล์ล่าสุด</label>
            <input v-model.number="vehicleForm.latestMileage" type="number" class="gov-input-box" />
          </div>
        </div>

        <div class="modal-footer-btns">
          <button type="button" class="btn-outline-green gov-btn" @click="showVehicleModal = false">ยกเลิก</button>
          <button type="button" class="btn-solid-green gov-btn" @click="submitVehicleForm">บันทึกข้อมูลรถ</button>
        </div>
      </div>
    </div>
  </div>
</template>