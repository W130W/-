import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/login',
      name: '登录',
      component: () => import('@/views/auth/LoginView.vue'),
      meta: { guest: true },
    },
    {
      path: '/register',
      name: '注册',
      component: () => import('@/views/auth/RegisterView.vue'),
      meta: { guest: true },
    },
    {
      path: '/',
      component: () => import('@/layouts/MainLayout.vue'),
      meta: { requiresAuth: true },
      children: [
        { path: '', redirect: '/dashboard' },
        { path: 'dashboard', name: '首页', component: () => import('@/views/DashboardView.vue') },
        { path: 'checkin', name: '考勤打卡', component: () => import('@/views/checkin/CheckinView.vue'), meta: { roles: ['student', 'teacher'] } },
        { path: 'checkin/absence-warning', name: '缺勤警告', component: () => import('@/views/checkin/AbsenceWarningView.vue'), meta: { roles: ['teacher'] } },
        { path: 'learning', name: '学习中心', component: () => import('@/views/learning/LearningView.vue'), meta: { roles: ['student', 'teacher', 'department_head'] } },
        { path: 'learning/zone/:zoneId', name: '专区详情', component: () => import('@/views/learning/ZoneDetailView.vue'), meta: { roles: ['student', 'teacher', 'department_head'] } },
        { path: 'learning/material/:id', name: '资料详情', component: () => import('@/views/learning/MaterialDetailView.vue'), meta: { roles: ['student', 'teacher', 'department_head'] } },
        { path: 'assignments', name: '作业', component: () => import('@/views/assignment/AssignmentView.vue'), meta: { roles: ['student', 'teacher'] } },
        { path: 'assignments/:id', name: '作业详情', component: () => import('@/views/assignment/AssignmentDetailView.vue'), meta: { roles: ['student', 'teacher'] } },
        { path: 'notifications', name: '通知', component: () => import('@/views/NotificationsView.vue') },
        { path: 'profile', name: '个人中心', component: () => import('@/views/ProfileView.vue') },
        { path: 'classes', name: '班级管理', component: () => import('@/views/ClassesView.vue'), meta: { roles: ['admin'] } },
        { path: 'contact', name: '通讯录', component: () => import('@/views/ContactView.vue'), meta: { roles: ['student', 'teacher'] } },
        { path: 'exams', name: '考试', component: () => import('@/views/ExamView.vue'), meta: { roles: ['student', 'teacher'] } },
        { path: 'leaves', name: '请假', component: () => import('@/views/LeaveView.vue'), meta: { roles: ['student', 'teacher', 'department_head'] } },
        { path: 'leave-approval', name: '请假审批', component: () => import('@/views/LeaveApprovalView.vue'), meta: { roles: ['teacher'] } },
        { path: 'leaderboard', name: '排行榜', component: () => import('@/views/LeaderboardView.vue'), meta: { roles: ['student', 'teacher'] } },
        { path: 'weekly-reports', name: '周报', component: () => import('@/views/WeeklyReportView.vue'), meta: { roles: ['student', 'teacher'] } },
        { path: 'admin/users', name: '用户管理', component: () => import('@/views/admin/AdminUsersView.vue'), meta: { roles: ['admin'] } },
        { path: 'admin/schools', name: '学校管理', component: () => import('@/views/admin/AdminSchoolsView.vue'), meta: { roles: ['admin'] } },
        { path: 'admin/tools', name: '系统工具', component: () => import('@/views/admin/AdminToolsView.vue'), meta: { roles: ['admin'] } },
        { path: 'admin/overview', name: '系统概览', component: () => import('@/views/admin/AdminOverviewView.vue'), meta: { roles: ['admin'] } },
        { path: 'admin/stats', name: '数据统计', component: () => import('@/views/admin/AdminStatsView.vue'), meta: { roles: ['admin'] } },
        { path: 'admin/directions', name: '方向管理', component: () => import('@/views/admin/AdminDirectionsView.vue'), meta: { roles: ['admin'] } },
        { path: 'dept/notifications', name: '系内通知', component: () => import('@/views/deptHead/NotificationsView.vue'), meta: { roles: ['department_head'] } },
        { path: 'dept/students', name: '学生管理', component: () => import('@/views/deptHead/StudentManagementView.vue'), meta: { roles: ['department_head'] } },
        { path: 'dept/teaching', name: '授课安排', component: () => import('@/views/deptHead/TeachingArrangementView.vue'), meta: { roles: ['department_head'] } },
        { path: 'dept/scores', name: '成绩管理', component: () => import('@/views/deptHead/ScoreManagementView.vue'), meta: { roles: ['department_head'] } },
        { path: 'dept/academic-stats', name: '学业统计', component: () => import('@/views/deptHead/AcademicStatsView.vue'), meta: { roles: ['department_head'] } },
        { path: 'principal/organization', name: '组织架构', component: () => import('@/views/PrincipalOrganizationView.vue'), meta: { roles: ['principal', 'admin'] } },
        { path: 'principal/complaints', name: '意见处理', component: () => import('@/views/PrincipalComplaintView.vue'), meta: { roles: ['principal'] } },
        { path: 'complaints', name: '意见箱', component: () => import('@/views/ComplaintView.vue'), meta: { roles: ['student'] } },
      ],
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

// 路由守卫在这里定义，但 useAuthStore 在函数内部调用（懒加载），
// 确保 pinia 已经初始化后才会被调用
router.beforeEach((to, from, next) => {
  // 动态 import store，避免 pinia 未初始化问题
  const token = localStorage.getItem('token')
  const userStr = localStorage.getItem('user')
  const isLoggedIn = !!token
  const user = userStr ? JSON.parse(userStr) : null

  // 检查是否需要登录
  const requiresAuth = to.matched.some(r => r.meta.requiresAuth)
  if (requiresAuth && !isLoggedIn) {
    next('/login')
    return
  }

  // 已登录用户不能访问 guest 页面
  if (to.meta.guest && isLoggedIn) {
    next('/dashboard')
    return
  }

  // 角色权限检查
  if (to.meta.roles && user) {
    const roles = to.meta.roles as string[]
    if (!roles.includes(user.role)) {
      next('/dashboard')
      return
    }
  }

  next()
})

export default router
