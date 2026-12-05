<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from './stores/auth'
import { useCalendarStore, type BookingItem } from './stores/calendar'

const router = useRouter()
const authStore = useAuthStore()
const calendarStore = useCalendarStore()

const staffName = computed(() => authStore.user?.fullName || 'วิภาดา รักงาน')
const staffDept = computed(() => authStore.user?.department || 'งานบริหารทั่วไป (เจ้าหน้าที่)')

// เมนูหลักบน Navbar (รองรับครบทั้ง 8 หน้า)
type StaffPageKey =
  | 'dashboard'
  | 'requests'
  | 'schedule'
  | 'vehicles'
  | 'mileage'
  | 'tripRecord'
  | 'expenses'
  | 'reports'

const activePage = ref<StaffPageKey>('dashboard')
const showProfileMenu = ref(false)

// ==========================================
// 1. ข้อมูลรถยนต์ส่วนกลาง (ใช้ร่วมกันทุกหน้า)
// ==========================================
interface VehicleItem {
  id: string
  plate: string
  type: string
  seats: number
  latestMileage: number
  status: 'ว่าง' | 'ใช้งานอยู่'
}

const fleetVehicles = ref<VehicleItem[]>([
  { id: 'V-01', plate: 'กย 1234', type: 'รถเก๋ง', seats: 4, latestMileage: 45010, status: 'ว่าง' },
  { id: 'V-02', plate: 'งจ 5678', type: 'รถตู้', seats: 12, latestMileage: 45238, status: 'ใช้งานอยู่' },
  { id: 'V-03', plate: 'ฉช 9012', type: 'รถกระบะ', seats: 5, latestMileage: 61872, status: 'ว่าง' },
  { id: 'V-04', plate: 'นข 3456', type: 'รถตู้พยาบาล', seats: 8, latestMileage: 38420, status: 'ใช้งานอยู่' },
  { id: 'V-05', plate: 'กข 7890', type: 'รถเก๋ง', seats: 4, latestMileage: 29150, status: 'ว่าง' }
])

const totalVehiclesCount = computed(() => fleetVehicles.value.length)
const inUseTodayCount = computed(() => fleetVehicles.value.filter((v) => v.status === 'ใช้งานอยู่').length)
const pendingBookings = computed(() => calendarStore.bookings.filter((b) => b.status === 'รออนุมัติ'))

// ==========================================
// 2. หน้าจัดการคำขอใช้รถ
// ==========================================
const allocationInputs = ref<Record<string, string>>({})
if (pendingBookings.value.length > 0 && pendingBookings.value[0]) {
  allocationInputs.value[pendingBookings.value[0].id] = 'กย 1234'
}

// ==========================================
// 3. หน้าปฏิทินจัดสรรรถ (ตารางปฏิทินรายเดือนเต็มรูปแบบ)
// ==========================================
const calYear = ref(2026)
const calMonth = ref(11) // 0 = ม.ค., 11 = ธ.ค. 2569
const selectedCalDate = ref('2026-12-08')

const thaiMonthNames = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
]
const weekDayHeaders = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.']

const calMonthLabel = computed(() => `${thaiMonthNames[calMonth.value]} ${calYear.value + 543}`)

const prevCalMonth = () => {
  if (calMonth.value === 0) {
    calMonth.value = 11
    calYear.value--
  } else {
    calMonth.value--
  }
}

const nextCalMonth = () => {
  if (calMonth.value === 11) {
    calMonth.value = 0
    calYear.value++
  } else {
    calMonth.value++
  }
}

const resetCalToday = () => {
  calYear.value = 2026
  calMonth.value = 11
  selectedCalDate.value = '2026-12-05'
}

interface CalAllocEvent {
  id: string
  plate: string
  requester: string
  timeRange: string
  status: string
}

const scheduleEventsByDate = computed<Record<string, CalAllocEvent[]>>(() => {
  const map: Record<string, CalAllocEvent[]> = {
    '2026-12-08': [
      { id: 'BK-0412', plate: 'กย 1234', requester: 'สมชาย ใจดี', timeRange: '08:30 - 16:30', status: 'อนุมัติแล้ว' }
    ],
    '2026-12-09': [
      { id: 'BK-0414', plate: 'งจ 5678', requester: 'สมหญิง รักเรียน', timeRange: '09:00 - 15:00', status: 'อนุมัติแล้ว' },
      { id: 'BK-0413', plate: 'ฉช 9012', requester: 'สมศักดิ์ ใจดี', timeRange: '10:00 - 14:00', status: 'รออนุมัติ' }
    ],
    '2026-12-10': [
      { id: 'BK-0414', plate: 'งจ 5678', requester: 'สมหญิง รักเรียน', timeRange: '09:00 - 15:00', status: 'อนุมัติแล้ว' }
    ],
    '2026-12-11': [
      { id: 'BK-0420', plate: 'กย 1234', requester: 'วิชัย มั่นคง', timeRange: '08:00 - 12:00', status: 'อนุมัติแล้ว' }
    ],
    '2026-12-12': [
      { id: 'BK-0425', plate: 'ฉช 9012', requester: 'นภา สดใส', timeRange: '13:00 - 17:00', status: 'อนุมัติแล้ว' }
    ]
  }

  calendarStore.bookings.forEach((bk) => {
    if (!map[bk.date]) map[bk.date] = []
    if (!map[bk.date]!.some((e) => e.id === bk.id)) {
      map[bk.date]!.push({
        id: bk.id,
        plate: bk.carPlate || 'รอระบุรถ',
        requester: bk.requesterName,
        timeRange: `${bk.startTime} - ${bk.endTime}`,
        status: bk.status
      })
    }
  })

  return map
})

interface CalGridCell {
  dateStr: string
  dayNum: number
  isCurrentMonth: boolean
  isToday: boolean
  events: CalAllocEvent[]
}

const calendarGridCells = computed<CalGridCell[]>(() => {
  const year = calYear.value
  const month = calMonth.value
  const firstDayOfWeek = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const daysInPrevMonth = new Date(year, month, 0).getDate()

  const cells: CalGridCell[] = []

  for (let i = firstDayOfWeek - 1; i >= 0; i--) {
    const d = daysInPrevMonth - i
    const prevM = month === 0 ? 12 : month
    const prevY = month === 0 ? year - 1 : year
    const dateStr = `${prevY}-${String(prevM).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    cells.push({
      dateStr,
      dayNum: d,
      isCurrentMonth: false,
      isToday: false,
      events: scheduleEventsByDate.value[dateStr] || []
    })
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    cells.push({
      dateStr,
      dayNum: d,
      isCurrentMonth: true,
      isToday: dateStr === '2026-12-05',
      events: scheduleEventsByDate.value[dateStr] || []
    })
  }

  const totalNeeded = cells.length <= 35 ? 35 : 42
  let nextDay = 1
  while (cells.length < totalNeeded) {
    const nextM = month === 11 ? 1 : month + 2
    const nextY = month === 11 ? year + 1 : year
    const dateStr = `${nextY}-${String(nextM).padStart(2, '0')}-${String(nextDay).padStart(2, '0')}`
    cells.push({
      dateStr,
      dayNum: nextDay++,
      isCurrentMonth: false,
      isToday: false,
      events: scheduleEventsByDate.value[dateStr] || []
    })
  }

  return cells
})

// ==========================================
// 4. หน้าจัดการรถยนต์ (เพิ่ม / แก้ไข รถยนต์)
// ==========================================
const selectedVehicleId = ref<string>('V-01')
const showVehicleModal = ref(false)
const vehicleModalMode = ref<'add' | 'edit'>('add')
const vehicleForm = ref({
  id: '',
  plate: '',
  type: 'รถเก๋ง',
  seats: 4,
  latestMileage: 0,
  status: 'ว่าง' as 'ว่าง' | 'ใช้งานอยู่'
})

const openAddVehicleModal = () => {
  vehicleModalMode.value = 'add'
  vehicleForm.value = {
    id: `V-0${fleetVehicles.value.length + 1}`,
    plate: '',
    type: 'รถเก๋ง',
    seats: 4,
    latestMileage: 0,
    status: 'ว่าง'
  }
  showVehicleModal.value = true
}

const openEditVehicleModal = () => {
  const target = fleetVehicles.value.find((v) => v.id === selectedVehicleId.value) || fleetVehicles.value[0]
  if (!target) return
  vehicleModalMode.value = 'edit'
  vehicleForm.value = { ...target }
  showVehicleModal.value = true
}

const submitVehicleForm = () => {
  if (!vehicleForm.value.plate.trim()) {
    pushNotification('ข้อมูลไม่ครบถ้วน', 'กรุณาระบุเลขทะเบียนรถยนต์', 'warning')
    return
  }

  if (vehicleModalMode.value === 'add') {
    fleetVehicles.value.push({ ...vehicleForm.value })
    selectedVehicleId.value = vehicleForm.value.id
    pushNotification('เพิ่มรถยนต์สำเร็จ', `เพิ่มรถทะเบียน ${vehicleForm.value.plate} เข้าสู่ระบบแล้ว`, 'success')
  } else {
    const idx = fleetVehicles.value.findIndex((v) => v.id === vehicleForm.value.id)
    if (idx !== -1) {
      fleetVehicles.value[idx] = { ...vehicleForm.value }
    }
    pushNotification('แก้ไขข้อมูลสำเร็จ', `อัปเดตข้อมูลรถทะเบียน ${vehicleForm.value.plate} เรียบร้อยแล้ว`, 'success')
  }
  showVehicleModal.value = false
}

// ==========================================
// 5. หน้าตรวจสอบเลขไมล์
// ==========================================
interface MileageCheckItem {
  id: string
  dateLabel: string
  plate: string
  beforeMileage: number
  afterMileage: number
  distance: number
  checkResult: 'ต่อเนื่อง' | 'เลขไมล์ก่อนไม่ตรงกับครั้งก่อน' | 'ยืนยันแล้ว' | 'ส่งกลับแก้ไข'
  statusType: 'ok' | 'warn' | 'returned'
}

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

const selectedMileageId = ref<string>('ML-01')

const pendingMileageCount = computed(
  () => mileageLogs.value.filter((m) => m.statusType === 'warn').length
)

const confirmSelectedMileage = () => {
  const target = mileageLogs.value.find((m) => m.id === selectedMileageId.value)
  if (!target) return
  target.checkResult = 'ยืนยันแล้ว'
  target.statusType = 'ok'
  pushNotification(
    'ยืนยันความถูกต้องเรียบร้อย',
    `ยืนยันเลขไมล์รถทะเบียน ${target.plate} (${target.dateLabel}) ถูกต้องแล้ว`,
    'success'
  )
}

const returnSelectedMileage = () => {
  const target = mileageLogs.value.find((m) => m.id === selectedMileageId.value)
  if (!target) return
  target.checkResult = 'ส่งกลับแก้ไข'
  target.statusType = 'returned'
  pushNotification(
    'ส่งกลับให้แก้ไขแล้ว',
    `ส่งรายการเลขไมล์ทะเบียน ${target.plate} (${target.dateLabel}) กลับไปยังผู้บันทึกแล้ว`,
    'warning'
  )
}

// ==========================================
// 6. หน้าบันทึกการเดินทางและค่าใช้จ่าย (กันซ้ำ + แนบรูปใบเสร็จ)
// ==========================================
interface PendingTripOption {
  id: string
  label: string
  dateLabel: string
  plate: string
  traveler: string
  defaultBefore: number
  isRecorded: boolean
}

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

// เฉพาะรายการเดินทางที่ยังไม่ได้บันทึก (ตัดรายการที่บันทึกแล้วออก ป้องกันการบันทึกซ้ำ)
const unrecordedTripOptions = computed(() =>
  tripScheduleOptions.value.filter((t) => !t.isRecorded)
)

const tripRecordForm = ref({
  tripId: 'TRIP-01',
  beforeMileage: 45238,
  afterMileage: 45356,
  fuelLiters: 14.0,
  pricePerLiter: 35.0,
  receiptFileName: '',
  receiptPreviewUrl: ''
})

const onSelectTripChange = () => {
  const found = tripScheduleOptions.value.find((t) => t.id === tripRecordForm.value.tripId)
  if (found) {
    tripRecordForm.value.beforeMileage = found.defaultBefore
    tripRecordForm.value.afterMileage = found.defaultBefore + 60
  }
}

const receiptInputRef = ref<HTMLInputElement | null>(null)

const handleReceiptFileUpload = (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (!file) return

  tripRecordForm.value.receiptFileName = file.name
  const reader = new FileReader()
  reader.onload = () => {
    tripRecordForm.value.receiptPreviewUrl = String(reader.result || '')
  }
  reader.readAsDataURL(file)
}

const removeUploadedReceipt = () => {
  tripRecordForm.value.receiptFileName = ''
  tripRecordForm.value.receiptPreviewUrl = ''
  if (receiptInputRef.value) {
    receiptInputRef.value.value = ''
  }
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
  const selectedTrip = tripScheduleOptions.value.find((t) => t.id === tripRecordForm.value.tripId)

  // ป้องกันการกดบันทึกซ้ำ
  if (!selectedTrip || selectedTrip.isRecorded) {
    pushNotification(
      'ไม่สามารถบันทึกซ้ำได้',
      'รายการเดินทางนี้ถูกบันทึกข้อมูลไปเรียบร้อยแล้ว หรือไม่มีรายการรอบันทึก',
      'warning'
    )
    return
  }

  if (autoCalculatedDistance.value <= 0) {
    pushNotification(
      'เลขไมล์ไม่ถูกต้อง',
      'เลขไมล์หลังเดินทางต้องมากกว่าเลขไมล์ก่อนเดินทาง',
      'warning'
    )
    return
  }

  const hasReceipt = Boolean(tripRecordForm.value.receiptFileName)

  // บันทึกลงตารางรายการค่าใช้จ่าย
  expenseRecords.value.unshift({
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
    remark: hasReceipt
      ? `แนบหลักฐานใบเสร็จ (${tripRecordForm.value.receiptFileName}) เรียบร้อยแล้ว`
      : 'ยังไม่ได้แนบรูปใบเสร็จค่าน้ำมัน รอเจ้าหน้าที่ตรวจสอบ'
  })

  // บันทึกลงตารางตรวจสอบเลขไมล์
  mileageLogs.value.unshift({
    id: `ML-${selectedTrip.id}`,
    dateLabel: selectedTrip.dateLabel,
    plate: selectedTrip.plate,
    beforeMileage: Number(tripRecordForm.value.beforeMileage),
    afterMileage: Number(tripRecordForm.value.afterMileage),
    distance: autoCalculatedDistance.value,
    checkResult: 'ต่อเนื่อง',
    statusType: 'ok'
  })

  // อัปเดตเลขไมล์ล่าสุดของรถคันนั้น
  const targetCar = fleetVehicles.value.find((v) => v.plate === selectedTrip.plate)
  if (targetCar) {
    targetCar.latestMileage = Number(tripRecordForm.value.afterMileage)
  }

  // ล็อกสถานะว่าทริปนี้บันทึกแล้ว (ตัดออกจาก Dropdown กันบันทึกซ้ำ)
  selectedTrip.isRecorded = true

  // เลือกรายการถัดไปที่ยังไม่บันทึกให้อัตโนมัติ
  const nextAvailable = unrecordedTripOptions.value[0]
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

  pushNotification(
    'บันทึกข้อมูลการเดินทางสำเร็จ',
    `บันทึกทริป ${selectedTrip.plate} (${autoCalculatedDistance.value} กม.) เรียบร้อยแล้ว`,
    'success'
  )
}

const resetTripRecordForm = () => {
  const currentTrip = unrecordedTripOptions.value[0]
  tripRecordForm.value = {
    tripId: currentTrip ? currentTrip.id : '',
    beforeMileage: currentTrip ? currentTrip.defaultBefore : 0,
    afterMileage: 0,
    fuelLiters: 0,
    pricePerLiter: 35.0,
    receiptFileName: '',
    receiptPreviewUrl: ''
  }
  if (receiptInputRef.value) receiptInputRef.value.value = ''
  pushNotification('ล้างข้อมูลฟอร์มแล้ว', 'รีเซ็ตช่องกรอกบันทึกการเดินทางเรียบร้อย', 'warning')
}

// ==========================================
// 7. หน้ารายการค่าใช้จ่ายจากการเดินทาง + ดูใบเสร็จ
// ==========================================
interface ExpenseRow {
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

const selectedReceiptExpense = ref<ExpenseRow | null>(null)

const openReceiptDetailModal = (item: ExpenseRow) => {
  if (item.receiptStatus !== 'แนบแล้ว') {
    pushNotification('ยังไม่มีไฟล์ใบเสร็จ', `รายการวันที่ ${item.dateLabel} (${item.plate}) ยังไม่ได้แนบใบเสร็จ`, 'warning')
    return
  }
  selectedReceiptExpense.value = item
}

const updateExpenseStatusFromModal = (newStatus: 'ปกติ' | 'ผิดปกติ') => {
  if (!selectedReceiptExpense.value) return
  selectedReceiptExpense.value.status = newStatus
  const plate = selectedReceiptExpense.value.plate
  selectedReceiptExpense.value = null
  pushNotification(
    'อัปเดตสถานะค่าใช้จ่ายแล้ว',
    `บันทึกสถานะรายการรถทะเบียน ${plate} เป็น "${newStatus}" เรียบร้อยแล้ว`,
    newStatus === 'ปกติ' ? 'success' : 'warning'
  )
}

// ==========================================
// 8. หน้ารายงานค่าใช้จ่าย + ส่งออกรายงาน CSV
// ==========================================
const reportFilterMonth = ref('ธันวาคม 2569')
const reportFilterVehicle = ref('ทั้งหมด')

interface ReportSummaryRow {
  plate: string
  trips: number
  totalDistance: number
  totalFuelCost: number
  avgCostPerKm: number
}

const allReportRows = ref<ReportSummaryRow[]>([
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
    ...filteredReportRows.value.map((r) =>
      [r.plate, r.trips, r.totalDistance, r.totalFuelCost, r.avgCostPerKm].join(',')
    )
  ]
  const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `รายงานค่าใช้จ่าย_${reportFilterMonth.value}.csv`
  link.click()
  URL.revokeObjectURL(url)

  pushNotification(
    'ส่งออกรายงานสำเร็จ',
    `ดาวน์โหลดรายงานค่าใช้จ่ายประจำเดือน ${reportFilterMonth.value} เรียบร้อยแล้ว`,
    'success'
  )
}

// ==========================================
// ระบบ Floating Notification (มุมขวาบน)
// ==========================================
interface ToastNotification {
  id: number
  type: 'success' | 'warning' | 'error'
  title: string
  message: string
}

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

// ==========================================
// Modal ดูรายละเอียดคำขอใช้รถ
// ==========================================
const selectedRequest = ref<BookingItem | null>(null)
const assignForm = ref({
  carPlate: 'กย 1234 (รถเก๋ง)',
  driverName: 'นายสมหมาย ใจซื่อ'
})

const openInspectModal = (item: BookingItem) => {
  selectedRequest.value = item
  const typedPlate = (allocationInputs.value[item.id] || '').trim()
  const matchedCar = fleetVehicles.value.find((v) => v.plate === typedPlate)
  assignForm.value = {
    carPlate: matchedCar
      ? `${matchedCar.plate} (${matchedCar.type})`
      : item.carPlate || 'กย 1234 (รถเก๋ง)',
    driverName: item.driverName || 'นายสมหมาย ใจซื่อ'
  }
}

const approveRequest = () => {
  if (!selectedRequest.value) return
  const targetId = selectedRequest.value.id
  const target = calendarStore.bookings.find((b) => b.id === targetId)
  if (target) {
    target.status = 'อนุมัติแล้ว'
    target.carPlate = assignForm.value.carPlate
    target.driverName = assignForm.value.driverName
  }
  selectedRequest.value = null
  pushNotification('อนุมัติคำขอเรียบร้อย', `อนุมัติคำขอ ${targetId} และจัดสรรรถเรียบร้อยแล้ว`, 'success')
}

const rejectRequest = () => {
  if (!selectedRequest.value) return
  const targetId = selectedRequest.value.id
  const target = calendarStore.bookings.find((b) => b.id === targetId)
  if (target) {
    target.status = 'ไม่อนุมัติ'
  }
  selectedRequest.value = null
  pushNotification('บันทึกผลการพิจารณาแล้ว', `บันทึกสถานะ "ไม่อนุมัติ" สำหรับคำขอ ${targetId} เรียบร้อย`, 'warning')
}

const handleLogout = () => {
  showProfileMenu.value = false
  authStore.logout()
  router.push('/')
}

const pageHeadingText = computed(() => {
  const map: Record<StaffPageKey, string> = {
    dashboard: 'แดชบอร์ดรถยนต์',
    requests: 'จัดการคำขอใช้รถ',
    schedule: 'ปฏิทินจัดสรรรถ',
    vehicles: 'จัดการรถยนต์',
    mileage: 'ตรวจสอบเลขไมล์',
    tripRecord: 'บันทึกการเดินทางและค่าใช้จ่าย',
    expenses: 'รายการค่าใช้จ่ายจากการเดินทาง',
    reports: 'รายงานค่าใช้จ่าย'
  }
  return map[activePage.value]
})
</script>

<template>
  <div class="staff-wrapper" @click="showProfileMenu = false">
    <!-- Floating Notification Stack (มุมขวาบน) -->
    <div class="notification-stack" aria-live="polite">
      <TransitionGroup name="notif-slide">
        <div
          v-for="item in notifications"
          :key="item.id"
          class="toast-card"
          :class="item.type"
        >
          <div class="toast-icon-wrap">
            <span v-if="item.type === 'success'">✓</span>
            <span v-else-if="item.type === 'warning'">!</span>
            <span v-else>✕</span>
          </div>

          <div class="toast-content">
            <div class="toast-title">{{ item.title }}</div>
            <div class="toast-msg">{{ item.message }}</div>
          </div>

          <button
            type="button"
            class="toast-dismiss"
            aria-label="ปิดการแจ้งเตือน"
            @click="removeNotification(item.id)"
          >
            ✕
          </button>

          <div class="toast-progress-track">
            <div class="toast-progress-bar"></div>
          </div>
        </div>
      </TransitionGroup>
    </div>

    <!-- Top Dark Green Navbar -->
    <header class="staff-navbar">
      <div class="brand-title gov-nav-btn" @click="activePage = 'dashboard'">
        ระบบบริหารยานพาหนะ
      </div>

      <nav class="staff-nav-links">
        <button
          type="button"
          class="nav-item gov-nav-btn"
          :class="{ active: activePage === 'dashboard' }"
          @click="activePage = 'dashboard'"
        >
          แดชบอร์ด
        </button>
        <button
          type="button"
          class="nav-item gov-nav-btn"
          :class="{ active: activePage === 'requests' }"
          @click="activePage = 'requests'"
        >
          คำขอใช้รถ
          <span v-if="pendingBookings.length > 0" class="nav-count-badge">
            {{ pendingBookings.length }}
          </span>
        </button>
        <button
          type="button"
          class="nav-item gov-nav-btn"
          :class="{ active: activePage === 'schedule' }"
          @click="activePage = 'schedule'"
        >
          ปฏิทินจัดสรร
        </button>
        <button
          type="button"
          class="nav-item gov-nav-btn"
          :class="{ active: activePage === 'vehicles' }"
          @click="activePage = 'vehicles'"
        >
          จัดการรถยนต์
        </button>
        <button
          type="button"
          class="nav-item gov-nav-btn"
          :class="{ active: activePage === 'mileage' }"
          @click="activePage = 'mileage'"
        >
          ตรวจสอบเลขไมล์
        </button>
        <button
          type="button"
          class="nav-item gov-nav-btn"
          :class="{ active: activePage === 'tripRecord' }"
          @click="activePage = 'tripRecord'"
        >
          บันทึกการเดินทาง
          <span v-if="unrecordedTripOptions.length > 0" class="nav-count-badge">
            {{ unrecordedTripOptions.length }}
          </span>
        </button>
        <button
          type="button"
          class="nav-item gov-nav-btn"
          :class="{ active: activePage === 'expenses' }"
          @click="activePage = 'expenses'"
        >
          รายการค่าใช้จ่าย
        </button>
        <button
          type="button"
          class="nav-item gov-nav-btn"
          :class="{ active: activePage === 'reports' }"
          @click="activePage = 'reports'"
        >
          รายงาน
        </button>
        <span class="role-indicator-nav">เจ้าหน้าที่</span>
      </nav>
    </header>

    <!-- Mint Hero Banner + Content -->
    <section class="mint-hero-area">
      <div class="hero-inner">
        <div class="hero-top-row">
          <div>
            <h1 class="hero-heading">{{ pageHeadingText }}</h1>
          </div>

          <!-- ปุ่มโปรไฟล์ Smooth Dropdown -->
          <div class="profile-box" @click.stop>
            <button
              type="button"
              class="user-pill-btn gov-btn"
              :class="{ open: showProfileMenu }"
              @click="showProfileMenu = !showProfileMenu"
            >
              <span class="user-avatar-icon">👤</span>
              <span>{{ staffName }}</span>
              <span class="profile-chevron" :class="{ rotated: showProfileMenu }">⌄</span>
            </button>

            <Transition name="profile-smooth">
              <div v-if="showProfileMenu" class="profile-dropdown">
                <div class="pd-header">
                  <div class="pd-avatar">👤</div>
                  <div class="pd-info">
                    <div class="pd-name">{{ staffName }}</div>
                    <div class="pd-role">{{ staffDept }}</div>
                  </div>
                </div>
                <div class="pd-line"></div>
                <button type="button" class="pd-logout gov-btn" @click="handleLogout">
                  <span>🚪</span>
                  <span>ออกจากระบบ</span>
                </button>
              </div>
            </Transition>
          </div>
        </div>

        <!-- ==================================================== -->
        <!-- 1. แดชบอร์ดรถยนต์                                    -->
        <!-- ==================================================== -->
        <div v-if="activePage === 'dashboard'">
          <div class="kpi-cards-grid">
            <div class="kpi-card clickable-kpi" @click="activePage = 'vehicles'">
              <div class="kpi-label">รถทั้งหมด</div>
              <div class="kpi-value">{{ totalVehiclesCount }}</div>
            </div>

            <div class="kpi-card">
              <div class="kpi-label">ใช้งานวันนี้</div>
              <div class="kpi-value">{{ inUseTodayCount }}</div>
            </div>

            <div class="kpi-card clickable-kpi" @click="activePage = 'requests'">
              <div class="kpi-label">คำขอรอจัดสรร ↗</div>
              <div class="kpi-value">{{ pendingBookings.length }}</div>
            </div>

            <div class="kpi-card clickable-kpi" @click="activePage = 'mileage'">
              <div class="kpi-label">เลขไมล์รอตรวจ ↗</div>
              <div class="kpi-value">{{ pendingMileageCount }}</div>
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
                  <tr v-for="car in fleetVehicles" :key="car.id">
                    <td class="font-medium">{{ car.plate }}</td>
                    <td>{{ car.type }}</td>
                    <td>{{ car.seats }}</td>
                    <td>
                      <span
                        class="status-chip"
                        :class="car.status === 'ว่าง' ? 'chip-free' : 'chip-busy'"
                      >
                        {{ car.status }}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- ==================================================== -->
        <!-- 2. จัดการคำขอใช้รถ                                   -->
        <!-- ==================================================== -->
        <div v-else-if="activePage === 'requests'">
          <div class="white-sheet-card">
            <div v-if="pendingBookings.length === 0" class="empty-state-box">
              ไม่มีคำขอใช้รถที่รออนุมัติและรอจัดสรรในขณะนี้
            </div>

            <div v-else class="table-scroll">
              <table class="clean-gov-table">
                <thead>
                  <tr>
                    <th>เลขคำขอ</th>
                    <th>ผู้ขอ</th>
                    <th>วันที่</th>
                    <th>ที่นั่งที่ต้องการ</th>
                    <th>รถที่จัดสรร</th>
                    <th class="text-center">การดำเนินการ</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="req in pendingBookings" :key="req.id">
                    <td class="font-semibold">{{ req.id }}</td>
                    <td>{{ req.requesterName }}</td>
                    <td>{{ calendarStore.formatThaiShortDate(req.date) }}</td>
                    <td>{{ req.passengers.length }} คน</td>
                    <td class="alloc-input-cell">
                      <input
                        v-model="allocationInputs[req.id]"
                        type="text"
                        list="fleet-plate-list"
                        class="alloc-text-input"
                        placeholder="ระบุทะเบียนรถ เช่น กย 1234"
                      />
                    </td>
                    <td class="text-center">
                      <button
                        type="button"
                        class="btn-outline-detail gov-btn"
                        @click="openInspectModal(req)"
                      >
                        ดูรายละเอียด
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>

              <datalist id="fleet-plate-list">
                <option v-for="v in fleetVehicles" :key="v.id" :value="v.plate">
                  {{ v.plate }} ({{ v.type }} - {{ v.seats }} ที่นั่ง)
                </option>
              </datalist>
            </div>
          </div>
        </div>

        <!-- ==================================================== -->
        <!-- 3. ปฏิทินจัดสรรรถ (ตารางปฏิทินรายเดือนเต็มรูปแบบ)     -->
        <!-- ==================================================== -->
        <div v-else-if="activePage === 'schedule'">
          <div class="white-sheet-card cal-sheet-card">
            <div class="cal-toolbar">
              <div class="cal-nav-controls">
                <button type="button" class="cal-nav-btn gov-btn" @click="prevCalMonth">
                  ‹
                </button>
                <span class="cal-month-title">{{ calMonthLabel }}</span>
                <button type="button" class="cal-nav-btn gov-btn" @click="nextCalMonth">
                  ›
                </button>
                <button type="button" class="cal-today-btn gov-btn" @click="resetCalToday">
                  วันนี้
                </button>
              </div>

              <div class="cal-legend">
                <span class="legend-item">
                  <i class="legend-dot dot-approved"></i> อนุมัติ/จัดรถแล้ว
                </span>
                <span class="legend-item">
                  <i class="legend-dot dot-pending"></i> รออนุมัติ
                </span>
              </div>
            </div>

            <div class="cal-grid-header">
              <div
                v-for="(wDay, idx) in weekDayHeaders"
                :key="wDay"
                class="cal-weekday-cell"
                :class="{ 'weekend-col': idx === 0 || idx === 6 }"
              >
                {{ wDay }}
              </div>
            </div>

            <div class="cal-grid-body">
              <div
                v-for="cell in calendarGridCells"
                :key="cell.dateStr"
                class="cal-day-cell"
                :class="{
                  'other-month': !cell.isCurrentMonth,
                  'is-today': cell.isToday,
                  'is-selected': selectedCalDate === cell.dateStr
                }"
                @click="selectedCalDate = cell.dateStr"
              >
                <div class="cal-day-top">
                  <span class="cal-day-number">{{ cell.dayNum }}</span>
                </div>

                <div class="cal-events-list">
                  <div
                    v-for="ev in cell.events"
                    :key="`${cell.dateStr}-${ev.id}`"
                    class="cal-event-pill"
                    :class="ev.status === 'อนุมัติแล้ว' ? 'pill-approved' : 'pill-pending'"
                    :title="`${ev.id} | ${ev.plate} | ${ev.requester} (${ev.timeRange})`"
                  >
                    <strong>{{ ev.plate }}</strong>
                    <span>{{ ev.id }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- ==================================================== -->
        <!-- 4. จัดการรถยนต์                                      -->
        <!-- ==================================================== -->
        <div v-else-if="activePage === 'vehicles'">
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
                    v-for="car in fleetVehicles"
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
                      <span
                        class="status-chip"
                        :class="car.status === 'ว่าง' ? 'chip-free' : 'chip-busy'"
                      >
                        {{ car.status }}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div class="below-sheet-actions">
            <button type="button" class="btn-solid-green gov-btn" @click="openAddVehicleModal">
              เพิ่มรถยนต์
            </button>
            <button type="button" class="btn-outline-green gov-btn" @click="openEditVehicleModal">
              แก้ไข
            </button>
          </div>
        </div>

        <!-- ==================================================== -->
        <!-- 5. ตรวจสอบเลขไมล์                                    -->
        <!-- ==================================================== -->
        <div v-else-if="activePage === 'mileage'">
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
                    v-for="log in mileageLogs"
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
                        :class="
                          log.statusType === 'ok'
                            ? 'chip-free'
                            : log.statusType === 'warn'
                              ? 'chip-warn'
                              : 'chip-busy'
                        "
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
            <button type="button" class="btn-solid-green gov-btn" @click="confirmSelectedMileage">
              ยืนยันความถูกต้อง
            </button>
            <button type="button" class="btn-outline-green gov-btn" @click="returnSelectedMileage">
              ส่งกลับให้แก้ไข
            </button>
          </div>
        </div>

        <!-- ==================================================== -->
        <!-- 6. บันทึกการเดินทางและค่าใช้จ่าย (กันซ้ำ + แนบใบเสร็จ) -->
        <!-- ==================================================== -->
        <div v-else-if="activePage === 'tripRecord'">
          <div class="white-sheet-card">
            <div v-if="unrecordedTripOptions.length === 0" class="empty-state-box">
              ✓ บันทึกข้อมูลการเดินทางครบทุกรายการแล้ว (ไม่มีรายการค้างบันทึก)
            </div>

            <div v-else class="trip-form-grid">
              <div class="form-group full-span">
                <label>รายการเดินทาง (แสดงเฉพาะทริปที่ยังไม่ได้บันทึก)</label>
                <select
                  v-model="tripRecordForm.tripId"
                  class="gov-input-box"
                  @change="onSelectTripChange"
                >
                  <option v-for="opt in unrecordedTripOptions" :key="opt.id" :value="opt.id">
                    {{ opt.label }}
                  </option>
                </select>
              </div>

              <div class="form-group">
                <label>เลขไมล์ก่อนเดินทาง</label>
                <input
                  v-model.number="tripRecordForm.beforeMileage"
                  type="number"
                  class="gov-input-box"
                />
              </div>

              <div class="form-group">
                <label>เลขไมล์หลังเดินทาง</label>
                <input
                  v-model.number="tripRecordForm.afterMileage"
                  type="number"
                  class="gov-input-box"
                />
              </div>

              <div class="form-group">
                <label>ระยะทาง (กม.) คำนวณอัตโนมัติ</label>
                <input
                  :value="autoCalculatedDistance"
                  type="text"
                  readonly
                  class="gov-input-box readonly-mint-box"
                />
              </div>

              <div class="form-group">
                <label>น้ำมันที่เติม (ลิตร)</label>
                <input
                  v-model.number="tripRecordForm.fuelLiters"
                  type="number"
                  step="0.1"
                  class="gov-input-box"
                />
              </div>

              <div class="form-group">
                <label>ราคาต่อลิตร (บาท)</label>
                <input
                  v-model.number="tripRecordForm.pricePerLiter"
                  type="number"
                  step="0.01"
                  class="gov-input-box"
                />
              </div>

              <div class="form-group">
                <label>ค่าน้ำมัน (บาท) คำนวณอัตโนมัติ</label>
                <input
                  :value="autoCalculatedFuelCost.toFixed(2)"
                  type="text"
                  readonly
                  class="gov-input-box readonly-mint-box"
                />
              </div>

              <!-- ช่องอัปโหลดรูปใบเสร็จ/บิลค่าน้ำมัน -->
              <div class="form-group full-span">
                <label>แนบรูปใบเสร็จ / บิลค่าน้ำมัน (รองรับไฟล์ภาพ JPG, PNG)</label>
                <div class="receipt-upload-zone">
                  <input
                    ref="receiptInputRef"
                    type="file"
                    accept="image/*"
                    class="hidden-file-input"
                    @change="handleReceiptFileUpload"
                  />

                  <div v-if="!tripRecordForm.receiptFileName" class="upload-placeholder">
                    <button
                      type="button"
                      class="btn-outline-green gov-btn"
                      @click="receiptInputRef?.click()"
                    >
                      📎 เลือกรูปใบเสร็จ / บิลค่าน้ำมัน
                    </button>
                    <span class="upload-hint">
                      กรุณาถ่ายภาพหรืออัปโหลดสลิปใบเสร็จเพื่อใช้ประกอบการเบิกจ่าย
                    </span>
                  </div>

                  <div v-else class="uploaded-preview-bar">
                    <img
                      v-if="tripRecordForm.receiptPreviewUrl"
                      :src="tripRecordForm.receiptPreviewUrl"
                      alt="ตัวอย่างใบเสร็จ"
                      class="receipt-thumb-img"
                    />
                    <div class="uploaded-file-info">
                      <strong>{{ tripRecordForm.receiptFileName }}</strong>
                      <span>พร้อมแนบไปกับรายการบันทึกค่าใช้จ่าย</span>
                    </div>
                    <button
                      type="button"
                      class="btn-reject gov-btn"
                      @click="removeUploadedReceipt"
                    >
                      ลบรูป
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div v-if="unrecordedTripOptions.length > 0" class="below-sheet-actions">
            <button
              type="button"
              class="btn-solid-green gov-btn"
              @click="saveTripAndExpenseRecord"
            >
              บันทึกข้อมูลการเดินทาง
            </button>
            <button type="button" class="btn-outline-green gov-btn" @click="resetTripRecordForm">
              ล้างข้อมูล
            </button>
          </div>
        </div>

        <!-- ==================================================== -->
        <!-- 7. รายการค่าใช้จ่ายจากการเดินทาง + ดูใบเสร็จ         -->
        <!-- ==================================================== -->
        <div v-else-if="activePage === 'expenses'">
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
                  <tr v-for="exp in expenseRecords" :key="exp.id">
                    <td>{{ exp.dateLabel }}</td>
                    <td class="font-semibold">{{ exp.plate }}</td>
                    <td>{{ exp.traveler }}</td>
                    <td>{{ exp.distance }}</td>
                    <td>{{ exp.fuelCost.toLocaleString() }}</td>
                    <td>
                      <button
                        v-if="exp.receiptStatus === 'แนบแล้ว'"
                        type="button"
                        class="btn-receipt-link gov-btn"
                        @click="openReceiptDetailModal(exp)"
                      >
                        📄 ดูใบเสร็จ
                      </button>
                      <span v-else class="no-receipt-text">ยังไม่แนบ</span>
                    </td>
                    <td>
                      <span
                        class="status-chip"
                        :class="
                          exp.status === 'ปกติ'
                            ? 'chip-free'
                            : exp.status === 'ผิดปกติ'
                              ? 'chip-busy'
                              : 'chip-warn'
                        "
                      >
                        {{ exp.status }}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- ==================================================== -->
        <!-- 8. รายงานค่าใช้จ่าย                                  -->
        <!-- ==================================================== -->
        <div v-else-if="activePage === 'reports'">
          <div class="white-sheet-card filter-card-gap">
            <div class="report-filter-grid">
              <div class="form-group">
                <label>เดือน</label>
                <select v-model="reportFilterMonth" class="gov-input-box">
                  <option value="ธันวาคม 2569">ธันวาคม 2569</option>
                  <option value="พฤศจิกายน 2569">พฤศจิกายน 2569</option>
                  <option value="ตุลาคม 2569">ตุลาคม 2569</option>
                </select>
              </div>

              <div class="form-group">
                <label>รถ</label>
                <select v-model="reportFilterVehicle" class="gov-input-box">
                  <option value="ทั้งหมด">ทั้งหมด</option>
                  <option v-for="v in fleetVehicles" :key="v.id" :value="v.plate">
                    {{ v.plate }} ({{ v.type }})
                  </option>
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
            <button type="button" class="btn-solid-green gov-btn" @click="exportExpenseReportCsv">
              ส่งออกรายงาน
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- ==================================================== -->
    <!-- Modal ดูรายละเอียดหลักฐานใบเสร็จค่าน้ำมัน             -->
    <!-- ==================================================== -->
    <Transition name="modal-smooth">
      <div
        v-if="selectedReceiptExpense"
        class="modal-overlay"
        @click.self="selectedReceiptExpense = null"
      >
        <div class="inspect-modal-card">
          <div class="modal-head">
            <div>
              <span class="modal-code">หลักฐานใบเสร็จค่าน้ำมัน • {{ selectedReceiptExpense.receiptNo }}</span>
              <h3>รายละเอียดใบเสร็จ ({{ selectedReceiptExpense.plate }})</h3>
            </div>
            <button type="button" class="btn-close-x gov-btn" @click="selectedReceiptExpense = null">
              ✕
            </button>
          </div>

          <!-- แสดงรูปใบเสร็จจริงที่อัปโหลดมา (ถ้ามี) -->
          <div v-if="selectedReceiptExpense.receiptImageUrl" class="modal-receipt-image-box">
            <img
              :src="selectedReceiptExpense.receiptImageUrl"
              alt="ภาพใบเสร็จค่าน้ำมัน"
              class="modal-receipt-full-img"
            />
          </div>

          <!-- รายละเอียดตัวเลขตามใบเสร็จ -->
          <div class="receipt-slip-preview">
            <div class="slip-header">
              <strong>{{ selectedReceiptExpense.stationName }}</strong>
              <span>วันที่ {{ selectedReceiptExpense.dateLabel }} 2569</span>
            </div>
            <div class="slip-divider"></div>
            <div class="slip-row">
              <span>ทะเบียนรถ:</span>
              <strong>{{ selectedReceiptExpense.plate }}</strong>
            </div>
            <div class="slip-row">
              <span>ปริมาณน้ำมันที่เติม:</span>
              <strong>{{ selectedReceiptExpense.liters.toFixed(2) }} ลิตร ({{ selectedReceiptExpense.pricePerLiter.toFixed(2) }} บ./ลิตร)</strong>
            </div>
            <div class="slip-row">
              <span>ระยะทางที่วิ่งจริง:</span>
              <strong>{{ selectedReceiptExpense.distance }} กม.</strong>
            </div>
            <div class="slip-divider"></div>
            <div class="slip-total-row">
              <span>ยอดชำระสุทธิตามใบเสร็จ</span>
              <strong>{{ selectedReceiptExpense.fuelCost.toLocaleString() }}.00 บาท</strong>
            </div>
          </div>

          <div
            class="receipt-remark-box"
            :class="selectedReceiptExpense.status === 'ผิดปกติ' ? 'remark-warn' : 'remark-ok'"
          >
            {{ selectedReceiptExpense.remark }}
          </div>

          <div class="modal-footer-btns">
            <button
              type="button"
              class="btn-reject gov-btn"
              @click="updateExpenseStatusFromModal('ผิดปกติ')"
            >
              ✕ แจ้งยอดผิดปกติ
            </button>
            <button
              type="button"
              class="btn-approve gov-btn"
              @click="updateExpenseStatusFromModal('ปกติ')"
            >
              ✓ ยืนยันใบเสร็จถูกต้อง
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- ==================================================== -->
    <!-- Modal เพิ่ม / แก้ไขข้อมูลรถยนต์                      -->
    <!-- ==================================================== -->
    <Transition name="modal-smooth">
      <div
        v-if="showVehicleModal"
        class="modal-overlay"
        @click.self="showVehicleModal = false"
      >
        <div class="inspect-modal-card">
          <div class="modal-head">
            <div>
              <span class="modal-code">ทะเบียนยานพาหนะส่วนกลาง</span>
              <h3>{{ vehicleModalMode === 'add' ? 'เพิ่มรถยนต์ใหม่' : 'แก้ไขข้อมูลรถยนต์' }}</h3>
            </div>
            <button type="button" class="btn-close-x gov-btn" @click="showVehicleModal = false">
              ✕
            </button>
          </div>

          <div class="modal-body-info">
            <div class="form-row">
              <label>เลขทะเบียนรถยนต์</label>
              <input
                v-model="vehicleForm.plate"
                type="text"
                class="gov-input-box"
                placeholder="เช่น กย 1234"
              />
            </div>

            <div class="form-row">
              <label>ประเภทรถยนต์</label>
              <select v-model="vehicleForm.type" class="gov-input-box">
                <option value="รถเก๋ง">รถเก๋ง</option>
                <option value="รถตู้">รถตู้</option>
                <option value="รถกระบะ">รถกระบะ</option>
                <option value="รถตู้พยาบาล">รถตู้พยาบาล</option>
              </select>
            </div>

            <div class="form-row">
              <label>จำนวนที่นั่ง</label>
              <input v-model.number="vehicleForm.seats" type="number" class="gov-input-box" />
            </div>

            <div class="form-row">
              <label>เลขไมล์ล่าสุด</label>
              <input
                v-model.number="vehicleForm.latestMileage"
                type="number"
                class="gov-input-box"
              />
            </div>

            <div class="form-row">
              <label>สถานะการใช้งาน</label>
              <select v-model="vehicleForm.status" class="gov-input-box">
                <option value="ว่าง">ว่าง</option>
                <option value="ใช้งานอยู่">ใช้งานอยู่</option>
              </select>
            </div>
          </div>

          <div class="modal-footer-btns">
            <button type="button" class="btn-outline-green gov-btn" @click="showVehicleModal = false">
              ยกเลิก
            </button>
            <button type="button" class="btn-solid-green gov-btn" @click="submitVehicleForm">
              บันทึกข้อมูลรถ
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- ==================================================== -->
    <!-- Modal ดูรายละเอียดคำขอ + อนุมัติ / ไม่อนุมัติ           -->
    <!-- ==================================================== -->
    <Transition name="modal-smooth">
      <div
        v-if="selectedRequest"
        class="modal-overlay"
        @click.self="selectedRequest = null"
      >
        <div class="inspect-modal-card">
          <div class="modal-head">
            <div>
              <span class="modal-code">{{ selectedRequest.id }}</span>
              <h3>รายละเอียดคำขอและจัดสรรรถ</h3>
            </div>
            <button type="button" class="btn-close-x gov-btn" @click="selectedRequest = null">
              ✕
            </button>
          </div>

          <div class="modal-body-info">
            <div class="info-line">
              <span>ผู้ขอใช้รถ:</span>
              <strong>{{ selectedRequest.requesterName }} ({{ selectedRequest.requesterDepartment }})</strong>
            </div>
            <div class="info-line">
              <span>วันและเวลา:</span>
              <strong>
                {{ calendarStore.formatThaiShortDate(selectedRequest.date) }}
                ({{ selectedRequest.startTime }} - {{ selectedRequest.endTime }} น.)
              </strong>
            </div>
            <div class="info-line">
              <span>เส้นทาง:</span>
              <strong>{{ selectedRequest.origin }} ➔ {{ selectedRequest.destination }}</strong>
            </div>
            <div class="info-line">
              <span>วัตถุประสงค์:</span>
              <strong>{{ selectedRequest.purpose }}</strong>
            </div>
            <div class="info-line">
              <span>ผู้โดยสาร ({{ selectedRequest.passengers.length }} คน):</span>
              <strong>{{ selectedRequest.passengers.join(', ') }}</strong>
            </div>

            <hr class="modal-divider" />

            <div class="form-row">
              <label>จัดสรรรถยนต์ส่วนกลาง</label>
              <select v-model="assignForm.carPlate" class="gov-input-box">
                <option
                  v-for="car in fleetVehicles"
                  :key="car.id"
                  :value="`${car.plate} (${car.type})`"
                >
                  {{ car.plate }} ({{ car.type }} - {{ car.seats }} ที่นั่ง)
                </option>
              </select>
            </div>

            <div class="form-row">
              <label>มอบหมายพนักงานขับรถ (พขร.)</label>
              <select v-model="assignForm.driverName" class="gov-input-box">
                <option value="นายสมหมาย ใจซื่อ">นายสมหมาย ใจซื่อ</option>
                <option value="นายประเสริฐ ขับดี">นายประเสริฐ ขับดี</option>
                <option value="นายมานะ ปลอดภัย">นายมานะ ปลอดภัย</option>
              </select>
            </div>
          </div>

          <div class="modal-footer-btns">
            <button type="button" class="btn-reject gov-btn" @click="rejectRequest">
              ✕ ไม่อนุมัติ
            </button>
            <button type="button" class="btn-approve gov-btn" @click="approveRequest">
              ✓ อนุมัติและจัดรถ
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
/* ==================================================== */
/* Smooth Tactile Government Button System              */
/* ==================================================== */
.gov-btn {
  position: relative;
  transition:
    transform 0.24s cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 0.24s cubic-bezier(0.22, 1, 0.36, 1),
    background-color 0.22s ease,
    border-color 0.22s ease,
    color 0.22s ease;
  will-change: transform;
}

.gov-btn:hover:not(:disabled) {
  transform: translateY(-1.5px);
}

.gov-btn:active:not(:disabled) {
  transform: translateY(0.5px) scale(0.975);
  transition-duration: 0.1s;
}

.gov-nav-btn {
  position: relative;
  transition: color 0.22s ease, opacity 0.22s ease, transform 0.2s ease;
}

.gov-nav-btn::after {
  content: '';
  position: absolute;
  left: 0.4rem;
  right: 0.4rem;
  bottom: -2px;
  height: 2px;
  background-color: #a7f3d0;
  border-radius: 2px;
  transform: scaleX(0);
  transform-origin: center;
  transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1);
}

.gov-nav-btn:hover::after,
.gov-nav-btn.active::after {
  transform: scaleX(1);
}

.gov-nav-btn:active {
  transform: scale(0.97);
}

/* ==================================================== */
/* Floating Notification Stack                          */
/* ==================================================== */
.notification-stack {
  position: fixed;
  top: 58px;
  right: 22px;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  width: 360px;
  max-width: calc(100vw - 32px);
  pointer-events: none;
}

.toast-card {
  pointer-events: auto;
  position: relative;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.97);
  backdrop-filter: blur(10px);
  border-radius: 14px;
  padding: 0.85rem 1rem 0.95rem;
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  border: 1px solid #d7e9e1;
  box-shadow: 0 18px 36px -10px rgba(15, 61, 46, 0.2);
}

.toast-card.success {
  border-left: 4px solid #0e6f50;
}
.toast-card.warning {
  border-left: 4px solid #d97706;
  border-color: #fde68a;
}

.toast-icon-wrap {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.84rem;
  font-weight: 800;
  flex-shrink: 0;
}

.toast-card.success .toast-icon-wrap {
  background-color: #dcfce7;
  color: #0e6f50;
}
.toast-card.warning .toast-icon-wrap {
  background-color: #fef3c7;
  color: #b45309;
}

.toast-content {
  flex: 1;
}

.toast-title {
  font-size: 0.85rem;
  font-weight: 700;
  color: #111827;
}

.toast-msg {
  font-size: 0.76rem;
  color: #4b5563;
  margin-top: 0.18rem;
}

.toast-dismiss {
  background: transparent;
  border: none;
  color: #9ca3af;
  cursor: pointer;
}

.toast-progress-track {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 3px;
}

.toast-progress-bar {
  height: 100%;
  width: 100%;
  transform-origin: left;
  animation: toast-countdown 4.2s linear forwards;
}

.toast-card.success .toast-progress-bar {
  background-color: #0e6f50;
}
.toast-card.warning .toast-progress-bar {
  background-color: #d97706;
}

@keyframes toast-countdown {
  from {
    transform: scaleX(1);
  }
  to {
    transform: scaleX(0);
  }
}

.notif-slide-enter-active {
  transition: all 0.32s cubic-bezier(0.22, 1, 0.36, 1);
}
.notif-slide-leave-active {
  transition: all 0.22s ease;
}
.notif-slide-enter-from {
  opacity: 0;
  transform: translateX(36px) scale(0.95);
}
.notif-slide-leave-to {
  opacity: 0;
  transform: translateX(28px) scale(0.95);
}

/* ==================================================== */
/* โครงสร้างหลักและ Navbar                               */
/* ==================================================== */
.staff-wrapper {
  min-height: 100vh;
  background-color: #f3f7f6;
  font-family: 'Prompt', 'Sarabun', sans-serif;
  color: #1f2937;
}

.staff-navbar {
  background-color: #0f3d2e;
  color: #ffffff;
  height: 44px;
  padding: 0 1.5rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.8rem;
}

.brand-title {
  font-weight: 600;
  letter-spacing: 0.2px;
  cursor: pointer;
  white-space: nowrap;
}

.staff-nav-links {
  display: flex;
  align-items: center;
  gap: 0.85rem;
}

.nav-item {
  background: transparent;
  border: none;
  color: #d1e7dd;
  font-size: 0.78rem;
  font-family: inherit;
  cursor: pointer;
  padding: 0.25rem 0.4rem;
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  white-space: nowrap;
}

.nav-item:hover,
.nav-item.active {
  color: #ffffff;
}

.nav-count-badge {
  background-color: #ef4444;
  color: #ffffff;
  font-size: 0.66rem;
  font-weight: 700;
  padding: 0.04rem 0.4rem;
  border-radius: 999px;
}

.role-indicator-nav {
  background-color: rgba(255, 255, 255, 0.14);
  color: #a7f3d0;
  padding: 0.2rem 0.7rem;
  border-radius: 999px;
  font-size: 0.74rem;
  font-weight: 600;
  white-space: nowrap;
}

.mint-hero-area {
  background: linear-gradient(180deg, #cdebe3 0%, #e4f3ef 230px, #f3f7f6 230px);
  padding: 1.65rem 2rem 3rem;
}

.hero-inner {
  max-width: 1180px;
  margin: 0 auto;
}

.hero-top-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 1.35rem;
  gap: 1rem;
}

.hero-heading {
  margin: 0;
  font-size: 1.75rem;
  font-weight: 700;
  color: #0d3b32;
}

/* ==================================================== */
/* ปุ่มโปรไฟล์ Smooth Dropdown                           */
/* ==================================================== */
.profile-box {
  position: relative;
}

.user-pill-btn {
  background-color: #ffffff;
  border: 1px solid #e2ece7;
  border-radius: 999px;
  padding: 0.42rem 1.05rem;
  font-size: 0.84rem;
  font-weight: 600;
  font-family: inherit;
  color: #1f2937;
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  cursor: pointer;
  box-shadow: 0 3px 10px rgba(15, 61, 46, 0.08);
}

.user-pill-btn:hover,
.user-pill-btn.open {
  border-color: #0e6f50;
  box-shadow: 0 8px 18px rgba(14, 111, 80, 0.14);
}

.profile-chevron {
  font-size: 0.92rem;
  color: #6b7280;
  transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
  line-height: 1;
}

.profile-chevron.rotated {
  transform: rotate(180deg);
  color: #0e6f50;
}

.profile-dropdown {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  width: 245px;
  background-color: #ffffff;
  border-radius: 14px;
  border: 1px solid #dce9e3;
  box-shadow: 0 18px 36px -8px rgba(15, 61, 46, 0.2);
  padding: 0.55rem;
  z-index: 95;
  transform-origin: top right;
}

.pd-header {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  padding: 0.45rem 0.55rem;
}

.pd-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background-color: #e6f4ee;
  display: flex;
  align-items: center;
  justify-content: center;
}

.pd-name {
  font-size: 0.84rem;
  font-weight: 700;
  color: #111827;
}

.pd-role {
  font-size: 0.72rem;
  color: #6b7280;
}

.pd-line {
  height: 1px;
  background-color: #eef2f0;
  margin: 0.4rem 0;
}

.pd-logout {
  width: 100%;
  background: transparent;
  border: none;
  border-radius: 9px;
  padding: 0.52rem 0.65rem;
  display: flex;
  align-items: center;
  gap: 0.55rem;
  color: #dc2626;
  font-size: 0.8rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
}

.pd-logout:hover {
  background-color: #fef2f2;
}

.profile-smooth-enter-active {
  transition: all 0.22s cubic-bezier(0.22, 1, 0.36, 1);
}
.profile-smooth-leave-active {
  transition: all 0.15s ease;
}
.profile-smooth-enter-from,
.profile-smooth-leave-to {
  opacity: 0;
  transform: translateY(-8px) scale(0.95);
}

/* ==================================================== */
/* การ์ด KPI 4 ใบ และตารางสีขาว                         */
/* ==================================================== */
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

.white-sheet-card {
  background-color: #ffffff;
  border-radius: 16px;
  padding: 1.45rem 1.85rem;
  box-shadow: 0 6px 24px rgba(15, 61, 46, 0.05);
  border: 1px solid #e6efec;
}

.filter-card-gap {
  margin-bottom: 1.15rem;
}

.sheet-section-title {
  margin: 0 0 1rem;
  font-size: 1rem;
  font-weight: 700;
  color: #0d3b32;
}

.empty-state-box {
  text-align: center;
  padding: 2.5rem 1rem;
  color: #6b7280;
  font-size: 0.88rem;
}

.table-scroll {
  overflow-x: auto;
}

.clean-gov-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.86rem;
}

.clean-gov-table thead th {
  text-align: left;
  padding: 0.8rem 1rem;
  color: #6b7280;
  font-weight: 500;
  border-bottom: 1px solid #eef2f3;
}

.clean-gov-table tbody td {
  padding: 0.95rem 1rem;
  border-bottom: 1px solid #f3f5f6;
  color: #1f2937;
}

.selectable-row {
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.selectable-row:hover {
  background-color: #f8fcfa;
}

.row-selected {
  background-color: #eef8f4 !important;
}

.text-center {
  text-align: center !important;
}

.font-semibold {
  font-weight: 600;
  color: #111827;
}

.font-medium {
  font-weight: 500;
  color: #111827;
}

/* Status Chips */
.status-chip {
  display: inline-block;
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.22rem 0.78rem;
  border-radius: 999px;
}

.chip-free {
  background-color: #e6f6ef;
  color: #147a55;
}

.chip-busy {
  background-color: #fde8e8;
  color: #c81e1e;
}

.chip-warn {
  background-color: #fef3c7;
  color: #b45309;
}

/* ==================================================== */
/* อัปโหลดใบเสร็จ และ Modal หลักฐานสลิปค่าน้ำมัน           */
/* ==================================================== */
.receipt-upload-zone {
  border: 1.5px dashed #b9d9ce;
  background-color: #f7fcfa;
  border-radius: 12px;
  padding: 0.9rem 1.1rem;
}

.hidden-file-input {
  display: none;
}

.upload-placeholder {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.85rem;
}

.upload-hint {
  font-size: 0.78rem;
  color: #6b7280;
}

.uploaded-preview-bar {
  display: flex;
  align-items: center;
  gap: 0.9rem;
}

.receipt-thumb-img {
  width: 52px;
  height: 52px;
  object-fit: cover;
  border-radius: 8px;
  border: 1px solid #cbd5e1;
}

.uploaded-file-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  font-size: 0.82rem;
}

.uploaded-file-info span {
  font-size: 0.74rem;
  color: #0e6f50;
}

.btn-receipt-link {
  background-color: #f0faf6;
  color: #0e6f50;
  border: 1px solid #b7dfd1;
  border-radius: 7px;
  padding: 0.28rem 0.72rem;
  font-size: 0.76rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
}

.btn-receipt-link:hover {
  background-color: #0e6f50;
  color: #ffffff;
  border-color: #0e6f50;
}

.no-receipt-text {
  color: #9ca3af;
  font-size: 0.8rem;
}

.modal-receipt-image-box {
  margin-bottom: 0.8rem;
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid #e2e8f0;
  max-height: 200px;
  display: flex;
  justify-content: center;
  background-color: #f8fafc;
}

.modal-receipt-full-img {
  max-width: 100%;
  max-height: 200px;
  object-fit: contain;
}

.receipt-slip-preview {
  background-color: #f8faf9;
  border: 1px dashed #cbd5e1;
  border-radius: 12px;
  padding: 1rem 1.15rem;
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  font-size: 0.82rem;
}

.slip-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #0d3b32;
}

.slip-header span {
  font-size: 0.75rem;
  color: #6b7280;
}

.slip-divider {
  border-top: 1px dashed #d1d5db;
  margin: 0.25rem 0;
}

.slip-row,
.slip-total-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.slip-row span {
  color: #6b7280;
}

.slip-total-row {
  font-size: 0.92rem;
  color: #0e6f50;
}

.receipt-remark-box {
  margin-top: 0.75rem;
  padding: 0.6rem 0.85rem;
  border-radius: 9px;
  font-size: 0.78rem;
  font-weight: 500;
}

.remark-ok {
  background-color: #e6f6ef;
  color: #147a55;
}

.remark-warn {
  background-color: #fef2f2;
  color: #b91c1c;
}

/* ==================================================== */
/* ตารางปฏิทินจัดสรรรถ (Monthly Calendar Grid)          */
/* ==================================================== */
.cal-sheet-card {
  padding: 1.35rem 1.5rem;
}

.cal-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-bottom: 1.1rem;
}

.cal-nav-controls {
  display: flex;
  align-items: center;
  gap: 0.55rem;
}

.cal-nav-btn {
  width: 34px;
  height: 34px;
  border-radius: 8px;
  border: 1px solid #d5e4de;
  background-color: #ffffff;
  color: #0d3b32;
  font-size: 1.15rem;
  font-weight: 700;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.cal-nav-btn:hover {
  border-color: #0e6f50;
  background-color: #f0faf6;
}

.cal-month-title {
  min-width: 155px;
  text-align: center;
  font-size: 1.05rem;
  font-weight: 700;
  color: #0d3b32;
}

.cal-today-btn {
  margin-left: 0.35rem;
  padding: 0.38rem 0.9rem;
  border-radius: 8px;
  border: 1px solid #cce3dc;
  background-color: #f3faf7;
  color: #0e6f50;
  font-size: 0.8rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
}

.cal-today-btn:hover {
  background-color: #0e6f50;
  color: #ffffff;
}

.cal-legend {
  display: flex;
  align-items: center;
  gap: 1rem;
  font-size: 0.78rem;
  color: #4b5563;
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
}

.legend-dot {
  width: 10px;
  height: 10px;
  border-radius: 3px;
  display: inline-block;
}

.dot-approved {
  background-color: #0e6f50;
}

.dot-pending {
  background-color: #d97706;
}

.cal-grid-header {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  background-color: #f4f9f7;
  border: 1px solid #e2ece8;
  border-bottom: none;
  border-radius: 12px 12px 0 0;
}

.cal-weekday-cell {
  padding: 0.65rem 0.5rem;
  text-align: center;
  font-size: 0.8rem;
  font-weight: 600;
  color: #374151;
}

.cal-weekday-cell.weekend-col {
  color: #dc2626;
}

.cal-grid-body {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  border-left: 1px solid #e2ece8;
  border-top: 1px solid #e2ece8;
  border-radius: 0 0 12px 12px;
  overflow: hidden;
}

.cal-day-cell {
  min-height: 104px;
  padding: 0.45rem 0.5rem;
  border-right: 1px solid #e2ece8;
  border-bottom: 1px solid #e2ece8;
  background-color: #ffffff;
  cursor: pointer;
  transition: background-color 0.16s ease;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.cal-day-cell:hover {
  background-color: #f7fcfa;
}

.cal-day-cell.other-month {
  background-color: #f9fafb;
  color: #9ca3af;
}

.cal-day-cell.is-selected {
  background-color: #eef9f4;
  box-shadow: inset 0 0 0 1.5px #0e6f50;
}

.cal-day-top {
  display: flex;
  justify-content: flex-end;
}

.cal-day-number {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  font-size: 0.78rem;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.cal-day-cell.is-today .cal-day-number {
  background-color: #0e6f50;
  color: #ffffff;
}

.cal-events-list {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.cal-event-pill {
  font-size: 0.7rem;
  padding: 0.2rem 0.42rem;
  border-radius: 6px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.25rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.pill-approved {
  background-color: #dcfce7;
  color: #065f46;
  border-left: 3px solid #0e6f50;
}

.pill-pending {
  background-color: #fef3c7;
  color: #92400e;
  border-left: 3px solid #d97706;
}

/* ==================================================== */
/* ฟอร์มและปุ่มใต้การ์ด                                  */
/* ==================================================== */
.trip-form-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1.1rem 1.25rem;
}

.report-filter-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.25rem;
  max-width: 680px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.form-group.full-span {
  grid-column: 1 / -1;
}

.form-group label {
  font-size: 0.78rem;
  color: #6b7280;
  font-weight: 500;
}

.gov-input-box {
  height: 40px;
  border: 1px solid #d1d5db;
  border-radius: 9px;
  padding: 0 0.9rem;
  font-size: 0.85rem;
  font-family: inherit;
  color: #111827;
  background-color: #ffffff;
  box-sizing: border-box;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.gov-input-box:focus {
  outline: none;
  border-color: #0e6f50;
  box-shadow: 0 0 0 3px rgba(14, 111, 80, 0.12);
}

.readonly-mint-box {
  background-color: #e6f4ee;
  border-color: #cde6dc;
  color: #0d3b32;
  font-weight: 600;
}

.alloc-input-cell {
  width: 260px;
}

.alloc-text-input {
  width: 100%;
  height: 38px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  padding: 0 0.85rem;
  font-size: 0.84rem;
  font-family: inherit;
  box-sizing: border-box;
}

.below-sheet-actions {
  margin-top: 1.25rem;
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.btn-solid-green {
  background: linear-gradient(135deg, #16795f 0%, #0e5c47 100%);
  color: #ffffff;
  border: none;
  border-radius: 9px;
  padding: 0.62rem 1.4rem;
  font-size: 0.85rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(14, 111, 80, 0.25);
}

.btn-solid-green:hover {
  box-shadow: 0 8px 20px rgba(14, 111, 80, 0.35);
}

.btn-outline-green {
  background-color: #ffffff;
  color: #0e6f50;
  border: 1px solid #6ab39b;
  border-radius: 9px;
  padding: 0.62rem 1.35rem;
  font-size: 0.85rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
}

.btn-outline-green:hover {
  background-color: #f0faf6;
  border-color: #0e6f50;
}

.btn-outline-detail {
  background-color: #ffffff;
  color: #0e6f50;
  border: 1.5px solid #0e6f50;
  border-radius: 8px;
  padding: 0.35rem 0.95rem;
  font-size: 0.78rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
}

.btn-outline-detail:hover {
  background-color: #0e6f50;
  color: #ffffff;
}

/* ==================================================== */
/* Modal                                                */
/* ==================================================== */
.modal-overlay {
  position: fixed;
  inset: 0;
  background-color: rgba(15, 23, 42, 0.48);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 120;
  padding: 1rem;
}

.inspect-modal-card {
  background-color: #ffffff;
  width: 100%;
  max-width: 480px;
  border-radius: 16px;
  padding: 1.4rem 1.6rem;
  box-shadow: 0 24px 48px rgba(0, 0, 0, 0.2);
}

.modal-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 1rem;
}

.modal-code {
  font-size: 0.76rem;
  font-weight: 700;
  color: #0e6f50;
}

.modal-head h3 {
  margin: 0.15rem 0 0;
  font-size: 1.15rem;
  color: #111827;
}

.btn-close-x {
  background-color: #f3f4f6;
  border: none;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  cursor: pointer;
}

.modal-body-info {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  font-size: 0.84rem;
}

.info-line {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
}

.info-line span {
  color: #6b7280;
  flex-shrink: 0;
}

.info-line strong {
  text-align: right;
  color: #111827;
}

.modal-divider {
  border: none;
  border-top: 1px solid #eef2f0;
  margin: 0.4rem 0;
}

.form-row {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.form-row label {
  font-size: 0.78rem;
  font-weight: 600;
  color: #374151;
}

.modal-footer-btns {
  display: flex;
  justify-content: flex-end;
  gap: 0.65rem;
  margin-top: 1.25rem;
}

.btn-reject {
  background-color: #ffffff;
  color: #dc2626;
  border: 1px solid #fecaca;
  border-radius: 8px;
  padding: 0.5rem 1rem;
  font-size: 0.82rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
}

.btn-reject:hover {
  background-color: #fef2f2;
}

.btn-approve {
  background: linear-gradient(135deg, #137a58 0%, #0b5a40 100%);
  color: #ffffff;
  border: none;
  border-radius: 8px;
  padding: 0.5rem 1.2rem;
  font-size: 0.82rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
}

.modal-smooth-enter-active,
.modal-smooth-leave-active {
  transition: opacity 0.22s ease;
}
.modal-smooth-enter-from,
.modal-smooth-leave-to {
  opacity: 0;
}

@media (max-width: 900px) {
  .kpi-cards-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  .trip-form-grid,
  .report-filter-grid {
    grid-template-columns: 1fr;
  }
}
</style>