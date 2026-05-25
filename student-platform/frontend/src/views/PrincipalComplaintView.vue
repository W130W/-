<template>
  <div class="principal-complaint-page">
    <div class="page-header">
      <h1>📊 匿名意见箱管理</h1>
      <p>管理学生匿名留言，及时回复并处理各类问题</p>
    </div>

    <!-- 统计卡片 -->
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon">📝</div>
        <div class="stat-content">
          <div class="stat-value">{{ stats.month_count || 0 }}</div>
          <div class="stat-label">本月留言</div>
        </div>
      </div>
      <div class="stat-card pending">
        <div class="stat-icon">⏳</div>
        <div class="stat-content">
          <div class="stat-value">{{ pendingCount || 0 }}</div>
          <div class="stat-label">待处理</div>
        </div>
      </div>
      <div class="stat-card overdue">
        <div class="stat-icon">⚠️</div>
        <div class="stat-content">
          <div class="stat-value">{{ stats.pending_overdue || 0 }}</div>
          <div class="stat-label">未解决</div>
        </div>
      </div>
      <div class="stat-card resolved">
        <div class="stat-icon">✅</div>
        <div class="stat-content">
          <div class="stat-value">{{ resolvedCount }}</div>
          <div class="stat-label">已解决</div>
        </div>
      </div>
    </div>

    <!-- 问题分类统计 -->
    <div class="category-chart">
      <h3>📈 问题分类统计</h3>
      <div class="chart-bars">
        <div v-for="item in stats.category_stats" :key="item.category" class="chart-bar-item">
          <span class="bar-label">{{ getCategoryLabel(item.category) }}</span>
          <div class="bar-container">
            <div class="bar" :style="{ width: getBarWidth(item.count) + '%' }"></div>
          </div>
          <span class="bar-count">{{ item.count }}</span>
        </div>
      </div>
    </div>

    <!-- 筛选和列表 -->
    <div class="list-section">
      <div class="filter-bar">
        <div class="filter-group">
          <select v-model="filterStatus" @change="loadComplaints">
            <option value="all">全部状态</option>
            <option value="pending">待回复</option>
            <option value="replied">已回复</option>
            <option value="archived">已归档</option>
            <option value="resolved">已解决</option>
          </select>
        </div>
        <div class="filter-group">
          <select v-model="filterCategory" @change="loadComplaints">
            <option value="all">全部分类</option>
            <option value="dormitory">宿舍问题</option>
            <option value="teaching">教学问题</option>
            <option value="canteen">食堂问题</option>
            <option value="discipline">纪律问题</option>
            <option value="management">管理建议</option>
            <option value="other">其他</option>
          </select>
        </div>
      </div>

      <div v-if="!complaints.length" class="empty-state">
        <div class="empty-icon">📭</div>
        <div>暂无留言</div>
      </div>

      <div v-else class="complaint-table">
        <table>
          <thead>
            <tr>
              <th>标题</th>
              <th>分类</th>
              <th>状态</th>
              <th>提交时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in complaints" :key="item.id">
              <td class="title-cell">
                <span v-if="item.is_top" class="top-icon">🔝</span>
                {{ item.title }}
              </td>
              <td><span :class="['category-tag', item.category]">{{ getCategoryLabel(item.category) }}</span></td>
              <td><span :class="['status-tag', item.status]">{{ getStatusLabel(item.status) }}</span></td>
              <td>{{ formatTime(item.created_at) }}</td>
              <td class="actions-cell">
                <button class="action-btn view" @click="viewComplaint(item)">查看</button>
                <button v-if="item.status === 'pending'" class="action-btn reply" @click="openReplyModal(item)">回复</button>
                <button class="action-btn" :class="item.is_top ? 'untop' : 'top'" @click="toggleTop(item.id)">{{ item.is_top ? '取消置顶' : '置顶' }}</button>
                <button class="action-btn delete" @click="deleteComplaint(item.id)">删除</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 查看详情弹窗 -->
    <div v-if="viewModal.visible" class="modal-overlay" @click.self="closeViewModal">
      <div class="modal-content">
        <div class="modal-header">
          <h3>留言详情</h3>
          <button class="close-btn" @click="closeViewModal">✕</button>
        </div>
        <div class="modal-body">
          <div class="detail-row">
            <label>标题</label>
            <span>{{ viewModal.data?.title }}</span>
          </div>
          <div class="detail-row">
            <label>分类</label>
            <span>{{ getCategoryLabel(viewModal.data?.category) }}</span>
          </div>
          <div class="detail-row">
            <label>状态</label>
            <span :class="['status-tag', viewModal.data?.status]">{{ getStatusLabel(viewModal.data?.status) }}</span>
          </div>
          <div class="detail-row">
            <label>提交时间</label>
            <span>{{ formatTime(viewModal.data?.created_at) }}</span>
          </div>
          <div class="detail-row full">
            <label>内容</label>
            <p>{{ viewModal.data?.content }}</p>
          </div>
          <div v-if="viewModal.data?.reply_content" class="reply-detail">
            <div class="reply-header">
              <span class="reply-label">{{ viewModal.data?.reply_type === 'public' ? '📢 公开回复' : '🔒 私密回复' }}</span>
              <span class="reply-time">{{ formatTime(viewModal.data?.replied_at) }}</span>
            </div>
            <p>{{ viewModal.data?.reply_content }}</p>
            <span class="reply-by">回复人：{{ viewModal.data?.reply_by_name }}</span>
          </div>
        </div>
        <div class="modal-footer">
          <button v-if="viewModal.data?.status === 'pending'" class="btn-primary" @click="openReplyModal(viewModal.data)">回复</button>
          <button class="btn-secondary" @click="closeViewModal">关闭</button>
        </div>
      </div>
    </div>

    <!-- 回复弹窗 -->
    <div v-if="replyModal.visible" class="modal-overlay" @click.self="closeReplyModal">
      <div class="modal-content reply-modal">
        <div class="modal-header">
          <h3>回复留言</h3>
          <button class="close-btn" @click="closeReplyModal">✕</button>
        </div>
        <div class="modal-body">
          <div class="reply-preview">
            <p class="preview-title">{{ replyModal.data?.title }}</p>
            <p class="preview-content">{{ replyModal.data?.content }}</p>
          </div>
          
          <div class="reply-type">
            <label>回复类型</label>
            <div class="type-options">
              <button 
                :class="['type-btn', { active: replyType === 'public' }]"
                @click="replyType = 'public'"
              >
                📢 公开回复（全体可见）
              </button>
              <button 
                :class="['type-btn', { active: replyType === 'private' }]"
                @click="replyType = 'private'"
              >
                🔒 私密回复（仅本人可见）
              </button>
            </div>
          </div>
          
          <div class="reply-form">
            <label>回复内容 *</label>
            <textarea v-model="replyContent" placeholder="请输入回复内容..." rows="5"></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn-primary" @click="submitReply">提交回复</button>
          <button class="btn-secondary" @click="closeReplyModal">取消</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { complaintApi } from '@/api'

const complaints = ref<any[]>([])
const stats = reactive({
  month_count: 0,
  status_stats: [],
  category_stats: [],
  top_issues: [],
  pending_overdue: 0
})
const pendingCount = ref(0)

const filterStatus = ref('all')
const filterCategory = ref('all')

const viewModal = reactive({
  visible: false,
  data: null
})

const replyModal = reactive({
  visible: false,
  data: null
})
const replyType = ref<'public' | 'private'>('public')
const replyContent = ref('')

const categoryLabels: Record<string, string> = {
  dormitory: '宿舍问题',
  teaching: '教学问题',
  canteen: '食堂问题',
  discipline: '纪律问题',
  management: '管理建议',
  other: '其他'
}

const statusLabels: Record<string, string> = {
  pending: '待回复',
  replied: '已回复',
  archived: '已归档',
  resolved: '已解决'
}

const resolvedCount = computed(() => {
  return stats.status_stats.find((s: any) => s.status === 'resolved')?.count || 0
})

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

function getBarWidth(count: number) {
  const max = Math.max(...stats.category_stats.map((s: any) => s.count), 1)
  return (count / max) * 100
}

async function loadStats() {
  try {
    const res = await complaintApi.getStats()
    Object.assign(stats, res.data)
  } catch (err) {
    console.error('获取统计数据失败:', err)
  }
}

async function loadPendingCount() {
  try {
    const res = await complaintApi.getPendingCount()
    pendingCount.value = res.data.count
  } catch (err) {
    console.error('获取待处理数量失败:', err)
  }
}

async function loadComplaints() {
  try {
    const params: any = {}
    if (filterStatus.value !== 'all') params.status = filterStatus.value
    if (filterCategory.value !== 'all') params.category = filterCategory.value
    
    const res = await complaintApi.getAll(params)
    complaints.value = res.data || []
  } catch (err) {
    console.error('获取留言列表失败:', err)
  }
}

function viewComplaint(item: any) {
  viewModal.data = item
  viewModal.visible = true
}

function closeViewModal() {
  viewModal.visible = false
  viewModal.data = null
}

function openReplyModal(item: any) {
  replyModal.data = item
  replyModal.visible = true
  replyType.value = 'public'
  replyContent.value = ''
}

function closeReplyModal() {
  replyModal.visible = false
  replyModal.data = null
  replyContent.value = ''
}

async function submitReply() {
  if (!replyContent.value.trim()) {
    ElMessage.warning('请输入回复内容')
    return
  }
  
  try {
    await complaintApi.reply(replyModal.data.id, {
      reply_content: replyContent.value,
      reply_type: replyType.value
    })
    ElMessage.success('回复成功')
    closeReplyModal()
    loadComplaints()
    loadStats()
    loadPendingCount()
  } catch (err: any) {
    ElMessage.error(err.response?.data?.message || '回复失败')
  }
}

async function toggleTop(id: number) {
  try {
    await complaintApi.toggleTop(id)
    ElMessage.success('操作成功')
    loadComplaints()
  } catch (err) {
    ElMessage.error('操作失败')
  }
}

async function deleteComplaint(id: number) {
  if (!confirm('确定要删除这条留言吗？')) return
  
  try {
    await complaintApi.delete(id)
    ElMessage.success('删除成功')
    loadComplaints()
    loadStats()
    loadPendingCount()
  } catch (err) {
    ElMessage.error('删除失败')
  }
}

onMounted(() => {
  loadStats()
  loadPendingCount()
  loadComplaints()
})
</script>

<style scoped>
.principal-complaint-page {
  max-width: 1200px;
  margin: 0 auto;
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
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
  margin-bottom: 24px;
}

.stat-card {
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 16px;
  box-shadow: var(--shadow-sm);
}

.stat-card.pending {
  background: #fef3c7;
}

.stat-card.overdue {
  background: #fee2e2;
}

.stat-card.resolved {
  background: #d1fae5;
}

.stat-icon {
  font-size: 36px;
}

.stat-content {
  flex: 1;
}

.stat-value {
  font-size: 28px;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0;
}

.stat-label {
  font-size: 13px;
  color: var(--text-secondary);
  margin: 4px 0 0 0;
}

.category-chart {
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  padding: 24px;
  margin-bottom: 24px;
  box-shadow: var(--shadow-sm);
}

.category-chart h3 {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 20px 0;
}

.chart-bars {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.chart-bar-item {
  display: flex;
  align-items: center;
  gap: 12px;
}

.bar-label {
  width: 90px;
  font-size: 14px;
  color: var(--text-secondary);
}

.bar-container {
  flex: 1;
  height: 24px;
  background: var(--border-color);
  border-radius: 12px;
  overflow: hidden;
}

.bar {
  height: 100%;
  background: var(--brand-primary);
  border-radius: 12px;
  transition: width 0.3s ease;
}

.bar-count {
  width: 40px;
  font-size: 14px;
  font-weight: 600;
  color: var(--brand-primary);
  text-align: right;
}

.list-section {
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  padding: 24px;
  box-shadow: var(--shadow-sm);
}

.filter-bar {
  display: flex;
  gap: 16px;
  margin-bottom: 20px;
}

.filter-group select {
  padding: 10px 14px;
  border: 2px solid var(--border-color);
  border-radius: var(--radius-sm);
  font-size: 14px;
  cursor: pointer;
  background: var(--bg-card);
}

.empty-state {
  text-align: center;
  padding: 60px 20px;
}

.empty-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.empty-state div:last-child {
  font-size: 15px;
  color: var(--text-secondary);
}

.complaint-table {
  overflow-x: auto;
}

.complaint-table table {
  width: 100%;
  border-collapse: collapse;
}

.complaint-table th,
.complaint-table td {
  padding: 14px 12px;
  text-align: left;
  border-bottom: 1px solid var(--border-light);
}

.complaint-table th {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  background: var(--bg-section);
}

.title-cell {
  font-weight: 500;
  color: var(--text-primary);
}

.top-icon {
  margin-right: 8px;
}

.category-tag {
  font-size: 12px;
  font-weight: 500;
  padding: 4px 10px;
  border-radius: 12px;
  background: #eff6ff;
  color: var(--brand-primary);
}

.status-tag {
  font-size: 12px;
  font-weight: 500;
  padding: 4px 10px;
  border-radius: 12px;
}

.status-tag.pending {
  background: rgba(245, 158, 11, 0.1);
  color: var(--accent-amber);
}

.status-tag.replied {
  background: rgba(16, 185, 129, 0.1);
  color: var(--success);
}

.status-tag.archived {
  background: rgba(107, 114, 128, 0.1);
  color: var(--text-secondary);
}

.status-tag.resolved {
  background: #eff6ff;
  color: var(--brand-primary);
}

.actions-cell {
  display: flex;
  gap: 8px;
}

.action-btn {
  padding: 6px 12px;
  border: none;
  border-radius: var(--radius-sm);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: opacity 0.15s;
}

.action-btn.view {
  background: #e0e7ff;
  color: #4f46e5;
}

.action-btn.reply {
  background: #d1fae5;
  color: #059669;
}

.action-btn.top {
  background: #fef3c7;
  color: #d97706;
}

.action-btn.untop {
  background: var(--bg-section);
  color: var(--text-secondary);
}

.action-btn.delete {
  background: #fee2e2;
  color: var(--danger);
}

.action-btn:hover {
  opacity: 0.8;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  width: 90%;
  max-width: 600px;
  max-height: 80vh;
  overflow-y: auto;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 24px;
  border-bottom: 1px solid var(--border-light);
}

.modal-header h3 {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0;
}

.close-btn {
  width: 32px;
  height: 32px;
  border: none;
  border-radius: var(--radius-sm);
  background: var(--bg-section);
  font-size: 16px;
  cursor: pointer;
  color: var(--text-secondary);
}

.modal-body {
  padding: 24px;
}

.detail-row {
  display: flex;
  margin-bottom: 16px;
}

.detail-row label {
  width: 80px;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-secondary);
}

.detail-row span {
  flex: 1;
  font-size: 14px;
  color: var(--text-primary);
}

.detail-row.full {
  flex-direction: column;
}

.detail-row.full label {
  margin-bottom: 8px;
}

.detail-row.full p {
  margin: 0;
  font-size: 14px;
  color: var(--text-primary);
  line-height: 1.7;
  background: var(--bg-section);
  padding: 14px;
  border-radius: var(--radius-sm);
}

.reply-detail {
  margin-top: 20px;
  padding: 16px;
  background: rgba(16, 185, 129, 0.05);
  border-radius: var(--radius-md);
}

.reply-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.reply-label {
  font-size: 14px;
  font-weight: 600;
  color: var(--success);
}

.reply-time {
  font-size: 12px;
  color: var(--text-muted);
}

.reply-detail p {
  margin: 0 0 10px 0;
  font-size: 14px;
  color: var(--text-primary);
  line-height: 1.7;
}

.reply-by {
  font-size: 12px;
  color: var(--text-muted);
}

.modal-footer {
  display: flex;
  gap: 12px;
  padding: 20px 24px;
  border-top: 1px solid var(--border-light);
  justify-content: flex-end;
}

.btn-primary {
  padding: 12px 24px;
  background: var(--brand-primary);
  border: none;
  border-radius: var(--radius-sm);
  font-size: 14px;
  font-weight: 600;
  color: #fff;
  cursor: pointer;
}

.btn-secondary {
  padding: 12px 24px;
  background: var(--bg-section);
  border: none;
  border-radius: var(--radius-sm);
  font-size: 14px;
  font-weight: 600;
  color: var(--text-secondary);
  cursor: pointer;
}

.reply-modal {
  max-width: 700px;
}

.reply-preview {
  background: var(--bg-section);
  border-radius: var(--radius-md);
  padding: 16px;
  margin-bottom: 20px;
}

.preview-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 8px 0;
}

.preview-content {
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.6;
  margin: 0;
}

.reply-type {
  margin-bottom: 20px;
}

.reply-type label {
  display: block;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 10px;
}

.type-options {
  display: flex;
  gap: 12px;
}

.type-btn {
  flex: 1;
  padding: 14px;
  border: 2px solid var(--border-color);
  border-radius: var(--radius-sm);
  font-size: 14px;
  font-weight: 500;
  color: var(--text-secondary);
  background: var(--bg-card);
  cursor: pointer;
  transition: all 0.15s;
}

.type-btn.active {
  border-color: var(--brand-primary);
  color: var(--brand-primary);
  background: #eff6ff;
}

.reply-form {
  margin-bottom: 0;
}

.reply-form label {
  display: block;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 10px;
}

.reply-form textarea {
  width: 100%;
  padding: 14px;
  border: 2px solid var(--border-color);
  border-radius: var(--radius-md);
  font-size: 14px;
  resize: vertical;
  min-height: 100px;
  box-sizing: border-box;
}

.reply-form textarea:focus {
  outline: none;
  border-color: var(--brand-primary);
}
</style>
