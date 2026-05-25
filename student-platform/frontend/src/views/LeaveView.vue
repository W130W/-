<template>
  <div class="page-container">

    <!-- ===== 学生端：左右分栏 ===== -->
    <template v-if="authStore.isStudent">
      <div class="lv-header">
        <h2>学生请假管理</h2>
        <p class="lv-sub">申请请假，查看审批进度</p>
      </div>

      <div class="lv-split">
        <!-- 左侧：申请表单 -->
        <div class="lv-left">
          <div class="lv-panel-header" style="background:linear-gradient(135deg,#6366f1,#8b5cf6)">
            <span>✍️ 申请请假</span>
          </div>
          <div class="lv-left-body">
            <el-form ref="applyFormRef" :model="applyForm" :rules="applyRules" label-position="top">
              <el-form-item label="请假类型">
                <div class="lv-type-btns">
                  <button v-for="t in leaveTypes" :key="t.value"
                    class="lv-type-btn"
                    :class="{ active: applyForm.leave_type === t.value }"
                    @click="applyForm.leave_type = t.value"
                    type="button">
                    {{ t.icon }} {{ t.label }}
                  </button>
                </div>
              </el-form-item>
              <el-form-item label="请假时间" prop="timeRange">
                <el-date-picker
                  v-model="applyForm.timeRange"
                  type="datetimerange"
                  range-separator="至"
                  start-placeholder="开始时间"
                  end-placeholder="结束时间"
                  style="width:100%"
                  value-format="YYYY-MM-DD HH:mm:ss"
                />
              </el-form-item>
              <el-form-item label="请假原因" prop="reason">
                <el-input
                  v-model="applyForm.reason"
                  type="textarea"
                  :rows="5"
                  placeholder="请详细说明请假原因，例如：身体不适、家庭事务等..."
                  show-word-limit
                  maxlength="300"
                />
              </el-form-item>

              <div class="lv-flow-hint">
                <div class="lv-hint-step">📝 提交申请</div>
                <div class="lv-hint-arrow">→</div>
                <div class="lv-hint-step">👨‍🏫 老师审批</div>
                <div class="lv-hint-arrow">→</div>
                <div class="lv-hint-step">✅ 请假生效</div>
                <div class="lv-hint-arrow">→</div>
                <div class="lv-hint-step">🏫 返校销假</div>
              </div>

              <button class="lv-submit-btn" :class="{ loading: submitting }" @click="handleApply" :disabled="submitting">
                <span v-if="!submitting">📤 提交请假申请</span>
                <span v-else>提交中...</span>
              </button>
            </el-form>
          </div>
        </div>

        <!-- 右侧：历史记录 -->
        <div class="lv-right">
          <div class="lv-panel-header" style="background:linear-gradient(135deg,#1a1a2e,#2d2a6e)">
            <span>📋 请假记录</span>
            <el-select v-model="filterStatus" placeholder="全部" clearable size="small"
              style="width:110px;--el-select-input-color:#fff"
              @change="fetchLeaves">
              <el-option label="待审批" value="pending" />
              <el-option label="已通过" value="approved" />
              <el-option label="已驳回" value="rejected" />
              <el-option label="已撤销" value="cancelled" />
            </el-select>
          </div>
          <div class="lv-right-body" v-loading="loading">
            <el-empty v-if="!leaves.length && !loading" description="暂无请假记录" :image-size="60" />
            <div v-for="leave in leaves" :key="leave.id" class="lv-item">
              <div class="lv-item-bar" :class="`lv-bar-${leave.status}`"></div>
              <div class="lv-item-body">
                <div class="lv-item-top">
                  <span class="lv-type-tag" :class="`lv-type-${leave.leave_type}`">{{ leaveTypeLabel(leave.leave_type) }}</span>
                  <span class="lv-status-tag" :class="`lv-status-${leave.status}`">{{ statusLabel(leave.status) }}</span>
                </div>
                <div class="lv-item-time">📅 {{ formatTime(leave.start_time) }} ~ {{ formatTime(leave.end_time) }}</div>
                <div class="lv-item-reason">{{ leave.reason }}</div>

                <div class="lv-flow">
                  <div class="lv-flow-step" :class="{ done: leave.approver_id, active: leave.status === 'pending' }">
                    <div class="lv-dot"></div>
                    <div>
                      <div class="lv-step-name">老师审批</div>
                      <div class="lv-step-note">{{ leave.approver_note || (leave.approver_id ? '已通过' : '待审批') }}</div>
                    </div>
                  </div>
                  <div class="lv-flow-line" :class="{ done: leave.return_at }"></div>
                  <div class="lv-flow-step" :class="{ done: leave.return_at }">
                    <div class="lv-dot"></div>
                    <div>
                      <div class="lv-step-name">返校销假</div>
                      <div class="lv-step-note">{{ leave.return_at ? formatTime(leave.return_at) : '未销假' }}</div>
                    </div>
                  </div>
                </div>

                <div class="lv-item-actions">
                  <button v-if="leave.status === 'pending'" class="lv-act-btn lv-cancel" @click="handleCancel(leave)">撤销</button>
                  <button v-if="leave.status === 'approved' && !leave.return_at" class="lv-act-btn lv-return" @click="handleReturn(leave)">我已返校</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- ===== 老师端：请假申请 + 审批 ===== -->
    <template v-else-if="authStore.isTeacher">
      <div class="page-header">
        <div>
          <h2>请假管理</h2>
          <p class="header-sub">申请请假及审批学生请假</p>
        </div>
      </div>

      <div class="teacher-leave-container">
        <!-- 左侧：老师请假申请 -->
        <div class="teacher-apply-section">
          <div class="section-header" style="background:linear-gradient(135deg,#6366f1,#8b5cf6)">
            <span>✍️ 申请请假</span>
          </div>
          <div class="section-body">
            <el-form ref="applyFormRef" :model="applyForm" :rules="applyRules" label-position="top">
              <el-form-item label="请假类型">
                <div class="lv-type-btns">
                  <button v-for="t in leaveTypes" :key="t.value"
                    class="lv-type-btn"
                    :class="{ active: applyForm.leave_type === t.value }"
                    @click="applyForm.leave_type = t.value"
                    type="button">
                    {{ t.icon }} {{ t.label }}
                  </button>
                </div>
              </el-form-item>
              <el-form-item label="请假时间" prop="timeRange">
                <el-date-picker
                  v-model="applyForm.timeRange"
                  type="datetimerange"
                  range-separator="至"
                  start-placeholder="开始时间"
                  end-placeholder="结束时间"
                  style="width:100%"
                  value-format="YYYY-MM-DD HH:mm:ss"
                />
              </el-form-item>
              <el-form-item label="请假原因" prop="reason">
                <el-input
                  v-model="applyForm.reason"
                  type="textarea"
                  :rows="5"
                  placeholder="请详细说明请假原因..."
                  show-word-limit
                  maxlength="300"
                />
              </el-form-item>

              <div class="lv-flow-hint">
                <div class="lv-hint-step">📝 提交申请</div>
                <div class="lv-hint-arrow">→</div>
                <div class="lv-hint-step">👨‍💼 系主任审批</div>
                <div class="lv-hint-arrow">→</div>
                <div class="lv-hint-step">✅ 请假生效</div>
              </div>

              <button class="lv-submit-btn" :class="{ loading: submitting }" @click="handleApply" :disabled="submitting">
                <span v-if="!submitting">📤 提交请假申请</span>
                <span v-else>提交中...</span>
              </button>
            </el-form>
          </div>
        </div>

        <!-- 右侧：我的请假记录 + 学生请假审批 -->
        <div class="teacher-manage-section">
          <div class="section-header" style="background:linear-gradient(135deg,#1a1a2e,#2d2a6e)">
            <span>📋 请假记录与审批</span>
            <el-select v-model="filterStatus" placeholder="全部" clearable size="small"
              style="width:110px;--el-select-input-color:#fff"
              @change="fetchLeaves">
              <el-option label="待审批" value="pending" />
              <el-option label="已通过" value="approved" />
              <el-option label="已驳回" value="rejected" />
              <el-option label="已撤销" value="cancelled" />
            </el-select>
          </div>
          <div class="section-body" v-loading="loading">
            <el-empty v-if="!leaves.length && !loading" description="暂无请假记录" :image-size="60" />
            <div v-for="leave in leaves" :key="leave.id" class="leave-card">
              <div class="leave-status-bar" :class="`status-${leave.status}`"></div>
              <div class="leave-body">
                <div class="leave-top">
                  <div class="leave-info">
                    <div class="leave-title">
                      <span class="leave-type-tag" :class="`type-${leave.leave_type}`">{{ leaveTypeLabel(leave.leave_type) }}</span>
                      <span v-if="leave.applicant_type === 'student'" class="applicant-name">学生：{{ leave.applicant_name }}</span>
                      <span v-else class="applicant-name">我</span>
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
                      <div class="step-label">{{ leave.applicant_type === 'student' ? '老师审批' : '系主任审批' }}</div>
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
                  <!-- 老师审批学生请假 -->
                  <template v-if="leave.applicant_type === 'student' && leave.status === 'pending'">
                    <button class="act-btn act-approve" @click="openApproveDialog(leave, true)">✓ 通过</button>
                    <button class="act-btn act-reject" @click="openApproveDialog(leave, false)">✗ 驳回</button>
                  </template>
                  <!-- 老师撤销自己的请假申请 -->
                  <template v-if="leave.applicant_type === 'teacher' && leave.status === 'pending'">
                    <button class="act-btn act-cancel" @click="handleCancel(leave)">撤销申请</button>
                  </template>
                  <!-- 老师销假 -->
                  <template v-if="leave.applicant_type === 'teacher' && leave.status === 'approved' && !leave.return_at">
                    <button class="act-btn act-return" @click="handleReturn(leave)">我已返校</button>
                  </template>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- ===== 系主任端：老师请假管理 ===== -->
    <template v-else-if="authStore.isDepartmentHead">
      <div class="page-header">
        <div>
          <h2>老师请假管理</h2>
          <p class="header-sub">审批本院系老师的请假申请</p>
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

      <el-empty v-if="!leaves.length && !loading" description="暂无老师请假记录" />

      <div class="leave-list" v-loading="loading">
        <div v-for="leave in leaves" :key="leave.id" class="leave-card">
          <div class="leave-status-bar" :class="`status-${leave.status}`"></div>
          <div class="leave-body">
            <div class="leave-top">
              <div class="leave-info">
                <div class="leave-title">
                  <span class="leave-type-tag" :class="`type-${leave.leave_type}`">{{ leaveTypeLabel(leave.leave_type) }}</span>
                  <span class="applicant-name">老师：{{ leave.applicant_name }}</span>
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
                  <div class="step-label">系主任审批</div>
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
    </template>

    <!-- ===== 管理员端 ===== -->
    <template v-else>
      <div class="page-header">
        <div>
          <h2>请假管理</h2>
          <p class="header-sub">管理所有请假申请</p>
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

      <el-empty v-if="!leaves.length && !loading" description="暂无请假记录" />

      <div class="leave-list" v-loading="loading">
        <div v-for="leave in leaves" :key="leave.id" class="leave-card">
          <div class="leave-status-bar" :class="`status-${leave.status}`"></div>
          <div class="leave-body">
            <div class="leave-top">
              <div class="leave-info">
                <div class="leave-title">
                  <span class="leave-type-tag" :class="`type-${leave.leave_type}`">{{ leaveTypeLabel(leave.leave_type) }}</span>
                  <span :class="['applicant-name', leave.applicant_type]">{{ leave.applicant_type === 'student' ? '学生' : '老师' }}：{{ leave.applicant_name }}</span>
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
                  <div class="step-label">{{ leave.applicant_type === 'student' ? '老师审批' : '系主任审批' }}</div>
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
          </div>
        </div>
      </div>
    </template>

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
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import { leaveApi } from '@/api'

const authStore = useAuthStore()
const leaves = ref<any[]>([])
const loading = ref(false)
const submitting = ref(false)
const filterStatus = ref('')
const showApproveDialog = ref(false)
const approvingLeave = ref<any>(null)
const approving = ref(true)
const approveNote = ref('')
const applyFormRef = ref()

const leaveTypes = [
  { value: 'sick', label: '病假', icon: '🤒' },
  { value: 'personal', label: '事假', icon: '📋' },
  { value: 'other', label: '其他', icon: '📌' },
]

const applyForm = reactive({
  leave_type: 'sick',
  timeRange: [],
  reason: ''
})

const applyRules = {
  timeRange: [{ required: true, message: '请选择请假时间', trigger: 'change' }],
  reason: [{ required: true, message: '请填写请假原因', trigger: 'blur' }],
}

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
    const params: any = {}
    if (filterStatus.value) params.status = filterStatus.value
    const res = await leaveApi.getLeaves(params)
    if (res.code === 200) {
      leaves.value = res.data
    }
  } catch (error) {
    ElMessage.error('获取请假记录失败')
  }
  loading.value = false
}

async function handleApply() {
  if (!applyForm.timeRange || applyForm.timeRange.length < 2) {
    ElMessage.error('请选择请假时间')
    return
  }
  if (!applyForm.reason.trim()) {
    ElMessage.error('请填写请假原因')
    return
  }

  submitting.value = true
  try {
    const res = await leaveApi.applyLeave({
      leave_type: applyForm.leave_type,
      start_time: applyForm.timeRange[0],
      end_time: applyForm.timeRange[1],
      reason: applyForm.reason
    })
    if (res.code === 201) {
      ElMessage.success('请假申请已提交')
      applyForm.leave_type = 'sick'
      applyForm.timeRange = []
      applyForm.reason = ''
      fetchLeaves()
    }
  } catch (error) {
    ElMessage.error('提交失败，请重试')
  }
  submitting.value = false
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

async function handleReturn(leave: any) {
  try {
    const res = await leaveApi.returnFromLeave(leave.id)
    if (res.code === 200) {
      ElMessage.success(res.message)
      fetchLeaves()
    }
  } catch (error) {
    ElMessage.error('销假失败')
  }
}

async function handleCancel(leave: any) {
  try {
    const res = await leaveApi.cancelLeave(leave.id)
    if (res.code === 200) {
      ElMessage.success(res.message)
      fetchLeaves()
    }
  } catch (error) {
    ElMessage.error('撤销失败')
  }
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
  font-size: 22px;
  font-weight: 700;
  color: var(--text-primary);
}

.header-sub {
  color: var(--text-secondary);
  margin: 5px 0 0;
}

.filter-bar {
  margin-bottom: 20px;
}

/* ===== 学生端样式 ===== */
.lv-header {
  margin-bottom: 20px;
}

.lv-header h2 {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
  color: var(--text-primary);
}

.lv-sub {
  color: var(--text-secondary);
  margin: 5px 0 0;
}

.lv-split {
  display: flex;
  gap: 20px;
}

.lv-left {
  flex: 1;
}

.lv-right {
  flex: 1;
}

.lv-panel-header {
  padding: 15px 20px;
  color: #fff;
  font-weight: bold;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-radius: 8px 8px 0 0;
}

.lv-left-body {
  background: var(--bg-card);
  padding: 20px;
  border-radius: 0 0 var(--radius-sm) var(--radius-sm);
  box-shadow: var(--shadow-sm);
}

.lv-type-btns {
  display: flex;
  gap: 10px;
}

.lv-type-btn {
  flex: 1;
  padding: 12px;
  border: 2px solid var(--border-color);
  border-radius: var(--radius-sm);
  background: var(--bg-card);
  cursor: pointer;
  transition: all 0.15s;
  font-size: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.lv-type-btn:hover {
  border-color: var(--brand-primary);
}

.lv-type-btn.active {
  border-color: var(--brand-primary);
  background: #eff6ff;
  color: var(--brand-primary);
  width: 90px;
}

.lv-flow-hint {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin: 20px 0;
  padding: 15px;
  background: var(--bg-section);
  border-radius: 8px;
  flex-wrap: wrap;
}

.lv-hint-step {
  font-size: 13px;
  color: #666;
}

.lv-hint-arrow {
  color: #ccc;
}

.lv-submit-btn {
  width: 100%;
  padding: 14px;
  background: var(--brand-primary);
  color: #fff;
  border: none;
  border-radius: var(--radius-sm);
  font-size: 16px;
  cursor: pointer;
  transition: opacity 0.15s;
}

.lv-submit-btn:hover:not(:disabled) {
  opacity: 0.9;
}

.lv-submit-btn:disabled,
.lv-submit-btn.loading {
  opacity: 0.7;
  cursor: not-allowed;
}

.lv-right-body {
  background: var(--bg-card);
  border-radius: 0 0 var(--radius-sm) var(--radius-sm);
  box-shadow: var(--shadow-sm);
  max-height: calc(100vh - 280px);
  overflow-y: auto;
}

:deep(.lv-right-body .el-empty) {
  height: 523px;
}

.lv-item {
  display: flex;
  border-bottom: 1px solid var(--border-light);
}

.lv-item:last-child {
  border-bottom: none;
}

.lv-item-bar {
  width: 4px;
  flex-shrink: 0;
}

.lv-bar-pending { background: var(--accent-amber); }
.lv-bar-approved { background: var(--success); }
.lv-bar-rejected { background: var(--danger); }
.lv-bar-cancelled { background: var(--text-muted); }

.lv-item-body {
  flex: 1;
  padding: 16px;
}

.lv-item-top {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}

.lv-type-tag {
  padding: 3px 8px;
  border-radius: 4px;
  font-size: 12px;
}

.lv-type-sick { background: #fef3c7; color: #d97706; }
.lv-type-personal { background: #dbeafe; color: #2563eb; }
.lv-type-other { background: #f3e8ff; color: #7c3aed; }

.lv-status-tag {
  padding: 3px 8px;
  border-radius: 4px;
  font-size: 12px;
}

.lv-status-pending { background: #fef3c7; color: #d97706; }
.lv-status-approved { background: #d1fae5; color: #059669; }
.lv-status-rejected { background: #fee2e2; color: #dc2626; }
.lv-status-cancelled { background: #f3f4f6; color: #6b7280; }

.lv-item-time {
  font-size: 13px;
  color: #666;
  margin-bottom: 8px;
}

.lv-item-reason {
  font-size: 14px;
  color: #333;
  line-height: 1.5;
  margin-bottom: 12px;
}

.lv-flow {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  background: #f8f9fa;
  border-radius: 8px;
  margin-bottom: 12px;
}

.lv-flow-step {
  display: flex;
  align-items: center;
  gap: 8px;
}

.lv-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #e5e7eb;
}

.lv-flow-step.done .lv-dot {
  background: #10b981;
}

.lv-flow-step.active .lv-dot {
  background: #f59e0b;
  animation: pulse 1s infinite;
}

@keyframes pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.2); }
}

.lv-flow-step div:last-child {
  display: flex;
  flex-direction: column;
}

.lv-step-name {
  font-size: 12px;
  font-weight: 500;
  color: #333;
}

.lv-step-note {
  font-size: 11px;
  color: #999;
}

.lv-flow-line {
  width: 30px;
  height: 2px;
  background: #e5e7eb;
}

.lv-flow-line.done {
  background: #10b981;
}

.lv-item-actions {
  display: flex;
  gap: 10px;
}

.lv-act-btn {
  padding: 6px 12px;
  border: none;
  border-radius: 4px;
  font-size: 12px;
  cursor: pointer;
  transition: opacity 0.3s;
}

.lv-act-btn:hover {
  opacity: 0.8;
}

.lv-cancel {
  background: #f3f4f6;
  color: #6b7280;
}

.lv-return {
  background: #d1fae5;
  color: #059669;
}

/* ===== 老师端样式 ===== */
.teacher-leave-container {
  display: flex;
  gap: 20px;
}

.teacher-apply-section,
.teacher-manage-section {
  flex: 1;
}

.section-header {
  padding: 15px 20px;
  color: #fff;
  font-weight: bold;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-radius: 8px 8px 0 0;
}

.section-body {
  background: var(--bg-card);
  padding: 20px;
  border-radius: 0 0 var(--radius-sm) var(--radius-sm);
  box-shadow: var(--shadow-sm);
  max-height: calc(100vh - 200px);
  min-height: 498px;
  overflow-y: auto;
}

/* ===== 通用审批样式 ===== */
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

.type-sick { background: #fef3c7; color: #d97706; }
.type-personal { background: #dbeafe; color: #2563eb; }
.type-other { background: #f3e8ff; color: #7c3aed; }

.applicant-name {
  font-size: 14px;
  color: #333;
  font-weight: 500;
}

.leave-time {
  font-size: 13px;
  color: #666;
  margin-bottom: 8px;
}

.leave-reason {
  font-size: 14px;
  color: #333;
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
  background: #f8f9fa;
  border-radius: 8px;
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
  background: #e5e7eb;
}

.flow-step.done .step-dot {
  background: #10b981;
}

.flow-step.active .step-dot {
  background: #f59e0b;
  animation: pulse 1s infinite;
}

.flow-step div:last-child {
  display: flex;
  flex-direction: column;
}

.step-label {
  font-size: 12px;
  font-weight: 500;
  color: #333;
}

.step-note {
  font-size: 11px;
  color: #999;
}

.flow-line {
  width: 30px;
  height: 2px;
  background: #e5e7eb;
}

.flow-line.done {
  background: #10b981;
}

.leave-actions {
  display: flex;
  gap: 10px;
}

.act-btn {
  padding: 6px 14px;
  border: none;
  border-radius: 4px;
  font-size: 13px;
  cursor: pointer;
  transition: opacity 0.3s;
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

.act-record {
  background: var(--brand-primary);
  color: #fff;
}

.act-cancel {
  background: #f3f4f6;
  color: #6b7280;
}

.act-return {
  background: #d1fae5;
  color: #059669;
}
</style>
