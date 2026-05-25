<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h2>班级管理</h2>
        <p class="header-sub">创建班级，生成邀请码，管理学生</p>
      </div>
      <div class="header-right">
        <!-- 学校筛选 -->
        <el-select
          v-if="authStore.isAdmin && schools.length"
          v-model="filterSchoolId"
          placeholder="全部学校"
          clearable
          style="width:160px"
        >
          <el-option v-for="s in schools" :key="s.id" :label="s.name" :value="s.id" />
        </el-select>
        <button class="create-btn" @click="showCreateDialog = true">＋ 创建班级</button>
      </div>
    </div>

    <el-empty v-if="!filteredClasses.length && !loading" description="暂无班级，点击右上角创建" />

    <div class="classes-grid" v-loading="loading">
      <div
        v-for="(c, index) in filteredClasses"
        :key="c.id"
        class="class-card"
        :style="{ '--cc': cardColors[index % cardColors.length] }"
      >
        <!-- 顶部色条 -->
        <div class="card-top-bar"></div>

        <!-- 标题行 -->
        <div class="card-header">
          <div class="class-icon">🏫</div>
          <div class="class-info">
            <div class="class-name">{{ c.name }}</div>
            <div class="class-creator">{{ c.creator_name }} 创建</div>
          </div>
          <div class="class-counts">
            <div class="count-item">
              <span class="count-num">{{ c.student_count }}</span>
              <span class="count-label">学生</span>
            </div>
            <div v-if="authStore.isAdmin" class="count-item">
              <span class="count-num">{{ c.teacher_count }}</span>
              <span class="count-label">老师</span>
            </div>
          </div>
        </div>

        <!-- 所属学校标签 -->
        <div v-if="c.school_name" class="school-badge">
          🏛️ {{ c.school_name }}
        </div>

        <p v-if="c.description" class="class-desc">{{ c.description }}</p>

        <!-- 邀请码区域 -->
        <div class="invite-box">
          <div class="invite-label">班级邀请码</div>
          <div class="invite-row">
            <span class="invite-code">{{ c.invite_code || '—' }}</span>
            <div class="invite-actions">
              <button v-if="c.invite_code" class="icon-btn copy-btn" @click="copyCode(c.invite_code)" title="复制">📋</button>
              <button v-if="canManage(c)" class="icon-btn refresh-btn" @click="handleRefreshCode(c)" title="刷新">🔄</button>
            </div>
          </div>
          <div class="invite-hint">学生在「我的班级」输入邀请码加入</div>
        </div>

        <!-- 底部操作 -->
        <div class="card-footer">
          <template v-if="authStore.isAdmin">
            <button class="foot-btn" @click="openAssignTeacher(c)">分配老师</button>
            <button class="foot-btn" @click="openAddStudent(c)">添加学生</button>
            <button class="foot-btn foot-danger" @click="handleDissolve(c)">解散</button>
          </template>
          <template v-if="authStore.isTeacher">
            <button class="foot-btn foot-info" @click="openClassDetail(c)">👥 查看成员</button>
          </template>
        </div>
      </div>
    </div>

    <!-- 创建班级弹窗 -->
    <el-dialog v-model="showCreateDialog" title="创建班级" width="460px" @close="resetForm">
      <el-form ref="createFormRef" :model="createForm" :rules="createRules" label-width="90px">
        <el-form-item label="所属学校" prop="school_id">
          <el-select
            v-model="createForm.school_id"
            placeholder="请选择学校（必选）"
            filterable
            style="width:100%"
          >
            <el-option v-for="s in schools" :key="s.id" :label="s.name" :value="s.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="班级名称" prop="name">
          <el-input v-model="createForm.name" placeholder="例如：2024级计算机一班" />
        </el-form-item>
        <el-form-item label="班级描述">
          <el-input v-model="createForm.description" type="textarea" :rows="2" placeholder="可选" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showCreateDialog = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleCreate">创建</el-button>
      </template>
    </el-dialog>

    <!-- 创建成功显示邀请码 -->
    <el-dialog v-model="showCodeDialog" title="🎉 班级创建成功" width="400px" :close-on-click-modal="false">
      <div class="code-result">
        <div class="code-result-name">{{ newClassName }}</div>
        <div class="code-result-label">班级邀请码</div>
        <div class="code-result-code">{{ newInviteCode }}</div>
        <div class="code-result-tip">将此邀请码分享给学生，学生在「我的班级」页面输入即可加入</div>
        <button class="copy-code-btn" @click="copyCode(newInviteCode); showCodeDialog = false">
          📋 复制邀请码并关闭
        </button>
      </div>
    </el-dialog>

    <!-- 分配老师弹窗（只显示同校老师） -->
    <el-dialog v-model="showAssignTeacherDialog" :title="`分配老师 · ${selectedClass?.name}`" width="460px">
      <div v-if="selectedClass?.school_name" class="dialog-school-tip">
        🏛️ 仅显示「{{ selectedClass.school_name }}」的老师
      </div>
      <el-select v-model="selectedTeacherId" placeholder="选择老师" filterable style="width:100%">
        <el-option
          v-for="t in filteredTeachers"
          :key="t.id"
          :label="`${t.real_name}（${t.username}）`"
          :value="t.id"
        />
      </el-select>
      <div v-if="!filteredTeachers.length" class="no-user-tip">
        该学校暂无老师，请先在「账号管理」中为老师分配学校
      </div>
      <template #footer>
        <el-button @click="showAssignTeacherDialog = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleAssignTeacher">确认分配</el-button>
      </template>
    </el-dialog>

    <!-- 添加学生弹窗（只显示同校学生） -->
    <el-dialog v-model="showAddStudentDialog" :title="`添加学生 · ${selectedClass?.name}`" width="460px">
      <div v-if="selectedClass?.school_name" class="dialog-school-tip">
        🏛️ 仅显示「{{ selectedClass.school_name }}」的学生
      </div>
      <el-select v-model="selectedStudentId" placeholder="选择学生" filterable style="width:100%">
        <el-option
          v-for="s in filteredStudents"
          :key="s.id"
          :label="`${s.real_name}（${s.username}）`"
          :value="s.id"
        />
      </el-select>
      <div v-if="!filteredStudents.length" class="no-user-tip">
        该学校暂无学生，请先在「账号管理」中为学生分配学校
      </div>
      <template #footer>
        <el-button @click="showAddStudentDialog = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleAddStudent">确认添加</el-button>
      </template>
    </el-dialog>

    <!-- 班级成员抽屉（老师端） -->
    <el-drawer
      v-model="showDetailDrawer"
      :title="detailClass?.name"
      size="560px"
      direction="rtl"
    >
      <div v-if="detailLoading" v-loading="true" style="height:200px" />
      <div v-else-if="detailData" class="drawer-content">
        <!-- 班级基本信息 -->
        <div class="drawer-info-card">
          <el-descriptions :column="2" border size="small">
            <el-descriptions-item label="班级名称">{{ detailData.class.name }}</el-descriptions-item>
            <el-descriptions-item label="邀请码">
              <strong style="color:#6366f1;letter-spacing:2px;font-family:monospace">{{ detailData.class.invite_code }}</strong>
            </el-descriptions-item>
            <el-descriptions-item label="所属学校">{{ detailData.class.school_name || '未设置' }}</el-descriptions-item>
            <el-descriptions-item label="学生人数">{{ detailData.students.length }} 人</el-descriptions-item>
            <el-descriptions-item label="班级描述" :span="2">{{ detailData.class.description || '暂无描述' }}</el-descriptions-item>
          </el-descriptions>
        </div>

        <!-- 任课老师 -->
        <div class="drawer-section">
          <div class="drawer-section-title">👨‍🏫 任课老师（{{ detailData.teachers.length }}）</div>
          <div v-if="!detailData.teachers.length" class="drawer-empty">暂无老师</div>
          <div v-else class="teacher-chips">
            <div v-for="t in detailData.teachers" :key="t.id" class="teacher-chip">
              <div class="chip-avatar">{{ t.real_name?.charAt(0) }}</div>
              <div>
                <div class="chip-name">{{ t.real_name }}</div>
                <div class="chip-username">@{{ t.username }}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- 学生列表 -->
        <div class="drawer-section">
          <div class="drawer-section-title">🎓 学生列表（{{ detailData.students.length }}）</div>
          <el-empty v-if="!detailData.students.length" description="暂无学生" :image-size="60" />
          <el-table v-else :data="detailData.students" stripe size="small">
            <el-table-column label="姓名" width="90">
              <template #default="{ row }">
                <div class="student-cell">
                  <div class="student-av">{{ row.real_name?.charAt(0) }}</div>
                  <span>{{ row.real_name }}</span>
                </div>
              </template>
            </el-table-column>
            <el-table-column prop="username" label="学号" width="110" />
            <el-table-column prop="status" label="状态" width="70" align="center">
              <template #default="{ row }">
                <el-tag :type="row.status === 'active' ? 'success' : 'danger'" size="small">
                  {{ row.status === 'active' ? '正常' : '禁用' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="checkin_count" label="打卡次数" width="80" align="center" />
            <el-table-column prop="graded_count" label="已批改" width="70" align="center" />
            <el-table-column prop="joined_at" label="加入时间">
              <template #default="{ row }">
                <span style="font-size:12px;color:#9ca3af">{{ formatJoinTime(row.joined_at) }}</span>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import { adminApi, schoolApi } from '@/api'
import { statsApi } from '@/api'

const authStore = useAuthStore()
const classes = ref<any[]>([])
const teachers = ref<any[]>([])
const students = ref<any[]>([])
const schools = ref<any[]>([])
const loading = ref(false)
const submitting = ref(false)

// 学校筛选
const filterSchoolId = ref<number | ''>('')

const cardColors = ['#6366f1', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444']

const showCreateDialog = ref(false)
const showCodeDialog = ref(false)
const showAssignTeacherDialog = ref(false)
const showAddStudentDialog = ref(false)
const selectedClass = ref<any>(null)
const selectedTeacherId = ref<number | null>(null)
const selectedStudentId = ref<number | null>(null)
const newInviteCode = ref('')
const newClassName = ref('')
const createFormRef = ref()
const createForm = ref({ name: '', description: '', school_id: null as number | null })
const createRules = {
  school_id: [{ required: true, message: '请选择所属学校', trigger: 'change' }],
  name: [{ required: true, message: '请输入班级名称', trigger: 'blur' }],
}

// 按学校筛选班级列表
const filteredClasses = computed(() => {
  if (!filterSchoolId.value) return classes.value
  return classes.value.filter(c => c.school_id === filterSchoolId.value)
})

// 分配老师弹窗：只显示与班级同校的老师
const filteredTeachers = computed(() => {
  if (!selectedClass.value?.school_id) return teachers.value
  return teachers.value.filter(t => t.school_id === selectedClass.value.school_id)
})

// 添加学生弹窗：只显示与班级同校的学生
const filteredStudents = computed(() => {
  if (!selectedClass.value?.school_id) return students.value
  return students.value.filter(s => s.school_id === selectedClass.value.school_id)
})

function canManage(c: any) {
  return authStore.isAdmin || c.created_by === authStore.user?.id
}

async function fetchClasses() {
  loading.value = true
  try {
    const res: any = await adminApi.getClasses()
    classes.value = res.data || []
  } finally { loading.value = false }
}

async function fetchUsers() {
  if (!authStore.isAdmin) return
  try {
    const [tr, sr]: any[] = await Promise.all([
      adminApi.getUsers({ role: 'teacher', pageSize: 500 }),
      adminApi.getUsers({ role: 'student', pageSize: 500 }),
    ])
    teachers.value = tr.data?.list || []
    students.value = sr.data?.list || []
  } catch {}
}

async function fetchSchools() {
  try {
    const res: any = await schoolApi.getSchools()
    schools.value = res.data || []
  } catch {}
}

function resetForm() {
  createForm.value = { name: '', description: '', school_id: null }
}

async function handleCreate() {
  try { await createFormRef.value?.validate() } catch { return }
  submitting.value = true
  try {
    const res: any = await adminApi.createClass(createForm.value)
    newInviteCode.value = res.data.invite_code
    newClassName.value = createForm.value.name
    showCreateDialog.value = false
    showCodeDialog.value = true
    fetchClasses()
  } finally { submitting.value = false }
}

async function handleRefreshCode(c: any) {
  await ElMessageBox.confirm(`刷新后旧邀请码将失效，确定刷新「${c.name}」的邀请码吗？`, '提示', { type: 'warning' })
  const res: any = await adminApi.refreshInviteCode(c.id)
  ElMessage.success('邀请码已刷新')
  c.invite_code = res.data.invite_code
}

async function handleDissolve(c: any) {
  await ElMessageBox.confirm(
    `解散「${c.name}」后，班级内所有打卡任务和成员关系将一并删除，且无法恢复。确定解散吗？`,
    '解散班级', { type: 'error', confirmButtonText: '确定解散', cancelButtonText: '取消' }
  )
  await adminApi.dissolveClass(c.id)
  ElMessage.success(`班级「${c.name}」已解散`)
  fetchClasses()
}

function openAssignTeacher(c: any) {
  selectedClass.value = c
  selectedTeacherId.value = null
  showAssignTeacherDialog.value = true
}

async function handleAssignTeacher() {
  if (!selectedTeacherId.value) { ElMessage.warning('请选择老师'); return }
  submitting.value = true
  try {
    await adminApi.assignTeacher({ class_id: selectedClass.value.id, teacher_id: selectedTeacherId.value })
    ElMessage.success('老师分配成功')
    showAssignTeacherDialog.value = false
    fetchClasses()
  } finally { submitting.value = false }
}

function openAddStudent(c: any) {
  selectedClass.value = c
  selectedStudentId.value = null
  showAddStudentDialog.value = true
}

async function handleAddStudent() {
  if (!selectedStudentId.value) { ElMessage.warning('请选择学生'); return }
  submitting.value = true
  try {
    await adminApi.addStudent({ class_id: selectedClass.value.id, student_id: selectedStudentId.value })
    ElMessage.success('学生添加成功')
    showAddStudentDialog.value = false
    fetchClasses()
  } finally { submitting.value = false }
}

function copyCode(code: string) {
  if (!code) return
  navigator.clipboard.writeText(code)
    .then(() => ElMessage.success(`邀请码 ${code} 已复制`))
    .catch(() => ElMessage.info(`邀请码：${code}`))
}

// ==================== 班级成员抽屉（老师端） ====================
const showDetailDrawer = ref(false)
const detailClass = ref<any>(null)
const detailData = ref<any>(null)
const detailLoading = ref(false)

async function openClassDetail(c: any) {
  detailClass.value = c
  detailData.value = null
  showDetailDrawer.value = true
  detailLoading.value = true
  try {
    const res: any = await statsApi.getClassStudents(c.id)
    detailData.value = res.data
  } finally {
    detailLoading.value = false
  }
}

function formatJoinTime(t: string) {
  if (!t) return '-'
  return new Date(t).toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' })
}

onMounted(() => {
  fetchSchools()
  fetchClasses()
  fetchUsers()
})
</script>

<style scoped>
.page-container { width: 100%; }
.page-header { display: flex; align-items: flex-end; justify-content: space-between; margin-bottom: 24px; }
.page-header h2 { font-size: 22px; font-weight: 700; color: var(--text-primary); margin-bottom: 2px; }
.header-sub { font-size: 13px; color: var(--text-secondary); }

.header-right { display: flex; align-items: center; gap: 12px; }

.create-btn {
  background: var(--brand-primary);
  border: none; color: #fff;
  font-size: 14px; font-weight: 600;
  padding: 10px 20px; border-radius: var(--radius-sm);
  cursor: pointer;
  transition: opacity 0.15s;
  white-space: nowrap;
}
.create-btn:hover { opacity: 0.9; }

.classes-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 18px;
}

.class-card {
  background: var(--bg-card);
  border-radius: var(--radius-md);
  overflow: hidden;
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-sm);
  transition: all 0.2s;
}
.class-card:hover { transform: translateY(-2px); box-shadow: var(--shadow-md); border-color: var(--cc); }

.card-top-bar { height: 4px; background: var(--cc); }

.card-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 18px 20px 10px;
}
.class-icon {
  width: 44px; height: 44px;
  background: #eff6ff;
  border-radius: var(--radius-md);
  display: flex; align-items: center; justify-content: center;
  font-size: 22px; flex-shrink: 0;
}
.class-info { flex: 1; }
.class-name { font-size: 16px; font-weight: 700; color: var(--text-primary); }
.class-creator { font-size: 12px; color: var(--text-muted); margin-top: 2px; }

.class-counts { display: flex; gap: 16px; }
.count-item { text-align: center; }
.count-num { display: block; font-size: 20px; font-weight: 700; color: var(--cc); line-height: 1; }
.count-label { font-size: 11px; color: var(--text-muted); }

.school-badge {
  margin: 0 20px 8px;
  display: inline-block;
  font-size: 12px;
  color: var(--brand-primary);
  background: #eff6ff;
  padding: 3px 10px;
  border-radius: 20px;
  font-weight: 600;
}

.class-desc {
  font-size: 13px; color: var(--text-secondary);
  margin: 0 20px 12px;
  padding: 10px 12px;
  background: var(--bg-section);
  border-radius: var(--radius-sm);
  line-height: 1.5;
}

.invite-box {
  margin: 0 20px 16px;
  background: #eff6ff;
  border: 1px solid #bfdbfe;
  border-radius: var(--radius-md);
  padding: 12px 14px;
}
.invite-label { font-size: 11px; color: var(--text-muted); margin-bottom: 6px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; }
.invite-row { display: flex; align-items: center; justify-content: space-between; }
.invite-code {
  font-size: 24px; font-weight: 700;
  color: var(--cc);
  letter-spacing: 5px;
  font-family: 'Courier New', monospace;
}
.invite-actions { display: flex; gap: 6px; }
.icon-btn {
  width: 30px; height: 30px;
  border: none; border-radius: var(--radius-sm);
  cursor: pointer; font-size: 14px;
  transition: all 0.15s;
  background: rgba(255,255,255,.7);
}
.icon-btn:hover { transform: scale(1.1); background: var(--bg-card); }
.invite-hint { font-size: 11px; color: var(--text-muted); margin-top: 6px; }

.card-footer {
  display: flex;
  gap: 8px;
  padding: 12px 20px 16px;
  border-top: 1px solid var(--border-light);
}
.foot-btn {
  flex: 1;
  padding: 8px;
  border-radius: var(--radius-sm);
  font-size: 12px; font-weight: 600;
  cursor: pointer; border: none;
  background: var(--bg-section); color: var(--text-secondary);
  transition: all 0.15s;
}
.foot-btn:hover { background: #eff6ff; color: var(--brand-primary); }
.foot-danger { background: #fef2f2; color: var(--danger); }
.foot-danger:hover { background: var(--danger); color: #fff; }
.foot-info { background: #eff6ff; color: var(--brand-primary); }
.foot-info:hover { background: var(--brand-primary); color: #fff; }

.dialog-school-tip {
  font-size: 13px;
  color: var(--brand-primary);
  background: #eff6ff;
  padding: 8px 14px;
  border-radius: var(--radius-sm);
  margin-bottom: 14px;
  font-weight: 600;
}
.no-user-tip {
  font-size: 13px;
  color: var(--warning);
  background: #fffbeb;
  padding: 10px 14px;
  border-radius: var(--radius-sm);
  margin-top: 10px;
}

.drawer-content { padding: 0 4px; }
.drawer-info-card { margin-bottom: 24px; }
.drawer-section { margin-bottom: 24px; }
.drawer-section-title {
  font-size: 14px; font-weight: 600; color: var(--text-primary);
  margin-bottom: 12px; padding-left: 10px;
  border-left: 3px solid var(--brand-primary);
}
.drawer-empty { font-size: 13px; color: var(--text-muted); text-align: center; padding: 16px; }
.teacher-chips { display: flex; flex-wrap: wrap; gap: 10px; }
.teacher-chip {
  display: flex; align-items: center; gap: 8px;
  padding: 8px 14px; background: #fffbeb; border-radius: 20px;
}
.chip-avatar {
  width: 28px; height: 28px; border-radius: var(--radius-sm);
  background: var(--accent-amber);
  display: flex; align-items: center; justify-content: center;
  font-size: 12px; font-weight: 600; color: #fff;
}
.chip-name { font-size: 13px; font-weight: 600; color: var(--text-primary); }
.chip-username { font-size: 11px; color: var(--text-muted); }
.student-cell { display: flex; align-items: center; gap: 8px; }
.student-av {
  width: 26px; height: 26px; border-radius: 6px;
  background: var(--success);
  display: flex; align-items: center; justify-content: center;
  font-size: 12px; font-weight: 600; color: #fff;
}

.code-result {
  display: flex; flex-direction: column; align-items: center;
  gap: 12px; padding: 16px 0; text-align: center;
}
.code-result-name { font-size: 16px; font-weight: 700; color: var(--text-primary); }
.code-result-label { font-size: 12px; color: var(--text-muted); }
.code-result-code {
  font-size: 40px; font-weight: 700;
  color: var(--brand-primary); letter-spacing: 10px;
  font-family: monospace;
  background: #eff6ff;
  padding: 14px 28px; border-radius: var(--radius-md);
}
.code-result-tip { font-size: 13px; color: var(--text-muted); max-width: 280px; line-height: 1.5; }
.copy-code-btn {
  background: var(--brand-primary);
  border: none; color: #fff;
  padding: 12px 24px; border-radius: var(--radius-sm);
  font-size: 14px; font-weight: 600;
  cursor: pointer;
  transition: opacity 0.15s;
  transition: all 0.2s;
}
.copy-code-btn:hover { transform: translateY(-2px); }
</style>
