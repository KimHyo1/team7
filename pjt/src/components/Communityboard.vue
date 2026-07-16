<template>
  <section class="board-card">
    <div class="board-intro">
      <div>
        <h2>익명 커뮤니티</h2>
        <p>지역 정보와 생생한 후기를 익명으로 나누는 공간입니다.</p>
      </div>
      <div class="write-area">
        <button class="primary-btn write-btn-large" @click="$emit('open-form')">
          ✍️ 글쓰기
        </button>
      </div>
    </div>
    <div class="toolbar">
      <div class="category-row">
        <button v-for="category in categories" :key="category" class="chip" :class="{ active: currentCategory === category }" @click="$emit('change-category', category)">
          {{ category }}
        </button>
      </div>
      <div class="toolbar-controls">
        <input :value="searchQuery" type="text" class="search-input" placeholder="게시글을 검색하세요" @input="$emit('update-search', $event.target.value)" />
        <select :value="sortBy" class="sort-select" @change="$emit('update-sort', $event.target.value)">
          <option value="latest">최신순</option>
          <option value="popular">인기순</option>
          <option value="views">조회순</option>
        </select>
      </div>
    </div>

    <div class="main-grid">
      <div class="post-list">
        <div v-if="posts.length" class="post-list-inner">
          <PostCard v-for="post in posts" :key="post.id" :post="post" @view="$emit('select-post', post)" @edit="$emit('edit-post', post)" @delete="$emit('delete-post', post)" @like="$emit('like-post', post)" />
        </div>
        <div v-else class="empty-card">검색 조건에 맞는 게시글이 없습니다.</div>
      </div>
      <aside class="sidebar-card">
        <h3>인기 게시글</h3>
        <ul>
          <li v-for="post in popularPosts" :key="post.id" class="popular-item">
            <button type="button" @click="$emit('select-post', post)">
              <strong>{{ post.title }}</strong>
              <span>{{ post.likes }} 좋아요</span>
            </button>
          </li>
        </ul>
      </aside>
    </div>
  </section>
</template>

<script setup>
import PostCard from './PostCard.vue'
defineProps({ posts: { type: Array, required: true }, categories: { type: Array, required: true }, currentCategory: { type: String, required: true }, searchQuery: { type: String, default: '' }, sortBy: { type: String, default: 'latest' }, popularPosts: { type: Array, required: true } })
defineEmits(['select-post', 'change-category', 'update-search', 'update-sort', 'open-form', 'edit-post', 'delete-post', 'like-post'])
</script>

<style scoped>
.board-card { background: #fff; border-radius: 24px; padding: 24px; box-shadow: 0 12px 30px rgba(15, 23, 42, 0.06); border: 1px solid #e6edf5; }
.board-intro, .toolbar, .toolbar-controls { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
.board-intro { margin-bottom: 16px; }
.board-intro h2 { margin: 0 0 6px; color: #1e3a5f; }
.board-intro p { margin: 0; color: #6b7d92; }
.primary-btn { border: none; border-radius: 999px; padding: 10px 16px; background: linear-gradient(120deg, #2c7be5, #2bbd7f); color: white; font-weight: 700; cursor: pointer; }
.toolbar { flex-wrap: wrap; margin-bottom: 18px; }
.category-row { display: flex; flex-wrap: wrap; gap: 8px; }
.chip { border: 1px solid #dce7f4; background: #f7fbff; color: #43607c; padding: 8px 12px; border-radius: 999px; cursor: pointer; }
.chip.active { background: #2c7be5; color: white; border-color: #2c7be5; }
.toolbar-controls { flex-wrap: wrap; }
.search-input, .sort-select { border: 1px solid #dce7f4; border-radius: 10px; padding: 10px 12px; min-width: 180px; }
.main-grid { display: grid; grid-template-columns: 1.6fr 0.8fr; gap: 16px; }
.post-list-inner { display: flex; flex-direction: column; gap: 12px; }
.sidebar-card, .empty-card { background: #f8fbff; border: 1px solid #e4edf7; border-radius: 16px; padding: 16px; }
.sidebar-card h3 { margin-top: 0; }
.sidebar-card ul { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 10px; }
.popular-item button { width: 100%; border: none; background: white; border-radius: 12px; padding: 10px 12px; text-align: left; display: flex; flex-direction: column; gap: 4px; cursor: pointer; }
@media (max-width: 900px) { .main-grid { grid-template-columns: 1fr; } }
.write-area { display: flex; align-items: center; }
.write-btn-large {
  padding: 12px 20px;
  font-size: 1.02rem;
  border-radius: 12px;
  box-shadow: 0 10px 28px rgba(15,23,42,0.08);
  background: linear-gradient(120deg,#2c7be5,#2bbd7f);
  color: #fff;
  border: none;
  cursor: pointer;
  font-weight: 800;
}
@media (max-width: 700px) {
  .write-btn-large { padding: 10px 14px; font-size: 0.95rem; }
}
</style>
