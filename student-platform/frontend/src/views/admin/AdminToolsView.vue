<template>
  <div class="page-container">
    <h2 class="page-title">管理工具</h2>

    <el-tabs v-model="activeTab" type="border-card">

      <!-- ===== 系统公告 ===== -->
      <el-tab-pane label="📢 系统公告" name="announcement">
        <div class="tab-content">
          <div class="section-card">
            <h3 class="section-title">发布公告</h3>
            <el-form ref="announcementFormRef" :model="announcementForm" :rules="announcementRules" label-width="90px">
              <el-form-item label="公告标题" prop="title">
                <el-input v-model="announcementForm.title" placeholder="请输入公告标题" />
              </el-form-item>
              <el-form-item label="公告内容" prop="content">
                <el-input v-model="announcementForm.content" type="textarea" :rows="4" placeholder="请输入公告内容" />
              </el-form-item>
              <el-form-item label="发送对象">
                <el-radio-group v-model="announcementForm.target_role">
                  <el-radio value="all">全体用户</el-radio>
                  <el-radio value="student">仅学生</el-radio>
                  <el-radio value="teacher">仅老师</el-radio>
                  <el-radio value="principal">仅校长</el-radio>
                  <el-radio value="department_head">仅系主任</el-radio>
                </el-radio-group>
              </el-form-item>
              <el-form-item label="限定学校">
                <el-select v-model="announcementForm.school_id" placeholder="全部学校（不限）" clearable style="width:220px">
                  <el-option v-for="s in schools" :key="s.id" :label="s.name" :value="s.id" />
                </el-select>
                <span class="field-hint">选择后只向该学校的用户发送</span>
              </el-form-item>
              <el-form-item>
                <el-button type="primary" :loading="sendingAnnouncement" @click="handleSendAnnouncement">
                  发布公告
                </el-button>
              </el-form-item>
            </el-form>
          </div>

          <div class="section-card" style="margin-top: 20px;">
            <h3 class="section-title">历史公告</h3>
            <el-empty v-if="!announcements.length" description="暂无历史公告" :image-size="60" />
            <el-table v-else :data="announcements" stripe border size="small">
              <el-table-column prop="title" label="标题" min-width="160" />
              <el-table-column prop="content" label="内容" min-width="240" show-overflow-tooltip />
              <el-table-column prop="recipient_count" label="发送人数" width="90" align="center" />
              <el-table-column prop="sent_at" label="发送时间" width="160">
                <template #default="{ row }">{{ formatTime(row.sent_at) }}</template>
              </el-table-column>
            </el-table>
          </div>
        </div>
      </el-tab-pane>

      <!-- ===== 批量操作 ===== -->
      <el-tab-pane label="⚡ 批量操作" name="batch">
        <div class="tab-content">
          <div class="section-card">
            <h3 class="section-title">选择用户</h3>
            <div class="batch-filter">
              <el-select v-model="batchFilter.role" placeholder="按角色筛选" clearable style="width:120px" @change="fetchBatchUsers">
                <el-option label="学生" value="student" />
                <el-option label="老师" value="teacher" />
              </el-select>
              <el-select v-model="batchFilter.school_id" placeholder="按学校筛选" clearable style="width:150px" @change="fetchBatchUsers">
                <el-option v-for="s in schools" :key="s.id" :label="s.name" :value="s.id" />
              </el-select>
              <el-input v-model="batchFilter.keyword" placeholder="搜索姓名/学号" clearable style="width:160px" @input="fetchBatchUsers" />
              <span class="selected-tip">已选 <strong>{{ selectedUserIds.length }}</strong> 人</span>
            </div>

            <el-table
              ref="batchTableRef"
              :data="batchUsers"
              stripe border size="small"
              @selection-change="handleSelectionChange"
              style="margin-top: 12px;"
            >
              <el-table-column type="selection" width="50" />
              <el-table-column prop="real_name" label="姓名" width="90" />
              <el-table-column prop="username" label="学号" width="120" />
              <el-table-column prop="role" label="角色" width="80">
                <template #default="{ row }">
                  <el-tag :type="roleTagType(row.role)" size="small">{{ roleLabel(row.role) }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="school_name" label="学校" min-width="120" show-overflow-tooltip />
              <el-table-column prop="status" label="状态" width="80">
                <template #default="{ row }">
                  <el-tag :type="row.status === 'active' ? 'success' : 'danger'" size="small">
                    {{ row.status === 'active' ? '正常' : '禁用' }}
                  </el-tag>
                </template>
              </el-table-column>
            </el-table>
          </div>

          <div class="section-card" style="margin-top: 16px;">
            <h3 class="section-title">批量操作</h3>
            <div class="batch-actions">
              <el-button :disabled="!selectedUserIds.length" @click="handleBatchStatus('active')">✅ 批量启用</el-button>
              <el-button :disabled="!selectedUserIds.length" type="warning" @click="handleBatchStatus('disabled')">🚫 批量禁用</el-button>
              <el-button :disabled="!selectedUserIds.length" type="primary" @click="showBatchRoleDialog = true">🔄 批量改角色</el-button>
              <el-button :disabled="!selectedUserIds.length" type="danger" @click="handleBatchResetPwd">🔑 批量重置密码(→123456)</el-button>
            </div>
          </div>
        </div>
      </el-tab-pane>

      <!-- ===== 数据导出 ===== -->
      <el-tab-pane label="📥 数据导出" name="export">
        <div class="tab-content">
          <!-- 公共筛选条件 -->
          <div class="section-card" style="margin-bottom:16px">
            <h3 class="section-title">筛选范围</h3>
            <div class="export-filter-row">
              <div class="export-filter-item">
                <label>学校</label>
                <el-select v-model="exportFilter.school_id" placeholder="全部学校" clearable style="width:180px" @change="onExportSchoolChange">
                  <el-option v-for="s in schools" :key="s.id" :label="s.name" :value="s.id" />
                </el-select>
              </div>
              <div class="export-filter-item">
                <label>班级</label>
                <el-select v-model="exportFilter.class_id" placeholder="全部班级" clearable style="width:180px">
                  <el-option v-for="c in exportFilteredClasses" :key="c.id" :label="c.name" :value="c.id" />
                </el-select>
              </div>
            </div>
          </div>

          <el-row :gutter="16">
            <el-col :xs="24" :sm="8">
              <div class="export-card">
                <div class="export-icon">👥</div>
                <div class="export-title">用户列表</div>
                <div class="export-desc">导出用户信息，包含姓名、学号、角色、状态、学校、院系、注册时间</div>
                <el-button type="primary" @click="downloadExport('users')">下载 CSV</el-button>
              </div>
            </el-col>
            <el-col :xs="24" :sm="8">
              <div class="export-card">
                <div class="export-icon">⏰</div>
                <div class="export-title">打卡记录</div>
                <div class="export-desc">导出打卡记录，包含学校信息，可按日期范围筛选</div>
                <div class="export-filters">
                  <el-date-picker v-model="exportCheckinDateRange" type="daterange" size="small"
                    range-separator="至" start-placeholder="开始" end-placeholder="结束"
                    value-format="YYYY-MM-DD" style="width:100%" />
                </div>
                <el-button type="primary" @click="downloadExport('checkin')">下载 CSV</el-button>
              </div>
            </el-col>
            <el-col :xs="24" :sm="8">
              <div class="export-card">
                <div class="export-icon">📚</div>
                <div class="export-title">学习进度</div>
                <div class="export-desc">导出学生学习进度，包含学校信息、专区、资料、时长、完成状态</div>
                <el-button type="primary" @click="downloadExport('learning')">下载 CSV</el-button>
              </div>
            </el-col>
          </el-row>
        </div>
      </el-tab-pane>

    </el-tabs>

    <!-- 批量改角色弹窗 -->
    <el-dialog v-model="showBatchRoleDialog" title="批量修改角色" width="360px">
      <el-radio-group v-model="batchRole" style="display:flex;flex-direction:column;gap:12px;padding:8px 0">
        <el-radio value="student">学生</el-radio>
        <el-radio value="teacher">老师</el-radio>
        <el-radio value="principal">校长</el-radio>
        <el-radio value="department_head">系主任</el-radio>
      </el-radio-group>
      <template #footer>
        <el-button @click="showBatchRoleDialog = false">取消</el-button>
        <el-button type="primary" :loading="batchLoading" @click="handleBatchRole">确认修改</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useRouter } from 'vue-router'
import { adminApi, schoolApi } from '@/api'

const router = useRouter()
const activeTab = ref('announcement')

const schools = ref<any[]>([])
async function fetchSchools() {
  try {
    const res: any = await schoolApi.getSchoolsWithStats()
    schools.value = res.data || []
  } catch {}
}

// ===== 公告 =====
const announcementFormRef = ref()
const sendingAnnouncement = ref(false)
const announcements = ref<any[]>([])
const announcementForm = ref({ title: '', content: '', target_role: 'all', school_id: null as number | null })
const announcementRules = {
  title: [{ required: true, message: '请输入标题', trigger: 'blur' }],
  content: [{ required: true, message: '请输入内容', trigger: 'blur' }],
}

async function handleSendAnnouncement() {
  try { await announcementFormRef.value?.validate() } catch { return }
  sendingAnnouncement.value = true
  try {
    const payload: any = { ...announcementForm.value }
    if (!payload.school_id) delete payload.school_id
    const res: any = await adminApi.sendAnnouncement(payload)
    ElMessage.success(res.message)
    announcementForm.value = { title: '', content: '', target_role: 'all', school_id: null }
    fetchAnnouncements()
  } finally { sendingAnnouncement.value = false }
}

async function fetchAnnouncements() {
  try {
    const res: any = await adminApi.getAnnouncements()
    announcements.value = res.data?.list || []
  } catch {}
}

// ===== 批量操作 =====
const batchTableRef = ref()
const batchUsers = ref<any[]>([])
const selectedUserIds = ref<number[]>([])
const batchFilter = ref({ role: '', school_id: '' as any, keyword: '' })
const showBatchRoleDialog = ref(false)
const batchRole = ref('student')
const batchLoading = ref(false)

function handleSelectionChange(rows: any[]) { selectedUserIds.value = rows.map(r => r.id) }
function roleLabel(role: string) {
  return ({ student: '学生', teacher: '老师', admin: '管理员', principal: '校长', department_head: '系主任' } as any)[role] || role
}
function roleTagType(role: string) {
  return ({ student: 'success', teacher: 'warning', admin: 'danger', principal: 'danger', department_head: '' } as any)[role] || 'info'
}

let batchTimer: ReturnType<typeof setTimeout> | null = null
async function fetchBatchUsers() {
  if (batchTimer) clearTimeout(batchTimer)
  batchTimer = setTimeout(async () => {
    try {
      const params: any = { pageSize: 200 }
      if (batchFilter.value.role) params.role = batchFilter.value.role
      if (batchFilter.value.school_id) params.school_id = batchFilter.value.school_id
      if (batchFilter.value.keyword) params.keyword = batchFilter.value.keyword
      const res: any = await adminApi.getUsers(params)
      batchUsers.value = (res.data?.list || []).filter((u: any) => u.role !== 'admin')
    } catch {}
  }, 300)
}

async function handleBatchStatus(status: string) {
  if (!selectedUserIds.value.length) return
  await ElMessageBox.confirm(`确定要${status === 'active' ? '启用' : '禁用'}选中的 ${selectedUserIds.value.length} 个账号吗？`, '提示', { type: 'warning' })
  const res: any = await adminApi.batchUpdateStatus(selectedUserIds.value, status)
  ElMessage.success(res.message)
  fetchBatchUsers()
}

async function handleBatchRole() {
  batchLoading.value = true
  try {
    const res: any = await adminApi.batchUpdateRole(selectedUserIds.value, batchRole.value)
    ElMessage.success(res.message)
    showBatchRoleDialog.value = false
    fetchBatchUsers()
  } finally { batchLoading.value = false }
}

async function handleBatchResetPwd() {
  await ElMessageBox.confirm(`确定要将选中的 ${selectedUserIds.value.length} 个账号密码重置为 123456 吗？`, '提示', { type: 'warning' })
  const res: any = await adminApi.batchResetPassword(selectedUserIds.value)
  ElMessage.success(res.message)
}

// ===== 数据导出 =====
const allClasses = ref<any[]>([])
const exportFilter = ref({ school_id: null as number | null, class_id: null as number | null })
const exportCheckinDateRange = ref<string[]>([])

// 按学校过滤班级
const exportFilteredClasses = computed(() => {
  if (!exportFilter.value.school_id) return allClasses.value
  return allClasses.value.filter((c: any) => c.school_id === exportFilter.value.school_id)
})

function onExportSchoolChange() {
  exportFilter.value.class_id = null
}

async function downloadExport(type: string) {
  try {
    let res: any
    const { school_id, class_id } = exportFilter.value
    if (type === 'users') {
      res = await adminApi.exportUsers({ school_id: school_id || undefined, class_id: class_id || undefined })
    } else if (type === 'learning') {
      res = await adminApi.exportLearning({ school_id: school_id || undefined, class_id: class_id || undefined })
    } else {
      const params: any = {}
      if (school_id) params.school_id = school_id
      if (class_id) params.class_id = class_id
      if (exportCheckinDateRange.value?.length === 2) {
        params.start_date = exportCheckinDateRange.value[0]
        params.end_date = exportCheckinDateRange.value[1]
      }
      res = await adminApi.exportCheckin(params)
    }
    const blob = new Blob([res], { type: 'text/csv;charset=utf-8;' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `export_${type}_${new Date().toLocaleDateString('zh-CN').replace(/\//g, '')}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
    ElMessage.success('导出成功')
  } catch { ElMessage.error('导出失败，请重试') }
}

function formatTime(t: string) {
  if (!t) return '-'
  return new Date(t).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

onMounted(async () => {
  fetchSchools()
  fetchAnnouncements()
  fetchBatchUsers()

  try {
    const classRes: any = await adminApi.getClasses()
    allClasses.value = classRes.data || []
  } catch {}
})
</script>

<style scoped>
.page-container { width: 100%; }
.page-title { font-size: 20px; font-weight: 700; color: var(--text-primary); margin-bottom: 20px; }

.tab-content { padding: 20px 0; }

.section-card {
  background: var(--bg-card);
  border-radius: var(--radius-md);
  padding: 20px 24px;
  border: 1px solid var(--border-color);
}

.section-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.section-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 0;
  padding-left: 10px;
  border-left: 3px solid var(--brand-primary);
}

.field-hint { font-size: 12px; color: var(--text-muted); margin-left: 10px; }

.batch-filter { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.selected-tip { font-size: 13px; color: var(--text-secondary); }
.selected-tip strong { color: var(--brand-primary); font-size: 16px; }
.batch-actions { display: flex; gap: 10px; flex-wrap: wrap; }

.export-filter-row { display: flex; gap: 24px; flex-wrap: wrap; }
.export-filter-item { display: flex; align-items: center; gap: 8px; }
.export-filter-item label { font-size: 13px; font-weight: 600; color: var(--text-secondary); white-space: nowrap; }

.export-card {
  background: var(--bg-card);
  border-radius: var(--radius-md);
  padding: 24px 20px;
  border: 1px solid var(--border-color);
  text-align: center;
  margin-bottom: 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}
.export-icon { font-size: 40px; }
.export-title { font-size: 16px; font-weight: 600; color: var(--text-primary); }
.export-desc { font-size: 13px; color: var(--text-muted); line-height: 1.5; }
.export-filters { width: 100%; }

.chart-card {
  background: var(--bg-card);
  border-radius: var(--radius-md);
  padding: 20px 24px;
  border: 1px solid var(--border-color);
  margin-bottom: 16px;
}
.chart-title { font-size: 15px; font-weight: 600; color: var(--text-primary); margin-bottom: 12px; }
.chart-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}
</style>
