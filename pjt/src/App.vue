<template>
  <div class="app-container">
    <header class="header">
      <div class="logo">
        <h1>📍 Gumi LocalHub</h1>
        <p>AI 맞춤형 구미 여행 & 익명 정보 공유</p>
      </div>
      <div class="weather-widget" v-if="weather">
        <strong>{{ weather.summary }}</strong>
        <div>{{ weather.advice }}</div>
      </div>
    </header>

    <nav class="nav-tabs">
      <button :class="{ active: currentTab === 'map' }" @click="currentTab = 'map'">🗺️ AI 여행 코스 & 지도</button>
      <button :class="{ active: currentTab === 'community' }" @click="currentTab = 'community'">💬 구미 커뮤니티</button>
    </nav>

    <main class="main-content">
      <section v-if="currentTab === 'map'" class="tab-content">
        <div class="hero-panel">
          <h2>당신의 여행 취향을 알려주세요</h2>
          <p>조용한 산책, 가성비 식사, 축제 중심 코스까지 LocalHub가 추천해 드립니다.</p>
          <div class="input-group">
            <input v-model="prompt" type="text" placeholder="예: 조용한 산책과 맛있는 현지 음식이 생각나" class="prompt-input" />
            <button class="btn-primary" @click="handleRecommend">AI 추천 받기</button>
          </div>
        </div>

        <div v-if="recommendation" class="recommendation-card">
          <h3>{{ recommendation.title }}</h3>
          <p>{{ recommendation.reason }}</p>
          <p class="recommendation-summary">{{ recommendation.summary }}</p>
          <ul>
            <li v-for="place in recommendation.places" :key="place.id">{{ place.name }} · {{ place.description }}</li>
          </ul>
        </div>

        <div class="map-layout">
          <div class="map-card">
            <div class="card-title-row">
              <h3>추천 관광지</h3>
              <span>{{ festivalList.length }}개 축제 데이터</span>
            </div>
            <div class="place-grid">
              <article v-for="place in itineraryPlaces" :key="place.id" class="place-card">
                <div class="place-tag">{{ place.category }}</div>
                <h4>{{ place.name }}</h4>
                <p>{{ place.description }}</p>
                <button class="btn-primary small" @click="addToSimulation(place)">일정에 추가</button>
              </article>
            </div>
          </div>

          <div class="route-sidebar">
            <h3>🚗 여행 시뮬레이션</h3>
            <ol class="route-list">
              <li v-for="(item, index) in simulationPlaces" :key="item.id">
                <strong>{{ index + 1 }}. {{ item.name }}</strong>
                <div>{{ item.time }}</div>
              </li>
            </ol>
            <button class="btn-secondary" @click="startSimulation">경로 안내 시작</button>
            <div v-if="simulationStarted" class="route-summary">
              <h4>추천 순서</h4>
              <p>산책 → 식사 → 휴식으로 이어지는 흐름으로 이동합니다.</p>
            </div>
          </div>
        </div>
      </section>

      <section v-if="currentTab === 'community'" class="tab-content">
        <div class="board-header">
          <h3>구미 정보 공유 게시판</h3>
          <button class="btn-primary" @click="showForm = !showForm">{{ showForm ? '작성 취소' : '✏️ 새 글 쓰기' }}</button>
        </div>

        <form v-if="showForm" class="board-form" @submit.prevent="submitPost">
          <input v-model="form.title" placeholder="제목" required />
          <textarea v-model="form.content" placeholder="공유할 내용을 적어주세요" required></textarea>
          <input v-model="form.password" type="password" placeholder="수정/삭제 비밀번호" required />
          <div class="form-actions">
            <button class="btn-primary" type="submit">{{ editingId ? '수정 완료' : '게시글 등록' }}</button>
            <button class="btn-secondary" type="button" @click="resetForm">취소</button>
          </div>
        </form>

        <div class="board-layout">
          <div class="board-list">
            <article v-for="post in boardPosts" :key="post.id" class="post-card">
              <div class="post-meta">
                <strong>{{ post.title }}</strong>
                <span>{{ post.createdAt }}</span>
              </div>
              <p>{{ post.content }}</p>
              <div class="post-actions">
                <button class="btn-secondary small" @click="openPost(post)">보기</button>
                <button class="btn-secondary small" @click="editPost(post)">수정</button>
                <button class="btn-secondary small" @click="deletePost(post)">삭제</button>
              </div>
            </article>
          </div>

          <aside class="post-detail-card" v-if="selectedPost">
            <h3>{{ selectedPost.title }}</h3>
            <p>{{ selectedPost.content }}</p>
            <div class="detail-meta">작성일: {{ selectedPost.createdAt }}</div>
          </aside>
        </div>
      </section>
    </main>

    <div class="chatbot-container">
      <div v-if="isChatOpen" class="chat-window">
        <div class="chat-header">
          <h4>🤖 LocalHub AI 챗봇</h4>
          <button @click="isChatOpen = false">X</button>
        </div>
        <div class="chat-body">
          <div v-for="(message, index) in chatMessages" :key="index" :class="['message', message.role]">
            {{ message.text }}
          </div>
        </div>
        <div class="chat-input">
          <input v-model="chatInput" type="text" placeholder="메시지를 입력하세요..." @keyup.enter="sendChatMessage" />
          <button @click="sendChatMessage">전송</button>
        </div>
      </div>

      <button v-else @click="isChatOpen = true" class="chat-floating-btn">💬 챗봇</button>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { buildRecommendation, createDefaultItinerary } from './services/travel'
import { getWeatherSummary } from './services/weather'
import { getLocalHubReply } from './services/openai'
import placesData from './data/regionPlaces.json'
import festivalData from './data/festivals.json'

const currentTab = ref('map')
const isChatOpen = ref(false)
const prompt = ref('')
const weather = ref(null)
const recommendation = ref(null)
const itineraryPlaces = ref([])
const simulationPlaces = ref([])
const simulationStarted = ref(false)
const boardPosts = ref([])
const selectedPost = ref(null)
const showForm = ref(false)
const editingId = ref(null)
const form = ref({ title: '', content: '', password: '' })
const festivalList = ref(festivalData)
const chatMessages = ref([
  { role: 'bot', text: '안녕하세요! 구미 지역에 대해 궁금한 점을 물어보세요.' }
])
const chatInput = ref('')

const initialPosts = [
  {
    id: 1,
    title: '금오산 근처 맛집 추천해드립니다!',
    content: '산책 후 간단하게 들르기 좋은 한식집이 있어요.',
    createdAt: '2026.07.15',
    password: '1234'
  },
  {
    id: 2,
    title: '이번 주말 구미역 근처 축제 정보',
    content: '주말에 야외 공연이 열립니다. 저녁 코스에 추천해요.',
    createdAt: '2026.07.14',
    password: '1234'
  }
]

onMounted(() => {
  weather.value = getWeatherSummary('구미')

  const storedPosts = localStorage.getItem('localhub-posts')
  boardPosts.value = storedPosts ? JSON.parse(storedPosts) : initialPosts
  selectedPost.value = boardPosts.value[0] || null

  itineraryPlaces.value = placesData.slice(0, 4)
  simulationPlaces.value = createDefaultItinerary(itineraryPlaces.value)
  recommendation.value = {
    title: '오늘의 구미 추천 코스',
    reason: '산책과 쇼핑, 현지 음식까지 한 번에 즐길 수 있는 코스를 구성했습니다.',
    summary: '금오산 도립공원 → 구미 중앙시장 → 동락공원으로 이어지는 가볍고 편안한 일정입니다.',
    places: itineraryPlaces.value.slice(0, 3)
  }
})

function resetForm() {
  form.value = { title: '', content: '', password: '' }
  editingId.value = null
  showForm.value = false
}

function persistPosts() {
  localStorage.setItem('localhub-posts', JSON.stringify(boardPosts.value))
}

function submitPost() {
  if (!form.value.title || !form.value.content || !form.value.password) return

  if (editingId.value) {
    boardPosts.value = boardPosts.value.map((post) =>
      post.id === editingId.value ? { ...post, ...form.value, createdAt: post.createdAt } : post
    )
  } else {
    boardPosts.value.unshift({
      id: Date.now(),
      title: form.value.title,
      content: form.value.content,
      password: form.value.password,
      createdAt: new Date().toISOString().slice(0, 10)
    })
  }

  persistPosts()
  resetForm()
}

function openPost(post) {
  selectedPost.value = post
}

function editPost(post) {
  editingId.value = post.id
  form.value = { title: post.title, content: post.content, password: post.password }
  showForm.value = true
  selectedPost.value = post
}

function deletePost(post) {
  const password = window.prompt('삭제하려면 비밀번호를 입력하세요')
  if (password === post.password) {
    boardPosts.value = boardPosts.value.filter((item) => item.id !== post.id)
    persistPosts()
    selectedPost.value = boardPosts.value[0] || null
  } else {
    window.alert('비밀번호가 일치하지 않습니다.')
  }
}

function handleRecommend() {
  recommendation.value = buildRecommendation(prompt.value, placesData, festivalList.value)
  itineraryPlaces.value = recommendation.value.places
  simulationPlaces.value = createDefaultItinerary(recommendation.value.places)
  simulationStarted.value = false
}

function addToSimulation(place) {
  const exists = simulationPlaces.value.some((item) => item.id === place.id)
  if (!exists) {
    simulationPlaces.value = [...simulationPlaces.value, place].slice(-4)
  }
}

function startSimulation() {
  simulationStarted.value = true
}

async function sendChatMessage() {
  const message = chatInput.value.trim()
  if (!message) return

  chatMessages.value.push({ role: 'user', text: message })
  chatInput.value = ''

  const reply = await getLocalHubReply(message, {
    posts: boardPosts.value,
    places: placesData,
    festivals: festivalList.value
  })

  chatMessages.value.push({ role: 'bot', text: reply })
}
</script>

<style scoped>
.app-container {
  max-width: 1200px;
  margin: 0 auto;
  font-family: 'Pretendard', 'Segoe UI', sans-serif;
  color: #263238;
  padding-bottom: 90px;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 24px;
  background: linear-gradient(135deg, #e8f4ff, #f8fbff);
  border-radius: 16px;
  margin-top: 16px;
}

.header h1 {
  margin: 0;
  font-size: 1.5rem;
  color: #1e3a8a;
}

.header p {
  margin: 6px 0 0;
  color: #5b6b7a;
}

.weather-widget {
  background: #ffffff;
  padding: 12px 16px;
  border-radius: 12px;
  box-shadow: 0 6px 20px rgba(35, 78, 128, 0.08);
  min-width: 220px;
}

.nav-tabs {
  display: flex;
  gap: 10px;
  margin: 16px 0;
}

.nav-tabs button {
  border: none;
  background: #eef3f8;
  padding: 10px 16px;
  border-radius: 999px;
  cursor: pointer;
  font-weight: 600;
}

.nav-tabs button.active {
  background: #2563eb;
  color: white;
}

.main-content {
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 16px;
  padding: 20px;
  box-shadow: 0 8px 25px rgba(15, 23, 42, 0.04);
}

.hero-panel,
.recommendation-card,
.board-form,
.post-card,
.post-detail-card,
.map-card,
.route-sidebar {
  border: 1px solid #e5e7eb;
  border-radius: 14px;
  padding: 16px;
  margin-bottom: 16px;
  background: #fcfdff;
}

.input-group {
  display: flex;
  gap: 10px;
  margin-top: 12px;
}

.prompt-input,
.board-form input,
.board-form textarea,
.chat-input input {
  flex: 1;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  padding: 10px 12px;
}

.board-form textarea {
  min-height: 90px;
  resize: vertical;
}

.form-actions,
.post-actions {
  display: flex;
  gap: 8px;
  margin-top: 10px;
}

.btn-primary,
.btn-secondary,
.chat-input button {
  border: none;
  border-radius: 10px;
  padding: 10px 14px;
  cursor: pointer;
}

.btn-primary,
.chat-input button {
  background: #2563eb;
  color: white;
}

.btn-secondary {
  background: #e2e8f0;
  color: #0f172a;
}

.small {
  padding: 6px 10px;
  font-size: 0.9rem;
}

.map-layout {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 16px;
}

.place-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.place-card {
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 12px;
  background: white;
}

.place-tag {
  display: inline-block;
  margin-bottom: 8px;
  font-size: 0.8rem;
  color: #2563eb;
  font-weight: 700;
}

.route-list {
  padding-left: 18px;
  line-height: 1.8;
}

.board-layout {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 16px;
}

.post-meta {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
}

.post-detail-card h3 {
  margin-top: 0;
}

.chatbot-container {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 1000;
}

.chat-floating-btn {
  border: none;
  border-radius: 999px;
  background: #0f766e;
  color: white;
  padding: 14px 18px;
  cursor: pointer;
  box-shadow: 0 10px 24px rgba(15, 118, 110, 0.25);
}

.chat-window {
  width: 320px;
  height: 460px;
  border-radius: 16px;
  background: white;
  display: flex;
  flex-direction: column;
  box-shadow: 0 16px 30px rgba(15, 23, 42, 0.15);
  overflow: hidden;
}

.chat-header {
  background: #0f766e;
  color: white;
  padding: 12px 14px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.chat-header button {
  border: none;
  background: transparent;
  color: white;
  font-size: 1rem;
  cursor: pointer;
}

.chat-body {
  flex: 1;
  padding: 12px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  background: #f8fafc;
}

.message {
  padding: 8px 10px;
  border-radius: 10px;
  max-width: 90%;
}

.message.bot {
  background: #e2e8f0;
  align-self: flex-start;
}

.message.user {
  background: #dbeafe;
  align-self: flex-end;
}

.chat-input {
  display: flex;
  gap: 8px;
  padding: 10px;
  border-top: 1px solid #e2e8f0;
}

.card-title-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.recommendation-summary {
  color: #2563eb;
  font-weight: 600;
}

@media (max-width: 900px) {
  .map-layout,
  .board-layout {
    grid-template-columns: 1fr;
  }

  .place-grid {
    grid-template-columns: 1fr;
  }
}

.chat-input input { flex: 1; padding: 8px; border: 1px solid #ccc; border-radius: 4px; }
.chat-input button { background: #0056b3; color: white; border: none; padding: 0 10px; margin-left: 5px; border-radius: 4px; cursor: pointer; }
</style>