<template>
  <div class="page-container">
    <!-- 顶部统计卡片 -->
    <el-row :gutter="16" class="top-stats">
      <el-col :xs="12" :sm="8" :md="4" v-for="s in topStats" :key="s.label">
        <div class="top-stat-card" :style="{ borderColor: s.color }">
          <div class="top-stat-icon" :style="{ background: s.color + '20', color: s.color }">{{ s.icon }}</div>
          <div class="top-stat-value" :style="{ color: s.color }">{{ s.value }}</div>
          <div class="top-stat-label">{{ s.label }}</div>
        </div>
      </el-col>
    </el-row>

    <!-- 方向分布 -->
    <div class="section-header">
      <h3>方向分布</h3>
      <el-button type="primary" size="small" @click="router.push('/admin/directions')">方向管理</el-button>
    </div>

    <div class="direction-cards" v-loading="loading">
      <div v-for="dir in directionList" :key="dir.slug" class="dir-stat-card" :class="`dir-${dir.slug}`">
        <div class="dir-stat-icon">{{ dir.emoji }}</div>
        <div class="dir-stat-info">
          <div class="dir-stat-name">{{ dir.name }}</div>
          <div class="dir-stat-nums">
            <span>🎓 {{ dir.student_count }} 学生</span>
            <span>👨‍🏫 {{ dir.teacher_count }} 老师</span>
          </div>
        </div>
        <div class="dir-stat-total">{{ dir.total }}</div>
      </div>
    </div>

    <!-- 最近注册用户 -->
    <div class="section-header" style="margin-top: 28px;">
      <h3>最近注册</h3>
      <el-button type="primary" size="small" @click="router.push('/admin/users')">管理账号</el-button>
    </div>

    <el-table :data="overview.recent_users || []" stripe border>
      <el-table-column prop="real_name" label="姓名" width="100" />
      <el-table-column prop="username" label="用户名/学号" width="140" />
      <el-table-column prop="role" label="角色" width="90">
        <template #default="{ row }">
          <el-tag :type="roleTagType(row.role)" size="small">{{ roleLabel(row.role) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="status" label="状态" width="80">
        <template #default="{ row }">
          <el-tag :type="row.status === 'active' ? 'success' : 'danger'" size="small">
            {{ row.status === 'active' ? '正常' : '禁用' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="created_at" label="注册时间">
        <template #default="{ row }">{{ formatTime(row.created_at) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="80">
        <template #default>
          <el-button size="small" text type="primary" @click="router.push('/admin/users')">管理</el-button>
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { statsApi } from '@/api'

const router = useRouter()
const loading = ref(false)
const overview = ref<any>({})

const DIRECTIONS = [
  { slug: 'cost-estimation', name: '工程造价', emoji: '🏗️' },
  { slug: 'bim',             name: 'BIM',      emoji: '🏢' },
  { slug: 'ai-development',  name: 'AI开发',   emoji: '🤖' },
]

const topStats = computed(() => [
  { icon: '👥', label: '用户总数',  value: overview.value.total_users    || 0, color: '#6366f1' },
  { icon: '🎓', label: '学生',      value: overview.value.total_students  || 0, color: '#10b981' },
  { icon: '👨‍🏫', label: '老师',    value: overview.value.total_teachers  || 0, color: '#f59e0b' },
])

// 合并方向统计数据
const directionList = computed(() => {
  const statsMap: Record<string, any> = {}
  for (const s of overview.value.direction_stats || []) {
    statsMap[s.direction] = s
  }
  return DIRECTIONS.map(d => ({
    ...d,
    total:         statsMap[d.slug]?.total         || 0,
    student_count: statsMap[d.slug]?.student_count || 0,
    teacher_count: statsMap[d.slug]?.teacher_count || 0,
  }))
})

function roleLabel(role: string) {
  return ({ student: '学生', teacher: '老师', admin: '管理员' } as any)[role] || role
}
function roleTagType(role: string) {
  return ({ student: 'success', teacher: 'warning', admin: 'danger' } as any)[role] || 'info'
}
function formatTime(t: string) {
  if (!t) return '-'
  return new Date(t).toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

onMounted(async () => {
  loading.value = true
  try {
    const res: any = await statsApi.getAdminOverview()
    overview.value = res.data || {}
  } finally { loading.value = false }
})
</script>

<style scoped>
.page-container { width: 100%; }

.top-stats { margin-bottom: 24px; }
.top-stat-card {
  background: var(--bg-card); border-radius: var(--radius-md); padding: 20px 16px;
  text-align: center; border: 1px solid var(--border-color);
  transition: all 0.15s; margin-bottom: 16px;
  box-shadow: var(--shadow-sm);
}
.top-stat-card:hover { transform: translateY(-2px); box-shadow: var(--shadow-md); }
.top-stat-icon { width: 44px; height: 44px; border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; font-size: 20px; margin: 0 auto 10px; }
.top-stat-value { font-size: 26px; font-weight: 700; line-height: 1; margin-bottom: 6px; }
.top-stat-label { font-size: 12px; color: var(--text-muted); font-weight: 500; }

.section-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.section-header h3 { font-size: 15px; font-weight: 600; color: var(--text-primary); padding-left: 10px; border-left: 3px solid var(--brand-primary); }

.direction-cards {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;
  margin-bottom: 8px;
}
.dir-stat-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 18px 20px;
  background: var(--bg-card);
  border-radius: var(--radius-md);
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-sm);
  transition: all 0.15s;
  cursor: pointer;
}
.dir-stat-card:hover { transform: translateY(-2px); box-shadow: var(--shadow-md); }

.dir-stat-icon {
  font-size: 28px;
  width: 52px; height: 52px;
  border-radius: var(--radius-md);
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
}
.dir-cost-estimation .dir-stat-icon { background: #fffbeb; }
.dir-cost-estimation { border-left: 3px solid #d97706; }
.dir-bim .dir-stat-icon { background: #eff6ff; }
.dir-bim { border-left: 3px solid #1d4ed8; }
.dir-ai-development .dir-stat-icon { background: #ecfdf5; }
.dir-ai-development { border-left: 3px solid #059669; }

.dir-stat-info { flex: 1; }
.dir-stat-name { font-size: 15px; font-weight: 600; color: var(--text-primary); margin-bottom: 4px; }
.dir-stat-nums { display: flex; gap: 12px; font-size: 12px; color: var(--text-secondary); }

.dir-stat-total {
  font-size: 28px;
  font-weight: 700;
  color: var(--border-color);
  line-height: 1;
}

@media (max-width: 900px) { .direction-cards { grid-template-columns: 1fr; } }
</style>
