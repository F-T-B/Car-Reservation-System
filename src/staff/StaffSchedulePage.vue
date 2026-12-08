<script setup lang="ts">
import { ref, computed } from 'vue'
import { useCalendarStore } from '../stores/calendar'

const calendarStore = useCalendarStore()
const calYear = ref(2026)
const calMonth = ref(11)
const selectedCalDate = ref('2026-12-08')

const thaiMonthNames = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
]
const weekDayHeaders = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.']
const calMonthLabel = computed(() => `${thaiMonthNames[calMonth.value]} ${calYear.value + 543}`)

const prevCalMonth = () => {
  if (calMonth.value === 0) { calMonth.value = 11; calYear.value-- }
  else calMonth.value--
}
const nextCalMonth = () => {
  if (calMonth.value === 11) { calMonth.value = 0; calYear.value++ }
  else calMonth.value++
}
const resetCalToday = () => { calYear.value = 2026; calMonth.value = 11; selectedCalDate.value = '2026-12-05' }

interface CalAllocEvent { id: string; plate: string; requester: string; timeRange: string; status: string }

const scheduleEventsByDate = computed<Record<string, CalAllocEvent[]>>(() => {
  const map: Record<string, CalAllocEvent[]> = {
    '2026-12-08': [{ id: 'BK-0412', plate: 'กย 1234', requester: 'สมชาย ใจดี', timeRange: '08:30 - 16:30', status: 'อนุมัติแล้ว' }],
    '2026-12-09': [{ id: 'BK-0414', plate: 'งจ 5678', requester: 'สมหญิง รักเรียน', timeRange: '09:00 - 15:00', status: 'อนุมัติแล้ว' }]
  }
  calendarStore.bookings.forEach((bk) => {
    if (!map[bk.date]) map[bk.date] = []
    if (!map[bk.date]!.some((e) => e.id === bk.id)) {
      map[bk.date]!.push({ id: bk.id, plate: bk.carPlate || 'รอระบุรถ', requester: bk.requesterName, timeRange: `${bk.startTime} - ${bk.endTime}`, status: bk.status })
    }
  })
  return map
})

const calendarGridCells = computed(() => {
  const year = calYear.value
  const month = calMonth.value
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const prevDays = new Date(year, month, 0).getDate()
  const cells = []

  for (let i = firstDay - 1; i >= 0; i--) {
    const d = prevDays - i
    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    cells.push({ dateStr, dayNum: d, isCurrentMonth: false, isToday: false, events: scheduleEventsByDate.value[dateStr] || [] })
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    cells.push({ dateStr, dayNum: d, isCurrentMonth: true, isToday: dateStr === '2026-12-05', events: scheduleEventsByDate.value[dateStr] || [] })
  }
  let nextDay = 1
  while (cells.length < 35) {
    const dateStr = `${year}-${String(month + 2).padStart(2, '0')}-${String(nextDay).padStart(2, '0')}`
    cells.push({ dateStr, dayNum: nextDay++, isCurrentMonth: false, isToday: false, events: scheduleEventsByDate.value[dateStr] || [] })
  }
  return cells
})
</script>

<template>
  <div class="white-sheet-card">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem">
      <div style="display:flex;align-items:center;gap:0.55rem">
        <button type="button" class="btn-outline-green gov-btn" style="padding:0.35rem 0.75rem" @click="prevCalMonth">‹</button>
        <strong style="min-width:150px;text-align:center">{{ calMonthLabel }}</strong>
        <button type="button" class="btn-outline-green gov-btn" style="padding:0.35rem 0.75rem" @click="nextCalMonth">›</button>
        <button type="button" class="btn-outline-green gov-btn" style="padding:0.35rem 0.85rem" @click="resetCalToday">วันนี้</button>
      </div>
    </div>

    <div class="cal-grid-header">
      <div v-for="w in weekDayHeaders" :key="w" class="cal-weekday-cell">{{ w }}</div>
    </div>
    <div class="cal-grid-body">
      <div
        v-for="cell in calendarGridCells"
        :key="cell.dateStr"
        class="cal-day-cell"
        :class="{ 'other-month': !cell.isCurrentMonth, 'is-today': cell.isToday, 'is-selected': selectedCalDate === cell.dateStr }"
        @click="selectedCalDate = cell.dateStr"
      >
        <div style="text-align:right;font-size:0.78rem;font-weight:600">{{ cell.dayNum }}</div>
        <div
          v-for="ev in cell.events"
          :key="ev.id"
          class="cal-event-pill"
          :class="ev.status === 'อนุมัติแล้ว' ? 'pill-approved' : 'pill-pending'"
        >
          <strong>{{ ev.plate }}</strong> <span>{{ ev.id }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cal-grid-header { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); background-color: #f4f9f7; border: 1px solid #e2ece8; border-bottom: none; border-radius: 12px 12px 0 0; }
.cal-weekday-cell { padding: 0.65rem 0.5rem; text-align: center; font-size: 0.8rem; font-weight: 600; }
.cal-grid-body { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); border-left: 1px solid #e2ece8; border-top: 1px solid #e2ece8; border-radius: 0 0 12px 12px; overflow: hidden; }
.cal-day-cell { min-height: 100px; padding: 0.45rem; border-right: 1px solid #e2ece8; border-bottom: 1px solid #e2ece8; background-color: #ffffff; cursor: pointer; display: flex; flex-direction: column; gap: 0.3rem; }
.cal-day-cell.other-month { background-color: #f9fafb; color: #9ca3af; }
.cal-day-cell.is-selected { background-color: #eef9f4; box-shadow: inset 0 0 0 1.5px #0e6f50; }
.cal-event-pill { font-size: 0.7rem; padding: 0.2rem 0.4rem; border-radius: 6px; display: flex; justify-content: space-between; }
.pill-approved { background-color: #dcfce7; color: #065f46; border-left: 3px solid #0e6f50; }
.pill-pending { background-color: #fef3c7; color: #92400e; border-left: 3px solid #d97706; }
</style>