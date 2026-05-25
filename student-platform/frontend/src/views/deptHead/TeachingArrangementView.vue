<template>
  <div class="page-container">
    <div class="page-header">
      <h2>📚 授课安排</h2>
      <p class="header-sub">分配/调整教师任课教室、课程、课时，查看教师课表</p>
    </div>

    <el-tabs v-model="activeTab" type="card" class="main-tabs">
      <!-- 课程安排 -->
      <el-tab-pane label="📖 课程安排" name="courses">
        <div class="tab-content">
          <div class="filter-bar">
            <el-select v-model="courseFilters.teacher_id" placeholder="选择教师" clearable class="filter-select" @change="onCourseFilterChange">
              <el-option v-for="t in teacherOptions" :key="t.id" :label="`${t.real_name} (${t.username})`" :value="t.id" />
            </el-select>
            <el-select v-model="courseFilters.direction" placeholder="学习方向" clearable class="filter-select" @change="onCourseFilterChange">
              <el-option label="🏗️ 工程造价" value="cost_estimation" />
              <el-option label="🏢 BIM" value="bim" />
              <el-option label="💻 AI 开发" value="ai_development" />
            </el-select>
            <div class="filter-count">共 <strong>{{ courseTotal }}</strong> 条记录</div>
          </div>

          <div class="table-card" v-loading="loading">
            <el-table :data="courses" stripe>
              <el-table-column label="教师" width="150">
                <template #default="{ row }">
                  <div class="teacher-cell">
                    <span>{{ row.teacher_name }}</span>
                    <span v-if="row.leave_status === 'approved'" class="leave-badge">
                      🎒 请假中
                    </span>
                  </div>
                </template>
              </el-table-column>
              <el-table-column label="学习方向" width="120">
                <template #default="{ row }">
                  <span class="dir-tag" :class="`dir-${row.direction}`">{{ dirLabel(row.direction) }}</span>
                </template>
              </el-table-column>
              <el-table-column prop="course_name" label="课程名称" width="150" />
              <el-table-column prop="class_name" label="班级" width="120" />
              <el-table-column prop="classroom" label="教室" width="100" />
              <el-table-column prop="period" label="课时" width="80" />
              <el-table-column prop="schedule" label="上课时间" min-width="150" />
              <el-table-column label="操作" width="150">
                <template #default="{ row }">
                  <button class="act-btn act-primary" @click="openEditCourseDialog(row)">编辑</button>
                  <button class="act-btn act-delete" @click="handleDeleteCourse(row)">删除</button>
                </template>
              </el-table-column>
            </el-table>

            <el-pagination
              v-model:current-page="coursePage"
              :page-size="pageSize"
              :total="courseTotal"
              layout="total, prev, pager, next"
              class="pagination"
              @current-change="fetchCourses"
            />
          </div>

          <div class="float-btn">
            <el-button type="primary" icon="Plus" @click="openCreateCourseDialog">添加课程安排</el-button>
          </div>
        </div>
      </el-tab-pane>

      <!-- 教师课表 -->
      <el-tab-pane label="📅 教师课表" name="schedule">
        <div class="tab-content">
          <div class="filter-bar">
            <el-select v-model="scheduleTeacherId" placeholder="选择教师" class="filter-select" @change="fetchTeacherSchedule">
              <el-option v-for="t in teacherOptions" :key="t.id" :label="`${t.real_name} (${t.username})`" :value="t.id" />
            </el-select>
          </div>

          <div class="schedule-card" v-loading="loading">
            <div v-if="teacherSchedule.length > 0" class="schedule-list">
              <div v-for="(item, index) in teacherSchedule" :key="index" class="schedule-item">
                <div class="schedule-time">
                  <span class="time-label">{{ item.day_of_week }}</span>
                  <span class="time-text">{{ item.time_slot }}</span>
                </div>
                <div class="schedule-content">
                  <div class="course-info">
                    <div class="course-title">{{ item.course_name }}</div>
                    <div class="course-detail">{{ item.class_name }} · {{ item.classroom }}</div>
                  </div>
                </div>
              </div>
            </div>
            <el-empty v-else description="暂无课表数据" />
          </div>
        </div>
      </el-tab-pane>
    </el-tabs>

    <!-- 创建/编辑课程安排弹窗 -->
    <el-dialog v-model="showCourseDialog" :title="editingCourse ? '编辑课程安排' : '添加课程安排'" width="500px">
      <div class="edit-form">
        <el-select v-model="courseForm.teacher_id" placeholder="选择教师" class="form-select" style="width:100%">
          <el-option v-for="t in teacherOptions" :key="t.id" :label="`${t.real_name} (${t.username})`" :value="t.id" />
        </el-select>
        <el-select v-model="courseForm.direction" placeholder="学习方向" class="form-select" style="width:100%">
          <el-option label="🏗️ 工程造价" value="cost_estimation" />
          <el-option label="🏢 BIM" value="bim" />
          <el-option label="💻 AI 开发" value="ai_development" />
        </el-select>
        <el-input v-model="courseForm.course_name" placeholder="课程名称" class="form-input" />
        <el-select v-model="courseForm.class_id" placeholder="选择班级" class="form-select" style="width:100%">
          <el-option v-for="c in classOptions" :key="c.id" :label="c.name" :value="c.id" />
        </el-select>
        <el-input v-model="courseForm.classroom" placeholder="教室" class="form-input" />
        <el-input-number v-model="courseForm.period" :min="1" :max="20" placeholder="课时" class="form-input" style="width:100%" />
        <el-input v-model="courseForm.schedule" placeholder="上课时间（如：周一 1-2 节）" class="form-input" />
      </div>
      <template #footer>
        <el-button @click="showCourseDialog = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSaveCourse">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { deptHeadApi } from '@/api'

const activeTab = ref('courses')
const loading = ref(false)
const submitting = ref(false)
const pageSize = ref(20)

// 课程安排
const courses = ref<any[]>([])
const coursePage = ref(1)
const courseTotal = ref(0)
const courseFilters = ref({ teacher_id: '', direction: '' })

// 教师课表
const scheduleTeacherId = ref('')
const teacherSchedule = ref<any[]>([])

// 选项
const teacherOptions = ref<any[]>([])
const classOptions = ref<any[]>([])

// 弹窗状态
const showCourseDialog = ref(false)
const editingCourse = ref<any>(null)
const courseForm = ref({
  teacher_id: '',
  direction: '',
  course_name: '',
  class_id: '',
  classroom: '',
  period: 2,
  schedule: '',
})

const dirLabel = (dir: string) => {
  const map: Record<string, string> = {
    'cost_estimation': '工程造价',
    'bim': 'BIM',
    'ai_development': 'AI 开发',
  }
  // 如果在映射表中找到，返回映射值
  if (map[dir]) return map[dir]
  // 否则将 slug 转换为可读格式（将连字符/下划线替换为空格，首字母大写）
  return dir
    .split(/[-_]/)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

async function fetchCourses() {
  loading.value = true
  try {
    const params: any = {
      page: coursePage.value,
      pageSize: pageSize.value,
      ...courseFilters.value,
    }
    Object.keys(params).forEach(k => { if (params[k] === '' || params[k] === null) delete params[k] })
    const res: any = await deptHeadApi.getCourses(params)
    courses.value = res.data?.list || []
    courseTotal.value = res.data?.total || 0
  } finally { loading.value = false }
}

async function fetchTeacherSchedule() {
  if (!scheduleTeacherId.value) return
  loading.value = true
  try {
    const res: any = await deptHeadApi.getTeacherSchedule(scheduleTeacherId.value)
    teacherSchedule.value = res.data || []
  } finally { loading.value = false }
}

async function fetchOptions() {
  try {
    const [teachersRes, classesRes]: any = await Promise.all([
      deptHeadApi.getTeachers({ pageSize: 1000 }),
      deptHeadApi.getClasses({ pageSize: 1000 }),
    ])
    teacherOptions.value = teachersRes.data?.list || []
    classOptions.value = classesRes.data?.list || []
  } catch {}
}

function onCourseFilterChange() {
  coursePage.value = 1
  fetchCourses()
}

function openCreateCourseDialog() {
  editingCourse.value = null
  courseForm.value = {
    teacher_id: '',
    direction: '',
    course_name: '',
    class_id: '',
    classroom: '',
    period: 2,
    schedule: '',
  }
  showCourseDialog.value = true
}

function openEditCourseDialog(row: any) {
  editingCourse.value = row
  courseForm.value = {
    teacher_id: row.teacher_id,
    direction: row.direction,
    course_name: row.course_name,
    class_id: row.class_id,
    classroom: row.classroom,
    period: row.period,
    schedule: row.schedule,
  }
  showCourseDialog.value = true
}

async function handleSaveCourse() {
  if (!courseForm.value.teacher_id || !courseForm.value.course_name || !courseForm.value.class_id) {
    ElMessage.warning('请填写完整信息')
    return
  }
  submitting.value = true
  try {
    if (editingCourse.value) {
      await deptHeadApi.updateCourse(editingCourse.value.id, courseForm.value)
      ElMessage.success('更新成功')
    } else {
      await deptHeadApi.createCourse(courseForm.value)
      ElMessage.success('添加成功')
    }
    showCourseDialog.value = false
    fetchCourses()
  } finally { submitting.value = false }
}

async function handleDeleteCourse(row: any) {
  try {
    await deptHeadApi.deleteCourse(row.id)
    ElMessage.success('删除成功')
    fetchCourses()
  } catch {}
}

onMounted(() => {
  fetchCourses()
  fetchOptions()
})
</script>

<style scoped>
.page-container { width: 100%; }
.page-header { margin-bottom: 16px; }
.page-header h2 { font-size: 22px; font-weight: 800; color: var(--text-primary); margin-bottom: 4px; }
.header-sub { font-size: 13px; color: var(--text-muted); }

.main-tabs { margin-bottom: 16px; }
.main-tabs :deep(.el-tabs__nav-wrap::after) { height: 1px; }
.main-tabs :deep(.el-tabs__item) { font-size: 15px; font-weight: 700; }
.main-tabs :deep(.el-tabs__active-bar) { height: 3px; border-radius: 2px; }

.tab-content { padding: 0; }

.filter-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}
.filter-select { width: 160px; }
.filter-count { font-size: 13px; color: var(--text-secondary); margin-left: auto; }
.filter-count strong { color: var(--brand-primary); font-size: 16px; }

.table-card {
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  padding: 0;
  border: 1px solid var(--border-color);
  overflow: hidden;
  box-shadow: var(--shadow-sm);
}

.teacher-cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.leave-badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 11px;
  font-weight: 600;
  background: #fef3c7;
  color: var(--accent-amber);
}
.dir-tag {
  display: inline-block;
  padding: 3px 10px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  background: #eff6ff;
  color: var(--brand-primary);
}
.dir-cost-estimation { background: #fef3c7; color: var(--accent-amber); }
.dir-bim { background: #dbeafe; color: #2563eb; }
.dir-ai-development { background: #fce7f3; color: #db2777; }

.schedule-card {
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  padding: 20px;
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-sm);
}

.schedule-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.schedule-item {
  display: flex;
  gap: 16px;
  padding: 16px;
  background: var(--bg-section);
  border-radius: var(--radius-md);
  border-left: 4px solid var(--brand-primary);
}

.schedule-time {
  min-width: 120px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.time-label {
  font-size: 14px;
  font-weight: 700;
  color: var(--text-primary);
}

.time-text {
  font-size: 13px;
  color: var(--text-secondary);
}

.schedule-content {
  flex: 1;
}

.course-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.course-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--text-primary);
}

.course-detail {
  font-size: 13px;
  color: var(--text-secondary);
  margin-top: 4px;
}

.edit-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.form-select, .form-input { width: 100%; }

.pagination {
  margin-top: 16px;
  display: flex;
  justify-content: center;
}

.float-btn {
  position: fixed;
  right: 32px;
  bottom: 32px;
  z-index: 100;
}

.act-btn {
  padding: 4px 12px;
  border-radius: var(--radius-sm);
  font-size: 13px;
  border: none;
  cursor: pointer;
  transition: opacity 0.15s;
  margin-right: 6px;
}
.act-primary {
  background: var(--brand-primary);
  color: #fff;
}
.act-primary:hover {
  opacity: 0.9;
}
.act-delete {
  background: #fee2e2;
  color: var(--danger);
}
.act-delete:hover {
  background: #fecaca;
}
</style>
