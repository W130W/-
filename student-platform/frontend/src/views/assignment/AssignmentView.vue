<template>
  <div class="page-container">
    <div class="page-header">
      <div class="header-left">
        <h2>成果提交中心</h2>
        <p class="header-sub">查看作业公告，提交你的学习成果</p>
      </div>
      <div class="header-right">
        <el-input
          v-model="keyword"
          placeholder="搜索作业..."
          clearable
          class="search-input"
          :prefix-icon="Search"
          @input="onSearch"
        />
        <button
          v-if="authStore.isStaff"
          class="create-btn"
          @click="openCreateDialog"
        >
          <el-icon><Plus /></el-icon> 发布作业
        </button>
      </div>
    </div>

    <el-empty v-if="!assignments.length && !loading" description="暂无作业公告" />

    <div class="assignment-list" v-loading="loading">
      <div
        v-for="(a, index) in assignments"
        :key="a.id"
        class="assignment-card"
        :style="{ '--accent': accentColors[index % accentColors.length] }"
        @click="router.push(`/assignments/${a.id}`)"
      >
        <div class="card-accent-bar"></div>

        <div class="card-body">
          <div class="card-main">
            <div class="card-top">
              <div class="assignment-title">{{ a.title }}</div>
              <div class="assignment-badges">
                <span v-if="a.zone_name" class="badge badge-zone">{{ a.zone_name }}</span>
                <span :class="['badge', a.is_expired ? 'badge-expired' : 'badge-active']">
                  {{ a.is_expired ? '已截止' : '进行中' }}
                </span>
              </div>
            </div>

            <div class="assignment-desc">{{ a.description }}</div>

            <div class="assignment-meta">
              <span class="meta-item">
                <span class="meta-icon">👨‍🏫</span> {{ a.teacher_name }}
              </span>
              <span v-if="a.start_time" class="meta-item">
                <span class="meta-icon">🕐</span>
                开始：{{ formatDeadline(a.start_time) }}
              </span>
              <span class="meta-item" :class="{ 'meta-expired': a.is_expired }">
                <span class="meta-icon">⏰</span>
                截止：{{ formatDeadline(a.deadline) }}
              </span>
            </div>

            <el-tag v-if="a.attachments" type="success" size="small" style="margin-top:6px">📎 含附件</el-tag>
          </div>

          <div v-if="authStore.isStudent" class="card-status">
            <template v-if="a.my_score !== null && a.my_score !== undefined">
              <div class="score-circle" :style="{ background: scoreColor(a.my_score) }">
                <span class="score-num">{{ a.my_score }}</span>
                <span class="score-label">分</span>
              </div>
            </template>
            <template v-else-if="a.my_is_rejected">
              <div class="status-icon rejected">⚠️</div>
              <div class="status-text" style="color: #f56c6c; font-weight: 600;">被打回</div>
            </template>
            <template v-else-if="a.submission_id">
              <div class="status-icon submitted">📤</div>
              <div class="status-text">已提交</div>
            </template>
            <template v-else-if="!a.is_expired">
              <div class="status-icon pending">📝</div>
              <div class="status-text">待提交</div>
            </template>
            <template v-else>
              <div class="status-icon expired">🔒</div>
              <div class="status-text">已截止</div>
            </template>
          </div>

          <div v-else class="card-status">
            <div class="submit-count">
              <span class="count-num">{{ a.submission_count }}</span>
              <span class="count-label">份提交</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <el-dialog v-model="showCreateDialog" title="发布作业" width="720px" top="5vh">
      <el-form ref="createFormRef" :model="createForm" :rules="createRules" label-width="90px">
        <el-form-item label="作业标题" prop="title">
          <el-input v-model="createForm.title" placeholder="请输入作业标题" />
        </el-form-item>
        <el-form-item label="作业说明">
          <el-input v-model="createForm.description" type="textarea" :rows="2" placeholder="可选，作业的整体说明" />
        </el-form-item>
        <el-form-item label="开始时间">
          <el-date-picker
            v-model="createForm.start_time"
            type="datetime"
            placeholder="可选，不填则立即开始"
            style="width: 100%;"
            value-format="YYYY-MM-DD HH:mm:ss"
          />
        </el-form-item>
        <el-form-item label="截止时间" prop="deadline">
          <el-date-picker
            v-model="createForm.deadline"
            type="datetime"
            placeholder="选择截止时间"
            style="width: 100%;"
            value-format="YYYY-MM-DD HH:mm:ss"
            :disabled-date="(d: Date) => d < new Date()"
          />
        </el-form-item>
        <el-form-item label="作业附件">
          <el-upload
            :auto-upload="false"
            :on-change="handleAttachmentChange"
            :on-remove="handleAttachmentRemove"
            multiple
            :limit="10"
          >
            <el-button size="small">📎 上传附件</el-button>
          </el-upload>
          <div style="font-size:11px;color:#9ca3af;margin-top:4px">支持所有文件格式，最多 10 个文件，每个最大 200MB</div>
        </el-form-item>

        <div class="questions-header">
          <span class="questions-title">📝 题目列表</span>
          <span class="questions-total">总分：{{ questionsTotalScore }} 分</span>
          <el-dropdown trigger="click" @command="addQuestion">
            <el-button type="primary" size="small">＋ 添加题目</el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="single_choice">🔘 单选题</el-dropdown-item>
                <el-dropdown-item command="multiple_choice">☑️ 多选题</el-dropdown-item>
                <el-dropdown-item command="true_false">✅ 判断题</el-dropdown-item>
                <el-dropdown-item command="fill_blank">📝 填空题</el-dropdown-item>
                <el-dropdown-item command="short_answer">📄 简答题</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>

        <div v-if="!createForm.questions.length" class="no-questions">
          暂无题目，请点击"添加题目"按钮添加
        </div>

        <div v-for="(q, qi) in createForm.questions" :key="qi" class="question-item">
          <div class="question-item-header">
            <span class="question-item-num">第 {{ qi + 1 }} 题</span>
            <el-tag size="small" :type="questionTypeTag(q.question_type)">{{ questionTypeLabel(q.question_type) }}</el-tag>
            <el-input-number v-model="q.score" :min="1" :max="500" size="small" style="width:100px;margin-left:auto" />
            <span style="font-size:12px;color:#9ca3af;margin-left:4px">分</span>
            <el-button type="danger" size="small" text @click="createForm.questions.splice(qi, 1)">删除</el-button>
          </div>
          <el-input v-model="q.title" placeholder="请输入题目内容" style="margin-bottom:8px" />

          <template v-if="q.question_type === 'single_choice' || q.question_type === 'multiple_choice'">
            <div v-for="(opt, oi) in q.options" :key="oi" class="option-row">
              <span class="option-letter">{{ String.fromCharCode(65 + oi) }}</span>
              <el-input v-model="q.options[oi]" :placeholder="`选项${String.fromCharCode(65 + oi)}`" style="flex:1" />
              <el-button v-if="q.options.length > 2" type="danger" size="small" text @click="q.options.splice(oi, 1)">✕</el-button>
            </div>
            <el-button size="small" @click="q.options.push('')" v-if="q.options.length < 8">＋ 添加选项</el-button>
            <div class="correct-answer-row">
              <span class="correct-label">正确答案：</span>
              <template v-if="q.question_type === 'single_choice'">
                <el-radio-group v-model="q.correct_answer">
                  <el-radio v-for="(opt, oi) in q.options" :key="oi" :value="String.fromCharCode(65 + oi)">{{ String.fromCharCode(65 + oi) }}</el-radio>
                </el-radio-group>
              </template>
              <template v-else>
                <el-checkbox-group v-model="q.correct_answers">
                  <el-checkbox v-for="(opt, oi) in q.options" :key="oi" :value="String.fromCharCode(65 + oi)">{{ String.fromCharCode(65 + oi) }}</el-checkbox>
                </el-checkbox-group>
              </template>
            </div>
          </template>

          <template v-if="q.question_type === 'true_false'">
            <div class="correct-answer-row">
              <span class="correct-label">正确答案：</span>
              <el-radio-group v-model="q.correct_answer">
                <el-radio value="对">✅ 对</el-radio>
                <el-radio value="错">❌ 错</el-radio>
              </el-radio-group>
            </div>
          </template>

          <template v-if="q.question_type === 'fill_blank'">
            <el-input v-model="q.correct_answer" placeholder="请输入参考答案（多个空用 | 分隔）" />
          </template>
        </div>

        <div style="margin-top:8px;font-size:12px;color:var(--text-muted);">
          💡 作业将自动发布到您所在方向专区的学生
        </div>
      </el-form>
      <template #footer>
        <el-button @click="showCreateDialog = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleCreate">发布</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Plus, Search } from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'
import { assignmentApi } from '@/api'

const router = useRouter()
const authStore = useAuthStore()
const assignments = ref<any[]>([])
const loading = ref(false)
const submitting = ref(false)
const showCreateDialog = ref(false)
const createFormRef = ref()
const keyword = ref('')
const createAttachments = ref<File[]>([])

const accentColors = ['#6366f1', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444']

let searchTimer: ReturnType<typeof setTimeout> | null = null
function onSearch() {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(fetchAssignments, 400)
}

const createForm = ref({
  title: '', description: '',
  start_time: '',
  deadline: '',
  questions: [] as any[],
})

const createRules = {
  title: [{ required: true, message: '请输入作业标题', trigger: 'blur' }],
  deadline: [{ required: true, message: '请选择截止时间', trigger: 'change' }],
}

function questionTypeLabel(type: string) {
  const map: Record<string, string> = {
    single_choice: '单选题', multiple_choice: '多选题', true_false: '判断题',
    fill_blank: '填空题', short_answer: '简答题'
  }
  return map[type] || type
}
function questionTypeTag(type: string) {
  const map: Record<string, string> = {
    single_choice: '', multiple_choice: 'success', true_false: 'warning',
    fill_blank: 'info', short_answer: 'danger'
  }
  return map[type] || ''
}

const questionsTotalScore = computed(() => createForm.value.questions.reduce((s: number, q: any) => s + (Number(q.score) || 0), 0))

function addQuestion(type: string) {
  const q: any = { question_type: type, title: '', score: 10, correct_answer: '', options: [], correct_answers: [] }
  if (type === 'single_choice' || type === 'multiple_choice') {
    q.options = ['', '', '', '']
  }
  if (type === 'true_false') {
    q.correct_answer = ''
  }
  createForm.value.questions.push(q)
}

function handleAttachmentChange(file: any) {
  if (file.raw) {
    createAttachments.value.push(file.raw)
  }
}
function handleAttachmentRemove(file: any) {
  const idx = createAttachments.value.findIndex((f: File) => f === file.raw || f.name === file.name)
  if (idx > -1) createAttachments.value.splice(idx, 1)
}

function formatDeadline(deadline: string) {
  return new Date(deadline).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

function scoreColor(score: number) {
  if (score >= 90) return 'linear-gradient(135deg, #10b981, #06b6d4)'
  if (score >= 70) return 'linear-gradient(135deg, #6366f1, #8b5cf6)'
  if (score >= 60) return 'linear-gradient(135deg, #f59e0b, #ef4444)'
  return 'linear-gradient(135deg, #ef4444, #f43f5e)'
}

async function fetchAssignments() {
  loading.value = true
  try {
    const params: any = {}
    if (keyword.value) params.keyword = keyword.value
    const res: any = await assignmentApi.getAssignments(params)
    assignments.value = res.data || []
  } finally { loading.value = false }
}

function openCreateDialog() {
  createForm.value = { title: '', description: '', start_time: '', deadline: '', questions: [] }
  createAttachments.value = []
  showCreateDialog.value = true
}

async function handleCreate() {
  try { await createFormRef.value?.validate() } catch { return }
  submitting.value = true
  try {
    const mappedQuestions = createForm.value.questions.map((q: any) => ({
      question_type: q.question_type,
      title: q.title,
      score: q.score,
      options: q.options?.filter((o: string) => o.trim()) || [],
      correct_answer: q.question_type === 'multiple_choice' ? (q.correct_answers || []).join(',') : (q.correct_answer || ''),
    }))

    if (createAttachments.value.length > 0) {
      const fd = new FormData()
      fd.append('title', createForm.value.title)
      fd.append('description', createForm.value.description || '')
      if (createForm.value.start_time) fd.append('start_time', createForm.value.start_time)
      fd.append('deadline', createForm.value.deadline)
      fd.append('questions', JSON.stringify(mappedQuestions))
      createAttachments.value.forEach(f => fd.append('attachments', f))
      await assignmentApi.createAssignment(fd)
    } else {
      const payload: any = { ...createForm.value, questions: mappedQuestions }
      await assignmentApi.createAssignment(payload)
    }
    ElMessage.success('作业发布成功')
    showCreateDialog.value = false
    createForm.value = { title: '', description: '', start_time: '', deadline: '', questions: [] }
    createAttachments.value = []
    fetchAssignments()
  } finally { submitting.value = false }
}

onMounted(async () => {
  fetchAssignments()
})
</script>

<style scoped>
.page-container { width: 100%; }

.page-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: 28px;
  flex-wrap: wrap;
  gap: 16px;
}
.header-left h2 { font-size: 22px; font-weight: 700; color: var(--text-primary); margin-bottom: 2px; }
.header-sub { font-size: 13px; color: var(--text-secondary); }
.header-right { display: flex; align-items: center; gap: 12px; }

.search-input { width: 200px; }
:deep(.search-input .el-input__wrapper) { border-radius: var(--radius-sm) !important; }

.create-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  background: var(--brand-primary);
  border: none;
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  padding: 10px 18px;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: opacity 0.15s;
  white-space: nowrap;
}
.create-btn:hover { opacity: 0.9; }

.assignment-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(440px, 1fr));
  gap: 14px;
}

.assignment-card {
  background: var(--bg-card);
  border-radius: var(--radius-md);
  overflow: hidden;
  cursor: pointer;
  transition: all 0.2s;
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-sm);
  display: flex;
}
.assignment-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
  border-color: var(--accent);
}

.card-accent-bar {
  width: 4px;
  background: var(--accent);
  flex-shrink: 0;
}

.card-body {
  flex: 1;
  padding: 20px 24px;
  display: flex;
  align-items: center;
  gap: 20px;
}

.card-main { flex: 1; }

.card-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 8px;
}

.assignment-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--text-primary);
  line-height: 1.4;
}

.assignment-badges { display: flex; gap: 6px; flex-shrink: 0; }

.badge {
  font-size: 11px;
  font-weight: 600;
  padding: 3px 10px;
  border-radius: 20px;
  white-space: nowrap;
}
.badge-zone { background: #eff6ff; color: var(--brand-primary); }
.badge-active { background: #ecfdf5; color: var(--success); }
.badge-expired { background: #fef2f2; color: var(--danger); }

.assignment-desc {
  font-size: 13px;
  color: var(--text-secondary);
  margin-bottom: 10px;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.assignment-meta {
  display: flex;
  gap: 20px;
  flex-wrap: wrap;
}
.meta-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--text-muted);
}
.meta-icon { font-size: 13px; }
.meta-expired { color: var(--danger); }

.card-status {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-width: 80px;
  gap: 4px;
}

.score-circle {
  width: 64px; height: 64px;
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-shadow: var(--shadow-md);
}
.score-num { font-size: 22px; font-weight: 700; color: #fff; line-height: 1; }
.score-label { font-size: 10px; color: rgba(255,255,255,.85); }

.status-icon { font-size: 32px; }
.status-text { font-size: 11px; color: var(--text-muted); font-weight: 500; }

.submit-count { text-align: center; }
.count-num { display: block; font-size: 28px; font-weight: 700; color: var(--accent); line-height: 1; }
.count-label { font-size: 11px; color: var(--text-muted); }

.questions-header { display: flex; align-items: center; gap: 12px; margin: 16px 0 12px; padding: 10px 14px; background: #eff6ff; border-radius: var(--radius-md); }
.questions-title { font-size: 14px; font-weight: 600; color: var(--text-primary); }
.questions-total { font-size: 13px; color: var(--brand-primary); font-weight: 600; }
.no-questions { text-align: center; padding: 30px; color: var(--text-muted); font-size: 13px; }

.question-item { background: var(--bg-section); border: 1px solid var(--border-color); border-radius: var(--radius-md); padding: 14px 16px; margin-bottom: 10px; }
.question-item-header { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; }
.question-item-num { font-size: 13px; font-weight: 600; color: var(--text-primary); }

.option-row { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
.option-letter { width: 22px; height: 22px; border-radius: 50%; background: var(--brand-primary); color: #fff; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 600; flex-shrink: 0; }
.correct-answer-row { margin-top: 10px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.correct-label { font-size: 13px; font-weight: 600; color: var(--text-primary); }
</style>
