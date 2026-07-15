<template>
  <div class="weather-page">
    <header class="page-header">
      <h1>오늘 어디 갈까? 🌿</h1>
      <p class="subtitle">날씨를 확인하고 여행하기 좋은 날을 찾아보세요</p>
      <button class="btn-secondary close-btn" @click="$emit('close')">커뮤니티로 돌아가기</button>
    </header>

    <section class="search-area">
      <WeatherSearch @search="handleSearch" />
    </section>

    <section class="cards-area">
      <div v-if="loading" class="state-msg">날씨 정보를 가져오는 중입니다 ☁️</div>
      <div v-else-if="error" class="state-msg">{{ error }}</div>
      <div v-else-if="!weather" class="state-msg">지역을 검색해 주세요.</div>
      <div v-else class="cards">
        <WeatherCard :weather="weather" />
        <TravelScore :scoreData="scoreData" />
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import WeatherSearch from './WeatherSearch.vue'
import WeatherCard from './WeatherCard.vue'
import TravelScore from './TravelScore.vue'
import { fetchCurrentWeather } from '../services/weather'
import { calculateTravelScore } from '../utils/travelScore'

const props = defineProps([])
const emit = defineEmits(['close'])

const loading = ref(false)
const error = ref('')
const weather = ref(null)
const scoreData = ref(null)

async function handleSearch(location) {
  error.value = ''
  weather.value = null
  scoreData.value = null
  const key = import.meta.env.VITE_WEATHER_API_KEY
  if (!key) { error.value = 'API 키가 설정되지 않았습니다.'; return }
  loading.value = true
  try {
    const data = await fetchCurrentWeather(location, key)
    if (!data || !data.city) { error.value = '지역 정보를 찾을 수 없습니다.'; return }
    weather.value = data
    scoreData.value = calculateTravelScore({ temp: data.temp, weather: data.weather, rain: data.rain })
  } catch (err) {
    console.error(err)
    error.value = err?.message || '날씨 정보를 불러오지 못했습니다.'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.weather-page { padding: 24px; max-width: 1100px; margin: 0 auto }
.page-header { display:flex; align-items:center; gap:16px; justify-content:space-between }
.page-header h1 { margin:0; font-size:1.6rem }
.subtitle { margin:0; color:#475569 }
.close-btn { margin-left:12px }
.search-area { margin:18px 0 }
.cards-area { display:flex; gap:18px; flex-wrap:wrap }
.state-msg { padding:18px; background:#fff; border-radius:12px; box-shadow:0 8px 20px rgba(12,38,63,0.06) }
.cards { display:flex; gap:18px; align-items:flex-start }

@media (max-width:900px) {
  .cards { flex-direction:column }
}
</style>
