<template>
  <div class="organization-page">
    <div class="page-header">
      <h1>🏢 组织架构管理</h1>
      <p>管理学校的院系和学习方向</p>
    </div>

    <!-- 标签切换 -->
    <div class="tab-header">
      <button 
        :class="['tab-btn', { active: activeTab === 'school' }]" 
        @click="activeTab = 'school'"
      >
        🏫 院系管理
      </button>
      <button 
        :class="['tab-btn', { active: activeTab === 'direction' }]" 
        @click="activeTab = 'direction'; loadDirections()"
      >
        🎯 方向管理
      </button>
    </div>

    <!-- 院系管理 -->
    <div v-if="activeTab === 'school'" class="org-content">
      <div class="form-section">
        <div class="section-title">
          <span>📝 {{ departmentForm.id ? '修改院系' : '新增院系' }}</span>
        </div>
        
        <!-- 当前学校 -->
        <div class="form-group">
          <label>所属学校</label>
          <div class="school-info">{{ currentSchoolName || '获取中...' }}</div>
        </div>

        <div class="form-group">
          <label>院系名称 *</label>
          <input v-model="departmentForm.name" type="text" placeholder="请输入院系名称" />
        </div>
        <div class="form-group">
          <label>院系描述</label>
          <textarea v-model="departmentForm.description" placeholder="请输入院系描述" rows="3"></textarea>
        </div>
        <div class="form-actions">
          <button class="btn-submit" @click="saveDepartment">
            {{ departmentForm.id ? '修改院系' : '新增院系' }}
          </button>
          <button v-if="departmentForm.id" class="btn-reset" @click="resetDepartmentForm">重置</button>
        </div>
      </div>

      <div class="list-section">
        <div class="section-title">
          <span>📋 院系列表</span>
          <span class="count">共 {{ departments.length }} 个院系</span>
        </div>
        <div v-if="!currentSchoolId" class="empty-list">
          <div class="empty-icon">🏫</div>
          <div>您还没有分配学校，请联系管理员</div>
        </div>
        <div v-else-if="!departments.length" class="empty-list">
          <div class="empty-icon">📚</div>
          <div>该学校暂无院系，请添加</div>
        </div>
        <div v-else class="org-list">
          <div v-for="dept in departments" :key="dept.id" class="org-list-item">
            <div class="org-list-info">
              <div class="org-list-name">{{ dept.name }}</div>
              <div class="org-list-code">{{ dept.description || '暂无描述' }}</div>
            </div>
            <div class="org-list-actions">
              <button class="action-btn edit" @click="editDepartment(dept)">编辑</button>
              <button class="action-btn delete" @click="deleteDepartment(dept.id)">删除</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 方向管理 -->
    <div v-if="activeTab === 'direction'" class="org-content">
      <div class="form-section">
        <div class="section-title">
          <span>📝 {{ directionForm.id ? '修改方向' : '新增方向' }}</span>
        </div>
        <div class="form-group">
          <label>方向名称 *</label>
          <input v-model="directionForm.name" type="text" placeholder="请输入方向名称" />
        </div>
        <div class="form-group">
          <label>方向描述</label>
          <textarea v-model="directionForm.description" placeholder="请输入方向描述" rows="3"></textarea>
        </div>
        <div class="form-actions">
          <button class="btn-submit" @click="saveDirection">
            {{ directionForm.id ? '修改方向' : '新增方向' }}
          </button>
          <button v-if="directionForm.id" class="btn-reset" @click="resetDirectionForm">重置</button>
        </div>
      </div>

      <div class="list-section">
        <div class="section-title">
          <span>📋 方向列表</span>
          <span class="count">共 {{ directions.length }} 个方向</span>
        </div>
        <div v-if="!directions.length" class="empty-list">
          <div class="empty-icon">🎯</div>
          <div>暂无方向，请添加</div>
        </div>
        <div v-else class="org-list">
          <div v-for="direction in directions" :key="direction.id" class="org-list-item">
            <div class="org-list-info">
              <div class="org-list-name">{{ direction.name }}</div>
              <div class="org-list-code">{{ direction.description || '暂无描述' }}</div>
            </div>
            <div class="org-list-actions">
              <button class="action-btn edit" @click="editDirection(direction)">编辑</button>
              <button class="action-btn delete" @click="deleteDirection(direction.id)">删除</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { schoolApi } from '@/api'
import { learningApi } from '@/api'
import { useAuthStore } from '@/stores/auth'

// 当前标签
const activeTab = ref<'school' | 'direction'>('school')

// 当前校长所属学校
const currentSchoolId = ref<number | null>(null)
const currentSchoolName = ref('')

// 院系数据
const departments = ref<any[]>([])
const departmentForm = ref({
  id: null,
  name: '',
  description: ''
})

// 方向数据
const directions = ref<any[]>([])
const directionForm = ref({
  id: null,
  name: '',
  description: ''
})

const authStore = useAuthStore()

// 初始化加载数据
initData()

async function initData() {
  // 获取校长所属学校信息
  if (authStore.user?.school_name) {
    currentSchoolName.value = authStore.user.school_name
    await loadSchoolId()
    await loadDepartments()
  }
}

async function loadSchoolId() {
  try {
    const res = await schoolApi.getSchools()
    const school = res.data.find((s: any) => s.name === currentSchoolName.value)
    if (school) {
      currentSchoolId.value = school.id
    }
  } catch (err) {
    console.error('获取学校ID失败:', err)
  }
}

async function loadDepartments() {
  if (!currentSchoolId.value) {
    departments.value = []
    return
  }
  try {
    const res = await schoolApi.getDepartments(currentSchoolId.value)
    departments.value = res.data || []
  } catch (err) {
    console.error('获取院系列表失败:', err)
    ElMessage.error('获取院系列表失败')
  }
}

async function loadDirections() {
  try {
    const res = await learningApi.getZones()
    directions.value = res.data || []
  } catch (err) {
    console.error('获取方向列表失败:', err)
    ElMessage.error('获取方向列表失败')
  }
}

function resetDepartmentForm() {
  departmentForm.value = {
    id: null,
    name: '',
    description: ''
  }
}

function resetDirectionForm() {
  directionForm.value = {
    id: null,
    name: '',
    description: ''
  }
}

async function saveDepartment() {
  if (!currentSchoolId.value) {
    ElMessage.warning('您还没有分配学校，请联系管理员')
    return
  }
  if (!departmentForm.value.name.trim()) {
    ElMessage.warning('请输入院系名称')
    return
  }
  
  try {
    if (departmentForm.value.id) {
      await schoolApi.updateDepartment(departmentForm.value.id, {
        name: departmentForm.value.name,
        description: departmentForm.value.description
      })
      ElMessage.success('院系修改成功')
    } else {
      await schoolApi.createDepartment({
        school_id: currentSchoolId.value,
        name: departmentForm.value.name,
        description: departmentForm.value.description
      })
      ElMessage.success('院系创建成功')
    }
    resetDepartmentForm()
    await loadDepartments()
  } catch (err: any) {
    console.error('保存院系失败:', err)
    ElMessage.error(err.response?.data?.message || '保存院系失败，请稍后重试')
  }
}

async function editDepartment(dept: any) {
  departmentForm.value = {
    id: dept.id,
    name: dept.name,
    description: dept.description || ''
  }
}

async function deleteDepartment(id: number) {
  if (!confirm('确定要删除该院系吗？')) {
    return
  }
  
  try {
    await schoolApi.deleteDepartment(id)
    ElMessage.success('院系删除成功')
    await loadDepartments()
  } catch (err: any) {
    console.error('删除院系失败:', err)
    ElMessage.error(err.response?.data?.message || '删除院系失败，请稍后重试')
  }
}

async function saveDirection() {
  if (!directionForm.value.name.trim()) {
    ElMessage.warning('请输入方向名称')
    return
  }
  
  try {
    if (directionForm.value.id) {
      await learningApi.updateZone(directionForm.value.id, {
        name: directionForm.value.name,
        description: directionForm.value.description
      })
      ElMessage.success('方向修改成功')
    } else {
      await learningApi.createZone({
        name: directionForm.value.name,
        slug: directionForm.value.name.toLowerCase().replace(/\s+/g, '-'),
        description: directionForm.value.description
      })
      ElMessage.success('方向创建成功')
    }
    resetDirectionForm()
    await loadDirections()
  } catch (err: any) {
    console.error('保存方向失败:', err)
    ElMessage.error(err.response?.data?.message || '保存方向失败，请稍后重试')
  }
}

async function editDirection(direction: any) {
  directionForm.value = {
    id: direction.id,
    name: direction.name,
    description: direction.description || ''
  }
}

async function deleteDirection(id: number) {
  if (!confirm('确定要删除该方向吗？')) {
    return
  }
  
  try {
    await learningApi.deleteZone(id)
    ElMessage.success('方向删除成功')
    await loadDirections()
  } catch (err: any) {
    console.error('删除方向失败:', err)
    ElMessage.error(err.response?.data?.message || '删除方向失败，请稍后重试')
  }
}
</script>

<style scoped>
.organization-page {
  max-width: 1000px;
  margin: 0 auto;
}

.page-header {
  margin-bottom: 24px;
}

.page-header h1 {
  font-size: 24px;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0 0 8px 0;
}

.page-header p {
  font-size: 14px;
  color: var(--text-secondary);
  margin: 0;
}

.tab-header {
  display: flex;
  gap: 12px;
  margin-bottom: 24px;
}

.tab-btn {
  padding: 12px 32px;
  background: var(--bg-card);
  border: 2px solid var(--border-color);
  border-radius: var(--radius-sm);
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
  color: var(--text-secondary);
}

.tab-btn:hover {
  border-color: var(--brand-primary);
  color: var(--brand-primary);
}

.tab-btn.active {
  background: var(--brand-primary);
  border-color: var(--brand-primary);
  color: #fff;
}

.org-content {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
}

.form-section,
.list-section {
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  padding: 24px;
  box-shadow: var(--shadow-md);
}

.section-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 16px;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 20px;
  padding-bottom: 14px;
  border-bottom: 2px solid var(--border-color);
}

.section-title .count {
  font-size: 13px;
  font-weight: 400;
  color: var(--text-muted);
}

.form-group {
  margin-bottom: 16px;
}

.form-group label {
  display: block;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 8px;
}

.form-group input,
.form-group textarea,
.form-group select {
  width: 100%;
  padding: 12px 14px;
  border: 2px solid var(--border-color);
  border-radius: var(--radius-sm);
  font-size: 14px;
  transition: all 0.15s;
  box-sizing: border-box;
}

.form-group input:focus,
.form-group textarea:focus,
.form-group select:focus {
  outline: none;
  border-color: var(--brand-primary);
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
}

.form-group textarea {
  resize: vertical;
  min-height: 80px;
}

.form-group select {
  cursor: pointer;
  background: var(--bg-card);
}

.form-group .school-info {
  padding: 12px 14px;
  background: #eff6ff;
  border: 2px solid var(--brand-primary-light);
  border-radius: var(--radius-sm);
  font-size: 14px;
  color: var(--brand-primary);
  font-weight: 600;
}

.form-actions {
  display: flex;
  gap: 12px;
  margin-top: 20px;
}

.btn-submit {
  padding: 12px 32px;
  background: var(--brand-primary);
  border: none;
  border-radius: var(--radius-sm);
  font-size: 14px;
  font-weight: 600;
  color: #fff;
  cursor: pointer;
  transition: opacity 0.15s;
}

.btn-submit:hover {
  opacity: 0.9;
}

.btn-reset {
  padding: 12px 32px;
  background: var(--bg-section);
  border: 2px solid var(--border-color);
  border-radius: var(--radius-sm);
  font-size: 14px;
  font-weight: 600;
  color: var(--text-secondary);
  cursor: pointer;
}

.btn-reset:hover {
  background: var(--border-light);
}

.empty-list {
  text-align: center;
  padding: 48px 20px;
  color: var(--text-muted);
}

.empty-icon {
  font-size: 48px;
  margin-bottom: 12px;
}

.org-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-height: 400px;
  overflow-y: auto;
}

.org-list-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  background: var(--bg-section);
  border-radius: var(--radius-md);
  transition: all 0.15s;
}

.org-list-item:hover {
  background: #eff6ff;
  transform: translateX(4px);
}

.org-list-info {
  flex: 1;
  min-width: 0;
}

.org-list-name {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 4px;
}

.org-list-code {
  font-size: 13px;
  color: var(--text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.org-list-actions {
  display: flex;
  gap: 8px;
  margin-left: 12px;
}

.action-btn {
  padding: 8px 16px;
  border: none;
  border-radius: var(--radius-sm);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: opacity 0.15s;
}

.action-btn.edit {
  background: var(--brand-primary);
  color: #fff;
}

.action-btn.edit:hover {
  opacity: 0.9;
}

.action-btn.delete {
  background: var(--bg-card);
  color: var(--danger);
  border: 2px solid #fee2e2;
}

.action-btn.delete:hover {
  background: #fee2e2;
}

@media (max-width: 768px) {
  .org-content {
    grid-template-columns: 1fr;
  }
}
</style>