<template>
  <div class="login-page">
    <div class="login-container">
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

          <h1 class="brand-title">智慧校园<br/>管理平台</h1>
          <p class="brand-desc">一体化学生管理解决方案，覆盖考勤、学习、考试、决策全流程</p>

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
            <h2>登录</h2>
            <p>请输入您的账号信息</p>
          </div>

          <el-form ref="formRef" :model="form" :rules="rules" size="large">
            <el-form-item prop="username">
              <el-input
                v-model="form.username"
                placeholder="用户名 / 学号"
                prefix-icon="User"
                clearable
                @keyup.enter="handleLogin"
              />
            </el-form-item>

            <el-form-item prop="password">
              <el-input
                v-model="form.password"
                type="password"
                placeholder="请输入密码"
                prefix-icon="Lock"
                show-password
                @keyup.enter="handleLogin"
              />
            </el-form-item>

            <el-button
              type="primary"
              class="login-btn"
              :loading="loading"
              @click="handleLogin"
            >
              {{ loading ? '登录中...' : '登 录' }}
            </el-button>
          </el-form>

          <div class="form-footer">
            <span>还没有账号？</span>
            <router-link to="/register" class="register-link">立即注册</router-link>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { authApi } from '@/api'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()
const formRef = ref()
const loading = ref(false)
const form = reactive({ username: '', password: '' })

const features = [
  { text: '智能考勤与请假管理' },
  { text: '多专区在线学习中心' },
  { text: '作业提交与在线测验' },
  { text: '数据驱动的决策支持' },
]

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
}

async function handleLogin() {
  try { await formRef.value?.validate() } catch { return }
  loading.value = true
  try {
    const res: any = await authApi.login(form)
    authStore.setAuth(res.data.token, res.data.user)
    try {
      const profileRes: any = await authApi.getProfile()
      authStore.setAuth(res.data.token, {
        ...res.data.user,
        direction: profileRes.data?.direction || null,
        school_name: profileRes.data?.school_name || null,
        department_name: profileRes.data?.department_name || null,
        gender: profileRes.data?.gender || null,
        phone: profileRes.data?.phone || null,
      })
    } catch {}
    ElMessage.success('登录成功')
    await router.push('/dashboard')
  } catch (e: any) {
    ElMessage.error(e?.response?.data?.message || '登录失败，请重试')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  background: #f0f2f5;
  display: flex;
  align-items: center;
  justify-content: center;
}

.login-container {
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
  width: 400px;
  background: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 48px 40px;
}

.form-card { width: 100%; }

.form-header {
  margin-bottom: 32px;
}

.form-header h2 {
  font-size: 24px;
  font-weight: 700;
  color: #0f172a;
  margin-bottom: 6px;
  letter-spacing: -0.3px;
}

.form-header p {
  font-size: 14px;
  color: #6b7280;
}

:deep(.el-form-item) {
  margin-bottom: 20px;
}

:deep(.el-input__wrapper) {
  height: 44px;
  border-radius: 8px !important;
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
  font-size: 14px;
}

:deep(.el-input__prefix .el-icon) {
  color: #9ca3af;
}

.login-btn {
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
  margin-top: 24px;
  font-size: 13px;
  color: #9ca3af;
}

.register-link {
  color: #1d4ed8;
  text-decoration: none;
  font-weight: 500;
  margin-left: 4px;
  transition: color 0.15s;
}

.register-link:hover {
  color: #3b82f6;
}

@media (max-width: 768px) {
  .login-container {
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
