<template>
  <article class="post-card">
    <div class="card-inner">
      <div class="thumb">
        <img :src="post.thumbnail || placeholder" :alt="post.title || 'thumbnail'" />
      </div>
      <div class="card-body">
        <div class="card-top">
          <div class="left">
            <span class="badge">{{ post.category }}</span>
            <span class="location">📍 {{ post.location || '구미시' }}</span>
          </div>
          <div class="right">
            <span class="ai-score">⭐ AI {{ post.aiScore || 0 }}%</span>
            <span class="visitors">👥 {{ post.visitors || 0 }}명 방문</span>
            <span class="date">{{ post.createdAt }}</span>
          </div>
        </div>
        <h3 class="title">{{ post.title }}</h3>
        <p class="excerpt">{{ post.content }}</p>
        <div class="meta-row">
          <span>작성자 {{ post.author }}</span>
          <span>조회 {{ post.views }}</span>
          <span>❤️ {{ post.likes }}</span>
          <span>💬 {{ post.comments?.length || 0 }}</span>
        </div>
        <div class="card-actions">
          <button class="soft-btn" @click="$emit('view')">상세보기</button>
          <button class="soft-btn" @click="$emit('edit')">수정</button>
          <button class="soft-btn" @click="$emit('delete')">삭제</button>
          <button class="soft-btn accent" @click="$emit('like')">좋아요</button>
        </div>
      </div>
    </div>
  </article>
</template>

<script setup>
import { ref } from 'vue'
const props = defineProps({ post: { type: Object, required: true } })
const emit = defineEmits(['view', 'edit', 'delete', 'like'])
const placeholder = 'https://via.placeholder.com/400x300?text=No+Image'
</script>

<style scoped>
.post-card { background: #fff; border: 1px solid #e4edf7; border-radius: 16px; padding: 12px; box-shadow: 0 8px 20px rgba(15, 23, 42, 0.04); }
.card-inner { display: flex; gap: 12px; align-items: flex-start; }
.thumb { width: 140px; height: 88px; border-radius: 12px; flex-shrink: 0; background-color: #f2f6fb; overflow: hidden }
.thumb img { width: 100%; height: 100%; object-fit: cover; display:block }
.card-body { flex: 1; display: flex; flex-direction: column; gap: 8px; }
.card-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.card-top .left { display:flex; gap:8px; align-items:center }
.badge { background: #eaf4ff; color: #2c7be5; border-radius: 999px; padding: 4px 10px; font-size: 0.84rem; font-weight: 700; }
.location { color: #4b6278; font-weight: 600; }
.ai-score { color: #d08b00; font-weight: 800; margin-right:8px }
.visitors { color: #3b7aa1; margin-right:8px }
.date { color: #7d8da2; font-size: 0.85rem; }
.title { margin: 0; color: #18344f; font-size: 1.05rem }
.excerpt { margin: 0; color: #5d6b7a; line-height: 1.5; max-height: 2.6em; overflow: hidden; }
.meta-row { color: #5f7085; font-size: 0.88rem; margin-bottom: 6px; display:flex; gap:12px; align-items:center; justify-content:flex-start }
.card-actions { display:flex; gap:8px; flex-wrap:wrap }
.soft-btn { border: 1px solid #dce7f4; background: #f7fbff; color: #36506b; border-radius: 999px; padding: 6px 10px; cursor: pointer; }
.soft-btn.accent { background: #eaf8f0; color: #0f8a4b; }

@media (max-width: 640px) {
  .card-inner { flex-direction: column; }
  .thumb { width: 100%; height: 160px; }
}
</style>
