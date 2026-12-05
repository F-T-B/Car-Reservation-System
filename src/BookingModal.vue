<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useAuthStore } from './stores/auth'
import { useCalendarStore } from './stores/calendar'

const props = defineProps<{
  initialDate?: string
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'submitted'): void
}>()

const authStore = useAuthStore()
const calendarStore = useCalendarStore()

const currentUserName = computed(() => authStore.user?.fullName || 'สมชาย ใจดี')
const currentUserDept = computed(() => authStore.user?.department || 'กองบริหารการคลัง')

const travelDate = ref(props.initialDate || calendarStore.selectedDate || '2026-11-16')
const startTime = ref('08:00')
const endTime = ref('08:30')
const destination = ref('')
const distance = ref('')
const purpose = ref('')

const showCalendarPopup = ref(false)
const activeTimeDropdown = ref<'start' | 'end' | null>(null)
const showMapModal = ref(false)

// ==========================================
// ระบบแผนที่ Leaflet + ค้นหาละเอียดระดับอาคาร/คณะ (Photon + Nominatim)
// ==========================================
const mapContainerRef = ref<HTMLElement | null>(null)
let leafletMap: L.Map | null = null
let originMarker: L.Marker | null = null
let destMarker: L.Marker | null = null
let routeLine: L.Polyline | null = null

const originCoords = ref({ lat: 13.2861, lng: 100.9249 })
const gpsStatusText = ref('กำลังระบุตำแหน่งปัจจุบัน...')
const isLocatingGps = ref(false)
const isSearchingPlace = ref(false)
const showSuggestionsDropdown = ref(false)
let searchDebounceTimer: ReturnType<typeof setTimeout> | null = null
let activeAbortController: AbortController | null = null

const selectedLat = ref(13.2861)
const selectedLng = ref(100.9249)
const mapSearchQuery = ref('')

interface SearchPlaceResult {
  name: string
  subLabel: string
  lat: number
  lng: number
}

const searchResults = ref<SearchPlaceResult[]>([])

const calcDistanceKm = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return `${(R * c * 1.25).toFixed(1)} กม.`
}

const updateMapMarkers = (recenterToOrigin = false) => {
  if (!leafletMap) return
  const originLatLng: L.LatLngExpression = [originCoords.value.lat, originCoords.value.lng]
  const destLatLng: L.LatLngExpression = [selectedLat.value, selectedLng.value]

  if (originMarker) originMarker.setLatLng(originLatLng)
  if (destMarker) destMarker.setLatLng(destLatLng)
  if (routeLine) routeLine.setLatLngs([originLatLng, destLatLng])

  if (recenterToOrigin) {
    leafletMap.flyTo(originLatLng, 15, { duration: 0.6 })
  }
}

// ค้นหาสถานที่แบบละเอียด (ผสาน Photon + Nominatim และให้คะแนนความใกล้พิกัดปัจจุบัน)
const fetchPlaceSuggestions = async (autoSelectFirst = false) => {
  const query = mapSearchQuery.value.trim()
  if (!query) {
    searchResults.value = []
    showSuggestionsDropdown.value = false
    return
  }

  if (activeAbortController) {
    activeAbortController.abort()
  }
  activeAbortController = new AbortController()
  const signal = activeAbortController.signal

  isSearchingPlace.value = true
  try {
    const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&lat=${originCoords.value.lat}&lon=${originCoords.value.lng}&limit=8`
    const nominatimUrl = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=th&addressdetails=1&namedetails=1&limit=8&accept-language=th`

    const [photonRes, nominatimRes] = await Promise.allSettled([
      fetch(photonUrl, { signal }).then((r) => r.json()),
      fetch(nominatimUrl, { signal }).then((r) => r.json())
    ])

    const merged: SearchPlaceResult[] = []
    const seenKeys = new Set<string>()

    // 1. ประมวลผลจาก Nominatim (ชื่อภาษาไทยและหน่วยงานราชการ/มหาวิทยาลัยละเอียด)
    if (nominatimRes.status === 'fulfilled' && Array.isArray(nominatimRes.value)) {
      for (const item of nominatimRes.value) {
        const parts = String(item.display_name || '')
          .split(',')
          .map((s: string) => s.trim())
        const title = item.namedetails?.['name:th'] || item.namedetails?.name || parts[0] || query
        const sub = parts.slice(1, 5).join(', ')
        const lat = parseFloat(item.lat)
        const lng = parseFloat(item.lon)
        const dedupKey = `${title}-${lat.toFixed(3)}-${lng.toFixed(3)}`

        if (!seenKeys.has(dedupKey)) {
          seenKeys.add(dedupKey)
          merged.push({ name: title, subLabel: sub, lat, lng })
        }
      }
    }

    // 2. ประมวลผลจาก Photon (เก่งเรื่องพิมพ์บางส่วนและสถานที่ย่อยภายในพื้นที่)
    if (photonRes.status === 'fulfilled' && Array.isArray(photonRes.value?.features)) {
      for (const feat of photonRes.value.features) {
        const props = feat.properties || {}
        if (props.countrycode && props.countrycode.toUpperCase() !== 'TH') continue

        const coords = feat.geometry?.coordinates || []
        const lng = Number(coords[0])
        const lat = Number(coords[1])
        const title = props.name || props.street || query
        const subParts = [props.street, props.district, props.city, props.state].filter(Boolean)
        const sub = subParts.join(', ')
        const dedupKey = `${title}-${lat.toFixed(3)}-${lng.toFixed(3)}`

        if (!seenKeys.has(dedupKey)) {
          seenKeys.add(dedupKey)
          merged.push({ name: title, subLabel: sub, lat, lng })
        }
      }
    }

    searchResults.value = merged.slice(0, 8)
    showSuggestionsDropdown.value = searchResults.value.length > 0

    if (autoSelectFirst && searchResults.value.length > 0) {
      chooseMapPlace(searchResults.value[0])
    }
  } catch (err: any) {
    if (err?.name !== 'AbortError') {
      searchResults.value = []
    }
  } finally {
    isSearchingPlace.value = false
  }
}

// ดึงชื่อสถานที่จริงเมื่อผู้ใช้คลิกหรือลากหมุดบนแผนที่ (Reverse Geocoding)
const reverseGeocodePoint = async (lat: number, lng: number) => {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=th`
    const res = await fetch(url)
    const data = await res.json()
    if (data && data.display_name) {
      const parts = String(data.display_name)
        .split(',')
        .map((s: string) => s.trim())
      mapSearchQuery.value = parts.slice(0, 2).join(', ')
    } else {
      mapSearchQuery.value = `พิกัดปักหมุด (${lat.toFixed(5)}, ${lng.toFixed(5)})`
    }
  } catch {
    mapSearchQuery.value = `พิกัดปักหมุด (${lat.toFixed(5)}, ${lng.toFixed(5)})`
  }
}

const handleSearchInput = () => {
  if (searchDebounceTimer) clearTimeout(searchDebounceTimer)

  const q = mapSearchQuery.value.trim()
  // ถ้ายังไม่พิมพ์ ไม่ต้องแสดง Dropdown
  if (!q) {
    searchResults.value = []
    showSuggestionsDropdown.value = false
    return
  }

  searchDebounceTimer = setTimeout(() => {
    fetchPlaceSuggestions(false)
  }, 320)
}

const clearMapSearch = () => {
  mapSearchQuery.value = ''
  searchResults.value = []
  showSuggestionsDropdown.value = false
}

const detectCurrentLocation = (centerMap = false) => {
  if (!('geolocation' in navigator)) {
    gpsStatusText.value = 'เบราว์เซอร์ไม่รองรับ GPS (ใช้พิกัดเริ่มต้น)'
    return
  }
  isLocatingGps.value = true
  gpsStatusText.value = 'กำลังค้นหาพิกัด GPS ปัจจุบัน...'

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      originCoords.value = { lat: pos.coords.latitude, lng: pos.coords.longitude }
      if (!destination.value) {
        selectedLat.value = pos.coords.latitude
        selectedLng.value = pos.coords.longitude
      }
      isLocatingGps.value = false
      gpsStatusText.value = `อิงพิกัดปัจจุบัน (${originCoords.value.lat.toFixed(4)}, ${originCoords.value.lng.toFixed(4)})`
      updateMapMarkers(centerMap)
    },
    () => {
      isLocatingGps.value = false
      gpsStatusText.value = `อิงพิกัดปัจจุบัน (${originCoords.value.lat.toFixed(4)}, ${originCoords.value.lng.toFixed(4)})`
      updateMapMarkers(centerMap)
    },
    { enableHighAccuracy: true, timeout: 6000 }
  )
}

const initInteractiveMap = async () => {
  await nextTick()
  if (!mapContainerRef.value) return

  if (leafletMap) {
    leafletMap.remove()
    leafletMap = null
  }

  leafletMap = L.map(mapContainerRef.value, {
    center: [selectedLat.value, selectedLng.value],
    zoom: 15,
    scrollWheelZoom: true,
    dragging: true,
    zoomControl: true
  })

  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19
  }).addTo(leafletMap)

  const originIcon = L.divIcon({
    className: 'custom-origin-pin',
    html: `<div style="width:16px;height:16px;background:#2563eb;border:3px solid #fff;border-radius:50%;box-shadow:0 0 0 4px rgba(37,99,235,0.28);"></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8]
  })

  const destIcon = L.divIcon({
    className: 'custom-dest-pin',
    html: `<div style="font-size:28px;line-height:1;filter:drop-shadow(0 3px 4px rgba(0,0,0,0.35));transform:translate(-4px,-24px);">📍</div>`,
    iconSize: [24, 24],
    iconAnchor: [10, 4]
  })

  originMarker = L.marker([originCoords.value.lat, originCoords.value.lng], { icon: originIcon })
    .addTo(leafletMap)
    .bindTooltip('ตำแหน่งปัจจุบันของคุณ', { direction: 'top' })

  destMarker = L.marker([selectedLat.value, selectedLng.value], {
    icon: destIcon,
    draggable: true
  }).addTo(leafletMap)

  routeLine = L.polyline(
    [
      [originCoords.value.lat, originCoords.value.lng],
      [selectedLat.value, selectedLng.value]
    ],
    { color: '#147a55', weight: 3, dashArray: '6, 6' }
  ).addTo(leafletMap)

  leafletMap.on('click', (e: L.LeafletMouseEvent) => {
    selectedLat.value = e.latlng.lat
    selectedLng.value = e.latlng.lng
    showSuggestionsDropdown.value = false
    updateMapMarkers(false)
    reverseGeocodePoint(e.latlng.lat, e.latlng.lng)
  })

  destMarker.on('dragend', (e: L.DragEndEvent) => {
    const pos = e.target.getLatLng()
    selectedLat.value = pos.lat
    selectedLng.value = pos.lng
    updateMapMarkers(false)
    reverseGeocodePoint(pos.lat, pos.lng)
  })

  detectCurrentLocation(false)
}

const openMapPicker = () => {
  mapSearchQuery.value = destination.value
  searchResults.value = []
  // เปิดมาครั้งแรกยังไม่ขึ้น Dropdown จะขึ้นต่อเมื่อพิมพ์
  showSuggestionsDropdown.value = false
  showMapModal.value = true
  initInteractiveMap()
}

const chooseMapPlace = (place: SearchPlaceResult) => {
  mapSearchQuery.value = place.name
  selectedLat.value = place.lat
  selectedLng.value = place.lng
  showSuggestionsDropdown.value = false
  updateMapMarkers(false)
  if (leafletMap) {
    leafletMap.flyTo([place.lat, place.lng], 16, { duration: 0.6 })
  }
}

const confirmMapLocation = () => {
  const placeName = mapSearchQuery.value.trim()
  if (!placeName) return
  destination.value = placeName
  distance.value = calcDistanceKm(
    originCoords.value.lat,
    originCoords.value.lng,
    selectedLat.value,
    selectedLng.value
  )
  showMapModal.value = false
}

const allTimeSlots = computed(() => {
  const slots: string[] = []
  for (let h = 0; h < 24; h++) {
    const hh = String(h).padStart(2, '0')
    slots.push(`${hh}:00`)
    slots.push(`${hh}:30`)
  }
  return slots
})

const selectTime = (slot: string) => {
  if (activeTimeDropdown.value === 'start') startTime.value = slot
  else if (activeTimeDropdown.value === 'end') endTime.value = slot
  activeTimeDropdown.value = null
}

const popupYear = ref(Number(travelDate.value.split('-')[0]) || 2026)
const popupMonth = ref((Number(travelDate.value.split('-')[1]) || 11) - 1)
const popupViewMode = ref<'month' | 'week' | 'day'>('month')
const thaiMonths = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
]
const thaiWeekdays = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.']

const popupMonthLabel = computed(() => `${thaiMonths[popupMonth.value]} ${popupYear.value + 543}`)

const popupCells = computed(() => {
  const firstDay = new Date(popupYear.value, popupMonth.value, 1).getDay()
  const totalDays = new Date(popupYear.value, popupMonth.value + 1, 0).getDate()
  const list: Array<{ day: number | null; dateStr: string }> = []
  for (let i = 0; i < firstDay; i++) list.push({ day: null, dateStr: '' })
  for (let d = 1; d <= totalDays; d++) {
    const mm = String(popupMonth.value + 1).padStart(2, '0')
    const dd = String(d).padStart(2, '0')
    list.push({ day: d, dateStr: `${popupYear.value}-${mm}-${dd}` })
  }
  while (list.length % 7 !== 0) list.push({ day: null, dateStr: '' })
  return list
})

const pickDateFromPopup = (dateStr: string) => {
  travelDate.value = dateStr
  showCalendarPopup.value = false
}

const conflictCheck = computed(() => {
  return calendarStore.validateBookingConflict(
    travelDate.value,
    startTime.value,
    endTime.value,
    currentUserName.value
  )
})

const passengerCount = ref(0)
const passengers = ref<string[]>([])

watch(passengerCount, (count) => {
  while (passengers.value.length < count) passengers.value.push('')
  if (passengers.value.length > count) passengers.value = passengers.value.slice(0, count)
})

const formError = ref('')

const handleSubmit = () => {
  formError.value = ''
  if (!conflictCheck.value.valid) {
    formError.value = conflictCheck.value.reason
    return
  }
  if (!destination.value.trim()) {
    formError.value = 'กรุณาเลือกสถานที่ปลายทางบนแผนที่'
    return
  }
  const cleanPassengers = passengers.value.map((p) => p.trim()).filter(Boolean)
  const res = calendarStore.addBooking({
    date: travelDate.value,
    startTime: startTime.value,
    endTime: endTime.value,
    destination: destination.value.trim(),
    purpose: purpose.value.trim() || 'ปฏิบัติราชการนอกสถานที่',
    distance: distance.value || '10.0 กม.',
    passengers: cleanPassengers,
    requesterName: currentUserName.value,
    requesterDepartment: currentUserDept.value
  })
  if (!res.success) {
    formError.value = res.message || 'ไม่สามารถส่งคำขอจองได้'
    return
  }
  emit('submitted')
}
</script>

<template>
  <div class="booking-screen" @click="activeTimeDropdown = null">
    <section class="hero-banner">
      <div class="hero-inner">
        <div class="hero-left">
          <div class="car-badge">🚘</div>
          <div>
            <h1 class="hero-title">จองรถยนต์ส่วนกลาง</h1>
            <p class="hero-sub">ระบุข้อมูลการเดินทางและผู้ร่วมเดินทางเพื่อส่งคำขอจองรถ</p>
          </div>
        </div>

        <div class="user-pill">
          <span class="user-icon">👤</span>
          <span>{{ currentUserName }}</span>
        </div>
      </div>
    </section>

    <form class="form-container" @submit.prevent="handleSubmit">
      <section class="white-card">
        <div class="card-heading">
          <span class="heading-icon">⇄</span>
          <span>ข้อมูลการเดินทาง</span>
        </div>

        <div class="row-3-col">
          <div>
            <label class="field-label">
              วันที่เดินทาง <span class="badge-green">เลือกจากปฏิทินของรถ</span>
            </label>
            <button
              type="button"
              class="picker-trigger"
              @click.stop="showCalendarPopup = true"
            >
              <span>📅 {{ calendarStore.formatThaiShortDate(travelDate) }}</span>
            </button>
          </div>

          <div class="relative-wrap" @click.stop>
            <label class="field-label">เวลาออก</label>
            <button
              type="button"
              class="picker-trigger between"
              :class="{ 'err-border': !conflictCheck.valid }"
              @click="activeTimeDropdown = activeTimeDropdown === 'start' ? null : 'start'"
            >
              <span>🕒 {{ startTime }}</span>
              <span class="chevron" :class="{ rotated: activeTimeDropdown === 'start' }">⌄</span>
            </button>

            <Transition name="dropdown-pop">
              <div v-if="activeTimeDropdown === 'start'" class="time-dropdown-panel">
                <div class="time-scroll-area">
                  <button
                    v-for="slot in allTimeSlots"
                    :key="slot"
                    type="button"
                    class="time-option-btn"
                    :class="{ selected: slot === startTime }"
                    @click="selectTime(slot)"
                  >
                    {{ slot }}
                  </button>
                </div>
                <div class="time-dropdown-footer" @click="activeTimeDropdown = null">
                  <span>เลื่อนเพื่อดูเวลาอื่น</span>
                  <span>✕</span>
                </div>
              </div>
            </Transition>
          </div>

          <div class="relative-wrap" @click.stop>
            <label class="field-label">เวลากลับ</label>
            <button
              type="button"
              class="picker-trigger between"
              :class="{ 'err-border': !conflictCheck.valid }"
              @click="activeTimeDropdown = activeTimeDropdown === 'end' ? null : 'end'"
            >
              <span>🕒 {{ endTime }}</span>
              <span class="chevron" :class="{ rotated: activeTimeDropdown === 'end' }">⌄</span>
            </button>

            <Transition name="dropdown-pop">
              <div v-if="activeTimeDropdown === 'end'" class="time-dropdown-panel">
                <div class="time-scroll-area">
                  <button
                    v-for="slot in allTimeSlots"
                    :key="slot"
                    type="button"
                    class="time-option-btn"
                    :class="{ selected: slot === endTime }"
                    @click="selectTime(slot)"
                  >
                    {{ slot }}
                  </button>
                </div>
                <div class="time-dropdown-footer" @click="activeTimeDropdown = null">
                  <span>เลื่อนเพื่อดูเวลาอื่น</span>
                  <span>✕</span>
                </div>
              </div>
            </Transition>
          </div>
        </div>

        <div v-if="!conflictCheck.valid" class="alert-strip">
          ⚠️ {{ conflictCheck.reason }}
        </div>
        <div v-else-if="formError" class="alert-strip">
          ⚠️ {{ formError }}
        </div>

        <div class="row-2-col">
          <div>
            <label class="field-label">สถานที่ปลายทาง</label>
            <button
              type="button"
              class="picker-trigger"
              @click="openMapPicker"
            >
              <span :class="{ placeholder: !destination }">
                📍 {{ destination || 'แตะเพื่อเลือกบนแผนที่...' }}
              </span>
            </button>
          </div>

          <div>
            <label class="field-label">ระยะทาง (คำนวณจากแผนที่)</label>
            <div class="distance-pill-box">
              <span>⇄ {{ distance || 'ยังไม่ได้เลือกสถานที่' }}</span>
            </div>
          </div>
        </div>

        <div class="row-1-col">
          <label class="field-label">วัตถุประสงค์การเดินทาง</label>
          <input
            v-model="purpose"
            type="text"
            class="text-input"
            placeholder="ระบุวัตถุประสงค์การไปราชการ (เช่น เข้าร่วมประชุม, ตรวจราชการ, ส่งเอกสาร)"
          />
        </div>
      </section>

      <section class="white-card">
        <div class="card-heading">
          <span class="heading-icon">👥</span>
          <span>ผู้ร่วมเดินทาง</span>
        </div>

        <div class="passenger-row">
          <div>
            <label class="field-label">จำนวนผู้ร่วมเดินทาง</label>
            <select v-model.number="passengerCount" class="native-select">
              <option :value="0">0 คน</option>
              <option v-for="n in 10" :key="n" :value="n">{{ n }} คน</option>
            </select>
          </div>

          <div>
            <label class="field-label">รายชื่อผู้ร่วมเดินทาง</label>
            <div v-if="passengerCount === 0" class="passenger-empty-box">
              <span>👥 เลือกจำนวนเพื่อแสดงช่องกรอกชื่อผู้ร่วมเดินทาง</span>
            </div>
            <div v-else class="passenger-inputs-grid">
              <input
                v-for="(_, idx) in passengers"
                :key="idx"
                v-model="passengers[idx]"
                type="text"
                class="text-input small-h"
                :placeholder="`คนที่ ${idx + 1}: ระบุชื่อ-นามสกุล`"
              />
            </div>
          </div>
        </div>
      </section>

      <div class="bottom-actions">
        <button type="button" class="btn-cancel" @click="emit('close')">
          ยกเลิก
        </button>
        <button type="submit" class="btn-submit" :disabled="!conflictCheck.valid">
          ➤ ส่งคำขอจอง
        </button>
      </div>
    </form>

    <!-- POPUP 1: Calendar Popup -->
    <Transition name="modal-3d">
      <div v-if="showCalendarPopup" class="modal-mask" @click.self="showCalendarPopup = false">
        <div class="calendar-popup-card popup-elevated">
          <div class="cal-pop-top">
            <div class="pop-header-badge">
              <span class="heading-icon">📅</span>
              <h3>ปฏิทินการขอใช้รถยนต์</h3>
            </div>
            <button type="button" class="close-x" @click="showCalendarPopup = false">✕</button>
          </div>

          <div class="cal-pop-nav">
            <div class="nav-btns">
              <button
                type="button"
                class="sq-btn"
                @click="popupMonth === 0 ? ((popupMonth = 11), popupYear--) : popupMonth--"
              >
                &lt;
              </button>
              <button
                type="button"
                class="sq-btn"
                @click="popupMonth === 11 ? ((popupMonth = 0), popupYear++) : popupMonth++"
              >
                &gt;
              </button>
              <button
                type="button"
                class="sq-btn green-tint"
                @click="popupYear = 2026; popupMonth = 10"
              >
                วันนี้
              </button>
            </div>

            <div class="pop-month-title">{{ popupMonthLabel }}</div>

            <div class="mode-btns">
              <button
                type="button"
                class="m-btn"
                :class="{ active: popupViewMode === 'month' }"
                @click="popupViewMode = 'month'"
              >
                เดือน
              </button>
              <button
                type="button"
                class="m-btn"
                :class="{ active: popupViewMode === 'week' }"
                @click="popupViewMode = 'week'"
              >
                สัปดาห์
              </button>
              <button
                type="button"
                class="m-btn"
                :class="{ active: popupViewMode === 'day' }"
                @click="popupViewMode = 'day'"
              >
                วัน
              </button>
            </div>
          </div>

          <div class="pop-cal-grid">
            <div v-for="w in thaiWeekdays" :key="w" class="pop-w-head">{{ w }}</div>
            <div
              v-for="(c, i) in popupCells"
              :key="i"
              class="pop-d-cell"
              :class="{ empty: !c.day, selected: c.dateStr === travelDate }"
              @click="c.day && pickDateFromPopup(c.dateStr)"
            >
              <div v-if="c.day" class="pop-d-num">{{ c.day }}</div>
              <div
                v-for="ev in calendarStore.getBookingsByDate(c.dateStr).slice(0, 1)"
                :key="ev.id"
                class="pop-ev-chip"
              >
                {{ ev.startTime }} - {{ ev.endTime }} น.<br />{{ ev.destination }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>

    <!-- POPUP 2: แผนที่ Leaflet + คาดเดาคำตอบเฉพาะตอนพิมพ์ -->
    <Transition name="modal-3d">
      <div
        v-if="showMapModal"
        class="modal-mask"
        @click.self="showMapModal = false"
        @click="showSuggestionsDropdown = false"
      >
        <div class="map-modal-card popup-elevated">
          <div class="cal-pop-top">
            <div class="pop-header-badge">
              <span class="heading-icon">🗺️</span>
              <div>
                <h3>ปักหมุดสถานที่ปลายทางและคำนวณระยะทาง</h3>
                <span class="gps-status-sub">🔵 {{ gpsStatusText }}</span>
              </div>
            </div>
            <button type="button" class="close-x" @click="showMapModal = false">✕</button>
          </div>

          <div class="map-search-bar" @click.stop>
            <div class="autocomplete-box">
              <div class="search-input-inner">
                <span class="search-glass-icon">🔍</span>
                <input
                  v-model="mapSearchQuery"
                  type="text"
                  class="search-google-input"
                  placeholder="พิมพ์ชื่อสถานที่ปลายทาง เช่น คณะวิทยาการสนเทศ มหาวิทยาลัยบูรพา..."
                  @input="handleSearchInput"
                  @keydown.enter.prevent="fetchPlaceSuggestions(true)"
                />
                <span v-if="isSearchingPlace" class="search-spinner">⏳</span>
                <button
                  v-else-if="mapSearchQuery"
                  type="button"
                  class="clear-search-btn"
                  @click="clearMapSearch"
                >
                  ✕
                </button>
              </div>

              <!-- Dropdown ค่อยขึ้นมาเฉพาะตอนพิมพ์และมีผลลัพธ์ -->
              <Transition name="dropdown-pop">
                <div
                  v-if="
                    showSuggestionsDropdown &&
                    mapSearchQuery.trim().length > 0 &&
                    searchResults.length > 0
                  "
                  class="google-suggestions-dropdown"
                >
                  <button
                    v-for="(p, idx) in searchResults"
                    :key="`${p.name}-${idx}`"
                    type="button"
                    class="suggestion-row-item"
                    :class="{ active: mapSearchQuery === p.name }"
                    @click="chooseMapPlace(p)"
                  >
                    <div class="sug-left">
                      <span class="sug-pin">📍</span>
                      <div class="sug-texts">
                        <div class="sug-title">{{ p.name }}</div>
                        <div v-if="p.subLabel" class="sug-sub">{{ p.subLabel }}</div>
                      </div>
                    </div>
                    <span class="sug-dist">
                      {{ calcDistanceKm(originCoords.lat, originCoords.lng, p.lat, p.lng) }}
                    </span>
                  </button>
                </div>
              </Transition>
            </div>

            <button
              type="button"
              class="search-place-btn"
              :disabled="isSearchingPlace || !mapSearchQuery.trim()"
              @click="fetchPlaceSuggestions(true)"
            >
              ค้นหา
            </button>

            <button
              type="button"
              class="gps-locate-btn"
              :disabled="isLocatingGps"
              @click="detectCurrentLocation(true)"
            >
              🎯 ตำแหน่งปัจจุบัน
            </button>
          </div>

          <div class="map-frame-wrap">
            <div ref="mapContainerRef" class="leaflet-map-canvas"></div>
            <div class="map-hint-badge">
              🖱️ หมุนลูกกลิ้งเพื่อซูม • กดค้างเพื่อลากแผนที่ • คลิกเพื่อปักหมุด
            </div>
          </div>

          <div class="map-modal-footer">
            <div class="calc-preview">
              ระยะทางจากตำแหน่งปัจจุบัน:
              <strong>
                {{
                  mapSearchQuery.trim()
                    ? calcDistanceKm(originCoords.lat, originCoords.lng, selectedLat, selectedLng)
                    : '-'
                }}
              </strong>
            </div>
            <div class="map-btns">
              <button type="button" class="btn-cancel" @click="showMapModal = false">ยกเลิก</button>
              <button
                type="button"
                class="btn-submit"
                :disabled="!mapSearchQuery.trim()"
                @click="confirmMapLocation"
              >
                ✓ ยืนยันตำแหน่งและระยะทาง
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.booking-screen {
  height: calc(100vh - 44px);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background-color: #f3f7f5;
  font-family: 'Prompt', 'Sarabun', sans-serif;
}

.hero-banner {
  flex-shrink: 0;
  background: linear-gradient(120deg, #cde7dc 0%, #e4f3ec 65%, #d6ede3 100%);
  padding: 1.15rem 2rem 2.2rem;
}

.hero-inner {
  max-width: 960px;
  margin: 0 auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.hero-left {
  display: flex;
  align-items: center;
  gap: 0.95rem;
}

.car-badge {
  width: 48px;
  height: 48px;
  background-color: #ffffff;
  border-radius: 13px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.45rem;
  box-shadow: 0 4px 12px rgba(15, 61, 46, 0.08);
}

.hero-title {
  margin: 0;
  font-size: 1.45rem;
  font-weight: 700;
  color: #0f3d2e;
}

.hero-sub {
  margin: 0.15rem 0 0;
  font-size: 0.82rem;
  color: #4b6b5e;
}

.user-pill {
  background-color: #ffffff;
  padding: 0.45rem 1.05rem;
  border-radius: 999px;
  font-size: 0.82rem;
  font-weight: 600;
  color: #1f2937;
  display: flex;
  align-items: center;
  gap: 0.45rem;
  box-shadow: 0 4px 12px rgba(15, 61, 46, 0.06);
}

.form-container {
  flex: 1;
  min-height: 0;
  max-width: 960px;
  width: 100%;
  margin: -1.35rem auto 0;
  padding: 0 2rem 1rem;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  gap: 0.95rem;
}

.white-card {
  background-color: #ffffff;
  border-radius: 16px;
  padding: 1.05rem 1.4rem;
  box-shadow: 0 6px 20px rgba(15, 61, 46, 0.05);
  border: 1px solid rgba(209, 227, 219, 0.55);
}

.card-heading {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  font-size: 1rem;
  font-weight: 700;
  color: #0f3d2e;
  margin-bottom: 0.7rem;
}

.heading-icon {
  background-color: #e6f4ee;
  color: #147a55;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.85rem;
}

.row-3-col {
  display: grid;
  grid-template-columns: 1.55fr 1fr 1fr;
  gap: 0.85rem;
  margin-bottom: 0.7rem;
}

.row-2-col {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.85rem;
  margin-bottom: 0.7rem;
}

.row-1-col {
  margin-bottom: 0;
}

.field-label {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.76rem;
  font-weight: 600;
  color: #1f2937;
  margin-bottom: 0.3rem;
}

.badge-green {
  background-color: #e6f4ee;
  color: #147a55;
  font-size: 0.65rem;
  padding: 0.06rem 0.5rem;
  border-radius: 999px;
}

.picker-trigger,
.native-select {
  width: 100%;
  height: 39px;
  background-color: #ffffff;
  border: 1px solid #d1d5db;
  border-radius: 10px;
  padding: 0 0.85rem;
  font-size: 0.8rem;
  font-family: inherit;
  color: #1f2937;
  display: flex;
  align-items: center;
  cursor: pointer;
  text-align: left;
  transition: all 0.18s ease;
}

.native-select:focus {
  outline: none;
  border-color: #147a55;
  box-shadow: 0 0 0 3px rgba(20, 122, 85, 0.12);
}

.picker-trigger.between {
  justify-content: space-between;
}

.picker-trigger:hover,
.native-select:hover {
  border-color: #147a55;
  background-color: #fafdfc;
}

.err-border {
  border-color: #ef4444 !important;
  background-color: #fef2f2;
}

.placeholder {
  color: #9ca3af;
}

.chevron {
  color: #6b7280;
  font-size: 0.9rem;
  transition: transform 0.22s ease;
}

.chevron.rotated {
  transform: rotate(180deg);
  color: #147a55;
}

.distance-pill-box {
  height: 39px;
  background-color: #e6f4ee;
  border-radius: 10px;
  padding: 0 0.95rem;
  display: flex;
  align-items: center;
  font-size: 0.8rem;
  font-weight: 600;
  color: #147a55;
}

.text-input {
  width: 100%;
  height: 39px;
  border: 1px solid #d1d5db;
  border-radius: 10px;
  padding: 0 0.85rem;
  font-size: 0.8rem;
  font-family: inherit;
  box-sizing: border-box;
  transition: border-color 0.18s ease, box-shadow 0.18s ease;
}

.text-input:focus {
  outline: none;
  border-color: #147a55;
  box-shadow: 0 0 0 3px rgba(20, 122, 85, 0.12);
}

.text-input.small-h {
  height: 36px;
  font-size: 0.78rem;
}

.alert-strip {
  background-color: #fef2f2;
  border: 1px solid #fecaca;
  color: #dc2626;
  border-radius: 8px;
  padding: 0.35rem 0.75rem;
  font-size: 0.74rem;
  font-weight: 600;
  margin-bottom: 0.6rem;
}

.passenger-row {
  display: grid;
  grid-template-columns: 230px 1fr;
  gap: 0.85rem;
  align-items: start;
}

.passenger-empty-box {
  height: 39px;
  background-color: #e6f4ee;
  border-radius: 10px;
  padding: 0 0.95rem;
  display: flex;
  align-items: center;
  font-size: 0.78rem;
  color: #4b6b5e;
}

.passenger-inputs-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
  gap: 0.45rem;
  max-height: 78px;
  overflow-y: auto;
}

.bottom-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-top: 0.1rem;
}

.btn-cancel {
  background-color: #ffffff;
  color: #374151;
  border: 1px solid #d1d5db;
  border-radius: 10px;
  padding: 0.6rem 1.55rem;
  font-size: 0.82rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
}

.btn-cancel:hover {
  background-color: #f3f4f6;
}

.btn-submit {
  background: linear-gradient(135deg, #147a55 0%, #0d5c41 100%);
  color: #ffffff;
  border: none;
  border-radius: 10px;
  padding: 0.6rem 1.65rem;
  font-size: 0.82rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(14, 111, 80, 0.25);
  transition: all 0.18s ease;
}

.btn-submit:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 6px 16px rgba(14, 111, 80, 0.34);
}

.btn-submit:disabled {
  background: #9ca3af;
  box-shadow: none;
  cursor: not-allowed;
}

.relative-wrap {
  position: relative;
}

.time-dropdown-panel {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  width: 100%;
  background-color: #ffffff;
  border: 1px solid #d1e3db;
  border-radius: 14px;
  box-shadow: 0 16px 32px -8px rgba(15, 61, 46, 0.18);
  z-index: 60;
  overflow: hidden;
  transform-origin: top center;
}

.time-scroll-area {
  max-height: 220px;
  overflow-y: auto;
  padding: 0.35rem;
  display: flex;
  flex-direction: column;
}

.time-option-btn {
  background: transparent;
  border: none;
  text-align: left;
  padding: 0.38rem 0.65rem;
  font-size: 0.78rem;
  font-family: inherit;
  color: #374151;
  border-radius: 7px;
  cursor: pointer;
}

.time-option-btn:hover,
.time-option-btn.selected {
  background-color: #e6f4ee;
  color: #147a55;
  font-weight: 700;
}

.time-dropdown-footer {
  background-color: #e6f4ee;
  color: #147a55;
  font-size: 0.72rem;
  font-weight: 600;
  padding: 0.42rem 0.75rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  cursor: pointer;
}

.modal-mask {
  position: fixed;
  inset: 0;
  background-color: rgba(11, 38, 29, 0.48);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
  padding: 1rem;
}

.popup-elevated {
  border: 1px solid rgba(255, 255, 255, 0.85);
  box-shadow:
    0 28px 56px -12px rgba(10, 42, 31, 0.34),
    0 12px 24px -8px rgba(10, 42, 31, 0.16);
}

.pop-header-badge {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.gps-status-sub {
  display: block;
  font-size: 0.72rem;
  color: #2563eb;
  font-weight: 600;
  margin-top: 0.1rem;
}

.modal-3d-enter-active {
  transition: opacity 0.24s ease;
}
.modal-3d-leave-active {
  transition: opacity 0.18s ease;
}
.modal-3d-enter-from,
.modal-3d-leave-to {
  opacity: 0;
}

.modal-3d-enter-active .popup-elevated {
  animation: modal-spring-in 0.32s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
}
.modal-3d-leave-active .popup-elevated {
  animation: modal-spring-out 0.18s ease forwards;
}

@keyframes modal-spring-in {
  0% {
    opacity: 0;
    transform: perspective(900px) translateY(18px) scale(0.93) rotateX(4deg);
  }
  100% {
    opacity: 1;
    transform: perspective(900px) translateY(0) scale(1) rotateX(0deg);
  }
}

@keyframes modal-spring-out {
  0% {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
  100% {
    opacity: 0;
    transform: translateY(10px) scale(0.96);
  }
}

.dropdown-pop-enter-active {
  transition: all 0.18s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.dropdown-pop-leave-active {
  transition: all 0.12s ease;
}
.dropdown-pop-enter-from,
.dropdown-pop-leave-to {
  opacity: 0;
  transform: translateY(-6px) scale(0.98);
}

.calendar-popup-card {
  background-color: #ffffff;
  width: 100%;
  max-width: 720px;
  border-radius: 18px;
  padding: 1.2rem 1.4rem;
}

.cal-pop-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.85rem;
}

.cal-pop-top h3 {
  margin: 0;
  font-size: 0.98rem;
  color: #0f3d2e;
}

.close-x {
  background-color: #e6f4ee;
  border: none;
  color: #147a55;
  width: 30px;
  height: 30px;
  border-radius: 9px;
  cursor: pointer;
  font-weight: 700;
  transition: all 0.16s ease;
}

.close-x:hover {
  background-color: #147a55;
  color: #ffffff;
  transform: rotate(90deg);
}

.cal-pop-nav {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.75rem;
}

.nav-btns,
.mode-btns {
  display: flex;
  gap: 0.3rem;
}

.sq-btn {
  background-color: #f3f4f6;
  border: 1px solid #e5e7eb;
  border-radius: 7px;
  padding: 0.25rem 0.6rem;
  font-size: 0.75rem;
  font-family: inherit;
  cursor: pointer;
}

.sq-btn.green-tint {
  background-color: #e6f4ee;
  color: #147a55;
  font-weight: 600;
}

.pop-month-title {
  font-size: 1rem;
  font-weight: 700;
  color: #111827;
}

.m-btn {
  background-color: #f3f4f6;
  border: none;
  border-radius: 7px;
  padding: 0.25rem 0.65rem;
  font-size: 0.75rem;
  font-family: inherit;
  cursor: pointer;
}

.m-btn.active {
  background-color: #0e6f50;
  color: #ffffff;
  font-weight: 600;
}

.pop-cal-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  border-top: 1px solid #e5e7eb;
  border-left: 1px solid #e5e7eb;
  border-radius: 10px;
  overflow: hidden;
}

.pop-w-head {
  background-color: #eef7f3;
  color: #147a55;
  font-size: 0.74rem;
  font-weight: 700;
  text-align: center;
  padding: 0.45rem 0;
  border-right: 1px solid #e5e7eb;
  border-bottom: 1px solid #e5e7eb;
}

.pop-d-cell {
  min-height: 68px;
  padding: 0.3rem;
  border-right: 1px solid #e5e7eb;
  border-bottom: 1px solid #e5e7eb;
  cursor: pointer;
}

.pop-d-cell:hover:not(.empty) {
  background-color: #eef7f3;
}

.pop-d-cell.selected {
  background-color: #dcf2e8;
  box-shadow: inset 0 0 0 2px #147a55;
}

.pop-d-num {
  text-align: right;
  font-size: 0.74rem;
  color: #4b5563;
  margin-bottom: 0.2rem;
}

.pop-ev-chip {
  background-color: #e6f4ee;
  color: #147a55;
  font-size: 0.6rem;
  padding: 2px 4px;
  border-radius: 4px;
  line-height: 1.2;
}

.map-modal-card {
  background-color: #ffffff;
  width: 100%;
  max-width: 720px;
  border-radius: 18px;
  padding: 1.2rem 1.4rem;
}

.map-search-bar {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
  align-items: stretch;
}

.autocomplete-box {
  position: relative;
  flex: 1;
}

.search-input-inner {
  display: flex;
  align-items: center;
  height: 41px;
  background-color: #ffffff;
  border: 1.5px solid #147a55;
  border-radius: 11px;
  padding: 0 0.75rem;
  box-shadow: 0 2px 8px rgba(20, 122, 85, 0.08);
}

.search-glass-icon {
  font-size: 0.85rem;
  margin-right: 0.5rem;
  color: #147a55;
}

.search-google-input {
  flex: 1;
  border: none;
  outline: none;
  font-size: 0.84rem;
  font-family: inherit;
  color: #111827;
  background: transparent;
}

.clear-search-btn {
  background: #f3f4f6;
  border: none;
  color: #6b7280;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  font-size: 0.72rem;
  cursor: pointer;
}

.clear-search-btn:hover {
  background: #e5e7eb;
  color: #111827;
}

.search-spinner {
  font-size: 0.85rem;
}

.google-suggestions-dropdown {
  position: absolute;
  top: calc(100% + 5px);
  left: 0;
  right: 0;
  background-color: #ffffff;
  border: 1px solid #d1e3db;
  border-radius: 12px;
  box-shadow: 0 14px 30px -6px rgba(15, 61, 46, 0.22);
  z-index: 900;
  max-height: 245px;
  overflow-y: auto;
  padding: 0.35rem;
}

.suggestion-row-item {
  width: 100%;
  background: transparent;
  border: none;
  border-radius: 8px;
  padding: 0.52rem 0.7rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
  text-align: left;
  font-family: inherit;
  cursor: pointer;
  transition: background-color 0.14s ease;
}

.suggestion-row-item:hover,
.suggestion-row-item.active {
  background-color: #eef7f3;
}

.sug-left {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  min-width: 0;
}

.sug-pin {
  font-size: 0.95rem;
  flex-shrink: 0;
}

.sug-texts {
  min-width: 0;
}

.sug-title {
  font-size: 0.82rem;
  font-weight: 600;
  color: #111827;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sug-sub {
  font-size: 0.71rem;
  color: #6b7280;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sug-dist {
  font-size: 0.74rem;
  font-weight: 700;
  color: #147a55;
  background-color: #e6f4ee;
  padding: 0.18rem 0.55rem;
  border-radius: 999px;
  white-space: nowrap;
  flex-shrink: 0;
}

.search-place-btn {
  background-color: #0e6f50;
  color: #ffffff;
  border: none;
  border-radius: 10px;
  padding: 0 1rem;
  font-size: 0.78rem;
  font-weight: 600;
  font-family: inherit;
  white-space: nowrap;
  cursor: pointer;
}

.search-place-btn:hover:not(:disabled) {
  background-color: #0b573e;
}

.search-place-btn:disabled {
  background-color: #9ca3af;
  cursor: not-allowed;
}

.gps-locate-btn {
  background-color: #eff6ff;
  color: #1d4ed8;
  border: 1px solid #bfdbfe;
  border-radius: 10px;
  padding: 0 0.9rem;
  font-size: 0.76rem;
  font-weight: 600;
  font-family: inherit;
  white-space: nowrap;
  cursor: pointer;
}

.gps-locate-btn:hover:not(:disabled) {
  background-color: #dbeafe;
}

.map-frame-wrap {
  position: relative;
  width: 100%;
  height: 295px;
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid #d1d5db;
  margin-bottom: 0.85rem;
}

.leaflet-map-canvas {
  width: 100%;
  height: 100%;
  z-index: 1;
}

.map-hint-badge {
  position: absolute;
  bottom: 10px;
  left: 10px;
  background-color: rgba(15, 61, 46, 0.85);
  color: #ffffff;
  font-size: 0.68rem;
  padding: 0.25rem 0.65rem;
  border-radius: 999px;
  z-index: 500;
  pointer-events: none;
}

.map-modal-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.65rem;
}

.calc-preview {
  font-size: 0.82rem;
  color: #374151;
}

.calc-preview strong {
  color: #147a55;
}

.map-btns {
  display: flex;
  gap: 0.5rem;
}
</style>