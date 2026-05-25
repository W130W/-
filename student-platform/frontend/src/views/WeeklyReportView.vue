<template>
  <div class="wr-page">

    <!-- ===== 学生端 ===== -->
    <template v-if="authStore.isStudent">
      <!-- 顶部标题栏 -->
      <div class="wr-topbar">
        <div class="wr-topbar-left">
          <h2>📝 学习周报</h2>
          <span class="wr-week-tag">{{ form.dateRange?.[0] || currentWeek.start }} ~ {{ form.dateRange?.[1] || currentWeek.end }}</span>
        </div>
        <div class="wr-topbar-right">
          <el-tag v-if="hasThisWeek" type="success" size="large">✅ 本周已提交</el-tag>
        </div>
      </div>

      <!-- 本周数据统计卡片 -->
      <div class="wr-stats-row">
        <div class="wr-stat-card" style="--c:var(--brand-primary)">
          <div class="wr-stat-icon">⏱️</div>
          <div class="wr-stat-val">{{ weekStats.duration_text || '0分钟' }}</div>
          <div class="wr-stat-label">本周学习时长</div>
        </div>
        <div class="wr-stat-card" style="--c:#10b981">
          <div class="wr-stat-icon">📚</div>
          <div class="wr-stat-val">{{ weekStats.completed_materials || 0 }}</div>
          <div class="wr-stat-label">完成资料数</div>
        </div>
        <div class="wr-stat-card" style="--c:#f59e0b">
          <div class="wr-stat-icon">✅</div>
          <div class="wr-stat-val">{{ weekStats.checkin_count || 0 }}</div>
          <div class="wr-stat-label">打卡次数</div>
        </div>
        <div class="wr-stat-card" style="--c:#ef4444">
          <div class="wr-stat-icon">📄</div>
          <div class="wr-stat-val">{{ weekStats.assignment_count || 0 }}</div>
          <div class="wr-stat-label">提交作业数</div>
        </div>
      </div>

      <!-- 左右分栏 -->
      <div class="wr-split">

        <!-- 左侧：编辑区 -->
        <div class="wr-edit-panel">
          <div class="wr-panel-header" style="background:var(--brand-primary)">
            <span>✍️ 填写本周周报</span>
            <div class="wr-date-range">
              <span>📅 {{ currentWeek.start }}</span>
              <span style="margin:0 4px;opacity:.7">→</span>
              <span>{{ currentWeek.end }}</span>
            </div>
          </div>
          <div class="wr-panel-body">
            <!-- 日期范围选择 -->
            <div class="wr-field">
              <div class="wr-field-label" style="color:var(--brand-primary)">📅 周报时间范围 <span class="wr-required">*</span></div>
              <el-date-picker
                v-model="form.dateRange"
                type="daterange"
                range-separator="至"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                value-format="YYYY-MM-DD"
                style="width:100%"
                :shortcuts="dateShortcuts"
              />
            </div>
            <div class="wr-field">
              <div class="wr-field-label" style="color:var(--brand-primary)">📚 本周学习了什么？<span class="wr-required">*</span></div>
              <el-input
                v-model="form.content_learned"
                type="textarea"
                :rows="7"
                placeholder="详细描述本周的学习内容，例如：&#10;• 学习了哪些知识点&#10;• 完成了哪些任务&#10;• 参加了哪些活动..."
                show-word-limit
                maxlength="1000"
              />
            </div>
            <div class="wr-field">
              <div class="wr-field-label" style="color:#f59e0b">❓ 遇到了哪些问题？</div>
              <el-input
                v-model="form.content_problems"
                type="textarea"
                :rows="4"
                placeholder="描述学习中遇到的困惑、难点..."
                show-word-limit
                maxlength="500"
              />
            </div>
            <div class="wr-field">
              <div class="wr-field-label" style="color:#10b981">🎯 下周学习计划</div>
              <el-input
                v-model="form.content_plan"
                type="textarea"
                :rows="4"
                placeholder="描述下周的学习目标和计划..."
                show-word-limit
                maxlength="500"
              />
            </div>

            <!-- 操作按钮 -->
            <div class="wr-actions">
              <button class="wr-btn-preview" :class="{ loading: generating }" @click="generatePreview" :disabled="!form.content_learned.trim() || generating">
                <span v-if="!generating">🤖 生成预览</span>
                <span v-else>⏳ DeepSeek 思考中...</span>
              </button>
              <button class="wr-btn-submit" :class="{ loading: submitting }" @click="handleSubmit" :disabled="!form.content_learned.trim() || submitting || hasThisWeek">
                <span v-if="hasThisWeek">✅ 本周已提交</span>
                <span v-else-if="!submitting">✅ 确认提交</span>
                <span v-else>提交中...</span>
              </button>
            </div>
            <div class="wr-submit-hint">提交后 DeepSeek AI 将自动生成完整周报，约需 10~30 秒</div>
          </div>
        </div>

        <!-- 右侧：预览区 -->
        <div class="wr-preview-panel">
          <div class="wr-panel-header" style="background:var(--text-primary)">
            <span>📄 AI 生成预览</span>
          </div>
          <div class="wr-panel-body wr-preview-body">
            <!-- 空状态 -->
            <div v-if="!previewHtml && !generating" class="wr-preview-empty">
              <div class="wr-empty-icon">🤖</div>
              <div class="wr-empty-title">等待生成</div>
              <div class="wr-empty-hint">填写左侧内容后，点击「生成预览」<br>DeepSeek 将生成图文并茂的周报</div>
            </div>
            <!-- 生成中 -->
            <div v-else-if="generating" class="wr-generating">
              <div class="wr-gen-anim">🤖</div>
              <div class="wr-gen-text">DeepSeek 正在生成周报...</div>
              <div class="wr-gen-sub">通常需要 15~40 秒，请耐心等待</div>
              <div class="wr-gen-dots"><span></span><span></span><span></span></div>
            </div>
            <!-- 预览内容 -->
            <div v-else class="wr-report-html" v-html="previewHtml"></div>
          </div>
        </div>
      </div>

      <!-- 历史周报列表 -->
      <div class="wr-history">
        <div class="wr-history-header">
          <h3>📚 历史周报</h3>
          <span class="wr-history-count">共 {{ reports.length }} 份</span>
        </div>
        <el-empty v-if="!reports.length" description="还没有提交过周报" :image-size="60" />
        <div v-else class="wr-history-list">
          <div v-for="r in reports" :key="r.id" class="wr-history-item" @click="openDetail(r)">
            <div class="wr-hi-left">
              <div class="wr-hi-week">{{ r.week_start }} ~ {{ r.week_end }}</div>
              <div class="wr-hi-preview">{{ r.content_learned?.substring(0, 60) }}...</div>
            </div>
            <div class="wr-hi-right">
              <div v-if="r.status === 'pending'" class="wr-hi-pending">生成中</div>
              <div class="wr-hi-time">{{ formatTime(r.created_at) }}</div>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- ===== 老师端 ===== -->
    <template v-else>
      <div class="wr-topbar">
        <div class="wr-topbar-left">
          <h2>📊 学生周报管理</h2>
          <span class="wr-week-tag">{{ currentWeek.start }} ~ {{ currentWeek.end }}</span>
        </div>
        <div class="wr-topbar-right">
          <el-select v-model="filterStudentId" placeholder="全部学生" clearable size="small" style="width:160px;margin-right:10px" @change="fetchReports(true)">
            <el-option v-for="s in studentList" :key="s.id" :label="`${s.real_name}(@${s.username})`" :value="s.id" />
          </el-select>
          <button class="wr-btn-analysis" :class="{ loading: analyzing }" @click="handleAnalysis" :disabled="analyzing">
            <span v-if="!analyzing">📊 生成班级分析</span>
            <span v-else>⏳ AI 分析中...</span>
          </button>
        </div>
      </div>

      <!-- 班级分析结果 -->
      <div v-if="analysisHtml" class="wr-analysis-box">
        <div class="wr-analysis-header">
          <span>🤖 DeepSeek 班级学习分析报告</span>
          <el-button size="small" text @click="analysisHtml = ''">关闭</el-button>
        </div>
        <div class="wr-report-html" v-html="analysisHtml"></div>
      </div>

      <!-- 周报列表 -->
      <div class="wr-teacher-list" v-loading="loading">
        <el-empty v-if="!reports.length && !loading" description="暂无学生提交周报" :image-size="80" />
        <div v-for="r in reports" :key="r.id" class="wr-teacher-item" @click="openDetail(r)">
          <div class="wr-ti-avatar" :style="{ background: avatarColor(r.student_name) }">
            {{ r.student_name?.charAt(0) }}
          </div>
          <div class="wr-ti-info">
            <div class="wr-ti-name">{{ r.student_name }} <span class="wr-ti-username">@{{ r.username }}</span></div>
            <div class="wr-ti-week">{{ r.week_start }} ~ {{ r.week_end }}</div>
            <div class="wr-ti-preview">{{ r.content_learned?.substring(0, 80) }}...</div>
          </div>
          <div class="wr-ti-right">
            <div v-if="r.status === 'pending'" class="wr-ti-pending">生成中</div>
            <div v-else class="wr-ti-status">✅ 已生成</div>
            <div class="wr-ti-time">{{ formatTime(r.created_at) }}</div>
          </div>
        </div>
      </div>
      <div v-if="hasMore" class="wr-load-more">
        <el-button @click="loadMore" :loading="loading">加载更多</el-button>
      </div>
    </template>

    <!-- 周报详情弹窗 -->
    <el-dialog v-model="showDetail" :title="`周报 · ${detailReport?.week_start} ~ ${detailReport?.week_end}`" width="860px" destroy-on-close>
      <div v-if="detailReport" class="wr-detail">
        <!-- 学生信息（老师视角） -->
        <div v-if="!authStore.isStudent" class="wr-detail-student">
          <div class="wr-ds-avatar" :style="{ background: avatarColor(detailReport.student_name) }">
            {{ detailReport.student_name?.charAt(0) }}
          </div>
          <div>
            <div class="wr-ds-name">{{ detailReport.student_name }}</div>
            <div class="wr-ds-username">@{{ detailReport.username }}</div>
          </div>
          <div v-if="detailReport.ai_score" class="wr-ds-score" :style="{ background: scoreGrad(detailReport.ai_score) }">
            {{ detailReport.ai_score }} 分
          </div>
          <el-button size="small" @click="handleRegenerate(detailReport.id)" :loading="regenerating" style="margin-left:auto">
            🔄 重新生成
          </el-button>
        </div>

        <!-- 原始内容 -->
        <el-collapse style="margin-bottom:16px">
          <el-collapse-item>
            <template #title><span style="font-size:13px;color:#6b7280;font-weight:600">📝 原始提交内容</span></template>
            <div class="wr-raw-section" style="border-left:4px solid var(--brand-primary)">
              <div class="wr-raw-label">本周学习内容</div>
              <div class="wr-raw-body">{{ detailReport.content_learned }}</div>
            </div>
            <div v-if="detailReport.content_problems" class="wr-raw-section" style="border-left:4px solid #f59e0b">
              <div class="wr-raw-label">遇到的问题</div>
              <div class="wr-raw-body">{{ detailReport.content_problems }}</div>
            </div>
            <div v-if="detailReport.content_plan" class="wr-raw-section" style="border-left:4px solid #10b981">
              <div class="wr-raw-label">下周计划</div>
              <div class="wr-raw-body">{{ detailReport.content_plan }}</div>
            </div>
          </el-collapse-item>
        </el-collapse>

        <!-- AI 生成周报 -->
        <div class="wr-detail-ai">
          <div class="wr-detail-ai-header">
            <span>🤖 DeepSeek AI 生成周报</span>
            <div style="display:flex;align-items:center;gap:8px">
              <el-button v-if="authStore.isStudent" size="small" @click="handleRegenerate(detailReport.id)" :loading="regenerating">
                🔄 重新生成
              </el-button>
            </div>
          </div>
          <div v-if="detailReport.status === 'pending'" class="wr-detail-pending">
            <div class="wr-gen-anim">🤖</div>
            <div>DeepSeek 正在生成周报，约需 10~30 秒</div>
            <el-button size="small" @click="refreshDetail" style="margin-top:10px">🔄 刷新</el-button>
          </div>
          <div v-else-if="detailParsed?.html" class="wr-report-html" v-html="detailParsed.html"></div>
          <div v-else class="wr-detail-pending">暂无 AI 生成内容</div>
        </div>
      </div>
    </el-dialog>

  </div>
</template>


<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import { weeklyReportApi } from '@/api'

const authStore = useAuthStore()

// 本周范围
function getWeekRange() {
  const now = new Date()
  const day = now.getDay()
  const diff = day === 0 ? -6 : 1 - day
  const mon = new Date(now); mon.setDate(now.getDate() + diff); mon.setHours(0,0,0,0)
  const sun = new Date(mon); sun.setDate(mon.getDate() + 6)
  const fmt = (d: Date) => d.toISOString().split('T')[0]
  return { start: fmt(mon), end: fmt(sun) }
}
const currentWeek = getWeekRange()

// 状态
const weekStats = ref<any>({})
const reports = ref<any[]>([])
const studentList = ref<any[]>([])
const loading = ref(false)
const submitting = ref(false)
const generating = ref(false)
const analyzing = ref(false)
const regenerating = ref(false)
const showDetail = ref(false)
const detailReport = ref<any>(null)
const filterStudentId = ref<number | null>(null)
const analysisHtml = ref('')
const previewHtml = ref('')
const page = ref(1)
const hasMore = ref(false)

const form = ref({ content_learned: '', content_problems: '', content_plan: '', dateRange: [currentWeek.start, currentWeek.end] as string[] })

// 定时器管理
let detailTimer: ReturnType<typeof setTimeout> | null = null
let regenerateTimer: ReturnType<typeof setTimeout> | null = null

// 日期快捷选项
const dateShortcuts = [
  { text: '本周', value: () => { const w = getWeekRange(); return [new Date(w.start), new Date(w.end)] } },
  { text: '上周', value: () => { const now = new Date(); const day = now.getDay(); const diff = day === 0 ? -6 : 1 - day; const mon = new Date(now); mon.setDate(now.getDate() + diff - 7); const sun = new Date(mon); sun.setDate(mon.getDate() + 6); return [mon, sun] } },
  { text: '本月', value: () => { const now = new Date(); return [new Date(now.getFullYear(), now.getMonth(), 1), new Date(now.getFullYear(), now.getMonth() + 1, 0)] } },
]

const hasThisWeek = computed(() => {
  const start = form.value.dateRange?.[0]
  if (!start) return false
  return reports.value.some(r => r.week_start === start)
})

const detailParsed = computed(() => {
  if (!detailReport.value?.ai_review) return null
  try { return JSON.parse(detailReport.value.ai_review) } catch { return null }
})

function scoreGrad(score: number) {
  if (score >= 90) return 'linear-gradient(135deg,#10b981,#06b6d4)'
  if (score >= 75) return 'linear-gradient(135deg,#6366f1,#8b5cf6)'
  if (score >= 60) return 'linear-gradient(135deg,#f59e0b,#ef4444)'
  return 'linear-gradient(135deg,#ef4444,#f43f5e)'
}

function avatarColor(name: string) {
  const colors = ['#6366f1','#8b5cf6','#06b6d4','#10b981','#f59e0b','#ef4444','#f97316']
  let h = 0; for (let i = 0; i < (name?.length || 0); i++) h += name.charCodeAt(i)
  return colors[h % colors.length]
}

function formatTime(t: string) {
  if (!t) return ''
  const d = new Date(t), now = new Date()
  const diff = now.getTime() - d.getTime()
  if (diff < 3600000) return `${Math.floor(diff/60000)}分钟前`
  if (diff < 86400000) return `${Math.floor(diff/3600000)}小时前`
  if (diff < 86400000*7) return `${Math.floor(diff/86400000)}天前`
  return d.toLocaleDateString('zh-CN')
}

// 生成预览（调用 DeepSeek）
async function generatePreview() {
  if (!form.value.content_learned.trim()) { ElMessage.warning('请先填写本周学习内容'); return }
  if (!form.value.dateRange?.[0] || !form.value.dateRange?.[1]) { ElMessage.warning('请先选择周报时间范围'); return }
  generating.value = true
  previewHtml.value = ''
  try {
    const res: any = await weeklyReportApi.previewReport({
      content_learned: form.value.content_learned,
      content_problems: form.value.content_problems,
      content_plan: form.value.content_plan,
      week_start: form.value.dateRange[0],
      week_end: form.value.dateRange[1],
    })
    previewHtml.value = res.data?.html || ''
  } catch {
    ElMessage.error('生成预览失败，请稍后重试')
  } finally {
    generating.value = false
  }
}

// 确认提交
async function handleSubmit() {
  if (!form.value.content_learned.trim()) { ElMessage.warning('请填写本周学习内容'); return }
  if (!form.value.dateRange?.[0] || !form.value.dateRange?.[1]) { ElMessage.warning('请选择周报时间范围'); return }
  if (hasThisWeek.value) { ElMessage.warning('该时间段已提交过周报'); return }
  await ElMessageBox.confirm('提交后不可修改，确认提交吗？', '确认提交', { type: 'info', confirmButtonText: '确认提交' })
  submitting.value = true
  try {
    await weeklyReportApi.submit({
      content_learned: form.value.content_learned,
      content_problems: form.value.content_problems,
      content_plan: form.value.content_plan,
      week_start: form.value.dateRange[0],
      week_end: form.value.dateRange[1],
    })
    ElMessage.success('周报提交成功！AI 正在生成完整周报...')
    form.value = { content_learned: '', content_problems: '', content_plan: '', dateRange: [currentWeek.start, currentWeek.end] }
    previewHtml.value = ''
    await fetchReports(true)
  } finally { submitting.value = false }
}

// 获取周报列表
async function fetchReports(reset = false) {
  if (reset) { page.value = 1; reports.value = [] }
  loading.value = true
  try {
    const params: any = { page: page.value, pageSize: 10 }
    if (filterStudentId.value) params.student_id = filterStudentId.value
    const res: any = await weeklyReportApi.getList(params)
    const list = res.data?.list || []
    if (reset) reports.value = list
    else reports.value.push(...list)
    hasMore.value = reports.value.length < (res.data?.total || 0)
  } finally { loading.value = false }
}

async function loadMore() { page.value++; await fetchReports() }

// 打开详情
async function openDetail(r: any) {
  // 清理之前的定时器
  if (detailTimer) { clearTimeout(detailTimer); detailTimer = null }
  detailReport.value = r
  showDetail.value = true
  if (r.status === 'pending') detailTimer = setTimeout(refreshDetail, 5000)
}

async function refreshDetail() {
  if (!detailReport.value) return
  try {
    const res: any = await weeklyReportApi.getDetail(detailReport.value.id)
    detailReport.value = res.data
    const idx = reports.value.findIndex(r => r.id === detailReport.value.id)
    if (idx !== -1) reports.value[idx] = { ...reports.value[idx], ...res.data }
  } catch {}
}

// 重新生成
async function handleRegenerate(id: number) {
  regenerating.value = true
  try {
    await weeklyReportApi.regenerateAI(id)
    ElMessage.success('AI 正在重新生成，约需 10~30 秒')
    if (regenerateTimer) { clearTimeout(regenerateTimer); regenerateTimer = null }
    regenerateTimer = setTimeout(refreshDetail, 15000)
  } finally { regenerating.value = false }
}

// 老师：生成班级分析
async function handleAnalysis() {
  analyzing.value = true
  analysisHtml.value = ''
  try {
    const res: any = await weeklyReportApi.generateClassAnalysis({
      week_start: currentWeek.start,
      week_end: currentWeek.end,
    })
    if (res.data?.html) {
      analysisHtml.value = res.data.html
      ElMessage.success('班级分析报告已生成')
    } else {
      ElMessage.warning(res.message || '生成失败')
    }
  } catch {
    ElMessage.error('生成失败，请稍后重试')
  } finally {
    analyzing.value = false
  }
}

onMounted(async () => {
  fetchReports(true)
  if (authStore.isStudent) {
    try {
      const res: any = await weeklyReportApi.getMyStats()
      weekStats.value = res.data || {}
    } catch {}
  } else {
    try {
      const res: any = await weeklyReportApi.getStudents()
      studentList.value = res.data || []
    } catch {}
  }
})

onUnmounted(() => {
  if (detailTimer) { clearTimeout(detailTimer); detailTimer = null }
  if (regenerateTimer) { clearTimeout(regenerateTimer); regenerateTimer = null }
})
</script>


<style scoped>
.wr-page { width: 100%; }

.wr-date-range {
  font-size:12px; color:rgba(255,255,255,.9);
  background:rgba(255,255,255,.15);
  padding:4px 12px; border-radius:20px;
  display:flex; align-items:center;
  font-weight:600; letter-spacing:.3px;
}

.wr-topbar { display:flex; align-items:center; justify-content:space-between; margin-bottom:20px; flex-wrap:wrap; gap:12px; }
.wr-topbar-left { display:flex; align-items:center; gap:12px; }
.wr-topbar-left h2 { font-size:22px; font-weight:700; color:var(--text-primary); margin:0; }
.wr-week-tag { background:#eff6ff; color:var(--brand-primary); font-size:12px; font-weight:600; padding:4px 12px; border-radius:20px; }
.wr-topbar-right { display:flex; align-items:center; gap:10px; }

.wr-stats-row { display:grid; grid-template-columns:repeat(4,1fr); gap:12px; margin-bottom:20px; }
.wr-stat-card {
  background:var(--bg-card); border-radius:var(--radius-md); padding:18px 16px;
  border-top:4px solid var(--c);
  box-shadow:var(--shadow-sm);
  text-align:center; transition:transform .15s;
}
.wr-stat-card:hover { transform:translateY(-3px); }
.wr-stat-icon { font-size:28px; margin-bottom:8px; }
.wr-stat-val { font-size:26px; font-weight:700; color:var(--c); line-height:1; margin-bottom:4px; }
.wr-stat-label { font-size:12px; color:var(--text-muted); }

.wr-split { display:grid; grid-template-columns:1fr 1fr; gap:16px; margin-bottom:24px; }

.wr-edit-panel, .wr-preview-panel {
  border-radius:var(--radius-lg); overflow:hidden;
  box-shadow:var(--shadow-md);
  display:flex; flex-direction:column;
  min-height:600px;
}
.wr-panel-header {
  padding:14px 20px; color:#fff;
  display:flex; align-items:center; justify-content:space-between;
  font-size:15px; font-weight:700; flex-shrink:0;
}
.wr-panel-body { flex:1; padding:20px; background:var(--bg-card); overflow-y:auto; }

.wr-field { margin-bottom:18px; }
.wr-field-label { font-size:13px; font-weight:700; margin-bottom:8px; }
.wr-required { color:var(--danger); margin-left:2px; }

.wr-actions { display:flex; gap:10px; margin-top:20px; }
.wr-btn-preview, .wr-btn-submit {
  flex:1; padding:12px; border-radius:var(--radius-sm); border:none;
  font-size:14px; font-weight:600; cursor:pointer; transition:opacity .15s;
}
.wr-btn-preview {
  background:var(--sidebar-bg); color:#fff;
}
.wr-btn-preview:hover:not(:disabled) { opacity:.9; }
.wr-btn-preview:disabled { opacity:.5; cursor:not-allowed; }
.wr-btn-submit {
  background:var(--brand-primary); color:#fff;
}
.wr-btn-submit:hover:not(:disabled) { opacity:.9; }
.wr-btn-submit:disabled { opacity:.5; cursor:not-allowed; }
.wr-submit-hint { font-size:11px; color:var(--text-muted); text-align:center; margin-top:8px; }

.wr-preview-body { background:var(--bg-section); }
.wr-preview-empty { display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%; gap:12px; padding:40px; text-align:center; }
.wr-empty-icon { font-size:56px; opacity:.3; }
.wr-empty-title { font-size:16px; font-weight:700; color:var(--text-muted); }
.wr-empty-hint { font-size:13px; color:var(--text-muted); line-height:1.6; }

.wr-generating { display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%; gap:12px; }
.wr-gen-anim { font-size:48px; animation:wrPulse 1.5s ease-in-out infinite; }
@keyframes wrPulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.15)} }
.wr-gen-text { font-size:14px; color:var(--text-secondary); font-weight:600; }
.wr-gen-dots { display:flex; gap:6px; }
.wr-gen-dots span { width:8px; height:8px; background:var(--brand-primary); border-radius:50%; animation:wrBounce 1.2s infinite; }
.wr-gen-dots span:nth-child(2) { animation-delay:.2s; }
.wr-gen-dots span:nth-child(3) { animation-delay:.4s; }
@keyframes wrBounce { 0%,60%,100%{transform:translateY(0)} 30%{transform:translateY(-8px)} }

.wr-history { background:var(--bg-card); border-radius:var(--radius-lg); padding:20px 24px; box-shadow:var(--shadow-sm); }
.wr-history-header { display:flex; align-items:center; justify-content:space-between; margin-bottom:16px; }
.wr-history-header h3 { font-size:16px; font-weight:700; color:var(--text-primary); margin:0; }
.wr-history-count { font-size:13px; color:var(--text-muted); }
.wr-history-list { display:flex; flex-direction:column; gap:10px; }
.wr-history-item {
  display:flex; align-items:center; justify-content:space-between;
  padding:14px 18px; background:var(--bg-section); border-radius:var(--radius-md);
  cursor:pointer; transition:all .15s; border:1px solid transparent;
}
.wr-history-item:hover { background:#eff6ff; border-color:var(--brand-primary-light); transform:translateX(4px); }
.wr-hi-week { font-size:13px; font-weight:700; color:var(--brand-primary); margin-bottom:4px; }
.wr-hi-preview { font-size:12px; color:var(--text-muted); }
.wr-hi-right { display:flex; flex-direction:column; align-items:flex-end; gap:4px; }
.wr-hi-score { width:44px; height:44px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:16px; font-weight:700; color:#fff; box-shadow:var(--shadow-md); }
.wr-hi-pending { font-size:11px; color:var(--text-muted); background:var(--border-color); padding:3px 8px; border-radius:10px; }
.wr-hi-time { font-size:11px; color:var(--text-muted); }

.wr-btn-analysis {
  background:var(--accent-amber); color:#fff;
  border:none; padding:10px 20px; border-radius:var(--radius-sm);
  font-size:14px; font-weight:600; cursor:pointer; transition:opacity .15s;
}
.wr-btn-analysis:hover:not(:disabled) { opacity:.9; }
.wr-btn-analysis:disabled { opacity:.5; cursor:not-allowed; }

.wr-analysis-box { background:var(--bg-card); border-radius:var(--radius-lg); margin-bottom:20px; overflow:hidden; box-shadow:var(--shadow-md); }
.wr-analysis-header { display:flex; align-items:center; justify-content:space-between; padding:14px 20px; background:var(--accent-amber); color:#fff; font-size:14px; font-weight:700; }

.wr-teacher-list { display:flex; flex-direction:column; gap:12px; }
.wr-teacher-item {
  display:flex; align-items:center; gap:16px;
  background:var(--bg-card); border-radius:var(--radius-md); padding:18px 22px;
  cursor:pointer; transition:all .15s; border:1px solid var(--border-color);
  box-shadow:var(--shadow-sm);
}
.wr-teacher-item:hover { transform:translateX(4px); box-shadow:var(--shadow-md); border-color:var(--brand-primary); }
.wr-ti-avatar { width:48px; height:48px; border-radius:var(--radius-md); display:flex; align-items:center; justify-content:center; font-size:20px; font-weight:700; color:#fff; flex-shrink:0; }
.wr-ti-info { flex:1; min-width:0; }
.wr-ti-name { font-size:15px; font-weight:700; color:var(--text-primary); margin-bottom:3px; }
.wr-ti-username { font-size:12px; color:var(--text-muted); font-weight:400; }
.wr-ti-week { font-size:12px; color:var(--brand-primary); margin-bottom:4px; }
.wr-ti-preview { font-size:12px; color:var(--text-muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.wr-ti-right { display:flex; flex-direction:column; align-items:flex-end; gap:6px; flex-shrink:0; }
.wr-ti-score { width:56px; height:56px; border-radius:50%; display:flex; flex-direction:column; align-items:center; justify-content:center; box-shadow:var(--shadow-md); }
.wr-ti-score-num { font-size:20px; font-weight:700; color:#fff; line-height:1; }
.wr-ti-score-label { font-size:10px; color:rgba(255,255,255,.8); }
.wr-ti-status { font-size:11px; color:var(--success); background:#f0fdf4; padding:4px 10px; border-radius:10px; font-weight:600; }
.wr-ti-pending { font-size:11px; color:var(--text-muted); background:var(--border-color); padding:4px 10px; border-radius:10px; }
.wr-ti-time { font-size:11px; color:var(--text-muted); }
.wr-load-more { text-align:center; margin-top:20px; }

.wr-detail { display:flex; flex-direction:column; gap:16px; }
.wr-detail-student { display:flex; align-items:center; gap:12px; padding:14px 16px; background:#eff6ff; border-radius:var(--radius-md); }
.wr-ds-avatar { width:44px; height:44px; border-radius:var(--radius-sm); display:flex; align-items:center; justify-content:center; font-size:18px; font-weight:700; color:#fff; flex-shrink:0; }
.wr-ds-name { font-size:15px; font-weight:700; color:var(--text-primary); }
.wr-ds-username { font-size:12px; color:var(--text-muted); }
.wr-ds-score { padding:6px 16px; border-radius:20px; font-size:14px; font-weight:700; color:#fff; }
.wr-raw-section { padding:12px 16px; margin-bottom:10px; border-radius:0 var(--radius-sm) var(--radius-sm) 0; background:var(--bg-section); }
.wr-raw-label { font-size:12px; font-weight:700; color:var(--text-secondary); margin-bottom:6px; }
.wr-raw-body { font-size:13px; color:var(--text-primary); line-height:1.7; white-space:pre-wrap; }
.wr-detail-ai { border-radius:var(--radius-md); overflow:hidden; }
.wr-detail-ai-header { display:flex; align-items:center; justify-content:space-between; padding:14px 18px; background:var(--sidebar-bg); color:#fff; font-size:14px; font-weight:700; }
.wr-detail-pending { padding:32px; text-align:center; background:var(--bg-section); color:var(--text-muted); font-size:13px; display:flex; flex-direction:column; align-items:center; gap:10px; }

.wr-report-html { padding:20px; background:var(--bg-card); color:var(--text-primary); font-size:14px; line-height:1.7; }
.wr-report-html :deep(.wr-section) { margin-bottom:24px; }
.wr-report-html :deep(.wr-section-title) { font-size:16px; font-weight:700; color:var(--text-primary); margin-bottom:12px; padding-bottom:8px; border-bottom:2px solid var(--brand-primary); }
.wr-report-html :deep(.wr-card) { background:var(--bg-section); border-radius:var(--radius-sm); padding:16px; margin-bottom:12px; border:1px solid var(--border-color); }
.wr-report-html :deep(.wr-tip) { background:#ecf5ff; border-left:4px solid var(--brand-primary); border-radius:0 var(--radius-sm) var(--radius-sm) 0; padding:12px 16px; margin:12px 0; }
.wr-report-html :deep(.wr-warn) { background:#fdf6ec; border-left:4px solid var(--accent-amber); border-radius:0 var(--radius-sm) var(--radius-sm) 0; padding:12px 16px; margin:12px 0; }
.wr-report-html :deep(.wr-success) { background:#f0f9eb; border-left:4px solid var(--success); border-radius:0 var(--radius-sm) var(--radius-sm) 0; padding:12px 16px; margin:12px 0; }
.wr-report-html :deep(.wr-table) { width:100%; border-collapse:collapse; margin:12px 0; font-size:13px; }
.wr-report-html :deep(.wr-table th) { background:#eff6ff; color:var(--text-primary); font-weight:600; padding:10px 12px; border:1px solid var(--border-color); text-align:left; }
.wr-report-html :deep(.wr-table td) { padding:9px 12px; border:1px solid var(--border-light); color:var(--text-secondary); }
.wr-report-html :deep(.wr-table tr:nth-child(even) td) { background:var(--bg-section); }
.wr-report-html :deep(.wr-highlight) { background:linear-gradient(135deg,#fef3c7,#fde68a); padding:2px 6px; border-radius:4px; font-weight:600; color:#92400e; }
.wr-report-html :deep(.wr-tag) { display:inline-block; background:var(--brand-primary); color:#fff; font-size:11px; padding:2px 10px; border-radius:12px; margin:0 4px; }
.wr-report-html :deep(.wr-progress) { background:var(--border-color); height:8px; border-radius:4px; overflow:hidden; margin:8px 0; }
.wr-report-html :deep(.wr-progress-bar) { height:100%; background:var(--brand-primary); border-radius:4px; }
.wr-report-html :deep(.wr-score-ring) { width:80px; height:80px; border-radius:50%; background:var(--brand-primary); display:flex; flex-direction:column; align-items:center; justify-content:center; color:#fff; font-weight:700; box-shadow:var(--shadow-md); margin:16px auto; }
.wr-report-html :deep(h2) { font-size:18px; font-weight:700; color:var(--text-primary); margin:20px 0 12px; }
.wr-report-html :deep(h3) { font-size:15px; font-weight:600; color:var(--text-secondary); margin:16px 0 10px; }
.wr-report-html :deep(ul), .wr-report-html :deep(ol) { padding-left:24px; margin:10px 0; }
.wr-report-html :deep(li) { margin:6px 0; }
.wr-report-html :deep(strong) { color:var(--text-primary); font-weight:600; }

@media (max-width:900px) {
  .wr-split { grid-template-columns:1fr; }
  .wr-stats-row { grid-template-columns:repeat(2,1fr); }
}
</style>
