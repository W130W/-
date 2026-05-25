<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h2>审批学生请假</h2>
        <p class="header-sub">审批自己班级学生的请假申请</p>
      </div>
    </div>

    <div class="filter-bar">
      <el-select v-model="filterStatus" placeholder="全部状态" clearable style="width:150px" @change="fetchLeaves">
        <el-option label="待审批" value="pending" />
        <el-option label="已通过" value="approved" />
        <el-option label="已驳回" value="rejected" />
        <el-option label="已撤销" value="cancelled" />
      </el-select>
    </div>

    <el-empty v-if="!leaves.length && !loading" description="暂无学生请假记录" />

    <div class="leave-list" v-loading="loading">
      <div v-for="leave in leaves" :key="leave.id" class="leave-card">
        <div class="leave-status-bar" :class="`status-${leave.status}`"></div>
        <div class="leave-body">
          <div class="leave-top">
            <div class="leave-info">
              <div class="leave-title">
                <span class="leave-type-tag" :class="`type-${leave.leave_type}`">{{ leaveTypeLabel(leave.leave_type) }}</span>
                <span class="applicant-name">学生：{{ leave.applicant_name }}</span>
                <span v-if="leave.class_name" class="class-name">{{ leave.class_name }}</span>
              </div>
              <div class="leave-time">📅 {{ formatTime(leave.start_time) }} ~ {{ formatTime(leave.end_time) }}</div>
              <div class="leave-reason">{{ leave.reason }}</div>
            </div>
            <div class="leave-status-area">
              <div class="status-badge" :class="`status-${leave.status}`">{{ statusLabel(leave.status) }}</div>
            </div>
          </div>
          <div class="approval-flow">
            <div class="flow-step" :class="{ done: leave.approver_id, active: leave.status === 'pending' }">
              <div class="step-dot"></div>
              <div class="step-info">
                <div class="step-label">老师审批</div>
                <div class="step-note">{{ leave.approver_note || (leave.approver_id ? '已通过' : '待审批') }}</div>
              </div>
            </div>
            <div class="flow-line" :class="{ done: leave.return_at }"></div>
            <div class="flow-step" :class="{ done: leave.return_at }">
              <div class="step-dot"></div>
              <div class="step-info">
                <div class="step-label">返校销假</div>
                <div class="step-note">{{ leave.return_at ? formatTime(leave.return_at) : '未销假' }}</div>
              </div>
            </div>
          </div>
          <div class="leave-actions">
            <template v-if="leave.status === 'pending'">
              <button class="act-btn act-approve" @click="openApproveDialog(leave, true)">✓ 通过</button>
              <button class="act-btn act-reject" @click="openApproveDialog(leave, false)">✗ 驳回</button>
            </template>
          </div>
        </div>
      </div>
    </div>

    <!-- 审批弹窗 -->
    <el-dialog v-model="showApproveDialog" :title="approving ? '通过请假' : '驳回请假'" width="400px">
      <el-input v-model="approveNote" type="textarea" :rows="3" :placeholder="approving ? '审批备注（可选）' : '请填写驳回原因'" />
      <template #footer>
        <el-button @click="showApproveDialog = false">取消</el-button>
        <el-button :type="approving ? 'primary' : 'danger'" :loading="submitting" @click="handleApprove">
          {{ approving ? '确认通过' : '确认驳回' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { leaveApi } from '@/api'

const leaves = ref<any[]>([])
const loading = ref(false)
const submitting = ref(false)
const filterStatus = ref('')
const showApproveDialog = ref(false)
const approvingLeave = ref<any>(null)
const approving = ref(true)
const approveNote = ref('')

const leaveTypes = [
  { value: 'sick', label: '病假', icon: '🤒' },
  { value: 'personal', label: '事假', icon: '📋' },
  { value: 'other', label: '其他', icon: '📌' },
]

function leaveTypeLabel(type: string) {
  const found = leaveTypes.find(t => t.value === type)
  return found ? found.label : type
}

function statusLabel(status: string) {
  const labels: Record<string, string> = {
    pending: '待审批',
    approved: '已通过',
    rejected: '已驳回',
    cancelled: '已撤销'
  }
  return labels[status] || status
}

function formatTime(time: string) {
  if (!time) return ''
  return time.replace('T', ' ').substring(0, 16)
}

async function fetchLeaves() {
  loading.value = true
  try {
    const params: any = { status: 'pending' }
    if (filterStatus.value) params.status = filterStatus.value
    const res = await leaveApi.getStudentLeavesForTeacher(params)
    if (res.code === 200) {
      leaves.value = res.data
    }
  } catch (error) {
    ElMessage.error('获取学生请假记录失败')
  }
  loading.value = false
}

function openApproveDialog(leave: any, isApprove: boolean) {
  approvingLeave.value = leave
  approving.value = isApprove
  approveNote.value = ''
  showApproveDialog.value = true
}

async function handleApprove() {
  if (!approvingLeave.value) return
  submitting.value = true
  try {
    const res = await leaveApi.approveLeave(approvingLeave.value.id, {
      approved: approving.value,
      note: approveNote.value
    })
    if (res.code === 200) {
      ElMessage.success(res.message)
      showApproveDialog.value = false
      fetchLeaves()
    }
  } catch (error) {
    ElMessage.error('操作失败，请重试')
  }
  submitting.value = false
}

onMounted(() => {
  fetchLeaves()
})
</script>

<style scoped>
.page-container {
  padding: 20px;
  min-height: calc(100vh - 60px);
}

.page-header {
  margin-bottom: 20px;
}

.page-header h2 {
  margin: 0;
  font-size: 24px;
  color: var(--text-primary);
}

.header-sub {
  color: var(--text-secondary);
  margin: 5px 0 0;
}

.filter-bar {
  margin-bottom: 20px;
}

.leave-list {
  display: grid;
  gap: 16px;
}

.leave-card {
  background: var(--bg-card);
  border-radius: var(--radius-sm);
  box-shadow: var(--shadow-sm);
  overflow: hidden;
}

.leave-status-bar {
  height: 4px;
}

.status-pending { background: var(--accent-amber); }
.status-approved { background: var(--success); }
.status-rejected { background: var(--danger); }
.status-cancelled { background: var(--text-muted); }

.leave-body {
  padding: 16px;
}

.leave-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 12px;
}

.leave-title {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.leave-type-tag {
  padding: 3px 8px;
  border-radius: 4px;
  font-size: 12px;
}

.type-sick { background: #fef3c7; color: var(--accent-amber); }
.type-personal { background: #dbeafe; color: #2563eb; }
.type-other { background: #f3e8ff; color: #7c3aed; }

.applicant-name {
  font-size: 14px;
  color: var(--text-primary);
  font-weight: 500;
}

.class-name {
  font-size: 12px;
  color: var(--text-secondary);
  padding: 2px 8px;
  background: var(--bg-section);
  border-radius: 4px;
}

.leave-time {
  font-size: 13px;
  color: var(--text-secondary);
  margin-bottom: 8px;
}

.leave-reason {
  font-size: 14px;
  color: var(--text-primary);
  line-height: 1.5;
  margin-bottom: 12px;
}

.status-badge {
  padding: 4px 10px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 500;
}

.leave-status-area {
  flex-shrink: 0;
}

.approval-flow {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  background: var(--bg-section);
  border-radius: var(--radius-sm);
  margin-bottom: 12px;
}

.flow-step {
  display: flex;
  align-items: center;
  gap: 8px;
}

.step-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--border-color);
}

.flow-step.done .step-dot {
  background: var(--success);
}

.flow-step.active .step-dot {
  background: var(--accent-amber);
  animation: pulse 1s infinite;
}

@keyframes pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.2); }
}

.flow-step div:last-child {
  display: flex;
  flex-direction: column;
}

.step-label {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-primary);
}

.step-note {
  font-size: 11px;
  color: var(--text-muted);
}

.flow-line {
  width: 30px;
  height: 2px;
  background: var(--border-color);
}

.flow-line.done {
  background: var(--success);
}

.leave-actions {
  display: flex;
  gap: 10px;
}

.act-btn {
  padding: 6px 14px;
  border: none;
  border-radius: var(--radius-sm);
  font-size: 13px;
  cursor: pointer;
  transition: opacity 0.15s;
}

.act-btn:hover {
  opacity: 0.8;
}

.act-approve {
  background: var(--success);
  color: #fff;
}

.act-reject {
  background: var(--danger);
  color: #fff;
}
</style>