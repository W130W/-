<template>
  <div class="page-container">
    <div class="page-header">
      <h2>📊 成绩管理</h2>
      <p class="header-sub">查看/审核本系所有课程学生成绩，支持批量导入/导出、成绩修正审批</p>
    </div>

    <el-tabs v-model="activeTab" type="card" class="main-tabs">
      <!-- 成绩列表 -->
      <el-tab-pane label="📋 成绩列表" name="scores">
        <div class="search-bar">
          <el-select v-model="searchForm.exam_id" placeholder="选择考试" clearable>
            <el-option v-for="exam in examOptions" :key="exam.id" :label="exam.title" :value="exam.id" />
          </el-select>
          <el-input v-model="searchForm.student_id" placeholder="搜索学号" class="search-input" />
          <el-button @click="fetchScores" type="primary">搜索</el-button>
          <el-button @click="exportScoresData" type="success" icon="Download">导出成绩</el-button>
        </div>

        <el-table :data="scoreList" border style="width: 100%" :loading="loading">
          <el-table-column prop="student_id" label="学号" />
          <el-table-column prop="student_name" label="姓名" />
          <el-table-column prop="direction" label="学习方向" />
          <el-table-column prop="class_name" label="班级" />
          <el-table-column prop="course_name" label="课程名称" />
          <el-table-column prop="exam_title" label="考试名称" />
          <el-table-column prop="score" label="成绩">
            <template #default="scope">
              <el-input-number v-if="editingId === scope.row.id" v-model="editingScore" :min="0" :max="100" @blur="saveScore(scope.row)" />
              <span v-else>{{ scope.row.score || '--' }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="feedback" label="评语" :show-overflow-tooltip="true" />
          <el-table-column label="操作">
            <template #default="scope">
              <el-button v-if="editingId !== scope.row.id" @click="editScore(scope.row)" size="small" type="primary">编辑</el-button>
              <el-button v-else @click="saveScore(scope.row)" size="small" type="success">保存</el-button>
            </template>
          </el-table-column>
        </el-table>

        <el-pagination
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
          :current-page="pagination.page"
          :page-sizes="[10, 20, 50]"
          :page-size="pagination.pageSize"
          :total="pagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          style="margin-top: 16px; text-align: right;"
        />
      </el-tab-pane>

      <!-- 成绩修正审批 -->
      <el-tab-pane label="🔄 成绩修正审批" name="corrections">
        <div class="search-bar">
          <el-select v-model="correctionSearch.status" placeholder="状态筛选" clearable>
            <el-option label="待审批" value="pending" />
            <el-option label="已批准" value="approved" />
            <el-option label="已拒绝" value="rejected" />
          </el-select>
          <el-button @click="fetchCorrections" type="primary">搜索</el-button>
        </div>

        <el-table :data="correctionList" border style="width: 100%" :loading="loading">
          <el-table-column prop="student_name" label="学生姓名" />
          <el-table-column prop="direction" label="学习方向" />
          <el-table-column prop="course_name" label="课程名称" />
          <el-table-column prop="exam_title" label="考试名称" />
          <el-table-column prop="original_score" label="原成绩" />
          <el-table-column prop="requested_score" label="申请成绩" />
          <el-table-column prop="reason" label="申请理由" :show-overflow-tooltip="true" />
          <el-table-column prop="status" label="状态">
            <template #default="scope">
              <el-tag :type="getTagType(scope.row.status)">{{ getStatusText(scope.row.status) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="created_at" label="申请时间" />
          <el-table-column prop="comment" label="审批意见" :show-overflow-tooltip="true" />
          <el-table-column label="操作">
            <template #default="scope">
              <template v-if="scope.row.status === 'pending'">
                <el-button @click="showApproveDialog(scope.row)" size="small" type="primary">审批</el-button>
              </template>
              <span v-else>{{ getStatusText(scope.row.status) }}</span>
            </template>
          </el-table-column>
        </el-table>

        <el-pagination
          @size-change="handleCorrectionSizeChange"
          @current-change="handleCorrectionCurrentChange"
          :current-page="correctionPagination.page"
          :page-sizes="[10, 20, 50]"
          :page-size="correctionPagination.pageSize"
          :total="correctionPagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          style="margin-top: 16px; text-align: right;"
        />
      </el-tab-pane>
    </el-tabs>

    <!-- 审批弹窗 -->
    <el-dialog v-model="showApproveModal" title="审批成绩修正申请" width="450px">
      <div v-if="currentCorrection" class="approve-form">
        <el-form :model="approveForm" label-width="100px">
          <el-form-item label="学生姓名">
            {{ currentCorrection.student_name }}
          </el-form-item>
          <el-form-item label="课程名称">
            {{ currentCorrection.course_name }}
          </el-form-item>
          <el-form-item label="考试名称">
            {{ currentCorrection.exam_title }}
          </el-form-item>
          <el-form-item label="原成绩">
            {{ currentCorrection.original_score }}
          </el-form-item>
          <el-form-item label="申请成绩">
            {{ currentCorrection.requested_score }}
          </el-form-item>
          <el-form-item label="申请理由">
            {{ currentCorrection.reason }}
          </el-form-item>
          <el-form-item label="审批意见">
            <el-textarea v-model="approveForm.comment" placeholder="请输入审批意见" rows="3" />
          </el-form-item>
        </el-form>
      </div>
      <template #footer>
        <el-button @click="showApproveModal = false">取消</el-button>
        <el-button @click="handleReject" type="warning">拒绝</el-button>
        <el-button @click="handleApprove" type="primary">批准</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'

const activeTab = ref('scores')
const loading = ref(false)

// 成绩列表相关
const scoreList = ref<any[]>([])
const examOptions = ref<any[]>([])
const editingId = ref<number | null>(null)
const editingScore = ref(0)
const searchForm = reactive({
  exam_id: '',
  student_id: ''
})
const pagination = reactive({
  page: 1,
  pageSize: 20,
  total: 0
})

// 修正申请相关
const correctionList = ref<any[]>([])
const correctionSearch = reactive({
  status: ''
})
const correctionPagination = reactive({
  page: 1,
  pageSize: 20,
  total: 0
})

// 审批弹窗
const showApproveModal = ref(false)
const currentCorrection = ref<any>(null)
const approveForm = reactive({
  comment: ''
})

async function fetchExams() {
  try {
    const res: any = await fetch('/api/score-management/exams', {
      headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') }
    })
    const data = await res.json()
    if (data.success) {
      examOptions.value = data.data || []
    }
  } catch (error) {
    console.error('获取考试列表失败', error)
  }
}

async function fetchScores() {
  loading.value = true
  try {
    const params = new URLSearchParams({
      page: pagination.page.toString(),
      pageSize: pagination.pageSize.toString(),
      ...(searchForm.exam_id && { exam_id: searchForm.exam_id }),
      ...(searchForm.student_id && { student_id: searchForm.student_id })
    })
    const res: any = await fetch(`/api/score-management/scores?${params}`, {
      headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') }
    })
    const data = await res.json()
    if (data.success) {
      scoreList.value = data.data.list || []
      pagination.total = data.data.total || 0
    }
  } catch (error) {
    ElMessage.error('获取成绩失败')
  } finally {
    loading.value = false
  }
}

function editScore(row: any) {
  editingId.value = row.id
  editingScore.value = row.score || 0
}

async function saveScore(row: any) {
  try {
    const res: any = await fetch(`/api/score-management/scores/${row.id}`, {
      method: 'PATCH',
      headers: {
        'Authorization': 'Bearer ' + localStorage.getItem('token'),
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ score: editingScore.value })
    })
    const data = await res.json()
    if (data.success) {
      ElMessage.success('保存成功')
      row.score = editingScore.value
    } else {
      ElMessage.error(data.message || '保存失败')
    }
  } catch (error) {
    ElMessage.error('保存失败')
  } finally {
    editingId.value = null
  }
}

async function exportScoresData() {
  try {
    const params = new URLSearchParams({
      ...(searchForm.exam_id && { exam_id: searchForm.exam_id })
    })
    const res: any = await fetch(`/api/score-management/scores/export?${params}`, {
      headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') }
    })
    const data = await res.json()
    if (data.success) {
      window.open(data.data.downloadUrl, '_blank')
      ElMessage.success('导出成功')
    } else {
      ElMessage.error(data.message || '导出失败')
    }
  } catch (error) {
    ElMessage.error('导出失败')
  }
}

async function fetchCorrections() {
  loading.value = true
  try {
    const params = new URLSearchParams({
      page: correctionPagination.page.toString(),
      pageSize: correctionPagination.pageSize.toString(),
      ...(correctionSearch.status && { status: correctionSearch.status })
    })
    const res: any = await fetch(`/api/score-management/score-corrections?${params}`, {
      headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') }
    })
    const data = await res.json()
    if (data.success) {
      correctionList.value = data.data.list || []
      correctionPagination.total = data.data.total || 0
    }
  } catch (error) {
    ElMessage.error('获取修正申请失败')
  } finally {
    loading.value = false
  }
}

function showApproveDialog(row: any) {
  currentCorrection.value = row
  approveForm.comment = ''
  showApproveModal.value = true
}

async function handleApprove() {
  if (!currentCorrection.value) return
  try {
    const res: any = await fetch(`/api/score-management/score-corrections/${currentCorrection.value.id}/approve`, {
      method: 'PATCH',
      headers: {
        'Authorization': 'Bearer ' + localStorage.getItem('token'),
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ approved: true, comment: approveForm.comment })
    })
    const data = await res.json()
    if (data.success) {
      ElMessage.success('批准成功')
      showApproveModal.value = false
      fetchCorrections()
    } else {
      ElMessage.error(data.message || '批准失败')
    }
  } catch (error) {
    ElMessage.error('批准失败')
  }
}

async function handleReject() {
  if (!currentCorrection.value) return
  try {
    const res: any = await fetch(`/api/score-management/score-corrections/${currentCorrection.value.id}/approve`, {
      method: 'PATCH',
      headers: {
        'Authorization': 'Bearer ' + localStorage.getItem('token'),
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ approved: false, comment: approveForm.comment })
    })
    const data = await res.json()
    if (data.success) {
      ElMessage.success('已拒绝')
      showApproveModal.value = false
      fetchCorrections()
    } else {
      ElMessage.error(data.message || '操作失败')
    }
  } catch (error) {
    ElMessage.error('操作失败')
  }
}

function getStatusText(status: string) {
  const map: Record<string, string> = {
    pending: '待审批',
    approved: '已批准',
    rejected: '已拒绝'
  }
  return map[status] || status
}

function getTagType(status: string) {
  const map: Record<string, string> = {
    pending: 'warning',
    approved: 'success',
    rejected: 'danger'
  }
  return map[status] || 'info'
}

function handleSizeChange(val: number) {
  pagination.pageSize = val
  fetchScores()
}

function handleCurrentChange(val: number) {
  pagination.page = val
  fetchScores()
}

function handleCorrectionSizeChange(val: number) {
  correctionPagination.pageSize = val
  fetchCorrections()
}

function handleCorrectionCurrentChange(val: number) {
  correctionPagination.page = val
  fetchCorrections()
}

onMounted(() => {
  fetchExams()
  fetchScores()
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

.main-tabs {
  margin-bottom: 20px;
}

.search-bar {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.search-input {
  width: 200px;
}

.approve-form {
  max-height: 400px;
  overflow-y: auto;
}
</style>
