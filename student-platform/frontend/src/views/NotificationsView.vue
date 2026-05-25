<template>
  <div class="page-container">
    <div class="page-header">
      <div class="header-left">
        <el-icon class="back-btn" size="20" @click="handleBack">
          <ArrowLeft />
        </el-icon>
        <div class="header-title">
          <h2>消息通知</h2>
          <p class="header-sub">
            共 {{ total }} 条消息
            <span v-if="unread > 0" class="unread-badge">{{ unread }} 条未读</span>
          </p>
        </div>
      </div>
      <button class="read-all-btn" @click="markAllRead">全部已读</button>
    </div>

    <el-empty v-if="!notifications.length && !loading" description="暂无通知" />

    <div class="notif-list">
      <div
        v-for="n in notifications"
        :key="n.id"
        class="notif-card"
        :class="{ unread: !n.is_read }"
        :style="{ '--type-color': typeColor(n.type) }"
        @click="handleRead(n)"
      >
        <div class="notif-icon-wrap">
          <span class="notif-emoji">{{ typeEmoji(n.type) }}</span>
          <div v-if="!n.is_read" class="unread-dot"></div>
        </div>

        <div class="notif-body">
          <div class="notif-header">
            <span class="notif-title">{{ n.title }}</span>
            <span class="notif-type-tag" :style="{ background: typeColor(n.type) + '20', color: typeColor(n.type) }">
              {{ typeLabel(n.type) }}
            </span>
          </div>
          <div class="notif-content">{{ n.content }}</div>
          <div class="notif-time">{{ formatTime(n.created_at) }}</div>
        </div>
      </div>
    </div>

    <div v-if="hasMore" class="load-more">
      <button class="load-more-btn" @click="loadMore">加载更多</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { useRouter } from 'vue-router'
import { ArrowLeft } from '@element-plus/icons-vue'
import { notificationApi } from '@/api'
import { useNotifStore } from '@/stores/notif'

const router = useRouter()
const notifStore = useNotifStore()

const notifications = ref<any[]>([])
const loading = ref(false)
const page = ref(1)
const total = ref(0)
const unread = ref(0)
const hasMore = ref(false)

function typeColor(type: string) {
  const map: Record<string, string> = {
    checkin: '#6366f1', assignment: '#f59e0b', grade: '#10b981', system: '#06b6d4',
  }
  return map[type] || '#909399'
}

function typeEmoji(type: string) {
  const map: Record<string, string> = { checkin: '⏰', assignment: '📝', grade: '🏆', system: '📢' }
  return map[type] || '📢'
}

function typeLabel(type: string) {
  const map: Record<string, string> = { checkin: '打卡', assignment: '作业', grade: '批改', system: '系统' }
  return map[type] || '通知'
}

function formatTime(time: string) {
  const d = new Date(time)
  const now = new Date()
  const diff = now.getTime() - d.getTime()
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
  if (diff < 86400000 * 7) return `${Math.floor(diff / 86400000)}天前`
  return d.toLocaleDateString('zh-CN')
}

async function fetchNotifications(reset = false) {
  loading.value = true
  try {
    const res: any = await notificationApi.getList({ page: page.value, pageSize: 20 })
    const list = res.data?.list || []
    if (reset) notifications.value = list
    else notifications.value.push(...list)
    total.value = res.data?.total || 0
    unread.value = res.data?.unread || 0
    hasMore.value = notifications.value.length < total.value
  } finally { loading.value = false }
}

async function handleRead(n: any) {
  if (!n.is_read) {
    n.is_read = true
    unread.value = Math.max(0, unread.value - 1)
    notifStore.decrement()
    await notificationApi.markRead(n.id)
  }
  
  navigateToTarget(n)
}

function navigateToTarget(n: any) {
  const type = n.type
  const relatedId = n.related_id
  const title = n.title || ''
  
  switch (type) {
    case 'checkin':
      router.push('/checkin')
      break
    case 'assignment':
      if (relatedId) {
        router.push(`/assignments/${relatedId}`)
      } else {
        router.push('/assignments')
      }
      break
    case 'grade':
      if (relatedId) {
        router.push(`/assignments/${relatedId}`)
      } else {
        router.push('/assignments')
      }
      break
    case 'system':
      if (title.includes('测验')) {
        router.push('/exams')
      } else if (title.includes('请假') || title.includes('返校')) {
        router.push('/leaves')
      } else if (title.includes('缺勤') || title.includes('挂科')) {
        router.push('/checkin')
      }
      break
    default:
      break
  }
}

async function markAllRead() {
  await notificationApi.markRead('all')
  notifications.value.forEach(n => (n.is_read = true))
  unread.value = 0
  notifStore.clear()
  ElMessage.success('已全部标为已读')
}

async function loadMore() {
  page.value++
  await fetchNotifications()
}

function handleBack() {
  router.back()
}

onMounted(() => fetchNotifications(true))
</script>

<style scoped>
.page-container { width: 100%; }

.page-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: 24px;
}
.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}
.back-btn {
  cursor: pointer;
  color: var(--text-muted);
  transition: all 0.15s;
  padding: 8px;
  border-radius: var(--radius-sm);
}
.back-btn:hover {
  color: var(--brand-primary);
  background: #eff6ff;
}
.header-title {
  display: flex;
  flex-direction: column;
}
.header-left h2 { font-size: 24px; font-weight: 700; color: var(--text-primary); margin-bottom: 4px; }
.header-sub { font-size: 13px; color: var(--text-secondary); display: flex; align-items: center; gap: 8px; }
.unread-badge {
  background: var(--brand-primary);
  color: #fff;
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 10px;
}

.read-all-btn {
  background: transparent;
  border: 1px solid var(--border-color);
  color: var(--text-secondary);
  font-size: 13px;
  padding: 8px 16px;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all 0.15s;
}
.read-all-btn:hover { border-color: var(--brand-primary); color: var(--brand-primary); }

.notif-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
  gap: 10px;
}

.notif-card {
  background: var(--bg-card);
  border-radius: var(--radius-md);
  padding: 18px 20px;
  display: flex;
  align-items: flex-start;
  gap: 16px;
  cursor: pointer;
  transition: all 0.15s;
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-sm);
}
.notif-card:hover {
  transform: translateX(4px);
  box-shadow: var(--shadow-md);
  border-color: var(--type-color);
}
.notif-card.unread {
  background: #eff6ff;
  border-color: var(--brand-primary-light);
}

.notif-icon-wrap {
  position: relative;
  flex-shrink: 0;
}
.notif-emoji {
  width: 48px; height: 48px;
  background: var(--type-color);
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  display: block;
  text-align: center;
  line-height: 48px;
  background: var(--type-color);
  opacity: 0.9;
}
.unread-dot {
  position: absolute;
  top: -3px; right: -3px;
  width: 10px; height: 10px;
  background: var(--danger);
  border-radius: 50%;
  border: 2px solid var(--bg-card);
}

.notif-body { flex: 1; }

.notif-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
  gap: 12px;
}
.notif-title {
  font-size: 14px;
  font-weight: 700;
  color: var(--text-primary);
}
.notif-type-tag {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 10px;
  white-space: nowrap;
  flex-shrink: 0;
}

.notif-content {
  font-size: 13px;
  color: var(--text-secondary);
  line-height: 1.6;
  margin-bottom: 8px;
}
.notif-time { font-size: 12px; color: var(--text-muted); }

.load-more { text-align: center; margin-top: 20px; }
.load-more-btn {
  background: transparent;
  border: 1px solid var(--border-color);
  color: var(--text-secondary);
  font-size: 13px;
  padding: 10px 32px;
  border-radius: 20px;
  cursor: pointer;
  transition: all 0.15s;
}
.load-more-btn:hover { border-color: var(--brand-primary); color: var(--brand-primary); }
</style>
