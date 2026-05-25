<template>
  <div class="page-container">
    <el-button :icon="ArrowLeft" text @click="router.back()" style="margin-bottom: 16px;">返回</el-button>

    <div v-if="assignment" class="detail-wrapper">
      <div class="assignment-info">
        <div class="info-header">
          <h1>{{ assignment.title }}</h1>
          <el-tag :type="assignment.is_expired ? 'danger' : 'success'" size="large">
            {{ assignment.is_expired ? '已截止' : '进行中' }}
          </el-tag>
        </div>
        <div class="info-meta">
          <span><el-icon><User /></el-icon> 发布者：{{ assignment.teacher_name }}</span>
          <span :class="{ expired: assignment.is_expired }">
            <el-icon><Clock /></el-icon>
            截止时间：{{ new Date(assignment.deadline).toLocaleString('zh-CN') }}
          </span>
          <span v-if="assignment.start_time">
            <el-icon><Clock /></el-icon>
            开始时间：{{ new Date(assignment.start_time).toLocaleString('zh-CN') }}
          </span>
          <span v-if="assignment.zone_name">
            <el-icon><Reading /></el-icon> 关联专区：{{ assignment.zone_name }}
          </span>
        </div>
        <div v-if="assignment.description" class="info-desc">
          <h3>作业要求</h3>
          <p>{{ assignment.description }}</p>
        </div>

        <div v-if="assignmentAttachments.length" class="assignment-attachments">
          <div class="attachments-label">📎 作业附件</div>
          <div class="attachments-list">
            <div v-for="att in assignmentAttachments" :key="att" class="file-item-row">
              <span class="file-icon-small">{{ fileIcon(att) }}</span>
              <span class="file-item-name">{{ att }}</span>
              <el-button size="small" text type="primary" @click.stop="openFilePreview(att)">预览</el-button>
              <el-button size="small" text type="success" @click.stop="downloadFile(att)">下载</el-button>
            </div>
          </div>
        </div>
      </div>

      <!-- 学生端 -->
      <div v-if="authStore.isStudent" class="submit-section">
        <h3>
          我的提交
          <el-tag v-if="mySubmission?.score !== null && mySubmission?.score !== undefined" type="success" size="small" style="margin-left: 8px;">
            已批改：{{ mySubmission.score }}分
          </el-tag>
          <el-tag v-else-if="mySubmission?.is_rejected" type="danger" size="small" style="margin-left: 8px;">
            已被打回
          </el-tag>
          <el-tag v-else-if="mySubmission" type="warning" size="small" style="margin-left: 8px;">
            待批改
          </el-tag>
        </h3>

        <el-alert
          v-if="mySubmission?.is_rejected"
          type="error"
          :closable="false"
          show-icon
          style="margin-bottom: 12px;"
        >
          <template #title>
            <span style="font-weight: 600;">作业已被打回，请修改后重新提交</span>
          </template>
          <template #default>
            <div style="margin-top: 4px; color: #f56c6c;">
              打回原因：{{ mySubmission.reject_reason || '请修改后重新提交' }}
            </div>
          </template>
        </el-alert>

        <!-- 已有提交展示 -->
        <div v-if="mySubmission && !canResubmit" class="my-submission">
          <div v-if="mySubmission.content" class="submission-item">
            <label>文字内容：</label>
            <p>{{ mySubmission.content }}</p>
          </div>
          <div v-if="mySubmission.link_url" class="submission-item">
            <label>链接地址：</label>
            <el-link :href="mySubmission.link_url" target="_blank" type="primary">
              {{ mySubmission.link_url }}
            </el-link>
          </div>
          <div v-if="mySubmittedFiles.length" class="submission-item">
            <label>上传文件（{{ mySubmittedFiles.length }} 个）：</label>
            <div class="submitted-files-list">
              <div v-for="f in mySubmittedFiles" :key="f" class="file-item-row">
                <span class="file-icon-small">{{ fileIcon(f) }}</span>
                <span class="file-item-name">{{ f }}</span>
                <el-button size="small" text type="primary" @click="openFilePreview(f)">预览</el-button>
                <el-button size="small" text type="success" @click="downloadFile(f)">下载</el-button>
              </div>
            </div>
          </div>

          <div v-if="myAnswers.length" class="submission-item">
            <label>题目作答：</label>
            <div v-for="(ans, ai) in myAnswers" :key="ans.id" class="submitted-answer-block">
              <div class="submitted-answer-header">
                <span>第 {{ ai + 1 }} 题</span>
                <el-tag size="small" :type="questionTypeTag(ans.question_type)">{{ questionTypeLabel(ans.question_type) }}</el-tag>
              </div>
              <div class="submitted-answer-title">{{ getQuestionTitle(ans.question_id) }}</div>
              <div class="submitted-answer-content">
                <template v-if="ans.question_type === 'multiple_choice'">
                  {{ ans.answer ? ans.answer.split(',').join('、') : '未作答' }}
                </template>
                <template v-else>
                  {{ ans.answer || '未作答' }}
                </template>
              </div>
            </div>
          </div>

          <div class="submission-time">
            提交时间：{{ new Date(mySubmission.submitted_at).toLocaleString('zh-CN') }}
          </div>

          <div v-if="mySubmission.feedback" class="feedback-box">
            <label>老师评语：</label>
            <p>{{ mySubmission.feedback }}</p>
          </div>
        </div>

        <!-- 提交表单 -->
        <div v-if="canResubmit" style="margin-top: 16px;">
          <div v-if="assignmentQuestions.length" class="questions-answer-section">
            <div class="questions-answer-title">📝 题目作答</div>
            <div v-for="(q, qi) in assignmentQuestions" :key="q.id" class="answer-question-block">
              <div class="answer-question-header">
                <span class="answer-question-num">第 {{ qi + 1 }} 题</span>
                <el-tag size="small" :type="questionTypeTag(q.question_type)">{{ questionTypeLabel(q.question_type) }}</el-tag>
                <span class="answer-question-score">（{{ q.score }} 分）</span>
              </div>
              <div class="answer-question-title">{{ q.title }}</div>

              <template v-if="q.question_type === 'single_choice'">
                <el-radio-group v-model="questionAnswers[q.id]" class="answer-radio-group">
                  <el-radio v-for="(opt, oi) in q.options" :key="oi" :value="String.fromCharCode(65 + oi)" class="answer-radio-item">
                    {{ String.fromCharCode(65 + oi) }}. {{ opt }}
                  </el-radio>
                </el-radio-group>
              </template>

              <template v-else-if="q.question_type === 'multiple_choice'">
                <el-checkbox-group v-model="questionAnswers[q.id]" class="answer-checkbox-group">
                  <el-checkbox v-for="(opt, oi) in q.options" :key="oi" :value="String.fromCharCode(65 + oi)" class="answer-checkbox-item">
                    {{ String.fromCharCode(65 + oi) }}. {{ opt }}
                  </el-checkbox>
                </el-checkbox-group>
              </template>

              <template v-else-if="q.question_type === 'true_false'">
                <el-radio-group v-model="questionAnswers[q.id]" class="answer-radio-group">
                  <el-radio value="对" class="answer-radio-item">✅ 对</el-radio>
                  <el-radio value="错" class="answer-radio-item">❌ 错</el-radio>
                </el-radio-group>
              </template>

              <template v-else-if="q.question_type === 'fill_blank'">
                <el-input v-model="questionAnswers[q.id]" placeholder="请输入答案" />
              </template>

              <template v-else-if="q.question_type === 'short_answer'">
                <el-input v-model="questionAnswers[q.id]" type="textarea" :rows="4" placeholder="请输入你的作答" />
              </template>
            </div>
          </div>

          <el-form ref="submitFormRef" :model="submitForm" label-width="90px">
            <el-form-item v-if="!assignmentQuestions.length" label="文字内容">
              <el-input v-model="submitForm.content" type="textarea" :rows="4" placeholder="填写作业内容、说明等" />
            </el-form-item>
            <el-form-item v-if="!assignmentQuestions.length" label="链接地址">
              <el-input v-model="submitForm.link_url" placeholder="GitHub地址、作品链接等" clearable />
            </el-form-item>
            <el-form-item label="上传文件">
              <el-upload
                ref="uploadRef"
                :auto-upload="false"
                multiple
                :limit="10"
                :on-change="handleFileChange"
                :on-remove="handleFileRemove"
              >
                <el-button size="small">📎 选择文件</el-button>
                <template #tip>
                  <div class="el-upload__tip">支持所有文件格式，最多 10 个文件，每个最大 200MB</div>
                </template>
              </el-upload>
            </el-form-item>

            <el-button type="primary" :loading="submitting" @click="handleSubmit" style="width: 100%;">
              {{ mySubmission ? '重新提交（覆盖旧记录）' : '提交作业' }}
            </el-button>
          </el-form>
        </div>

        <el-alert
          v-else-if="assignment.start_time && new Date(assignment.start_time) > new Date()"
          :title="`作业尚未开始，开始时间：${new Date(assignment.start_time).toLocaleString('zh-CN')}`"
          type="info"
          :closable="false"
          show-icon
          style="margin-top: 16px;"
        />
        <el-alert
          v-else-if="assignment.is_expired && !mySubmission"
          title="已超过截止时间，无法提交"
          type="error"
          :closable="false"
          show-icon
          style="margin-top: 16px;"
        />
      </div>

      <!-- 老师端 -->
      <div v-else class="submissions-section">
        <div class="submissions-header">
          <h3>学生提交列表（{{ submissions.length }} 份）</h3>
          <div class="submissions-summary" v-if="submissions.length">
            <span class="summary-item graded">✅ 已批改 {{ gradedCount }}</span>
            <span class="summary-item pending">⏳ 待批改 {{ pendingCount }}</span>
            <span class="summary-item rejected">↩️ 已打回 {{ rejectedCount }}</span>
          </div>
        </div>
        <el-empty v-if="!submissions.length" description="暂无提交" :image-size="80" />
        <div v-else class="submissions-list">
          <div v-for="sub in submissions" :key="sub.id" class="submission-row" @click="openPreview(sub)">
            <div class="sub-student">
              <el-avatar size="small" :style="{ background: '#6366f1' }">
                {{ sub.real_name?.charAt(0) }}
              </el-avatar>
              <div>
                <div class="sub-name">{{ sub.real_name }}</div>
                <div class="sub-username">{{ sub.username }}</div>
              </div>
            </div>
            <div class="sub-content">
              <div v-if="sub.content" class="sub-text">{{ sub.content }}</div>
              <span v-if="sub.link_url" class="sub-link-badge">🔗 链接</span>
              <span v-if="getSubFiles(sub).length" class="sub-file-badge">
                📎 {{ getSubFiles(sub).length }} 个文件
              </span>
              <span v-if="!sub.content && !sub.link_url && !getSubFiles(sub).length" class="sub-empty">（无内容）</span>
            </div>
            <div class="sub-time">{{ formatSubTime(sub.submitted_at) }}</div>
            <div class="sub-status">
              <el-tag v-if="sub.score !== null && sub.score !== undefined" type="success" size="small">{{ sub.score }}分</el-tag>
              <el-tag v-else-if="sub.is_rejected" type="danger" size="small">已打回</el-tag>
              <el-tag v-else type="warning" size="small">待批改</el-tag>
              <span class="preview-hint">点击预览 →</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 提交预览抽屉（老师端） -->
    <el-drawer v-model="showPreviewDrawer" :title="`${previewSub?.real_name} 的提交`" size="640px" direction="rtl">
      <div v-if="previewSub" class="preview-content">
        <div class="preview-student-card">
          <el-avatar :size="48" :style="{ background: '#6366f1' }">{{ previewSub.real_name?.charAt(0) }}</el-avatar>
          <div>
            <div class="preview-student-name">{{ previewSub.real_name }}</div>
            <div class="preview-student-username">学号：{{ previewSub.username }}</div>
            <div class="preview-student-time">提交时间：{{ new Date(previewSub.submitted_at).toLocaleString('zh-CN') }}</div>
          </div>
          <el-tag v-if="previewSub.score !== null && previewSub.score !== undefined" type="success" size="large">
            {{ previewSub.score }}分
          </el-tag>
          <el-tag v-else-if="previewSub.is_rejected" type="danger" size="large">已打回</el-tag>
          <el-tag v-else type="warning" size="large">待批改</el-tag>
        </div>

        <!-- 题目作答区 -->
        <div v-if="previewQuestions.length" class="preview-section">
          <div class="preview-section-title">📝 题目作答</div>
          <div v-for="(q, qi) in previewQuestions" :key="q.id" class="grade-question-block">
            <div class="grade-question-header">
              <span>第 {{ qi + 1 }} 题 · {{ questionTypeLabel(q.question_type) }}（{{ q.score }}分）</span>
            </div>
            <div class="grade-question-title">{{ q.title }}</div>
            <div class="grade-stu-answer">
              <span class="grade-answer-label">学生作答：</span>
              <span v-if="getPreviewStuAnswer(q.id)">{{ getPreviewStuAnswer(q.id) }}</span>
              <span v-else class="no-answer">未作答</span>
              <template v-if="q.correct_answer">
                <span class="grade-correct-label"> | 正确答案：</span>
                <span class="grade-correct-value">{{ q.correct_answer }}</span>
              </template>
            </div>
            <div v-if="q.options" class="grade-options-preview">
              <span v-for="(opt, oi) in q.options" :key="oi" class="grade-option-item">
                {{ String.fromCharCode(65 + oi) }}. {{ opt }}
              </span>
            </div>
          </div>
        </div>

        <!-- 提交内容 -->
        <div class="preview-section">
          <div class="preview-section-title">📝 提交内容</div>
          <div v-if="previewSub.content" class="preview-text">{{ previewSub.content }}</div>
          <div v-if="previewSub.link_url" class="preview-link">
            <label>🔗 链接地址：</label>
            <el-link :href="previewSub.link_url" target="_blank" type="primary">{{ previewSub.link_url }}</el-link>
          </div>
          <div v-if="previewSubFiles.length" class="preview-file">
            <label>📎 上传文件（{{ previewSubFiles.length }} 个）：</label>
            <div class="preview-files-list">
              <div v-for="f in previewSubFiles" :key="f" class="file-item-row">
                <span class="file-icon-small">{{ fileIcon(f) }}</span>
                <span class="file-item-name">{{ f }}</span>
                <el-button size="small" text type="primary" @click="openFilePreview(f)">预览</el-button>
                <el-button size="small" text type="success" @click="downloadFile(f)">下载</el-button>
              </div>
            </div>
          </div>
          <div v-if="!previewSub.content && !previewSub.link_url && !previewSubFiles.length && !previewQuestions.length" class="preview-empty">
            学生未填写任何内容
          </div>
        </div>

        <!-- 批改区 -->
        <div class="preview-section">
          <div class="preview-section-title">✍️ 批改</div>
          <el-form label-width="70px">
            <el-form-item label="分数">
              <el-input-number v-model="previewGradeForm.score" :min="0" :max="100" style="width:100%" />
            </el-form-item>
            <el-form-item label="评语">
              <el-input v-model="previewGradeForm.feedback" type="textarea" :rows="3" placeholder="可选" />
            </el-form-item>
          </el-form>
          <div class="preview-actions">
            <el-button type="primary" :loading="grading" @click="handlePreviewGrade">提交评分</el-button>
            <el-button v-if="!previewSub.is_rejected && previewSub.score === null" type="warning" :loading="grading" @click="handlePreviewReject">打回重做</el-button>
          </div>
        </div>

        <div v-if="previewSub.feedback && previewSub.score !== null" class="preview-section">
          <div class="preview-section-title">💬 已有评语</div>
          <div class="preview-feedback">{{ previewSub.feedback }}</div>
        </div>

        <div v-if="previewSub.is_rejected" class="preview-section">
          <div class="preview-section-title">↩️ 打回原因</div>
          <div class="preview-reject">{{ previewSub.reject_reason || '请修改后重新提交' }}</div>
        </div>
      </div>
    </el-drawer>

    <!-- 通用文件预览弹窗 -->
    <el-dialog v-model="showFilePreview" :title="filePreviewTitle" width="900px" center destroy-on-close>
      <div class="file-preview-container">
        <div v-if="filePreviewType === 'image'" style="text-align:center">
          <img :src="filePreviewUrl" style="max-width:100%;max-height:70vh;border-radius:8px" />
        </div>
        <div v-else-if="filePreviewType === 'pdf'" style="height:75vh">
          <iframe :src="filePreviewUrl" style="width:100%;height:100%;border:none;border-radius:8px" />
        </div>
        <div v-else-if="filePreviewType === 'word'" style="height:75vh;overflow:auto;border:1px solid var(--border-color);border-radius:var(--radius-sm);background:var(--bg-card)">
          <div ref="wordPreviewRef" class="word-preview-content"></div>
        </div>
        <div v-else-if="filePreviewType === 'excel'" style="height:75vh;overflow:auto;border:1px solid var(--border-color);border-radius:var(--radius-sm);background:var(--bg-card)">
          <div v-if="excelSheets.length > 1" class="excel-sheet-tabs">
            <button v-for="(s, i) in excelSheets" :key="i" :class="['excel-sheet-tab', { active: excelActiveSheet === i }]" @click="switchExcelSheet(i)">{{ s }}</button>
          </div>
          <div class="excel-table-wrapper">
            <table v-if="excelData.length" class="excel-preview-table">
              <thead>
                <tr><th v-for="(_, ci) in excelData[0]" :key="ci">{{ String.fromCharCode(65 + (ci % 26)) }}</th></tr>
              </thead>
              <tbody>
                <tr v-for="(row, ri) in excelData" :key="ri">
                  <td v-for="(cell, ci) in row" :key="ci">{{ cell ?? '' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <div v-else-if="filePreviewType === 'video'" style="text-align:center">
          <video :src="filePreviewUrl" controls style="max-width:100%;max-height:70vh;border-radius:8px" />
        </div>
        <div v-else-if="filePreviewType === 'audio'" style="text-align:center;padding:40px 0">
          <div style="font-size:48px;margin-bottom:16px">🎵</div>
          <div style="font-size:14px;color:#6b7280;margin-bottom:16px">{{ filePreviewTitle }}</div>
          <audio :src="filePreviewUrl" controls style="width:100%;max-width:500px" />
        </div>
        <div v-else-if="filePreviewType === 'text'" style="height:75vh;overflow:auto">
          <pre class="text-preview-content">{{ textPreviewContent }}</pre>
        </div>
        <div v-else style="text-align:center;padding:60px 0">
          <div style="font-size:48px;margin-bottom:16px">{{ fileIcon(filePreviewTitle) }}</div>
          <div style="font-size:14px;color:#6b7280;margin-bottom:24px">该文件类型暂不支持在线预览</div>
          <el-button type="primary" @click="downloadFile(filePreviewTitle)">下载文件</el-button>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ArrowLeft } from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'
import { assignmentApi } from '@/api'
import { renderAsync as renderDocx } from 'docx-preview'
import * as XLSX from 'xlsx'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const assignmentId = Number(route.params.id)
const assignment = ref<any>(null)
const mySubmission = ref<any>(null)
const submissions = ref<any[]>([])
const submitting = ref(false)
const grading = ref(false)
const uploadRef = ref()
const selectedFiles = ref<File[]>([])

const submitForm = ref({ content: '', link_url: '' })

const assignmentQuestions = ref<any[]>([])
const assignmentAttachments = ref<string[]>([])
const questionAnswers = ref<Record<number, any>>({})
const myAnswers = ref<any[]>([])
const allStudentAnswers = ref<any[]>([])

const showPreviewDrawer = ref(false)
const previewSub = ref<any>(null)
const previewGradeForm = ref({ score: 0, feedback: '' })
const previewQuestions = ref<any[]>([])

const showFilePreview = ref(false)
const filePreviewUrl = ref('')
const filePreviewTitle = ref('')
const filePreviewType = ref<'image' | 'pdf' | 'video' | 'audio' | 'text' | 'word' | 'excel' | ''>('')
const textPreviewContent = ref('')
const wordPreviewRef = ref<HTMLElement | null>(null)
const excelData = ref<any[][]>([])
const excelSheets = ref<string[]>([])
const excelActiveSheet = ref(0)
const excelWorkbook = ref<XLSX.WorkBook | null>(null)

const mySubmittedFiles = computed(() => {
  if (!mySubmission.value) return []
  const raw = mySubmission.value.file_path
  if (!raw) return []
  if (Array.isArray(raw)) return raw
  if (typeof raw === 'string' && raw.startsWith('[')) {
    try { return JSON.parse(raw) } catch { return [raw] }
  }
  return [raw]
})

const previewSubFiles = computed(() => {
  if (!previewSub.value) return []
  const raw = previewSub.value.file_path
  if (!raw) return []
  if (Array.isArray(raw)) return raw
  if (typeof raw === 'string' && raw.startsWith('[')) {
    try { return JSON.parse(raw) } catch { return [raw] }
  }
  return [raw]
})

const gradedCount = computed(() => submissions.value.filter(s => s.score !== null && s.score !== undefined).length)
const pendingCount = computed(() => submissions.value.filter(s => !s.is_rejected && s.score === null).length)
const rejectedCount = computed(() => submissions.value.filter(s => s.is_rejected).length)

const canResubmit = computed(() => {
  if (!assignment.value) return false
  if (assignment.value.is_expired) return false
  if (assignment.value.start_time && new Date(assignment.value.start_time) > new Date()) return false
  if (!mySubmission.value) return true
  if (mySubmission.value.is_rejected) return true
  return false
})

function getSubFiles(sub: any): string[] {
  if (!sub) return []
  const raw = sub.file_path
  if (!raw) return []
  if (Array.isArray(raw)) return raw
  if (typeof raw === 'string' && raw.startsWith('[')) {
    try { return JSON.parse(raw) } catch { return [raw] }
  }
  return [raw]
}

function questionTypeLabel(type: string) {
  const map: Record<string, string> = {
    single_choice: '单选题',
    multiple_choice: '多选题',
    true_false: '判断题',
    fill_blank: '填空题',
    short_answer: '简答题',
  }
  return map[type] || type
}

function questionTypeTag(type: string) {
  const map: Record<string, string> = {
    single_choice: '',
    multiple_choice: 'success',
    true_false: 'warning',
    fill_blank: 'info',
    short_answer: 'danger',
  }
  return map[type] || ''
}

function fileIcon(filename: string) {
  if (!filename) return '📄'
  const ext = filename.split('.').pop()?.toLowerCase()
  const map: Record<string, string> = {
    pdf: '📕', doc: '📘', docx: '📘', ppt: '📙', pptx: '📙',
    xls: '📗', xlsx: '📗', txt: '📄', zip: '📦', rar: '📦', '7z': '📦',
    jpg: '🖼️', jpeg: '🖼️', png: '🖼️', gif: '🖼️', bmp: '🖼️', webp: '🖼️',
    mp4: '🎬', avi: '🎬', mov: '🎬', mp3: '🎵', wav: '🎵',
    py: '🐍', java: '☕', cpp: '⚙️', c: '⚙️', js: '📜', ts: '📜', html: '🌐', css: '🎨', md: '📝',
  }
  return map[ext || ''] || '📄'
}

function getQuestionTitle(questionId: number) {
  const q = assignmentQuestions.value.find((qq: any) => qq.id === questionId)
  return q?.title || ''
}

function getPreviewStuAnswer(questionId: number): string {
  const a = allStudentAnswers.value.find((x: any) => x.student_id === previewSub.value?.student_id && x.question_id === questionId)
  return a?.answer || ''
}

function getFileType(filename: string): 'image' | 'pdf' | 'video' | 'audio' | 'text' | 'word' | 'excel' | '' {
  if (!filename) return ''
  const ext = filename.split('.').pop()?.toLowerCase() || ''
  if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg', 'ico'].includes(ext)) return 'image'
  if (ext === 'pdf') return 'pdf'
  if (['doc', 'docx'].includes(ext)) return 'word'
  if (['xls', 'xlsx', 'csv'].includes(ext)) return 'excel'
  if (['mp4', 'webm', 'ogg', 'mov', 'avi'].includes(ext)) return 'video'
  if (['mp3', 'wav', 'ogg', 'flac', 'aac', 'm4a'].includes(ext)) return 'audio'
  if (['txt', 'md', 'json', 'xml', 'log', 'ini', 'cfg', 'conf', 'yaml', 'yml', 'toml',
       'js', 'ts', 'jsx', 'tsx', 'vue', 'py', 'java', 'c', 'cpp', 'h', 'hpp', 'cs', 'go', 'rs',
       'rb', 'php', 'swift', 'kt', 'scala', 'sh', 'bat', 'ps1', 'sql', 'html', 'css', 'scss',
       'less', 'sass', 'r', 'm', 'pl', 'lua', 'dart', 'zig'].includes(ext)) return 'text'
  return ''
}

function isImage(filename: string) {
  return getFileType(filename) === 'image'
}

async function openFilePreview(filename: string) {
  const ftype = getFileType(filename)
  const url = `/uploads/${filename}`
  filePreviewTitle.value = filename
  filePreviewUrl.value = url
  filePreviewType.value = ftype
  textPreviewContent.value = ''
  excelData.value = []
  excelSheets.value = []
  excelActiveSheet.value = 0
  excelWorkbook.value = null
  if (ftype === 'text') {
    try {
      const resp = await fetch(url)
      textPreviewContent.value = await resp.text()
    } catch {
      textPreviewContent.value = '文件内容加载失败'
    }
  } else if (ftype === 'word') {
    showFilePreview.value = true
    await nextTick()
    try {
      const resp = await fetch(url)
      const blob = await resp.blob()
      if (wordPreviewRef.value) {
        await renderDocx(blob, wordPreviewRef.value, undefined, { className: 'docx-preview-wrapper', inWrapper: true, ignoreWidth: false, ignoreHeight: false, ignoreFonts: false, breakPages: true })
      }
    } catch {
      filePreviewType.value = ''
    }
    return
  } else if (ftype === 'excel') {
    try {
      const resp = await fetch(url)
      const ab = await resp.arrayBuffer()
      const wb = XLSX.read(ab, { type: 'array' })
      excelWorkbook.value = wb
      excelSheets.value = wb.SheetNames
      excelActiveSheet.value = 0
      loadExcelSheet(0)
    } catch {
      filePreviewType.value = ''
    }
  }
  showFilePreview.value = true
}

function loadExcelSheet(index: number) {
  if (!excelWorkbook.value) return
  const sheetName = excelWorkbook.value.SheetNames[index]
  const ws = excelWorkbook.value.Sheets[sheetName]
  const data: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' })
  excelData.value = data
}

function switchExcelSheet(index: number) {
  excelActiveSheet.value = index
  loadExcelSheet(index)
}

function downloadFile(filename: string) {
  const link = document.createElement('a')
  link.href = `/api/download/${encodeURIComponent(filename)}`
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

function previewImg(url: string) {
  const filename = url.replace('/uploads/', '')
  openFilePreview(filename)
}

function formatSubTime(t: string) {
  if (!t) return '-'
  return new Date(t).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

function handleFileChange(file: any) {
  selectedFiles.value.push(file.raw)
}

function handleFileRemove(file: any) {
  const idx = selectedFiles.value.indexOf(file.raw)
  if (idx > -1) selectedFiles.value.splice(idx, 1)
}

function openPreview(sub: any) {
  previewSub.value = sub
  previewGradeForm.value = { score: sub.score ?? 0, feedback: sub.feedback || '' }
  previewQuestions.value = assignmentQuestions.value
  showPreviewDrawer.value = true
}

async function handlePreviewGrade() {
  grading.value = true
  try {
    await assignmentApi.gradeSubmission(previewSub.value.id, previewGradeForm.value)
    ElMessage.success('评分成功')
    await fetchSubmissions()
    const updated = submissions.value.find(s => s.id === previewSub.value.id)
    if (updated) previewSub.value = updated
  } finally { grading.value = false }
}

async function handlePreviewReject() {
  const reason = previewGradeForm.value.feedback || '请修改后重新提交'
  grading.value = true
  try {
    await assignmentApi.rejectSubmission(previewSub.value.id, reason)
    ElMessage.success('已打回，学生将收到通知')
    await fetchSubmissions()
    const updated = submissions.value.find(s => s.id === previewSub.value.id)
    if (updated) previewSub.value = updated
  } finally { grading.value = false }
}

async function handleSubmit() {
  const hasQ = assignmentQuestions.value.length > 0
  if (!hasQ && !submitForm.value.content && !submitForm.value.link_url && !selectedFiles.value.length) {
    ElMessage.warning('请填写文字内容、链接地址或上传文件')
    return
  }

  submitting.value = true
  try {
    const formData = new FormData()
    formData.append('assignment_id', String(assignmentId))
    if (submitForm.value.content) formData.append('content', submitForm.value.content)
    if (submitForm.value.link_url) formData.append('link_url', submitForm.value.link_url)
    selectedFiles.value.forEach(f => formData.append('files', f))

    if (hasQ) {
      const qaList: any[] = []
      for (const q of assignmentQuestions.value) {
        const ans = questionAnswers.value[q.id]
        if (ans !== undefined && ans !== null && ans !== '') {
          qaList.push({
            question_id: q.id,
            answer: Array.isArray(ans) ? ans.join(',') : String(ans),
          })
        }
      }
      formData.append('question_answers', JSON.stringify(qaList))
    }

    await assignmentApi.submitAssignment(formData)
    ElMessage.success('提交成功')
    selectedFiles.value = []
    fetchDetail()
  } finally {
    submitting.value = false
  }
}

async function fetchDetail() {
  try {
    const res: any = await assignmentApi.getDetail(assignmentId)
    assignment.value = res.data
    assignmentQuestions.value = res.data.questions || []
    assignmentAttachments.value = res.data.attachments || []
    allStudentAnswers.value = res.data.studentAnswers || []

    if (authStore.isStudent) {
      myAnswers.value = res.data.myAnswers || []

      const sub = res.data.my_submission
      if (sub) {
        mySubmission.value = {
          id: sub.id,
          content: sub.content,
          link_url: sub.link_url,
          file_path: sub.files && sub.files.length ? sub.files : sub.file_path,
          score: sub.score,
          feedback: sub.feedback ?? null,
          submitted_at: sub.submitted_at,
          is_late: sub.is_late,
          is_rejected: sub.is_rejected,
          reject_reason: sub.reject_reason,
        }
        submitForm.value.content = sub.content || ''
        submitForm.value.link_url = sub.link_url || ''
      } else {
        mySubmission.value = null
      }

      questionAnswers.value = {}
      for (const q of assignmentQuestions.value) {
        if (q.question_type === 'multiple_choice') {
          questionAnswers.value[q.id] = []
        }
      }
      if (myAnswers.value.length) {
        for (const a of myAnswers.value) {
          const q = assignmentQuestions.value.find((qq: any) => qq.id === a.question_id)
          if (q) {
            if (q.question_type === 'multiple_choice') {
              questionAnswers.value[a.question_id] = a.answer ? a.answer.split(',') : []
            } else {
              questionAnswers.value[a.question_id] = a.answer || ''
            }
          }
        }
      }
    } else {
        await fetchSubmissions()
        allStudentAnswers.value = res.data.studentAnswers || []
      }
  } catch {}
}

async function fetchSubmissions() {
  try {
    const res: any = await assignmentApi.getSubmissions(assignmentId)
    submissions.value = res.data || []
  } catch {}
}

onMounted(() => {
  fetchDetail()
})
</script>

<style scoped>
.page-container { width: 100%; }

.detail-wrapper { max-width: 900px; }

.assignment-info { background: var(--bg-card); border-radius: var(--radius-md); padding: 24px; margin-bottom: 20px; border: 1px solid var(--border-color); box-shadow: var(--shadow-sm); }
.info-header { display: flex; align-items: center; gap: 14px; margin-bottom: 14px; }
.info-header h1 { font-size: 22px; font-weight: 700; color: var(--text-primary); margin: 0; }
.info-meta { display: flex; gap: 20px; flex-wrap: wrap; font-size: 13px; color: var(--text-muted); margin-bottom: 14px; }
.info-meta span { display: flex; align-items: center; gap: 4px; }
.info-meta .expired { color: var(--danger); font-weight: 600; }
.info-desc { margin-top: 12px; }
.info-desc h3 { font-size: 14px; font-weight: 600; color: var(--text-primary); margin-bottom: 6px; }
.info-desc p { font-size: 14px; color: var(--text-secondary); line-height: 1.7; white-space: pre-wrap; }

.assignment-attachments { background: #ecfdf5; border-radius: var(--radius-md); padding: 14px 16px; margin-top: 16px; border: 1px solid #a7f3d0; }
.attachments-label { font-size: 12px; color: var(--success); font-weight: 600; margin-bottom: 10px; }
.attachments-list { display: flex; flex-direction: column; gap: 8px; }
.file-item-row { display: flex; align-items: center; gap: 8px; padding: 8px 12px; background: var(--bg-card); border-radius: var(--radius-sm); border: 1px solid var(--border-color); transition: all 0.15s; }
.file-item-row:hover { background: #eff6ff; border-color: var(--brand-primary-light); }
.file-item-name { font-size: 13px; color: var(--text-primary); font-weight: 500; flex: 1; word-break: break-all; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.submit-section { background: var(--bg-card); border-radius: var(--radius-md); padding: 24px; border: 1px solid var(--border-color); box-shadow: var(--shadow-sm); }
.submit-section h3 { font-size: 16px; font-weight: 700; color: var(--text-primary); display: flex; align-items: center; margin-bottom: 16px; }

.my-submission { background: #eff6ff; border-radius: var(--radius-md); padding: 16px; }
.submission-item { margin-bottom: 12px; }
.submission-item label { font-size: 13px; font-weight: 600; color: var(--text-primary); display: block; margin-bottom: 4px; }
.submission-item p { font-size: 14px; color: var(--text-secondary); line-height: 1.6; margin: 0; }

.submitted-files-list { display: flex; flex-direction: column; gap: 6px; margin-top: 4px; }
.file-icon-small { font-size: 16px; }

.submission-time { font-size: 12px; color: var(--text-muted); margin-top: 8px; }
.feedback-box { margin-top: 12px; padding: 12px; background: var(--bg-card); border-radius: var(--radius-sm); border: 1px solid var(--border-color); }
.feedback-box label { font-size: 13px; font-weight: 600; color: var(--text-primary); display: block; margin-bottom: 4px; }
.feedback-box p { font-size: 14px; color: var(--text-secondary); margin: 0; line-height: 1.6; }

.submitted-answer-block { background: var(--bg-card); border-radius: var(--radius-sm); padding: 10px 14px; margin-bottom: 8px; border: 1px solid var(--border-color); }
.submitted-answer-header { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
.submitted-answer-title { font-size: 13px; color: var(--text-primary); margin-bottom: 4px; }
.submitted-answer-content { font-size: 13px; color: var(--brand-primary); font-weight: 500; }

.questions-answer-section { margin-bottom: 16px; }
.questions-answer-title { font-size: 14px; font-weight: 600; color: var(--text-primary); margin-bottom: 12px; padding: 10px 14px; background: #eff6ff; border-radius: var(--radius-md); }

.answer-question-block { background: var(--bg-section); border: 1px solid var(--border-color); border-radius: var(--radius-md); padding: 14px 16px; margin-bottom: 12px; }
.answer-question-header { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.answer-question-num { font-size: 13px; font-weight: 600; color: var(--text-primary); }
.answer-question-score { font-size: 12px; color: var(--text-muted); }
.answer-question-title { font-size: 14px; color: var(--text-primary); line-height: 1.6; margin-bottom: 10px; }
.answer-radio-group { display: flex; flex-direction: column; gap: 8px; }
.answer-radio-item { margin: 0 !important; }
.answer-checkbox-group { display: flex; flex-direction: column; gap: 8px; }
.answer-checkbox-item { margin: 0 !important; }

.submissions-section { background: var(--bg-card); border-radius: var(--radius-md); padding: 24px; border: 1px solid var(--border-color); box-shadow: var(--shadow-sm); }
.submissions-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.submissions-header h3 { font-size: 16px; font-weight: 700; color: var(--text-primary); margin: 0; }
.submissions-summary { display: flex; gap: 16px; font-size: 13px; }
.summary-item { font-weight: 600; }
.summary-item.graded { color: var(--success); }
.summary-item.pending { color: var(--warning); }
.summary-item.rejected { color: var(--danger); }

.submissions-list { display: flex; flex-direction: column; gap: 8px; }
.submission-row { display: flex; align-items: center; gap: 16px; padding: 14px 18px; background: var(--bg-section); border-radius: var(--radius-md); border: 1px solid var(--border-color); cursor: pointer; transition: all 0.15s; }
.submission-row:hover { background: #eff6ff; border-color: var(--brand-primary); transform: translateX(4px); }
.sub-student { display: flex; align-items: center; gap: 10px; min-width: 140px; }
.sub-name { font-size: 14px; font-weight: 600; color: var(--text-primary); }
.sub-username { font-size: 12px; color: var(--text-muted); }
.sub-content { flex: 1; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.sub-text { font-size: 13px; color: var(--text-secondary); max-width: 300px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sub-link-badge { font-size: 11px; padding: 2px 8px; background: #eff6ff; color: var(--brand-primary); border-radius: 4px; }
.sub-file-badge { font-size: 11px; padding: 2px 8px; background: #ecfdf5; color: var(--success); border-radius: 4px; }
.sub-empty { font-size: 12px; color: var(--text-muted); }
.sub-time { font-size: 12px; color: var(--text-muted); min-width: 100px; }
.sub-status { display: flex; align-items: center; gap: 8px; min-width: 120px; }
.preview-hint { font-size: 11px; color: var(--text-muted); }

.preview-content { padding: 0 8px; }
.preview-student-card { display: flex; align-items: center; gap: 14px; padding: 16px; background: #eff6ff; border-radius: var(--radius-md); margin-bottom: 16px; }
.preview-student-name { font-size: 16px; font-weight: 700; color: var(--text-primary); }
.preview-student-username { font-size: 12px; color: var(--text-muted); }
.preview-student-time { font-size: 12px; color: var(--text-muted); }

.preview-section { margin-bottom: 16px; }
.preview-section-title { font-size: 14px; font-weight: 600; color: var(--text-primary); margin-bottom: 12px; padding-bottom: 8px; border-bottom: 2px solid var(--border-color); }
.preview-text { font-size: 14px; color: var(--text-secondary); line-height: 1.7; white-space: pre-wrap; margin-bottom: 8px; }
.preview-link { margin-bottom: 8px; }
.preview-link label { font-size: 13px; font-weight: 600; color: var(--text-primary); }
.preview-file { margin-bottom: 8px; }
.preview-file label { font-size: 13px; font-weight: 600; color: var(--text-primary); display: block; margin-bottom: 4px; }
.preview-files-list { display: flex; flex-direction: column; gap: 8px; margin-top: 4px; }
.preview-empty { font-size: 13px; color: var(--text-muted); }
.preview-feedback { font-size: 14px; color: var(--text-secondary); line-height: 1.6; }
.preview-reject { font-size: 14px; color: var(--danger); line-height: 1.6; }
.preview-actions { display: flex; gap: 10px; margin-top: 12px; }

.grade-question-block { background: #eff6ff; border-radius: var(--radius-sm); padding: 10px 14px; margin-bottom: 8px; }
.grade-question-header { font-size: 12px; font-weight: 600; color: var(--brand-primary); margin-bottom: 4px; }
.grade-question-title { font-size: 13px; color: var(--text-primary); margin-bottom: 6px; }
.grade-stu-answer { font-size: 13px; color: var(--text-secondary); }
.grade-answer-label { font-weight: 600; color: var(--text-primary); }
.grade-correct-label { font-weight: 600; color: var(--success); }
.grade-correct-value { color: var(--success); font-weight: 600; }
.no-answer { font-size: 12px; color: var(--text-muted); }
.grade-options-preview { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 6px; }
.grade-option-item { font-size: 12px; color: var(--text-muted); padding: 2px 8px; background: var(--bg-card); border-radius: 4px; border: 1px solid var(--border-color); }

.file-preview-container { min-height: 200px; }
.text-preview-content { font-size: 13px; line-height: 1.6; color: var(--text-primary); background: var(--bg-section); padding: 16px; border-radius: var(--radius-sm); white-space: pre-wrap; word-break: break-all; margin: 0; font-family: 'Consolas', 'Monaco', 'Courier New', monospace; }
.word-preview-content { padding: 20px; }
.word-preview-content :deep(.docx-wrapper) { background: #fff !important; }
.word-preview-content :deep(.docx-wrapper > section.docx) { box-shadow: 0 1px 4px rgba(0,0,0,.1) !important; margin-bottom: 16px !important; }
.excel-sheet-tabs { display: flex; gap: 0; border-bottom: 2px solid var(--border-color); padding: 0 8px; background: var(--bg-section); }
.excel-sheet-tab { padding: 8px 16px; border: none; background: none; cursor: pointer; font-size: 13px; color: var(--text-secondary); border-bottom: 2px solid transparent; margin-bottom: -2px; transition: all 0.15s; }
.excel-sheet-tab:hover { color: var(--brand-primary); }
.excel-sheet-tab.active { color: var(--brand-primary); border-bottom-color: var(--brand-primary); font-weight: 600; }
.excel-table-wrapper { padding: 12px; overflow: auto; }
.excel-preview-table { border-collapse: collapse; width: 100%; font-size: 12px; }
.excel-preview-table th { background: var(--bg-section); color: var(--text-muted); font-weight: 600; padding: 6px 10px; border: 1px solid var(--border-color); text-align: center; min-width: 60px; position: sticky; top: 0; z-index: 1; }
.excel-preview-table td { padding: 6px 10px; border: 1px solid var(--border-color); color: var(--text-primary); white-space: nowrap; max-width: 300px; overflow: hidden; text-overflow: ellipsis; }
.excel-preview-table tr:hover td { background: #eff6ff; }
</style>
