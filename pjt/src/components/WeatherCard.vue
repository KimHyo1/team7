<template>
  <div v-if="hasData" class="weather-card">
    <div class="header">
      <div class="title">{{ displayCity }}</div>
      <img v-if="iconUrl" :src="iconUrl" alt="icon" class="icon" />
    </div>

    <div class="body">
      <div class="temp">{{ safeTemp !== null ? safeTemp + '°C' : '--' }}</div>
      <div class="desc">{{ displayDesc }}</div>
      <div class="meta">
        <div>체감: {{ safeFeels !== null ? safeFeels + '°C' : '--' }}</div>
        <div>습도: {{ safeHumidity !== null ? safeHumidity + '%' : '--' }}</div>
        <div>강수량: {{ safeRain }} mm</div>
      </div>
    </div>
  </div>

  <div v-else class="weather-card placeholder">
    <div class="header">
      <div class="title">날씨 정보 없음</div>
    </div>
    <div class="body">
      <div class="temp">--</div>
      <div class="desc">정보를 불러오는 중이거나 데이터가 없습니다.</div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  weather: {
    type: Object,
    required: false,
    default: () => ({}),
  },
})

const w = props.weather || {}

const safeTemp = computed(() =>
  typeof w.temp === 'number' && Number.isFinite(w.temp) ? Math.round(w.temp) : null
)
const safeFeels = computed(() =>
  typeof w.feels_like === 'number' && Number.isFinite(w.feels_like) ? Math.round(w.feels_like) : null
)
const safeHumidity = computed(() =>
  typeof w.humidity === 'number' && Number.isFinite(w.humidity) ? w.humidity : null
)
const safeRain = computed(() => {
  const r = w.rain ?? 0
  return typeof r === 'number' && Number.isFinite(r) ? r : 0
})

const displayCity = computed(() => {
  if (w.city && String(w.city).trim()) return `${w.city}${w.country ? ' (' + w.country + ')' : ''}`
  if (w.raw?.name) return `${w.raw.name}${w.raw?.sys?.country ? ' (' + w.raw.sys.country + ')' : ''}`
  return '알 수 없는 지역'
})

const displayDesc = computed(() =>
  w.weather || w.raw?.weather?.[0]?.description || '정보 없음'
)

const hasData = computed(() => {
  return (
    safeTemp.value !== null ||
    safeFeels.value !== null ||
    safeHumidity.value !== null ||
    (w.raw && (w.raw.name || w.raw.main))
  )
})

const iconUrl = computed(() =>
  w.icon ? `https://openweathermap.org/img/wn/${w.icon}@2x.png` : (w.raw?.weather?.[0]?.icon ? `https://openweathermap.org/img/wn/${w.raw.weather[0].icon}@2x.png` : '')
  
)

</script>

<style scoped>
.weather-card { background: #fff; border-radius: 16px; padding: 16px; box-shadow: 0 8px 20px rgba(12, 38, 63, 0.06); max-width: 360px; }
.header { display:flex; justify-content:space-between; align-items:center }
.title { font-weight:700; color:#16324f }
.icon { width:56px; height:56px }
.temp { font-size:36px; font-weight:800; color:#2563eb }
.desc { color:#475569; margin-bottom:8px }
.meta { display:flex; gap:12px; color:#334155; font-size:0.9rem }

.weather-card.placeholder { opacity: 0.9; background: linear-gradient(180deg,#fbfdff,#f7fbff); }
</style>