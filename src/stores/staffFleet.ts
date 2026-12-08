import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export interface VehicleItem {
  id: string
  plate: string
  type: string
  seats: number
  latestMileage: number
  status: 'ว่าง' | 'ใช้งานอยู่'
}

export interface MileageCheckItem {
  id: string
  dateLabel: string
  plate: string
  beforeMileage: number
  afterMileage: number
  distance: number
  checkResult: 'ต่อเนื่อง' | 'เลขไมล์ก่อนไม่ตรงกับครั้งก่อน' | 'ยืนยันแล้ว' | 'ส่งกลับแก้ไข'
  statusType: 'ok' | 'warn' | 'returned'
}

export interface PendingTripOption {
  id: string
  label: string
  dateLabel: string
  plate: string
  traveler: string
  defaultBefore: number
  isRecorded: boolean
}

export interface ExpenseRow {
  id: string
  dateLabel: string
  plate: string
  traveler: string
  distance: number
  fuelCost: number
  receiptStatus: 'แนบแล้ว' | 'ยังไม่แนบ'
  status: 'ปกติ' | 'ผิดปกติ' | 'รอตรวจสอบ'
  stationName: string
  receiptNo: string
  liters: number
  pricePerLiter: number
  receiptImageUrl?: string
  receiptFileName?: string
  remark: string
}

export interface ToastNotification {
  id: number
  type: 'success' | 'warning' | 'error'
  title: string
  message: string
}

export const useStaffFleetStore = defineStore('staffFleet', () => {
  // 1. ข้อมูลรถยนต์ส่วนกลาง
  const fleetVehicles = ref<VehicleItem[]>([
    { id: 'V-01', plate: 'กย 1234', type: 'รถเก๋ง', seats: 4, latestMileage: 45010, status: 'ว่าง' },
    { id: 'V-02', plate: 'งจ 5678', type: 'รถตู้', seats: 12, latestMileage: 45238, status: 'ใช้งานอยู่' },
    { id: 'V-03', plate: 'ฉช 9012', type: 'รถกระบะ', seats: 5, latestMileage: 61872, status: 'ว่าง' },
    { id: 'V-04', plate: 'นข 3456', type: 'รถตู้พยาบาล', seats: 8, latestMileage: 38420, status: 'ใช้งานอยู่' },
    { id: 'V-05', plate: 'กข 7890', type: 'รถเก๋ง', seats: 4, latestMileage: 29150, status: 'ว่าง' }
  ])

  const totalVehiclesCount = computed(() => fleetVehicles.value.length)
  const inUseTodayCount = computed(() => fleetVehicles.value.filter((v) => v.status === 'ใช้งานอยู่').length)

  // 2. ข้อมูลตรวจสอบเลขไมล์
  const mileageLogs = ref<MileageCheckItem[]>([
    {
      id: 'ML-01',
      dateLabel: '3 ธ.ค.',
      plate: 'งจ 5678',
      beforeMileage: 45120,
      afterMileage: 45238,
      distance: 118,
      checkResult: 'ต่อเนื่อง',
      statusType: 'ok'
    },
    {
      id: 'ML-02',
      dateLabel: '2 ธ.ค.',
      plate: 'กย 1234',
      beforeMileage: 44950,
      afterMileage: 45010,
      distance: 60,
      checkResult: 'เลขไมล์ก่อนไม่ตรงกับครั้งก่อน',
      statusType: 'warn'
    }
  ])

  const pendingMileageCount = computed(
    () => mileageLogs.value.filter((m) => m.statusType === 'warn').length
  )

  // 3. รายการเดินทางรอบันทึก
  const tripScheduleOptions = ref<PendingTripOption[]>([
    {
      id: 'TRIP-01',
      label: '5 ธ.ค. 2569 — รถตู้ งจ 5678 (สมชาย ใจดี)',
      dateLabel: '5 ธ.ค.',
      plate: 'งจ 5678',
      traveler: 'สมชาย ใจดี',
      defaultBefore: 45238,
      isRecorded: false
    },
    {
      id: 'TRIP-02',
      label: '5 ธ.ค. 2569 — รถเก๋ง กย 1234 (สมหญิง รักเรียน)',
      dateLabel: '5 ธ.ค.',
      plate: 'กย 1234',
      traveler: 'สมหญิง รักเรียน',
      defaultBefore: 45010,
      isRecorded: false
    },
    {
      id: 'TRIP-03',
      label: '4 ธ.ค. 2569 — รถกระบะ ฉช 9012 (สมศักดิ์ ใจดี)',
      dateLabel: '4 ธ.ค.',
      plate: 'ฉช 9012',
      traveler: 'สมศักดิ์ ใจดี',
      defaultBefore: 61872,
      isRecorded: false
    }
  ])

  const unrecordedTripOptions = computed(() =>
    tripScheduleOptions.value.filter((t) => !t.isRecorded)
  )

  // 4. ข้อมูลรายการค่าใช้จ่าย
  const expenseRecords = ref<ExpenseRow[]>([
    {
      id: 'EXP-01',
      dateLabel: '3 ธ.ค.',
      plate: 'งจ 5678',
      traveler: 'สมชาย รักเรียน',
      distance: 118,
      fuelCost: 490,
      receiptStatus: 'แนบแล้ว',
      status: 'ปกติ',
      stationName: 'ปตท. สาขาทางหลวงหมายเลข 3',
      receiptNo: 'INV-20261203-084',
      liters: 14.0,
      pricePerLiter: 35.0,
      remark: 'อัตราสิ้นเปลืองปกติ (4.15 บาท/กม.)'
    },
    {
      id: 'EXP-02',
      dateLabel: '2 ธ.ค.',
      plate: 'กย 1234',
      traveler: 'สมหญิง รักเรียน',
      distance: 60,
      fuelCost: 900,
      receiptStatus: 'แนบแล้ว',
      status: 'ผิดปกติ',
      stationName: 'บางจาก สาขาสุขุมวิท กม.145',
      receiptNo: 'INV-20261202-119',
      liters: 25.71,
      pricePerLiter: 35.0,
      remark: 'พบความผิดปกติ: ระยะทาง 60 กม. แต่เติมน้ำมัน 900 บาท (เฉลี่ย 15.0 บาท/กม.)'
    },
    {
      id: 'EXP-03',
      dateLabel: '1 ธ.ค.',
      plate: 'ฉช 9012',
      traveler: 'สมศักดิ์ ใจดี',
      distance: 90,
      fuelCost: 520,
      receiptStatus: 'ยังไม่แนบ',
      status: 'รอตรวจสอบ',
      stationName: '-',
      receiptNo: '-',
      liters: 14.85,
      pricePerLiter: 35.0,
      remark: 'ยังไม่มีไฟล์ภาพใบเสร็จแนบในระบบ'
    }
  ])

  // 5. ระบบ Notification กลาง
  const notifications = ref<ToastNotification[]>([])
  let notifSeed = 1

  const pushNotification = (
    title: string,
    message: string,
    type: 'success' | 'warning' | 'error' = 'success'
  ) => {
    const id = notifSeed++
    notifications.value.push({ id, type, title, message })
    setTimeout(() => {
      removeNotification(id)
    }, 4200)
  }

  const removeNotification = (id: number) => {
    notifications.value = notifications.value.filter((n) => n.id !== id)
  }

  return {
    fleetVehicles,
    totalVehiclesCount,
    inUseTodayCount,
    mileageLogs,
    pendingMileageCount,
    tripScheduleOptions,
    unrecordedTripOptions,
    expenseRecords,
    notifications,
    pushNotification,
    removeNotification
  }
})