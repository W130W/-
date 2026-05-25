<template>
  <div class="page-container">
    <h2 class="page-title">🏫 学校管理</h2>

    <el-row :gutter="20">
      <el-col :xs="24" :sm="10">
        <div class="section-card">
          <div class="section-title-row">
            <h3 class="section-title">学校列表</h3>
            <el-button type="primary" size="small" @click="showAddSchoolDialog = true">＋ 添加</el-button>
          </div>
          <el-empty v-if="!schools.length" description="暂无学校" :image-size="50" />
          <div
            v-for="s in schools" :key="s.id"
            class="school-item" :class="{ active: selectedSchool?.id === s.id }"
            @click="selectSchool(s)"
          >
            <div class="school-item-main">
              <span class="school-item-name">🏛️ {{ s.name }}</span>
              <span v-if="s.code" class="school-item-code">{{ s.code }}</span>
            </div>
            <div class="school-item-stats">
              <span>学生 {{ s.student_count || 0 }}</span>
              <span>老师 {{ s.teacher_count || 0 }}</span>
            </div>
            <div class="school-item-actions" @click.stop>
              <el-button size="small" text type="danger" @click="handleDeleteSchool(s)">删除</el-button>
            </div>
          </div>
        </div>
      </el-col>

      <el-col :xs="24" :sm="14">
        <div class="section-card">
          <div class="section-title-row">
            <h3 class="section-title">
              {{ selectedSchool ? `${selectedSchool.name} · 院系管理` : '院系管理' }}
            </h3>
            <el-button
              v-if="selectedSchool"
              type="primary" size="small"
              @click="showAddDeptDialog = true"
            >＋ 添加院系</el-button>
          </div>
          <el-empty v-if="!selectedSchool" description="请先点击左侧选择学校" :image-size="50" />
          <el-empty v-else-if="!selectedDepts.length" description="暂无院系" :image-size="50" />
          <div v-else class="dept-list">
            <div
              v-for="d in selectedDepts" :key="d.id"
              class="dept-item" :class="{ active: selectedDept?.id === d.id }"
              @click="selectDept(d)"
            >
              <div class="dept-item-main">
                <span class="dept-item-name">📂 {{ d.name }}</span>
              </div>
              <div class="dept-item-stats">
                <span>学生 {{ d.student_count || 0 }}</span>
                <span>老师 {{ d.teacher_count || 0 }}</span>
              </div>
              <div class="dept-item-actions" @click.stop>
                <el-button size="small" text type="danger" @click="handleDeleteDept(d)">删除</el-button>
              </div>
            </div>
          </div>
        </div>

        <div v-if="selectedDept" class="section-card" style="margin-top: 20px;">
          <div class="section-title-row">
            <h3 class="section-title">
              {{ selectedDept.name }} · 方向管理
            </h3>
            <el-button
              type="primary" size="small"
              @click="showAddZoneDialog = true"
            >＋ 添加方向</el-button>
          </div>
          <el-empty v-if="!deptZones.length" description="暂无方向" :image-size="50" />
          <el-table v-else :data="deptZones" stripe size="small">
            <el-table-column label="方向名称" min-width="120">
              <template #default="{ row }">
                <span style="font-weight:600">{{ row.name }}</span>
              </template>
            </el-table-column>
            <el-table-column label="人数" width="100" align="center">
              <template #default="{ row }">
                <span style="font-weight:600;color:#6366f1">{{ row.student_count || 0 }}</span>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="80" align="center">
              <template #default="{ row }">
                <el-button size="small" text type="danger" @click="handleDeleteZone(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </el-col>
    </el-row>

    <el-dialog v-model="showAddZoneDialog" title="添加学习方向" width="420px">
      <el-form :model="zoneForm" label-width="90px">
        <el-form-item label="方向名称" required>
          <el-input v-model="zoneForm.name" placeholder="例如：工程造价" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showAddZoneDialog = false">取消</el-button>
        <el-button type="primary" :loading="zoneSubmitting" @click="handleAddZone">确认添加</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="showAddSchoolDialog" title="添加学校" width="400px">
      <el-form :model="schoolForm" label-width="80px">
        <el-form-item label="学校名称" required>
          <el-input v-model="schoolForm.name" placeholder="例如：清华大学" />
        </el-form-item>
        <el-form-item label="学校代码">
          <el-input v-model="schoolForm.code" placeholder="例如：THU（可选）" />
        </el-form-item>
        <el-form-item label="简介">
          <el-input v-model="schoolForm.description" type="textarea" :rows="2" placeholder="可选" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showAddSchoolDialog = false">取消</el-button>
        <el-button type="primary" :loading="schoolSubmitting" @click="handleAddSchool">确认添加</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="showAddDeptDialog" :title="`添加院系 · ${selectedSchool?.name}`" width="400px">
      <el-form :model="deptForm" label-width="80px">
        <el-form-item label="院系名称" required>
          <el-input v-model="deptForm.name" placeholder="例如：计算机科学与技术系" />
        </el-form-item>
        <el-form-item label="简介">
          <el-input v-model="deptForm.description" type="textarea" :rows="2" placeholder="可选" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showAddDeptDialog = false">取消</el-button>
        <el-button type="primary" :loading="deptSubmitting" @click="handleAddDept">确认添加</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { schoolApi, learningApi } from '@/api'

const schools = ref<any[]>([])
const selectedSchool = ref<any>(null)
const selectedDepts = ref<any[]>([])
const selectedDept = ref<any>(null)
const deptZones = ref<any[]>([])
const showAddSchoolDialog = ref(false)
const showAddDeptDialog = ref(false)
const schoolSubmitting = ref(false)
const deptSubmitting = ref(false)
const schoolForm = ref({ name: '', code: '', description: '' })
const deptForm = ref({ name: '', description: '' })

const showAddZoneDialog = ref(false)
const zoneSubmitting = ref(false)
const zoneForm = ref({ name: '', slug: '', description: '' })

async function fetchSchools() {
  try {
    const res: any = await schoolApi.getSchoolsWithStats()
    schools.value = res.data || []
    if (selectedSchool.value) {
      const updated = schools.value.find((s: any) => s.id === selectedSchool.value.id)
      if (updated) { selectedSchool.value = updated; selectedDepts.value = updated.departments || [] }
    }
    if (selectedDept.value) {
      const updatedDept = selectedDepts.value.find((d: any) => d.id === selectedDept.value.id)
      if (updatedDept) selectedDept.value = updatedDept
    }
  } catch {}
}

function selectSchool(s: any) {
  selectedSchool.value = s
  selectedDepts.value = s.departments || []
  selectedDept.value = null
  deptZones.value = []
}

async function selectDept(d: any) {
  selectedDept.value = d
  deptZones.value = []
  try {
    const zonesRes: any = await learningApi.getZones({ department_id: d.id })
    deptZones.value = zonesRes.data || []
  } catch {}
}

async function handleAddSchool() {
  if (!schoolForm.value.name.trim()) { ElMessage.warning('请输入学校名称'); return }
  schoolSubmitting.value = true
  try {
    await schoolApi.createSchool(schoolForm.value)
    ElMessage.success('学校添加成功')
    showAddSchoolDialog.value = false
    schoolForm.value = { name: '', code: '', description: '' }
    fetchSchools()
  } finally { schoolSubmitting.value = false }
}

async function handleDeleteSchool(s: any) {
  await ElMessageBox.confirm(`确定删除「${s.name}」吗？该学校下有用户时无法删除。`, '提示', { type: 'warning' })
  try {
    await schoolApi.deleteSchool(s.id)
    ElMessage.success('删除成功')
    if (selectedSchool.value?.id === s.id) { selectedSchool.value = null; selectedDepts.value = [] }
    fetchSchools()
  } catch (e: any) {
    ElMessage.error(e?.response?.data?.message || '删除失败')
  }
}

async function handleAddDept() {
  if (!deptForm.value.name.trim()) { ElMessage.warning('请输入院系名称'); return }
  deptSubmitting.value = true
  try {
    await schoolApi.createDepartment({ school_id: selectedSchool.value.id, ...deptForm.value })
    ElMessage.success('院系添加成功')
    showAddDeptDialog.value = false
    deptForm.value = { name: '', description: '' }
    fetchSchools()
  } finally { deptSubmitting.value = false }
}

async function handleDeleteDept(d: any) {
  await ElMessageBox.confirm(`确定删除院系「${d.name}」吗？该院系下有用户时无法删除。`, '提示', { type: 'warning' })
  try {
    await schoolApi.deleteDepartment(d.id)
    ElMessage.success('删除成功')
    fetchSchools()
  } catch (e: any) {
    ElMessage.error(e?.response?.data?.message || '删除失败')
  }
}

async function handleAddZone() {
  if (!zoneForm.value.name.trim()) {
    ElMessage.warning('方向名称不能为空'); return
  }
  const name = zoneForm.value.name.trim()
  const hasChinese = /[\u4e00-\u9fa5]/.test(name)
  let slug: string
  if (hasChinese) {
    const englishPart = name.replace(/[^a-zA-Z0-9]/g, '').toLowerCase().substring(0, 30)
    slug = englishPart || 'dir-' + Date.now()
  } else {
    slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/^-+|-+$/g, '').substring(0, 50) || 'dir-' + Date.now()
  }
  zoneSubmitting.value = true
  try {
    await learningApi.createZone({ 
      name: name, 
      slug,
      department_id: selectedDept.value.id
    })
    ElMessage.success('方向添加成功')
    showAddZoneDialog.value = false
    zoneForm.value = { name: '', slug: '', description: '' }
    if (selectedDept.value) selectDept(selectedDept.value)
  } catch (e: any) {
    ElMessage.error(e?.response?.data?.message || '添加失败')
  } finally { zoneSubmitting.value = false }
}

async function handleDeleteZone(zone: any) {
  await ElMessageBox.confirm(
    `确定删除方向「${zone.name}」吗？该方向下有学习资料时无法删除。`,
    '提示', { type: 'warning' }
  )
  try {
    await learningApi.deleteZone(zone.id)
    ElMessage.success('删除成功')
    if (selectedDept.value) selectDept(selectedDept.value)
  } catch (e: any) {
    ElMessage.error(e?.response?.data?.message || '删除失败')
  }
}

onMounted(() => {
  fetchSchools()
})
</script>

<style scoped>
.page-container { width: 100%; }
.page-title { font-size: 20px; font-weight: 700; color: var(--text-primary); margin-bottom: 20px; }

.section-card {
  background: var(--bg-card);
  border-radius: var(--radius-md);
  padding: 20px 24px;
  border: 1px solid var(--border-color);
}

.section-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.section-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 0;
  padding-left: 10px;
  border-left: 3px solid var(--brand-primary);
}

.school-item {
  padding: 12px 14px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-color);
  margin-bottom: 8px;
  cursor: pointer;
  transition: all 0.15s;
}
.school-item:hover { border-color: var(--brand-primary); background: #eff6ff; }
.school-item.active { border-color: var(--brand-primary); background: #eff6ff; }
.school-item-main { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
.school-item-name { font-size: 14px; font-weight: 600; color: var(--text-primary); }
.school-item-code {
  font-size: 11px; color: var(--brand-primary);
  background: #eff6ff; padding: 1px 7px; border-radius: 10px;
}
.school-item-stats { font-size: 12px; color: var(--text-muted); display: flex; gap: 12px; }
.school-item-actions { margin-top: 6px; }

.dept-item {
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-color);
  margin-bottom: 8px;
  cursor: pointer;
  transition: all 0.15s;
}
.dept-item:hover { border-color: var(--success); background: #f0fdf4; }
.dept-item.active { border-color: var(--success); background: #ecfdf5; }
.dept-item-main { margin-bottom: 3px; }
.dept-item-name { font-size: 13px; font-weight: 600; color: var(--text-primary); }
.dept-item-stats { font-size: 12px; color: var(--text-muted); display: flex; gap: 10px; }
.dept-item-actions { margin-top: 4px; }
</style>
