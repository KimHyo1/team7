<template>
  <div class="chat-shell">
    <div v-if="isOpen" class="chat-window" role="dialog" aria-label="LocalHub Chatbot">
      <div class="chat-header">
        <strong>LocalHub 챗봇</strong>
        <button type="button" @click="$emit('toggle')" aria-label="닫기">닫기</button>
      </div>
      <div class="chat-body">
        <div v-for="(message, index) in messages" :key="index" class="message" :class="message.role">
          {{ message.text }}
        </div>
      </div>
      <div class="chat-footer">
        <input
          :value="inputValue"
          type="text"
          placeholder="질문을 입력하세요"
          @input="$emit('update:input-value', $event.target.value)"
          @keyup.enter="$emit('send-message')"
          aria-label="챗 입력"
        />
        <button type="button" @click="$emit('send-message')">전송</button>
      </div>
    </div>

    <button v-else class="floating-btn" type="button" @click="$emit('toggle')" aria-label="챗봇 열기">
      💬 챗봇
    </button>
  </div>
</template>

<script setup>
defineProps({
  messages: { type: Array, required: true },
  isOpen: { type: Boolean, default: false },
  inputValue: { type: String, default: '' }
})
defineEmits(['toggle', 'update:input-value', 'send-message'])
</script>

<style scoped>
.chat-shell { position: fixed; right: 24px; bottom: 24px; z-index:1200; }
.chat-window { width: min(340px, calc(100vw - 32px)); background: white; border-radius: 18px; box-shadow: 0 12px 30px rgba(15, 23, 42, 0.16); overflow: hidden; border: 1px solid #e4edf7; }
.chat-header, .chat-footer { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 12px 14px; background: #f4f9ff; }
.chat-body { display: flex; flex-direction: column; gap: 8px; padding: 12px; max-height: 280px; overflow-y: auto; background: #f8fafc; }
.message { padding: 8px 10px; border-radius: 12px; line-height: 1.5; }
.message.bot { background: #eef6ff; color: #21425f; align-self: flex-start; }
.message.user { background: #eaf8f0; color: #195c3c; align-self: flex-end; }
.chat-footer input { flex: 1; border: 1px solid #dce7f4; border-radius: 999px; padding: 8px 12px; }
.chat-footer button, .floating-btn { border: none; border-radius: 999px; background: linear-gradient(120deg, #2c7be5, #2bbd7f); color: white; padding: 8px 12px; cursor: pointer; }
.floating-btn { padding: 12px 16px; box-shadow: 0 10px 24px rgba(15,118,110,0.12); }
</style>
