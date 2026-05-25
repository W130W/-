<template>
  <div class="page-container">

    <!-- 顶部用户卡片 -->
    <div class="profile-hero" :style="{ background: roleGradient }">
      <div class="hero-deco1"></div>
      <div class="hero-deco2"></div>
      <div class="hero-avatar">{{ authStore.user?.real_name?.charAt(0) }}</div>
      <div class="hero-info">
        <div class="hero-name">{{ authStore.user?.real_name }}</div>
        <div class="hero-username">@{{ authStore.user?.username }}</div>
        <div class="hero-role">{{ roleIcon }} {{ roleLabel }}</div>
      </div>
    </div>

    <!-- 学生端：单栏布局 -->
    <template v-if="authStore.isStudent">
      <div class="student-layout">
        <div class="section-card stu-org-card">
          <div class="section-title">所属信息</div>
          <div class="stu-org-grid">
            <div class="stu-org-item">
              <div class="stu-org-icon icon-school">🏫</div>
              <div class="stu-org-text">
                <div class="stu-org-label">学校</div>
                <div class="stu-org-value">{{ authStore.user?.school_name || '未设置' }}</div>
              </div>
            </div>
            <div class="stu-org-item">
              <div class="stu-org-icon icon-dept">🏛️</div>
              <div class="stu-org-text">
                <div class="stu-org-label">院系</div>
                <div class="stu-org-value">{{ authStore.user?.department_name || '未设置' }}</div>
              </div>
            </div>
            <div class="stu-org-item">
              <div class="stu-org-icon icon-dir">🧭</div>
              <div class="stu-org-text">
                <div class="stu-org-label">方向</div>
                <div class="stu-org-value">{{ authStore.user?.direction || '未设置' }}</div>
              </div>
            </div>
          </div>
        </div>

        <div class="stu-cols">
          <div class="section-card">
            <div class="section-title">基本信息</div>
            <el-form ref="studentProfileFormRef" :model="profileForm" :rules="profileRules" label-width="80px">
              <el-form-item label="用户名">
                <el-input :value="authStore.user?.username" disabled />
              </el-form-item>
              <el-form-item label="真实姓名" prop="real_name">
                <el-input v-model="profileForm.real_name" placeholder="请输入真实姓名" />
              </el-form-item>
              <el-form-item label="性别" v-if="!authStore.isAdmin">
                <el-select v-model="profileForm.gender" placeholder="请选择性别" style="width: 100%" :disabled="!!profileForm.gender">
                  <el-option label="男" value="male" />
                  <el-option label="女" value="female" />
                </el-select>
                <span v-if="profileForm.gender" class="field-hint">性别填写后不可修改，如需修改请联系管理员</span>
              </el-form-item>
              <el-form-item label="联系方式">
                <el-input v-model="profileForm.phone" placeholder="请输入手机号" />
              </el-form-item>
              <el-form-item>
                <button class="save-btn" :class="{ loading: savingProfile }" @click="handleSaveProfile(studentProfileFormRef)">
                  {{ savingProfile ? '保存中...' : '保存修改' }}
                </button>
              </el-form-item>
            </el-form>
          </div>

          <div class="section-card">
            <div class="section-title">修改密码</div>
            <el-form ref="pwdFormRef" :model="pwdForm" :rules="pwdRules" label-width="90px">
              <el-form-item label="当前密码" prop="old_password">
                <el-input v-model="pwdForm.old_password" type="password" show-password placeholder="请输入当前密码" />
              </el-form-item>
              <el-form-item label="新密码" prop="new_password">
                <el-input v-model="pwdForm.new_password" type="password" show-password placeholder="至少6位" />
              </el-form-item>
              <el-form-item label="确认新密码" prop="confirm_password">
                <el-input v-model="pwdForm.confirm_password" type="password" show-password placeholder="再次输入新密码" />
              </el-form-item>
              <el-form-item>
                <button class="save-btn warn-btn" :class="{ loading: savingPwd }" @click="handleChangePassword">
                  {{ savingPwd ? '修改中...' : '修改密码' }}
                </button>
              </el-form-item>
            </el-form>
          </div>
        </div>
      </div>
    </template>

    <!-- 老师/管理员：两栏布局 -->
    <template v-else>
      <div class="profile-grid">
        <div class="left-col">
          <div class="section-card">
            <div class="section-title">基本信息</div>
            <el-form ref="staffProfileFormRef" :model="profileForm" :rules="profileRules" label-width="80px">
              <el-form-item label="用户名">
                <el-input :value="authStore.user?.username" disabled />
              </el-form-item>
              <el-form-item label="真实姓名" prop="real_name">
                <el-input v-model="profileForm.real_name" placeholder="请输入真实姓名" />
              </el-form-item>
              <el-form-item label="性别" v-if="!authStore.isAdmin">
                <el-select v-model="profileForm.gender" placeholder="请选择性别" style="width: 100%" :disabled="!!profileForm.gender">
                  <el-option label="男" value="male" />
                  <el-option label="女" value="female" />
                </el-select>
                <span v-if="profileForm.gender" class="field-hint">性别填写后不可修改，如需修改请联系管理员</span>
              </el-form-item>
              <el-form-item label="联系方式">
                <el-input v-model="profileForm.phone" placeholder="请输入手机号" />
              </el-form-item>
              <el-form-item>
                <button class="save-btn" :class="{ loading: savingProfile }" @click="handleSaveProfile(staffProfileFormRef)">
                  {{ savingProfile ? '保存中...' : '保存修改' }}
                </button>
              </el-form-item>
            </el-form>
          </div>

          <div class="section-card" style="margin-top: 16px;">
            <div class="section-title">修改密码</div>
            <el-form ref="pwdFormRef" :model="pwdForm" :rules="pwdRules" label-width="90px">
              <el-form-item label="当前密码" prop="old_password">
                <el-input v-model="pwdForm.old_password" type="password" show-password placeholder="请输入当前密码" />
              </el-form-item>
              <el-form-item label="新密码" prop="new_password">
                <el-input v-model="pwdForm.new_password" type="password" show-password placeholder="至少6位" />
              </el-form-item>
              <el-form-item label="确认新密码" prop="confirm_password">
                <el-input v-model="pwdForm.confirm_password" type="password" show-password placeholder="再次输入新密码" />
              </el-form-item>
              <el-form-item>
                <button class="save-btn warn-btn" :class="{ loading: savingPwd }" @click="handleChangePassword">
                  {{ savingPwd ? '修改中...' : '修改密码' }}
                </button>
              </el-form-item>
            </el-form>
          </div>
        </div>

        <div class="right-col">
          <!-- 老师：学校院系方向 -->
          <template v-if="authStore.isTeacher || authStore.isPrincipal || authStore.isDepartmentHead">
            <div class="section-card">
              <div class="section-title">所属信息</div>
              <div class="org-info-list">
                <div class="org-info-item">
                  <div class="org-info-icon">🏫</div>
                  <div class="org-info-content">
                    <div class="org-info-label">学校</div>
                    <div class="org-info-value">{{ authStore.user?.school_name || '未设置' }}</div>
                  </div>
                </div>
                <div class="org-info-item" v-if="!authStore.isPrincipal">
                  <div class="org-info-icon">🏛️</div>
                  <div class="org-info-content">
                    <div class="org-info-label">院系</div>
                    <div class="org-info-value">{{ authStore.user?.department_name || '未设置' }}</div>
                  </div>
                </div>
                <div class="org-info-item" v-if="!authStore.isPrincipal && !authStore.isDepartmentHead">
                  <div class="org-info-icon">🧭</div>
                  <div class="org-info-content">
                    <div class="org-info-label">方向</div>
                    <div class="org-info-value">{{ authStore.user?.direction || '未设置' }}</div>
                  </div>
                </div>
              </div>
            </div>
          </template>

          <template v-if="authStore.isAdmin">
            <div class="section-card">
              <div class="section-title">账号信息</div>
              <div class="admin-meta-grid">
                <div class="admin-meta-item">
                  <span class="admin-meta-label">账号</span>
                  <span class="admin-meta-value">{{ authStore.user?.username }}</span>
                </div>
                <div class="admin-meta-item">
                  <span class="admin-meta-label">注册时间</span>
                  <span class="admin-meta-value">{{ authStore.user?.created_at?.slice(0, 10) || '—' }}</span>
                </div>
                <div class="admin-meta-item">
                  <span class="admin-meta-label">账号状态</span>
                  <span class="admin-meta-status">正常</span>
                </div>
              </div>
            </div>
          </template>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import { profileApi } from '@/api'

const authStore = useAuthStore()
const profileFormRef = ref()
const studentProfileFormRef = ref()
const staffProfileFormRef = ref()
const pwdFormRef = ref()
const savingProfile = ref(false)
const savingPwd = ref(false)

const profileForm = ref({
  real_name: authStore.user?.real_name || '',
  gender: authStore.user?.gender || '',
  phone: authStore.user?.phone || ''
})
const pwdForm = ref({ old_password: '', new_password: '', confirm_password: '' })

const profileRules = { real_name: [{ required: true, message: '姓名不能为空', trigger: 'blur' }] }
const pwdRules = {
  old_password: [{ required: true, message: '请输入当前密码', trigger: 'blur' }],
  new_password: [{ required: true, message: '请输入新密码', trigger: 'blur' }, { min: 6, message: '密码不能少于6位', trigger: 'blur' }],
  confirm_password: [{ required: true, message: '请确认新密码', trigger: 'blur' }, {
    validator: (r: any, v: string, cb: any) => { if (v !== pwdForm.value.new_password) cb(new Error('两次密码不一致')); else cb() }, trigger: 'blur'
  }],
}

const roleLabel = computed(() => ({ student: '学生', teacher: '老师', admin: '管理员', principal: '校长', department_head: '系主任' }[authStore.user?.role || ''] || ''))
const roleIcon = computed(() => ({ student: '🎓', teacher: '👨‍🏫', admin: '👑', principal: '🏫', department_head: '🏛️' }[authStore.user?.role || ''] || '👤'))
const roleGradient = computed(() => ({
  student: 'linear-gradient(135deg, #1e1b4b, #312e81)',
  teacher: 'linear-gradient(135deg, #78350f, #b45309)',
  admin: 'linear-gradient(135deg, #1e1b4b, #4c1d95)',
  principal: 'linear-gradient(135deg, #7f1d1d, #b91c1c)',
  department_head: 'linear-gradient(135deg, #1e3a5f, #2563eb)',
}[authStore.user?.role || ''] || 'linear-gradient(135deg, #1e1b4b, #312e81)'))

async function handleSaveProfile(formRef?: any) {
  const refToUse = formRef || profileFormRef.value
  
  // 检查表单ref是否存在
  if (!refToUse) {
    ElMessage.error('表单初始化失败，请刷新页面重试')
    console.error('[PROFILE SAVE] 表单ref不存在')
    return
  }
  
  try { 
    await refToUse.validate() 
  } catch (e) { 
    ElMessage.warning('请填写必填项（真实姓名为必填）')
    return 
  }
  
  savingProfile.value = true
  try {
    const res = await profileApi.update({
      real_name: profileForm.value.real_name,
      gender: profileForm.value.gender || undefined,
      phone: profileForm.value.phone || undefined
    })
    
    if (res.code === 200) {
      if (authStore.user) authStore.setAuth(authStore.token!, {
        ...authStore.user,
        real_name: profileForm.value.real_name,
        gender: profileForm.value.gender,
        phone: profileForm.value.phone
      })
      ElMessage.success('资料更新成功')
    } else {
      ElMessage.error(res.message || '保存失败')
    }
  } catch (e: any) {
    console.error('[PROFILE SAVE] 错误:', e)
    const errorMsg = e?.response?.data?.message || e?.message || '保存失败，请稍后重试'
    ElMessage.error(errorMsg)
  } finally { 
    savingProfile.value = false 
  }
}

async function handleChangePassword() {
  try { await pwdFormRef.value?.validate() } catch { return }
  savingPwd.value = true
  try {
    await profileApi.changePassword({ old_password: pwdForm.value.old_password, new_password: pwdForm.value.new_password })
    ElMessage.success('密码修改成功，请重新登录')
    pwdForm.value = { old_password: '', new_password: '', confirm_password: '' }
    setTimeout(() => { authStore.logout(); window.location.href = '/login' }, 1500)
  } finally { savingPwd.value = false }
}
</script>

<style scoped>
.page-container { width: 100%; }

.profile-hero {
  border-radius: var(--radius-lg);
  padding: 32px 36px;
  display: flex;
  align-items: center;
  gap: 24px;
  margin-bottom: 20px;
  position: relative;
  overflow: hidden;
  box-shadow: var(--shadow-lg);
}
.hero-deco1 { position: absolute; top: -50px; right: -50px; width: 200px; height: 200px; border-radius: 50%; background: rgba(255,255,255,.06); }
.hero-deco2 { position: absolute; bottom: -30px; left: 20%; width: 120px; height: 120px; border-radius: 50%; background: rgba(255,255,255,.04); }

.hero-avatar {
  width: 72px; height: 72px;
  border-radius: 18px;
  background: rgba(255,255,255,.2);
  display: flex; align-items: center; justify-content: center;
  font-size: 30px; font-weight: 700; color: #fff;
  backdrop-filter: blur(10px);
  border: 2px solid rgba(255,255,255,.3);
  flex-shrink: 0;
  position: relative; z-index: 1;
}
.hero-info { position: relative; z-index: 1; }
.hero-name { font-size: 24px; font-weight: 700; color: #fff; margin-bottom: 4px; }
.hero-username { font-size: 13px; color: rgba(255,255,255,.6); margin-bottom: 8px; }
.hero-role {
  display: inline-block;
  background: rgba(255,255,255,.15);
  color: #fff;
  font-size: 13px; font-weight: 600;
  padding: 4px 14px; border-radius: 20px;
  backdrop-filter: blur(10px);
}

.profile-grid {
  display: grid;
  grid-template-columns: 1fr 1.2fr;
  gap: 16px;
}

.section-card {
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  padding: 20px 24px;
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-sm);
}
.section-title {
  font-size: 14px; font-weight: 700; color: var(--text-primary);
  margin-bottom: 16px;
  padding-left: 10px;
  border-left: 3px solid var(--brand-primary);
}
.section-title-row {
  display: flex; align-items: center; justify-content: space-between;
  margin-bottom: 0;
}

.save-btn {
  background: var(--brand-primary);
  border: none; color: #fff;
  padding: 10px 24px; border-radius: var(--radius-sm);
  font-size: 14px; font-weight: 600;
  cursor: pointer;
  transition: opacity 0.15s;
}
.save-btn:hover { opacity: 0.9; }
.warn-btn { background: var(--accent-amber); }
.warn-btn:hover { opacity: 0.9; }

.zone-stats { display: flex; flex-direction: column; gap: 16px; }
.zone-stat-item {}
.zone-stat-header { display: flex; justify-content: space-between; margin-bottom: 6px; }
.zone-stat-name { font-size: 13px; font-weight: 600; color: var(--text-primary); }
.zone-stat-duration { font-size: 12px; color: var(--text-muted); }
.zone-stat-detail { font-size: 11px; color: var(--text-muted); margin-top: 4px; }

.org-info-list { display: flex; flex-direction: column; gap: 16px; }
.org-info-item { display: flex; align-items: center; gap: 14px; padding: 16px; background: var(--bg-section); border-radius: var(--radius-md); transition: background .15s; }
.org-info-item:hover { background: var(--border-light); }
.org-info-icon { width: 44px; height: 44px; border-radius: var(--radius-md); background: #eef2ff; display: flex; align-items: center; justify-content: center; font-size: 22px; flex-shrink: 0; }
.org-info-content { flex: 1; }
.org-info-label { font-size: 12px; color: var(--text-muted); margin-bottom: 2px; }
.org-info-value { font-size: 15px; font-weight: 600; color: var(--text-primary); }

.admin-info-list { display: flex; flex-direction: column; gap: 12px; }
.admin-info-item { display: flex; align-items: center; gap: 14px; padding: 16px 18px; background: #eff6ff; border-radius: var(--radius-md); border: 1px solid var(--brand-primary-light); transition: all .15s; }
.admin-info-item:hover { transform: translateX(4px); box-shadow: var(--shadow-sm); }
.admin-info-icon { width: 48px; height: 48px; border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; font-size: 24px; flex-shrink: 0; }
.icon-role { background: var(--accent-amber); }
.admin-info-content { flex: 1; }
.admin-info-label { font-size: 12px; color: var(--text-muted); margin-bottom: 2px; }
.admin-info-value { font-size: 15px; font-weight: 700; color: var(--text-primary); }

.admin-meta-grid { display: flex; flex-direction: column; gap: 14px; }
.admin-meta-item { display: flex; align-items: center; justify-content: space-between; padding: 14px 18px; background: var(--bg-section); border-radius: var(--radius-md); transition: background .15s; }
.admin-meta-item:hover { background: var(--border-light); }
.admin-meta-label { font-size: 13px; color: var(--text-muted); }
.admin-meta-value { font-size: 14px; font-weight: 600; color: var(--text-primary); }
.admin-meta-status { font-size: 13px; font-weight: 600; color: var(--success); background: #d1fae5; padding: 3px 12px; border-radius: 20px; }

.student-layout { display: flex; flex-direction: column; gap: 20px; }
.stu-org-card { overflow: hidden; }
.stu-org-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
.stu-org-item { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 24px 16px; background: var(--bg-section); border-radius: var(--radius-lg); border: 1px solid var(--border-color); transition: transform .15s, box-shadow .15s; }
.stu-org-item:hover { transform: translateY(-2px); box-shadow: var(--shadow-md); }
.stu-org-icon { width: 56px; height: 56px; border-radius: var(--radius-lg); display: flex; align-items: center; justify-content: center; font-size: 26px; }
.icon-school { background: #dbeafe; }
.icon-dept { background: #fce7f3; }
.icon-dir { background: #d1fae5; }
.stu-org-text { text-align: center; }
.stu-org-label { font-size: 12px; color: var(--text-muted); margin-bottom: 4px; }
.stu-org-value { font-size: 15px; font-weight: 700; color: var(--text-primary); }
.stu-cols { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }

.field-hint {
  display: block;
  font-size: 12px;
  color: var(--accent-amber);
  margin-top: 6px;
}

@media (max-width: 768px) {
  .profile-grid { grid-template-columns: 1fr; }
  .stu-org-grid { grid-template-columns: 1fr; }
  .stu-cols { grid-template-columns: 1fr; }
}
</style>
