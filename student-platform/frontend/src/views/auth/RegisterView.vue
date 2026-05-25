<template>
  <div class="reg-page">
    <div class="reg-container">
      <div class="brand-panel">
        <div class="brand-content">
          <div class="brand-logo">
            <svg width="36" height="36" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect width="36" height="36" rx="8" fill="#3b82f6"/>
              <path d="M9 21h18v2.5H9zM9 25h18v2H9z" fill="white" fill-opacity="0.9"/>
              <text x="18" y="17" text-anchor="middle" fill="white" font-size="12" font-weight="700" font-family="Inter,sans-serif">云</text>
            </svg>
            <span class="brand-name">云学平台</span>
          </div>

          <h1 class="brand-title">加入我们<br/>开启学习之旅</h1>
          <p class="brand-desc">注册后即可使用考勤打卡、在线学习、作业提交等全部功能</p>

          <div class="feature-grid">
            <div class="feature-item" v-for="f in features" :key="f.text">
              <div class="feature-dot"></div>
              <span>{{ f.text }}</span>
            </div>
          </div>
        </div>

        <div class="brand-footer">
          <span>© 2026 云学平台</span>
        </div>
      </div>

      <div class="form-panel">
        <div class="form-card">
          <div class="form-header">
            <h2>创建账号</h2>
            <p>注册后默认为学生身份，老师权限由管理员分配</p>
          </div>

          <el-form ref="formRef" :model="form" :rules="rules" label-position="top">
            <el-row :gutter="14">
              <el-col :span="12">
                <el-form-item label="真实姓名" prop="real_name">
                  <el-input v-model="form.real_name" placeholder="请输入真实姓名" clearable />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="学号" prop="username">
                  <el-input v-model="form.username" placeholder="请输入学号" clearable />
                </el-form-item>
              </el-col>
            </el-row>

            <el-form-item label="手机号码" prop="phone">
              <el-input v-model="form.phone" placeholder="请输入手机号码" clearable maxlength="11" />
            </el-form-item>

            <el-row :gutter="14">
              <el-col :span="12">
                <el-form-item label="所属学校" prop="school_id">
                  <el-select
                    v-model="form.school_id"
                    placeholder="选择学校"
                    filterable
                    style="width:100%"
                    @change="onSchoolChange"
                    @visible-change="(v: boolean) => v && fetchSchools()"
                  >
                    <el-option v-for="s in schools" :key="s.id" :label="s.name" :value="s.id" />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="所属院系" prop="department_id">
                  <el-select
                    v-model="form.department_id"
                    placeholder="选择院系"
                    filterable
                    :disabled="!form.school_id"
                    style="width:100%"
                    @change="onDepartmentChange"
                  >
                    <el-option v-for="d in departments" :key="d.id" :label="d.name" :value="d.id" />
                  </el-select>
                </el-form-item>
              </el-col>
            </el-row>

            <el-form-item label="学习方向" prop="direction">
              <div class="direction-group">
                <div
                  v-for="d in directions"
                  :key="d.value"
                  class="direction-card"
                  :class="{ selected: form.direction === d.value, disabled: !form.department_id }"
                  @click="form.department_id && (form.direction = d.value)"
                >
                  <span class="direction-emoji">{{ d.emoji }}</span>
                  <span class="direction-label">{{ d.label }}</span>
                </div>
                <div v-if="!form.department_id" class="direction-placeholder">
                  <span>请先选择学校和院系</span>
                </div>
              </div>
            </el-form-item>

            <el-row :gutter="14">
              <el-col :span="12">
                <el-form-item label="密码" prop="password">
                  <el-input v-model="form.password" type="password" placeholder="至少6位" show-password />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="确认密码" prop="confirmPassword">
                  <el-input v-model="form.confirmPassword" type="password" placeholder="再次输入密码" show-password @keyup.enter="handleRegister" />
                </el-form-item>
              </el-col>
            </el-row>

            <el-button class="register-btn" :loading="loading" @click="handleRegister">
              {{ loading ? '注册中...' : '注 册' }}
            </el-button>
          </el-form>

          <div class="form-footer">
            <span>已有账号？</span>
            <router-link to="/login" class="login-link">立即登录</router-link>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { authApi, schoolApi, learningApi } from '@/api'

const router = useRouter()
const formRef = ref()
const loading = ref(false)
const schools = ref<any[]>([])
const departments = ref<any[]>([])
const directions = ref<{ value: string; emoji: string; label: string }[]>([])

const features = [
  { text: '智能考勤与请假管理' },
  { text: '多专区在线学习中心' },
  { text: '作业提交与在线测验' },
  { text: '数据驱动的决策支持' },
]

function slugToEmoji(slug: string): string {
  const map: Record<string, string> = {
    'cost-estimation': '🏗️',
    'bim': '🏢',
    'ai-development': '🤖',
  }
  return map[slug] || '📚'
}

const form = reactive({
  real_name: '',
  username: '',
  phone: '',
  school_id: null as number | null,
  department_id: null as number | null,
  direction: '' as string,
  password: '',
  confirmPassword: '',
})

const validateConfirmPassword = (rule: any, value: string, callback: any) => {
  if (value !== form.password) callback(new Error('两次输入的密码不一致'))
  else callback()
}

const validatePhone = (rule: any, value: string, callback: any) => {
  if (!value) { callback(); return }
  if (!/^1[3-9]\d{9}$/.test(value)) callback(new Error('手机号格式不正确'))
  else callback()
}

const rules = {
  real_name:       [{ required: true, message: '请输入真实姓名', trigger: 'blur' }],
  username:        [
    { required: true, message: '请输入学号', trigger: 'blur' },
    { min: 3, max: 50, message: '学号长度需在3-50字符之间', trigger: 'blur' },
  ],
  phone:           [{ validator: validatePhone, trigger: 'blur' }],
  school_id:       [{ required: true, message: '请选择学校', trigger: 'change' }],
  department_id:   [{ required: true, message: '请选择院系', trigger: 'change' }],
  direction:       [{ required: true, message: '请选择学习方向', trigger: 'change' }],
  password:        [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度不能少于6位', trigger: 'blur' },
  ],
  confirmPassword: [
    { required: true, message: '请确认密码', trigger: 'blur' },
    { validator: validateConfirmPassword, trigger: 'blur' },
  ],
}

async function fetchSchools() {
  try {
    const res: any = await schoolApi.getSchools()
    schools.value = res.data || []
  } catch {}
}

async function fetchDirections() {
  try {
    const res: any = await learningApi.getZonesPublic()
    directions.value = (res.data || []).map((z: any) => ({
      value: z.slug,
      emoji: slugToEmoji(z.slug),
      label: z.name,
    }))
  } catch {}
}

async function onSchoolChange(schoolId: number | null) {
  form.department_id = null
  form.direction = ''
  departments.value = []
  directions.value = []
  if (schoolId) {
    try {
      const res: any = await schoolApi.getDepartments(schoolId)
      departments.value = res.data || []
    } catch {}
  }
}

async function onDepartmentChange(departmentId: number | null) {
  form.direction = ''
  directions.value = []
  if (departmentId && form.school_id) {
    try {
      const res: any = await learningApi.getZonesPublic(departmentId)
      if (res.data && res.data.length > 0) {
        directions.value = res.data.map((z: any) => ({
          value: z.slug,
          emoji: slugToEmoji(z.slug),
          label: z.name,
        }))
      } else {
        directions.value = [
          { value: 'cost-estimation', emoji: '🏗️', label: '工程造价' },
          { value: 'bim', emoji: '🏢', label: 'BIM' },
          { value: 'ai-development', emoji: '🤖', label: 'AI开发' },
        ]
      }
    } catch {
      directions.value = [
        { value: 'cost-estimation', emoji: '🏗️', label: '工程造价' },
        { value: 'bim', emoji: '🏢', label: 'BIM' },
        { value: 'ai-development', emoji: '🤖', label: 'AI开发' },
      ]
    }
  }
}

async function handleRegister() {
  try { await formRef.value?.validate() } catch { return }
  loading.value = true
  try {
    await authApi.register({
      username:      form.username,
      password:      form.password,
      real_name:     form.real_name,
      phone:         form.phone || undefined,
      school_id:     form.school_id,
      department_id: form.department_id,
      direction:     form.direction || undefined,
    })
    
    if (form.direction) {
      try {
        const loginRes = await authApi.login({
          username: form.username,
          password: form.password
        })
        const zonesRes = await learningApi.getZones()
        const zones = zonesRes.data || []
        const targetZone = zones.find((z: any) => z.slug === form.direction)
        if (targetZone) {
          await learningApi.toggleZone(targetZone.id)
        }
      } catch {} // 静默忽略自动加入学习专区失败的情况
    }
    
    ElMessage.success('注册成功，请登录')
    router.push('/login')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchSchools()
})
</script>

<style scoped>
.reg-page {
  min-height: 100vh;
  background: #f0f2f5;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32px 20px;
}

.reg-container {
  display: flex;
  width: 920px;
  min-height: 540px;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 20px 60px rgba(0,0,0,0.08), 0 0 0 1px rgba(0,0,0,0.04);
}

.brand-panel {
  flex: 1;
  background: linear-gradient(135deg, #e0f2fe, #dbeafe);
  padding: 48px 40px;
  display: flex;
  flex-direction: column;
  position: relative;
}

.brand-content { flex: 1; }

.brand-logo {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 48px;
}

.brand-name {
  font-size: 16px;
  font-weight: 600;
  color: #1e40af;
  letter-spacing: 0.5px;
}

.brand-title {
  font-size: 36px;
  font-weight: 800;
  color: #1e293b;
  line-height: 1.25;
  margin-bottom: 16px;
  letter-spacing: -0.5px;
}

.brand-desc {
  font-size: 14px;
  color: #64748b;
  line-height: 1.7;
  margin-bottom: 36px;
}

.feature-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.feature-item {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #475569;
  font-size: 13px;
  font-weight: 500;
}

.feature-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #3b82f6;
  flex-shrink: 0;
}

.brand-footer {
  padding-top: 24px;
  border-top: 1px solid rgba(255,255,255,0.06);
  font-size: 12px;
  color: #475569;
}

.form-panel {
  width: 480px;
  background: #ffffff;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 36px 32px;
  overflow-y: auto;
  max-height: 90vh;
}

.form-card { width: 100%; }

.form-header {
  margin-bottom: 24px;
}

.form-header h2 {
  font-size: 24px;
  font-weight: 700;
  color: #0f172a;
  margin-bottom: 6px;
  letter-spacing: -0.3px;
}

.form-header p {
  font-size: 13px;
  color: #6b7280;
}

:deep(.el-form-item__label) {
  color: #374151 !important;
  font-size: 13px !important;
  font-weight: 500 !important;
  margin-bottom: 4px !important;
}

:deep(.el-form-item) {
  margin-bottom: 14px !important;
}

:deep(.el-input__wrapper) {
  height: 40px;
  border-radius: 6px !important;
  box-shadow: 0 0 0 1px #d1d5db inset !important;
  padding: 0 12px;
}

:deep(.el-input__wrapper:hover) {
  box-shadow: 0 0 0 1px #9ca3af inset !important;
}

:deep(.el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 1px #1d4ed8 inset !important;
}

:deep(.el-input__inner) {
  font-size: 13px;
}

:deep(.el-input__prefix .el-icon) {
  color: #9ca3af;
}

:deep(.el-select .el-select__wrapper) {
  height: 40px;
  border-radius: 6px !important;
  box-shadow: 0 0 0 1px #d1d5db inset !important;
}

:deep(.el-select .el-select__wrapper:hover) {
  box-shadow: 0 0 0 1px #9ca3af inset !important;
}

:deep(.el-select .el-select__wrapper.is-focused) {
  box-shadow: 0 0 0 1px #1d4ed8 inset !important;
}

.direction-group {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  width: 100%;
}

.direction-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 12px 6px;
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.15s;
}

.direction-card:hover { border-color: #1d4ed8; background: #eff6ff; }

.direction-card.selected {
  border-color: #1d4ed8;
  background: #eff6ff;
  box-shadow: 0 0 0 2px rgba(29,78,216,0.15);
}

.direction-emoji { font-size: 22px; }
.direction-label { font-size: 12px; font-weight: 500; color: #6b7280; }
.direction-card.selected .direction-label { color: #1d4ed8; }

.direction-placeholder {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32px 16px;
  background: #f9fafb;
  border: 1px dashed #d1d5db;
  border-radius: 8px;
  color: #9ca3af;
  font-size: 13px;
}

.direction-card.disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.register-btn {
  width: 100%;
  height: 44px;
  font-size: 15px !important;
  font-weight: 600 !important;
  border-radius: 8px !important;
  margin-top: 4px;
  letter-spacing: 1px;
}

.form-footer {
  text-align: center;
  margin-top: 16px;
  font-size: 13px;
  color: #9ca3af;
}

.login-link {
  color: #1d4ed8;
  text-decoration: none;
  font-weight: 500;
  margin-left: 4px;
  transition: color 0.15s;
}

.login-link:hover {
  color: #3b82f6;
}

@media (max-width: 768px) {
  .reg-container {
    width: 95vw;
    flex-direction: column;
  }
  .brand-panel {
    padding: 32px 24px;
  }
  .brand-title {
    font-size: 28px;
  }
  .feature-grid {
    grid-template-columns: 1fr;
  }
  .form-panel {
    width: 100%;
    padding: 32px 24px;
  }
}
</style>
