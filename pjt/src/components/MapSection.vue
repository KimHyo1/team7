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

    <div class="map-layout">
      <div class="map-placeholder">
        <div ref="mapElement" class="kakao-map"></div>
      </div>

      <div class="route-sidebar">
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

        <div class="route-actions">
          <button class="btn-secondary" @click="prevStep">이전</button>
          <button class="btn-secondary" @click="nextStep">다음</button>
        </div>

        <!-- Play/Pause / Speed controls -->
        <div class="route-actions" style="margin-top:10px; align-items:center;">
          <button class="btn-secondary" @click="togglePlay">
            {{ isPlaying ? '일시정지' : '재생' }}
          </button>
          <label style="color:#fff; margin-left:8px;">속도</label>
          <select v-model="speed" style="padding:6px; margin-left:6px; border-radius:4px;">
            <option :value="0.5">0.5x</option>
            <option :value="1">1x</option>
            <option :value="2">2x</option>
          </select>
          <button class="btn-secondary" @click="stopPlay" style="margin-left:8px;">정지</button>
        </div>

        <div class="route-actions" style="margin-top:8px;">
          <button class="btn-secondary" @click="startSimulation">시뮬레이션 시작</button>
          <button class="btn-secondary" @click="advanceSimulation">다음 단계</button>
        </div>

        <button class="btn-secondary full" @click="resetSimulation">시뮬레이션 초기화</button>

        <div class="simulation-box" v-if="currentPlace">
          <h4>현재 단계</h4>
          <p>{{ currentPlace.order }}. {{ currentPlace.name }}</p>
          <ul>
            <li>주소: {{ currentPlace.address || '주소 없음' }}</li>
            <li>좌표: {{ currentPlace.lng }}, {{ currentPlace.lat }}</li>
            <li>이미지: {{ currentPlace.image ? '있음' : '없음' }}</li>
            <li>타입: {{ currentPlace.typeId }}</li>
          </ul>
        </div>

        <div class="simulation-box" v-if="simulationLog.length > 0">
          <h4>여행 로그</h4>
          <ul class="simulation-log">
            <li v-for="(entry, index) in simulationLog" :key="index">
              {{ entry }}
            </li>
          </ul>
        </div>

        <div class="simulation-box empty" v-else>
          선택된 경로가 없습니다.
        </div>
      </div>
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
  </section>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import travelCourseJson from '../data/구미_경북권_여행코스.json'
import attractionJson from '../data/구미_경북권_관광지.json'
import festivalJson from '../data/구미_경북권_축제공연행사.json'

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

// scale: how many milliseconds per simulated minute (adjust for demo speed)
const SIM_MS_PER_MIN = 800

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
  return `${Math.min(selectedPlaces.value.length, currentIndex.value + 1)}/${selectedPlaces.value.length}`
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

  if (!mapReady.value || !window.kakao?.maps?.LatLng || selectedPlaces.value.length === 0) {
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

  // 각 구간에 대해 Kakao route 호출 (캐시 사용)하여 전체 경로 좌표 합치기
  const combinedPoints = []

  for (let i = 0; i < selectedPlaces.value.length - 1; i++) {
    // 중간에 렌더 요청이 새로 들어오면 중단
    if (myToken !== lastRenderToken) return

    const origin = selectedPlaces.value[i]
    const dest = selectedPlaces.value[i + 1]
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
function setMarkerPosition(marker, lat, lng) {
  if (!marker || !marker.setPosition) return
  marker.setPosition(new window.kakao.maps.LatLng(lat, lng))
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

// points: [{lat,lng},...], totalDurationMs: 전체 구간 소요(밀리초)
async function animateAlongPoints(points, totalDurationMs) {
  if (!points || points.length < 2) return

  // ensure marker exists
  if (!movingMarker.value) {
  // SVG 아이콘을 data URL로 만들어 사용 (색상/크기 자유 조절 가능)
  const vehicleSvg = `
  <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24">
    <path fill="#0056b3" d="M3 11.5L5 7h14l2 4.5V18a1 1 0 0 1-1 1h-1.5a1.5 1.5 0 0 1-3 0h-5a1.5 1.5 0 0 1-3 0H4a1 1 0 0 1-1-1v-6.5zM6.5 16a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm11 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2z"/>
  </svg>`
  const iconUrl = 'data:image/svg+xml;utf8,' + encodeURIComponent(vehicleSvg)

  const imageSize = new window.kakao.maps.Size(40, 40) // 아이콘 크기
  const imageOptions = { offset: new window.kakao.maps.Point(20, 20) } // 중심 정렬
  const markerImage = new window.kakao.maps.MarkerImage(
  '/assets/round-icons-eyZSmQx9wwY-unsplash.png',
  new window.kakao.maps.Size(40, 40),
  { offset: new window.kakao.maps.Point(20, 20) }
)

  movingMarker.value = new window.kakao.maps.Marker({
    map: kakaoMap.value,
    position: new window.kakao.maps.LatLng(points[0].lat, points[0].lng),
    image: markerImage,
    clickable: false,
  })
}

  // compute cumulative distances
  const segLens = []
  let totalLen = 0
  for (let i = 0; i < points.length - 1; i++) {
    const l = distanceBetween(points[i], points[i + 1])
    segLens.push(l)
    totalLen += l
  }
  if (totalLen === 0) {
    setMarkerPosition(movingMarker.value, points[0].lat, points[0].lng)
    return
  }

  const cumLens = [0]
  for (let i = 0; i < segLens.length; i++) cumLens.push(cumLens[i] + segLens[i])

  // helpers to get interpolated position at distance d along path
  function positionAtDistance(d) {
    // clamp
    if (d <= 0) return points[0]
    if (d >= totalLen) return points[points.length - 1]

    // find segment
    let idx = 0
    while (idx < segLens.length && cumLens[idx + 1] < d) idx++
    const segStart = points[idx]
    const segEnd = points[idx + 1]
    const segStartDist = cumLens[idx]
    const segLen = segLens[idx]
    const t = segLen === 0 ? 0 : (d - segStartDist) / segLen
    return {
      lat: lerp(segStart.lat, segEnd.lat, t),
      lng: lerp(segStart.lng, segEnd.lng, t),
    }
  }

  // animation using requestAnimationFrame with elapsed time tracking
  return new Promise((resolve) => {
    let startTime = null
    let pausedTime = 0
    let rafId = null

    function frame(now) {
      if (!startTime) startTime = now
      // handle pause
      if (!isPlaying.value) {
        pausedTime = now
        pauseResolveRef.v = () => {
          // adjust startTime to account for paused duration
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
      // optional easing (smooth start/stop) -- uncomment if desired
      // const easeT = t * (2 - t) // simple easeOut
      const easeT = t
      const distAlong = easeT * totalLen
      const pos = positionAtDistance(distAlong)
      setMarkerPosition(movingMarker.value, pos.lat, pos.lng)

      // optional: center map smoothly on marker
      // kakaoMap.value.setCenter(new window.kakao.maps.LatLng(pos.lat, pos.lng))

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

// Orchestrator: sequentially move between selected places
async function playRouteSequence() {
  if (selectedPlaces.value.length <= 1) return
  isPlaying.value = true

  // build full combined path from cache or fetch synchronously
  const fullPath = []
  for (let i = 0; i < selectedPlaces.value.length - 1; i++) {
    const origin = selectedPlaces.value[i]
    const dest = selectedPlaces.value[i + 1]
    const key = `${origin.id}_${dest.id}`
    let seg = routeCache.get(key)
    if (!seg) {
      const fetched = await fetchKakaoRoute(origin, dest)
      seg = (fetched && fetched.length) ? fetched : [{ lat: origin.lat, lng: origin.lng }, { lat: dest.lat, lng: dest.lng }]
      routeCache.set(key, seg)
    }
    // append de-duplicated
    for (const p of seg) {
      const last = fullPath[fullPath.length - 1]
      if (!last || last.lat !== p.lat || last.lng !== p.lng) fullPath.push(p)
    }
  }

  // compute estimated totalDuration from each dest.travelTime (sum) and apply speed
  let totalMinutes = 0
  for (let i = 1; i < selectedPlaces.value.length; i++) totalMinutes += selectedPlaces.value[i].travelTime
  let totalMs = totalMinutes * SIM_MS_PER_MIN
  if (speed.value && speed.value > 0) totalMs = totalMs / speed.value

  // animate along full path (smooth)
  await animateAlongPoints(fullPath, totalMs)

  // on complete: mark arrivals per place (approx by finding nearest indices)
  // simple approach: step through places, simulate arrival logs
  for (let i = currentIndex.value + 1; i < selectedPlaces.value.length; i++) {
    const dest = selectedPlaces.value[i]
    remainingBudget.value -= dest.cost
    simulationLog.value.push(`${dest.time}: ${dest.name} 도착, ${dest.cost.toLocaleString()}원 사용`)
    currentIndex.value = i
    // optional small wait between arrivals
    await new Promise((r) => setTimeout(r, 300))
  }

  currentPhase.value = '완료'
  simulationLog.value.push('오늘의 여행이 종료되었습니다.')
  isPlaying.value = false
}

// UI control functions
function togglePlay() {
  if (!isSimulating.value) {
    startSimulation()
  }

  if (!isPlaying.value) {
    // resume or start play
    if (pauseResolveRef.v) {
      // resume paused animation
      isPlaying.value = true
      const resume = pauseResolveRef.v
      pauseResolveRef.v = null
      resume()
    } else {
      // start fresh playback sequence
      playRouteSequence()
    }
  } else {
    // pause
    isPlaying.value = false
  }
}

function stopPlay() {
  isPlaying.value = false
  // clear any pending pause resolver to ensure full stop
  if (pauseResolveRef.v) {
    pauseResolveRef.v()
    pauseResolveRef.v = null
  }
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

watch(currentIndex, () => {
  renderMap()
})

onBeforeUnmount(() => {
  clearMap()
})
</script>

<style scoped>
/* (기존 스타일 유지) */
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

.map-layout {
  display: flex;
  gap: 20px;
  min-height: 500px;
}

.map-placeholder {
  flex: 2;
  background-color: #e9ecef;
  border-radius: 8px;
  color: #6c757d;
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.kakao-map {
  width: 100%;
  height: 100%;
  min-height: 420px;
  border-radius: 8px;
}

.route-sidebar {
  flex: 1;
  background-color: #f8f9fa;
  padding: 15px;
  border-radius: 8px;
  border: 1px solid #dee2e6;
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

.board-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 15px;
}

.board-table {
  width: 100%;
  border-collapse: collapse;
  text-align: center;
}

.board-table th,
.board-table td {
  padding: 12px;
  border-bottom: 1px solid #dee2e6;
}

.board-table th {
  background-color: #f1f3f5;
}

.pagination {
  text-align: center;
  margin-top: 20px;
}

.pagination span {
  margin: 0 5px;
  cursor: pointer;
}

.pagination .active {
  font-weight: bold;
  color: #0056b3;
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
</style>