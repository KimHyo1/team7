<template>
  <div class="community-page">
    <div class="controls">
      <input v-model="localQuery" placeholder="게시글 검색" class="search" />
      <select v-model="region" class="region-select">
        <option value="all">전체 구미시</option>
        <option value="원평동">원평동</option>
        <option value="송정동">송정동</option>
        <option value="인동">인동</option>
        <option value="선산읍">선산읍</option>
      </select>
      <div class="categories">
        <button v-for="c in categoriesList" :key="c" :class="['cat-btn', { active: activeCategory===c } ]" @click="selectCategory(c)">{{ c }}</button>
      </div>
    </div>

    <div class="layout">
      <main class="list-area">
        <div class="cards">
          <PostCard
            v-for="post in filteredPosts"
            :key="post.id"
            :post="post"
            @view="() => selectPost(post)"
            @edit="$emit('edit-post', post)"
            @delete="$emit('delete-post', post)"
            @like="$emit('like-post', post)"
          />
        </div>
      </main>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import PostCard from '../../components/PostCard.vue'

const props = defineProps({
  posts: { type: Array, default: () => [] },
  categories: { type: Array, default: () => ['전체','맛집','여행후기','지역정보','질문'] },
  currentCategory: { type: String, default: '전체' },
  searchQuery: { type: String, default: '' }
})
const emit = defineEmits(['select-post','open-form','edit-post','delete-post','like-post','change-category','update-search','update-sort'])

const localQuery = ref(props.searchQuery || '')
const region = ref('all')
const activeCategory = ref(props.currentCategory || '전체')
const categoriesList = props.categories

// demo fallback posts (expanded so many posts appear)
const demoPosts = ref([
  { id:1, category:'맛집', title:'구미 현지인이 추천하는 맛집', content:'금오산 근처에서 가볍게 들르기 좋은 한식집입니다.', author:'익명_123', createdAt:'2026-07-10', views:234, likes:132, comments:[{id:1}], location:'금오산 근처', aiScore:92, visitors:24, thumbnail:'https://via.placeholder.com/600x400?text=Food+1' },
  { id:2, category:'여행후기', title:'금오산 등산 후기', content:'아름다운 경치와 쉬운 코스, 추천합니다.', author:'등산러', createdAt:'2026-06-30', views:198, likes:98, comments:[], location:'금오산', aiScore:88, visitors:52, thumbnail:'https://via.placeholder.com/600x400?text=Trail' },
  { id:3, category:'맛집', title:'숨은 분식집 추천', content:'동네에서 가성비 좋은 분식집을 찾았습니다.', author:'익명_999', createdAt:'2026-06-28', views:120, likes:54, comments:[], location:'원평동', aiScore:78, visitors:15, thumbnail:'https://via.placeholder.com/600x400?text=Food+2' },
  { id:4, category:'지역정보', title:'주차 가능한 공용 주차장', content:'금오산 공용 주차장 위치와 요금 정보', author:'정보봇', createdAt:'2026-07-01', views:150, likes:76, comments:[], location:'구미시', aiScore:74, visitors:18, thumbnail:'' },
  { id:5, category:'여행후기', title:'강변 산책로 후기', content:'아이와 함께 걷기 좋은 코스입니다.', author:'가족여행러', createdAt:'2026-07-03', views:95, likes:32, comments:[], location:'송정동', aiScore:83, visitors:22, thumbnail:'https://via.placeholder.com/600x400?text=River' },
  { id:6, category:'질문', title:'주말에 혼잡한가요?', content:'금오산 주차 및 혼잡도 관련 질문입니다.', author:'익명_007', createdAt:'2026-07-05', views:60, likes:12, comments:[], location:'금오산', aiScore:66, visitors:8, thumbnail:'' },
  { id:7, category:'맛집', title:'선산 숨은 맛집 리스트', content:'선산지역의 인기 맛집 정리', author:'현지인', createdAt:'2026-07-02', views:300, likes:54, comments:[], location:'선산읍', aiScore:70, visitors:30, thumbnail:'https://via.placeholder.com/600x400?text=Local' },
  { id:8, category:'맛집', title:'레트로 감성 카페', content:'아기자기한 인테리어의 감성 카페입니다.', author:'카페러', createdAt:'2026-06-20', views:88, likes:44, comments:[], location:'인동', aiScore:79, visitors:19, thumbnail:'https://via.placeholder.com/600x400?text=Cafe' }
])

const sourcePosts = computed(() => {
  if (props.posts && props.posts.length >= 6) return props.posts
  // merge props.posts with demoPosts to ensure multiple items for display
  const existing = props.posts || []
  const extra = demoPosts.value.filter(dp => !existing.find(e => e.id === dp.id))
  return [...existing, ...extra]
})

watch(localQuery, (v) => emit('update-search', v))
watch(() => props.searchQuery, (v) => { if(v !== localQuery.value) localQuery.value = v })

function selectCategory(c){ activeCategory.value = c; emit('change-category', c) }
function selectPost(post){ emit('select-post', post); }

const filteredPosts = computed(()=>{
  return sourcePosts.value.filter(p=>{
    if(region.value !== 'all' && p.location && !p.location.includes(region.value)) return false
    if(activeCategory.value !== '전체' && p.category !== activeCategory.value) return false
    if(localQuery.value && !(p.title+" "+p.content).toLowerCase().includes(localQuery.value.toLowerCase())) return false
    return true
  })
})
</script>

<style scoped>
.community-page { display:flex; flex-direction:column; gap:12px; }
.controls { display:flex; gap:8px; align-items:center; }
.search { flex:1; padding:8px 10px; border-radius:10px; border:1px solid #dce7f4 }
.region-select { padding:8px 10px; border-radius:10px; border:1px solid #dce7f4 }
.categories { display:flex; gap:8px; align-items:center; flex-wrap:wrap }
.cat-btn { border-radius:999px; padding:6px 10px; border:1px solid #dce7f4; background:#f7fbff; white-space:nowrap }
.cat-btn.active { background:#eaf4ff; color:#2c7be5; font-weight:700 }
.layout { display:flex; gap:16px; }
.list-area { flex:1 }
.cards { display:grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap:12px }
@media (max-width: 900px){ .cards { grid-template-columns: 1fr } }
@media (max-width: 900px){ .layout{flex-direction:column} .list-area{flex:1} }
</style>
