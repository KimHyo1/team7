<template>
  <div class="community-wrap">
    <div class="left">
      <BoardList v-bind="props" v-on="$attrs" />
    </div>
    <aside class="right">
      <section class="best">
        <h4>🔥 베스트 글 TOP5</h4>
        <ol>
          <li v-for="(p, idx) in top5" :key="p.id" @click="$emit('select-post', p)">
            <div class="rank-wrap">
              <span class="medal">{{ idx===0? '🥇' : idx===1? '🥈' : idx===2? '🥉' : idx+1 }}</span>
            </div>
            <div class="thumb-mini">
              <img :src="p.thumbnail || 'https://via.placeholder.com/120x80?text=No'" :alt="p.title || 'thumb'" />
            </div>
            <div class="info">
              <div class="title">{{ p.title }}</div>
              <div class="meta">❤️ {{ p.likes || 0 }} · 💬 {{ (p.comments && p.comments.length) || 0 }}</div>
            </div>
          </li>
        </ol>
      </section>
      
      <section class="region-info">
        <h4>📍 구미 지역 정보</h4>
        <div class="card region-card">
          <div class="weather">
            <div class="w-title">🌤 오늘 날씨</div>
            <div class="w-desc">맑음</div>
            <div class="w-temp">27°C</div>
          </div>
        </div>
        <div class="card region-card">
          <div class="p-title">🏞 인기 장소</div>
          <ul class="places-list">
            <li>금오산</li>
            <li>동락공원</li>
            <li>낙동강 변</li>
          </ul>
        </div>
      </section>

      <section class="write-card card">
        <h4>✍️ 지역 이야기를 공유해보세요</h4>
        <p>구미 주민들의 정보를 나누고 의견을 얻어보세요.</p>
        <button class="submit-btn" @click="$emit('open-form')">글 작성하기</button>
      </section>
    </aside>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import BoardList from '../features/community/BoardList.vue'
const props = defineProps({ posts: Array, categories: Array, currentCategory: String, searchQuery: String })
const source = computed(() => (props.posts && props.posts.length) ? props.posts : [])
const top5 = computed(() => source.value.slice().sort((a,b)=> (b.likes||0) - (a.likes||0)).slice(0,5))
</script>

<style scoped>
.community-wrap { display:flex; gap:16px; }
.left { flex: 7 }
.right { flex: 3 }
.best { background:#fff; border-radius:12px; padding:12px; border:1px solid #e6edf5 }
.best h4 { margin:0 0 8px }
.best ol { list-style:none; padding:0; margin:0; display:flex; flex-direction:column; gap:10px }
.best li { display:flex; gap:10px; align-items:center; cursor:pointer; padding:8px; border-radius:10px }
.best .rank-wrap { width:36px; display:flex; align-items:center; justify-content:center }
.best .medal { font-size:1.05rem }
.thumb-mini { width:84px; height:56px; border-radius:8px; flex-shrink:0; overflow:hidden }
.thumb-mini img{ width:100%; height:100%; object-fit:cover; display:block }
.best .title { font-weight:700; color:#18344f; margin-bottom:4px }
.best .meta { color:#7d8da2; font-size:0.85rem }
.card { background:#fff; border-radius:12px; padding:12px; border:1px solid #e6edf5; box-shadow: 0 8px 18px rgba(15,23,42,0.04); margin-bottom:10px }
.region-card { padding:10px }
.places-list { margin:0; padding-left:16px }
@media (max-width:900px){ .community-wrap{flex-direction:column} .right{order:2} }
</style>
