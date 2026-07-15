<template>
  <div class="app-container">
    <!-- 1. 헤더 영역 (날씨 정보 연동 자리 포함) -->
    <header class="header">
      <div class="logo">
        <h1>📍 Gumi LocalHub</h1>
        <p>AI 맞춤형 구미 여행 & 정보 공유</p>
      </div>
      <div class="weather-widget">
        <span>🌤️ 구미시 날씨: 맑음 25°C (예보 연동 예정)</span>
      </div>
    </header>

    <!-- 2. 네비게이션 (탭 전환) -->
    <nav class="nav-tabs">
      <button :class="{ active: currentTab === 'map' }" @click="currentTab = 'map'">🗺️ AI 여행 코스 & 지도</button>
      <button :class="{ active: currentTab === 'community' }" @click="currentTab = 'community'">💬 구미 커뮤니티</button>
    </nav>

    <!-- 3. 메인 콘텐츠 영역 -->
    <main class="main-content">
      
      <!-- [탭 A] AI 여행 코스 & 지도 시각화 & 경로 안내 -->
      <section v-if="currentTab === 'map'" class="tab-content">
        <div class="ai-prompt-area">
          <h3>당신의 여행 취향을 알려주세요!</h3>
          <div class="input-group">
            <input type="text" placeholder="예: 조용한 숲길을 걷고 맛있는 현지 맛집에 가고 싶어" class="prompt-input" />
            <button class="btn-primary">AI 추천 받기</button>
          </div>
        </div>

        <div class="map-layout">
          <!-- 좌측: 지도 시각화 영역 -->
          <div class="map-placeholder">
            <p>지도 시각화 영역 (Kakao Maps / Leaflet 등 연동 예정)</p>
          </div>
          
          <!-- 우측: 경로 시뮬레이션 및 안내 영역 -->
          <div class="route-sidebar">
            <h3>🚗 AI 추천 경로 시뮬레이션</h3>
            <ul class="route-list">
              <li>1. 금오산 도립공원 (산책)</li>
              <li>2. 구미 새마을 중앙시장 (점심)</li>
              <li>3. 동락공원 (휴식 및 야경)</li>
            </ul>
            <button class="btn-secondary">경로 안내 시작</button>
          </div>
        </div>
      </section>

      <!-- [탭 B] 익명 커뮤니티 (CRUD) -->
      <section v-if="currentTab === 'community'" class="tab-content">
        <div class="board-header">
          <h3>구미 정보 공유 게시판</h3>
          <button class="btn-primary">✏️ 새 글 쓰기</button>
        </div>
        
        <table class="board-table">
          <thead>
            <tr>
              <th>번호</th>
              <th>제목</th>
              <th>작성일</th>
            </tr>
          </thead>
          <tbody>
            <!-- 임시 데이터 -->
            <tr>
              <td>3</td>
              <td>금오산 근처 맛집 추천해드립니다!</td>
              <td>2026.07.15</td>
            </tr>
            <tr>
              <td>2</td>
              <td>이번 주말 구미역 근처에서 하는 축제 정보</td>
              <td>2026.07.14</td>
            </tr>
            <tr>
              <td>1</td>
              <td>동락공원 주차장 꿀팁 공유해요</td>
              <td>2026.07.13</td>
            </tr>
          </tbody>
        </table>
        
        <div class="pagination">
          <span>&lt;</span> <span class="active">1</span> <span>2</span> <span>3</span> <span>&gt;</span>
        </div>
      </section>
    </main>

    <!-- 4. 챗봇 플로팅 기능 -->
    <div class="chatbot-container">
      <!-- 챗봇 창 (열렸을 때) -->
      <div v-if="isChatOpen" class="chat-window">
        <div class="chat-header">
          <h4>🤖 LocalHub AI 챗봇</h4>
          <button @click="isChatOpen = false">X</button>
        </div>
        <div class="chat-body">
          <div class="message bot">안녕하세요! 구미 지역에 대해 궁금한 점을 물어보세요. (예: 금오산 맛집 알려줘)</div>
          <!-- 대화 내용 추가될 영역 -->
        </div>
        <div class="chat-input">
          <input type="text" placeholder="메시지를 입력하세요..." />
          <button>전송</button>
        </div>
      </div>
      
      <!-- 챗봇 플로팅 버튼 (닫혀있을 때) -->
      <button v-else @click="isChatOpen = true" class="chat-floating-btn">
        💬 챗봇
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';

// 탭 상태 관리 ('map' 또는 'community')
const currentTab = ref('map');

// 챗봇 창 열림/닫힘 상태 관리
const isChatOpen = ref(false);
</script>

<style scoped>
/* 전체 레이아웃 스타일 */
.app-container {
  max-width: 1200px;
  margin: 0 auto;
  font-family: 'Pretendard', sans-serif;
  color: #333;
}

/* 헤더 영역 */
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  background-color: #f8f9fa;
  border-bottom: 2px solid #e9ecef;
}
.header h1 { margin: 0; font-size: 1.5rem; color: #2c3e50; }
.header p { margin: 5px 0 0; font-size: 0.9rem; color: #6c757d; }
.weather-widget { font-weight: bold; color: #0056b3; }

/* 네비게이션 탭 */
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

/* 메인 콘텐츠 */
.main-content {
  padding: 20px;
  border: 1px solid #dee2e6;
  border-top: none;
  min-height: 600px;
}

/* AI 취향 입력 영역 */
.ai-prompt-area { margin-bottom: 20px; }
.input-group { display: flex; gap: 10px; margin-top: 10px; }
.prompt-input { flex: 1; padding: 10px; border: 1px solid #ccc; border-radius: 4px; }

/* 지도 및 경로 레이아웃 */
.map-layout { display: flex; gap: 20px; height: 400px; }
.map-placeholder {
  flex: 2;
  background-color: #e9ecef;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  color: #6c757d;
}
.route-sidebar {
  flex: 1;
  background-color: #f8f9fa;
  padding: 15px;
  border-radius: 8px;
  border: 1px solid #dee2e6;
}
.route-list { list-style: none; padding: 0; line-height: 2; }

/* 게시판 스타일 */
.board-header { display: flex; justify-content: space-between; margin-bottom: 15px; }
.board-table { width: 100%; border-collapse: collapse; text-align: center; }
.board-table th, .board-table td { padding: 12px; border-bottom: 1px solid #dee2e6; }
.board-table th { background-color: #f1f3f5; }
.pagination { text-align: center; margin-top: 20px; }
.pagination span { margin: 0 5px; cursor: pointer; }
.pagination .active { font-weight: bold; color: #0056b3; }

/* 버튼 공통 스타일 */
.btn-primary { background-color: #0056b3; color: white; border: none; padding: 10px 15px; border-radius: 4px; cursor: pointer; }
.btn-secondary { background-color: #6c757d; color: white; border: none; padding: 10px 15px; border-radius: 4px; cursor: pointer; width: 100%; margin-top: 10px; }

/* 챗봇 플로팅 UI */
.chatbot-container { position: fixed; bottom: 30px; right: 30px; z-index: 1000; }
.chat-floating-btn {
  background-color: #0056b3;
  color: white;
  border: none;
  border-radius: 50px;
  padding: 15px 25px;
  font-size: 1.1rem;
  cursor: pointer;
  box-shadow: 0 4px 6px rgba(0,0,0,0.1);
}
.chat-window {
  width: 320px;
  height: 450px;
  background: white;
  border-radius: 10px;
  box-shadow: 0 5px 15px rgba(0,0,0,0.2);
  display: flex;
  flex-direction: column;
}
.chat-header {
  background: #0056b3;
  color: white;
  padding: 10px 15px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-radius: 10px 10px 0 0;
}
.chat-header button { background: none; border: none; color: white; cursor: pointer; font-weight: bold; }
.chat-body { flex: 1; padding: 15px; overflow-y: auto; background-color: #f8f9fa; }
.message.bot { background: #e9ecef; padding: 10px; border-radius: 8px; font-size: 0.9rem; }
.chat-input { display: flex; padding: 10px; border-top: 1px solid #dee2e6; }
.chat-input input { flex: 1; padding: 8px; border: 1px solid #ccc; border-radius: 4px; }
.chat-input button { background: #0056b3; color: white; border: none; padding: 0 10px; margin-left: 5px; border-radius: 4px; cursor: pointer; }
</style>