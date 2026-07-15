<template>
  <section class="home-screen">
    <!-- 상단 스탯 바 -->
    <header class="status-bar">
      <div class="profile-block">
        <div class="profile-name">Lv.{{ state.player.level }} {{ state.player.title }}</div>
        <div class="exp-row">
          <div class="exp-bar">
            <div class="exp-fill" :style="{ width: expPercent + '%' }"></div>
          </div>
          <div class="exp-text">EXP {{ state.player.exp }}/{{ state.player.expMax }}</div>
        </div>
      </div>

      <div class="resource-block">
        <div class="resource-item">
          <strong>💰 {{ state.coins.toLocaleString() }}원</strong>
        </div>

        <div class="resource-item">
          <strong>⚡ {{ state.energy }}/{{ state.energyMax }}</strong>
          <div class="energy-bar">
            <div class="energy-fill" :style="{ width: energyPercent + '%' }"></div>
          </div>
          <div class="energy-timer">{{ recoveryText }}</div>
        </div>
      </div>
    </header>

    <!-- 히어로 배너 -->
    <section class="hero-banner">
      <div class="hero-copy">
        <p class="hero-kicker">LocalHub Home</p>
        <h1>오늘도, 내 인생의 한 페이지를<br />여행으로 채워보자!</h1>
      </div>
    </section>

    <!-- 오늘의 목표 카드 -->
    <section class="goal-card">
      <div class="goal-head">
        <div>
          <h2>오늘의 목표</h2>
          <p class="goal-text">{{ goalLabel }} +{{ state.dailyGoal.target }} 달성하기</p>
        </div>

        <!-- TODO: 테스트용, 실제 행복도 변화는 여행 활동에서 — 제거 예정 -->
        <button type="button" class="dev-btn" @click="changeHappiness(10)">
          행복도 +10 (dev)
        </button>
      </div>

      <div class="reward-chips">
        <span class="reward-chip">EXP {{ state.dailyGoal.rewards.exp }}</span>
        <span class="reward-chip">💰 {{ state.dailyGoal.rewards.coins.toLocaleString() }}</span>
        <span class="reward-chip">♥ {{ state.dailyGoal.rewards.hearts }}</span>
      </div>

      <div class="goal-progress">
        <div class="progress-meta">
          <span>{{ progress }} / {{ state.dailyGoal.target }}</span>
          <span>{{ progressPercent }}%</span>
        </div>
        <div class="progress-bar">
          <div class="progress-fill" :style="{ width: progressPercent + '%' }"></div>
        </div>
      </div>

      <div class="goal-actions">
        <button
          v-if="state.dailyGoal.claimed"
          type="button"
          class="reward-btn done"
          disabled
        >
          받음 ✓
        </button>

        <button
          v-else-if="progress >= state.dailyGoal.target"
          type="button"
          class="reward-btn active"
          @click="claimDailyGoal()"
        >
          보상 받기
        </button>

        <button v-else type="button" class="reward-btn" disabled>
          목표 미달성
        </button>
      </div>
    </section>
  </section>
</template>

<script setup>
import { onMounted, onUnmounted, computed, ref } from 'vue'
import { useGameState } from '../../game/useGameState.js'

const { state, updateDailyGoal, claimDailyGoal, gainEnergy, changeHappiness } = useGameState()

// EXP 진행률
const expPercent = computed(() => {
  const max = state.player.expMax || 1
  return Math.max(0, Math.min(100, Math.round((state.player.exp / max) * 100)))
})

// 에너지 진행률
const energyPercent = computed(() => {
  const max = state.energyMax || 1
  return Math.max(0, Math.min(100, Math.round((state.energy / max) * 100)))
})

// 목표 스탯 라벨 매핑
const goalLabelMap = {
  happiness: '행복도',
  fatigue: '피로도',
}
const goalLabel = computed(() => goalLabelMap[state.dailyGoal.stat] || state.dailyGoal.stat)

// 목표 진행도 계산
const progress = computed(() =>
  Math.max(
    0,
    Math.min(
      state.dailyGoal.target,
      (state[state.dailyGoal.stat] ?? 0) - (state.dailyGoal.baseline ?? 0),
    ),
  ),
)

// 진행률 퍼센트
const progressPercent = computed(() => {
  const target = state.dailyGoal.target || 1
  return Math.round((progress.value / target) * 100)
})

// 에너지 회복 타이머
// TODO: 나중에 게임 셸로 이동(화면 전환해도 회복되게)
const RECOVER_SECONDS = 6 // 데모용, 실제 배포 시 조정
const countdown = ref(RECOVER_SECONDS)
let intervalId = null

// 회복 표시 문자열
const recoveryText = computed(() => {
  if (state.energy >= state.energyMax) return '가득'
  const seconds = Math.max(0, countdown.value)
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0')
  const ss = String(seconds % 60).padStart(2, '0')
  return `${mm}:${ss}`
})

onMounted(() => {
  updateDailyGoal()

  intervalId = window.setInterval(() => {
    if (state.energy >= state.energyMax) return

    countdown.value -= 1
    if (countdown.value <= 0) {
      gainEnergy(1)
      countdown.value = RECOVER_SECONDS
    }
  }, 1000)
})

onUnmounted(() => {
  if (intervalId) window.clearInterval(intervalId)
})
</script>

<style scoped>
.home-screen {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 20px;
  box-sizing: border-box;
}

.status-bar {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 18px;
  border-radius: 18px;
  background: #ffffff;
  border: 1px solid #e5e7eb;
  box-shadow: 0 10px 28px rgba(15, 23, 42, 0.05);
}

.profile-block {
  flex: 1;
  min-width: 0;
}

.profile-name {
  font-size: 1.2rem;
  font-weight: 800;
  color: #0f172a;
  margin-bottom: 10px;
}

.exp-row {
  display: grid;
  gap: 6px;
}

.exp-bar,
.energy-bar,
.progress-bar {
  width: 100%;
  height: 10px;
  border-radius: 999px;
  overflow: hidden;
  background: #e2e8f0;
}

.exp-fill {
  height: 100%;
  background: linear-gradient(90deg, #3b82f6, #8b5cf6);
  border-radius: inherit;
}

.exp-text {
  font-size: 0.85rem;
  color: #475569;
}

.resource-block {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 240px;
}

.resource-item {
  display: grid;
  gap: 6px;
  color: #0f172a;
  font-size: 0.95rem;
}

.energy-fill {
  height: 100%;
  background: linear-gradient(90deg, #22c55e, #14b8a6);
  border-radius: inherit;
}

.energy-timer {
  font-size: 0.82rem;
  color: #64748b;
  text-align: right;
}

.hero-banner {
  border-radius: 24px;
  padding: 28px;
  min-height: 180px;
  display: flex;
  align-items: flex-end;
  background: linear-gradient(135deg, #2563eb 0%, #7c3aed 55%, #4f46e5 100%);
  color: #fff;
  overflow: hidden;
  position: relative;
}

.hero-banner::after {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at top right, rgba(255, 255, 255, 0.18), transparent 40%);
  pointer-events: none;
}

.hero-copy {
  position: relative;
  z-index: 1;
}

.hero-kicker {
  margin: 0 0 8px;
  font-size: 0.9rem;
  opacity: 0.86;
}

.hero-copy h1 {
  margin: 0;
  font-size: clamp(1.7rem, 3vw, 2.6rem);
  line-height: 1.35;
  letter-spacing: -0.02em;
}

.goal-card {
  border-radius: 20px;
  background: #ffffff;
  border: 1px solid #e5e7eb;
  box-shadow: 0 10px 28px rgba(15, 23, 42, 0.05);
  padding: 20px;
  display: grid;
  gap: 16px;
}

.goal-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.goal-head h2 {
  margin: 0 0 6px;
  font-size: 1.1rem;
  font-weight: 800;
  color: #0f172a;
}

.goal-text {
  margin: 0;
  color: #475569;
  font-size: 0.95rem;
}

.dev-btn {
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #0f172a;
  border-radius: 10px;
  padding: 9px 12px;
  cursor: pointer;
  font-weight: 600;
  white-space: nowrap;
}

.reward-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.reward-chip {
  padding: 7px 12px;
  border-radius: 999px;
  background: #f1f5f9;
  color: #334155;
  font-size: 0.85rem;
  font-weight: 600;
}

.goal-progress {
  display: grid;
  gap: 8px;
}

.progress-meta {
  display: flex;
  justify-content: space-between;
  font-size: 0.9rem;
  color: #475569;
}

.progress-fill {
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #22c55e, #3b82f6);
}

.goal-actions {
  display: flex;
  justify-content: flex-end;
}

.reward-btn {
  border: none;
  border-radius: 12px;
  padding: 11px 16px;
  font-weight: 700;
  background: #e2e8f0;
  color: #64748b;
  cursor: not-allowed;
}

.reward-btn.active {
  background: linear-gradient(90deg, #2563eb, #7c3aed);
  color: #fff;
  cursor: pointer;
}

.reward-btn.done {
  background: #dbeafe;
  color: #1d4ed8;
}

@media (max-width: 720px) {
  .status-bar {
    flex-direction: column;
  }

  .resource-block {
    min-width: 0;
  }

  .goal-head {
    flex-direction: column;
  }

  .goal-actions {
    justify-content: stretch;
  }

  .reward-btn {
    width: 100%;
  }
}
</style>