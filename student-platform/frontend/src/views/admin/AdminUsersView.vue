<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h2>账号管理</h2>
        <p class="header-sub">管理平台用户角色、状态与归属信息</p>
      </div>
    </div>

    <el-tabs v-model="activeTab" class="role-tabs" @tab-change="onTabChange">
      <el-tab-pane label="🎓 学生管理" name="student" />
      <el-tab-pane label="👨‍🏫 老师管理" name="teacher" />
      <el-tab-pane label="🏫 校长管理" name="principal" />
      <el-tab-pane label="🏛️ 系主任管理" name="department_head" />
    </el-tabs>

    <div class="filter-bar">
      <el-input
        v-model="filters.keyword"
        placeholder="搜索姓名 / 学号..."
        clearable
        class="filter-input"
        @input="onFilterChange"
      >
        <template #prefix>🔍</template>
      </el-input>
      <el-select v-model="filters.status" placeholder="全部状态" clearable class="filter-select" @change="onFilterChange">
        <el-option label="✅ 正常" value="active" />
        <el-option label="🚫 已禁用" value="disabled" />
      </el-select>
      <el-select
        v-model="filters.school_id"
        placeholder="全部学校"
        clearable
        class="filter-select filter-select-wide"
        @change="onFilterChange"
      >
        <el-option v-for="s in schools" :key="s.id" :label="s.name" :value="s.id" />
      </el-select>
      <el-select
        v-if="activeTab === 'student'"
        v-model="filters.direction"
        placeholder="全部方向"
        clearable
        class="filter-select"
        @change="onFilterChange"
      >
        <el-option v-for="d in DIRECTIONS" :key="d.value" :label="d.emoji + ' ' + d.label" :value="d.value" />
      </el-select>
      <div class="filter-count">共 <strong>{{ total }}</strong> 位{{ roleLabelMap[activeTab] || '用户' }}</div>
    </div>

    <div class="table-card" v-loading="loading">
      <el-table :data="users" stripe>
        <el-table-column prop="real_name" label="姓名" width="120">
          <template #default="{ row }">
            <div class="user-cell">
              <div class="user-avatar" :style="{ background: roleGradient(activeTab) }">
                {{ row.real_name?.charAt(0) }}
              </div>
              <span class="user-name">{{ row.real_name }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="username" label="用户名/学号" width="130" />
        <el-table-column label="学校 / 院系" min-width="180" v-if="activeTab !== 'principal'">
          <template #default="{ row }">
            <div v-if="row.school_name" class="org-cell">
              <span class="org-school">🏫 {{ row.school_name }}</span>
              <span v-if="row.department_name" class="org-dept">📂 {{ row.department_name }}</span>
            </div>
            <span v-else class="no-org">未分配</span>
          </template>
        </el-table-column>
        <el-table-column label="学校" min-width="180" v-if="activeTab === 'principal'">
          <template #default="{ row }">
            <span v-if="row.school_name" class="org-school">🏫 {{ row.school_name }}</span>
            <span v-else class="no-org">未分配</span>
          </template>
        </el-table-column>
        <el-table-column label="学习方向" min-width="120" v-if="activeTab === 'student' || activeTab === 'teacher'">
          <template #default="{ row }">
            <span v-if="row.direction" class="dir-tag" :class="`dir-${row.direction}`">
              {{ dirLabel(row.direction) }}
            </span>
            <span v-else class="no-org">未分配</span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="85">
          <template #default="{ row }">
            <span class="status-tag" :class="row.status === 'active' ? 'status-active' : 'status-disabled'">
              {{ row.status === 'active' ? '正常' : '已禁用' }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="注册时间" width="110">
          <template #default="{ row }">
            <span class="time-text">{{ formatTime(row.created_at) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="性别" width="70">
          <template #default="{ row }">
            <span>{{ row.gender === 'male' ? '男' : row.gender === 'female' ? '女' : '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="联系方式" width="120">
          <template #default="{ row }">
            <span>{{ row.phone || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" min-width="280">
          <template #default="{ row }">
            <div class="action-btns">
              <button class="act-btn act-edit" @click="openEditDialog(row)">编辑信息</button>
              <button class="act-btn act-role" @click="openRoleDialog(row)">改角色</button>
              <button class="act-btn act-org" @click="openAssignDialog(row)">分配归属</button>
              <button class="act-btn act-danger" @click="openResetDialog(row)">重置密码</button>
              <button class="act-btn act-delete" @click="handleDeleteUser(row)">注销</button>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        v-model:current-page="page"
        :page-size="pageSize"
        :total="total"
        layout="total, prev, pager, next"
        class="pagination"
        @current-change="fetchUsers"
      />
    </div>

    <el-dialog v-model="showEditDialog" title="编辑用户信息" width="420px">
      <div class="dialog-user-info">
        <div class="dialog-avatar" :style="{ background: roleGradient(editingUser?.role) }">
          {{ editingUser?.real_name?.charAt(0) }}
        </div>
        <div>
          <div class="dialog-name">{{ editingUser?.real_name }}</div>
          <div class="dialog-username">@{{ editingUser?.username }}</div>
        </div>
      </div>
      <el-form :model="editForm" label-width="70px" style="margin-top:16px">
        <el-form-item label="真实姓名">
          <el-input v-model="editForm.real_name" placeholder="请输入真实姓名" />
        </el-form-item>
        <el-form-item label="性别">
          <el-select v-model="editForm.gender" placeholder="请选择性别" style="width:100%">
            <el-option label="男" value="male" />
            <el-option label="女" value="female" />
          </el-select>
        </el-form-item>
        <el-form-item label="联系方式">
          <el-input v-model="editForm.phone" placeholder="请输入手机号" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showEditDialog = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleUpdateUserInfo">确认修改</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="showRoleDialog" title="修改角色" width="380px">
      <div class="dialog-user-info">
        <div class="dialog-avatar" :style="{ background: roleGradient(editingUser?.role) }">
          {{ editingUser?.real_name?.charAt(0) }}
        </div>
        <div>
          <div class="dialog-name">{{ editingUser?.real_name }}</div>
          <div class="dialog-username">@{{ editingUser?.username }}</div>
        </div>
      </div>
      <el-radio-group v-model="newRole" class="role-radio-group">
        <el-radio value="student">🎓 学生</el-radio>
        <el-radio value="teacher">👨‍🏫 老师</el-radio>
        <el-radio value="principal">🏫 校长</el-radio>
        <el-radio value="department_head">🏛️ 系主任</el-radio>
        <el-radio value="admin">👑 管理员</el-radio>
      </el-radio-group>
      <template #footer>
        <el-button @click="showRoleDialog = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleUpdateRole">确认修改</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="showResetDialog" title="重置密码" width="380px">
      <div class="dialog-user-info">
        <div class="dialog-avatar" :style="{ background: roleGradient(editingUser?.role) }">
          {{ editingUser?.real_name?.charAt(0) }}
        </div>
        <div>
          <div class="dialog-name">{{ editingUser?.real_name }}</div>
          <div class="dialog-username">@{{ editingUser?.username }}</div>
        </div>
      </div>
      <el-input v-model="newPassword" type="password" show-password placeholder="请输入新密码（至少6位）" style="margin-top:16px" />
      <template #footer>
        <el-button @click="showResetDialog = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleResetPassword">确认重置</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="showAssignDialog" :title="activeTab === 'principal' ? '分配归属（学校）' : activeTab === 'department_head' ? '分配归属（学校 / 院系）' : '分配归属（学校 / 院系 / 方向）'" width="420px">
      <div class="dialog-user-info">
        <div class="dialog-avatar" :style="{ background: roleGradient(activeTab) }">
          {{ editingUser?.real_name?.charAt(0) }}
        </div>
        <div>
          <div class="dialog-name">{{ editingUser?.real_name }}</div>
          <div class="dialog-username">@{{ editingUser?.username }}</div>
        </div>
      </div>
      <div class="assign-form">
        <div class="assign-field">
          <label>学校</label>
          <el-select
            v-model="assignForm.school_id"
            placeholder="选择学校（可清空）"
            clearable
            style="width:100%"
            @change="onAssignSchoolChange"
          >
            <el-option v-for="s in schools" :key="s.id" :label="s.name" :value="s.id" />
          </el-select>
        </div>
        <div class="assign-field" v-if="activeTab !== 'principal'">
          <label>院系</label>
          <el-select
            v-model="assignForm.department_id"
            placeholder="选择院系（可清空）"
            clearable
            :disabled="!assignForm.school_id"
            style="width:100%"
          >
            <el-option v-for="d in assignDepts" :key="d.id" :label="d.name" :value="d.id" />
          </el-select>
        </div>
        <div v-if="activeTab === 'student' || activeTab === 'teacher'" class="assign-field">
          <label>学习方向</label>
          <div class="direction-group-compact">
            <div
              v-for="d in DIRECTIONS"
              :key="d.value"
              class="direction-card-compact"
              :class="{ selected: assignForm.direction === d.value }"
              @click="assignForm.direction = assignForm.direction === d.value ? '' : d.value"
            >
              <span>{{ d.emoji }}</span>
              <span>{{ d.label }}</span>
            </div>
          </div>
          <el-button v-if="assignForm.direction" text size="small" style="margin-top:4px" @click="assignForm.direction = ''">清除方向</el-button>
        </div>
      </div>
      <template #footer>
        <el-button @click="showAssignDialog = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleAssign">确认分配</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { adminApi, schoolApi } from '@/api'

const activeTab = ref('student')
const users = ref<any[]>([])
const loading = ref(false)
const submitting = ref(false)
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)
const filters = ref({ keyword: '', status: '', school_id: '' as any, direction: '' })

const schools = ref<any[]>([])

const DIRECTIONS = [
  { value: 'cost-estimation', emoji: '🏗️', label: '工程造价' },
  { value: 'bim',             emoji: '🏢', label: 'BIM' },
  { value: 'ai-development',  emoji: '🤖', label: 'AI开发' },
]

const roleLabelMap: Record<string, string> = {
  student: '学生',
  teacher: '老师',
  principal: '校长',
  department_head: '系主任',
  admin: '管理员',
}

const showEditDialog = ref(false)
const showRoleDialog = ref(false)
const showResetDialog = ref(false)
const showAssignDialog = ref(false)
const editingUser = ref<any>(null)
const newRole = ref('')
const newPassword = ref('')

const editForm = ref({ real_name: '', gender: '', phone: '' })

const assignForm = ref<{ school_id: number | null; department_id: number | null; direction: string }>({ school_id: null, department_id: null, direction: '' })
const assignDepts = ref<any[]>([])

function dirLabel(slug: string) {
  const map: Record<string, string> = {
    'cost-estimation': '🏗️ 工程造价',
    'bim': '🏢 BIM',
    'ai-development': '🤖 AI开发',
  }
  // 如果在映射表中找到，返回映射值
  if (map[slug]) return map[slug]
  // 否则将 slug 转换为可读格式（将连字符替换为空格，首字母大写）
  return slug
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

function roleGradient(role: string) {
  const map: Record<string, string> = {
    student: 'linear-gradient(135deg,#67c23a,#95d475)',
    teacher: 'linear-gradient(135deg,#e6a23c,#f0c78a)',
    admin: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
    principal: 'linear-gradient(135deg,#f56c6c,#f89898)',
    department_head: 'linear-gradient(135deg,#409eff,#79bbff)',
  }
  return map[role] || 'linear-gradient(135deg,#909399,#b1b3b8)'
}

function formatTime(t: string) {
  return new Date(t).toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' })
}

async function fetchSchools() {
  try {
    const res: any = await schoolApi.getSchools()
    schools.value = res.data || []
  } catch {}
}

async function fetchUsers() {
  loading.value = true
  try {
    const params: any = {
      page: page.value,
      pageSize: pageSize.value,
      role: activeTab.value,
      ...filters.value,
    }
    Object.keys(params).forEach(k => { if (params[k] === '' || params[k] === null) delete params[k] })
    params.role = activeTab.value
    const res: any = await adminApi.getUsers(params)
    users.value = res.data?.list || []
    total.value = res.data?.total || 0
  } finally { loading.value = false }
}

function onTabChange() {
  page.value = 1
  filters.value.direction = ''
  fetchUsers()
}

function onFilterChange() {
  page.value = 1
  fetchUsers()
}

function openEditDialog(user: any) {
  editingUser.value = user
  editForm.value = {
    real_name: user.real_name || '',
    gender: user.gender || '',
    phone: user.phone || '',
  }
  showEditDialog.value = true
}

async function handleUpdateUserInfo() {
  submitting.value = true
  try {
    await adminApi.updateUserInfo(editingUser.value.id, {
      real_name: editForm.value.real_name || undefined,
      gender: editForm.value.gender || undefined,
      phone: editForm.value.phone || undefined,
    })
    ElMessage.success('用户信息修改成功')
    showEditDialog.value = false
    fetchUsers()
  } finally { submitting.value = false }
}

function openRoleDialog(user: any) {
  editingUser.value = user
  newRole.value = user.role
  showRoleDialog.value = true
}

async function handleUpdateRole() {
  submitting.value = true
  try {
    await adminApi.updateRole(editingUser.value.id, newRole.value)
    ElMessage.success('角色修改成功')
    showRoleDialog.value = false
    fetchUsers()
  } finally { submitting.value = false }
}

async function toggleStatus(user: any) {
  const newStatus = user.status === 'active' ? 'disabled' : 'active'
  await ElMessageBox.confirm(
    `确定要${newStatus === 'disabled' ? '禁用' : '启用'}「${user.real_name}」吗？`,
    '提示', { type: 'warning' }
  )
  await adminApi.updateStatus(user.id, newStatus)
  ElMessage.success(newStatus === 'active' ? '已启用' : '已禁用')
  fetchUsers()
}

function openResetDialog(user: any) {
  editingUser.value = user
  newPassword.value = ''
  showResetDialog.value = true
}

async function handleResetPassword() {
  if (!newPassword.value || newPassword.value.length < 6) { ElMessage.warning('密码不能少于6位'); return }
  submitting.value = true
  try {
    await adminApi.resetPassword(editingUser.value.id, newPassword.value)
    ElMessage.success('密码重置成功')
    showResetDialog.value = false
  } finally { submitting.value = false }
}

async function handleDeleteUser(user: any) {
  await ElMessageBox.confirm(
    `确定要注销「${user.real_name}」的账号吗？此操作不可恢复，该用户的所有数据将被永久删除。`,
    '⚠️ 注销账号',
    { type: 'error', confirmButtonText: '确认注销', cancelButtonText: '取消' }
  )
  try {
    await adminApi.deleteUser(user.id)
    ElMessage.success('账号已注销')
    fetchUsers()
  } catch {}
}

async function openAssignDialog(user: any) {
  editingUser.value = user
  assignForm.value = {
    school_id: user.school_id || null,
    department_id: user.department_id || null,
    direction: user.direction || '',
  }
  assignDepts.value = []
  if (user.school_id) {
    await loadAssignDepts(user.school_id)
  }
  showAssignDialog.value = true
}

async function loadAssignDepts(school_id: number) {
  try {
    const res: any = await schoolApi.getDepartments(school_id)
    assignDepts.value = res.data || []
  } catch {}
}

async function onAssignSchoolChange(val: number | null) {
  assignForm.value.department_id = null
  assignDepts.value = []
  if (val) await loadAssignDepts(val)
}

async function handleAssign() {
  submitting.value = true
  try {
    await schoolApi.assignUser({
      user_id: editingUser.value.id,
      school_id: assignForm.value.school_id,
      department_id: assignForm.value.department_id,
      direction: assignForm.value.direction || null,
    })
    ElMessage.success('分配成功')
    showAssignDialog.value = false
    fetchUsers()
  } finally { submitting.value = false }
}

onMounted(() => {
  fetchSchools()
  fetchUsers()
})
</script>

<style scoped>
.page-container { width: 100%; }
.page-header { margin-bottom: 16px; }
.page-header h2 { font-size: 20px; font-weight: 700; color: var(--text-primary); margin-bottom: 4px; }
.header-sub { font-size: 13px; color: var(--text-muted); }

.role-tabs { margin-bottom: 16px; }
.role-tabs :deep(.el-tabs__nav-wrap::after) { height: 1px; }
.role-tabs :deep(.el-tabs__item) { font-size: 14px; font-weight: 600; }
.role-tabs :deep(.el-tabs__active-bar) { height: 2px; border-radius: 1px; }

.filter-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}
.filter-input { width: 200px; }
.filter-select { width: 120px; }
.filter-select-wide { width: 160px; }
.filter-count { font-size: 13px; color: var(--text-secondary); margin-left: auto; }
.filter-count strong { color: var(--brand-primary); font-size: 15px; }

.table-card {
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  padding: 0;
  border: 1px solid var(--border-color);
  overflow: hidden;
  box-shadow: var(--shadow-sm);
}

.user-cell { display: flex; align-items: center; gap: 10px; }
.user-avatar {
  width: 32px; height: 32px;
  border-radius: var(--radius-sm);
  display: flex; align-items: center; justify-content: center;
  color: #fff; font-weight: 600; font-size: 13px;
  flex-shrink: 0;
}
.user-name { font-weight: 600; color: var(--text-primary); }

.org-cell { display: flex; flex-direction: column; gap: 2px; }
.org-school { font-size: 12px; color: var(--text-primary); font-weight: 600; }
.org-dept { font-size: 11px; color: var(--text-muted); }
.no-org { font-size: 12px; color: var(--text-muted); }

.dir-tag {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
  background: #eff6ff;
  color: var(--brand-primary);
}
.dir-cost-estimation { background: #fffbeb; color: #b45309; }
.dir-bim { background: #eff6ff; color: #1d4ed8; }
.dir-ai-development { background: #fdf2f8; color: #be185d; }

.status-tag {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
}
.status-active { background: #ecfdf5; color: #059669; }
.status-disabled { background: #fef2f2; color: #dc2626; }

.time-text { font-size: 12px; color: var(--text-muted); }

.action-btns { display: flex; gap: 4px; flex-wrap: wrap; }
.act-btn {
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  border: none;
  transition: all 0.15s;
  white-space: nowrap;
}
.act-edit { background: #ecfdf5; color: #059669; }
.act-edit:hover { background: #059669; color: #fff; }
.act-role { background: #eff6ff; color: #1d4ed8; }
.act-role:hover { background: #1d4ed8; color: #fff; }
.act-org { background: #eff6ff; color: #3b82f6; }
.act-org:hover { background: #3b82f6; color: #fff; }
.act-warn { background: #fffbeb; color: #b45309; }
.act-warn:hover { background: #b45309; color: #fff; }
.act-success { background: #ecfdf5; color: #059669; }
.act-success:hover { background: #059669; color: #fff; }
.act-danger { background: #fef2f2; color: #dc2626; }
.act-danger:hover { background: #dc2626; color: #fff; }
.act-delete { background: #fef2f2; color: #dc2626; }
.act-delete:hover { background: #dc2626; color: #fff; }

.pagination { padding: 16px 20px; justify-content: flex-end; }

.dialog-user-info {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px;
  background: var(--bg-section);
  border-radius: var(--radius-md);
  margin-bottom: 16px;
}
.dialog-avatar {
  width: 44px; height: 44px;
  border-radius: var(--radius-md);
  display: flex; align-items: center; justify-content: center;
  color: #fff; font-weight: 700; font-size: 16px;
}
.dialog-name { font-size: 14px; font-weight: 600; color: var(--text-primary); }
.dialog-username { font-size: 12px; color: var(--text-muted); margin-top: 2px; }

.role-radio-group { display: flex; gap: 20px; }

.assign-form { display: flex; flex-direction: column; gap: 16px; }
.assign-field { display: flex; flex-direction: column; gap: 6px; }

.direction-group-compact {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.direction-card-compact {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 12px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-color);
  cursor: pointer;
  transition: all 0.15s;
  font-size: 13px;
  font-weight: 500;
}
.direction-card-compact:hover { border-color: var(--brand-primary-light); background: #f8faff; }
.direction-card-compact.selected { border-color: var(--brand-primary); background: #eff6ff; color: var(--brand-primary); }
</style>
