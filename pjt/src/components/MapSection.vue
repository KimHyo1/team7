<template>
  <section class="tab-content">
    <div class="ai-prompt-area">
      <h3>당신의 여행 취향을 알려주세요!</h3>
      <div class="input-group">
        <input
          v-model="promptText"
          type="text"
          placeholder="예: 금오산 주변 산책 + 맛집 + 저녁 경치"
          class="prompt-input"
        />
        <button class="btn-primary" @click="applySampleRoute">여행코스 불러오기</button>
      </div>
    </div>

    <p v-if="loadError" class="status-text error">{{ loadError }}</p>

    <div class="sim-layout">
      <section class="driving-scene">
        <div
          class="drive-canvas"
          :class="{ playing: isPlaying }"
          :style="{ '--drive-speed': driveSpeed }"
        >
            <!-- 배경 레이어 -->
            <div class="sky"></div>
            <div class="mountains"></div>
            <div class="horizon"></div>

            <!-- 좌우 풍경(나무/표지판 반복) -->
            <div class="scenery scenery-left">
              <div v-for="n in SCENE_COUNT" :key="`left-${n}`" class="scenery-item"></div>
            </div>
            <div class="scenery scenery-right">
              <div v-for="n in SCENE_COUNT" :key="`right-${n}`" class="scenery-item"></div>
            </div>

            <!-- 원근감 도로 -->
            <div class="road">
              <div class="road-surface"></div>
              <div class="center-line"></div>
              <div class="guard guard-left"></div>
              <div class="guard guard-right"></div>
            </div>

            <!-- 차량(뒤에서 보는 뒷모습, CSS로 구성) -->
            <div class="vehicle-static" aria-hidden="true">
              <div class="car-body">
                <div class="rear-glass"></div>
                <div class="rear-lights rear-lights-left"></div>
                <div class="rear-lights rear-lights-right"></div>
                <div class="bumper"></div>
                <div class="wheel wheel-left"></div>
                <div class="wheel wheel-right"></div>
                <div class="car-shadow"></div>
              </div>
            </div>

            <!-- 상단 HUD -->
            <div class="drive-hud hud-top">
              <div class="hud-left">
                <span>다음 목적지</span>
                <strong>{{ currentPlace?.name || '목적지 없음' }}</strong>
              </div>
              <div class="hud-right">
                <span class="status-dot" :class="{ active: isPlaying }"></span>
                {{ drivingStatus }} · {{ playProgress }}
              </div>
            </div>

            <!-- 하단 진행률 HUD -->
            <div class="drive-hud hud-bottom">
              <div class="progress-meta">
                <div class="start-name">{{ startName }}</div>
                <div class="dest-name">{{ destName }}</div>
              </div>
              <div class="drive-progress">
                <div class="progress-inner" :style="{ width: drivingProgressPercent + '%' }"></div>
              </div>
            </div>
          </div>
      </section>

      <!-- 오른쪽: 미니맵 + 정보(컨트롤) 패널 -->
      <aside class="right-panel">
        <div class="mini-map-panel">
          <!-- 기존 mapElement, class="kakao-map"는 이름 변경 금지 — 여기로 이동 -->
          <div ref="mapElement" class="kakao-map"></div>
        </div>

        <!-- 기존 route-sidebar 내용을 최대한 보존 (버튼/정보 그대로) -->
        <div class="info-panel">
          <h3>🚗 AI 추천 경로 시뮬레이션</h3>

          <div class="route-summary">
            <p>선택 장소: {{ selectedPlaces.length }}곳</p>
            <p>예상 총 이동시간: {{ totalTravelTime }}분</p>
            <p>예상 총 비용: {{ totalCost.toLocaleString() }}원</p>
            <p>현재 시간대: {{ currentPhase }}</p>
            <p>남은 예산: {{ remainingBudget.toLocaleString() }}원</p>
            <p>진행: {{ playProgress }}</p>
          </div>

          <ul class="route-list">
            <li
              v-for="place in selectedPlaces"
              :key="place.id"
              :class="{ active: currentPlace && currentPlace.id === place.id }"
            >
              {{ place.order }}. {{ place.name }}
            </li>
          </ul>

          <div class="route-actions controls">
            <button class="btn-secondary" @click="prevStep">이전</button>
            <button class="btn-secondary" @click="nextStep">다음</button>
          </div>

          <div class="route-actions controls">
            <button class="btn-secondary" @click="togglePlay">
              {{ isPlaying ? '일시정지' : '재생' }}
            </button>
            <label class="speed-label">속도</label>
            <select v-model="speed" class="speed-select">
              <option :value="0.5">0.5x</option>
              <option :value="1">1x</option>
              <option :value="2">2x</option>
            </select>
            <button class="btn-secondary" @click="stopPlay">정지</button>
          </div>

          <div class="route-actions controls">
            <button class="btn-secondary" @click="startSimulation">시뮬레이션 시작</button>
            <button class="btn-secondary" @click="advanceSimulation">다음 단계</button>
          </div>

          <button class="btn-secondary full" @click="resetSimulation">시뮬레이션 초기화</button>

          <div class="simulation-box" v-if="simulationLog.length > 0">
            <h4>여행 로그</h4>
            <ul class="simulation-log">
              <li v-for="(entry, index) in simulationLog" :key="index">
                {{ entry }}
              </li>
            </ul>
          </div>
        </div>
      </aside>
    </div>

    <div class="course-list-block">
      <h3>여행코스 후보</h3>
      <div class="course-grid">
        <article
          v-for="place in travelCourseItems.slice(0, 8)"
          :key="place.id"
          class="course-card"
          :class="{ active: isSelected(place.id) }"
          @click="toggleCourse(place.id)"
        >
          <strong>{{ place.name }}</strong>
          <p>{{ place.address || '주소 없음' }}</p>
        </article>
      </div>
    </div>

    <div class="course-list-block">
      <h3>관광지 후보</h3>
      <div class="course-grid">
        <article
          v-for="place in attractionItems.slice(0, 8)"
          :key="place.id"
          class="course-card"
        >
          <strong>{{ place.name }}</strong>
          <p>{{ place.address || '주소 없음' }}</p>
        </article>
      </div>
    </div>

    <div class="course-list-block">
      <h3>축제 후보</h3>
      <div class="course-grid">
        <article
          v-for="festival in festivalItems.slice(0, 8)"
          :key="festival.id"
          class="course-card"
        >
          <strong>{{ festival.name }}</strong>
          <p>{{ festival.address || '주소 없음' }}</p>
        </article>
      </div>
    </div>

    <!-- 도착 시 표시되는 간단한 정보 모달 -->
    <div v-if="arrivalShown" class="arrival-modal" style="position:fixed; left:50%; top:18%; transform:translateX(-50%); z-index:1500; background:#fff; border-radius:12px; padding:16px; box-shadow:0 12px 36px rgba(2,6,23,0.35); width:min(680px,92%);">
      <div style="display:flex; gap:12px; align-items:flex-start;">
        <img :src="arrivalInfo.image || '/assets/default-place.png'" alt="" style="width:140px; height:100px; object-fit:cover; border-radius:8px;"/>
        <div style="flex:1;">
          <h3 style="margin:0 0 6px;">{{ arrivalInfo.name }}</h3>
          <p style="margin:0 0 8px; color:#374151;">{{ arrivalInfo.description || '간단한 지역 설명이 여기에 표시됩니다.' }}</p>
          <div style="display:flex; gap:8px;">
            <button class="btn-primary" @click="closeArrivalAndContinue">계속</button>
            <button class="btn-secondary" @click="closeArrivalSilently">닫기</button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import travelCourseJson from '../data/구미_경북권_여행코스.json'
import attractionJson from '../data/구미_경북권_관광지.json'
import festivalJson from '../data/구미_경북권_축제공연행사.json'

const SCENE_COUNT = 8
const promptText = ref('')
const currentIndex = ref(0)
const selectedIds = ref([])
const loadError = ref('')
const mapElement = ref(null)
const kakaoMap = ref(null)
const markers = ref([])
const polyline = ref(null)
const mapReady = ref(false)

const isSimulating = ref(false)
const currentPhase = ref('오전')
const remainingBudget = ref(50000)
const simulationLog = ref([])

// --- animation & route control refs ---
const movingMarker = ref(null)
const isPlaying = ref(false)
const speed = ref(1) // 0.5 | 1 | 2
const pauseResolveRef = { v: null } // holder for pause resume
const kakaoRestKey = import.meta.env.VITE_KAKAO_REST_KEY || ''
const routeCache = new Map()
let lastRenderToken = 0
let playbackToken = 0

// scale: how many milliseconds per simulated minute (adjust for demo speed)
const SIM_MS_PER_MIN = 800

// --- start + arrival UI ---
const startPlaceId = ref(null)
const tempStartPlace = ref(null) // if user uses map-center start
const arrivalInfo = ref({ name: '', description: '', image: '' })
const arrivalShown = ref(false)
const arrivalResolveRef = { v: null }

function normalizePlace(item) {
  const lat = Number(item.mapy)
  const lng = Number(item.mapx)

  return {
    id: item.contentid,
    name: item.title,
    address: item.addr1 || '',
    lat,
    lng,
    image: item.firstimage || '',
    typeId: item.contenttypeid,
  }
}

function isValidPlace(item) {
  const lat = Number(item.mapy)
  const lng = Number(item.mapx)
  return Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0
}

function isGumiArea(item) {
  return String(item.addr1 || '').includes('구미') || String(item.title || '').includes('구미')
}

const travelCourseItems = (travelCourseJson.items || [])
  .filter(isValidPlace)
  .filter((item) => isGumiArea(item) || item.contenttypeid === '25')
  .map(normalizePlace)

const attractionItems = (attractionJson.items || [])
  .filter(isValidPlace)
  .filter(isGumiArea)
  .map(normalizePlace)

const festivalItems = (festivalJson.items || [])
  .filter(isValidPlace)
  .filter(isGumiArea)
  .map(normalizePlace)

selectedIds.value = travelCourseItems.slice(0, 3).map((place) => place.id)

const selectedPlaces = computed(() => {
  return travelCourseItems
    .filter((place) => selectedIds.value.includes(place.id))
    .map((place, index) => ({
      ...place,
      order: index + 1,
      markerStyle: {
        left: `${20 + index * 22}%`,
        top: `${30 + index * 14}%`,
      },
      time: index === 0 ? '오전' : index === 1 ? '점심' : '저녁',
      travelTime: index === 0 ? 30 : index === 1 ? 20 : 25,
      cost: index === 1 ? 12000 : 0,
      category: index === 0 ? '산책' : index === 1 ? '맛집' : '휴식',
    }))
})

const currentPlace = computed(() => selectedPlaces.value[currentIndex.value] ?? null)

const totalTravelTime = computed(() =>
  selectedPlaces.value.reduce((sum, place) => sum + place.travelTime, 0)
)

const totalCost = computed(() =>
  selectedPlaces.value.reduce((sum, place) => sum + place.cost, 0)
)

const playProgress = computed(() => {
  const total = selectedPlaces.value.length
  const current = total === 0 ? 0 : Math.min(total, currentIndex.value + 1)
  return `${current}/${total}`
})

const drivingProgressPercent = computed(() => {
  const total = selectedPlaces.value.length
  return total === 0 ? 0 : Math.round(((currentIndex.value + 1) / total) * 100)
})

const driveSpeed = computed(() => `${1 / speed.value}s`)
const startName = computed(() => selectedPlaces.value[0]?.name || '출발지')
const destName = computed(() => selectedPlaces.value.at(-1)?.name || '목적지')
const drivingStatus = computed(() => {
  if (isPlaying.value) return '이동 중'
  if (isSimulating.value) return '일시정지'
  return '출발 대기'
})

function applySampleRoute() {
  const sampleIds = travelCourseItems.slice(0, 3).map((place) => place.id)
  selectedIds.value = sampleIds
  currentIndex.value = 0
  currentPhase.value = '오전'
  isSimulating.value = false
  simulationLog.value = []
  renderMap()
}

function startSimulation() {
  if (selectedPlaces.value.length === 0) return

  isSimulating.value = true
  currentIndex.value = 0
  currentPhase.value = '오전'
  remainingBudget.value = 50000
  simulationLog.value = [`여행 시뮬레이션 시작: ${selectedPlaces.value[0].name}`]
}

// manual step forward (existing)
function advanceSimulation() {
  if (!isSimulating.value || selectedPlaces.value.length === 0) {
    return
  }

  const currentPlaceItem = selectedPlaces.value[currentIndex.value]
  if (!currentPlaceItem) {
    return
  }

  remainingBudget.value -= currentPlaceItem.cost
  simulationLog.value = [
    ...simulationLog.value,
    `${currentPhase.value}: ${currentPlaceItem.name} 방문, ${currentPlaceItem.cost.toLocaleString()}원 사용`,
    `남은 예산: ${remainingBudget.value.toLocaleString()}원`,
  ]

  const nextPhaseMap = {
    오전: '점심',
    점심: '오후',
    오후: '저녁',
    저녁: '완료',
  }

  if (currentPhase.value === '저녁' || currentIndex.value >= selectedPlaces.value.length - 1) {
    currentPhase.value = '완료'
    simulationLog.value = [...simulationLog.value, '오늘의 여행이 종료되었습니다.']
    return
  }

  currentPhase.value = nextPhaseMap[currentPhase.value]
  currentIndex.value += 1
}

function resetSimulation() {
  isSimulating.value = false
  currentPhase.value = '오전'
  remainingBudget.value = 50000
  simulationLog.value = []
  currentIndex.value = 0
  stopPlay()
}

function nextStep() {
  if (currentIndex.value < selectedPlaces.value.length - 1) {
    currentIndex.value += 1
  }
}

function prevStep() {
  if (currentIndex.value > 0) {
    currentIndex.value -= 1
  }
}

function toggleCourse(placeId) {
  if (selectedIds.value.includes(placeId)) {
    selectedIds.value = selectedIds.value.filter((id) => id !== placeId)
    if (currentIndex.value >= selectedIds.value.length) {
      currentIndex.value = Math.max(0, selectedIds.value.length - 1)
    }
    renderMap()
    return
  }

  selectedIds.value = [...selectedIds.value, placeId]
  renderMap()
}

function isSelected(placeId) {
  return selectedIds.value.includes(placeId)
}

function clearMap() {
  markers.value.forEach((marker) => marker.setMap(null))
  markers.value = []

  if (polyline.value) {
    polyline.value.setMap(null)
    polyline.value = null
  }

  // movingMarker는 시뮬레이션 중이면 유지, 완전 리셋 시에만 제거
  if (movingMarker.value && !isPlaying.value) {
    movingMarker.value.setMap(null)
    movingMarker.value = null
  }
}

async function renderMap() {
  const myToken = ++lastRenderToken

  if (!mapReady.value || !window.kakao?.maps?.LatLng) {
    return
  }

  // 선택 장소가 없으면 종료
  if (selectedPlaces.value.length === 0) {
    // clear and center on first travelCourse if exists
    clearMap()
    if (travelCourseItems[0]) {
      kakaoMap.value.setCenter(new window.kakao.maps.LatLng(travelCourseItems[0].lat, travelCourseItems[0].lng))
    }
    return
  }

  // 클리어 기존 마커/폴리라인
  markers.value.forEach((marker) => marker.setMap(null))
  markers.value = []
  if (polyline.value) {
    polyline.value.setMap(null)
    polyline.value = null
  }

  // 기본 bounds (마커 그리기도 함께)
  const bounds = new window.kakao.maps.LatLngBounds()
  // 먼저 정적 마커들 배치
  selectedPlaces.value.forEach((place) => {
    const position = new window.kakao.maps.LatLng(place.lat, place.lng)
    bounds.extend(position)

    const marker = new window.kakao.maps.Marker({
      map: kakaoMap.value,
      position,
      title: place.name,
    })

    const infoWindow = new window.kakao.maps.InfoWindow({
      content: `<div style="padding:6px 8px;font-size:12px;">${place.name}</div>`,
    })

    window.kakao.maps.event.addListener(marker, 'mouseover', () => infoWindow.open(kakaoMap.value, marker))
    window.kakao.maps.event.addListener(marker, 'mouseout', () => infoWindow.close())

    markers.value.push(marker)
  })

  // optional start marker (사용자 선택 혹은 tempStartPlace)
  const startPlace = findPlaceById(startPlaceId.value)
  if (startPlace) {
    const pos = new window.kakao.maps.LatLng(startPlace.lat, startPlace.lng)
    bounds.extend(pos)
    const startMarker = new window.kakao.maps.Marker({
      map: kakaoMap.value,
      position: pos,
      title: startPlace.name || '출발지',
      clickable: false,
    })
    markers.value.push(startMarker)
  }

  // 각 구간에 대해 Kakao route 호출 (캐시 사용)하여 전체 경로 좌표 합치기
  const combinedPoints = []

  // 만약 startPlace가 존재하고 선택된 첫 장소와 다르면 start->first segment 필요
  const placesForSegments = []
  if (startPlace && selectedPlaces.value.length > 0 && startPlace.id !== selectedPlaces.value[0].id) {
    placesForSegments.push(startPlace, ...selectedPlaces.value)
  } else {
    placesForSegments.push(...selectedPlaces.value)
  }

  for (let i = 0; i < placesForSegments.length - 1; i++) {
    // 중간에 렌더 요청이 새로 들어오면 중단
    if (myToken !== lastRenderToken) return

    const origin = placesForSegments[i]
    const dest = placesForSegments[i + 1]
    const cacheKey = `${origin.id}_${dest.id}`

    let segmentPoints = routeCache.get(cacheKey) || null
    if (!segmentPoints) {
      // fetchKakaoRoute가 null을 반환하면 직선 폴백
      const fetched = await fetchKakaoRoute(origin, dest)
      // 렌더 토큰이 바뀌었으면 중단
      if (myToken !== lastRenderToken) return
      if (fetched && fetched.length) {
        segmentPoints = fetched
        routeCache.set(cacheKey, segmentPoints)
      } else {
        segmentPoints = [{ lat: origin.lat, lng: origin.lng }, { lat: dest.lat, lng: dest.lng }]
        routeCache.set(cacheKey, segmentPoints) // 캐시 직선으로라도 저장해서 반복 호출 방지
      }
    }

    // 이어 붙이되, 이전 끝점과 중복되는 좌표는 제거
    for (let j = 0; j < segmentPoints.length; j++) {
      const p = segmentPoints[j]
      const last = combinedPoints[combinedPoints.length - 1]
      if (!last || last.lat !== p.lat || last.lng !== p.lng) {
        combinedPoints.push(p)
        bounds.extend(new window.kakao.maps.LatLng(p.lat, p.lng))
      }
    }
  }

  // 만약 선택 장소가 1개면 combinedPoints 비어있을 수 있음 -> 마커만 표시하고 bounds로 맞춤
  if (combinedPoints.length > 0) {
    // Kakao LatLng 배열로 변환
    const path = combinedPoints.map((p) => new window.kakao.maps.LatLng(p.lat, p.lng))

    polyline.value = new window.kakao.maps.Polyline({
      map: kakaoMap.value,
      path,
      strokeWeight: 4,
      strokeColor: '#0056b3',
      strokeOpacity: 0.85,
      strokeStyle: 'solid',
    })
  }

  // 지도의 범위를 설정
  kakaoMap.value.setBounds(bounds)
}

// --- Kakao REST route fetch (client-side) ---
async function fetchKakaoRoute(origin, destination) {
  if (!kakaoRestKey) {
    console.warn('VITE_KAKAO_REST_KEY not set — fallback to straight-line')
    return null
  }

  const url = `https://apis-navi.kakaomobility.com/v1/directions?origin=${origin.lng},${origin.lat}&destination=${destination.lng},${destination.lat}`

  try {
    const res = await fetch(url, {
      headers: {
        Authorization: `KakaoAK ${kakaoRestKey}`,
        'Content-Type': 'application/json',
      },
    })
    const text = await res.text()
    console.debug('Kakao directions response status:', res.status, 'body:', text)

    if (!res.ok) {
      console.warn('Kakao directions fetch failed', res.status)
      return null
    }
    const json = JSON.parse(text)

    // Parse vertexes from routes -> sections -> roads -> vertexes
    const coords = []
    const route = json.routes && json.routes[0]
    if (route && Array.isArray(route.sections)) {
      for (const section of route.sections) {
        if (!Array.isArray(section.roads)) continue
        for (const road of section.roads) {
          const v = road.vertexes || []
          for (let i = 0; i + 1 < v.length; i += 2) {
            const lng = Number(v[i])
            const lat = Number(v[i + 1])
            if (Number.isFinite(lat) && Number.isFinite(lng)) {
              coords.push({ lat, lng })
            }
          }
        }
      }
    }

    // remove consecutive duplicates
    const filtered = coords.filter((p, idx, arr) => {
      if (idx === 0) return true
      const prev = arr[idx - 1]
      return prev.lat !== p.lat || prev.lng !== p.lng
    })

    if (filtered.length) return filtered

    return null
  } catch (e) {
    console.warn('fetchKakaoRoute error', e)
    return null
  }
}

// --- animation helpers ---
function lerp(a, b, t) {
  return a + (b - a) * t
}
function distanceBetween(a, b) {
  const toRad = (v) => (v * Math.PI) / 180
  const R = 6371000
  const dLat = toRad(b.lat - a.lat)
  const dLon = toRad(b.lng - a.lng)
  const lat1 = toRad(a.lat)
  const lat2 = toRad(b.lat)
  const sinDLat = Math.sin(dLat / 2)
  const sinDLon = Math.sin(dLon / 2)
  const h = sinDLat * sinDLat + sinDLon * sinDLon * Math.cos(lat1) * Math.cos(lat2)
  return 2 * R * Math.asin(Math.sqrt(h))
}

// bearing 계산 (deg)
function bearingBetween(a, b) {
  const toRad = (v) => v * Math.PI / 180
  const toDeg = (v) => v * 180 / Math.PI
  const φ1 = toRad(a.lat), φ2 = toRad(b.lat)
  const Δλ = toRad(b.lng - a.lng)
  const y = Math.sin(Δλ) * Math.cos(φ2)
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ)
  return (toDeg(Math.atan2(y, x)) + 360) % 360
}

// compute offset position behind marker for 3rd-person center
function computeOffsetPosition(pos, bearingDeg, backMeters = 90) {
  const R = 6378137
  const latRad = pos.lat * Math.PI / 180
  const bearingRad = (bearingDeg + 180) * Math.PI / 180 // behind
  const dDivR = backMeters / R
  const newLat = Math.asin(Math.sin(latRad) * Math.cos(dDivR) + Math.cos(latRad) * Math.sin(dDivR) * Math.cos(bearingRad))
  const newLng = pos.lng * Math.PI / 180 + Math.atan2(Math.sin(bearingRad) * Math.sin(dDivR) * Math.cos(latRad), Math.cos(dDivR) - Math.sin(latRad) * Math.sin(newLat))
  return { lat: newLat * 180 / Math.PI, lng: newLng * 180 / Math.PI }
}

// points: [{lat,lng},...], totalDurationMs: 전체 구간 소요(밀리초)
async function animateAlongPoints(points, totalDurationMs, runToken) {
  if (!points || points.length < 2) return

if (!movingMarker.value) {
  const markerElement = document.createElement('div')

  markerElement.setAttribute('aria-label', '현재 이동 위치')
  markerElement.style.width = '20px'
  markerElement.style.height = '20px'
  markerElement.style.boxSizing = 'border-box'
  markerElement.style.border = '4px solid #ffffff'
  markerElement.style.borderRadius = '50%'
  markerElement.style.background = '#ef4444'
  markerElement.style.boxShadow =
    '0 2px 8px rgba(0, 0, 0, 0.4), 0 0 0 6px rgba(239, 68, 68, 0.22)'
  markerElement.style.pointerEvents = 'none'

  const overlay = new window.kakao.maps.CustomOverlay({
    content: markerElement,
    position: new window.kakao.maps.LatLng(
      points[0].lat,
      points[0].lng
    ),
    xAnchor: 0.5,
    yAnchor: 0.5,
    zIndex: 20,
  })

  overlay.setMap(kakaoMap.value)
  movingMarker.value = overlay
}
  // 거리 계산
  const segLens = []
  let totalLen = 0
  for (let i = 0; i < points.length - 1; i++) {
    const l = distanceBetween(points[i], points[i + 1])
    segLens.push(l)
    totalLen += l
  }
  if (totalLen === 0) {
    movingMarker.value.setPosition(new window.kakao.maps.LatLng(points[0].lat, points[0].lng))
    return
  }

  const cumLens = [0]
  for (let i = 0; i < segLens.length; i++) cumLens.push(cumLens[i] + segLens[i])

  function positionAtDistance(d) {
    if (d <= 0) return points[0]
    if (d >= totalLen) return points[points.length - 1]
    let idx = 0
    while (idx < segLens.length && cumLens[idx + 1] < d) idx++
    const s = points[idx], e = points[idx + 1]
    const segStartDist = cumLens[idx]
    const segLen = segLens[idx]
    const t = segLen === 0 ? 0 : (d - segStartDist) / segLen
    return { lat: lerp(s.lat, e.lat, t), lng: lerp(s.lng, e.lng, t) }
  }

  // 부드러운 중앙 보간(lerp)
  function smoothCenterTo(targetLat, targetLng, factor = 0.12) {
    try {
      const cur = kakaoMap.value.getCenter()
      const curLat = cur.getLat(), curLng = cur.getLng()
      const nl = curLat + (targetLat - curLat) * factor
      const nlng = curLng + (targetLng - curLng) * factor
      kakaoMap.value.setCenter(new window.kakao.maps.LatLng(nl, nlng))
    } catch (e) { /* ignore */ }
  }

  // 애니메이션 루프
  return new Promise((resolve) => {
    let startTime = null
    let pausedTime = 0
    let rafId = null

    function frame(now) {
      if (runToken !== playbackToken) {
        resolve()
        return
      }

      if (!startTime) startTime = now
      if (!isPlaying.value) {
        pausedTime = now
        pauseResolveRef.v = () => {
          const resumeTime = performance.now()
          startTime += (resumeTime - pausedTime)
          pausedTime = 0
          pauseResolveRef.v = null
          rafId = requestAnimationFrame(frame)
        }
        return
      }

      const elapsed = now - startTime
      const t = Math.min(1, elapsed / Math.max(1, totalDurationMs))
      const distAlong = t * totalLen
      const pos = positionAtDistance(distAlong)

      // 차량 위치 업데이트
      movingMarker.value.setPosition(new window.kakao.maps.LatLng(pos.lat, pos.lng))

      // look-ahead로 bearing 계산 (부드러운 회전)
      const aheadDist = Math.min(distAlong + Math.max(totalLen * 0.01, 5), totalLen)
      const aheadPos = positionAtDistance(aheadDist)
      const bearing = bearingBetween(pos, aheadPos)

      // 3인칭 카메라: 차량 뒤쪽으로 오프셋한 좌표를 계산해서 부드럽게 센터로 이동
      const offset = computeOffsetPosition(pos, bearing, 90) // 뒤로 90m (필요시 조절)
      smoothCenterTo(offset.lat, offset.lng, 0.14)

      if (t < 1) {
        rafId = requestAnimationFrame(frame)
      } else {
        cancelAnimationFrame(rafId)
        resolve()
      }
    }

    rafId = requestAnimationFrame(frame)
  })
}

// Orchestrator: sequentially move between selected places (start 포함)
async function playRouteSequence() {
  if (selectedPlaces.value.length <= 0) return
  const runToken = ++playbackToken
  isPlaying.value = true
  isSimulating.value = true

  // Build sequence of waypoints including optional startPlace
  const fullWaypoints = []
  const start = findPlaceById(startPlaceId.value) || selectedPlaces.value[0]
  if (start) fullWaypoints.push(start)
  for (const p of selectedPlaces.value) {
    const last = fullWaypoints[fullWaypoints.length - 1]
    if (!last || last.id !== p.id) fullWaypoints.push(p)
  }

  for (let i = 0; i < fullWaypoints.length - 1; i++) {
    if (runToken !== playbackToken) return

    const a = fullWaypoints[i]
    const b = fullWaypoints[i + 1]
    const key = `${a.id}_${b.id}`
    let seg = routeCache.get(key)
    if (!seg) {
      const fetched = await fetchKakaoRoute(a, b)
      seg = (fetched && fetched.length) ? fetched : [{ lat: a.lat, lng: a.lng }, { lat: b.lat, lng: b.lng }]
      routeCache.set(key, seg)
    }

    // estimate duration for this segment from distance (demo heuristic)
    const dist = seg.reduce((s, _p, idx) => { if (idx === 0) return 0; return s + distanceBetween(seg[idx - 1], seg[idx]) }, 0)
    const segMinutes = Math.max(1, Math.round((dist / 1000) * 2)) // ~2 min per km
    let segMs = segMinutes * SIM_MS_PER_MIN
    if (speed.value > 0) segMs = segMs / speed.value

    // animate this segment
    await animateAlongPoints(seg, segMs, runToken)
    if (runToken !== playbackToken) return

    // arrival: show info and wait for either auto timeout or user continue
    arrivalInfo.value = {
      name: b.name || '도착지',
      description: b.address || '간단한 설명 없음',
      image: b.image || ''
    }
    arrivalShown.value = true

    // wait for 2s OR user click continue
    await new Promise((resolve) => {
      arrivalResolveRef.v = resolve
      setTimeout(() => {
        if (arrivalResolveRef.v) {
          arrivalResolveRef.v()
          arrivalResolveRef.v = null
        }
      }, 2000)
    })
    arrivalShown.value = false
    arrivalResolveRef.v = null

    // bookkeeping
    currentIndex.value = selectedPlaces.value.findIndex(p => p.id === b.id)
    remainingBudget.value -= b.cost || 0
    simulationLog.value.push(`${b.name} 도착 — ${b.cost ? b.cost.toLocaleString() + '원' : '비용 없음'}`)
  }

  isPlaying.value = false
  currentPhase.value = '완료'
  simulationLog.value.push('여행 종료')
}

// UI control functions
function togglePlay() {
  if (!isSimulating.value) {
    startSimulation()
  }

  if (!isPlaying.value) {
    // resume or start play
    if (pauseResolveRef.v) {
      isPlaying.value = true
      const resume = pauseResolveRef.v
      pauseResolveRef.v = null
      resume()
    } else {
      playRouteSequence()
    }
  } else {
    // pause
    isPlaying.value = false
  }
}

function stopPlay() {
  isPlaying.value = false
  playbackToken += 1
  if (pauseResolveRef.v) {
    pauseResolveRef.v()
    pauseResolveRef.v = null
  }
  currentIndex.value = 0
}

// --- start/place helpers ---
function findPlaceById(id) {
  if (!id) return null
  if (tempStartPlace.value && tempStartPlace.value.id === id) return tempStartPlace.value
  return travelCourseItems.find((p) => p.id === id) || null
}

function applyStartFromSelection() {
  // simply trigger a map re-render; findPlaceById will resolve
  renderMap()
}

function useMapCenterAsStart() {
  if (!kakaoMap.value) return
  const center = kakaoMap.value.getCenter()
  const lat = center.getLat(), lng = center.getLng()
  const temp = { id: `start_${Date.now()}`, name: '사용자 지정 출발지', lat, lng, address: '', image: '', typeId: 'start' }
  tempStartPlace.value = temp
  startPlaceId.value = temp.id
  renderMap()
}

// arrival controls
function closeArrivalAndContinue() {
  if (arrivalResolveRef.v) {
    arrivalResolveRef.v()
    arrivalResolveRef.v = null
  }
  arrivalShown.value = false
}

function closeArrivalSilently() {
  if (arrivalResolveRef.v) {
    arrivalResolveRef.v()
    arrivalResolveRef.v = null
  }
  arrivalShown.value = false
}

// --- Kakao map init & lifecycle ---
async function loadKakaoMapSdk() {
  const kakaoAppKey = import.meta.env.VITE_KAKAO_APP_KEY

  if (!kakaoAppKey) {
    loadError.value = 'VITE_KAKAO_APP_KEY가 설정되지 않았습니다.'
    return false
  }

  if (window.kakao?.maps?.LatLng) {
    return true
  }

  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.type = 'text/javascript'
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${kakaoAppKey}&libraries=services`
    script.async = false
    script.defer = false
    script.onload = () => {
      if (window.kakao?.maps?.load) {
        window.kakao.maps.load(() => resolve(true))
        return
      }
      resolve(true)
    }
    script.onerror = () => reject(new Error('카카오맵 SDK 로드 실패'))
    document.head.appendChild(script)
  })
}

function initKakaoMap() {
  if (!mapElement.value || !window.kakao?.maps?.LatLng) {
    return
  }

  const centerPlace = selectedPlaces.value[0] || travelCourseItems[0]
  if (!centerPlace) {
    return
  }

  kakaoMap.value = new window.kakao.maps.Map(mapElement.value, {
    center: new window.kakao.maps.LatLng(centerPlace.lat, centerPlace.lng),
    level: 7,
  })

  mapReady.value = true
  renderMap()
}

onMounted(async () => {
  try {
    await loadKakaoMapSdk()
    await nextTick()

    if (window.kakao?.maps?.load) {
      window.kakao.maps.load(() => {
        initKakaoMap()
      })
      return
    }

    initKakaoMap()
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : '카카오맵 로드 실패'
  }
})

watch(selectedPlaces, () => {
  renderMap()
})

onBeforeUnmount(() => {
  playbackToken += 1
  clearMap()
})
</script>

<style scoped>
.sim-layout {
  display: flex;
  gap: 20px;
  align-items: stretch;
  width: 100%;
  box-sizing: border-box;
}

.right-panel {
  width: 360px;
  display:flex;
  flex-direction:column;
  gap:12px;
}
.mini-map-panel {
  flex: 1 0 320px;
  min-height: 260px;
  border-radius:8px;
  overflow:hidden;
  border:1px solid rgba(15,23,42,0.06);
  background:#fff;
}
.kakao-map { width:100%; height:100%; min-height:260px; }

.info-panel {
  background:#fff;
  border-radius:8px;
  padding:12px;
  border:1px solid rgba(15,23,42,0.04);
}
.info-panel .route-summary p { margin:6px 0; color:#374151; }
.controls { display:flex; gap:8px; flex-wrap:wrap; margin-top:8px; }
.speed-label { align-self:center; color:#374151; margin-left:8px; }
.speed-select { padding:6px; border-radius:6px; }

.tab-content {
  display: block;
}

.ai-prompt-area {
  margin-bottom: 20px;
}

.input-group {
  display: flex;
  gap: 10px;
  margin-top: 10px;
}

.prompt-input {
  flex: 1;
  padding: 10px;
  border: 1px solid #ccc;
  border-radius: 4px;
}

.route-summary {
  padding: 12px;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  margin-bottom: 12px;
}

.route-summary p {
  margin: 4px 0;
  font-size: 0.95rem;
}

.route-list {
  list-style: none;
  padding: 0;
  line-height: 2;
  margin: 0 0 12px;
}

.route-list li {
  padding: 4px 8px;
  border-radius: 8px;
}

.route-list li.active {
  background: #dbeafe;
  color: #1d4ed8;
  font-weight: 700;
}

.route-actions {
  display: flex;
  gap: 8px;
  margin-top: 8px;
  flex-wrap: wrap;
}

.btn-primary {
  background-color: #0056b3;
  color: white;
  border: none;
  padding: 10px 15px;
  border-radius: 4px;
  cursor: pointer;
}

.btn-secondary {
  background-color: #6c757d;
  color: white;
  border: none;
  padding: 10px 15px;
  border-radius: 4px;
  cursor: pointer;
}

.btn-secondary.full {
  width: 100%;
  margin-top: 10px;
}

.simulation-box {
  margin-top: 14px;
  padding: 12px;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
}

.simulation-box h4 {
  margin: 0 0 8px;
}

.simulation-box ul {
  margin: 0;
  padding-left: 18px;
}

.simulation-box.empty {
  color: #6b7280;
}

.simulation-log {
  margin: 0;
  padding-left: 18px;
  line-height: 1.6;
}

.course-list-block {
  margin-top: 20px;
}

.course-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
}

.course-card {
  padding: 12px;
  border: 1px solid #dbe4f0;
  border-radius: 12px;
  background: #fff;
  cursor: pointer;
}

.course-card.active {
  border-color: #0056b3;
  background: #eff6ff;
}

.course-card p {
  margin: 6px 0 0;
  color: #6b7280;
  font-size: 0.9rem;
}

.status-text {
  margin: 0 0 14px;
  color: #4b5563;
}

.status-text.error {
  color: #b91c1c;
}

.arrival-modal img {
  border-radius: 6px;
}

.driving-scene {
  position: relative;
  flex: 1;
  min-width: 320px;
  min-height: 520px;
  overflow: hidden;
  border-radius: 12px;
}

.drive-canvas {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 520px;
  overflow: hidden;
  background: #8bd2f0;
}

.sky {
  position: absolute;
  inset: 0;
  z-index: 1;
  background: linear-gradient(#69c5ed 0%, #bdeaff 48%, #75b85a 49%, #4c8f3f 100%);
}

.mountains {
  position: absolute;
  right: -5%;
  bottom: 43%;
  left: -5%;
  height: 22%;
  z-index: 2;
  opacity: 0.7;
  background: #507e59;
  clip-path: polygon(0 100%, 0 72%, 12% 38%, 24% 76%, 38% 25%, 52% 74%, 68% 34%, 82% 72%, 93% 42%, 100% 68%, 100% 100%);
}

.horizon {
  position: absolute;
  right: 0;
  bottom: 42%;
  left: 0;
  height: 8%;
  z-index: 3;
  background: linear-gradient(transparent, rgba(255, 255, 255, 0.35));
}

.road {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: 58%;
  z-index: 5;
  pointer-events: none;
}

.road-surface {
  position: absolute;
  inset: 0;
  background: linear-gradient(#484b50, #24272b);
  clip-path: polygon(44% 0, 56% 0, 96% 100%, 4% 100%);
  box-shadow: inset 0 30px 80px rgba(0, 0, 0, 0.25);
}

.center-line {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  width: 8px;
  transform: translateX(-50%);
  background: repeating-linear-gradient(to bottom, #fff 0 24px, transparent 24px 52px);
  animation: dash-move var(--drive-speed) linear infinite paused;
}

.guard {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 7px;
  background: #f1f5f9;
  box-shadow: 0 0 0 3px #ef4444;
}

.guard-left {
  left: 24%;
  transform: rotate(12deg);
}

.guard-right {
  right: 24%;
  transform: rotate(-12deg);
}

.scenery {
  position: absolute;
  top: 30%;
  bottom: 0;
  width: 24%;
  z-index: 6;
  pointer-events: none;
}

.scenery-left { left: 2%; }
.scenery-right { right: 2%; }

.scenery-item {
  position: absolute;
  bottom: 42%;
  width: 24px;
  height: 54px;
  border-radius: 60% 60% 35% 35%;
  background: linear-gradient(90deg, #14532d, #22c55e, #14532d);
  box-shadow: 0 35px 0 -9px #725039;
  animation: scenery-approach calc(var(--drive-speed) * 2.5) linear infinite paused;
}

.scenery-item:nth-child(1) { left: 10%; animation-delay: -0.2s; }
.scenery-item:nth-child(2) { left: 70%; animation-delay: -0.7s; }
.scenery-item:nth-child(3) { left: 35%; animation-delay: -1.2s; }
.scenery-item:nth-child(4) { left: 82%; animation-delay: -1.7s; }
.scenery-item:nth-child(5) { left: 18%; animation-delay: -2.2s; }
.scenery-item:nth-child(6) { left: 58%; animation-delay: -2.7s; }
.scenery-item:nth-child(7) { left: 4%; animation-delay: -3.2s; }
.scenery-item:nth-child(8) { left: 90%; animation-delay: -3.7s; }

.vehicle-static {
  position: absolute;
  bottom: 82px;
  left: 50%;
  z-index: 10;
  transform: translateX(-50%);
  pointer-events: none;
}

.car-body {
  position: relative;
  width: 126px;
  height: 68px;
  border-radius: 28px 28px 14px 14px;
  background: linear-gradient(90deg, #0a4a86, #1676c3, #0a4a86);
  box-shadow: inset 0 -8px 0 #073763;
  animation: car-bob calc(var(--drive-speed) / 3) ease-in-out infinite paused;
}

.rear-glass {
  position: absolute;
  top: 8px;
  left: 24%;
  width: 52%;
  height: 22px;
  border-radius: 12px 12px 4px 4px;
  background: linear-gradient(#c9edff, #397899);
}

.rear-lights {
  position: absolute;
  bottom: 17px;
  width: 20px;
  height: 10px;
  border-radius: 4px;
  background: #ff3b30;
  box-shadow: 0 0 8px rgba(255, 59, 48, 0.8);
}

.rear-lights-left { left: 12px; }
.rear-lights-right { right: 12px; }

.bumper {
  position: absolute;
  right: 12px;
  bottom: 7px;
  left: 12px;
  height: 8px;
  border-radius: 5px;
  background: #072e4a;
}

.wheel {
  position: absolute;
  bottom: -9px;
  width: 23px;
  height: 24px;
  border-radius: 50%;
  background: #111827;
}

.wheel-left { left: 17px; }
.wheel-right { right: 17px; }

.car-shadow {
  position: absolute;
  bottom: -25px;
  left: 50%;
  width: 160px;
  height: 28px;
  transform: translateX(-50%);
  border-radius: 50%;
  background: radial-gradient(ellipse, rgba(0, 0, 0, 0.38), transparent 70%);
}

.drive-hud {
  position: absolute;
  z-index: 12;
  color: #fff;
}

.hud-top {
  top: 16px;
  right: 16px;
  left: 16px;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  text-shadow: 0 2px 6px rgba(0, 0, 0, 0.5);
}

.hud-left {
  display: grid;
  gap: 2px;
}

.hud-left span { font-size: 0.75rem; }
.hud-left strong { font-size: 1.15rem; }

.hud-right {
  display: flex;
  align-items: center;
  gap: 7px;
}

.status-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #94a3b8;
}

.status-dot.active {
  background: #22c55e;
  box-shadow: 0 0 9px #22c55e;
}

.hud-bottom {
  right: 12%;
  bottom: 14px;
  left: 12%;
  padding: 10px 12px;
  border-radius: 10px;
  background: rgba(15, 23, 42, 0.55);
  backdrop-filter: blur(5px);
}

.progress-meta {
  display: flex;
  justify-content: space-between;
  margin-bottom: 7px;
  font-size: 0.78rem;
}

.drive-progress {
  height: 8px;
  overflow: hidden;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.25);
}

.progress-inner {
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #34d399, #06b6d4);
  transition: width 300ms linear;
}

.drive-canvas.playing .center-line,
.drive-canvas.playing .scenery-item,
.drive-canvas.playing .car-body {
  animation-play-state: running;
}

@keyframes dash-move {
  to { background-position-y: 52px; }
}

@keyframes scenery-approach {
  0% { transform: translateY(-20%) scale(0.35); opacity: 0; }
  15% { opacity: 1; }
  100% { transform: translateY(380%) scale(2); opacity: 0; }
}

@keyframes car-bob {
  50% { transform: translateY(-3px) rotate(0.5deg); }
}

@media (max-width: 980px) {
  .sim-layout {
    flex-direction: column;
  }

  .right-panel {
    width: 100%;
  }

  .mini-map-panel {
    flex-basis: 280px;  
  }
}
</style>
