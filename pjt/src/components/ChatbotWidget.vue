<template>
  <div class="chatbot-container">
    <div v-if="isChatOpen" class="chat-window">
      <div class="chat-header">
        <h4>🤖 LocalHub AI 챗봇</h4>
        <button @click="isChatOpen = false">X</button>
      </div>

      <div class="chat-body">
        <div class="message bot">
          안녕하세요! 구미 지역에 대해 궁금한 점을 물어보세요. (예: 금오산 맛집 알려줘)
        </div>
      </div>

      <div class="chat-input">
        <input type="text" placeholder="메시지를 입력하세요..." />
        <button>전송</button>
      </div>
    </div>

    <button v-else @click="isChatOpen = true" class="chat-floating-btn">
      💬 챗봇
    </button>
  </div>
</template>

<script setup>
import { ref } from 'vue'

const isChatOpen = ref(false)
</script>

<style scoped>
.chatbot-container {
  position: fixed;
  bottom: 30px;
  right: 30px;
  z-index: 1000;
}

.chat-floating-btn {
  background-color: #0056b3;
  color: white;
  border: none;
  border-radius: 50px;
  padding: 15px 25px;
  font-size: 1.1rem;
  cursor: pointer;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.chat-window {
  width: 320px;
  height: 450px;
  background: white;
  border-radius: 10px;
  box-shadow: 0 5px 15px rgba(0, 0, 0, 0.2);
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

.chat-header button {
  background: none;
  border: none;
  color: white;
  cursor: pointer;
  font-weight: bold;
}

.chat-body {
  flex: 1;
  padding: 15px;
  overflow-y: auto;
  background-color: #f8f9fa;
}

.message.bot {
  background: #e9ecef;
  padding: 10px;
  border-radius: 8px;
  font-size: 0.9rem;
}

.chat-input {
  display: flex;
  padding: 10px;
  border-top: 1px solid #dee2e6;
}

.chat-input input {
  flex: 1;
  padding: 8px;
  border: 1px solid #ccc;
  border-radius: 4px;
}

.chat-input button {
  background: #0056b3;
  color: white;
  border: none;
  padding: 0 10px;
  margin-left: 5px;
  border-radius: 4px;
  cursor: pointer;
}
</style>