<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h2>测验中心</h2>
        <p class="header-sub">{{ authStore.isStudent ? '查看测验，提交作答，查看成绩' : '发布测验，批改作答，录入成绩' }}</p>
      </div>
      <div style="display:flex;gap:10px">
        <button v-if="authStore.isStaff" class="create-btn" @click="openCreateDialog">
          ＋ 发布测验
        </button>
        <button v-if="authStore.isTeacher || authStore.isPrincipal || authStore.isDepartmentHead" class="create-btn export-grade-btn" @click="handleExportGrades">
          📥 导出成绩单
        </button>
      </div>
    </div>

    <div v-if="authStore.isStudent && warnings.length" class="warning-section">
      <div v-for="w in warnings" :key="w.id" class="warning-card" :class="`level-${w.level}`">
        <div class="warning-icon">{{ warningIcon(w.level) }}</div>
        <div class="warning-body">
          <div class="warning-title">学业预警 · {{ w.class_name }}</div>
          <div class="warning-detail">
            出勤率 {{ w.attendance_rate ? Math.round(w.attendance_rate * 100) : 100 }}% ·
            作业提交率 {{ w.submission_rate ? Math.round(w.submission_rate * 100) : 100 }}%
            <span v-if="w.avg_score !== null"> · 平均成绩 {{ Math.round(w.avg_score) }}分</span>
          </div>
        </div>
        <div class="warning-score">风险 {{ Math.round(w.risk_score) }}</div>
      </div>
    </div>

    <el-empty v-if="!exams.length && !loading" description="暂无测验" />

    <div class="exam-list" v-loading="loading">
      <div v-for="(e, index) in exams" :key="e.id" class="exam-card" :style="{ '--ec': cardColors[index % cardColors.length] }">
        <div class="exam-bar"></div>
        <div class="exam-body">
          <div class="exam-main">
            <div class="exam-title">{{ e.title }}</div>
            <div class="exam-meta">
              <span v-if="e.start_time">🕐 开始：{{ formatDate(e.start_time) }}</span>
              <span v-if="e.end_time">🕕 结束：{{ formatDate(e.end_time) }}</span>
              <span v-else-if="e.exam_date">📅 {{ formatDate(e.exam_date) }}</span>
              <span>📊 满分 {{ e.total_score }} 分</span>
              <span v-if="e.teacher_name">👨‍🏫 {{ e.teacher_name }}</span>
            </div>
            <div v-if="authStore.isStudent" style="margin-bottom:8px">
              <el-tag v-if="examStatus(e) === 'upcoming'" type="info" size="small">未开始</el-tag>
              <el-tag v-else-if="examStatus(e) === 'ongoing'" type="success" size="small">进行中</el-tag>
              <el-tag v-else-if="examStatus(e) === 'ended'" type="danger" size="small">已结束</el-tag>
            </div>
            <p v-if="e.description" class="exam-desc">{{ e.description }}</p>
            <el-tag v-if="e.attachments" type="success" size="small" style="margin-bottom:6px">📎 含附件</el-tag>

            <div v-if="authStore.isStudent" class="student-actions">
              <button
                v-if="!e.my_submitted_at && examStatus(e) === 'ongoing'"
                class="answer-btn"
                @click="openAnswerDialog(e)"
              >✏️ 提交作答</button>
              <span v-else-if="!e.my_submitted_at && examStatus(e) === 'upcoming'" class="not-started-tip">⏳ 测验未开始</span>
              <span v-else-if="!e.my_submitted_at && examStatus(e) === 'ended'" class="ended-tip">🔒 测验已结束</span>
              <span v-else class="submitted-tip">✅ 已提交作答（{{ formatDate(e.my_submitted_at) }}）</span>
            </div>
          </div>

          <div v-if="authStore.isStudent" class="exam-score-area">
            <template v-if="e.my_score !== null && e.my_score !== undefined">
              <div class="score-ring" :style="{ background: scoreGradient(e.my_score, e.total_score) }">
                <span class="score-num">{{ e.my_score }}</span>
                <span class="score-total">/ {{ e.total_score }}</span>
              </div>
              <div class="score-grade">{{ scoreGrade(e.my_score, e.total_score) }}</div>
              <div v-if="e.my_feedback" class="score-feedback">{{ e.my_feedback }}</div>
              <div class="score-locked">🔒 成绩已锁定</div>
            </template>
            <template v-else-if="e.my_submitted_at">
              <div class="score-pending">⏳</div>
              <div class="score-grade-text">待批改</div>
            </template>
            <template v-else>
              <div class="score-pending">📝</div>
              <div class="score-grade-text">未作答</div>
            </template>
          </div>

          <div v-else class="exam-progress-area">
            <div class="progress-ring">
              <span class="progress-num">{{ e.graded_count || 0 }}</span>
              <span class="progress-total">/ {{ e.submitted_count || 0 }}</span>
            </div>
            <div class="progress-label">已批改/已提交</div>
            <button class="grade-btn" @click="openGradeDialog(e)">📋 批改作答</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 发布测验弹窗 -->
    <el-dialog v-model="showCreateDialog" title="发布测验" width="720px" top="5vh">
      <el-form ref="createFormRef" :model="createForm" :rules="createRules" label-width="90px">
        <el-form-item label="测验标题" prop="title">
          <el-input v-model="createForm.title" placeholder="请输入测验标题" />
        </el-form-item>
        <el-form-item label="测验说明">
          <el-input v-model="createForm.description" type="textarea" :rows="2" placeholder="可选，测验的整体说明" />
        </el-form-item>
        <el-form-item label="开始时间" prop="start_time">
          <el-date-picker v-model="createForm.start_time" type="datetime" placeholder="选择开始时间" style="width:100%" value-format="YYYY-MM-DD HH:mm:ss" />
        </el-form-item>
        <el-form-item label="结束时间" prop="end_time">
          <el-date-picker v-model="createForm.end_time" type="datetime" placeholder="选择结束时间" style="width:100%" value-format="YYYY-MM-DD HH:mm:ss" />
        </el-form-item>
        <el-form-item label="测验附件">
          <el-upload
            :auto-upload="false"
            :on-change="handleAttachmentChange"
            :on-remove="handleAttachmentRemove"
            multiple
            :limit="10"
          >
            <el-button size="small">📎 上传附件</el-button>
          </el-upload>
          <div style="font-size:11px;color:#9ca3af;margin-top:4px">支持所有文件格式，最多 10 个文件，每个最大 50MB</div>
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
          💡 测验将自动发布到您所在方向专区的学生
        </div>
      </el-form>
      <template #footer>
        <el-button @click="showCreateDialog = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleCreate">发布</el-button>
      </template>
    </el-dialog>

    <!-- 学生作答弹窗 -->
    <el-dialog v-model="showAnswerDialog" :title="`提交作答 · ${answeringExam?.title}`" width="640px" top="5vh">
      <div v-if="answeringExam?.description" class="exam-question">
        <div class="question-label">📋 测验说明</div>
        <div class="question-content">{{ answeringExam.description }}</div>
      </div>

      <div v-if="examAttachments.length" class="exam-attachments">
        <div class="attachments-label">📎 测验附件</div>
        <div class="attachments-list">
          <div v-for="att in examAttachments" :key="att" class="file-item-row">
            <span class="file-icon-small">{{ fileIcon(att) }}</span>
            <span class="file-item-name">{{ att }}</span>
            <el-button size="small" text type="primary" @click.stop="openFilePreview(att)">预览</el-button>
            <el-button size="small" text type="success" @click.stop="downloadFile(att)">下载</el-button>
          </div>
        </div>
      </div>

      <div v-if="!examQuestions.length" class="exam-question">
        <div class="question-label">📋 题目内容</div>
        <div class="question-content">请根据测验要求作答</div>
        <div class="answer-area">
          <div class="answer-label">✏️ 你的作答</div>
          <el-input v-model="answerText" type="textarea" :rows="6" placeholder="请在此输入你的作答内容..." />
          <div class="answer-or">或上传文件</div>
          <el-upload ref="uploadRef" :auto-upload="false" multiple :limit="10" :on-change="handleFileChange" :on-remove="handleFileRemove">
            <el-button size="small">📎 选择文件</el-button>
            <template #tip>
              <div class="el-upload__tip">支持所有文件格式，最多 10 个文件，每个最大 50MB</div>
            </template>
          </el-upload>
        </div>
      </div>

      <div v-else>
        <div v-for="(q, qi) in examQuestions" :key="q.id" class="answer-question-block">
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

      <div class="answer-warning">
        ⚠️ 提交后不可修改，请确认作答内容无误
      </div>
      <template #footer>
        <el-button @click="showAnswerDialog = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmitAnswer">确认提交</el-button>
      </template>
    </el-dialog>

    <!-- 老师批改弹窗 -->
    <el-dialog v-model="showGradeDialog" :title="`批改作答 · ${gradingExam?.title}`" width="900px" top="5vh">
      <div class="grade-toolbar">
        <span class="grade-info">满分：{{ gradingExam?.total_score }} 分 · 已提交 {{ gradeList.filter(r => r.submitted_at).length }} 人</span>
        <el-button size="small" type="primary" :loading="submitting" @click="handleBatchGrade">💾 保存所有成绩</el-button>
      </div>

      <div v-if="gradeQuestions.length" class="grade-by-student">
        <el-collapse v-model="expandedStudents" accordion>
          <el-collapse-item v-for="stu in gradeList.filter(r => r.submitted_at)" :key="stu.student_id" :name="stu.student_id">
            <template #title>
              <div class="grade-stu-header">
                <span class="grade-stu-name">{{ stu.real_name }}</span>
                <span class="grade-stu-id">{{ stu.username }}</span>
                <span v-if="stu.is_locked" class="locked-score">{{ stu.score }} 分 🔒</span>
                <span v-else-if="stu.score !== null && stu.score !== undefined" class="unlocked-score">{{ stu.score }} 分</span>
              </div>
            </template>
            <div v-for="q in gradeQuestions" :key="q.id" class="grade-question-block">
              <div class="grade-question-header">
                <span>第 {{ q.sort_order + 1 }} 题 · {{ questionTypeLabel(q.question_type) }}（{{ q.score }}分）</span>
              </div>
              <div class="grade-question-title">{{ q.title }}</div>
              <div class="grade-stu-answer">
                <span class="grade-answer-label">学生作答：</span>
                <span v-if="getStuAnswer(stu.student_id, q.id)">{{ getStuAnswer(stu.student_id, q.id) }}</span>
                <span v-else class="no-answer">未作答</span>
                <template v-if="q.correct_answer">
                  <span class="grade-correct-label"> | 正确答案：</span>
                  <span class="grade-correct-value">{{ q.correct_answer }}</span>
                </template>
              </div>
            </div>
          </el-collapse-item>
        </el-collapse>
      </div>

      <el-table v-else :data="gradeList" stripe border max-height="500">
        <el-table-column prop="real_name" label="姓名" width="80" />
        <el-table-column prop="username" label="学号" width="110" />
        <el-table-column label="作答内容" min-width="200">
          <template #default="{ row }">
            <div v-if="row.answer" class="answer-preview">{{ row.answer }}</div>
            <template v-if="getScoreFiles(row).length">
              <div v-for="f in getScoreFiles(row)" :key="f" class="score-file-item">
                <span class="file-icon-small">{{ fileIcon(f) }}</span>
                <span class="file-item-name">{{ f }}</span>
                <el-button size="small" text type="primary" @click.stop="openFilePreview(f)">预览</el-button>
                <el-button size="small" text type="success" @click.stop="downloadFile(f)">下载</el-button>
              </div>
            </template>
            <span v-if="!row.answer && !getScoreFiles(row).length" class="no-answer">未作答</span>
          </template>
        </el-table-column>
        <el-table-column label="提交时间" width="120">
          <template #default="{ row }">
            <span v-if="row.submitted_at" class="time-text">{{ formatDate(row.submitted_at) }}</span>
            <span v-else class="no-answer">—</span>
          </template>
        </el-table-column>
        <el-table-column label="成绩" width="120">
          <template #default="{ row }">
            <div v-if="row.is_locked" class="locked-score">{{ row.score }} 分 🔒</div>
            <el-input-number v-else v-model="row.score" :min="0" :max="gradingExam?.total_score" size="small" style="width:100px" :disabled="!row.submitted_at" />
          </template>
        </el-table-column>
        <el-table-column label="评语" min-width="150">
          <template #default="{ row }">
            <span v-if="row.is_locked" class="locked-feedback">{{ row.feedback || '—' }}</span>
            <el-input v-else v-model="row.feedback" placeholder="可选" size="small" :disabled="!row.submitted_at" />
          </template>
        </el-table-column>
      </el-table>
      <div class="grade-note">💡 成绩保存后将锁定，不可再修改。未作答的学生无法录入成绩。</div>
    </el-dialog>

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
import { ElMessage, ElMessageBox } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import { examApi } from '@/api'
import { renderAsync as renderDocx } from 'docx-preview'
import * as XLSX from 'xlsx'

const authStore = useAuthStore()
const exams = ref<any[]>([])
const warnings = ref<any[]>([])
const loading = ref(false)
const submitting = ref(false)
const showCreateDialog = ref(false)
const showAnswerDialog = ref(false)
const showGradeDialog = ref(false)
const answeringExam = ref<any>(null)
const gradingExam = ref<any>(null)
const gradeList = ref<any[]>([])
const gradeQuestions = ref<any[]>([])
const gradeStudentAnswers = ref<any[]>([])
const expandedStudents = ref<number[]>([])
const answerText = ref('')
const answerFiles = ref<File[]>([])
const uploadRef = ref()
const createFormRef = ref()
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
const examQuestions = ref<any[]>([])
const questionAnswers = ref<Record<number, any>>({})
const createAttachments = ref<File[]>([])
const examAttachments = ref<string[]>([])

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
  createAttachments.value.push(file.raw)
}
function handleAttachmentRemove(file: any) {
  const idx = createAttachments.value.indexOf(file.raw)
  if (idx > -1) createAttachments.value.splice(idx, 1)
}
function fileIcon(filename: string) {
  const ext = filename.split('.').pop()?.toLowerCase() || ''
  if (['pdf'].includes(ext)) return '📕'
  if (['doc', 'docx'].includes(ext)) return '📘'
  if (['ppt', 'pptx'].includes(ext)) return '📙'
  if (['xls', 'xlsx'].includes(ext)) return '📗'
  if (['jpg', 'jpeg', 'png', 'gif'].includes(ext)) return '🖼️'
  if (['zip', 'rar'].includes(ext)) return '📦'
  if (['txt'].includes(ext)) return '📄'
  return '📎'
}

function openCreateDialog() {
  createForm.value = { title: '', description: '', exam_date: '', start_time: '', end_time: '', total_score: 100, questions: [] }
  createAttachments.value = []
  showCreateDialog.value = true
}

const createForm = ref({ title: '', description: '', exam_date: '', start_time: '', end_time: '', total_score: 100, questions: [] as any[] })
const createRules = {
  title: [{ required: true, message: '请输入测验标题', trigger: 'blur' }],
  start_time: [{ required: true, message: '请选择开始时间', trigger: 'change' }],
  end_time: [{ required: true, message: '请选择结束时间', trigger: 'change' }],
}

function examStatus(e: any): 'upcoming' | 'ongoing' | 'ended' {
  const now = new Date()
  if (e.start_time && new Date(e.start_time) > now) return 'upcoming'
  if (e.end_time && new Date(e.end_time) < now) return 'ended'
  return 'ongoing'
}

function formatDate(d: string) {
  if (!d) return ''
  return new Date(d).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

function scoreGradient(score: number, total: number) {
  const pct = score / total
  if (pct >= 0.9) return 'linear-gradient(135deg,#10b981,#06b6d4)'
  if (pct >= 0.7) return 'linear-gradient(135deg,#6366f1,#8b5cf6)'
  if (pct >= 0.6) return 'linear-gradient(135deg,#f59e0b,#ef4444)'
  return 'linear-gradient(135deg,#ef4444,#f43f5e)'
}

function scoreGrade(score: number, total: number) {
  const pct = score / total
  if (pct >= 0.9) return '优秀'
  if (pct >= 0.7) return '良好'
  if (pct >= 0.6) return '及格'
  return '不及格'
}

function warningIcon(level: string) {
  const map: Record<string, string> = { high: '🚨', medium: '⚠️', low: '💡', normal: '✅' }
  return map[level] || '📊'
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

function previewImage(url: string) {
  const filename = url.replace('/uploads/', '')
  openFilePreview(filename)
}

function handleFileChange(file: any) {
  answerFiles.value.push(file.raw)
}

function handleFileRemove(file: any) {
  const idx = answerFiles.value.indexOf(file.raw)
  if (idx > -1) answerFiles.value.splice(idx, 1)
}

function getScoreFiles(row: any): string[] {
  if (!row) return []
  const raw = row.answer_file
  if (!raw) return []
  if (Array.isArray(raw)) return raw
  if (typeof raw === 'string' && raw.startsWith('[')) {
    try { return JSON.parse(raw) } catch { return [raw] }
  }
  return [raw]
}

const cardColors = ['#6366f1', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444']

async function openAnswerDialog(exam: any) {
  answeringExam.value = exam
  answerText.value = ''
  answerFiles.value = []
  questionAnswers.value = {}
  examQuestions.value = []
  examAttachments.value = []
  showAnswerDialog.value = true

  try {
    const res: any = await examApi.getExamQuestions(exam.id)
    const data = res.data || res
    examQuestions.value = data.questions || []
    examAttachments.value = data.attachments || []
    if (data.myAnswers && data.myAnswers.length) {
      for (const a of data.myAnswers) {
        if (a.question_id) {
          const q = examQuestions.value.find((qq: any) => qq.id === a.question_id)
          if (q && q.question_type === 'multiple_choice') {
            questionAnswers.value[a.question_id] = a.answer ? a.answer.split(',') : []
          } else {
            questionAnswers.value[a.question_id] = a.answer || ''
          }
        }
      }
    }
  } catch {
    examQuestions.value = []
  }
}

async function handleSubmitAnswer() {
  const hasQ = examQuestions.value.length > 0
  if (!hasQ && !answerText.value && !answerFiles.value.length) {
    ElMessage.warning('请填写作答内容或上传文件')
    return
  }
  await ElMessageBox.confirm('提交后不可修改，确认提交吗？', '确认提交', { type: 'warning', confirmButtonText: '确认提交' })
  submitting.value = true
  try {
    const formData = new FormData()
    formData.append('exam_id', String(answeringExam.value.id))
    if (answerText.value) formData.append('answer', answerText.value)
    answerFiles.value.forEach(f => formData.append('files', f))

    if (hasQ) {
      const qaList: any[] = []
      for (const q of examQuestions.value) {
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

    await examApi.submitAnswer(formData)
    ElMessage.success('作答提交成功，等待老师批改')
    showAnswerDialog.value = false
    fetchExams()
  } finally { submitting.value = false }
}

async function openGradeDialog(exam: any) {
  gradingExam.value = exam
  showGradeDialog.value = true
  gradeQuestions.value = []
  gradeStudentAnswers.value = []
  expandedStudents.value = []
  try {
    const res: any = await examApi.getDetail(exam.id)
    const detail = res.data
    gradeList.value = detail.scores.map((s: any) => ({
      student_id: s.student_id,
      real_name: s.real_name,
      username: s.username,
      answer: s.answer,
      answer_file: s.files && s.files.length ? s.files : s.answer_file,
      submitted_at: s.submitted_at,
      score: s.score ?? null,
      feedback: s.feedback || '',
      is_locked: s.is_locked || 0,
    }))
    if (detail.questions && detail.questions.length) {
      gradeQuestions.value = detail.questions
      gradeStudentAnswers.value = detail.studentAnswers || []
    }
  } catch { ElMessage.error('加载作答数据失败') }
}

function getStuAnswer(studentId: number, questionId: number): string {
  const a = gradeStudentAnswers.value.find((x: any) => x.student_id === studentId && x.question_id === questionId)
  return a?.answer || ''
}

async function handleBatchGrade() {
  const toGrade = gradeList.value.filter(r => r.submitted_at && !r.is_locked && r.score !== null && r.score !== undefined)
  if (toGrade.length === 0) { ElMessage.warning('没有可录入的成绩（未作答或已锁定）'); return }
  await ElMessageBox.confirm(`确认录入 ${toGrade.length} 条成绩？成绩保存后将锁定，不可修改。`, '确认录入', { type: 'warning', confirmButtonText: '确认录入' })
  submitting.value = true
  try {
    await examApi.batchGrade({ exam_id: gradingExam.value.id, scores: toGrade })
    ElMessage.success('成绩录入成功并已锁定')
    showGradeDialog.value = false
    fetchExams()
  } finally { submitting.value = false }
}

async function handleCreate() {
  try { await createFormRef.value?.validate() } catch { return }
  if (!createForm.value.questions.length) {
    ElMessage.warning('请至少添加一道题目')
    return
  }
  for (let i = 0; i < createForm.value.questions.length; i++) {
    if (!createForm.value.questions[i].title.trim()) {
      ElMessage.warning(`第 ${i + 1} 题题目内容不能为空`)
      return
    }
  }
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
      fd.append('start_time', createForm.value.start_time)
      fd.append('end_time', createForm.value.end_time)
      fd.append('questions', JSON.stringify(mappedQuestions))
      createAttachments.value.forEach(f => fd.append('attachments', f))
      await examApi.createExam(fd)
    } else {
      const payload: any = { ...createForm.value, questions: mappedQuestions }
      await examApi.createExam(payload)
    }
    ElMessage.success('测验发布成功')
    showCreateDialog.value = false
    createForm.value = { title: '', description: '', exam_date: '', start_time: '', end_time: '', total_score: 100, questions: [] }
    createAttachments.value = []
    fetchExams()
  } finally { submitting.value = false }
}

async function handleExportGrades() {
  try {
    const res: any = await examApi.exportGrades()
    const blob = new Blob([res], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = '成绩单.xlsx'
    a.click()
    URL.revokeObjectURL(url)
    ElMessage.success('导出成功')
  } catch { ElMessage.error('导出失败') }
}

async function fetchExams() {
  loading.value = true
  try {
    const res: any = await examApi.getExams()
    exams.value = res.data || []
  } finally { loading.value = false }
}

onMounted(async () => {
  fetchExams()
  if (authStore.isStudent) {
    try {
      const res: any = await examApi.getWarnings()
      warnings.value = (res.data || []).filter((w: any) => w.level !== 'normal')
    } catch {}
  }
})
</script>

<style scoped>
.page-container { width: 100%; }
.page-header { display: flex; align-items: flex-end; justify-content: space-between; margin-bottom: 24px; }
.page-header h2 { font-size: 22px; font-weight: 700; color: var(--text-primary); margin-bottom: 2px; }
.header-sub { font-size: 13px; color: var(--text-secondary); }
.create-btn { background: var(--brand-primary); border: none; color: #fff; font-size: 14px; font-weight: 600; padding: 10px 20px; border-radius: var(--radius-sm); cursor: pointer; transition: opacity 0.15s; }
.create-btn:hover { opacity: 0.9; }
.export-grade-btn { background: var(--success); }
.export-grade-btn:hover { opacity: 0.9; }

.warning-section { display: flex; flex-direction: column; gap: 10px; margin-bottom: 20px; }
.warning-card { display: flex; align-items: center; gap: 14px; padding: 14px 18px; border-radius: var(--radius-md); border-left: 4px solid; }
.level-high { background: #fef2f2; border-color: var(--danger); }
.level-medium { background: #fffbeb; border-color: var(--warning); }
.level-low { background: #ecfdf5; border-color: var(--success); }
.warning-icon { font-size: 24px; }
.warning-body { flex: 1; }
.warning-title { font-size: 14px; font-weight: 600; color: var(--text-primary); margin-bottom: 3px; }
.warning-detail { font-size: 12px; color: var(--text-secondary); }
.warning-score { font-size: 20px; font-weight: 700; color: var(--danger); }

.exam-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(440px, 1fr)); gap: 12px; }
.exam-card { background: var(--bg-card); border-radius: var(--radius-md); overflow: hidden; border: 1px solid var(--border-color); box-shadow: var(--shadow-sm); display: flex; transition: all 0.2s; }
.exam-card:hover { transform: translateY(-2px); box-shadow: var(--shadow-md); border-color: var(--ec); }
.exam-bar { width: 4px; background: var(--ec); flex-shrink: 0; }
.exam-body { flex: 1; padding: 18px 22px; display: flex; align-items: flex-start; gap: 20px; }
.exam-main { flex: 1; }
.exam-title { font-size: 16px; font-weight: 700; color: var(--text-primary); margin-bottom: 8px; }
.exam-meta { display: flex; gap: 16px; flex-wrap: wrap; font-size: 12px; color: var(--text-muted); margin-bottom: 6px; }
.exam-desc { font-size: 13px; color: var(--text-secondary); margin-bottom: 10px; line-height: 1.5; }

.student-actions { margin-top: 10px; }
.answer-btn { background: var(--brand-primary); border: none; color: #fff; padding: 8px 18px; border-radius: var(--radius-sm); font-size: 13px; font-weight: 600; cursor: pointer; transition: opacity 0.15s; }
.answer-btn:hover { opacity: 0.9; }
.submitted-tip { font-size: 12px; color: var(--success); font-weight: 600; }
.not-started-tip { font-size: 12px; color: var(--text-muted); font-weight: 600; }
.ended-tip { font-size: 12px; color: var(--danger); font-weight: 600; }

.exam-score-area { display: flex; flex-direction: column; align-items: center; gap: 4px; min-width: 90px; }
.score-ring { width: 68px; height: 68px; border-radius: 50%; display: flex; flex-direction: column; align-items: center; justify-content: center; box-shadow: var(--shadow-md); }
.score-num { font-size: 22px; font-weight: 700; color: #fff; line-height: 1; }
.score-total { font-size: 10px; color: rgba(255,255,255,.8); }
.score-grade { font-size: 12px; font-weight: 600; color: var(--text-primary); }
.score-feedback { font-size: 11px; color: var(--text-secondary); max-width: 90px; text-align: center; line-height: 1.3; }
.score-locked { font-size: 11px; color: var(--text-muted); }
.score-pending { font-size: 32px; }
.score-grade-text { font-size: 12px; color: var(--text-muted); }

.exam-progress-area { display: flex; flex-direction: column; align-items: center; gap: 6px; min-width: 90px; }
.progress-ring { background: #eff6ff; width: 64px; height: 64px; border-radius: 50%; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.progress-num { font-size: 20px; font-weight: 700; color: var(--brand-primary); line-height: 1; }
.progress-total { font-size: 10px; color: var(--text-muted); }
.progress-label { font-size: 11px; color: var(--text-muted); }
.grade-btn { background: var(--brand-primary); border: none; color: #fff; padding: 7px 14px; border-radius: var(--radius-sm); font-size: 12px; font-weight: 600; cursor: pointer; transition: opacity 0.15s; white-space: nowrap; }
.grade-btn:hover { opacity: 0.9; }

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

.exam-question { background: #eff6ff; border-radius: var(--radius-md); padding: 14px 16px; margin-bottom: 16px; }
.question-label { font-size: 12px; color: var(--brand-primary); font-weight: 600; margin-bottom: 8px; }
.question-content { font-size: 14px; color: var(--text-primary); line-height: 1.7; white-space: pre-wrap; }
.answer-area { margin-bottom: 12px; }
.answer-label { font-size: 12px; color: var(--text-primary); font-weight: 600; margin-bottom: 8px; }
.answer-or { font-size: 12px; color: var(--text-muted); text-align: center; margin: 10px 0; }
.answer-warning { font-size: 12px; color: var(--warning); background: #fffbeb; padding: 10px 14px; border-radius: var(--radius-sm); border-left: 3px solid var(--warning); margin-top: 12px; }

.answer-question-block { background: var(--bg-section); border: 1px solid var(--border-color); border-radius: var(--radius-md); padding: 14px 16px; margin-bottom: 12px; }
.answer-question-header { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.answer-question-num { font-size: 13px; font-weight: 600; color: var(--text-primary); }
.answer-question-score { font-size: 12px; color: var(--text-muted); }
.answer-question-title { font-size: 14px; color: var(--text-primary); line-height: 1.6; margin-bottom: 10px; }
.answer-radio-group { display: flex; flex-direction: column; gap: 8px; }
.answer-radio-item { margin: 0 !important; }
.answer-checkbox-group { display: flex; flex-direction: column; gap: 8px; }
.answer-checkbox-item { margin: 0 !important; }

.grade-toolbar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.grade-info { font-size: 13px; color: var(--text-secondary); }
.grade-by-student { margin-bottom: 12px; }
.grade-stu-header { display: flex; align-items: center; gap: 12px; }
.grade-stu-name { font-size: 14px; font-weight: 600; color: var(--text-primary); }
.grade-stu-id { font-size: 12px; color: var(--text-muted); }
.locked-score { font-size: 13px; font-weight: 600; color: var(--success); }
.unlocked-score { font-size: 13px; font-weight: 600; color: var(--brand-primary); }
.grade-question-block { background: #eff6ff; border-radius: var(--radius-sm); padding: 10px 14px; margin-bottom: 8px; }
.grade-question-header { font-size: 12px; font-weight: 600; color: var(--brand-primary); margin-bottom: 4px; }
.grade-question-title { font-size: 13px; color: var(--text-primary); margin-bottom: 6px; }
.grade-stu-answer { font-size: 13px; color: var(--text-secondary); }
.grade-answer-label { font-weight: 600; color: var(--text-primary); }
.grade-correct-label { font-weight: 600; color: var(--success); }
.grade-correct-value { color: var(--success); font-weight: 600; }

.answer-preview { font-size: 12px; color: var(--text-primary); line-height: 1.4; max-height: 60px; overflow: hidden; }
.score-file-item { margin-top: 4px; display: flex; align-items: center; gap: 6px; }
.file-icon-small { font-size: 16px; }
.file-item-row { display: flex; align-items: center; gap: 8px; padding: 8px 12px; background: var(--bg-card); border-radius: var(--radius-sm); border: 1px solid var(--border-color); transition: all 0.15s; }
.file-item-row:hover { background: #eff6ff; border-color: var(--brand-primary-light); }
.file-item-name { font-size: 13px; color: var(--text-primary); font-weight: 500; flex: 1; word-break: break-all; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.time-text { font-size: 11px; color: var(--text-muted); }
.locked-feedback { font-size: 12px; color: var(--text-secondary); }
.no-answer { font-size: 12px; color: var(--text-muted); }
.grade-note { font-size: 12px; color: var(--text-muted); margin-top: 12px; padding: 10px 14px; background: var(--bg-section); border-radius: var(--radius-sm); }

.exam-attachments { background: #ecfdf5; border-radius: var(--radius-md); padding: 14px 16px; margin-bottom: 16px; border: 1px solid #a7f3d0; }
.attachments-label { font-size: 12px; color: var(--success); font-weight: 600; margin-bottom: 10px; }
.attachments-list { display: flex; flex-direction: column; gap: 8px; }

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
