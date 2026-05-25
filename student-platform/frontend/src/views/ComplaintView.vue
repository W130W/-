<template>
  <div class="complaint-page">
    <div class="page-header">
      <h1>💬 匿名意见箱</h1>
      <p>匿名提交您的意见、建议或投诉，我们会认真对待每一条留言</p>
    </div>

    <!-- 统计卡片 -->
    <div class="stats-grid">
      <div class="stat-card unresolved">
        <div class="stat-icon">⚠️</div>
        <div class="stat-content">
          <div class="stat-value">{{ myStats.unresolved_count || 0 }}</div>
          <div class="stat-label">未解决</div>
        </div>
      </div>
      <div class="stat-card resolved">
        <div class="stat-icon">✅</div>
        <div class="stat-content">
          <div class="stat-value">{{ myStats.resolved_count || 0 }}</div>
          <div class="stat-label">已解决</div>
        </div>
      </div>
    </div>

    <!-- 标签切换 -->
    <div class="tab-header">
      <button 
        :class="['tab-btn', { active: activeTab === 'submit' }]" 
        @click="activeTab = 'submit'"
      >
        ✏️ 我要留言
      </button>
      <button 
        :class="['tab-btn', { active: activeTab === 'public' }]" 
        @click="activeTab = 'public'; loadPublicComplaints()"
      >
        📢 公共留言墙
      </button>
      <button 
        :class="['tab-btn', { active: activeTab === 'my' }]" 
        @click="activeTab = 'my'; loadMyComplaints()"
      >
        📋 我的留言
      </button>
    </div>

    <!-- 提交留言 -->
    <div v-if="activeTab === 'submit'" class="submit-section">
      <div class="form-card">
        <div class="form-title">
          <span>✏️ 匿名投稿</span>
          <span class="tips">您的身份将完全保密，不会泄露任何个人信息</span>
        </div>
        
        <div class="form-group">
          <label>问题分类 *</label>
          <select v-model="complaintForm.category">
            <option value="">请选择问题分类</option>
            <option value="dormitory">🏠 宿舍问题</option>
            <option value="teaching">📚 教学问题</option>
            <option value="canteen">🍽️ 食堂问题</option>
            <option value="discipline">⚖️ 纪律问题</option>
            <option value="management">🏢 管理建议</option>
            <option value="other">📌 其他</option>
          </select>
        </div>

        <div class="form-group">
          <label>标题 *</label>
          <input v-model="complaintForm.title" type="text" placeholder="请简要描述您的问题" />
        </div>

        <div class="form-group">
          <label>详细内容 *</label>
          <textarea 
            v-model="complaintForm.content" 
            placeholder="请详细描述您的问题、建议或诉求..." 
            rows="6"
          ></textarea>
        </div>

        <div class="form-tips">
          <p>⚠️ 注意事项：</p>
          <ul>
            <li>每日最多提交 3 条留言</li>
            <li>请文明用语，禁止使用敏感词</li>
            <li>请勿重复提交相同内容</li>
            <li>留言将匿名处理，不会显示您的任何个人信息</li>
          </ul>
        </div>

        <button class="submit-btn" @click="submitComplaint" :disabled="submitting">
          {{ submitting ? '提交中...' : '匿名提交' }}
        </button>
      </div>
    </div>

    <!-- 公共留言墙 -->
    <div v-if="activeTab === 'public'" class="public-section">
      <div v-if="!publicComplaints.length" class="empty-state">
        <div class="empty-icon">📭</div>
        <div>暂无公开留言</div>
      </div>
      <div v-else class="complaint-list">
        <div v-for="item in publicComplaints" :key="item.id" class="complaint-card public">
          <div v-if="item.is_top" class="top-badge">🔝 置顶</div>
          <div class="complaint-header">
            <span class="category-badge">{{ getCategoryLabel(item.category) }}</span>
            <span class="time">{{ formatTime(item.created_at) }}</span>
          </div>
          <h3 class="complaint-title">{{ item.title }}</h3>
          <p class="complaint-content">{{ item.content }}</p>
          <div v-if="item.reply_content" class="reply-section">
            <div class="reply-header">
              <span class="reply-label">📝 官方回复</span>
              <span class="reply-time">{{ formatTime(item.replied_at) }}</span>
            </div>
            <p class="reply-content">{{ item.reply_content }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- 我的留言 -->
    <div v-if="activeTab === 'my'" class="my-section">
      <div v-if="!myComplaints.length" class="empty-state">
        <div class="empty-icon">📝</div>
        <div>暂无留言记录</div>
      </div>
      <div v-else class="complaint-list">
        <div v-for="item in myComplaints" :key="item.id" class="complaint-card my">
          <div class="complaint-header">
            <span class="category-badge">{{ getCategoryLabel(item.category) }}</span>
            <span :class="['status-badge', item.status]">{{ getStatusLabel(item.status) }}</span>
            <span class="time">{{ formatTime(item.created_at) }}</span>
          </div>
          <h3 class="complaint-title">{{ item.title }}</h3>
          <p class="complaint-content">{{ item.content }}</p>
          
          <div v-if="item.reply_content" class="reply-section">
            <div class="reply-header">
              <span class="reply-label">{{ item.reply_type === 'public' ? '📢 公开回复' : '🔒 私密回复' }}</span>
              <span class="reply-time">{{ formatTime(item.replied_at) }}</span>
            </div>
            <p class="reply-content">{{ item.reply_content }}</p>
            
            <div class="resolve-buttons">
              <button 
                :class="['resolve-btn', { active: item.is_resolved === 1 }]"
                @click="markAsResolved(item.id, true)"
              >
                ✅ 问题已解决
              </button>
              <button 
                :class="['resolve-btn', { active: item.is_resolved === 0 }]"
                @click="markAsResolved(item.id, false)"
              >
                ❌ 问题未解决
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { ElMessage } from 'element-plus'
import { complaintApi } from '@/api'

const activeTab = ref<'submit' | 'public' | 'my'>('submit')
const submitting = ref(false)

const complaintForm = reactive({
  title: '',
  content: '',
  category: ''
})

const publicComplaints = ref<any[]>([])
const myComplaints = ref<any[]>([])
const myStats = ref({
  status_stats: [],
  unresolved_count: 0,
  resolved_count: 0
})

const categoryLabels: Record<string, string> = {
  dormitory: '🏠 宿舍问题',
  teaching: '📚 教学问题',
  canteen: '🍽️ 食堂问题',
  discipline: '⚖️ 纪律问题',
  management: '🏢 管理建议',
  other: '📌 其他'
}

const statusLabels: Record<string, string> = {
  pending: '待回复',
  replied: '已回复',
  archived: '已归档',
  resolved: '已解决'
}

function getCategoryLabel(category: string) {
  return categoryLabels[category] || category
}

function getStatusLabel(status: string) {
  return statusLabels[status] || status
}

function formatTime(timeStr: string) {
  if (!timeStr) return ''
  return timeStr.replace('T', ' ')
}

async function submitComplaint() {
  if (!complaintForm.category) {
    ElMessage.warning('请选择问题分类')
    return
  }
  if (!complaintForm.title.trim()) {
    ElMessage.warning('请输入标题')
    return
  }
  if (!complaintForm.content.trim()) {
    ElMessage.warning('请输入详细内容')
    return
  }
  
  submitting.value = true
  try {
    await complaintApi.create({
      title: complaintForm.title,
      content: complaintForm.content,
      category: complaintForm.category
    })
    ElMessage.success('留言提交成功，感谢您的意见！')
    complaintForm.title = ''
    complaintForm.content = ''
    complaintForm.category = ''
  } catch (err: any) {
    ElMessage.error(err.response?.data?.message || '提交失败')
  } finally {
    submitting.value = false
  }
}

async function loadPublicComplaints() {
  try {
    const res = await complaintApi.getPublic()
    publicComplaints.value = res.data || []
  } catch (err) {
    console.error('获取公共留言失败:', err)
  }
}

async function loadMyComplaints() {
  try {
    const res = await complaintApi.getMy()
    myComplaints.value = res.data || []
  } catch (err) {
    console.error('获取我的留言失败:', err)
  }
}

async function loadMyStats() {
  try {
    const res = await complaintApi.getMyStats()
    myStats.value = res.data || { status_stats: [], unresolved_count: 0, resolved_count: 0 }
  } catch (err) {
    console.error('获取统计数据失败:', err)
  }
}

async function markAsResolved(id: number, isResolved: boolean) {
  try {
    await complaintApi.markResolved(id, isResolved)
    ElMessage.success(isResolved ? '已标记为解决' : '已标记为未解决')
    await loadMyComplaints()
    await loadMyStats()
  } catch (err) {
    ElMessage.error('操作失败')
  }
}

// 页面加载时获取统计数据
loadMyStats()
</script>

<style scoped>
.complaint-page {
  width: 100%;
  height: 100%;
  min-height: 100vh;
  margin: 0;
  padding: 20px;
  box-sizing: border-box;
}

.page-header {
  margin-bottom: 24px;
}

.page-header h1 {
  font-size: 24px;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0 0 8px 0;
}

.page-header p {
  font-size: 14px;
  color: var(--text-secondary);
  margin: 0;
}

.stats-grid {
  display: flex;
  gap: 16px;
  margin-bottom: 24px;
}

.stat-card {
  flex: 1;
  background: var(--bg-card);
  border-radius: var(--radius-md);
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 16px;
  box-shadow: var(--shadow-sm);
}

.stat-card.unresolved {
  border-left: 4px solid var(--accent-amber);
}

.stat-card.resolved {
  border-left: 4px solid var(--success);
}

.stat-icon {
  font-size: 28px;
}

.stat-content {
  display: flex;
  flex-direction: column;
}

.stat-value {
  font-size: 24px;
  font-weight: 700;
  color: var(--text-primary);
}

.stat-label {
  font-size: 14px;
  color: var(--text-secondary);
}

.tab-header {
  display: flex;
  gap: 12px;
  margin-bottom: 24px;
}

.tab-btn {
  padding: 12px 32px;
  background: var(--bg-card);
  border: 2px solid var(--border-color);
  border-radius: var(--radius-sm);
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
  color: var(--text-secondary);
}

.tab-btn:hover {
  border-color: var(--brand-primary);
  color: var(--brand-primary);
}

.tab-btn.active {
  background: var(--brand-primary);
  border-color: var(--brand-primary);
  color: #fff;
}

.form-card {
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  padding: 28px;
  box-shadow: var(--shadow-md);
}

.form-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 16px;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 20px;
  padding-bottom: 14px;
  border-bottom: 2px solid var(--border-color);
}

.form-title .tips {
  font-size: 12px;
  font-weight: 400;
  color: var(--brand-primary);
  background: #eff6ff;
  padding: 4px 12px;
  border-radius: 20px;
}

.form-group {
  margin-bottom: 18px;
}

.form-group label {
  display: block;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 8px;
}

.form-group input,
.form-group textarea,
.form-group select {
  width: 100%;
  padding: 14px;
  border: 2px solid var(--border-color);
  border-radius: var(--radius-md);
  font-size: 15px;
  transition: all 0.15s;
  box-sizing: border-box;
}

.form-group input:focus,
.form-group textarea:focus,
.form-group select:focus {
  outline: none;
  border-color: var(--brand-primary);
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
}

.form-group textarea {
  resize: vertical;
  min-height: 120px;
}

.form-group select {
  cursor: pointer;
  background: var(--bg-card);
}

.form-tips {
  background: #fffbeb;
  border: 1px solid #fef3c7;
  border-radius: var(--radius-sm);
  padding: 16px;
  margin-bottom: 20px;
}

.form-tips p {
  font-size: 14px;
  font-weight: 600;
  color: #92400e;
  margin: 0 0 8px 0;
}

.form-tips ul {
  margin: 0;
  padding-left: 20px;
}

.form-tips li {
  font-size: 13px;
  color: #b45309;
  margin-bottom: 4px;
}

.submit-btn {
  width: 100%;
  padding: 16px;
  background: var(--brand-primary);
  border: none;
  border-radius: var(--radius-md);
  font-size: 16px;
  font-weight: 600;
  color: #fff;
  cursor: pointer;
  transition: opacity 0.15s;
}

.submit-btn:hover:not(:disabled) {
  opacity: 0.9;
}

.submit-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.empty-state {
  text-align: center;
  padding: 60px 20px;
  background: var(--bg-card);
  border-radius: var(--radius-lg);
}

.empty-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.empty-state div:last-child {
  font-size: 15px;
  color: var(--text-secondary);
}

.complaint-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.complaint-card {
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  padding: 24px;
  box-shadow: var(--shadow-sm);
  position: relative;
}

.complaint-card.public {
  border-left: 4px solid var(--brand-primary);
}

.complaint-card.my {
  border-left: 4px solid var(--success);
}

.top-badge {
  position: absolute;
  top: 16px;
  right: 16px;
  font-size: 12px;
  font-weight: 600;
  color: var(--accent-amber);
  background: #fffbeb;
  padding: 4px 10px;
  border-radius: 12px;
}

.complaint-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
}

.category-badge {
  font-size: 12px;
  font-weight: 500;
  color: var(--brand-primary);
  background: #eff6ff;
  padding: 4px 10px;
  border-radius: 12px;
}

.status-badge {
  font-size: 12px;
  font-weight: 500;
  padding: 4px 10px;
  border-radius: 12px;
}

.status-badge.pending {
  color: var(--accent-amber);
  background: rgba(245, 158, 11, 0.1);
}

.status-badge.replied {
  color: var(--success);
  background: rgba(16, 185, 129, 0.1);
}

.status-badge.archived {
  color: var(--text-secondary);
  background: rgba(107, 114, 128, 0.1);
}

.status-badge.resolved {
  color: var(--brand-primary);
  background: #eff6ff;
}

.time {
  font-size: 12px;
  color: var(--text-muted);
  margin-left: auto;
}

.complaint-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 10px 0;
}

.complaint-content {
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.7;
  margin: 0;
}

.reply-section {
  margin-top: 20px;
  padding-top: 20px;
  border-top: 2px dashed var(--border-color);
}

.reply-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.reply-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--success);
}

.reply-time {
  font-size: 12px;
  color: var(--text-muted);
}

.reply-content {
  font-size: 14px;
  color: var(--text-primary);
  background: rgba(16, 185, 129, 0.05);
  padding: 14px;
  border-radius: var(--radius-sm);
  line-height: 1.7;
  margin: 0;
}

.resolve-buttons {
  display: flex;
  gap: 12px;
  margin-top: 16px;
}

.resolve-btn {
  padding: 10px 20px;
  border: 2px solid var(--border-color);
  border-radius: var(--radius-sm);
  font-size: 13px;
  font-weight: 500;
  color: var(--text-secondary);
  background: var(--bg-card);
  cursor: pointer;
  transition: all 0.15s;
}

.resolve-btn:hover {
  border-color: var(--brand-primary);
  color: var(--brand-primary);
}

.resolve-btn.active {
  background: var(--brand-primary);
  border-color: var(--brand-primary);
  color: #fff;
}
</style>
