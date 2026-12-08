import { defineStore } from 'pinia'
import { ref } from 'vue'

export interface BookingItem {
  id: string
  date: string
  startTime: string
  endTime: string
  origin: string
  destination: string
  purpose: string
  distance: string
  passengers: string[]
  requesterName: string
  requesterDepartment: string
  status: 'รออนุมัติ' | 'อนุมัติแล้ว' | 'ไม่อนุมัติ' | 'ยกเลิก'
  submittedAt: string
  carPlate?: string
  driverName?: string
}

export const getLocalIsoDate = (offsetDays = 0): string => {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export const useCalendarStore = defineStore('calendar', () => {
  // ยึดตามวันจริงในเรียลไทม์
  const todayStr = ref(getLocalIsoDate(0))
  const selectedDate = ref(getLocalIsoDate(0))

  const refreshRealtimeDate = () => {
    const latestToday = getLocalIsoDate(0)
    if (todayStr.value !== latestToday) {
      if (selectedDate.value === todayStr.value) {
        selectedDate.value = latestToday
      }
      todayStr.value = latestToday
    }
  }

  const bookings = ref<BookingItem[]>([
    {
      id: 'BK-001',
      date: getLocalIsoDate(0),
      startTime: '09:00',
      endTime: '12:00',
      origin: 'สำนักงานสาธารณสุขจังหวัดชลบุรี',
      destination: 'โรงพยาบาลชลบุรี',
      purpose: 'ประชุมชี้แจงแผนงานประจำปี',
      distance: '6.4 กม.',
      passengers: ['นางสาววิภาวี รักดี', 'นายเอกชัย ใจซื่อ'],
      requesterName: 'สมชาย ใจดี',
      requesterDepartment: 'คนทั่วไป (ผู้ขอจองเช่ารถ)',
      status: 'อนุมัติแล้ว',
      submittedAt: 'วันนี้ 08.15 น.',
      carPlate: 'กข 4512 ชลบุรี',
      driverName: 'นายสมศักดิ์ มั่นคง'
    },
    {
      id: 'BK-002',
      date: getLocalIsoDate(1),
      startTime: '08:30',
      endTime: '16:00',
      origin: 'สำนักงานสาธารณสุขจังหวัดชลบุรี',
      destination: 'ศาลากลางจังหวัดชลบุรี',
      purpose: 'ส่งเอกสารงบประมาณประจำปี',
      distance: '4.8 กม.',
      passengers: [
        'นายธนกร ชื่นฉ่ำ',
        'นางสาวนิรชา บุตรเกสร',
        'นางสาวกัญญาณัฐ น้อยเจริญ'
      ],
      requesterName: 'สมชาย ใจดี',
      requesterDepartment: 'คนทั่วไป (ผู้ขอจองเช่ารถ)',
      status: 'รออนุมัติ',
      submittedAt: 'วันนี้ 10.24 น.'
    },
    {
      id: 'BK-003',
      date: getLocalIsoDate(4),
      startTime: '13:00',
      endTime: '16:30',
      origin: 'สำนักงานสาธารณสุขจังหวัดชลบุรี',
      destination: 'โรงพยาบาลบางละมุง',
      purpose: 'ตรวจราชการและนิเทศงานระบบสารสนเทศ',
      distance: '42.5 กม.',
      passengers: ['นายกิตติพงศ์ วงศ์ใหญ่', 'นางสาวอรทัย ใจดี'],
      requesterName: 'สมชาย ใจดี',
      requesterDepartment: 'คนทั่วไป (ผู้ขอจองเช่ารถ)',
      status: 'อนุมัติแล้ว',
      submittedAt: 'เมื่อวาน 14.10 น.',
      carPlate: 'นข 8891 ชลบุรี',
      driverName: 'นายประเสริฐ ศรีสุข'
    }
  ])

  const thaiMonthsFull = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
  ]

  const thaiMonthsShort = [
    'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
    'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'
  ]

  const formatThaiFullDate = (dateStr: string) => {
    if (!dateStr) return '-'
    const parts = dateStr.split('-')
    if (parts.length !== 3) return dateStr
    const year = Number(parts[0]) + 543
    const month = thaiMonthsFull[Number(parts[1]) - 1] || ''
    const day = Number(parts[2])
    return `${day} ${month} ${year}`
  }

  const formatThaiShortDate = (dateStr: string) => {
    if (!dateStr) return '-'
    const parts = dateStr.split('-')
    if (parts.length !== 3) return dateStr
    const year = Number(parts[0]) + 543
    const month = thaiMonthsShort[Number(parts[1]) - 1] || ''
    const day = Number(parts[2])
    return `${day} ${month} ${year}`
  }

  const setSelectedDate = (dateStr: string) => {
    selectedDate.value = dateStr
  }

  const getBookingsByDate = (dateStr: string) => {
    return bookings.value.filter((b) => b.date === dateStr && b.status !== 'ยกเลิก')
  }

  const timeToMinutes = (t: string) => {
    const [h, m] = t.split(':').map(Number)
    return (h || 0) * 60 + (m || 0)
  }

  const validateBookingConflict = (
    date: string,
    startTime: string,
    endTime: string,
    requesterName: string,
    excludeId?: string
  ) => {
    const startMin = timeToMinutes(startTime)
    const endMin = timeToMinutes(endTime)

    if (endMin <= startMin) {
      return { valid: false, reason: 'เวลากลับต้องมากกว่าเวลาออกเดินทาง' }
    }

    const sameDay = bookings.value.filter(
      (b) =>
        b.id !== excludeId &&
        b.date === date &&
        b.status !== 'ไม่อนุมัติ' &&
        b.status !== 'ยกเลิก'
    )

    for (const b of sameDay) {
      const bStart = timeToMinutes(b.startTime)
      const bEnd = timeToMinutes(b.endTime)
      const isOverlap = startMin < bEnd && endMin > bStart

      if (isOverlap && b.requesterName === requesterName) {
        return {
          valid: false,
          reason: `คุณมีรายการจองในช่วงเวลา ${b.startTime} - ${b.endTime} น. อยู่แล้ว`
        }
      }
    }

    return { valid: true, reason: '' }
  }

  const addBooking = (payload: Omit<BookingItem, 'id' | 'status' | 'submittedAt'>) => {
    const check = validateBookingConflict(
      payload.date,
      payload.startTime,
      payload.endTime,
      payload.requesterName
    )
    if (!check.valid) {
      return { success: false, message: check.reason }
    }

    const now = new Date()
    const hh = String(now.getHours()).padStart(2, '0')
    const mm = String(now.getMinutes()).padStart(2, '0')
    const submittedAt = `${now.getDate()} ${thaiMonthsShort[now.getMonth()]} ${now.getFullYear() + 543} ${hh}.${mm} น.`

    const newItem: BookingItem = {
      ...payload,
      id: `BK-${String(bookings.value.length + 1).padStart(3, '0')}`,
      status: 'รออนุมัติ',
      submittedAt
    }
    bookings.value.unshift(newItem)
    selectedDate.value = payload.date
    return { success: true }
  }

  const updateBooking = (
    id: string,
    updated: {
      date: string
      startTime: string
      endTime: string
      origin: string
      destination: string
      purpose: string
      passengers: string[]
    }
  ) => {
    const idx = bookings.value.findIndex((b) => b.id === id)
    if (idx === -1) return { success: false, message: 'ไม่พบรายการคำขอ' }

    const current = bookings.value[idx]
    const check = validateBookingConflict(
      updated.date,
      updated.startTime,
      updated.endTime,
      current.requesterName,
      id
    )
    if (!check.valid) {
      return { success: false, message: check.reason }
    }

    bookings.value[idx] = {
      ...current,
      ...updated
    }
    return { success: true }
  }

  const cancelBooking = (id: string) => {
    const item = bookings.value.find((b) => b.id === id)
    if (item) {
      item.status = 'ยกเลิก'
    }
  }

  return {
    todayStr,
    selectedDate,
    bookings,
    refreshRealtimeDate,
    formatThaiFullDate,
    formatThaiShortDate,
    setSelectedDate,
    getBookingsByDate,
    validateBookingConflict,
    addBooking,
    updateBooking,
    cancelBooking
  }
})