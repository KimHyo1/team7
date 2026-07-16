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
        <div class="comment-actions">
          <button class="small-btn" @click="$emit('like-comment', comment.id)">❤️ {{ comment.likes || 0 }}</button>
          <button class="small-btn" @click="toggleReply(comment.id)">답글</button>
          <button class="small-btn" @click="requestAIAnswer(comment.content)">AI 답변</button>
        </div>

        <div v-if="replies[comment.id]" class="replies">
          <div v-for="r in replies[comment.id]" :key="r.id" class="reply-item">
            <div class="comment-meta"><strong>{{ r.author }}</strong><span>{{ r.createdAt }}</span></div>
            <p>{{ r.content }}</p>
          </div>
        </div>

        <div v-if="replyTarget === comment.id" class="reply-form">
          <input v-model="replyAuthor" type="text" placeholder="익명 닉네임" />
          <textarea v-model="replyContent" rows="2" placeholder="답글을 입력하세요" />
          <div class="reply-actions">
            <button class="small-btn" @click="submitReply(comment.id)">답글 등록</button>
            <button class="small-btn" @click="cancelReply">취소</button>
          </div>
        </div>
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
const emit = defineEmits(['add-comment', 'like-comment', 'ai-answer-request'])
const author = ref('')
const content = ref('')
const replyAuthor = ref('')
const replyContent = ref('')
const replyTarget = ref(null)
const replies = ref({})

function submitComment() {
  const payload = { author: author.value.trim(), content: content.value.trim() }
  emit('add-comment', payload)
  author.value = ''
  content.value = ''
}

function toggleReply(id) {
  replyTarget.value = replyTarget.value === id ? null : id
}

function cancelReply() {
  replyTarget.value = null
  replyAuthor.value = ''
  replyContent.value = ''
}

function submitReply(parentId) {
  const r = { id: Date.now(), author: replyAuthor.value || '익명', content: replyContent.value }
  replies.value[parentId] = replies.value[parentId] || []
  replies.value[parentId].push(r)
  replyAuthor.value = ''
  replyContent.value = ''
  replyTarget.value = null
}

function requestAIAnswer(contentText) {
  emit('ai-answer-request', { question: contentText })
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
