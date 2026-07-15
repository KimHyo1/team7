<template>
  <div class="travel-score">
    <div class="score-row">
      <div class="score">{{ scoreData.score }}</div>
      <div class="grade">{{ scoreData.grade }}</div>
    </div>
    <div class="message">{{ scoreData.message }}</div>
    <div class="stars">{{ stars }}</div>
    <img v-if="characterSrc" :src="characterSrc" class="character" />
  </div>
</template>

<script setup>
import { computed } from 'vue'
const props = defineProps({ scoreData: { type: Object, required: true } })

const stars = computed(() => '★'.repeat(Math.round(props.scoreData.score / 20)))

const characterSrc = computed(() => {
  // resolve asset URLs via import.meta.url so Vite can handle them
  try {
    if (props.scoreData.grade === '좋음') return new URL('../assets/sunny.svg', import.meta.url).href
    if (props.scoreData.grade === '보통') return new URL('../assets/cloudy.svg', import.meta.url).href
    return new URL('../assets/rainy.svg', import.meta.url).href
  } catch (e) {
    return ''
  }
})
</script>

<style scoped>
.travel-score { background:#fff; border-radius:16px; padding:16px; box-shadow:0 8px 20px rgba(12,38,63,0.06); max-width:360px }
.score-row { display:flex; gap:12px; align-items:center }
.score { font-size:32px; font-weight:800; color:#0f766e }
.grade { font-weight:700; color:#334155 }
.message { margin-top:8px; color:#475569 }
.stars { margin-top:6px; color:#f59e0b }
.character { width:80px; margin-top:12px }
</style>
