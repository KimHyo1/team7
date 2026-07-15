<template>
  <div class="weather-card">
    <div class="header">
      <div class="title">{{ weather.city }} {{ weather.country ? '(' + weather.country + ')' : '' }}</div>
      <img v-if="iconUrl" :src="iconUrl" alt="icon" class="icon" />
    </div>

    <div class="body">
      <div class="temp">{{ Math.round(weather.temp) }}°C</div>
      <div class="desc">{{ weather.weather }}</div>
      <div class="meta">
        <div>체감: {{ Math.round(weather.feels_like) }}°C</div>
        <div>습도: {{ weather.humidity }}%</div>
        <div>강수량: {{ weather.rain ?? 0 }} mm</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
const props = defineProps({ weather: { type: Object, required: true } })

const iconUrl = computed(() => props.weather?.icon ? `https://openweathermap.org/img/wn/${props.weather.icon}@2x.png` : '')
</script>

<style scoped>
.weather-card { background: #fff; border-radius: 16px; padding: 16px; box-shadow: 0 8px 20px rgba(12, 38, 63, 0.06); max-width: 360px; }
.header { display:flex; justify-content:space-between; align-items:center }
.title { font-weight:700; color:#16324f }
.icon { width:56px; height:56px }
.temp { font-size:36px; font-weight:800; color:#2563eb }
.desc { color:#475569; margin-bottom:8px }
.meta { display:flex; gap:12px; color:#334155; font-size:0.9rem }
</style>
