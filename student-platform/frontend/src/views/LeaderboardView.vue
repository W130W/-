<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h2>学习排行榜</h2>
        <p class="header-sub">激励学习，共同进步</p>
      </div>
    </div>

    <!-- 筛选栏 -->
    <div class="filter-bar">
      <div class="tab-group">
        <button v-for="t in types" :key="t.value" class="tab-btn" :class="{ active: filterType === t.value }" @click="filterType = t.value; fetchRank()">
          {{ t.icon }} {{ t.label }}
        </button>
      </div>
      <div class="period-group">
        <button v-for="p in periods" :key="p.value" class="period-btn" :class="{ active: period === p.value }" @click="period = p.value; fetchRank()">
          {{ p.label }}
        </button>
      </div>
      <el-select v-if="authStore.isStaff" v-model="classId" placeholder="全部班级" clearable size="small" style="width:140px" @change="fetchRank">
        <el-option v-for="c in classes" :key="c.id" :label="c.name" :value="c.id" />
      </el-select>
    </div>

    <!-- 前三名 -->
    <div class="top3" v-if="list.length >= 3">
      <div class="top3-item rank2" @click="showDetail(list[1])">
        <div class="top3-crown">🥈</div>
        <div class="top3-avatar" :style="{ background: avatarGrad(list[1]) }">{{ list[1].real_name?.charAt(0) }}</div>
        <div class="top3-name">{{ list[1].real_name }}</div>
        <div class="top3-value">{{ formatValue(list[1]) }}</div>
      </div>
      <div class="top3-item rank1" @click="showDetail(list[0])">
        <div class="top3-crown">🥇</div>
        <div class="top3-avatar" :style="{ background: avatarGrad(list[0]) }">{{ list[0].real_name?.charAt(0) }}</div>
        <div class="top3-name">{{ list[0].real_name }}</div>
        <div class="top3-value">{{ formatValue(list[0]) }}</div>
        <div class="top3-badge">冠军</div>
      </div>
      <div class="top3-item rank3" @click="showDetail(list[2])">
        <div class="top3-crown">🥉</div>
        <div class="top3-avatar" :style="{ background: avatarGrad(list[2]) }">{{ list[2].real_name?.charAt(0) }}</div>
        <div class="top3-name">{{ list[2].real_name }}</div>
        <div class="top3-value">{{ formatValue(list[2]) }}</div>
      </div>
    </div>

    <!-- 完整榜单 -->
    <div class="rank-list" v-loading="loading">
      <el-empty v-if="!list.length && !loading" description="暂无排行数据" />
      <div v-for="item in list" :key="item.id" class="rank-item" :class="{ 'my-rank': item.id === authStore.user?.id }" @click="showDetail(item)">
        <div class="rank-num" :class="{ gold: item.rank === 1, silver: item.rank === 2, bronze: item.rank === 3 }">
          {{ item.rank <= 3 ? ['🥇','🥈','🥉'][item.rank-1] : item.rank }}
        </div>
        <div class="rank-avatar" :style="{ background: avatarGrad(item) }">{{ item.real_name?.charAt(0) }}</div>
        <div class="rank-info">
          <div class="rank-name">{{ item.real_name }} <span v-if="item.id === authStore.user?.id" class="me-tag">我</span></div>
          <div class="rank-username">@{{ item.username }}</div>
        </div>
        <div class="rank-value">{{ formatValue(item) }}</div>
        <div class="rank-bar-wrap">
          <div class="rank-bar" :style="{ width: barWidth(item) + '%', background: barColor(item.rank) }"></div>
        </div>
      </div>
    </div>

    <!-- 我的排名（不在前20时显示） -->
    <div v-if="myRank && !list.find(i => i.id === authStore.user?.id)" class="my-rank-card">
      <span>我的排名：第 <strong>{{ myRank.rank }}</strong> 名</span>
      <span class="my-rank-value">{{ formatValue(myRank) }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { leaderboardApi, checkinApi } from '@/api'

const authStore = useAuthStore()
const list = ref<any[]>([])
const classes = ref<any[]>([])
const loading = ref(false)
const filterType = ref('learning')
const period = ref('week')
const classId = ref<number | null>(null)

const types = [
  { value: 'learning', label: '学习时长', icon: '📚' },
  { value: 'checkin', label: '打卡天数', icon: '⏰' },
  { value: 'exam', label: '考试成绩', icon: '🏆' },
]
const periods = [
  { value: 'week', label: '本周' },
  { value: 'month', label: '本月' },
  { value: 'all', label: '全部' },
]

const myRank = computed(() => list.value.find(i => i.id === authStore.user?.id) || null)

const maxVal = computed(() => {
  if (!list.value.length) return 1
  const vals = list.value.map(i => getNumVal(i))
  return Math.max(...vals, 1)
})

function getNumVal(item: any) {
  if (filterType.value === 'learning') return item.total_seconds || 0
  if (filterType.value === 'checkin') return item.checkin_days || 0
  return item.avg_score || 0
}

function formatValue(item: any) {
  if (filterType.value === 'learning') {
    const s = item.total_seconds || 0
    if (s < 60) return `${s}秒`
    if (s < 3600) return `${Math.floor(s/60)}分钟`
    return `${Math.floor(s/3600)}小时${Math.floor((s%3600)/60)}分`
  }
  if (filterType.value === 'checkin') return `${item.checkin_days || 0}天`
  // exam
  const avg = item.avg_score ?? '-'
  const cnt = item.exam_count || 0
  return `${avg}分 (${cnt}场)`
}

function barWidth(item: any) {
  return Math.round((getNumVal(item) / maxVal.value) * 100)
}

function barColor(rank: number) {
  if (rank === 1) return 'linear-gradient(90deg,#f59e0b,#f97316)'
  if (rank === 2) return 'linear-gradient(90deg,#9ca3af,#6b7280)'
  if (rank === 3) return 'linear-gradient(90deg,#b45309,#92400e)'
  return 'linear-gradient(90deg,#6366f1,#8b5cf6)'
}

function avatarGrad(item: any) {
  const colors = ['linear-gradient(135deg,#6366f1,#8b5cf6)','linear-gradient(135deg,#f97316,#ef4444)','linear-gradient(135deg,#10b981,#06b6d4)','linear-gradient(135deg,#f59e0b,#ef4444)']
  return colors[item.id % colors.length]
}

function showDetail(item: any) { /* 可扩展：点击查看详情 */ }

async function fetchRank() {
  loading.value = true
  try {
    const params: any = { type: filterType.value, period: period.value }
    if (classId.value) params.class_id = classId.value
    const res: any = await leaderboardApi.get(params)
    list.value = res.data || []
  } finally { loading.value = false }
}

onMounted(async () => {
  fetchRank()
  if (authStore.isStaff) {
    try {
      const res: any = await checkinApi.getMyClasses()
      classes.value = res.data || []
    } catch {}
  }
})
</script>

<style scoped>
.page-container { width: 100%; }
.page-header { margin-bottom: 20px; }
.page-header h2 { font-size: 22px; font-weight: 700; color: var(--text-primary); margin-bottom: 2px; }
.header-sub { font-size: 13px; color: var(--text-secondary); }

.filter-bar { display: flex; align-items: center; gap: 12px; margin-bottom: 24px; flex-wrap: wrap; }
.tab-group, .period-group { display: flex; gap: 6px; }
.tab-btn, .period-btn { padding: 7px 16px; border-radius: 20px; border: 1px solid var(--border-color); background: var(--bg-card); font-size: 13px; font-weight: 600; cursor: pointer; transition: all 0.15s; color: var(--text-secondary); }
.tab-btn.active { background: var(--brand-primary); color: #fff; border-color: transparent; }
.period-btn.active { background: #eff6ff; color: var(--brand-primary); border-color: var(--brand-primary-light); }

.top3 { display: flex; align-items: flex-end; justify-content: center; gap: 16px; margin-bottom: 28px; padding: 24px; background: var(--sidebar-bg); border-radius: var(--radius-lg); }
.top3-item { display: flex; flex-direction: column; align-items: center; gap: 6px; cursor: pointer; transition: transform 0.2s; }
.top3-item:hover { transform: translateY(-4px); }
.top3-crown { font-size: 24px; }
.top3-avatar { width: 56px; height: 56px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: 700; color: #fff; border: 3px solid rgba(255,255,255,.3); }
.rank1 .top3-avatar { width: 72px; height: 72px; font-size: 26px; border-color: #f59e0b; box-shadow: 0 0 20px rgba(245,158,11,.4); }
.top3-name { font-size: 13px; font-weight: 700; color: #fff; }
.top3-value { font-size: 12px; color: rgba(255,255,255,.7); }
.top3-badge { background: var(--accent-amber); color: #fff; font-size: 11px; font-weight: 700; padding: 2px 10px; border-radius: 10px; }

.rank-list { display: flex; flex-direction: column; gap: 8px; }
.rank-item { display: flex; align-items: center; gap: 14px; padding: 14px 18px; background: var(--bg-card); border-radius: var(--radius-md); border: 1px solid var(--border-color); cursor: pointer; transition: all 0.15s; }
.rank-item:hover { border-color: var(--brand-primary); box-shadow: var(--shadow-md); transform: translateX(4px); }
.rank-item.my-rank { background: #eff6ff; border-color: var(--brand-primary-light); }
.rank-num { width: 36px; text-align: center; font-size: 16px; font-weight: 700; color: var(--text-muted); flex-shrink: 0; }
.rank-num.gold { color: #f59e0b; }
.rank-num.silver { color: var(--text-muted); }
.rank-num.bronze { color: #b45309; }
.rank-avatar { width: 40px; height: 40px; border-radius: var(--radius-sm); display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: 600; color: #fff; flex-shrink: 0; }
.rank-info { flex: 1; }
.rank-name { font-size: 14px; font-weight: 600; color: var(--text-primary); }
.rank-username { font-size: 12px; color: var(--text-muted); }
.me-tag { background: var(--brand-primary); color: #fff; font-size: 10px; padding: 1px 6px; border-radius: 8px; margin-left: 6px; }
.rank-value { font-size: 15px; font-weight: 700; color: var(--text-primary); min-width: 80px; text-align: right; }
.rank-bar-wrap { width: 120px; height: 6px; background: var(--border-color); border-radius: 3px; overflow: hidden; flex-shrink: 0; }
.rank-bar { height: 100%; border-radius: 3px; transition: width 0.5s; }

.my-rank-card { margin-top: 16px; padding: 14px 20px; background: #eff6ff; border-radius: var(--radius-md); border: 1px solid var(--brand-primary-light); display: flex; align-items: center; justify-content: space-between; font-size: 14px; color: var(--text-primary); }
.my-rank-card strong { color: var(--brand-primary); font-size: 18px; }
.my-rank-value { font-weight: 700; color: var(--brand-primary); }
</style>