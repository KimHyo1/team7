<template>
  <article class="post-card">
    <div class="card-top">
      <span class="badge">{{ post.category }}</span>
      <span class="date">{{ post.createdAt }}</span>
    </div>
    <h3>{{ post.title }}</h3>
    <p>{{ post.content }}</p>
    <div class="meta-row">
      <span>👤 {{ post.author }}</span>
      <span>👁 {{ post.views }}</span>
      <span>❤️ {{ post.likes }}</span>
      <span>💬 {{ post.comments?.length || 0 }}</span>
    </div>
    <div class="card-actions">
      <button class="soft-btn" @click="$emit('view')">상세보기</button>
      <button class="soft-btn" @click="$emit('edit')">수정</button>
      <button class="soft-btn" @click="$emit('delete')">삭제</button>
      <button class="soft-btn accent" @click="$emit('like')">좋아요</button>
    </div>
  </article>
</template>

<script setup>
defineProps({ post: { type: Object, required: true } })
defineEmits(['view', 'edit', 'delete', 'like'])
</script>

<style scoped>
.post-card { background: #fff; border: 1px solid #e4edf7; border-radius: 16px; padding: 16px; box-shadow: 0 8px 20px rgba(15, 23, 42, 0.04); }
.card-top, .meta-row, .card-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.card-top { justify-content: space-between; margin-bottom: 8px; }
.badge { background: #eaf4ff; color: #2c7be5; border-radius: 999px; padding: 4px 10px; font-size: 0.84rem; font-weight: 700; }
.date { color: #7d8da2; font-size: 0.9rem; }
h3 { margin: 0 0 8px; color: #18344f; }
p { margin: 0 0 10px; color: #5d6b7a; line-height: 1.6; }
.meta-row { color: #5f7085; font-size: 0.93rem; margin-bottom: 10px; }
.soft-btn { border: 1px solid #dce7f4; background: #f7fbff; color: #36506b; border-radius: 999px; padding: 7px 10px; cursor: pointer; }
.soft-btn.accent { background: #eaf8f0; color: #0f8a4b; }
</style>
