<script setup lang="ts">
import { ref } from 'vue'
import { FileText, X, Check } from 'lucide-vue-next'
import { useStaffFleetStore } from '../stores/staffFleet'
import type { ExpenseRow } from '../stores/staffFleet'

const staffStore = useStaffFleetStore()
const selectedReceiptExpense = ref<ExpenseRow | null>(null)

const openReceiptModal = (item: ExpenseRow) => {
  if (item.receiptStatus !== 'แนบแล้ว') {
    staffStore.pushNotification('ยังไม่มีไฟล์ใบเสร็จ', `รายการวันที่ ${item.dateLabel} ยังไม่ได้แนบใบเสร็จ`, 'warning')
    return
  }
  selectedReceiptExpense.value = item
}

const updateExpenseStatus = (newStatus: 'ปกติ' | 'ผิดปกติ') => {
  if (!selectedReceiptExpense.value) return
  selectedReceiptExpense.value.status = newStatus
  const plate = selectedReceiptExpense.value.plate
  selectedReceiptExpense.value = null
  staffStore.pushNotification('อัปเดตสถานะค่าใช้จ่ายแล้ว', `บันทึกสถานะรถ ${plate} เป็น "${newStatus}" เรียบร้อยแล้ว`, newStatus === 'ปกติ' ? 'success' : 'warning')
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
              <th>ผู้เดินทาง</th>
              <th>ระยะทาง (กม.)</th>
              <th>ค่าน้ำมัน (บาท)</th>
              <th>ใบเสร็จ</th>
              <th>สถานะ</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="exp in staffStore.expenseRecords" :key="exp.id">
              <td>{{ exp.dateLabel }}</td>
              <td class="font-semibold">{{ exp.plate }}</td>
              <td>{{ exp.traveler }}</td>
              <td>{{ exp.distance }}</td>
              <td>{{ exp.fuelCost.toLocaleString() }}</td>
              <td>
                <button v-if="exp.receiptStatus === 'แนบแล้ว'" type="button" class="btn-receipt-link gov-btn" @click="openReceiptModal(exp)">
                  <FileText :size="14" :stroke-width="2" />
                  <span>ดูใบเสร็จ</span>
                </button>
                <span v-else style="color:#9ca3af;font-size:0.8rem">ยังไม่แนบ</span>
              </td>
              <td>
                <span class="status-chip" :class="exp.status === 'ปกติ' ? 'chip-free' : exp.status === 'ผิดปกติ' ? 'chip-busy' : 'chip-warn'">
                  {{ exp.status }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-if="selectedReceiptExpense" class="modal-overlay" @click.self="selectedReceiptExpense = null">
      <div class="inspect-modal-card">
        <div class="modal-head">
          <div>
            <span class="modal-code">หลักฐานใบเสร็จค่าน้ำมัน • {{ selectedReceiptExpense.receiptNo }}</span>
            <h3>รายละเอียดใบเสร็จ ({{ selectedReceiptExpense.plate }})</h3>
          </div>
          <button type="button" class="btn-close-x gov-btn" @click="selectedReceiptExpense = null">
            <X :size="16" :stroke-width="2.2" />
          </button>
        </div>

        <div v-if="selectedReceiptExpense.receiptImageUrl" style="margin-bottom:0.8rem;text-align:center">
          <img :src="selectedReceiptExpense.receiptImageUrl" style="max-width:100%;max-height:200px;border-radius:10px" />
        </div>

        <div class="receipt-slip-preview">
          <div style="display:flex;justify-content:space-between">
            <strong>{{ selectedReceiptExpense.stationName }}</strong>
            <span>วันที่ {{ selectedReceiptExpense.dateLabel }} 2569</span>
          </div>
          <div style="border-top:1px dashed #d1d5db;margin:0.3rem 0"></div>
          <div style="display:flex;justify-content:space-between"><span>ปริมาณน้ำมัน:</span><strong>{{ selectedReceiptExpense.liters.toFixed(2) }} ลิตร</strong></div>
          <div style="display:flex;justify-content:space-between"><span>ระยะทาง:</span><strong>{{ selectedReceiptExpense.distance }} กม.</strong></div>
          <div style="border-top:1px dashed #d1d5db;margin:0.3rem 0"></div>
          <div style="display:flex;justify-content:space-between;color:#0e6f50;font-size:0.95rem">
            <span>ยอดชำระสุทธิ</span><strong>{{ selectedReceiptExpense.fuelCost.toLocaleString() }}.00 บาท</strong>
          </div>
        </div>

        <div class="modal-footer-btns">
          <button type="button" class="btn-reject gov-btn" @click="updateExpenseStatus('ผิดปกติ')">
            <X :size="15" :stroke-width="2.2" />
            <span>แจ้งยอดผิดปกติ</span>
          </button>
          <button type="button" class="btn-approve gov-btn" @click="updateExpenseStatus('ปกติ')">
            <Check :size="15" :stroke-width="2.2" />
            <span>ยืนยันใบเสร็จถูกต้อง</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.btn-receipt-link { background-color: #f0faf6; color: #0e6f50; border: 1px solid #b7dfd1; border-radius: 7px; padding: 0.28rem 0.72rem; font-size: 0.76rem; font-weight: 600; font-family: inherit; cursor: pointer; display: inline-flex; align-items: center; gap: 0.35rem; }
.btn-receipt-link:hover { background-color: #0e6f50; color: #ffffff; }
.receipt-slip-preview { background-color: #f8faf9; border: 1px dashed #cbd5e1; border-radius: 12px; padding: 1rem 1.15rem; display: flex; flex-direction: column; gap: 0.45rem; font-size: 0.82rem; }
</style>