<template>
  <div class="page-container">
    <div class="page-header">
      <h2>📈 学业统计</h2>
      <p class="header-sub">按方向统计平均分、绩点、及格率、挂科率、排名</p>
    </div>

    <!-- 统计概览卡片 -->
    <div class="stats-cards">
      <div class="stat-card">
        <div class="stat-icon blue">
          <el-icon><User /></el-icon>
        </div>
        <div class="stat-info">
          <p class="stat-value">{{ overview.total_students }}</p>
          <p class="stat-label">学生总数</p>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon green">
          <el-icon><DataAnalysis /></el-icon>
        </div>
        <div class="stat-info">
          <p class="stat-value">{{ overview.overall_avg_score }}</p>
          <p class="stat-label">总体平均分</p>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon purple">
          <el-icon><DataAnalysis /></el-icon>
        </div>
        <div class="stat-info">
          <p class="stat-value">{{ overview.overall_gpa }}</p>
          <p class="stat-label">总体绩点</p>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon success">
          <el-icon><Reading /></el-icon>
        </div>
        <div class="stat-info">
          <p class="stat-value">{{ overview.overall_pass_rate }}%</p>
          <p class="stat-label">及格率</p>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon danger">
          <el-icon><Document /></el-icon>
        </div>
        <div class="stat-info">
          <p class="stat-value">{{ overview.overall_fail_rate }}%</p>
          <p class="stat-label">挂科率</p>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon orange">
          <el-icon><Document /></el-icon>
        </div>
        <div class="stat-info">
          <p class="stat-value">{{ overview.total_exams }}</p>
          <p class="stat-label">考试总数</p>
        </div>
      </div>
    </div>

    <el-tabs v-model="activeTab" type="card" class="main-tabs">
      <!-- 方向统计 -->
      <el-tab-pane label="📊 方向统计" name="direction">
        <div class="search-bar">
          <el-select v-model="directionFilter" placeholder="选择方向" clearable>
            <el-option label="全部方向" value="" />
            <el-option v-for="stat in directionStats" :key="stat.direction" :label="getDirectionName(stat.direction)" :value="stat.direction" />
          </el-select>
          <el-button @click="applyDirectionFilter" type="primary">筛选</el-button>
        </div>
        <div class="direction-stats">
          <div v-for="stat in filteredDirectionStats" :key="stat.direction" class="direction-card">
            <div class="direction-header">
              <h3>{{ getDirectionName(stat.direction) }}</h3>
              <span class="student-count">{{ stat.student_count }} 人</span>
            </div>
            <div class="direction-body">
              <div class="stat-row">
                <span class="label">平均分</span>
                <span class="value">{{ stat.avg_score }}</span>
              </div>
              <div class="stat-row">
                <span class="label">绩点</span>
                <span class="value">{{ stat.gpa }}</span>
              </div>
              <div class="stat-row">
                <span class="label">及格率</span>
                <span class="value success">{{ stat.pass_rate }}%</span>
              </div>
              <div class="stat-row">
                <span class="label">挂科率</span>
                <span class="value danger">{{ stat.fail_rate }}%</span>
              </div>
              <div class="stat-row">
                <span class="label">及格人数</span>
                <span class="value">{{ stat.passed_count }}</span>
              </div>
              <div class="stat-row">
                <span class="label">挂科人数</span>
                <span class="value">{{ stat.failed_count }}</span>
              </div>
            </div>
          </div>
        </div>
      </el-tab-pane>

      <!-- 方向排名 -->
      <el-tab-pane label="🏆 方向排名" name="ranking">
        <el-table :data="directionRanking" border style="width: 100%" :loading="loading">
          <el-table-column prop="rank" label="排名" width="80">
            <template #default="scope">
              <el-tag v-if="scope.row.rank <= 3" :type="getRankTagType(scope.row.rank)" size="small">
                {{ scope.row.rank }}
              </el-tag>
              <span v-else>{{ scope.row.rank }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="direction" label="学习方向">
            <template #default="scope">{{ getDirectionName(scope.row.direction) }}</template>
          </el-table-column>
          <el-table-column prop="student_count" label="学生人数" />
          <el-table-column prop="avg_score" label="平均分" />
          <el-table-column prop="gpa" label="绩点" />
          <el-table-column prop="pass_rate" label="及格率" />
        </el-table>
      </el-tab-pane>

      <!-- 学生排名 -->
      <el-tab-pane label="👨‍🎓 学生排名" name="students">
        <div class="search-bar">
          <el-select v-model="searchForm.direction" placeholder="选择方向" clearable>
            <el-option v-for="stat in directionStats" :key="stat.direction" :label="getDirectionName(stat.direction)" :value="stat.direction" />
          </el-select>
          <el-button @click="fetchStudentRanking" type="primary">筛选</el-button>
        </div>

        <el-table :data="studentRanking" border style="width: 100%" :loading="loading">
          <el-table-column prop="rank" label="排名" width="80">
            <template #default="scope">
              <el-tag v-if="scope.row.rank <= 3" :type="getRankTagType(scope.row.rank)" size="small">
                {{ scope.row.rank }}
              </el-tag>
              <span v-else>{{ scope.row.rank }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="student_id" label="学号" />
          <el-table-column prop="real_name" label="姓名" />
          <el-table-column prop="direction" label="方向" />
          <el-table-column prop="avg_score" label="平均分" />
          <el-table-column prop="gpa" label="绩点" />
        </el-table>

        <el-pagination
          @size-change="handleStudentSizeChange"
          @current-change="handleStudentCurrentChange"
          :current-page="studentPagination.page"
          :page-sizes="[10, 20, 50]"
          :page-size="studentPagination.pageSize"
          :total="studentPagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          style="margin-top: 16px; text-align: right;"
        />
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { User, DataAnalysis, Document, Reading } from '@element-plus/icons-vue'

// 方向名称映射
const directionNameMap: Record<string, string> = {
  'cost-estimation': '工程造价方向',
  'bim': 'BIM方向',
  'ai-development': 'AI开发方向',
}

// 获取方向显示名称
function getDirectionName(direction: string): string {
  // 如果在映射表中找到，返回映射值
  if (directionNameMap[direction]) return directionNameMap[direction]
  // 否则将 slug 转换为可读格式（将连字符替换为空格，首字母大写）
  return direction
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

const activeTab = ref('direction')
const loading = ref(false)

// 概览数据
const overview = reactive({
  total_students: 0,
  total_exams: 0,
  total_exam_records: 0,
  overall_avg_score: 0,
  overall_gpa: 0,
  overall_pass_rate: 0,
  overall_fail_rate: 0,
})

// 方向统计
const directionStats = ref<any[]>([])
const directionFilter = ref('')

// 筛选后的方向统计
const filteredDirectionStats = computed(() => {
  if (!directionFilter.value) {
    return []  // 默认不显示任何方向
  }
  return directionStats.value.filter(stat => stat.direction === directionFilter.value)
})

// 方向排名
const directionRanking = ref<any[]>([])

// 学生排名
const studentRanking = ref<any[]>([])
const searchForm = reactive({
  direction: ''
})
const studentPagination = reactive({
  page: 1,
  pageSize: 20,
  total: 0
})

async function fetchOverview() {
  try {
    const res: any = await fetch('/api/academic-stats/overview', {
      headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') }
    })
    if (!res.ok) {
      const text = await res.text()
      console.error('获取概览失败，HTTP状态:', res.status, '响应:', text)
      ElMessage.error('获取统计概览失败')
      return
    }
    const data = await res.json()
    if (data.success) {
      Object.assign(overview, data.data)
    }
  } catch (error) {
    console.error('获取概览失败', error)
    ElMessage.error('获取统计概览失败')
  }
}

async function fetchDirectionStats() {
  loading.value = true
  try {
    const res: any = await fetch('/api/academic-stats/direction-stats', {
      headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') }
    })
    if (!res.ok) {
      const text = await res.text()
      console.error('获取方向统计失败，HTTP状态:', res.status, '响应:', text)
      ElMessage.error('获取方向统计失败')
      return
    }
    const data = await res.json()
    if (data.success) {
      directionStats.value = data.data
    } else {
      ElMessage.error(data.message || '获取方向统计失败')
    }
  } catch (error) {
    console.error('获取方向统计失败', error)
    ElMessage.error('获取方向统计失败')
  } finally {
    loading.value = false
  }
}

async function fetchDirectionRanking() {
  loading.value = true
  try {
    const res: any = await fetch('/api/academic-stats/direction-ranking', {
      headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') }
    })
    if (!res.ok) {
      const text = await res.text()
      console.error('获取方向排名失败，HTTP状态:', res.status, '响应:', text)
      ElMessage.error('获取方向排名失败')
      return
    }
    const data = await res.json()
    if (data.success) {
      directionRanking.value = data.data
    } else {
      ElMessage.error(data.message || '获取方向排名失败')
    }
  } catch (error) {
    console.error('获取方向排名失败', error)
    ElMessage.error('获取方向排名失败')
  } finally {
    loading.value = false
  }
}

async function fetchStudentRanking() {
  loading.value = true
  try {
    const params = new URLSearchParams({
      page: studentPagination.page.toString(),
      pageSize: studentPagination.pageSize.toString(),
      ...(searchForm.direction && { direction: searchForm.direction })
    })
    const res: any = await fetch(`/api/academic-stats/student-ranking?${params}`, {
      headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') }
    })
    const data = await res.json()
    if (data.success) {
      studentRanking.value = data.data.list || []
      studentPagination.total = data.data.total || 0
    }
  } catch (error) {
    ElMessage.error('获取学生排名失败')
  } finally {
    loading.value = false
  }
}

function applyDirectionFilter() {
  // 使用计算属性自动筛选，这里可以添加额外的筛选逻辑
}

function getRankTagType(rank: number) {
  const map: Record<number, string> = {
    1: 'danger',
    2: 'warning',
    3: 'success'
  }
  return map[rank] || ''
}

function handleStudentSizeChange(val: number) {
  studentPagination.pageSize = val
  fetchStudentRanking()
}

function handleStudentCurrentChange(val: number) {
  studentPagination.page = val
  fetchStudentRanking()
}

onMounted(() => {
  fetchOverview()
  fetchDirectionStats()
  fetchDirectionRanking()
  fetchStudentRanking()
})
</script>

<style scoped>
.page-container {
  padding: 20px;
}

.page-header {
  margin-bottom: 20px;
}

.page-header h2 {
  margin: 0 0 8px 0;
  font-size: 24px;
  color: var(--text-primary);
}

.header-sub {
  color: var(--text-muted);
  margin: 0;
}

.stats-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
  margin-bottom: 20px;
}

.stat-card {
  display: flex;
  align-items: center;
  padding: 16px;
  background: var(--bg-card);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 16px;
  font-size: 24px;
}

.stat-icon.blue { background: #e6f7ff; color: #1890ff; }
.stat-icon.green { background: #f6ffed; color: var(--success); }
.stat-icon.purple { background: #f9f0ff; color: #722ed1; }
.stat-icon.success { background: #f6ffed; color: var(--success); }
.stat-icon.danger { background: #fff2f0; color: var(--danger); }
.stat-icon.orange { background: #fff7e6; color: var(--accent-amber); }

.stat-info {
  flex: 1;
}

.stat-value {
  font-size: 24px;
  font-weight: 600;
  margin: 0;
  color: var(--text-primary);
}

.stat-label {
  font-size: 12px;
  color: var(--text-muted);
  margin: 4px 0 0 0;
}

.main-tabs {
  margin-bottom: 20px;
}

.direction-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 16px;
}

.direction-card {
  background: var(--bg-card);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  overflow: hidden;
}

.direction-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  background: var(--brand-primary);
  color: #fff;
}

.direction-header h3 {
  margin: 0;
  font-size: 16px;
}

.student-count {
  font-size: 14px;
  opacity: 0.9;
}

.direction-body {
  padding: 16px;
}

.stat-row {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px solid var(--border-light);
}

.stat-row:last-child {
  border-bottom: none;
}

.stat-row .label {
  color: var(--text-secondary);
  font-size: 14px;
}

.stat-row .value {
  font-weight: 600;
  color: var(--text-primary);
}

.stat-row .value.success {
  color: var(--success);
}

.stat-row .value.danger {
  color: var(--danger);
}

.search-bar {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
}
</style>
