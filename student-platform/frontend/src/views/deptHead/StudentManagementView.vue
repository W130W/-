<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h2>学生与教师管理</h2>
        <p class="header-sub">管理本院系学生与老师信息</p>
      </div>
    </div>

    <el-tabs v-model="activeTab" class="main-tabs" @tab-change="onTabChange">
      <el-tab-pane label="📋 学籍信息" name="students">
        <div class="tab-content">
          <div class="filter-bar">
            <el-input
              v-model="studentFilters.keyword"
              placeholder="搜索姓名 / 学号..."
              clearable
              class="filter-input"
              @input="onStudentFilterChange"
            >
              <template #prefix>🔍</template>
            </el-input>
            <el-select v-model="studentFilters.status" placeholder="全部状态" clearable class="filter-select" @change="onStudentFilterChange">
              <el-option label="✅ 正常" value="active" />
              <el-option label="🚫 已禁用" value="disabled" />
              <el-option label="⏸️ 休学" value="suspended" />
              <el-option label="📤 退学" value="withdrawn" />
            </el-select>
            <el-select
              v-model="studentFilters.direction"
              placeholder="学习方向"
              clearable
              class="filter-select"
              @change="onStudentFilterChange"
            >
              <el-option label="🏗️ 工程造价" value="cost-estimation" />
              <el-option label="🏢 BIM" value="bim" />
              <el-option label="🤖 AI开发" value="ai-development" />
            </el-select>
            <div class="filter-count">共 <strong>{{ studentTotal }}</strong> 位学生</div>
          </div>

          <div class="table-card" v-loading="loading">
            <el-table :data="students" stripe>
              <el-table-column prop="real_name" label="姓名" width="100">
                <template #default="{ row }">
                  <div class="user-cell">
                    <div class="user-avatar" :style="{ background: '#67c23a' }">
                      {{ row.real_name?.charAt(0) }}
                    </div>
                    <span class="user-name">{{ row.real_name }}</span>
                  </div>
                </template>
              </el-table-column>
              <el-table-column prop="username" label="学号" width="120" />
              <el-table-column label="学习方向" width="120">
                <template #default="{ row }">
                  <span v-if="row.direction" class="dir-tag" :class="`dir-${row.direction}`">
                    {{ dirLabel(row.direction) }}
                  </span>
                  <span v-else class="no-data">未分配</span>
                </template>
              </el-table-column>
              <el-table-column label="性别" width="70">
                <template #default="{ row }">
                  <span>{{ row.gender === 'male' ? '男' : row.gender === 'female' ? '女' : '-' }}</span>
                </template>
              </el-table-column>
              <el-table-column prop="phone" label="联系方式" width="130" />
              <el-table-column prop="status" label="状态" width="85">
                <template #default="{ row }">
                  <span class="status-tag" :class="`status-${row.status}`">
                    {{ statusLabel(row.status) }}
                  </span>
                </template>
              </el-table-column>
              <el-table-column prop="created_at" label="注册时间" width="110">
                <template #default="{ row }">
                  <span class="time-text">{{ formatTime(row.created_at) }}</span>
                </template>
              </el-table-column>
              <el-table-column label="操作" min-width="150">
                <template #default="{ row }">
                  <div class="action-btns">
                    <button class="act-btn act-edit" @click="openEditStudentDialog(row)">编辑</button>
                    <button class="act-btn act-danger" @click="handleDeleteStudent(row)">删除</button>
                  </div>
                </template>
              </el-table-column>
            </el-table>

            <el-pagination
              v-model:current-page="studentPage"
              :page-size="pageSize"
              :total="studentTotal"
              layout="total, prev, pager, next"
              class="pagination"
              @current-change="fetchStudents"
            />
          </div>
        </div>
      </el-tab-pane>

      <el-tab-pane label="👨‍🏫 本院老师" name="teachers">
        <div class="tab-content">
          <div class="filter-bar">
            <el-input
              v-model="teacherFilters.keyword"
              placeholder="搜索姓名 / 工号..."
              clearable
              class="filter-input"
              @input="onTeacherFilterChange"
            >
              <template #prefix>🔍</template>
            </el-input>
            <el-select v-model="teacherFilters.status" placeholder="全部状态" clearable class="filter-select" @change="onTeacherFilterChange">
              <el-option label="✅ 正常" value="active" />
              <el-option label="🚫 已禁用" value="disabled" />
            </el-select>
            <div class="filter-count">共 <strong>{{ teacherTotal }}</strong> 位老师</div>
          </div>

          <div class="table-card" v-loading="loading">
            <el-table :data="teachers" stripe>
              <el-table-column prop="real_name" label="姓名" width="100">
                <template #default="{ row }">
                  <div class="user-cell">
                    <div class="user-avatar" :style="{ background: '#e6a23c' }">
                      {{ row.real_name?.charAt(0) }}
                    </div>
                    <span class="user-name">{{ row.real_name }}</span>
                  </div>
                </template>
              </el-table-column>
              <el-table-column prop="username" label="工号" width="120" />
              <el-table-column prop="department_name" label="所属院系" width="150">
                <template #default="{ row }">
                  <span v-if="row.department_name">{{ row.department_name }}</span>
                  <span v-else class="no-data">未分配</span>
                </template>
              </el-table-column>
              <el-table-column label="教学方向" width="120">
                <template #default="{ row }">
                  <span v-if="row.direction" class="dir-tag" :class="`dir-${row.direction}`">
                    {{ dirLabel(row.direction) }}
                  </span>
                  <span v-else class="no-data">未分配</span>
                </template>
              </el-table-column>
              <el-table-column prop="phone" label="联系方式" width="130" />
              <el-table-column prop="status" label="状态" width="85">
                <template #default="{ row }">
                  <span class="status-tag" :class="`status-${row.status}`">
                    {{ statusLabel(row.status) }}
                  </span>
                </template>
              </el-table-column>
              <el-table-column prop="created_at" label="注册时间" width="110">
                <template #default="{ row }">
                  <span class="time-text">{{ formatTime(row.created_at) }}</span>
                </template>
              </el-table-column>
              <el-table-column label="操作" min-width="150">
                <template #default="{ row }">
                  <div class="action-btns">
                    <button class="act-btn act-edit" @click="openEditTeacherDialog(row)">编辑</button>
                    <button class="act-btn act-danger" @click="handleDeleteTeacher(row)">删除</button>
                  </div>
                </template>
              </el-table-column>
            </el-table>

            <el-pagination
              v-model:current-page="teacherPage"
              :page-size="pageSize"
              :total="teacherTotal"
              layout="total, prev, pager, next"
              class="pagination"
              @current-change="fetchTeachers"
            />
          </div>
        </div>
      </el-tab-pane>

      <el-tab-pane label="🏆 奖惩管理" name="awards">
        <div class="tab-content">
          <el-tabs v-model="awardsActiveTab" type="card" class="sub-tabs">
            <el-tab-pane label="📝 奖惩记录" name="records">
              <div class="filter-bar">
                <el-select v-model="awardFilters.award_type" placeholder="全部类型" clearable class="filter-select" @change="onAwardFilterChange">
                  <el-option label="🏆 奖励" value="reward" />
                  <el-option label="⚠️ 处分" value="punishment" />
                </el-select>
                <div class="filter-count">共 <strong>{{ awardTotal }}</strong> 条记录</div>
              </div>

              <div class="table-card" v-loading="loading">
                <el-table :data="studentAwards" stripe>
                  <el-table-column prop="student_name" label="学生" width="120" />
                  <el-table-column label="类型" width="80">
                    <template #default="{ row }">
                      <span class="award-type-tag" :class="`award-${row.award_type}`">
                        {{ row.award_type === 'reward' ? '奖励' : '处分' }}
                      </span>
                    </template>
                  </el-table-column>
                  <el-table-column prop="title" label="标题" width="150" />
                  <el-table-column prop="description" label="描述" min-width="200" />
                  <el-table-column prop="points" label="积分" width="80">
                    <template #default="{ row }">
                      <span :class="row.award_type === 'reward' ? 'points-positive' : 'points-negative'">
                        {{ row.award_type === 'reward' ? '+' : '' }}{{ row.points }}
                      </span>
                    </template>
                  </el-table-column>
                  <el-table-column prop="created_at" label="创建时间" width="110">
                    <template #default="{ row }">
                      <span class="time-text">{{ formatTime(row.created_at) }}</span>
                    </template>
                  </el-table-column>
                  <el-table-column label="操作" width="100">
                    <template #default="{ row }">
                      <button class="act-btn act-delete" @click="handleDeleteAward(row)">删除</button>
                    </template>
                  </el-table-column>
                </el-table>

                <el-pagination
                  v-model:current-page="awardPage"
                  :page-size="pageSize"
                  :total="awardTotal"
                  layout="total, prev, pager, next"
                  class="pagination"
                  @current-change="fetchStudentAwards"
                />
              </div>

              <div class="float-btn">
                <el-button type="primary" icon="Plus" @click="openCreateAwardDialog">添加奖惩记录</el-button>
              </div>
            </el-tab-pane>

            <el-tab-pane label="📊 成绩排名" name="ranking">
              <div class="table-card" v-loading="loading">
                <el-table :data="examRankings" stripe>
                  <el-table-column label="排名" width="60">
                    <template #default="{ $index }">
                      <span class="rank-tag" :class="{ 'rank-top': $index < 3 }">{{ $index + 1 }}</span>
                    </template>
                  </el-table-column>
                  <el-table-column prop="student_name" label="学生姓名" width="120" />
                  <el-table-column prop="username" label="学号" width="120" />
                  <el-table-column label="学习方向" width="120">
                    <template #default="{ row }">
                      {{ dirLabel(row.direction) }}
                    </template>
                  </el-table-column>
                  <el-table-column prop="exam_count" label="测验次数" width="100" />
                  <el-table-column prop="avg_score" label="平均分" width="100">
                    <template #default="{ row }">
                      <span class="score-tag">{{ parseFloat(row.avg_score).toFixed(1) }}%</span>
                    </template>
                  </el-table-column>
                </el-table>

                <el-pagination
                  v-model:current-page="rankingPage"
                  :page-size="pageSize"
                  :total="rankingTotal"
                  layout="total, prev, pager, next"
                  class="pagination"
                  @current-change="fetchExamRankings"
                />
              </div>
            </el-tab-pane>
          </el-tabs>
        </div>
      </el-tab-pane>

      <el-tab-pane label="📊 学籍统计" name="stats">
        <div class="tab-content">
          <div class="stats-cards">
            <div class="stat-card">
              <div class="stat-icon stat-total">👥</div>
              <div class="stat-info">
                <div class="stat-value">{{ stats.total || 0 }}</div>
                <div class="stat-label">学生总人数</div>
              </div>
            </div>
            <div class="stat-card">
              <div class="stat-icon stat-teacher">👨‍🏫</div>
              <div class="stat-info">
                <div class="stat-value">{{ stats.teacher_total || 0 }}</div>
                <div class="stat-label">老师人数</div>
              </div>
            </div>
            <div class="stat-card">
              <div class="stat-icon stat-active">✅</div>
              <div class="stat-info">
                <div class="stat-value">{{ stats.active_count || 0 }}</div>
                <div class="stat-label">在册人数</div>
              </div>
            </div>
            <div class="stat-card">
              <div class="stat-icon stat-suspended">⏸️</div>
              <div class="stat-info">
                <div class="stat-value">{{ stats.suspended_count || 0 }}</div>
                <div class="stat-label">休学人数</div>
              </div>
            </div>
            <div class="stat-card">
              <div class="stat-icon stat-withdrawn">🚪</div>
              <div class="stat-info">
                <div class="stat-value">{{ stats.withdrawn_count || 0 }}</div>
                <div class="stat-label">退学人数</div>
              </div>
            </div>
            <div class="stat-card stat-wide">
              <div class="stat-icon stat-rate">📈</div>
              <div class="stat-info">
                <div class="stat-value">{{ stats.enrollment_rate || '0%' }}</div>
                <div class="stat-label">报到率</div>
              </div>
            </div>
          </div>

          <div class="stats-section">
            <h3>按方向统计</h3>
            <div class="chart-card">
              <el-table :data="stats.direction_stats || []" stripe>
                <el-table-column prop="direction" label="学习方向">
                  <template #default="{ row }">
                    {{ dirLabel(row.direction) }}
                  </template>
                </el-table-column>
                <el-table-column prop="count" label="人数" />
              </el-table>
            </div>
          </div>
        </div>
      </el-tab-pane>
    </el-tabs>

    <!-- 学生详情弹窗 -->
    <el-dialog v-model="showDetailDialog" title="学生详情" width="500px">
      <div v-if="currentStudent" class="detail-form">
        <div class="detail-row">
          <label>学号</label>
          <span>{{ currentStudent.username }}</span>
        </div>
        <div class="detail-row">
          <label>姓名</label>
          <span>{{ currentStudent.real_name }}</span>
        </div>
        <div class="detail-row">
          <label>班级</label>
          <span>{{ currentStudent.class_name || '未分配' }}</span>
        </div>
        <div class="detail-row">
          <label>学习方向</label>
          <span>{{ currentStudent.direction ? dirLabel(currentStudent.direction) : '未分配' }}</span>
        </div>
        <div class="detail-row">
          <label>联系方式</label>
          <span>{{ currentStudent.phone || '未填写' }}</span>
        </div>
        <div class="detail-row">
          <label>邮箱</label>
          <span>{{ currentStudent.email || '未填写' }}</span>
        </div>
        <div class="detail-row">
          <label>状态</label>
          <span class="status-tag" :class="`status-${currentStudent.status}`">{{ statusLabel(currentStudent.status) }}</span>
        </div>
        <div class="detail-row">
          <label>注册时间</label>
          <span>{{ formatTime(currentStudent.created_at) }}</span>
        </div>
      </div>
      <template #footer>
        <el-button @click="showDetailDialog = false">关闭</el-button>
      </template>
    </el-dialog>

    <!-- 老师详情弹窗 -->
    <el-dialog v-model="showTeacherDetailDialog" title="老师详情" width="500px">
      <div v-if="currentTeacher" class="detail-form">
        <div class="detail-row">
          <label>工号</label>
          <span>{{ currentTeacher.username }}</span>
        </div>
        <div class="detail-row">
          <label>姓名</label>
          <span>{{ currentTeacher.real_name }}</span>
        </div>
        <div class="detail-row">
          <label>所属院系</label>
          <span>{{ currentTeacher.department_name || '未分配' }}</span>
        </div>
        <div class="detail-row">
          <label>教学方向</label>
          <span>{{ currentTeacher.direction ? dirLabel(currentTeacher.direction) : '未分配' }}</span>
        </div>
        <div class="detail-row">
          <label>联系方式</label>
          <span>{{ currentTeacher.phone || '未填写' }}</span>
        </div>
        <div class="detail-row">
          <label>邮箱</label>
          <span>{{ currentTeacher.email || '未填写' }}</span>
        </div>
        <div class="detail-row">
          <label>状态</label>
          <span class="status-tag" :class="`status-${currentTeacher.status}`">{{ statusLabel(currentTeacher.status) }}</span>
        </div>
        <div class="detail-row">
          <label>注册时间</label>
          <span>{{ formatTime(currentTeacher.created_at) }}</span>
        </div>
      </div>
      <template #footer>
        <el-button @click="showTeacherDetailDialog = false">关闭</el-button>
      </template>
    </el-dialog>

    <!-- 编辑老师弹窗 -->
    <el-dialog v-model="showEditTeacherDialog" title="编辑老师信息" width="450px">
      <div v-if="editingTeacher" class="edit-form">
        <el-input v-model="teacherEditForm.real_name" placeholder="姓名" class="form-input" />
        <el-input v-model="teacherEditForm.phone" placeholder="联系方式" class="form-input" />
        <el-input v-model="teacherEditForm.email" placeholder="邮箱" class="form-input" />
        <el-select v-model="teacherEditForm.direction" placeholder="教学方向" clearable class="form-select">
          <el-option label="🏗️ 工程造价" value="cost-estimation" />
          <el-option label="🏢 BIM" value="bim" />
          <el-option label="🤖 AI开发" value="ai-development" />
        </el-select>
        <el-select v-model="teacherEditForm.status" placeholder="在职状态" class="form-select">
          <el-option label="✅ 正常" value="active" />
          <el-option label="🏠 离职" value="disabled" />
          <el-option label="👴 退休" value="retired" />
        </el-select>
      </div>
      <template #footer>
        <el-button @click="showEditTeacherDialog = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleUpdateTeacher">保存</el-button>
      </template>
    </el-dialog>

    <!-- 编辑学生弹窗 -->
    <el-dialog v-model="showEditDialog" title="编辑学生信息" width="450px">
      <div v-if="editingStudent" class="edit-form">
        <el-input v-model="editForm.real_name" placeholder="姓名" class="form-input" />
        <el-input v-model="editForm.phone" placeholder="联系方式" class="form-input" />
        <el-input v-model="editForm.email" placeholder="邮箱" class="form-input" />
        <el-select v-model="editForm.direction" placeholder="学习方向" clearable class="form-select">
          <el-option label="🏗️ 工程造价" value="cost-estimation" />
          <el-option label="🏢 BIM" value="bim" />
          <el-option label="🤖 AI开发" value="ai-development" />
        </el-select>
        <el-select v-model="editForm.status" placeholder="学籍状态" class="form-select">
          <el-option label="✅ 正常" value="active" />
          <el-option label="⏸️ 休学" value="suspended" />
          <el-option label="📤 退学" value="withdrawn" />
        </el-select>
      </div>
      <template #footer>
        <el-button @click="showEditDialog = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleUpdateStudent">保存</el-button>
      </template>
    </el-dialog>

    <!-- 创建奖惩记录弹窗 -->
    <el-dialog v-model="showCreateAwardDialog" title="添加奖惩记录" width="450px">
      <div class="edit-form">
        <el-select v-model="awardForm.student_id" placeholder="选择学生" class="form-select" style="width:100%">
          <el-option v-for="s in studentOptions" :key="s.id" :label="`${s.real_name} (${s.username})`" :value="s.id" />
        </el-select>
        <el-select v-model="awardForm.award_type" placeholder="奖惩类型" class="form-select" style="width:100%">
          <el-option label="🏆 奖励" value="reward" />
          <el-option label="⚠️ 处分" value="punishment" />
        </el-select>
        <el-input v-model="awardForm.title" placeholder="标题" class="form-input" />
        <el-input v-model="awardForm.description" placeholder="描述" type="textarea" rows="3" class="form-input" />
        <el-input v-model.number="awardForm.points" placeholder="积分（可为负数）" type="number" class="form-input" />
      </div>
      <template #footer>
        <el-button @click="showCreateAwardDialog = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleCreateAward">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { deptHeadApi } from '@/api'

const activeTab = ref('students')
const loading = ref(false)
const submitting = ref(false)
const pageSize = ref(20)

// 学生列表
const students = ref<any[]>([])
const studentPage = ref(1)
const studentTotal = ref(0)
const studentFilters = ref({ keyword: '', status: '', direction: '' })

// 老师列表
const teachers = ref<any[]>([])
const teacherPage = ref(1)
const teacherTotal = ref(0)
const teacherFilters = ref({ keyword: '', status: '' })

// 奖惩列表
const studentAwards = ref<any[]>([])
const awardPage = ref(1)
const awardTotal = ref(0)
const awardFilters = ref({ award_type: '' })
const awardsActiveTab = ref('records')

// 成绩排名
const examRankings = ref<any[]>([])
const rankingPage = ref(1)
const rankingTotal = ref(0)

// 统计数据
const stats = ref<any>({})

// 弹窗状态
const showDetailDialog = ref(false)
const showEditDialog = ref(false)
const showCreateAwardDialog = ref(false)
const showTeacherDetailDialog = ref(false)
const showEditTeacherDialog = ref(false)

const currentStudent = ref<any>(null)
const currentTeacher = ref<any>(null)
const editingStudent = ref<any>(null)
const editingTeacher = ref<any>(null)

const editForm = ref({ real_name: '', phone: '', email: '', direction: '', status: '' })
const teacherEditForm = ref({ real_name: '', phone: '', email: '', direction: '', status: '' })
const awardForm = ref({ student_id: '', award_type: 'reward', title: '', description: '', points: 0 })

const studentOptions = ref<any[]>([])

function dirLabel(slug: string) {
  const map: Record<string, string> = {
    'cost-estimation': '🏗️ 工程造价',
    'bim': '🏢 BIM',
    'ai-development': '🤖 AI开发',
  }
  // 如果在映射表中找到，返回映射值
  if (map[slug]) return map[slug]
  // 如果为空，返回未分配
  if (!slug) return '未分配'
  // 否则将 slug 转换为可读格式（将连字符替换为空格，首字母大写）
  return slug
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

function statusLabel(status: string) {
  const map: Record<string, string> = {
    'active': '正常',
    'disabled': '离职',
    'retired': '退休',
    'suspended': '休学',
    'withdrawn': '退学',
  }
  return map[status] || status
}

function formatTime(t: string) {
  return new Date(t).toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' })
}

async function fetchStudents() {
  loading.value = true
  try {
    const params: any = {
      page: studentPage.value,
      pageSize: pageSize.value,
      ...studentFilters.value,
    }
    Object.keys(params).forEach(k => { if (params[k] === '' || params[k] === null) delete params[k] })
    const res: any = await deptHeadApi.getStudents(params)
    students.value = res.data?.list || []
    studentTotal.value = res.data?.total || 0
  } finally { loading.value = false }
}

async function fetchTeachers() {
  loading.value = true
  try {
    const params: any = {
      page: teacherPage.value,
      pageSize: pageSize.value,
      ...teacherFilters.value,
    }
    Object.keys(params).forEach(k => { if (params[k] === '' || params[k] === null) delete params[k] })
    const res: any = await deptHeadApi.getTeachers(params)
    teachers.value = res.data?.list || []
    teacherTotal.value = res.data?.total || 0
  } finally { loading.value = false }
}

async function fetchStudentAwards() {
  loading.value = true
  try {
    const params: any = {
      page: awardPage.value,
      pageSize: pageSize.value,
      ...awardFilters.value,
    }
    Object.keys(params).forEach(k => { if (params[k] === '' || params[k] === null) delete params[k] })
    const res: any = await deptHeadApi.getStudentAwards(params)
    studentAwards.value = res.data?.list || []
    awardTotal.value = res.data?.total || 0
  } finally { loading.value = false }
}

async function fetchExamRankings() {
  loading.value = true
  try {
    const params: any = {
      page: rankingPage.value,
      pageSize: pageSize.value,
    }
    const res: any = await deptHeadApi.getStudentExamRanking(params)
    examRankings.value = res.data?.list || []
    rankingTotal.value = res.data?.total || 0
  } finally { loading.value = false }
}

async function fetchStats() {
  loading.value = true
  try {
    const res: any = await deptHeadApi.getStudentStats()
    stats.value = res.data || {}
  } finally { loading.value = false }
}

async function fetchStudentOptions() {
  try {
    const res: any = await deptHeadApi.getStudents({ pageSize: 1000 })
    studentOptions.value = res.data?.list || []
  } catch {}
}

function onStudentFilterChange() {
  studentPage.value = 1
  fetchStudents()
}

function onTeacherFilterChange() {
  teacherPage.value = 1
  fetchTeachers()
}

function onAwardFilterChange() {
  awardPage.value = 1
  fetchStudentAwards()
}

function viewStudentDetail(row: any) {
  currentStudent.value = row
  showDetailDialog.value = true
}

function viewTeacherDetail(row: any) {
  currentTeacher.value = row
  showTeacherDetailDialog.value = true
}

function openEditTeacherDialog(row: any) {
  editingTeacher.value = row
  teacherEditForm.value = {
    real_name: row.real_name || '',
    phone: row.phone || '',
    email: row.email || '',
    direction: row.direction || '',
    status: row.status || '',
  }
  showEditTeacherDialog.value = true
}

async function handleUpdateTeacher() {
  if (!editingTeacher.value) return
  submitting.value = true
  try {
    const data = { ...teacherEditForm.value }
    Object.keys(data).forEach(k => { if (data[k] === '') delete data[k] })
    await deptHeadApi.updateTeacher(editingTeacher.value.id, data)
    ElMessage.success('信息更新成功')
    showEditTeacherDialog.value = false
    fetchTeachers()
  } finally { submitting.value = false }
}

async function handleDeleteTeacher(row: any) {
  await ElMessageBox.confirm(
    `确定要删除老师「${row.real_name}」吗？此操作不可恢复。`,
    '删除确认',
    { type: 'error' }
  )
  try {
    await deptHeadApi.deleteTeacher(row.id)
    ElMessage.success('删除成功')
    fetchTeachers()
  } catch {}
}

function openEditStudentDialog(row: any) {
  editingStudent.value = row
  editForm.value = {
    real_name: row.real_name || '',
    phone: row.phone || '',
    email: row.email || '',
    direction: row.direction || '',
    status: row.status || '',
  }
  showEditDialog.value = true
}

async function handleUpdateStudent() {
  if (!editingStudent.value) return
  submitting.value = true
  try {
    const data = { ...editForm.value }
    Object.keys(data).forEach(k => { if (data[k] === '') delete data[k] })
    await deptHeadApi.updateStudent(editingStudent.value.id, data)
    ElMessage.success('信息更新成功')
    showEditDialog.value = false
    fetchStudents()
  } finally { submitting.value = false }
}

async function handleDeleteStudent(row: any) {
  await ElMessageBox.confirm(
    `确定要删除学生「${row.real_name}」吗？此操作不可恢复。`,
    '删除确认',
    { type: 'error' }
  )
  try {
    await deptHeadApi.deleteStudent(row.id)
    ElMessage.success('删除成功')
    fetchStudents()
  } catch {}
}

function openCreateAwardDialog() {
  awardForm.value = { student_id: '', award_type: 'reward', title: '', description: '', points: 0 }
  fetchStudentOptions()
  showCreateAwardDialog.value = true
}

async function handleCreateAward() {
  if (!awardForm.value.student_id || !awardForm.value.title) {
    ElMessage.warning('请填写完整信息')
    return
  }
  submitting.value = true
  try {
    await deptHeadApi.createStudentAward({
      student_id: Number(awardForm.value.student_id),
      award_type: awardForm.value.award_type,
      title: awardForm.value.title,
      description: awardForm.value.description || undefined,
      points: awardForm.value.points || 0,
    })
    ElMessage.success('奖惩记录已添加')
    showCreateAwardDialog.value = false
    fetchStudentAwards()
  } finally { submitting.value = false }
}

async function handleDeleteAward(row: any) {
  await ElMessageBox.confirm(
    `确定要删除这条奖惩记录吗？`,
    '删除确认',
    { type: 'warning' }
  )
  try {
    await deptHeadApi.deleteStudentAward(row.id)
    ElMessage.success('删除成功')
    fetchStudentAwards()
  } catch {}
}

async function onTabChange() {
  if (activeTab.value === 'students') fetchStudents()
  else if (activeTab.value === 'teachers') fetchTeachers()
  else if (activeTab.value === 'awards') {
    fetchStudentAwards()
    fetchExamRankings()
  }
  else if (activeTab.value === 'stats') fetchStats()
}

onMounted(() => {
  fetchStudents()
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
.filter-input { width: 200px; }
.filter-select { width: 140px; }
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

.user-cell { display: flex; align-items: center; gap: 8px; }
.user-avatar {
  width: 32px; height: 32px;
  border-radius: var(--radius-sm);
  display: flex; align-items: center; justify-content: center;
  color: #fff; font-weight: 700; font-size: 13px;
}
.user-name { font-weight: 600; color: var(--text-primary); }

.no-data { font-size: 12px; color: var(--text-muted); }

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

.status-tag {
  display: inline-block;
  padding: 3px 10px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
}
.status-active { background: #f0f9eb; color: var(--success); }
.status-disabled { background: #fef0f0; color: var(--danger); }
.status-suspended { background: #fffbeb; color: var(--accent-amber); }
.status-withdrawn { background: var(--bg-section); color: var(--text-secondary); }
.status-pending { background: #eff6ff; color: var(--brand-primary); }
.status-approved { background: #f0f9eb; color: var(--success); }
.status-rejected { background: #fef0f0; color: var(--danger); }

.change-type-tag {
  display: inline-block;
  padding: 3px 10px;
  border-radius: var(--radius-sm);
  font-size: 12px;
  font-weight: 600;
  background: #eff6ff;
  color: var(--brand-primary);
}

.award-type-tag {
  display: inline-block;
  padding: 3px 10px;
  border-radius: var(--radius-sm);
  font-size: 12px;
  font-weight: 600;
}
.award-reward { background: #f0f9eb; color: var(--success); }
.award-punishment { background: #fef0f0; color: var(--danger); }

.points-positive { color: var(--success); font-weight: 600; }
.points-negative { color: var(--danger); font-weight: 600; }

.time-text { font-size: 12px; color: var(--text-muted); }

.action-btns { display: flex; gap: 5px; flex-wrap: wrap; }
.act-btn {
  padding: 5px 10px;
  border-radius: var(--radius-sm);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  border: none;
  transition: opacity 0.15s;
}
.act-view { background: var(--bg-section); color: var(--text-secondary); }
.act-view:hover { background: var(--border-light); }
.act-edit { background: #eff6ff; color: var(--brand-primary); }
.act-edit:hover { background: var(--brand-primary); color: #fff; }
.act-success { background: #f0f9eb; color: var(--success); }
.act-success:hover { background: var(--success); color: #fff; }
.act-danger { background: #fef0f0; color: var(--danger); }
.act-danger:hover { background: var(--danger); color: #fff; }
.act-delete { background: #fef2f2; color: var(--danger); }
.act-delete:hover { background: var(--danger); color: #fff; }

.no-action { color: var(--text-muted); font-size: 12px; }

.pagination { padding: 16px 20px; justify-content: flex-end; }

.float-btn {
  position: fixed;
  bottom: 30px;
  right: 30px;
  z-index: 100;
}

.detail-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.detail-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid var(--border-light);
}
.detail-row label {
  font-weight: 600;
  color: var(--text-secondary);
  font-size: 14px;
}
.detail-row span {
  color: var(--text-primary);
  font-size: 14px;
}

.edit-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.form-input { width: 100%; }
.form-select { width: 100%; }

.stats-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
  margin-bottom: 24px;
}

.stat-card {
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 16px;
  box-shadow: var(--shadow-sm);
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
}
.stat-total { background: var(--brand-primary); }
.stat-active { background: var(--success); }
.stat-suspended { background: var(--accent-amber); }
.stat-withdrawn { background: var(--text-secondary); }
.stat-rate { background: #10b981; }
.stat-dropout { background: var(--danger); }

.stat-teacher { background: var(--accent-amber); }

.stat-info {
  flex: 1;
}
.stat-value {
  font-size: 28px;
  font-weight: 800;
  color: var(--text-primary);
}
.stat-label {
  font-size: 13px;
  color: var(--text-muted);
  margin-top: 2px;
}

.stats-section {
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  padding: 20px;
  margin-bottom: 16px;
  box-shadow: var(--shadow-sm);
}
.stats-section h3 {
  font-size: 16px;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 16px;
}

.chart-card {
  overflow-x: auto;
}

.sub-tabs {
  margin-bottom: 16px;
}

.rank-tag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  font-size: 12px;
  font-weight: 700;
  background: var(--bg-section);
  color: var(--text-secondary);
}

.rank-tag.rank-top {
  background: var(--accent-amber);
  color: #fff;
}

.score-tag {
  font-weight: 700;
  color: var(--success);
  font-size: 14px;
}
</style>
