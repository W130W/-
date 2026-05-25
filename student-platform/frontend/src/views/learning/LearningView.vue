<template>
  <div class="page-container">
    <div v-if="loading" class="loading-zone">
      <el-icon class="is-loading" :size="32"><Loading /></el-icon>
      <div class="loading-text">正在加载学习资料...</div>
    </div>
    <template v-else>
      <div class="page-header">
        <div>
          <h2>学习中心</h2>
          <p class="header-sub">
            {{ authStore.isStudent ? '开始你的学习之旅' : '管理学习资料' }}
          </p>
        </div>
        <el-button
          v-if="authStore.isStaff"
          type="primary"
          :icon="Plus"
          @click="showCreateDialog = true"
        >
          发布资料
        </el-button>
      </div>

      <!-- 筛选 + 搜索 -->
      <div class="filter-bar">
        <el-input
          v-model="keyword"
          placeholder="搜索资料标题..."
          clearable
          style="width: 220px;"
          :prefix-icon="Search"
          @input="onSearch"
        />
        <el-radio-group v-model="filterType" @change="onSearch">
          <el-radio-button value="">全部</el-radio-button>
          <el-radio-button value="video">视频</el-radio-button>
          <el-radio-button value="pdf">PDF</el-radio-button>
          <el-radio-button value="article">文章</el-radio-button>
          <el-radio-button value="link">链接</el-radio-button>
        </el-radio-group>
      </div>

      <el-empty v-if="!materials.length" description="暂无学习资料" />

      <div class="materials-grid" v-loading="loading">
        <div
          v-for="m in materials"
          :key="m.id"
          class="material-card"
          @click="router.push(`/learning/material/${m.id}`)"
        >
          <div class="material-type-badge" :style="{ background: typeColor(m.type) }">
            {{ typeLabel(m.type) }}
          </div>

          <div class="material-title">{{ m.title }}</div>
          <div class="material-desc">{{ m.description || '暂无描述' }}</div>

          <div class="material-footer">
            <span class="teacher-name">
              {{ m.teacher_name }}
              <el-tag v-if="m.creator_role === 'department_head'" type="warning" size="small" class="role-tag">系主任</el-tag>
              <el-tag v-else-if="m.creator_role === 'admin'" type="danger" size="small" class="role-tag">管理员</el-tag>
              <el-tag v-else-if="m.creator_role === 'principal'" type="success" size="small" class="role-tag">校长</el-tag>
            </span>

            <!-- 学生进度 -->
            <template v-if="authStore.isStudent">
              <el-tag v-if="m.is_completed" type="success" size="small">已完成</el-tag>
              <div v-else-if="m.required_duration > 0" class="progress-bar">
                <el-progress
                  :percentage="Math.min(100, Math.round((m.my_duration / m.required_duration) * 100))"
                  :stroke-width="6"
                  :show-text="false"
                />
                <span class="progress-text">
                  {{ formatDuration(m.my_duration) }} / {{ formatDuration(m.required_duration) }}
                </span>
              </div>
            </template>

            <!-- 老师视角 -->
            <template v-else>
              <span class="completed-count">{{ m.completed_count }} 人已完成</span>
              <div class="teacher-actions" @click.stop>
                <el-button size="small" text type="primary" @click="openEditDialog(m)">编辑</el-button>
                <el-button size="small" text type="danger" @click="handleDelete(m)">删除</el-button>
              </div>
            </template>
          </div>
        </div>
      </div>

      <!-- 分页 -->
      <div class="pagination-bar" v-if="total > pageSize">
        <el-pagination
          v-model:current-page="page"
          :page-size="pageSize"
          :total="total"
          layout="total, prev, pager, next"
          @current-change="fetchMaterials"
        />
      </div>

      <!-- 发布/编辑弹窗 -->
      <el-dialog
        v-model="showCreateDialog"
        :title="editingMaterial ? '编辑资料' : '发布学习资料'"
        width="560px"
        @close="resetCreateForm"
      >
        <el-form ref="createFormRef" :model="createForm" :rules="createRules" label-width="90px">
          <el-form-item label="资料标题" prop="title">
            <el-input v-model="createForm.title" placeholder="请输入资料标题" />
          </el-form-item>
          <el-form-item label="资料类型" prop="type">
            <el-select v-model="createForm.type" style="width: 100%;" :disabled="!!editingMaterial" @change="onTypeChange">
              <el-option label="视频链接" value="video" />
              <el-option label="PDF文件" value="pdf" />
              <el-option label="图文文章" value="article" />
              <el-option label="图片" value="image" />
              <el-option label="文件上传" value="file" />
              <el-option label="外部链接" value="link" />
            </el-select>
          </el-form-item>
          <el-form-item label="内容" prop="content">
            <!-- 视频：上传或输入URL -->
            <div v-if="createForm.type === 'video'" style="width:100%">
              <el-radio-group v-model="videoMode" style="margin-bottom:12px" @change="onVideoModeChange">
                <el-radio-button value="upload">上传视频</el-radio-button>
                <el-radio-button value="url">输入链接</el-radio-button>
              </el-radio-group>
              <div v-if="videoMode === 'upload'">
                <el-upload
                  ref="videoUploadRef"
                  :auto-upload="false"
                  :limit="1"
                  accept="video/*,.mp4,.webm,.ogg,.mov,.avi,.mkv,.flv,.wmv,.m4v,.3gp"
                  :on-change="handleVideoFileChange"
                  :on-remove="handleVideoFileRemove"
                >
                  <el-button type="primary" plain size="small">选择视频文件</el-button>
                  <template #tip>
                    <div class="el-upload__tip">支持 MP4/WebM/OGG/MOV/AVI/MKV 等格式，最大 200MB</div>
                  </template>
                </el-upload>
              </div>
              <el-input
                v-else-if="videoMode === 'url'"
                v-model="createForm.content"
                placeholder="请输入视频链接URL（B站、YouTube等）"
                clearable
              />
            </div>

            <!-- 链接：输入URL -->
            <el-input
              v-else-if="createForm.type === 'link'"
              v-model="createForm.content"
              placeholder="请输入外部链接URL"
              clearable
            />

            <!-- PDF：三种方式 -->
            <div v-else-if="createForm.type === 'pdf'" style="width:100%">
              <el-radio-group v-model="pdfMode" style="margin-bottom:12px" @change="onPdfModeChange">
                <el-radio-button value="upload">上传文件</el-radio-button>
                <el-radio-button value="url">输入URL</el-radio-button>
                <el-radio-button value="base64">Base64</el-radio-button>
              </el-radio-group>

              <div v-if="pdfMode === 'upload'">
                <el-upload
                  ref="pdfUploadRef"
                  :auto-upload="false"
                  :limit="1"
                  accept=".pdf,.PDF"
                  :on-change="handlePdfFileChange"
                  :on-remove="handlePdfFileRemove"
                >
                  <el-button type="primary" plain size="small">选择 PDF 文件</el-button>
                  <template #tip>
                    <div class="el-upload__tip">仅支持 .pdf 格式，最大 200MB</div>
                  </template>
                </el-upload>
              </div>

              <el-input
                v-else-if="pdfMode === 'url'"
                v-model="createForm.content"
                placeholder="请输入 PDF 文件的完整 URL 地址"
                clearable
              />

              <div v-else-if="pdfMode === 'base64'">
                <el-upload
                  :show-file-list="false"
                  :before-upload="handlePdfBase64Upload"
                  accept=".pdf,.PDF"
                  style="margin-bottom:8px"
                >
                  <el-button type="primary" plain size="small">选择文件转 Base64</el-button>
                  <span style="margin-left:8px;font-size:12px;color:var(--text-muted)">文件将转为 Base64 内嵌存储</span>
                </el-upload>
                <el-input
                  v-model="createForm.content"
                  type="textarea"
                  :rows="3"
                  placeholder="或直接粘贴 Base64 编码内容（data:application/pdf;base64,...）"
                />
              </div>
            </div>

            <!-- 文章：文本输入 -->
            <el-input
              v-else-if="createForm.type === 'article'"
              v-model="createForm.content"
              type="textarea"
              :rows="8"
              placeholder="请输入文章正文内容"
            />

            <!-- 图片：上传或输入URL -->
            <div v-else-if="createForm.type === 'image'" style="width:100%">
              <el-upload
                :show-file-list="false"
                :before-upload="handleImageUpload"
                accept="image/*"
                style="margin-bottom:8px"
              >
                <el-button type="primary" plain size="small">上传图片</el-button>
                <span style="margin-left:8px;font-size:12px;color:var(--text-muted)">支持 JPG/PNG/GIF，最大 200MB</span>
              </el-upload>
              <el-input
                v-model="createForm.content"
                placeholder="或直接输入图片URL"
                clearable
              />
              <div v-if="createForm.content && createForm.type === 'image'" style="margin-top:8px">
                <img :src="createForm.content" style="max-width:100%;max-height:200px;border-radius:8px;border:1px solid #eee" @error="imgError" />
              </div>
            </div>

            <!-- 文件：上传任意格式 -->
            <div v-else-if="createForm.type === 'file'" style="width:100%">
              <el-upload
                ref="fileUploadRef"
                :auto-upload="false"
                :limit="1"
                :on-change="handleFileChange"
                :on-remove="handleFileRemove"
              >
                <el-button type="primary" plain size="small">选择文件</el-button>
                <template #tip>
                  <div class="el-upload__tip">
                    支持文档、图片、视频、音频、压缩包、代码等，最大 200MB
                  </div>
                </template>
              </el-upload>
            </div>
          </el-form-item>
          <el-form-item label="规定时长">
            <el-input-number
              v-model="createForm.required_duration"
              :min="0"
              :step="60"
              placeholder="0表示不限制"
            />
            <span style="margin-left: 8px; color: var(--text-muted); font-size: 13px;">秒（0=不限制）</span>
          </el-form-item>
          <el-form-item label="描述">
            <el-input v-model="createForm.description" type="textarea" :rows="2" placeholder="可选" />
          </el-form-item>
          <el-form-item label="所属专区" v-if="authStore.isStaff">
            <el-select v-model="createForm.zone_id" style="width: 100%;" placeholder="选择学习专区">
              <el-option v-for="zone in zones" :key="zone.id" :label="zone.name" :value="zone.id" />
            </el-select>
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="showCreateDialog = false">取消</el-button>
          <el-button type="primary" :loading="submitting" @click="handleSubmitMaterial">
            {{ editingMaterial ? '保存' : '发布' }}
          </el-button>
        </template>
      </el-dialog>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Search, Loading } from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'
import { learningApi } from '@/api'

const router = useRouter()
const authStore = useAuthStore()

const materials = ref<any[]>([])
const zones = ref<any[]>([])
const filterType = ref('')
const keyword = ref('')
const page = ref(1)
const pageSize = ref(12)
const total = ref(0)
const loading = ref(true)
const submitting = ref(false)
const showCreateDialog = ref(false)
const editingMaterial = ref<any>(null)
const createFormRef = ref()

const createForm = ref({
  title: '',
  type: 'video',
  content: '',
  description: '',
  required_duration: 0,
  zone_id: null as number | null,
})
const imageFile = ref<File | null>(null)
const uploadFile = ref<File | null>(null)
const pdfFile = ref<File | null>(null)
const videoFile = ref<File | null>(null)
const pdfMode = ref<'upload' | 'url' | 'base64'>('upload')
const videoMode = ref<'upload' | 'url'>('upload')
const fileUploadRef = ref()
const pdfUploadRef = ref()
const videoUploadRef = ref()

function onPdfModeChange() {
  createForm.value.content = ''
  pdfFile.value = null
}

function onVideoModeChange() {
  createForm.value.content = ''
  videoFile.value = null
}

function onTypeChange() {
  createForm.value.content = ''
  imageFile.value = null
  uploadFile.value = null
  pdfFile.value = null
  videoFile.value = null
  pdfMode.value = 'upload'
  videoMode.value = 'upload'
}

function handlePdfFileChange(file: any) {
  if (file.raw.size > 200 * 1024 * 1024) {
    ElMessage.error('PDF 文件大小不能超过 200MB')
    return false
  }
  pdfFile.value = file.raw
  createForm.value.content = file.name
}

function handlePdfFileRemove() {
  pdfFile.value = null
  createForm.value.content = ''
}

function handlePdfBase64Upload(file: File): boolean {
  if (file.size > 20 * 1024 * 1024) {
    ElMessage.error('Base64 模式建议文件不超过 20MB')
    return false
  }
  const reader = new FileReader()
  reader.onload = (e) => {
    createForm.value.content = e.target?.result as string
    ElMessage.success('已转换为 Base64')
  }
  reader.readAsDataURL(file)
  return false
}

function handleVideoFileChange(file: any) {
  if (file.size > 200 * 1024 * 1024) {
    ElMessage.error('视频文件大小不能超过 200MB')
    return false
  }
  videoFile.value = file.raw
  createForm.value.content = file.name
}

function handleVideoFileRemove() {
  videoFile.value = null
  createForm.value.content = ''
}

function handleImageUpload(file: File) {
  if (file.size > 200 * 1024 * 1024) {
    ElMessage.error('文件大小不能超过 200MB')
    return false
  }
  imageFile.value = file
  createForm.value.content = URL.createObjectURL(file)
  return false
}

function handleFileChange(file: any) {
  if (file.size > 200 * 1024 * 1024) {
    ElMessage.error('文件大小不能超过 200MB')
    return false
  }
  uploadFile.value = file.raw
  createForm.value.content = file.name
}

function handleFileRemove() {
  uploadFile.value = null
  createForm.value.content = ''
}

function imgError(e: Event) {
  (e.target as HTMLImageElement).style.display = 'none'
}

const createRules = {
  title: [{ required: true, message: '请输入资料标题', trigger: 'blur' }],
  type: [{ required: true, message: '请选择资料类型', trigger: 'change' }],
  content: [{ required: true, message: '请填写内容', trigger: 'blur' }],
}

let searchTimer: ReturnType<typeof setTimeout> | null = null
function onSearch() {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    page.value = 1
    fetchMaterials()
  }, 400)
}

function typeLabel(type: string) {
  const map: Record<string, string> = { video: '视频', pdf: 'PDF', article: '文章', link: '链接', image: '图片', file: '文件' }
  return map[type] || type
}

function typeColor(type: string) {
  const map: Record<string, string> = {
    video: '#f56c6c',
    pdf: '#e6a23c',
    article: '#409eff',
    link: '#67c23a',
    image: '#a855f7',
    file: '#06b6d4',
  }
  return map[type] || '#909399'
}

function formatDuration(seconds: number) {
  if (seconds < 60) return `${seconds}秒`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}分钟`
  return `${Math.floor(seconds / 3600)}小时${Math.floor((seconds % 3600) / 60)}分钟`
}

async function fetchMaterials() {
  loading.value = true
  try {
    const params: any = { page: page.value, pageSize: pageSize.value }
    if (keyword.value) params.keyword = keyword.value
    if (filterType.value) params.type = filterType.value
    
    // 学生端显示已加入专区的资料，老师/管理员显示所有资料
    if (authStore.isStudent) {
      const res: any = await learningApi.getMyMaterials(params)
      materials.value = res.data?.list || []
      total.value = res.data?.total || 0
    } else {
      // 老师/管理员显示所有资料（不分专区）
      const res: any = await learningApi.getAllMaterials(params)
      materials.value = res.data?.list || []
      total.value = res.data?.total || 0
    }
  } catch (error) {
    console.error('获取学习资料失败:', error)
    ElMessage.error('获取学习资料失败，请稍后重试')
    materials.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

function openEditDialog(m: any) {
  editingMaterial.value = m
  createForm.value = {
    title: m.title,
    type: m.type,
    content: m.content,
    description: m.description || '',
    required_duration: m.required_duration,
    zone_id: m.zone_id,
  }
  showCreateDialog.value = true
}

function resetCreateForm() {
  editingMaterial.value = null
  imageFile.value = null
  uploadFile.value = null
  pdfFile.value = null
  videoFile.value = null
  pdfMode.value = 'upload'
  videoMode.value = 'upload'
  createForm.value = { title: '', type: 'video', content: '', description: '', required_duration: 0, zone_id: null }
}

async function handleSubmitMaterial() {
  await createFormRef.value?.validate()
  submitting.value = true
  try {
    if (editingMaterial.value) {
      await learningApi.updateMaterial(editingMaterial.value.id, createForm.value)
      ElMessage.success('资料更新成功')
    } else {
      const formData = new FormData()
      formData.append('zone_id', String(createForm.value.zone_id || 1))
      formData.append('title', createForm.value.title)
      formData.append('type', createForm.value.type)
      formData.append('description', createForm.value.description)
      formData.append('required_duration', String(createForm.value.required_duration))

      if (createForm.value.type === 'image' && imageFile.value) {
        formData.append('image', imageFile.value)
        formData.append('content', '')
      } else if (createForm.value.type === 'video' && videoMode.value === 'upload' && videoFile.value) {
        formData.append('file', videoFile.value)
        formData.append('content', videoFile.value.name)
      } else if (createForm.value.type === 'file' && uploadFile.value) {
        formData.append('file', uploadFile.value)
        formData.append('content', uploadFile.value.name)
      } else if (createForm.value.type === 'pdf' && pdfMode.value === 'upload' && pdfFile.value) {
        formData.append('file', pdfFile.value)
        formData.append('content', pdfFile.value.name)
      } else {
        formData.append('content', createForm.value.content)
      }

      await learningApi.createMaterial(formData)
      ElMessage.success('资料发布成功')
    }
    showCreateDialog.value = false
    fetchMaterials()
  } finally {
    submitting.value = false
  }
}

async function handleDelete(m: any) {
  await ElMessageBox.confirm(`确定删除「${m.title}」吗？`, '提示', { type: 'warning' })
  await learningApi.deleteMaterial(m.id)
  ElMessage.success('删除成功')
  fetchMaterials()
}

onMounted(async () => {
  // 获取专区列表（用于发布资料时选择）
  if (authStore.isStaff) {
    try {
      const res: any = await learningApi.getZones()
      zones.value = res.data || []
    } catch {}
  }
  fetchMaterials()
})
</script>

<style scoped>
.page-container { width: 100%; }
.page-header { margin-bottom: 24px; display: flex; align-items: center; justify-content: space-between; }
.page-header h2 { font-size: 22px; font-weight: 700; color: var(--text-primary); margin-bottom: 2px; }
.header-sub { font-size: 13px; color: var(--text-secondary); }

.loading-zone {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 120px 0;
}
.loading-text {
  margin-top: 12px;
  font-size: 14px;
  color: var(--text-muted);
}

.filter-bar {
  margin-bottom: 20px;
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  align-items: center;
}

.pagination-bar {
  margin-top: 24px;
  display: flex;
  justify-content: flex-end;
}

.materials-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 16px;
}

.material-card {
  background: var(--bg-card);
  border-radius: var(--radius-md);
  padding: 20px;
  border: 1px solid var(--border-color);
  cursor: pointer;
  transition: all 0.2s;
  position: relative;
  box-shadow: var(--shadow-sm);
}

.material-card:hover {
  box-shadow: var(--shadow-md);
  transform: translateY(-2px);
}

.material-type-badge {
  display: inline-block;
  color: #fff;
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 4px;
  margin-bottom: 10px;
}

.material-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 8px;
  line-height: 1.4;
}

.material-desc {
  font-size: 13px;
  color: var(--text-muted);
  margin-bottom: 16px;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.material-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.teacher-name {
  font-size: 12px;
  color: var(--text-muted);
  display: flex;
  align-items: center;
  gap: 6px;
}

.role-tag {
  font-size: 10px;
  padding: 0 4px;
  height: 18px;
  line-height: 16px;
}

.completed-count {
  font-size: 12px;
  color: var(--text-muted);
}

.teacher-actions {
  display: flex;
  gap: 4px;
}

.progress-bar {
  flex: 1;
  max-width: 160px;
}

.progress-text {
  font-size: 11px;
  color: var(--text-muted);
  display: block;
  margin-top: 2px;
}
</style>