<template>
  <div class="app-container">
    <header class="header">
      <div class="logo">
        <h1>📍 Gumi LocalHub</h1>
        <p>AI 맞춤형 구미 여행 & 정보 공유</p>
      </div>
      <div class="weather-widget">
        <span>🌤️ 구미시 날씨: 맑음 25°C (예보 연동 예정)</span>
      </div>
    </header>

    <nav class="nav-tabs">
      <button :class="{ active: currentTab === 'map' }" @click="currentTab = 'map'">
        🗺️ AI 여행 코스 & 지도
      </button>
      <button :class="{ active: currentTab === 'community' }" @click="currentTab = 'community'">
        💬 구미 커뮤니티
      </button>
    </nav>

    <main class="main-content">
      <MapSection v-show="currentTab === 'map'" />
      <CommunityBoard v-show="currentTab === 'community'" />
    </main>

    <ChatbotWidget />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import MapSection from './components/MapSection.vue'
import CommunityBoard from './components/CommunityBoard.vue'
import ChatbotWidget from './components/ChatbotWidget.vue'

const currentTab = ref('map')
</script>

<style scoped>
.app-container {
  max-width: 1200px;
  margin: 0 auto;
  font-family: 'Pretendard', sans-serif;
  color: #333;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  background-color: #f8f9fa;
  border-bottom: 2px solid #e9ecef;
}

.header h1 {
  margin: 0;
  font-size: 1.5rem;
  color: #2c3e50;
}

.header p {
  margin: 5px 0 0;
  font-size: 0.9rem;
  color: #6c757d;
}

.weather-widget {
  font-weight: bold;
  color: #0056b3;
}

.nav-tabs {
  display: flex;
  gap: 10px;
  padding: 20px 20px 0;
}

.nav-tabs button {
  padding: 10px 20px;
  border: 1px solid #dee2e6;
  border-bottom: none;
  background-color: #f8f9fa;
  cursor: pointer;
  border-radius: 8px 8px 0 0;
  font-weight: bold;
}

.nav-tabs button.active {
  background-color: #fff;
  border-top: 3px solid #0056b3;
}

.main-content {
  padding: 20px;
  border: 1px solid #dee2e6;
  border-top: none;
  min-height: 600px;
}
</style>