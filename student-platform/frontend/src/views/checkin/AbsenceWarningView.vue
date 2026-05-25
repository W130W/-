<template>
  <div class="absence-warning-page">
    <div class="page-header">
      <div class="header-top">
        <button class="back-btn" @click="handleBack">
          ← 返回
        </button>
        <div class="header-title">
          <h1>缺勤预警管理</h1>
        </div>
      </div>
      <p class="header-desc">查看和处理学生缺勤预警信息</p>
    </div>

    <div class="warning-stats">
      <div class="stat-item stat-pending">
        <div class="stat-value">{{ warningList.length }}</div>
        <div class="stat-label">待处理预警</div>
      </div>
      <div class="stat-item stat-solved">
        <div class="stat-value">{{ solvedCount }}</div>
        <div class="stat-label">已解决</div>
      </div>
    </div>

    <div v-if="warningList.length > 0" class="clear-all-section">
      <button 
        class="clear-all-btn" 
        @click="handleClearAll"
        :disabled="clearingAll"
      >
        {{ clearingAll ? '清除中...' : '清除所有预警' }}
      </button>
      <span class="clear-all-hint">清除后，新的缺勤预警会再次显示</span>
    </div>

    <div class="warning-list-container">
      <div class="list-header">
        <span class="list-title">缺勤学生列表</span>
        <button class="refresh-btn" @click="loadData" :disabled="loading">
          {{ loading ? '加载中...' : '刷新' }}
        </button>
      </div>

      <div v-if="!warningList.length && !loading" class="empty-state">
        <div class="empty-title">暂无缺勤预警</div>
        <div class="empty-desc">所有学生都已按时签到</div>
      </div>

      <div v-if="loading" class="loading-state">
        <div class="loading-spinner"></div>
        <span>加载中...</span>
      </div>

      <div v-else class="warning-card-list">
        <div v-for="student in warningList" :key="student.student_id" class="warning-card">
          <div class="card-header">
            <div class="student-info">
              <div class="student-name">{{ student.real_name }}</div>
              <div class="student-meta">
                <span class="meta-item">学号：{{ student.username }}</span>
                <span class="meta-item">班级：{{ student.class_name }}</span>
              </div>
            </div>
            <div class="warning-badge" :class="{ 'high-risk': student.consecutive_absent >= 3 }">
              连续缺勤 {{ student.consecutive_absent }} 天
            </div>
          </div>

          <div class="card-body">
            <div class="absent-dates">
              <span class="dates-label">缺勤日期：</span>
              <el-tag v-for="date in student.absent_dates" :key="date" type="danger" size="small">
                {{ date }}
              </el-tag>
            </div>
          </div>

          <div class="card-footer">
            <button 
              v-if="!student.is_solved" 
              class="solve-btn" 
              @click="handleSolve(student.student_id)"
              :disabled="solvingId === student.student_id"
            >
              {{ solvingId === student.student_id ? '处理中...' : '标记已解决' }}
            </button>
            <span v-else class="solved-tag">已解决</span>
          </div>
        </div>
      </div>

      <div v-if="solvedList.length" class="solved-section">
        <div class="section-header">
          <span class="section-title">已解决记录（7天内）</span>
        </div>
        <div class="solved-card-list">
          <div v-for="student in solvedList" :key="student.student_id" class="solved-card">
            <div class="solved-student-info">
              <span class="solved-name">{{ student.real_name }}</span>
              <span class="solved-date">解决时间：{{ student.solved_at }}</span>
            </div>
            <button class="unsolve-btn" @click="handleUnsolve(student.student_id)" :disabled="unsolvingId === student.student_id">
              {{ unsolvingId === student.student_id ? '撤销中...' : '撤销' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <el-message v-if="message" :type="messageType" :show-close="true">
      {{ message }}
    </el-message>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { checkinApi } from '@/api'

const warningList = ref<any[]>([])
const solvedList = ref<any[]>([])
const loading = ref(false)
const solvingId = ref<number | null>(null)
const unsolvingId = ref<number | null>(null)
const clearingAll = ref(false)
const message = ref('')
const messageType = ref<'success' | 'error'>('success')

const solvedCount = computed(() => solvedList.value.length)

const showMessage = (msg: string, type: 'success' | 'error' = 'success') => {
  message.value = msg
  messageType.value = type
  setTimeout(() => {
    message.value = ''
  }, 3000)
}

const loadData = async () => {
  loading.value = true
  try {
    const res: any = await checkinApi.getAbsenceWarningList()
    const data = res.data || []
    warningList.value = data.filter((item: any) => !item.is_solved)
    solvedList.value = data.filter((item: any) => item.is_solved).slice(0, 10)
  } catch (err) {
    console.error('加载数据失败:', err)
    showMessage('加载数据失败，请刷新重试', 'error')
    warningList.value = []
    solvedList.value = []
  } finally {
    loading.value = false
  }
}

const handleSolve = async (studentId: number) => {
  solvingId.value = studentId
  try {
    await checkinApi.solveAbsenceWarning(studentId)
    showMessage('已成功标记为已解决')
    loadData()
  } catch (err: any) {
    const errorMsg = err.response?.data?.message || '标记失败，请重试'
    showMessage(errorMsg, 'error')
  } finally {
    solvingId.value = null
  }
}

const handleUnsolve = async (studentId: number) => {
  unsolvingId.value = studentId
  try {
    await checkinApi.unsolveAbsenceWarning(studentId)
    showMessage('已撤销解决状态')
    loadData()
  } catch (err) {
    console.error('撤销失败:', err)
    showMessage('撤销失败，请重试', 'error')
  } finally {
    unsolvingId.value = null
  }
}

const handleClearAll = async () => {
  if (!confirm(`确定要清除所有 ${warningList.value.length} 条缺勤预警吗？\n\n清除后，如果学生继续缺勤，新的预警会再次显示。`)) {
    return
  }
  
  clearingAll.value = true
  try {
    // 获取所有待处理的预警学生ID
    const studentIds = warningList.value.map(s => s.student_id)
    
    // 批量标记为已解决
    const promises = studentIds.map(id => checkinApi.solveAbsenceWarning(id))
    await Promise.all(promises)
    
    showMessage(`已成功清除 ${studentIds.length} 条预警`)
    loadData()
  } catch (err) {
    console.error('批量清除失败:', err)
    showMessage('清除失败，请重试', 'error')
  } finally {
    clearingAll.value = false
  }
}

const handleBack = () => {
  window.history.back()
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.absence-warning-page {
  padding: 24px;
  max-width: 900px;
  margin: 0 auto;
}

.page-header {
  margin-bottom: 24px;
}

.header-top {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 8px;
}

.back-btn {
  padding: 8px 16px;
  background: var(--bg-section, #f9fafb);
  border: none;
  border-radius: var(--radius-sm, 6px);
  cursor: pointer;
  color: var(--text-primary, #111827);
  font-size: 14px;
  transition: background 0.15s;
  flex-shrink: 0;
}

.back-btn:hover {
  background: var(--border-color, #e5e7eb);
}

.header-title {
  display: flex;
  align-items: center;
  gap: 12px;
}

h1 {
  font-size: 22px;
  font-weight: 700;
  color: var(--text-primary, #111827);
  margin: 0;
}

.header-desc {
  color: var(--text-secondary, #6b7280);
  margin: 0;
}

.warning-stats {
  display: flex;
  gap: 16px;
  margin-bottom: 24px;
}

.stat-item {
  flex: 1;
  border-radius: var(--radius-md, 8px);
  padding: 20px;
  text-align: center;
  color: white;
}

.stat-pending {
  background: var(--danger, #dc2626);
}

.stat-solved {
  background: var(--success, #059669);
}

.stat-value {
  font-size: 30px;
  font-weight: 700;
}

.stat-label {
  font-size: 14px;
  opacity: 0.9;
}

.clear-all-section {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 20px;
  padding: 0 4px;
}

.clear-all-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  background: var(--warning, #d97706);
  color: white;
  border: none;
  border-radius: var(--radius-sm, 6px);
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: opacity 0.15s;
}

.clear-all-btn:hover:not(:disabled) {
  opacity: 0.9;
}

.clear-all-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.clear-all-hint {
  font-size: 13px;
  color: var(--text-secondary, #6b7280);
}

.warning-list-container {
  background: var(--bg-card, #ffffff);
  border-radius: var(--radius-lg, 12px);
  box-shadow: var(--shadow-sm, 0 1px 2px rgba(0,0,0,0.04));
  border: 1px solid var(--border-color, #e5e7eb);
  overflow: hidden;
}

.list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 20px;
  border-bottom: 1px solid var(--border-light, #f3f4f6);
}

.list-title {
  font-weight: 600;
  color: var(--text-primary, #111827);
}

.refresh-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border: none;
  background: var(--bg-section, #f9fafb);
  border-radius: var(--radius-sm, 6px);
  cursor: pointer;
  color: var(--text-secondary, #6b7280);
  font-size: 14px;
  transition: background 0.15s;
}

.refresh-btn:hover:not(:disabled) {
  background: var(--border-color, #e5e7eb);
}

.refresh-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.empty-state {
  padding: 60px 20px;
  text-align: center;
}

.empty-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-primary, #111827);
  margin-bottom: 8px;
}

.empty-desc {
  color: var(--text-secondary, #6b7280);
}

.loading-state {
  padding: 40px;
  text-align: center;
  color: var(--text-secondary, #6b7280);
}

.loading-spinner {
  width: 32px;
  height: 32px;
  border: 3px solid var(--border-color, #e5e7eb);
  border-top: 3px solid var(--danger, #dc2626);
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 12px;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.warning-card-list {
  padding: 12px;
}

.warning-card {
  background: #fffbeb;
  border: 1px solid #fef3c7;
  border-radius: var(--radius-md, 8px);
  padding: 16px;
  margin-bottom: 10px;
}

.warning-card:last-child {
  margin-bottom: 0;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 12px;
}

.student-info {
  flex: 1;
}

.student-name {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary, #111827);
  margin-bottom: 4px;
}

.student-meta {
  display: flex;
  gap: 16px;
  font-size: 13px;
  color: var(--text-secondary, #6b7280);
}

.meta-item {
  display: flex;
  align-items: center;
}

.warning-badge {
  background: #fef3c7;
  color: var(--warning, #d97706);
  padding: 5px 10px;
  border-radius: 16px;
  font-size: 12px;
  font-weight: 600;
}

.warning-badge.high-risk {
  background: #fef2f2;
  color: var(--danger, #dc2626);
}

.card-body {
  margin-bottom: 12px;
}

.absent-dates {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.dates-label {
  font-size: 13px;
  color: var(--text-secondary, #6b7280);
}

.card-footer {
  display: flex;
  justify-content: flex-end;
}

.solve-btn {
  padding: 8px 20px;
  background: var(--success, #059669);
  color: white;
  border: none;
  border-radius: var(--radius-sm, 6px);
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: opacity 0.15s;
}

.solve-btn:hover:not(:disabled) {
  opacity: 0.9;
}

.solve-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.solved-tag {
  color: var(--success, #059669);
  font-weight: 500;
  font-size: 14px;
}

.solved-section {
  border-top: 1px solid var(--border-light, #f3f4f6);
  padding: 16px 20px;
}

.section-header {
  margin-bottom: 12px;
}

.section-title {
  font-weight: 600;
  color: var(--text-secondary, #6b7280);
  font-size: 14px;
}

.solved-card-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.solved-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: var(--bg-section, #f9fafb);
  border-radius: var(--radius-sm, 6px);
}

.solved-student-info {
  display: flex;
  flex-direction: column;
}

.solved-name {
  font-weight: 500;
  color: var(--text-primary, #111827);
}

.solved-date {
  font-size: 12px;
  color: var(--text-muted, #9ca3af);
}

.unsolve-btn {
  padding: 6px 12px;
  background: transparent;
  border: 1px solid var(--border-color, #d1d5db);
  border-radius: var(--radius-sm, 6px);
  cursor: pointer;
  font-size: 12px;
  color: var(--text-secondary, #6b7280);
  transition: all 0.15s;
}

.unsolve-btn:hover:not(:disabled) {
  background: var(--bg-section, #f9fafb);
  border-color: var(--text-muted, #9ca3af);
}

.unsolve-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>