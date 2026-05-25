<template>
  <div class="page-container">
    <h2 class="page-title">📢 公告通知管理</h2>

    <div class="section-card">
      <h3 class="section-title">发布公告</h3>
      <el-form ref="announcementFormRef" :model="announcementForm" :rules="announcementRules" label-width="90px">
        <el-form-item label="公告标题" prop="title">
          <el-input v-model="announcementForm.title" placeholder="请输入公告标题" />
        </el-form-item>
        <el-form-item label="公告内容" prop="content">
          <el-input v-model="announcementForm.content" type="textarea" :rows="4" placeholder="请输入公告内容" />
        </el-form-item>
        <el-form-item label="公告类型">
          <el-select v-model="announcementForm.type" placeholder="请选择公告类型">
            <el-option label="教学通知" value="teaching" />
            <el-option label="活动安排" value="activity" />
            <el-option label="规章制度" value="regulation" />
            <el-option label="放假通知" value="holiday" />
            <el-option label="其他" value="other" />
          </el-select>
        </el-form-item>
        <el-form-item label="发送对象">
          <el-radio-group v-model="announcementForm.target_audience">
            <el-radio value="all">全体用户</el-radio>
            <el-radio value="students">仅学生</el-radio>
            <el-radio value="teachers">仅老师</el-radio>
          </el-radio-group>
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
      <el-empty v-if="!notifications.length" description="暂无历史公告" :image-size="60" />
      <el-table v-else :data="notifications" stripe border size="small">
        <el-table-column prop="title" label="标题" min-width="160" />
        <el-table-column prop="content" label="内容" min-width="240" show-overflow-tooltip />
        <el-table-column prop="type" label="类型" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="typeTagType(row.type)" size="small">
              {{ typeLabel(row.type) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="target_audience" label="发送对象" width="100" align="center">
          <template #default="{ row }">{{ targetAudienceLabel(row.target_audience) }}</template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="80" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 'published' ? 'success' : 'info'" size="small">
              {{ statusLabel(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="views" label="阅读次数" width="90" align="center" />
        <el-table-column prop="created_at" label="发布时间" width="160">
          <template #default="{ row }">{{ formatTime(row.created_at) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="160" align="center" fixed="right">
          <template #default="{ row }">
            <el-button size="small" @click="editNotification(row)">编辑</el-button>
            <el-button 
              size="small" 
              :type="row.status === 'published' ? 'warning' : 'success'"
              @click="toggleStatus(row)">
              {{ row.status === 'published' ? '下架' : '发布' }}
            </el-button>
            <el-button size="small" type="danger" @click="deleteNotification(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <el-dialog title="编辑公告" v-model="showEditModal" width="600px">
      <el-form ref="editFormRef" :model="editForm" :rules="announcementRules" label-width="90px">
        <el-form-item label="公告标题" prop="title">
          <el-input v-model="editForm.title" placeholder="请输入公告标题" />
        </el-form-item>
        <el-form-item label="公告内容" prop="content">
          <el-input v-model="editForm.content" type="textarea" :rows="4" placeholder="请输入公告内容" />
        </el-form-item>
        <el-form-item label="公告类型">
          <el-select v-model="editForm.type" placeholder="请选择公告类型">
            <el-option label="教学通知" value="teaching" />
            <el-option label="活动安排" value="activity" />
            <el-option label="规章制度" value="regulation" />
            <el-option label="放假通知" value="holiday" />
            <el-option label="其他" value="other" />
          </el-select>
        </el-form-item>
        <el-form-item label="发送对象">
          <el-radio-group v-model="editForm.target_audience">
            <el-radio value="all">全体用户</el-radio>
            <el-radio value="students">仅学生</el-radio>
            <el-radio value="teachers">仅老师</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showEditModal = false">取消</el-button>
        <el-button type="primary" :loading="savingEdit" @click="handleSaveEdit">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'

interface Notification {
  id: number
  title: string
  content: string
  type: string
  target_audience: string
  status: string
  views: number
  created_at: string
}

const notifications = ref<Notification[]>([])
const showEditModal = ref(false)
const sendingAnnouncement = ref(false)
const savingEdit = ref(false)
const announcementFormRef = ref()
const editFormRef = ref()

const announcementForm = reactive({
  title: '',
  content: '',
  type: 'teaching',
  target_audience: 'all'
})

const editForm = reactive({
  id: 0,
  title: '',
  content: '',
  type: 'teaching',
  target_audience: 'all'
})

const announcementRules = {
  title: [{ required: true, message: '请输入标题', trigger: 'blur' }],
  content: [{ required: true, message: '请输入内容', trigger: 'blur' }],
}

function typeLabel(type: string) {
  return ({ teaching: '教学通知', activity: '活动安排', regulation: '规章制度', holiday: '放假通知', other: '其他' } as any)[type] || type
}

function typeTagType(type: string) {
  return ({ teaching: 'primary', activity: 'warning', regulation: 'danger', holiday: 'success', other: 'info' } as any)[type] || 'info'
}

function targetAudienceLabel(audience: string) {
  return ({ all: '全体', students: '学生', teachers: '老师' } as any)[audience] || audience
}

function statusLabel(status: string) {
  return ({ published: '已发布', draft: '草稿' } as any)[status] || status
}

function formatTime(t: string) {
  if (!t) return '-'
  return new Date(t).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

async function fetchNotifications() {
  try {
    const res = await fetch('/api/dept-head/notifications', {
      headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') }
    })
    const data = await res.json()
    if (data.success) {
      notifications.value = data.data
    }
  } catch (error) {
    ElMessage.error('获取公告列表失败')
  }
}

async function handleSendAnnouncement() {
  try { await announcementFormRef.value?.validate() } catch { return }
  sendingAnnouncement.value = true
  try {
    const res = await fetch('/api/dept-head/notifications', {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + localStorage.getItem('token'),
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(announcementForm)
    })
    const data = await res.json()
    if (data.success) {
      ElMessage.success('发布成功')
      announcementForm.title = ''
      announcementForm.content = ''
      announcementForm.type = 'teaching'
      announcementForm.target_audience = 'all'
      fetchNotifications()
    } else {
      ElMessage.error(data.message || '发布失败')
    }
  } finally {
    sendingAnnouncement.value = false
  }
}

function editNotification(item: Notification) {
  editForm.id = item.id
  editForm.title = item.title
  editForm.content = item.content
  editForm.type = item.type
  editForm.target_audience = item.target_audience || 'all'
  showEditModal.value = true
}

async function handleSaveEdit() {
  try { await editFormRef.value?.validate() } catch { return }
  savingEdit.value = true
  try {
    const res = await fetch(`/api/dept-head/notifications/${editForm.id}`, {
      method: 'PUT',
      headers: {
        'Authorization': 'Bearer ' + localStorage.getItem('token'),
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        title: editForm.title,
        content: editForm.content,
        type: editForm.type,
        target_audience: editForm.target_audience
      })
    })
    const data = await res.json()
    if (data.success) {
      ElMessage.success('修改成功')
      showEditModal.value = false
      fetchNotifications()
    } else {
      ElMessage.error(data.message || '修改失败')
    }
  } finally {
    savingEdit.value = false
  }
}

function toggleStatus(item: Notification) {
  const newStatus = item.status === 'published' ? 'draft' : 'published'
  ElMessageBox.confirm(`确定要${newStatus === 'published' ? '发布' : '下架'}这条公告吗？`, '提示', { type: 'warning' })
    .then(() => {
      fetch(`/api/dept-head/notifications/${item.id}/status`, {
        method: 'PUT',
        headers: {
          'Authorization': 'Bearer ' + localStorage.getItem('token'),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status: newStatus })
      }).then(res => res.json()).then(data => {
        if (data.success) {
          item.status = newStatus
          ElMessage.success('状态更新成功')
        }
      })
    })
}

function deleteNotification(item: Notification) {
  ElMessageBox.confirm('确定要删除这条公告吗？', '提示', { type: 'warning' }).then(() => {
    fetch(`/api/dept-head/notifications/${item.id}`, {
      method: 'DELETE',
      headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') }
    }).then(res => res.json()).then(data => {
      if (data.success) {
        notifications.value = notifications.value.filter(n => n.id !== item.id)
        ElMessage.success('删除成功')
      }
    })
  })
}

onMounted(() => {
  fetchNotifications()
})
</script>

<style scoped>
.page-container {
  width: 100%;
}

.page-title {
  font-size: 20px;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 20px;
}

.section-card {
  background: var(--bg-card);
  border-radius: var(--radius-md);
  padding: 20px 24px;
  border: 1px solid var(--border-color);
}

.section-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 16px;
  padding-left: 10px;
  border-left: 3px solid var(--brand-primary);
}
</style>
