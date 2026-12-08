<script setup lang="ts">
import { ref, computed } from 'vue'
import { Paperclip, Trash2, CheckCircle2, Save } from 'lucide-vue-next'
import { useStaffFleetStore } from '../stores/staffFleet'

const staffStore = useStaffFleetStore()
const receiptInputRef = ref<HTMLInputElement | null>(null)

const firstTrip = staffStore.unrecordedTripOptions[0]
const tripRecordForm = ref({
  tripId: firstTrip ? firstTrip.id : '',
  beforeMileage: firstTrip ? firstTrip.defaultBefore : 0,
  afterMileage: firstTrip ? firstTrip.defaultBefore + 60 : 0,
  fuelLiters: 14.0,
  pricePerLiter: 35.0,
  receiptFileName: '',
  receiptPreviewUrl: ''
})

const onSelectTripChange = () => {
  const found = staffStore.tripScheduleOptions.find((t) => t.id === tripRecordForm.value.tripId)
  if (found) {
    tripRecordForm.value.beforeMileage = found.defaultBefore
    tripRecordForm.value.afterMileage = found.defaultBefore + 60
  }
}

const handleReceiptFileUpload = (event: Event) => {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  tripRecordForm.value.receiptFileName = file.name
  const reader = new FileReader()
  reader.onload = () => { tripRecordForm.value.receiptPreviewUrl = String(reader.result || '') }
  reader.readAsDataURL(file)
}

const removeUploadedReceipt = () => {
  tripRecordForm.value.receiptFileName = ''
  tripRecordForm.value.receiptPreviewUrl = ''
  if (receiptInputRef.value) receiptInputRef.value.value = ''
}

const autoCalculatedDistance = computed(() => {
  const diff = Number(tripRecordForm.value.afterMileage) - Number(tripRecordForm.value.beforeMileage)
  return diff > 0 ? diff : 0
})

const autoCalculatedFuelCost = computed(() => {
  const cost = Number(tripRecordForm.value.fuelLiters) * Number(tripRecordForm.value.pricePerLiter)
  return cost > 0 ? cost : 0
})

const saveTripAndExpenseRecord = () => {
  const selectedTrip = staffStore.tripScheduleOptions.find((t) => t.id === tripRecordForm.value.tripId)
  if (!selectedTrip || selectedTrip.isRecorded) {
    staffStore.pushNotification('ไม่สามารถบันทึกซ้ำได้', 'รายการเดินทางนี้ถูกบันทึกข้อมูลไปแล้ว', 'warning')
    return
  }
  if (autoCalculatedDistance.value <= 0) {
    staffStore.pushNotification('เลขไมล์ไม่ถูกต้อง', 'เลขไมล์หลังเดินทางต้องมากกว่าเลขไมล์ก่อนเดินทาง', 'warning')
    return
  }

  const hasReceipt = Boolean(tripRecordForm.value.receiptFileName)

  staffStore.expenseRecords.unshift({
    id: `EXP-${selectedTrip.id}`,
    dateLabel: selectedTrip.dateLabel,
    plate: selectedTrip.plate,
    traveler: selectedTrip.traveler,
    distance: autoCalculatedDistance.value,
    fuelCost: Number(autoCalculatedFuelCost.value.toFixed(0)),
    receiptStatus: hasReceipt ? 'แนบแล้ว' : 'ยังไม่แนบ',
    status: hasReceipt ? 'ปกติ' : 'รอตรวจสอบ',
    stationName: 'สถานีบริการน้ำมัน (ตามบิลแนบ)',
    receiptNo: hasReceipt ? `BILL-${selectedTrip.id}` : '-',
    liters: Number(tripRecordForm.value.fuelLiters),
    pricePerLiter: Number(tripRecordForm.value.pricePerLiter),
    receiptImageUrl: tripRecordForm.value.receiptPreviewUrl,
    receiptFileName: tripRecordForm.value.receiptFileName,
    remark: hasReceipt ? `แนบหลักฐานใบเสร็จ (${tripRecordForm.value.receiptFileName}) เรียบร้อยแล้ว` : 'ยังไม่ได้แนบรูปใบเสร็จค่าน้ำมัน'
  })

  staffStore.mileageLogs.unshift({
    id: `ML-${selectedTrip.id}`,
    dateLabel: selectedTrip.dateLabel,
    plate: selectedTrip.plate,
    beforeMileage: Number(tripRecordForm.value.beforeMileage),
    afterMileage: Number(tripRecordForm.value.afterMileage),
    distance: autoCalculatedDistance.value,
    checkResult: 'ต่อเนื่อง',
    statusType: 'ok'
  })

  selectedTrip.isRecorded = true
  const nextAvailable = staffStore.unrecordedTripOptions[0]
  tripRecordForm.value = {
    tripId: nextAvailable ? nextAvailable.id : '',
    beforeMileage: nextAvailable ? nextAvailable.defaultBefore : 0,
    afterMileage: nextAvailable ? nextAvailable.defaultBefore + 60 : 0,
    fuelLiters: 0,
    pricePerLiter: 35.0,
    receiptFileName: '',
    receiptPreviewUrl: ''
  }
  if (receiptInputRef.value) receiptInputRef.value.value = ''

  staffStore.pushNotification('บันทึกข้อมูลการเดินทางสำเร็จ', `บันทึกทริป ${selectedTrip.plate} เรียบร้อยแล้ว`, 'success')
}
</script>

<template>
  <div>
    <div class="white-sheet-card">
      <div v-if="staffStore.unrecordedTripOptions.length === 0" class="empty-state-box">
        <CheckCircle2 :size="18" :stroke-width="2" style="color: #0e6f50" />
        <span>บันทึกข้อมูลการเดินทางครบทุกรายการแล้ว (ไม่มีรายการค้างบันทึก)</span>
      </div>

      <div v-else class="trip-form-grid">
        <div class="form-group full-span">
          <label>รายการเดินทาง (แสดงเฉพาะทริปที่ยังไม่ได้บันทึก)</label>
          <select v-model="tripRecordForm.tripId" class="gov-input-box" @change="onSelectTripChange">
            <option v-for="opt in staffStore.unrecordedTripOptions" :key="opt.id" :value="opt.id">
              {{ opt.label }}
            </option>
          </select>
        </div>

        <div class="form-group">
          <label>เลขไมล์ก่อนเดินทาง</label>
          <input v-model.number="tripRecordForm.beforeMileage" type="number" class="gov-input-box" />
        </div>

        <div class="form-group">
          <label>เลขไมล์หลังเดินทาง</label>
          <input v-model.number="tripRecordForm.afterMileage" type="number" class="gov-input-box" />
        </div>

        <div class="form-group">
          <label>ระยะทาง (กม.) คำนวณอัตโนมัติ</label>
          <input :value="autoCalculatedDistance" type="text" readonly class="gov-input-box readonly-mint-box" />
        </div>

        <div class="form-group">
          <label>น้ำมันที่เติม (ลิตร)</label>
          <input v-model.number="tripRecordForm.fuelLiters" type="number" step="0.1" class="gov-input-box" />
        </div>

        <div class="form-group">
          <label>ราคาต่อลิตร (บาท)</label>
          <input v-model.number="tripRecordForm.pricePerLiter" type="number" step="0.01" class="gov-input-box" />
        </div>

        <div class="form-group">
          <label>ค่าน้ำมัน (บาท) คำนวณอัตโนมัติ</label>
          <input :value="autoCalculatedFuelCost.toFixed(2)" type="text" readonly class="gov-input-box readonly-mint-box" />
        </div>

        <div class="form-group full-span">
          <label>แนบรูปใบเสร็จ / บิลค่าน้ำมัน (รองรับไฟล์ภาพ JPG, PNG)</label>
          <div class="receipt-upload-zone">
            <input ref="receiptInputRef" type="file" accept="image/*" style="display:none" @change="handleReceiptFileUpload" />
            <div v-if="!tripRecordForm.receiptFileName" style="display:flex;align-items:center;gap:0.85rem">
              <button type="button" class="btn-outline-green gov-btn" @click="receiptInputRef?.click()">
                <Paperclip :size="15" :stroke-width="2" />
                <span>เลือกรูปใบเสร็จ / บิลค่าน้ำมัน</span>
              </button>
              <span style="font-size:0.78rem;color:#6b7280">กรุณาถ่ายภาพหรืออัปโหลดสลิปใบเสร็จเพื่อประกอบการเบิกจ่าย</span>
            </div>
            <div v-else style="display:flex;align-items:center;gap:0.9rem">
              <img v-if="tripRecordForm.receiptPreviewUrl" :src="tripRecordForm.receiptPreviewUrl" style="width:52px;height:52px;object-fit:cover;border-radius:8px" />
              <div style="flex:1;font-size:0.82rem">
                <strong>{{ tripRecordForm.receiptFileName }}</strong>
                <div style="font-size:0.74rem;color:#0e6f50">พร้อมแนบไปกับรายการบันทึกค่าใช้จ่าย</div>
              </div>
              <button type="button" class="btn-reject gov-btn" @click="removeUploadedReceipt">
                <Trash2 :size="14" :stroke-width="2" />
                <span>ลบรูป</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-if="staffStore.unrecordedTripOptions.length > 0" class="below-sheet-actions">
      <button type="button" class="btn-solid-green gov-btn" @click="saveTripAndExpenseRecord">
        <Save :size="16" :stroke-width="2" />
        <span>บันทึกข้อมูลการเดินทาง</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.trip-form-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1.1rem 1.25rem; }
.form-group { display: flex; flex-direction: column; gap: 0.4rem; }
.form-group.full-span { grid-column: 1 / -1; }
.form-group label { font-size: 0.78rem; color: #6b7280; font-weight: 500; }
.receipt-upload-zone { border: 1.5px dashed #b9d9ce; background-color: #f7fcfa; border-radius: 12px; padding: 0.9rem 1.1rem; }
</style>