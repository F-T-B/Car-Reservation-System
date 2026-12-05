import { ref, computed } from 'vue'
import { defineStore } from 'pinia'

export interface CarBooking {
  id: string
  date: string
  startTime: string
  endTime: string
  destination: string
  purpose: string
  licensePlate: string
  driverName: string
  status: 'approved' | 'pending'
}

export interface UnavailableDriver {
  id: string
  name: string
  reason: string
  date: string
}

export const useCalendarStore = defineStore('calendar', () => {
  const currentYear = ref(2026)
  const currentMonth = ref(10)
  const selectedDate = ref('2026-11-27')
  const viewMode = ref<'month' | 'week' | 'day'>('month')
  const displayLimit = ref(3)

  const bookings = ref<CarBooking[]>([
    {
      id: 'BK-001',
      date: '2026-11-06',
      startTime: '15:00',
      endTime: '15:00',
      destination: 'ผู้อำนวยการศูนย์อนามัยที่ 7',
      purpose: 'รับ-ส่งผู้บริหารประชุมราชการ',
      licensePlate: 'กข-1234 ขอนแก่น',
      driverName: 'นายสมศักดิ์ ขับดี',
      status: 'approved'
    },
    {
      id: 'BK-002',
      date: '2026-11-10',
      startTime: '08:00',
      endTime: '15:00',
      destination: '(ศบส.7) ศูนย์สนับสนุนบริการสุขภาพที่ 7',
      purpose: 'ตรวจราชการและนิเทศงาน',
      licensePlate: 'นค-4512 ขอนแก่น',
      driverName: 'นายวิชัย ปลอดภัย',
      status: 'approved'
    },
    {
      id: 'BK-003',
      date: '2026-11-11',
      startTime: '06:30',
      endTime: '16:30',
      destination: 'สำนักงานสาธารณสุขจังหวัดมหาสารคาม',
      purpose: 'เข้าร่วมประชุมเชิงปฏิบัติการ',
      licensePlate: 'ขท-8899 ขอนแก่น',
      driverName: 'นายมานะ อดทน',
      status: 'approved'
    },
    {
      id: 'BK-004',
      date: '2026-11-27',
      startTime: '07:00',
      endTime: '18:00',
      destination: 'สำนักงานสาธารณสุขจังหวัดขอนแก่น',
      purpose: 'ประชุมการพัฒนาระบบ HDC',
      licensePlate: 'ขษ-695 ขอนแก่น',
      driverName: 'นายสมหมาย ใจซื่อ',
      status: 'approved'
    }
  ])

  const totalDrivers = ref(7)
  const unavailableDrivers = ref<UnavailableDriver[]>([
    { id: 'D-01', name: 'นายเอกชัย รักงาน', reason: 'ลาป่วย', date: '2026-11-27' }
  ])

  const thaiMonths = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
  ]

  const currentMonthYearLabel = computed(() => {
    return `${thaiMonths[currentMonth.value]} ${currentYear.value + 543}`
  })

  const getBookingsByDate = (dateStr: string) => {
    return bookings.value.filter((b) => b.date === dateStr)
  }

  const selectedDayBookings = computed(() => {
    return getBookingsByDate(selectedDate.value)
  })

  const nextDayDateStr = computed(() => {
    const d = new Date(selectedDate.value)
    d.setDate(d.getDate() + 1)
    return d.toISOString().split('T')[0]
  })

  const nextDayBookings = computed(() => {
    return getBookingsByDate(nextDayDateStr.value)
  })

  const selectedDayUnavailableDrivers = computed(() => {
    return unavailableDrivers.value.filter((d) => d.date === selectedDate.value)
  })

  const prevMonth = () => {
    if (currentMonth.value === 0) {
      currentMonth.value = 11
      currentYear.value--
    } else {
      currentMonth.value--
    }
  }

  const nextMonth = () => {
    if (currentMonth.value === 11) {
      currentMonth.value = 0
      currentYear.value++
    } else {
      currentMonth.value++
    }
  }

  const goToToday = () => {
    currentYear.value = 2026
    currentMonth.value = 10
    selectedDate.value = '2026-11-27'
  }

  const selectDate = (dateStr: string) => {
    selectedDate.value = dateStr
  }

  const formatThaiShortDate = (dateStr: string) => {
    const thaiShortMonths = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.']
    const [y, m, d] = dateStr.split('-').map(Number)
    return `${d} ${thaiShortMonths[m - 1]} ${y + 543}`
  }

  return {
    currentYear,
    currentMonth,
    selectedDate,
    viewMode,
    displayLimit,
    bookings,
    totalDrivers,
    currentMonthYearLabel,
    selectedDayBookings,
    nextDayDateStr,
    nextDayBookings,
    selectedDayUnavailableDrivers,
    getBookingsByDate,
    prevMonth,
    nextMonth,
    goToToday,
    selectDate,
    formatThaiShortDate
  }
})