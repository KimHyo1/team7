<template>
  <section class="detail-card">
    <div class="detail-header">
      <div>
        <p class="detail-badge">{{ post.category }}</p>
        <h3>{{ post.title }}</h3>
      </div>
      <div class="detail-actions">
        <button class="soft-btn" @click="$emit('like')">좋아요 {{ post.likes }}</button>
        <button class="soft-btn" @click="$emit('edit', post)">수정</button>
        <button class="soft-btn" @click="$emit('delete', post)">삭제</button>
      </div>
    </div>
    <p class="detail-content">{{ post.content }}</p>

    <section class="ai-summary">
      <h4>✨ AI 요약</h4>
      <p>{{ post.aiSummary || 'AI가 요약한 핵심 정보를 보여줍니다.' }}</p>
    </section>

    <div class="detail-meta">
      <span>작성자 {{ post.author }}</span>
      <span>작성일 {{ post.createdAt }}</span>
      <span>조회 {{ post.views }}</span>
    </div>

    <section class="ai-questions">
      <h4>💡 AI 추천 질문</h4>
      <div class="questions-list">
        <button v-for="q in post.aiQuestions || ['주차 가능한가요?', '아이와 방문하기 좋은가요?', '방문 시간 추천해주세요.']" :key="q" class="soft-btn" @click="$emit('ask-question', q)">{{ q }}</button>
      </div>
    </section>

    <CommentSection :comments="post.comments || []" @add-comment="$emit('add-comment', $event)" @ai-answer-request="$emit('ai-answer-request', $event)" @like-comment="$emit('like-comment', $event)" />
  </section>
</template>

<script setup>
import CommentSection from './CommentSection.vue'
defineProps({ post: { type: Object, required: true } })
defineEmits(['edit', 'delete', 'like', 'add-comment', 'ask-question'])
</script>

<style scoped>
.detail-card { background: #fff; border-radius: 20px; padding: 20px; box-shadow: 0 10px 30px rgba(15, 23, 42, 0.06); border: 1px solid #e6edf5; }
.detail-header { display: flex; justify-content: space-between; gap: 12px; align-items: start; }
.detail-badge { margin: 0 0 6px; color: #2c7be5; font-weight: 700; }
h3 { margin: 0; color: #18344f; }
.detail-content { margin: 14px 0; color: #516274; line-height: 1.7; white-space: pre-wrap; }
.detail-meta { display: flex; flex-wrap: wrap; gap: 12px; color: #728395; font-size: 0.93rem; margin-bottom: 12px; }
.detail-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.soft-btn { border: 1px solid #dce7f4; background: #f7fbff; color: #36506b; border-radius: 999px; padding: 7px 10px; cursor: pointer; }
.ai-summary { background:#f7fbff; border-radius:12px; padding:10px; border:1px solid #e6edf5; margin:8px 0 }
.ai-summary h4{ margin:0 0 6px }
.ai-questions { margin-bottom:12px }
.questions-list { display:flex; gap:8px; flex-wrap:wrap }
.questions-list .soft-btn{ background:#fff; }
</style>
