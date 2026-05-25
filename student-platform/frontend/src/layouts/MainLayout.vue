<template>
  <el-container class="layout-container">
    <el-aside :width="isCollapsed ? '64px' : '240px'" class="sidebar">
      <div class="logo" @click="router.push('/dashboard')">
        <div class="logo-icon">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect width="28" height="28" rx="6" fill="#3b82f6"/>
            <path d="M7 16h14v2H7zM7 19h14v1.5H7z" fill="white" fill-opacity="0.9"/>
            <text x="14" y="13" text-anchor="middle" fill="white" font-size="9" font-weight="700" font-family="Inter,sans-serif">云</text>
          </svg>
        </div>
        <transition name="fade">
          <span v-if="!isCollapsed" class="logo-text">云学平台</span>
        </transition>
      </div>

      <div class="nav-section">
        <el-menu
          :default-active="activeMenu"
          :collapse="isCollapsed"
          background-color="transparent"
          text-color="#94a3b8"
          active-text-color="#ffffff"
          router
        >
          <el-menu-item index="/dashboard">
            <el-icon><House /></el-icon>
            <template #title>工作台</template>
          </el-menu-item>

          <el-menu-item v-if="authStore.isStudent || authStore.isTeacher" index="/checkin">
            <el-icon><Clock /></el-icon>
            <template #title>考勤打卡</template>
          </el-menu-item>

          <el-menu-item v-if="authStore.isStudent || authStore.isTeacher" index="/learning">
            <el-icon><Reading /></el-icon>
            <template #title>学习中心</template>
          </el-menu-item>

          <el-menu-item v-if="authStore.isStudent || authStore.isTeacher" index="/assignments">
            <el-icon><Document /></el-icon>
            <template #title>成果提交</template>
          </el-menu-item>

          <el-menu-item v-if="authStore.isStudent || authStore.isTeacher" index="/exams">
            <el-icon><Reading /></el-icon>
            <template #title>测验中心</template>
          </el-menu-item>

          <el-menu-item v-if="authStore.isStudent" index="/leaves">
            <el-icon><Bell /></el-icon>
            <template #title>请假管理</template>
          </el-menu-item>

          <el-menu-item v-if="authStore.isTeacher" index="/leaves">
            <el-icon><Bell /></el-icon>
            <template #title>请假管理</template>
          </el-menu-item>

          <el-menu-item v-if="authStore.isTeacher" index="/leave-approval">
            <el-icon><Check /></el-icon>
            <template #title>审批管理</template>
          </el-menu-item>

          <el-menu-item v-if="authStore.isStudent || authStore.isTeacher" index="/leaderboard">
            <el-icon><DataAnalysis /></el-icon>
            <template #title>排行榜</template>
          </el-menu-item>

          <el-menu-item v-if="authStore.isStudent || authStore.isTeacher" index="/weekly-reports">
            <el-icon><Document /></el-icon>
            <template #title>学习周报</template>
          </el-menu-item>

          <el-menu-item v-if="authStore.isStudent" index="/complaints">
            <el-icon><Message /></el-icon>
            <template #title>意见反馈</template>
          </el-menu-item>

          <el-menu-item v-if="authStore.isStudent || authStore.isTeacher" index="/contact">
            <el-icon><ChatDotRound /></el-icon>
            <template #title>通讯录</template>
          </el-menu-item>

          <template v-if="authStore.isDepartmentHead">
            <div class="nav-divider"></div>
            <div v-if="!isCollapsed" class="nav-group-label">系主任管理</div>
            <el-menu-item index="/dept/notifications" @click="handleMenuClick('/dept/notifications')">
              <el-icon><Bell /></el-icon>
              <template #title>公告通知</template>
            </el-menu-item>
            <el-menu-item index="/dept/students" @click="handleMenuClick('/dept/students')">
              <el-icon><User /></el-icon>
              <template #title>人员管理</template>
            </el-menu-item>
            <el-menu-item index="/dept/teaching" @click="handleMenuClick('/dept/teaching')">
              <el-icon><Calendar /></el-icon>
              <template #title>授课安排</template>
            </el-menu-item>
            <el-menu-item index="/dept/scores" @click="handleMenuClick('/dept/scores')">
              <el-icon><DataAnalysis /></el-icon>
              <template #title>成绩管理</template>
            </el-menu-item>
            <el-menu-item index="/dept/academic-stats" @click="handleMenuClick('/dept/academic-stats')">
              <el-icon><Reading /></el-icon>
              <template #title>学业统计</template>
            </el-menu-item>
          </template>

          <template v-if="authStore.isPrincipal">
            <div class="nav-divider"></div>
            <div v-if="!isCollapsed" class="nav-group-label">校长管理</div>
            <el-menu-item index="/principal/organization">
              <el-icon><OfficeBuilding /></el-icon>
              <template #title>组织架构</template>
            </el-menu-item>
            <el-menu-item index="/principal/complaints">
              <el-icon><Message /></el-icon>
              <template #title>意见箱管理</template>
            </el-menu-item>
          </template>

          <template v-if="authStore.isAdmin">
            <div class="nav-divider"></div>
            <div v-if="!isCollapsed" class="nav-group-label">系统管理</div>
            <el-menu-item index="/admin/schools">
              <el-icon><School /></el-icon>
              <template #title>学校管理</template>
            </el-menu-item>
            <el-menu-item index="/admin/users">
              <el-icon><User /></el-icon>
              <template #title>账号管理</template>
            </el-menu-item>
            <el-menu-item index="/admin/tools">
              <el-icon><Setting /></el-icon>
              <template #title>管理工具</template>
            </el-menu-item>
          </template>
        </el-menu>
      </div>

      <div class="sidebar-footer">
        <div class="collapse-btn" @click="isCollapsed = !isCollapsed">
          <el-icon :size="16">
            <Fold v-if="!isCollapsed" />
            <Expand v-else />
          </el-icon>
          <span v-if="!isCollapsed" class="collapse-text">收起菜单</span>
        </div>
      </div>
    </el-aside>

    <el-container>
      <el-header class="header">
        <div class="header-left">
          <div v-if="route.path !== '/dashboard'" class="back-btn" @click="handleBack">
            <el-icon :size="16"><ArrowLeft /></el-icon>
            <span>返回</span>
          </div>
          <div class="breadcrumb">
            <span class="breadcrumb-item" @click="router.push('/dashboard')">工作台</span>
            <span v-if="currentPageTitle" class="breadcrumb-sep">/</span>
            <span v-if="currentPageTitle" class="breadcrumb-current">{{ currentPageTitle }}</span>
          </div>
        </div>

        <div class="header-right">
          <el-badge :value="notifStore.unreadCount || ''" :hidden="!notifStore.unreadCount" class="notif-badge">
            <div class="notif-icon-wrap" @click="router.push('/notifications')">
              <el-icon :size="18"><Bell /></el-icon>
            </div>
          </el-badge>

          <el-dropdown @command="handleCommand" trigger="click">
            <div class="user-info">
              <div class="user-avatar" :style="{ backgroundColor: roleColor }">
                {{ authStore.user?.real_name?.charAt(0) }}
              </div>
              <div class="user-detail">
                <span class="user-name">{{ authStore.user?.real_name }}</span>
                <span class="user-role">{{ roleLabel }}</span>
              </div>
              <el-icon :size="12" color="#9ca3af"><ArrowDown /></el-icon>
            </div>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile">
                  <el-icon><UserFilled /></el-icon> 个人资料
                </el-dropdown-item>
                <el-dropdown-item divided command="logout">
                  <el-icon><SwitchButton /></el-icon> 退出登录
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <el-main class="main-content">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import {
  School, House, Clock, Reading, Document, User, OfficeBuilding,
  Fold, Expand, Bell, SwitchButton, UserFilled, DataAnalysis, Setting,
  ChatDotRound, Calendar, Check, Message, ArrowLeft, ArrowDown,
} from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'
import { useNotifStore } from '@/stores/notif'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const notifStore = useNotifStore()

const isCollapsed = ref(false)

const isMobile = ref(window.innerWidth < 768)
if (isMobile.value) isCollapsed.value = true

const onResize = () => {
  isMobile.value = window.innerWidth < 768
  if (isMobile.value) isCollapsed.value = true
}
window.addEventListener('resize', onResize)

const activeMenu = computed(() => route.path)

const pageTitles: Record<string, string> = {
  '/checkin': '考勤打卡',
  '/learning': '学习中心',
  '/assignments': '成果提交',
  '/exams': '测验中心',
  '/leaves': '请假管理',
  '/leave-approval': '审批管理',
  '/leaderboard': '排行榜',
  '/weekly-reports': '学习周报',
  '/complaints': '意见反馈',
  '/contact': '通讯录',
  '/notifications': '消息通知',
  '/profile': '个人资料',
  '/dept/notifications': '公告通知',
  '/dept/students': '人员管理',
  '/dept/teaching': '授课安排',
  '/dept/scores': '成绩管理',
  '/dept/academic-stats': '学业统计',
  '/principal/organization': '组织架构',
  '/principal/complaints': '意见箱管理',
  '/admin/schools': '学校管理',
  '/admin/users': '账号管理',
  '/admin/tools': '管理工具',
}

const currentPageTitle = computed(() => pageTitles[route.path] || '')

const roleLabel = computed(() => {
  const map: Record<string, string> = { student: '学生', teacher: '教师', admin: '管理员', principal: '校长', department_head: '系主任' }
  return map[authStore.user?.role || ''] || ''
})

const roleColor = computed(() => {
  const map: Record<string, string> = { student: '#059669', teacher: '#d97706', admin: '#1d4ed8', principal: '#dc2626', department_head: '#2563eb' }
  return map[authStore.user?.role || ''] || '#6b7280'
})

function handleCommand(cmd: string) {
  if (cmd === 'profile') {
    router.push('/profile')
  } else if (cmd === 'logout') {
    ElMessageBox.confirm('确定要退出登录吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    }).then(() => {
      authStore.logout()
      router.push('/login')
    })
  }
}

function handleMenuClick(path: string) {
  router.push(path)
}

function handleBack() {
  router.back()
}

onMounted(() => {
  notifStore.startPolling(15000)
})

onUnmounted(() => {
  window.removeEventListener('resize', onResize)
  notifStore.stopPolling()
})
</script>

<style scoped>
.layout-container {
  height: 100vh;
  overflow: hidden;
}

.sidebar {
  background: #0f172a;
  transition: width 0.25s ease;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  border-right: 1px solid rgba(255,255,255,0.06);
}

.logo {
  height: 60px;
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  padding: 0 20px;
  flex-shrink: 0;
  border-bottom: 1px solid rgba(255,255,255,0.06);
}

.logo-icon {
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.logo-text {
  color: #f1f5f9;
  font-size: 16px;
  font-weight: 700;
  white-space: nowrap;
  letter-spacing: 0.5px;
}

.fade-enter-active, .fade-leave-active {
  transition: opacity 0.2s;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}

.nav-section {
  flex: 1;
  overflow-y: auto;
  padding: 8px 0;
}

.nav-section::-webkit-scrollbar { width: 0; }

.el-menu {
  border-right: none;
}

:deep(.el-menu-item) {
  margin: 1px 8px;
  border-radius: 6px;
  height: 40px;
  line-height: 40px;
  font-size: 13px;
  font-weight: 500;
  transition: all 0.15s ease !important;
}

:deep(.el-menu-item.is-active) {
  background: rgba(59,130,246,0.15) !important;
  color: #60a5fa !important;
}

:deep(.el-menu-item.is-active .el-icon) {
  color: #60a5fa !important;
}

:deep(.el-menu-item:hover:not(.is-active)) {
  background: rgba(255,255,255,0.04) !important;
  color: #cbd5e1 !important;
}

:deep(.el-menu--collapse .el-menu-item) {
  margin: 1px 6px;
}

.nav-divider {
  height: 1px;
  background: rgba(255,255,255,0.06);
  margin: 8px 16px;
}

.nav-group-label {
  padding: 8px 20px 4px;
  font-size: 11px;
  font-weight: 600;
  color: #475569;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.sidebar-footer {
  padding: 12px 16px;
  border-top: 1px solid rgba(255,255,255,0.06);
  flex-shrink: 0;
}

.collapse-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 6px;
  cursor: pointer;
  color: #64748b;
  font-size: 13px;
  transition: all 0.15s;
}

.collapse-btn:hover {
  background: rgba(255,255,255,0.04);
  color: #94a3b8;
}

.collapse-text {
  font-weight: 500;
}

.header {
  background: #ffffff;
  border-bottom: 1px solid #e5e7eb;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  height: 56px;
  flex-shrink: 0;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 16px;
}

.back-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  color: var(--brand-primary);
  font-size: 13px;
  font-weight: 500;
  padding: 5px 12px;
  border-radius: 6px;
  transition: all 0.15s;
  border: 1px solid #dbeafe;
  background: #eff6ff;
}

.back-btn:hover {
  background: #dbeafe;
}

.breadcrumb {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
}

.breadcrumb-item {
  color: #9ca3af;
  cursor: pointer;
  transition: color 0.15s;
}

.breadcrumb-item:hover {
  color: var(--brand-primary);
}

.breadcrumb-sep {
  color: #d1d5db;
}

.breadcrumb-current {
  color: #374151;
  font-weight: 500;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.notif-badge {
  cursor: pointer;
}

.notif-icon-wrap {
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  color: #6b7280;
  cursor: pointer;
  transition: all 0.15s;
}

.notif-icon-wrap:hover {
  background: #f3f4f6;
  color: #374151;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  padding: 4px 8px 4px 4px;
  border-radius: 8px;
  transition: background 0.15s;
}

.user-info:hover {
  background: #f9fafb;
}

.user-avatar {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  flex-shrink: 0;
}

.user-detail {
  display: flex;
  flex-direction: column;
}

.user-name {
  font-size: 13px;
  font-weight: 600;
  color: #1f2937;
  line-height: 1.2;
}

.user-role {
  font-size: 11px;
  color: #9ca3af;
  line-height: 1.2;
}

.main-content {
  background: #f0f2f5;
  overflow-y: auto;
  padding: 24px;
}

.main-content::-webkit-scrollbar { width: 6px; }
.main-content::-webkit-scrollbar-track { background: transparent; }
.main-content::-webkit-scrollbar-thumb { background: #d1d5db; border-radius: 3px; }
.main-content::-webkit-scrollbar-thumb:hover { background: #9ca3af; }
</style>
