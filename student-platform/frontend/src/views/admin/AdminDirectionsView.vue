<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h2>方向管理</h2>
        <p class="header-sub">管理三个学习方向下的学生和老师</p>
      </div>
    </div>

    <div v-loading="loading" class="directions-grid">
      <div v-for="dir in directions" :key="dir.slug" class="dir-card" :class="`dir-${dir.slug}`">
        <!-- 卡片头部 -->
        <div class="dir-header">
          <div class="dir-icon">{{ dir.emoji }}</div>
          <div class="dir-info">
            <div class="dir-name">{{ dir.name }}</div>
            <div class="dir-stats">
              <span>🎓 学生 {{ dir.student_count }}</span>
              <span>👨‍🏫 老师 {{ dir.teacher_count }}</span>
            </div>
          </div>
          <el-button size="small" type="primary" plain @click="openAssignDialog(dir)">
            ＋ 分配用户
          </el-button>
        </div>

        <!-- 老师列表 -->
        <div class="dir-section" v-if="dir.teachers?.length">
          <div class="dir-section-title">👨‍🏫 老师</div>
          <div class="member-list">
            <div v-for="t in dir.teachers" :key="t.id" class="member-item teacher-item">
              <div class="member-av teacher-av">{{ t.real_name?.charAt(0) }}</div>
              <div class="member-info">
                <span class="member-name">{{ t.real_name }}</span>
                <span class="member-sub">{{ t.school_name || '@' + t.username }}</span>
              </div>
              <el-button size="small" text type="danger" @click="handleRemove(t)">移除</el-button>
            </div>
          </div>
        </div>

        <!-- 学生列表 -->
        <div class="dir-section">
          <div class="dir-section-title">🎓 学生（{{ dir.student_count }}）</div>
          <el-empty v-if="!dir.students?.length" description="暂无学生" :image-size="40" />
          <div v-else class="member-list">
            <div v-for="s in dir.students" :key="s.id" class="member-item">
              <div class="member-av student-av">{{ s.real_name?.charAt(0) }}</div>
              <div class="member-info">
                <span class="member-name">{{ s.real_name }}</span>
                <span class="member-sub">{{ s.school_name ? s.school_name + (s.department_name ? ' · ' + s.department_name : '') : '@' + s.username }}</span>
              </div>
              <el-tag :type="s.status === 'active' ? 'success' : 'danger'" size="small">
                {{ s.status === 'active' ? '正常' : '禁用' }}
              </el-tag>
              <el-button size="small" text type="danger" @click="handleRemove(s)">移除</el-button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 分配用户弹窗 -->
    <el-dialog v-model="showAssignDialog" :title="`分配用户到「${assigningDir?.name}」`" width="500px">
      <div class="assign-tip">
        <span class="assign-dir-icon">{{ assigningDir?.emoji }}</span>
        选择要加入该方向的用户，可多选
      </div>

      <div class="assign-filter">
        <el-select v-model="assignFilter.role" placeholder="全部角色" clearable style="width:120px" @change="fetchAssignCandidates">
          <el-option label="学生" value="student" />
          <el-option label="老师" value="teacher" />
        </el-select>
        <el-input v-model="assignFilter.keyword" placeholder="搜索姓名/学号" clearable style="width:180px" @input="fetchAssignCandidates" />
      </div>

      <el-table
        ref="assignTableRef"
        :data="assignCandidates"
        stripe size="small"
        style="margin-top:12px"
        @selection-change="handleAssignSelect"
        max-height="300"
      >
        <el-table-column type="selection" width="46" />
        <el-table-column prop="real_name" label="姓名" width="90" />
        <el-table-column prop="username" label="学号" width="110" />
        <el-table-column prop="role" label="角色" width="70">
          <template #default="{ row }">
            <el-tag :type="row.role === 'teacher' ? 'warning' : 'success'" size="small">
              {{ row.role === 'teacher' ? '老师' : '学生' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="school_name" label="学校" show-overflow-tooltip />
        <el-table-column prop="direction" label="当前方向" width="90">
          <template #default="{ row }">
            <span v-if="row.direction" class="current-dir">{{ dirLabel(row.direction) }}</span>
            <span v-else class="no-dir">未分配</span>
          </template>
        </el-table-column>
      </el-table>

      <div class="assign-selected-tip">已选 <strong>{{ assignSelected.length }}</strong> 人</div>

      <template #footer>
        <el-button @click="showAssignDialog = false">取消</el-button>
        <el-button type="primary" :loading="assigning" :disabled="!assignSelected.length" @click="handleAssign">
          确认分配
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { adminApi } from '@/api'

const loading = ref(false)
const directions = ref<any[]>([])

// 分配弹窗
const showAssignDialog = ref(false)
const assigningDir = ref<any>(null)
const assignCandidates = ref<any[]>([])
const assignSelected = ref<any[]>([])
const assignFilter = ref({ role: '', keyword: '' })
const assigning = ref(false)
const assignTableRef = ref()

const dirLabelMap: Record<string, string> = {
  'cost-estimation': '🏗️ 造价',
  'bim': '🏢 BIM',
  'ai-development': '🤖 AI',
}
function dirLabel(slug: string) {
  // 如果在映射表中找到，返回映射值
  if (dirLabelMap[slug]) return dirLabelMap[slug]
  // 否则将 slug 转换为可读格式（将连字符替换为空格，首字母大写）
  return slug
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

async function fetchDirections() {
  loading.value = true
  try {
    const res: any = await adminApi.getDirections()
    directions.value = res.data || []
  } finally { loading.value = false }
}

async function handleRemove(user: any) {
  await ElMessageBox.confirm(
    `确定将「${user.real_name}」从当前方向中移除吗？`,
    '提示', { type: 'warning' }
  )
  await adminApi.updateDirection(user.id, null)
  ElMessage.success('已移除')
  fetchDirections()
}

function openAssignDialog(dir: any) {
  assigningDir.value = dir
  assignSelected.value = []
  assignFilter.value = { role: '', keyword: '' }
  showAssignDialog.value = true
  fetchAssignCandidates()
}

let assignTimer: ReturnType<typeof setTimeout> | null = null
async function fetchAssignCandidates() {
  if (assignTimer) clearTimeout(assignTimer)
  assignTimer = setTimeout(async () => {
    try {
      const params: any = { pageSize: 200 }
      if (assignFilter.value.role) params.role = assignFilter.value.role
      if (assignFilter.value.keyword) params.keyword = assignFilter.value.keyword
      const res: any = await adminApi.getUsers(params)
      assignCandidates.value = (res.data?.list || []).filter((u: any) => u.role !== 'admin')
    } catch {}
  }, 300)
}

function handleAssignSelect(rows: any[]) {
  assignSelected.value = rows
}

async function handleAssign() {
  if (!assignSelected.value.length) return
  assigning.value = true
  try {
    const ids = assignSelected.value.map(u => u.id)
    await adminApi.batchUpdateDirection(ids, assigningDir.value.slug)
    ElMessage.success(`已将 ${ids.length} 名用户分配到「${assigningDir.value.name}」`)
    showAssignDialog.value = false
    fetchDirections()
  } finally { assigning.value = false }
}

onMounted(fetchDirections)
</script>

<style scoped>
.page-container { width: 100%; }
.page-header { margin-bottom: 24px; }
.page-header h2 { font-size: 22px; font-weight: 800; color: var(--text-primary); margin-bottom: 4px; }
.header-sub { font-size: 13px; color: var(--text-muted); }

.directions-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
  align-items: start;
}

.dir-card {
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  overflow: hidden;
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-sm);
}

.dir-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 18px 20px 14px;
  border-bottom: 1px solid var(--border-light);
}

.dir-icon {
  font-size: 32px;
  width: 52px; height: 52px;
  border-radius: 14px;
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
}

.dir-cost-estimation .dir-icon { background: #fef3c7; }
.dir-cost-estimation .dir-header { border-top: 4px solid var(--accent-amber); }
.dir-bim .dir-icon { background: #ede9fe; }
.dir-bim .dir-header { border-top: 4px solid var(--brand-primary); }
.dir-ai-development .dir-icon { background: #d1fae5; }
.dir-ai-development .dir-header { border-top: 4px solid var(--success); }

.dir-info { flex: 1; }
.dir-name { font-size: 16px; font-weight: 700; color: var(--text-primary); }
.dir-stats { font-size: 12px; color: var(--text-muted); margin-top: 3px; display: flex; gap: 10px; }

.dir-section { padding: 14px 20px; border-bottom: 1px solid var(--border-light); }
.dir-section:last-child { border-bottom: none; }
.dir-section-title { font-size: 12px; font-weight: 600; color: var(--text-muted); margin-bottom: 10px; text-transform: uppercase; letter-spacing: 0.5px; }

.member-list { display: flex; flex-direction: column; gap: 6px; max-height: 280px; overflow-y: auto; }
.member-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 10px;
  border-radius: var(--radius-sm);
  background: var(--bg-section);
  transition: background 0.15s;
}
.member-item:hover { background: #eff6ff; }

.member-av {
  width: 28px; height: 28px;
  border-radius: var(--radius-sm);
  display: flex; align-items: center; justify-content: center;
  font-size: 12px; font-weight: 700; color: #fff;
  flex-shrink: 0;
}
.student-av { background: var(--success); }
.teacher-av { background: var(--accent-amber); }

.member-info { flex: 1; min-width: 0; }
.member-name { font-size: 13px; font-weight: 600; color: var(--text-primary); display: block; }
.member-sub { font-size: 11px; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: block; }

.assign-tip {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  background: #eff6ff;
  border-radius: var(--radius-sm);
  font-size: 13px;
  color: var(--brand-primary);
  font-weight: 600;
  margin-bottom: 14px;
}
.assign-dir-icon { font-size: 20px; }
.assign-filter { display: flex; gap: 10px; }
.assign-selected-tip { font-size: 13px; color: var(--text-secondary); margin-top: 10px; }
.assign-selected-tip strong { color: var(--brand-primary); font-size: 15px; }
.current-dir { font-size: 12px; color: var(--brand-primary); }
.no-dir { font-size: 12px; color: var(--text-muted); }

@media (max-width: 1100px) { .directions-grid { grid-template-columns: 1fr; } }
@media (max-width: 800px) { .directions-grid { grid-template-columns: 1fr; } }
</style>
