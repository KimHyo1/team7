<template>
  <div class="travel-sim-root">
    <header class="sim-header">
      <h2 class="title">구미 시뮬레이션 — 게임형 주행</h2>
      <div class="controls">
        <button class="btn primary" @click="startSimulation" :disabled="running">시작</button>
        <button class="btn" @click="pauseResume" v-if="started">{{ running ? '일시정지' : '재개' }}</button>
        <button class="btn" @click="resetSimulation" :disabled="!started">초기화</button>
        <select v-model.number="routeStopCount" class="select-count" title="경유지 수">
          <option :value="1">1스탑</option>
          <option :value="2">2스탑</option>
          <option :value="3">3스탑</option>
          <option :value="4">4스탑</option>
        </select>
      </div>
    </header>

    <main class="sim-main" :class="{ arriving: arrival }">
      <section class="road-view">
        <div class="parallax sky" aria-hidden="true"></div>
        <div class="parallax mountains" aria-hidden="true"></div>

        <!-- 차량 / 3인칭 표현 -->
        <div class="car-3rd" :style="{ transform: carShakeStyle }">
          <div class="car-body"></div>
        </div>
        <div class="car-shadow" aria-hidden="true"></div>

        <!-- HUD: 진행률/거리/다음 목적지 -->
        <div class="hud">
          <div class="hud-row top">
            <div class="next-info">
              <div class="label">다음 목적지</div>
              <div class="next-name">{{ currentTarget?.name || '없음' }}</div>
            </div>
            <div class="meter-info">
              <div class="progress-label">구간 진행률</div>
              <div class="progress-bar-wrapper" role="progressbar" :aria-valuenow="progressPercent" aria-valuemin="0" aria-valuemax="100">
                <div class="progress-bar"><div class="progress-fill" :style="{ width: progressPercent + '%' }"></div></div>
                <div class="progress-value">{{ progressPercent }}%</div>
              </div>
            </div>
          </div>

          <div class="hud-row bottom">
            <div class="distance">남은 거리: <strong>{{ formattedRemaining }}</strong></div>
            <div class="eta" v-if="eta">예상 남은 시간: {{ eta }}</div>
            <div class="segment">구간: {{ currentSegmentIndex + 1 }} / {{ routeStops.length }}</div>
          </div>
        </div>

        <!-- 접근 표지판 -->
        <transition name="slide-fade">
          <div v-if="approaching && !arrival" class="approach-sign">
            <div class="sign-inner">
              <div class="sign-icon">📍</div>
              <div class="sign-text">
                <div class="dest-name">{{ segmentDestination?.name }}</div>
                <div class="dest-sub">도착까지 {{ approachMeters }}m</div>
              </div>
            </div>
          </div>
        </transition>

        <!-- 접근 코멘트 -->
        <transition name="fade-scale">
          <div v-if="showApproachComment && !arrival" class="approach-comment">
            <p>{{ approachComment }}</p>
          </div>
        </transition>

        <!-- 목적지 사진 접근 연출 (우측 하단 카드처럼 등장) -->
        <transition name="photo-reveal">
          <div v-if="showPhoto && !arrival && segmentDestination?.photo" class="photo-reveal" :style="{ backgroundImage: `url(${segmentDestination.photo})` }" aria-hidden="true">
            <div class="photo-overlay">
              <div class="photo-title">{{ segmentDestination.name }}</div>
            </div>
          </div>
        </transition>

        <!-- 간단한 트랙 미니맵(좌측) -->
        <div class="mini-track" aria-hidden="true">
          <div class="track-line">
            <div v-for="(s, i) in routeStops" :key="i" class="track-stop" :class="{ active: i === currentSegmentIndex, passed: i < currentSegmentIndex }"></div>
            <div class="car-track-marker" :style="{ left: trackMarkerLeft + '%' }"></div>
          </div>
        </div>
      </section>
    </main>

    <!-- 최종 도착: 게임형 전체 도착 화면 -->
    <transition name="zoom-fade">
      <div v-if="arrival" class="arrival-overlay" role="dialog" aria-modal="true">
        <div class="arrival-card">
          <div class="confetti">
            <span v-for="n in 20" :key="n" class="confetti-piece" :style="confettiStyle(n)"></span>
          </div>

          <h1 class="arrival-title">여행 완료!</h1>
          <div class="arrival-sub">여정을 성공적으로 마쳤습니다</div>

          <div class="arrival-destination">
            <div class="arrival-photo" :style="{ backgroundImage: `url(${segmentDestination?.photo || defaultPhoto})` }"></div>
            <div class="arrival-info">
              <div class="arrival-name">{{ segmentDestination?.name }}</div>
              <div class="arrival-desc">{{ segmentDestination?.description || segmentDestination?.addr1 || '목적지 정보가 없습니다.' }}</div>
              <div class="arrival-meta">
                <div>총 구간: <strong>{{ routeStops.length }}</strong></div>
                <div>총 이동 거리(예상): <strong>{{ totalRouteMeters }} m</strong></div>
              </div>
            </div>
          </div>

          <div class="arrival-actions">
            <button class="btn primary" @click="onRestart">다시 플레이</button>
            <button class="btn" @click="onClose">닫기</button>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup>
import { ref, computed, onUnmounted } from 'vue'

/* 데이터 파일 모두 활용 (경로는 이 파일 위치 기준) */
import travelCourseJson from '../../data/구미_경북권_여행코스.json'
import attractionJson from '../../data/구미_경북권_관광지.json'
import sportsJson from '../../data/구미_경북권_레포츠.json'
import cultureJson from '../../data/구미_경북권_문화시설.json'
import shoppingJson from '../../data/구미_경북권_쇼핑.json'
import lodgingJson from '../../data/구미_경북권_숙박.json'
import foodJson from '../../data/구미_경북권_음식점.json'
import festivalJson from '../../data/구미_경북권_축제공연행사.json'

/* 반드시 포함해야 하는 상태 (사용자 요구) */
const segmentProgress = ref(0)
const segmentStart = ref(null)
const segmentDestination = ref(null)

/* 내부 시뮬 상태 */
const running = ref(false)
const started = ref(false)
const routeStops = ref([]) // 배열: 각 스톱은 { name, coords, photo, description, addr1 }
const currentSegmentIndex = ref(0)
const segmentLengthMeters = ref(1000)
const speedMetersPerSec = ref(8)
const rafId = ref(null)
let lastTs = 0

/* UI/UX 파라미터 */
const approachThresholdMeters = 250
const photoRevealThresholdMeters = 120
const commentThresholdMeters = 200
const defaultPhoto = 'https://images.unsplash.com/photo-1505765058003-8b0d3ec0b1f8?q=80&w=1400&auto=format&fit=crop&ixlib=rb-4.0.3&s=30d94cf3a8b2f82a1a3b2c6d2d3f7b9a'

/* 사용자 선택: 경유지 수 (UI 선택) */
const routeStopCount = ref(3)

/* 파생 값 */
const currentTarget = computed(() => routeStops.value[currentSegmentIndex.value] || null)
const progressPercent = computed(() => Math.min(100, Math.round(segmentProgress.value * 100)))
const remainingMeters = computed(() => Math.max(0, Math.round((1 - segmentProgress.value) * segmentLengthMeters.value)))
const formattedRemaining = computed(() => {
  const m = remainingMeters.value
  if (m >= 1000) return (m / 1000).toFixed(1) + ' km'
  return m + ' m'
})
const eta = computed(() => {
  if (!running.value) return null
  if (speedMetersPerSec.value <= 0) return null
  const secs = Math.ceil(remainingMeters.value / speedMetersPerSec.value)
  const mm = Math.floor(secs / 60)
  const ss = secs % 60
  return mm > 0 ? `${mm}분 ${ss}초` : `${ss}초`
})

const approaching = computed(() => remainingMeters.value <= approachThresholdMeters && !arrival.value)
const showPhoto = computed(() => remainingMeters.value <= photoRevealThresholdMeters && !arrival.value)
const showApproachComment = computed(() => remainingMeters.value <= commentThresholdMeters && !arrival.value)
const approachMeters = computed(() => remainingMeters.value)
const arrival = computed(() => currentSegmentIndex.value >= routeStops.value.length - 1 && segmentProgress.value >= 1)

/* 트랙 미니맵 위치 */
const trackMarkerLeft = computed(() => {
  const total = routeStops.value.length
  if (total <= 1) return 0
  const globalProgress = (currentSegmentIndex.value + segmentProgress.value) / (total - 1)
  return Math.round(globalProgress * 100)
})

/* 총 예상 거리(단순 합산) */
const totalRouteMeters = computed(() => {
  // 단순히 각 세그먼트 길이를 합산한 값(초기화 시 계산됨)
  return routeStops.value.reduce((sum, s) => sum + (s._segmentLen || 0), 0)
})

/* 차량 흔들림 연출 */
const carShakeStyle = computed(() => {
  if (!running.value) return 'translateY(0)'
  const small = Math.sin(Date.now() / 120) * 0.6
  return `translateY(${small}px)`
})

/* 유틸: 좌표 파싱 / Haversine 거리 계산 */
function parseCoord(v) {
  const n = parseFloat(v)
  return isFinite(n) ? n : null
}
function haversine(lat1, lon1, lat2, lon2) {
  if ([lat1,lon1,lat2,lon2].some(v => v == null)) return Infinity
  const toRad = d => d * Math.PI / 180
  const R = 6371000
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a = Math.sin(dLat/2)**2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon/2)**2
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

/* 데이터 풀을 합치고 유효한 구미 지역 항목만 필터 */
function buildPlacePool() {
  const lists = [
    travelCourseJson, attractionJson, sportsJson, cultureJson,
    shoppingJson, lodgingJson, foodJson, festivalJson
  ]
  const items = []
  for (const list of lists) {
    if (!list || !Array.isArray(list.items)) continue
    for (const it of list.items) {
      const lat = parseCoord(it.mapy)
      const lng = parseCoord(it.mapx)
      if (!lat || !lng) continue
      const name = it.title || it.name || '장소'
      const photo = it.firstimage || it.firstimage2 || null
      const addr1 = it.addr1 || ''
      // 필터: 구미 관련 텍스트 포함(주소 또는 제목)
      const isGumi = String(addr1).includes('구미') || String(name).includes('구미')
      if (!isGumi) continue
      items.push({
        id: it.contentid || `${name}-${lat}-${lng}`,
        name,
        coords: { lat, lng },
        photo,
        description: it.overview || it.description || '',
        addr1,
        raw: it
      })
    }
  }
  // 중복 좌표 제거(단순 key)
  const seen = new Map()
  const uniq = []
  for (const p of items) {
    const key = `${p.coords.lat.toFixed(6)}_${p.coords.lng.toFixed(6)}`
    if (!seen.has(key)) {
      seen.set(key, true)
      uniq.push(p)
    }
  }
  return uniq
}

/* 경로 생성: 시작은 여행코스의 첫 항목(가능하면), 아니면 관광지에서 시작 */
function generateRouteStops(count = 3) {
  const pool = buildPlacePool()
  if (!pool.length) {
    // 더미 좌표로 한 개 목적지 생성
    return [{
      name: '데모 출발',
      coords: { lat: 36.113, lng: 128.344 },
      photo: defaultPhoto,
      description: '데이터가 없어 기본 경로를 사용합니다.',
      addr1: ''
    }]
  }
  // 우선 여행코스에서 시작 시도
  const travelItems = (travelCourseJson.items || []).map(it => ({
    name: it.title || '여행코스',
    coords: { lat: parseCoord(it.mapy), lng: parseCoord(it.mapx) },
    photo: it.firstimage || it.firstimage2 || null,
    description: it.overview || '',
    addr1: it.addr1 || ''
  })).filter(it => it.coords.lat && it.coords.lng)
  const startCandidate = travelItems.length ? travelItems[0] : pool[0]

  // 목적지 후보는 pool에서 거리로 뽑기 (start와 충분히 다른 위치)
  const chosen = [ startCandidate ]
  const remainingPool = pool.filter(p => haversine(p.coords.lat, p.coords.lng, startCandidate.coords.lat, startCandidate.coords.lng) > 80)
  // 단순 랜덤/근접 혼합: 가까운 것 위주로 선택
  remainingPool.sort((a,b) => {
    const da = haversine(a.coords.lat, a.coords.lng, startCandidate.coords.lat, startCandidate.coords.lng)
    const db = haversine(b.coords.lat, b.coords.lng, startCandidate.coords.lat, startCandidate.coords.lng)
    return da - db
  })
  // 선택: 앞에서 count-1개 선택 (중복 회피)
  for (let i=0; i < Math.min(count - 1, remainingPool.length); i++) {
    const p = remainingPool[i]
    chosen.push({
      name: p.name,
      coords: p.coords,
      photo: p.photo || defaultPhoto,
      description: p.description,
      addr1: p.addr1
    })
  }
  // 보장: at least 1 stop
  return chosen
}

/* 세그먼트 길이 계산 및 내부 필드 채우기 */
function prepareRoute(count = 3) {
  const stops = generateRouteStops(count)
  // ensure each stop has required fields
  for (let i=0;i<stops.length;i++) {
    stops[i]._segmentLen = 0
  }
  // compute segment lengths between consecutive stops
  for (let i=0;i<stops.length - 1;i++) {
    const a = stops[i].coords
    const b = stops[i+1].coords
    const len = Math.max(120, Math.round(haversine(a.lat, a.lng, b.lat, b.lng)))
    stops[i+1]._segmentLen = len
  }
  // if first stop has no segmentLen, set to next len
  if (stops.length > 1 && !stops[0]._segmentLen) stops[0]._segmentLen = stops[1]._segmentLen
  return stops
}

/* 시뮬레이션 시작 */
function startSimulation() {
  if (running.value) return
  // generate routeStops based on user-selected count
  const stops = prepareRoute(routeStopCount.value || 3)
  routeStops.value = stops.map(s => ({
    name: s.name,
    coords: s.coords,
    photo: s.photo || defaultPhoto,
    description: s.description || '',
    addr1: s.addr1 || '',
    _segmentLen: s._segmentLen || 400
  }))
  // 초기 세그먼트: 출발지는 첫 요소, 목적지는 두번째 요소
  currentSegmentIndex.value = 0
  segmentStart.value = routeStops.value[0] ? { name: routeStops.value[0].name, coords: routeStops.value[0].coords } : null
  segmentDestination.value = routeStops.value[1] ? { name: routeStops.value[1].name, coords: routeStops.value[1].coords, photo: routeStops.value[1].photo, description: routeStops.value[1].description, addr1: routeStops.value[1].addr1 } : null
  // set length for current segment
  segmentLengthMeters.value = routeStops.value[1]? routeStops.value[1]._segmentLen : 300
  segmentProgress.value = 0
  // speed scaled by segment length to keep UX reasonable
  speedMetersPerSec.value = Math.min(18, Math.max(4, Math.round(segmentLengthMeters.value / 120)))
  started.value = true
  running.value = true
  lastTs = performance.now()
  rafId.value = requestAnimationFrame(step)
}

/* RAF 스텝: 진행률 증가 및 세그먼트 전환 처리 */
function step(ts) {
  if (!running.value) return
  const dt = (ts - lastTs) / 1000
  lastTs = ts
  const advance = speedMetersPerSec.value * dt
  const frac = advance / segmentLengthMeters.value
  segmentProgress.value = Math.min(1, segmentProgress.value + frac)

  // 도착 처리
  if (segmentProgress.value >= 1) {
    // 만약 마지막 세그먼트라면 arrival 오버레이 표시 유지(Computed handles)
    if (currentSegmentIndex.value >= routeStops.value.length - 2) {
      // 마지막 목적지에 도착
      // ensure segmentDestination reflects last
      segmentProgress.value = 1
      running.value = false
      if (rafId.value) cancelAnimationFrame(rafId.value)
      rafId.value = null
      return
    }
    // 다음 세그먼트로 이동
    currentSegmentIndex.value += 1
    // shift start/destination
    segmentStart.value = {
      name: routeStops.value[currentSegmentIndex.value].name,
      coords: routeStops.value[currentSegmentIndex.value].coords
    }
    const nextIdx = currentSegmentIndex.value + 1
    segmentDestination.value = {
      name: routeStops.value[nextIdx].name,
      coords: routeStops.value[nextIdx].coords,
      photo: routeStops.value[nextIdx].photo,
      description: routeStops.value[nextIdx].description,
      addr1: routeStops.value[nextIdx].addr1
    }
    // update segment length and reset progress
    segmentLengthMeters.value = routeStops.value[nextIdx]._segmentLen || Math.max(120, Math.round(haversine(segmentStart.value.coords.lat, segmentStart.value.coords.lng, segmentDestination.value.coords.lat, segmentDestination.value.coords.lng)))
    segmentProgress.value = 0
    // adjust speed slightly
    speedMetersPerSec.value = Math.min(18, Math.max(4, Math.round(segmentLengthMeters.value / 120)))
  } else {
    rafId.value = requestAnimationFrame(step)
  }
}

/* Pause/Resume */
function pauseResume() {
  if (!started.value) return
  if (running.value) {
    running.value = false
    if (rafId.value) cancelAnimationFrame(rafId.value)
    rafId.value = null
  } else {
    running.value = true
    lastTs = performance.now()
    rafId.value = requestAnimationFrame(step)
  }
}

/* Reset & Restart */
function resetSimulation() {
  running.value = false
  started.value = false
  routeStops.value = []
  currentSegmentIndex.value = 0
  segmentProgress.value = 0
  segmentStart.value = null
  segmentDestination.value = null
  segmentLengthMeters.value = 1000
  speedMetersPerSec.value = 8
  if (rafId.value) cancelAnimationFrame(rafId.value)
  rafId.value = null
  lastTs = 0
}
function onRestart() {
  resetSimulation()
  setTimeout(() => startSimulation(), 200)
}
function onClose() {
  // 단순히 리셋
  resetSimulation()
}

/* 접근 코멘트 */
const approachComment = computed(() => {
  const r = remainingMeters.value
  if (r > 150) return '목적지에 점점 접근하고 있습니다. 경치 감상하세요.'
  if (r > 80) return '조금만 더 가면 도착합니다 — 준비하세요.'
  if (r > 20) return '거의 도착입니다. 속도를 줄이세요.'
  return '도착 직전입니다!'
})

/* confetti 스타일 (도착 연출용) */
function confettiStyle(i) {
  const left = (i * 13) % 100
  const delay = (i % 7) * 0.06
  const colors = ['#FF6B6B','#FFD93D','#6BCB77','#4D96FF','#9D4EDD','#FF8A65']
  const bg = colors[i % colors.length]
  return {
    left: `${left}%`,
    backgroundColor: bg,
    animationDelay: `${delay}s`
  }
}

/* 트랙 표시용 보조 */
const trackMarkerLeftComputed = trackMarkerLeft // alias for template usage

/* 보정: onUnmounted cleanup */
onUnmounted(() => {
  if (rafId.value) cancelAnimationFrame(rafId.value)
})
</script>

<style scoped>
/* 전체 레이아웃 */
.travel-sim-root {
  font-family: "Noto Sans KR", system-ui, -apple-system, "Segoe UI", Roboto, Arial;
  color: #0b1220;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px;
  height: 100%;
  box-sizing: border-box;
}

/* 헤더 */
.sim-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}
.title { margin: 0; font-size: 1.15rem; font-weight: 900; }
.controls { display:flex; gap:8px; align-items:center; }
.select-count { padding:6px 8px; border-radius:8px; border:1px solid rgba(11,18,32,0.08); }

/* 버튼 */
.btn {
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid rgba(11,18,32,0.08);
  background: #fff;
  color: #0f172a;
  cursor: pointer;
  font-weight: 700;
}
.btn.primary {
  background: linear-gradient(90deg,#4f46e5,#06b6d4);
  color: #fff;
  border: none;
  box-shadow: 0 8px 26px rgba(79,70,229,0.12);
}

/* 메인 뷰 */
.sim-main { flex:1; display:flex; align-items:stretch; gap:12px; }
.road-view {
  position: relative;
  flex: 1;
  border-radius: 12px;
  overflow: hidden;
  min-height: 420px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(180deg,#9EE7FF 0%, #7BCBF0 60%, #E6F9FF 100%);
}

/* 파라랙스 요소(데코) */
.parallax.sky { position:absolute; inset:0; background: linear-gradient(180deg,#bde7ff,#88d5f5); z-index:0; }
.parallax.mountains { position:absolute; bottom:0; left:0; right:0; height:160px; background: linear-gradient(180deg, rgba(0,0,0,0.04), transparent); z-index:1; }

/* 차량 실루엣 */
.car-3rd {
  position: absolute;
  bottom: 52px;
  width: 160px;
  height: 76px;
  display:flex;
  align-items:center;
  justify-content:center;
  z-index:6;
}
.car-body {
  width: 130px;
  height: 56px;
  background: linear-gradient(180deg,#111827,#0b1220);
  border-radius: 12px;
  box-shadow: 0 10px 30px rgba(2,6,23,0.3);
}
.car-shadow {
  position: absolute;
  bottom: 42px;
  width: 300px;
  height: 28px;
  border-radius:50%;
  background: radial-gradient(ellipse at center, rgba(0,0,0,0.25), rgba(0,0,0,0.05));
  filter: blur(10px);
  z-index:5;
}

/* HUD */
.hud { position:absolute; top:18px; left:18px; right:18px; z-index:8; display:flex; flex-direction:column; gap:10px; }
.hud-row { display:flex; justify-content:space-between; align-items:center; gap:12px; background: rgba(255,255,255,0.5); padding:10px; border-radius:10px; backdrop-filter: blur(6px); box-shadow: 0 8px 20px rgba(2,6,23,0.08); }
.hud-row.top { align-items:flex-start; }
.next-info .label { font-size:0.82rem; color:#1f2937; font-weight:700; }
.next-name { font-size:1rem; font-weight:900; margin-top:4px; color:#071022; }
.meter-info { display:flex; align-items:center; gap:12px; flex:1; }
.progress-label { font-weight:800; color:#0f172a; min-width:90px; }
.progress-bar-wrapper { display:flex; gap:10px; align-items:center; flex:1; }
.progress-bar { flex:1; height:12px; background: rgba(255,255,255,0.35); border-radius:999px; overflow:hidden; box-shadow: inset 0 1px 0 rgba(255,255,255,0.18); }
.progress-fill { height:100%; background: linear-gradient(90deg,#10b981,#06b6d4); transition: width 0.12s linear; }
.progress-value { min-width:56px; text-align:right; font-weight:800; color:#05264a; }
.hud-row.bottom { font-weight:700; color:#083344; justify-content:flex-start; gap:18px; }

/* 접근 표지판 */
.approach-sign {
  position:absolute; right:24px; top:100px; width:280px; border-radius:12px;
  background: linear-gradient(180deg,#ffffffee,#ffffffcc); padding:12px; z-index:9; box-shadow:0 12px 30px rgba(2,6,23,0.14); backdrop-filter: blur(6px);
}
.sign-inner { display:flex; gap:10px; align-items:center; }
.sign-icon { width:46px; height:46px; border-radius:10px; display:grid; place-items:center; font-size:20px; background:linear-gradient(180deg,#ff7a7a,#ff5252); color:white; }
.sign-text .dest-name { font-weight:900; color:#071022; }
.dest-sub { font-size:0.86rem; color:#334155; }

/* 접근 코멘트 */
.approach-comment { position:absolute; left:24px; top:160px; background: rgba(0,0,0,0.7); color:white; padding:10px 14px; border-radius:10px; z-index:9; max-width:340px; font-weight:700; }

/* 사진 리빌 */
.photo-reveal { position:absolute; right:8%; bottom:12%; width:360px; height:240px; border-radius:12px; background-size:cover; background-position:center; box-shadow:0 18px 48px rgba(2,6,23,0.34); transform: rotate(-6deg); z-index:7; border:6px solid rgba(255,255,255,0.9); overflow:hidden; }
.photo-overlay { width:100%; height:100%; display:flex; align-items:flex-end; background: linear-gradient(transparent, rgba(0,0,0,0.28)); padding:12px; box-sizing:border-box; color:#fff; }
.photo-title { font-weight:900; text-shadow:0 3px 10px rgba(0,0,0,0.35); }

/* 미니 트랙 */
.mini-track { position:absolute; left:18px; bottom:18px; width:220px; height:44px; z-index:9; display:flex; align-items:center; }
.track-line { position:relative; width:100%; height:6px; background:rgba(255,255,255,0.55); border-radius:6px; box-shadow:inset 0 1px 0 rgba(255,255,255,0.3); }
.track-stop { position:absolute; top:-6px; width:12px; height:12px; border-radius:50%; background:#94a3b8; transform:translateX(-50%); }
.track-stop.active { background: #06b6d4; box-shadow:0 6px 18px rgba(6,182,212,0.14); }
.track-stop.passed { background: #10b981; }
.track-stop:nth-child(1) { left:0%; }
.track-stop:nth-child(2) { left:33%; }
.track-stop:nth-child(3) { left:66%; }
.track-stop:nth-child(4) { left:100%; }
.car-track-marker { position:absolute; top:-10px; width:18px; height:18px; border-radius:50%; background:linear-gradient(90deg,#4f46e5,#06b6d4); transform:translateX(-50%); box-shadow:0 8px 20px rgba(79,70,229,0.18); transition:left 220ms linear; }

/* 도착 오버레이 (게임형) */
.arrival-overlay { position:fixed; inset:0; display:grid; place-items:center; z-index:80; background: radial-gradient(ellipse at center, rgba(2,6,23,0.3), rgba(2,6,23,0.6)); }
.arrival-card { width:min(920px, 94%); background: linear-gradient(180deg,#fff,#f4f7ff); border-radius:16px; padding:28px; box-shadow:0 30px 80px rgba(2,6,23,0.45); text-align:center; position:relative; overflow:hidden; }
.arrival-title { font-size:2.6rem; margin:0; font-weight:900; color:#071022; }
.arrival-sub { margin-top:8px; color:#334155; font-weight:700; }
.arrival-destination { display:flex; gap:20px; margin-top:18px; align-items:center; justify-content:center; }
.arrival-photo { width:320px; height:200px; border-radius:12px; background-size:cover; background-position:center; box-shadow:0 12px 36px rgba(2,6,23,0.18); border:6px solid rgba(255,255,255,0.9); }
.arrival-info { max-width:420px; text-align:left; }
.arrival-name { font-weight:900; font-size:1.2rem; color:#08101a; }
.arrival-desc { margin-top:8px; color:#334155; font-weight:700; }
.arrival-meta { margin-top:12px; color:#334155; font-weight:700; display:flex; gap:12px; }
.arrival-actions { margin-top:20px; display:flex; gap:12px; justify-content:center; }

/* confetti */
.confetti { position:absolute; inset:0; pointer-events:none; overflow:hidden; }
.confetti-piece { position:absolute; top:-8%; width:12px; height:18px; border-radius:3px; opacity:0.95; transform:rotate(10deg); animation: confetti-fall 2.8s ease-in forwards; }
@keyframes confetti-fall { 0% { transform: translateY(-8vh) rotate(0deg) scale(1); opacity:1 } 80% { opacity:1 } 100% { transform: translateY(110vh) rotate(360deg) scale(0.9); opacity:0.95 } }

/* 전환/애니메이션 클래스 */
.slide-fade-enter-active, .slide-fade-leave-active { transition: all 260ms cubic-bezier(.2,.8,.2,1); }
.fade-scale-enter-active, .fade-scale-leave-active { transition: all 260ms cubic-bezier(.2,.8,.2,1); }
.photo-reveal-enter-active { transition: transform 480ms, opacity 480ms; }
.zoom-fade-enter-active, .zoom-fade-leave-active { transition: all 360ms cubic-bezier(.2,.8,.2,1); }

/* 반응형 */
@media (max-width: 760px) {
  .photo-reveal { display:none; }
  .arrival-destination { flex-direction:column; gap:14px; }
  .arrival-photo { width:280px; height:160px; }
  .mini-track { display:none; }
}
</style>