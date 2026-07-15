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

        <button class="btn-secondary full" @click="startSimulation">경로 안내 시작</button>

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

function applySampleRoute() {
  const sampleIds = travelCourseItems.slice(0, 3).map((place) => place.id)
  selectedIds.value = sampleIds
  currentIndex.value = 0
  renderMap()
}

function startSimulation() {
  currentIndex.value = 0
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
}

function renderMap() {
  if (!mapReady.value || !window.kakao?.maps?.LatLng || selectedPlaces.value.length === 0) {
    return
  }

  clearMap()

  const bounds = new window.kakao.maps.LatLngBounds()
  const path = selectedPlaces.value.map((place) => {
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
    return position
  })

  polyline.value = new window.kakao.maps.Polyline({
    map: kakaoMap.value,
    path,
    strokeWeight: 4,
    strokeColor: '#0056b3',
    strokeOpacity: 0.85,
    strokeStyle: 'solid',
  })

  kakaoMap.value.setBounds(bounds)
}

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