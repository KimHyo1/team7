<template>
  <div class="comment-section">
    <h4>댓글</h4>
    <div v-if="comments.length" class="comment-list">
      <div v-for="comment in comments" :key="comment.id" class="comment-item">
        <div class="comment-meta">
          <strong>{{ comment.author }}</strong>
          <span>{{ comment.createdAt }}</span>
        </div>
        <p>{{ comment.content }}</p>
      </div>
    </div>
    <div v-else class="comment-empty">아직 댓글이 없습니다.</div>
    <form class="comment-form" @submit.prevent="submitComment">
      <input v-model="author" type="text" placeholder="익명 닉네임" required />
      <textarea v-model="content" rows="3" placeholder="댓글을 남겨보세요" required />
      <button type="submit">댓글 작성</button>
    </form>
  </div>
</template>

<script setup>
import { ref } from 'vue'
const props = defineProps({ comments: { type: Array, default: () => [] } })
const emit = defineEmits(['add-comment'])
const author = ref('')
const content = ref('')
function submitComment() {
  emit('add-comment', { author: author.value.trim(), content: content.value.trim() })
  author.value = ''
  content.value = ''
}
</script>

<style scoped>
.comment-section { border-top: 1px solid #e5ecf4; padding-top: 12px; }
h4 { margin: 0 0 8px; color: #18344f; }
.comment-list { display: flex; flex-direction: column; gap: 8px; margin-bottom: 10px; }
.comment-item { background: #f8fbff; border-radius: 12px; padding: 10px; }
.comment-meta { display: flex; justify-content: space-between; gap: 8px; color: #5c6f82; font-size: 0.9rem; margin-bottom: 4px; }
p { margin: 0; color: #516274; }
.comment-empty { color: #79879a; margin-bottom: 10px; }
.comment-form { display: flex; flex-direction: column; gap: 8px; }
input, textarea { border: 1px solid #dce7f4; border-radius: 10px; padding: 8px 10px; font: inherit; }
button { border: none; border-radius: 999px; background: #2c7be5; color: white; padding: 8px 12px; cursor: pointer; }
</style>
