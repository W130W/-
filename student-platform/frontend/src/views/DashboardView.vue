<template>
  <div class="dashboard">

    <!-- 顶部欢迎横幅 -->
    <div class="welcome-banner" :class="`banner-${authStore.user?.role}`">
      <div class="banner-deco1"></div>
      <div class="banner-deco2"></div>
      <div class="banner-deco3"></div>

      <div class="banner-left">
        <div class="greeting-row">
          <span class="greeting-text">{{ greeting }}，{{ authStore.user?.real_name }}</span>
          <span class="greeting-wave">👋</span>
        </div>
        <div class="greeting-sub">{{ welcomeText }}</div>
        <div class="greeting-date">{{ currentDate }}</div>
      </div>

      <div class="banner-right">
        <div class="role-pill" :class="`role-${authStore.user?.role}`">
          {{ roleIcon }} {{ roleLabel }}
        </div>
      </div>
    </div>

    <!-- 学生缺勤预警 -->
    <div v-if="authStore.isStudent && showAbsenceWarning" class="absence-warning-banner">
      <div class="warning-icon-box">⚠️</div>
      <div class="warning-body">
        <div class="warning-title-text">缺勤预警</div>
        <div class="warning-desc">您已连续 <strong>{{ absenceWarning?.consecutive_absent }}</strong> 天未完成打卡，缺勤日期：{{ absenceWarning?.absent_dates?.join('、') }}，请尽快完成签到！</div>
      </div>
      <button class="warning-action" @click="handleGoToCheckin">去打卡</button>
    </div>

    <!-- 数据统计行 -->
    <div class="stats-row">
      <div
        v-for="card in dataCards"
        :key="card.label"
        class="stat-card"
        :style="{ background: card.gradient }"
        :class="{ clickable: !!card.link || !!card.action }"
        @click="handleCardClick(card)"
      >
        <div class="stat-emoji">{{ card.icon }}</div>
        <div class="stat-info">
          <div class="stat-value">{{ card.value }}</div>
          <div class="stat-label">{{ card.label }}</div>
        </div>
        <div v-if="card.link || card.action" class="stat-arrow">→</div>
      </div>
    </div>

    <!-- 主体两栏 -->
    <div class="body-grid" :class="{ 'body-grid--full': authStore.isAdmin }">

      <!-- 管理员：平台统计 -->
      <template v-if="authStore.isAdmin">
        <el-row :gutter="16" style="width:100%">
          <el-col :xs="24" :sm="12">
            <div class="chart-card">
              <div class="chart-title">用户角色分布</div>
              <div ref="roleChartRef" style="height: 220px;" />
            </div>
          </el-col>
          <el-col :xs="24" :sm="12">
            <div class="chart-card">
              <div class="chart-title">专区学习人数</div>
              <div ref="zoneChartRef" style="height: 220px;" />
            </div>
          </el-col>
        </el-row>
        <div class="chart-card" style="width:100%;margin-top:16px">
          <div class="chart-title-row">
            <span class="chart-title">近30天平台趋势</span>
            <el-radio-group v-model="trendType" size="small" @change="renderTrendChart">
              <el-radio-button value="reg">注册人数</el-radio-button>
              <el-radio-button value="learning">学习人次</el-radio-button>
            </el-radio-group>
          </div>
          <div ref="trendChartRef" style="height: 280px;" />
        </div>
      </template>

      <!-- 系主任：数据概览 -->
      <template v-if="authStore.isDepartmentHead">
        <div class="dept-head-section">
          <div class="section-header">
            <div class="section-title-row">
              <span class="section-title">数据概览</span>
            </div>
          </div>

          <div class="stats-overview">
            <div class="stat-column">
              <div class="stat-item">
                <div class="stat-icon">🎯</div>
                <div class="stat-value">{{ attendanceRate }}%</div>
                <div class="stat-label">考勤率</div>
              </div>
              <div class="report-actions-row">
                <el-button class="action-btn" type="warning" @click="exportCheckinExcel">
                  <el-icon><Download /></el-icon> 导出考勤Excel
                </el-button>
                <el-button class="action-btn" type="info" @click="exportGradeExcel">
                  <el-icon><Download /></el-icon> 导出成绩Excel
                </el-button>
                <el-button class="action-btn" @click="printReport">
                  <el-icon><Printer /></el-icon> 打印报表
                </el-button>
              </div>
            </div>
            <div class="charts-grid-simple">
              <div class="chart-card-simple">
                <div class="chart-header">
                  <div class="chart-icon">📊</div>
                  <div class="chart-title">成绩分布</div>
                </div>
                <div class="grade-bars">
                  <div class="grade-bar">
                    <div class="bar-fill excellent" :style="{ width: gradeDistribution.excellentPercent + '%' }"></div>
                    <div class="bar-label">优秀 {{ gradeDistribution.excellentPercent }}%</div>
                  </div>
                  <div class="grade-bar">
                    <div class="bar-fill good" :style="{ width: gradeDistribution.goodPercent + '%' }"></div>
                    <div class="bar-label">良好 {{ gradeDistribution.goodPercent }}%</div>
                  </div>
                  <div class="grade-bar">
                    <div class="bar-fill medium" :style="{ width: gradeDistribution.mediumPercent + '%' }"></div>
                    <div class="bar-label">中等 {{ gradeDistribution.mediumPercent }}%</div>
                  </div>
                  <div class="grade-bar">
                    <div class="bar-fill pass" :style="{ width: gradeDistribution.passPercent + '%' }"></div>
                    <div class="bar-label">及格 {{ gradeDistribution.passPercent }}%</div>
                  </div>
                  <div class="grade-bar">
                    <div class="bar-fill fail" :style="{ width: gradeDistribution.failPercent + '%' }"></div>
                    <div class="bar-label">不及格 {{ gradeDistribution.failPercent }}%</div>
                  </div>
                </div>
                <div class="grade-scale">60分及格 | 90分优秀</div>
              </div>
              <div class="chart-card-simple">
                <div class="chart-header">
                  <div class="chart-icon">⚠️</div>
                  <div class="chart-title">预警类型</div>
                </div>
                <div class="warning-list">
                  <div v-for="item in warningTypes" :key="item.type" class="warning-item">
                    <div class="warning-icon">{{ item.icon }}</div>
                    <div class="warning-info">
                      <div class="warning-name">{{ item.name }}</div>
                      <div class="warning-count">{{ item.count }}人</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>
      </template>

      <!-- 校长：左侧功能栏 -->
      <template v-if="authStore.isPrincipal">
        <div class="col-left">
          <div class="notice-card">
            <div class="notice-header">
              <span class="notice-icon">📢</span>
              <span class="notice-title">公告通知</span>
            </div>
            <div class="notice-content">
              <div class="notice-item" @click="openNoticeModal('teaching')">
                <div class="notice-bullet">📝</div>
                <div class="notice-text">发布本系教学通知</div>
              </div>
              <div class="notice-item" @click="openNoticeModal('activity')">
                <div class="notice-bullet">🎯</div>
                <div class="notice-text">活动安排</div>
              </div>
              <div class="notice-item" @click="openNoticeModal('regulation')">
                <div class="notice-bullet">📋</div>
                <div class="notice-text">规章制度</div>
              </div>
              <div class="notice-item" @click="openNoticeModal('holiday')">
                <div class="notice-bullet">🏖️</div>
                <div class="notice-text">放假通知</div>
              </div>
            </div>
            <button class="notice-btn" @click="showPublishModal = true">发布公告</button>
          </div>
        </div>
      </template>

      <!-- 发布公告弹窗 -->
      <div v-if="showPublishModal" class="modal-overlay" @click.self="showPublishModal = false">
        <div class="modal-content">
          <div class="modal-header">
            <h3>发布公告</h3>
            <button class="modal-close" @click="showPublishModal = false">×</button>
          </div>
          <div class="modal-body">
            <div class="form-group">
              <label>公告标题</label>
              <input v-model="noticeForm.title" type="text" placeholder="请输入公告标题" />
            </div>
            <div class="form-group">
              <label>公告内容</label>
              <textarea v-model="noticeForm.content" placeholder="请输入公告内容" rows="5"></textarea>
            </div>
            <div class="form-group">
              <label>发布范围</label>
              <select v-model="noticeForm.target_role">
                <option value="">全部用户</option>
                <option value="student">学生</option>
                <option value="teacher">教师</option>
                <option value="department_head">系主任</option>
              </select>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn-cancel" @click="showPublishModal = false">取消</button>
            <button class="btn-submit" @click="submitNotice">发布</button>
          </div>
        </div>
      </div>

      <!-- 非管理员、非系主任且非校长：快捷操作 -->
      <div v-if="!authStore.isAdmin && !authStore.isDepartmentHead && !authStore.isPrincipal" class="col-left">
        <div class="col-header">
          <span class="col-title">快捷操作</span>
        </div>
        <div class="quick-list">
          <div
            v-for="action in quickActions"
            :key="action.title"
            class="quick-item"
            @click="router.push(action.path)"
          >
            <div class="quick-icon-box" :style="{ background: action.color + '22' }">{{ action.icon }}</div>
            <div class="quick-text">
              <div class="quick-name">{{ action.title }}</div>
              <div class="quick-hint">{{ action.desc }}</div>
            </div>
            <div class="quick-chevron">›</div>
          </div>
        </div>
      </div>

      <!-- 校长端右侧：学生性别比例图表 -->
      <template v-if="authStore.isPrincipal">
        <div class="col-right gender-chart-container">
          <div class="chart-card">
            <div class="chart-title">👫 学生性别比例</div>
            <div ref="genderChartRef" class="gender-chart"></div>
          </div>
        </div>
      </template>

      <!-- 右栏：最新动态（系主任端和校长端不显示） -->
      <div v-if="!authStore.isAdmin && !authStore.isDepartmentHead && !authStore.isPrincipal" class="col-right">
        <div class="col-header">
          <span class="col-title">最新动态</span>
          <button class="see-all" @click="router.push('/notifications')">查看全部 →</button>
        </div>
        <div class="notif-list">
          <div v-if="!notifications.length" class="empty-notif">
            <div class="empty-icon">🔔</div>
            <div class="empty-text">暂无新动态</div>
            <div class="empty-hint">作业发布、打卡任务、批改通知都会在这里显示</div>
          </div>
          <div
            v-for="n in notifications"
            :key="n.id"
            class="notif-item"
            :class="{ unread: !n.is_read }"
            @click="handleNotifClick(n)"
          >
            <div class="notif-icon-box" :style="{ background: notifColorRaw(n.type) + '22' }">{{ notifIcon(n.type) }}</div>
            <div class="notif-body">
              <div class="notif-title">{{ n.title }}</div>
              <div class="notif-text">{{ n.content }}</div>
              <div class="notif-time">{{ formatTime(n.created_at) }}</div>
            </div>
            <div v-if="!n.is_read" class="notif-dot"></div>
          </div>
        </div>
      </div>

    </div>

    <el-dialog v-model="showStudentList" fullscreen destroy-on-close :show-close="false" class="sl-dialog">
      <div class="sl-page">
        <div class="sl-topbar">
          <div class="sl-topbar-left">
            <div class="sl-topbar-icon">👥</div>
            <div>
              <div class="sl-topbar-title">学生信息总览</div>
              <div class="sl-topbar-sub">共 {{ studentList.length }} 名学生</div>
            </div>
          </div>
          <div class="sl-topbar-right">
            <div class="sl-stat-pill sl-pill-normal">✅ 正常 {{ studentList.filter(s => !s.is_failed && s.absent_count < 3).length }}</div>
            <div class="sl-stat-pill sl-pill-warn">⚠️ 预警 {{ studentList.filter(s => !s.is_failed && s.absent_count >= 3).length }}</div>
            <div class="sl-stat-pill sl-pill-fail">⛔ 挂科 {{ studentList.filter(s => s.is_failed).length }}</div>
            <button class="sl-close-btn" @click="showStudentList = false">✕</button>
          </div>
        </div>

        <div v-if="studentListLoading" class="sl-loading">
          <el-icon class="is-loading" :size="36"><Loading /></el-icon>
          <span>加载中...</span>
        </div>
        <template v-else>
          <div v-if="!studentList.length" class="sl-empty">
            <div class="sl-empty-icon">📭</div>
            <div class="sl-empty-text">暂无学生</div>
          </div>
          <div v-else class="sl-grid">
            <div v-for="s in studentList" :key="s.id" class="sl-card" :class="{ 'sl-card-failed': s.is_failed, 'sl-card-warn': !s.is_failed && s.absent_count >= 3 }">
              <div class="sl-card-accent"></div>
              <div class="sl-card-body">
                <div class="sl-card-row1">
                  <div class="sl-avatar" :class="s.is_failed ? 'avatar-fail' : s.absent_count >= 3 ? 'avatar-warn' : 'avatar-ok'">{{ (s.real_name || '?')[0] }}</div>
                  <div class="sl-main-info">
                    <div class="sl-name-row">
                      <span class="sl-name">{{ s.real_name }}</span>
                      <span v-if="s.is_failed" class="sl-badge sl-badge-fail">已挂科</span>
                      <span v-else-if="s.absent_count >= 3" class="sl-badge sl-badge-warn">预警中</span>
                      <span v-else class="sl-badge sl-badge-ok">正常</span>
                    </div>
                    <div class="sl-meta">{{ s.school_name || '-' }} · {{ s.department_name || '-' }}</div>
                  </div>
                </div>
                <div class="sl-card-row2">
                  <div class="sl-info-chip">
                    <span class="sl-chip-label">学号</span>
                    <span class="sl-chip-val">{{ s.username }}</span>
                  </div>
                  <div class="sl-info-chip">
                    <span class="sl-chip-label">性别</span>
                    <span class="sl-chip-val">{{ s.gender === 'male' ? '男' : s.gender === 'female' ? '女' : '-' }}</span>
                  </div>
                  <div class="sl-info-chip">
                    <span class="sl-chip-label">联系方式</span>
                    <span class="sl-chip-val">{{ s.phone || '-' }}</span>
                  </div>
                  <div class="sl-info-chip">
                    <span class="sl-chip-label">方向</span>
                    <span class="sl-chip-val">{{ s.direction || '-' }}</span>
                  </div>
                  <div class="sl-info-chip" :class="{ 'chip-danger': s.absent_count >= 5, 'chip-warn': s.absent_count >= 3 && s.absent_count < 5 }">
                    <span class="sl-chip-label">缺勤</span>
                    <span class="sl-chip-val">{{ s.absent_count }} 次</span>
                  </div>
                </div>
                <div class="sl-progress-bar">
                  <div class="sl-progress-fill" :class="s.absent_count >= 5 ? 'fill-fail' : s.absent_count >= 3 ? 'fill-warn' : 'fill-ok'" :style="{ width: Math.min(s.absent_count / 5 * 100, 100) + '%' }"></div>
                </div>
                <div class="sl-progress-labels">
                  <span>0</span><span>3 预警</span><span>5 挂科</span>
                </div>
              </div>
            </div>
          </div>
        </template>
      </div>
    </el-dialog>

    <el-dialog v-model="showTeacherList" fullscreen destroy-on-close :show-close="false" class="sl-dialog">
      <div class="sl-page">
        <div class="sl-topbar">
          <div class="sl-topbar-left">
            <div class="sl-topbar-icon">👨‍🏫</div>
            <div>
              <div class="sl-topbar-title">老师信息总览</div>
              <div class="sl-topbar-sub">共 {{ teacherList.length }} 名老师</div>
            </div>
          </div>
          <div class="sl-topbar-right">
            <button class="sl-close-btn" @click="showTeacherList = false">✕</button>
          </div>
        </div>

        <div v-if="teacherListLoading" class="sl-loading">
          <el-icon class="is-loading" :size="36"><Loading /></el-icon>
          <span>加载中...</span>
        </div>
        <template v-else>
          <div v-if="!teacherList.length" class="sl-empty">
            <div class="sl-empty-icon">📭</div>
            <div class="sl-empty-text">暂无老师</div>
          </div>
          <div v-else class="sl-grid">
            <div v-for="t in teacherList" :key="t.id" class="sl-card">
              <div class="sl-card-accent" style="background: linear-gradient(135deg,#fa709a,#fee140);"></div>
              <div class="sl-card-body">
                <div class="sl-card-row1">
                  <div class="sl-avatar avatar-ok">{{ (t.real_name || '?')[0] }}</div>
                  <div class="sl-main-info">
                    <div class="sl-name-row">
                      <span class="sl-name">{{ t.real_name }}</span>
                      <span class="sl-badge sl-badge-ok">在职</span>
                    </div>
                    <div class="sl-meta">{{ t.school_name || '-' }} · {{ t.department_name || '-' }}</div>
                  </div>
                </div>
                <div class="sl-card-row2">
                  <div class="sl-info-chip">
                    <span class="sl-chip-label">账号</span>
                    <span class="sl-chip-val">{{ t.username }}</span>
                  </div>
                  <div class="sl-info-chip">
                    <span class="sl-chip-label">性别</span>
                    <span class="sl-chip-val">{{ t.gender === 'male' ? '男' : t.gender === 'female' ? '女' : '-' }}</span>
                  </div>
                  <div class="sl-info-chip">
                    <span class="sl-chip-label">联系方式</span>
                    <span class="sl-chip-val">{{ t.phone || '-' }}</span>
                  </div>
                  <div class="sl-info-chip">
                    <span class="sl-chip-label">方向</span>
                    <span class="sl-chip-val">{{ t.direction || '-' }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </template>
      </div>
    </el-dialog>

    <el-dialog v-model="showAbsenceWarningList" fullscreen destroy-on-close :show-close="false" class="sl-dialog">
      <div class="sl-page">
        <div class="sl-topbar">
          <div class="sl-topbar-left">
            <div class="sl-topbar-icon">⚠️</div>
            <div>
              <div class="sl-topbar-title">缺勤预警学生</div>
              <div class="sl-topbar-sub">共 {{ absenceWarningList.length }} 名学生</div>
            </div>
          </div>
          <div class="sl-topbar-right">
            <button 
              class="sl-clear-btn" 
              @click="handleClearAllWarnings"
              :disabled="clearingWarnings"
            >
              🧹 {{ clearingWarnings ? '清除中...' : '清除预警' }}
            </button>
            <button class="sl-close-btn" @click="showAbsenceWarningList = false">✕</button>
          </div>
        </div>

        <div v-if="!absenceWarningList.length" class="sl-empty">
          <div class="sl-empty-icon">✅</div>
          <div class="sl-empty-text">暂无缺勤预警学生</div>
        </div>
        <div v-else class="sl-grid">
          <div v-for="warning in absenceWarningList" :key="warning.student_id" class="sl-card sl-card-warn">
            <div class="sl-card-accent" style="background: linear-gradient(135deg,#ef4444,#f87171);"></div>
            <div class="sl-card-body">
              <div class="sl-card-row1">
                <div class="sl-avatar avatar-warn">{{ (warning.real_name || '?')[0] }}</div>
                <div class="sl-main-info">
                  <div class="sl-name-row">
                    <span class="sl-name">{{ warning.real_name }}</span>
                    <span class="sl-badge sl-badge-warn">缺勤预警</span>
                  </div>
                  <div class="sl-meta">{{ warning.school_name || '-' }} · {{ warning.department_name || '-' }}</div>
                </div>
              </div>
              <div class="sl-card-row2">
                <div class="sl-info-chip">
                  <span class="sl-chip-label">学号</span>
                  <span class="sl-chip-val">{{ warning.username }}</span>
                </div>
                <div class="sl-info-chip">
                  <span class="sl-chip-label">方向</span>
                  <span class="sl-chip-val">{{ warning.direction || '-' }}</span>
                </div>
                <div class="sl-info-chip chip-warn">
                  <span class="sl-chip-label">连续缺勤</span>
                  <span class="sl-chip-val">{{ warning.consecutive_absent }} 天</span>
                </div>
              </div>
              <div v-if="warning.phone || warning.email" class="sl-contact-info">
                <div class="sl-contact-label">联系方式</div>
                <div class="sl-contact-value">
                  <span v-if="warning.phone">📱 {{ warning.phone }}</span>
                  <span v-if="warning.email">📧 {{ warning.email }}</span>
                </div>
              </div>
              <div class="sl-absence-dates">
                <div class="sl-absence-label">缺勤日期</div>
                <div class="sl-absence-value">{{ warning.absent_dates?.join('、') || '-' }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </el-dialog>

    <el-dialog v-model="showPendingDialog" title="待提交作业" width="560px" :close-on-click-modal="true">
      <div v-if="!pendingAssignments.length" class="empty-pending">
        <div class="empty-pending-icon">🎉</div>
        <div class="empty-pending-text">暂无待提交作业</div>
      </div>
      <div v-else class="pending-list">
        <div v-for="item in pendingAssignments" :key="item.id" class="pending-item" @click="router.push(`/assignments/${item.id}`)">
          <div class="pending-item-header">
            <span class="pending-item-title">{{ item.title }}</span>
            <el-tag :type="item.is_expired ? 'danger' : 'warning'" size="small">{{ item.is_expired ? '已截止' : '进行中' }}</el-tag>
          </div>
          <div class="pending-item-meta">
            <span>{{ item.zone_name || '未分类' }}</span>
            <span>截止：{{ item.deadline?.slice(0, 16) }}</span>
          </div>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import { useStatsStore } from '@/stores/stats'
import { useNotifStore } from '@/stores/notif'
import { notificationApi, statsApi, checkinApi, assignmentApi, adminApi, academicStatsApi, reportApi } from '@/api'
import { Loading, Document, DataAnalysis, Download, Printer } from '@element-plus/icons-vue'
import * as echarts from 'echarts'

const router = useRouter()
const authStore = useAuthStore()
const statsStore = useStatsStore()
const notifStore = useNotifStore()
const notifications = ref<any[]>([])
const myStats = ref<any>(null)

// 发布公告弹窗
const showPublishModal = ref(false)
const noticeForm = ref({
  title: '',
  content: '',
  target_role: ''
})

const roleChartRef = ref<HTMLElement>()
const zoneChartRef = ref<HTMLElement>()
const trendChartRef = ref<HTMLElement>()
const attendanceTrendRef = ref<HTMLElement>()
const gradeDistRef = ref<HTMLElement>()
const warningDistRef = ref<HTMLElement>()
const genderChartRef = ref<HTMLElement>()
const trendType = ref('reg')
const trendData = ref<any>(null)
const absenceWarning = ref<any>(null)
const absenceWarningList = ref<any[]>([])
const showAbsenceWarning = ref(false)
const dismissedWarningId = ref<string | null>(null)

// 系主任图表数据
const deptHeadStats = ref<any>(null)
const attendanceTrendData = ref<any[]>([])
const gradeDistributionData = ref<any>(null)
const warningDistributionData = ref<any>(null)
const deptHeadLoading = ref(false)

function renderRoleChart(data: any[]) {
  if (!roleChartRef.value) return
  const chart = echarts.init(roleChartRef.value)
  const roleMap: Record<string, string> = { student: '学生', teacher: '老师', admin: '管理员' }
  const filtered = data.filter(d => d.role === 'student' || d.role === 'teacher')
  chart.setOption({
    tooltip: { trigger: 'item', formatter: '{b}: {c}人 ({d}%)' },
    legend: { bottom: 0, textStyle: { fontSize: 12 } },
    series: [{
      type: 'pie', radius: ['40%', '65%'], center: ['50%', '45%'],
      data: filtered.map(d => ({ name: roleMap[d.role] || d.role, value: d.count })),
      itemStyle: { borderRadius: 6 }, label: { show: false },
    }],
    color: ['#67c23a', '#e6a23c', '#f56c6c'],
  })
}

function renderZoneChart(data: any[]) {
  if (!zoneChartRef.value) return
  const chart = echarts.init(zoneChartRef.value)
  chart.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: 80, right: 20, top: 20, bottom: 30 },
    xAxis: { type: 'value', show: false },
    yAxis: { type: 'category', data: data.map(d => d.name), axisLabel: { fontSize: 11 } },
    series: [{
      type: 'bar', data: data.map(d => d.student_count),
      itemStyle: { color: '#6366f1', borderRadius: [0, 4, 4, 0] },
      label: { show: true, position: 'right', fontSize: 11 },
    }],
  })
}

function renderTrendChart() {
  if (!trendChartRef.value || !trendData.value) return
  const chart = echarts.init(trendChartRef.value)
  const typeMap: Record<string, { key: string; color: string }> = {
    reg: { key: 'reg_trend', color: '#10b981' },
    learning: { key: 'learning_trend', color: '#f59e0b' },
  }
  const cfg = typeMap[trendType.value]
  const raw = trendData.value[cfg.key] || []
  chart.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: 40, right: 20, top: 20, bottom: 40 },
    xAxis: { type: 'category', show: false },
    yAxis: { type: 'value', axisLabel: { fontSize: 11 } },
    series: [{
      type: 'line', smooth: true,
      data: raw.map((d: any) => d.count),
      itemStyle: { color: cfg.color },
      areaStyle: { color: cfg.color + '20' },
      lineStyle: { width: 2 },
    }],
  })
}

function renderAttendanceTrendChart() {
  if (!attendanceTrendRef.value || !attendanceTrendData.value.length) return
  const chart = echarts.init(attendanceTrendRef.value)
  chart.setOption({
    tooltip: { trigger: 'axis', formatter: '{b}: {c}人 ({d}%)' },
    grid: { left: 50, right: 20, top: 20, bottom: 40 },
    xAxis: { type: 'category', show: false },
    yAxis: { type: 'value', axisLabel: { fontSize: 10 } },
    series: [{
      type: 'line', smooth: true,
      data: attendanceTrendData.value.map(d => d.checkin_count),
      itemStyle: { color: '#6366f1' },
      areaStyle: { color: '#6366f1' + '20' },
      lineStyle: { width: 2 },
      label: { show: true, position: 'top', fontSize: 9, formatter: '{c}%' },
    }],
  })
}

function renderGradeDistributionChart() {
  if (!gradeDistRef.value || !gradeDistributionData.value) return
  const chart = echarts.init(gradeDistRef.value)
  const data = gradeDistributionData.value
  chart.setOption({
    tooltip: { trigger: 'item', formatter: '{b}: {c}人 ({d}%)' },
    legend: { bottom: '5%', left: 'center', textStyle: { fontSize: 10 }, orient: 'horizontal', itemWidth: 12, itemHeight: 12 },
    series: [{
      type: 'pie', radius: ['25%', '65%'], center: ['50%', '45%'],
      data: [
        { name: '优秀', value: data.excellent, itemStyle: { color: '#10b981' } },
        { name: '良好', value: data.good, itemStyle: { color: '#6366f1' } },
        { name: '中等', value: data.medium, itemStyle: { color: '#f59e0b' } },
        { name: '及格', value: data.pass, itemStyle: { color: '#8b5cf6' } },
        { name: '不及格', value: data.fail, itemStyle: { color: '#ef4444' } },
      ],
      itemStyle: { borderRadius: 4 },
      label: { show: false },
    }],
  })
}

function renderWarningDistributionChart() {
  if (!warningDistRef.value || !warningDistributionData.value) return
  const chart = echarts.init(warningDistRef.value)
  const warningByType = warningDistributionData.value.by_type || []
  chart.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: 80, right: 20, top: 20, bottom: 30 },
    xAxis: { type: 'value', show: false },
    yAxis: { type: 'category', data: warningByType.map((d: any) => d.type), axisLabel: { fontSize: 10 } },
    series: [{
      type: 'bar', data: warningByType.map((d: any) => d.count),
      itemStyle: { color: '#ef4444', borderRadius: [0, 4, 4, 0] },
      label: { show: true, position: 'right', fontSize: 10 },
    }],
  })
}

const todayCheckin = ref<any>(null)
const pendingAssignments = ref<any[]>([])
const showPendingDialog = ref(false)

const checkinReminder = computed(() => {
  if (!todayCheckin.value) return '加载中...'
  const m = todayCheckin.value.morning
  const a = todayCheckin.value.afternoon
  if (m.checked && a.checked) return '已完成'
  const now = new Date()
  const hour = now.getHours()
  if (hour < 8) return '上午未签到'
  if (hour < 14) return m.checked ? '下午未签到' : '上午未签到'
  return m.checked ? (a.checked ? '已完成' : '下午未签到') : '上午未签到'
})

const learningProgress = computed(() => {
  if (!myStats.value) return '0%'
  const completed = myStats.value.completed || 0
  const total = myStats.value.total || 0
  if (total === 0) return '0%'
  return Math.round((completed / total) * 100) + '%'
})

const pendingCount = computed(() => pendingAssignments.value.length)

const learningStatsTotal = computed(() => {
  return statsStore.learningStats.reduce((s: number, z: any) => s + (z.total_materials || 0), 0)
})
const showStudentList = ref(false)
const studentListLoading = ref(false)
const studentList = ref<any[]>([])
const showTeacherList = ref(false)
const teacherListLoading = ref(false)
const teacherList = ref<any[]>([])
const showAbsenceWarningList = ref(false)
const clearingWarnings = ref(false)

async function openStudentList() {
  showStudentList.value = true
  studentListLoading.value = true
  try {
    let res: any
    if (authStore.isDepartmentHead) {
      res = await statsApi.getDepartmentStudents()
    } else {
      res = await statsApi.getDirectionStudents()
    }
    studentList.value = res.data || []
  } catch {
    studentList.value = []
  } finally {
    studentListLoading.value = false
  }
}

async function openTeacherList() {
  showTeacherList.value = true
  teacherListLoading.value = true
  try {
    const res = await statsApi.getDepartmentTeachers()
    teacherList.value = res.data || []
  } catch {
    teacherList.value = []
  } finally {
    teacherListLoading.value = false
  }
}

function openAbsenceWarningList() {
  showAbsenceWarningList.value = true
}

async function handleClearAllWarnings() {
  if (!confirm(`确定要清除所有缺勤预警吗？\n\n清除后，如果学生继续缺勤，新的预警会再次显示。`)) {
    return
  }
  
  clearingWarnings.value = true
  try {
    // 获取所有待处理的预警学生ID
    const studentIds = absenceWarningList.value.map(w => w.student_id)
    
    // 批量标记为已解决
    const promises = studentIds.map(id => checkinApi.solveAbsenceWarning(id))
    await Promise.all(promises)
    
    ElMessage.success(`已成功清除 ${studentIds.length} 条预警`)
    // 清空列表
    absenceWarningList.value = []
  } catch (err) {
    console.error('批量清除失败:', err)
    ElMessage.error('清除失败，请重试')
  } finally {
    clearingWarnings.value = false
  }
}

function handleCardClick(card: any) {
  if (card.link) { router.push(card.link); return }
  if (card.action === 'studentList') { openStudentList(); return }
  if (card.action === 'teacherList') { openTeacherList(); return }
  if (card.action === 'absenceWarningList') { openAbsenceWarningList(); return }
  if (card.action === 'checkin') { router.push('/checkin'); return }
  if (card.action === 'pendingAssignments') { showPendingDialog.value = true; return }
  if (card.action === 'notifications') { router.push('/notifications'); return }
}

function handleGoToCheckin() {
  dismissedWarningId.value = absenceWarning.value?.absent_dates?.join(',') || ''
  localStorage.setItem('dismissedWarningId', dismissedWarningId.value)
  showAbsenceWarning.value = false
  router.push('/checkin')
}

function openNoticeModal(type: string) {
  // 根据公告类型设置默认模板
  const templates = {
    teaching: {
      title: '【教学通知】',
      content: '各位老师、同学：\n\n根据教学安排，现将近期教学相关事项通知如下：\n\n一、教学安排\n\n二、注意事项\n\n请各位老师和同学相互转告，如有疑问请及时联系教务处。',
      target_role: 'teacher'
    },
    activity: {
      title: '【活动通知】',
      content: '各位师生：\n\n为丰富校园文化生活，现决定举办以下活动：\n\n活动主题：\n活动时间：\n活动地点：\n参与对象：\n\n请有意参加的师生及时报名。',
      target_role: 'student'
    },
    regulation: {
      title: '【规章制度】',
      content: '各位师生：\n\n为进一步规范校园管理，现将有关规章制度通知如下：\n\n一、\n二、\n三、\n\n请全体师生认真学习并严格遵守。',
      target_role: ''
    },
    holiday: {
      title: '【放假通知】',
      content: '各位师生：\n\n根据学校安排，现将放假事宜通知如下：\n\n放假时间：\n收假时间：\n\n假期期间请注意安全，祝大家假期愉快！',
      target_role: ''
    }
  }
  
  const template = templates[type as keyof typeof templates] || { title: '', content: '', target_role: '' }
  
  noticeForm.value = {
    title: template.title,
    content: template.content,
    target_role: template.target_role
  }
  
  showPublishModal.value = true
}

async function submitNotice() {
  if (!noticeForm.value.title.trim()) {
    ElMessage.warning('请输入公告标题')
    return
  }
  if (!noticeForm.value.content.trim()) {
    ElMessage.warning('请输入公告内容')
    return
  }
  
  try {
    await adminApi.sendAnnouncement({
      title: noticeForm.value.title,
      content: noticeForm.value.content,
      target_role: noticeForm.value.target_role || undefined
    })
    ElMessage.success('公告发布成功')
    showPublishModal.value = false
    // 重置表单
    noticeForm.value = {
      title: '',
      content: '',
      target_role: ''
    }
  } catch (err) {
    console.error('发布公告失败:', err)
    ElMessage.error('发布公告失败，请稍后重试')
  }
}

async function fetchDeptHeadStats() {
  if (!authStore.isDepartmentHead) return
  deptHeadLoading.value = true
  try {
    const [statsRes, attendanceRes, gradeRes, warningRes] = await Promise.all([
      academicStatsApi.getDashboardStats().catch(() => ({ data: null })),
      academicStatsApi.getAttendanceTrend().catch(() => ({ data: [] })),
      academicStatsApi.getGradeDistribution().catch(() => ({ data: null })),
      academicStatsApi.getWarningDistribution().catch(() => ({ data: null })),
    ])
    deptHeadStats.value = statsRes.data
    attendanceTrendData.value = attendanceRes.data || []
    gradeDistributionData.value = gradeRes.data
    warningDistributionData.value = warningRes.data
    await nextTick()
    renderAttendanceTrendChart()
    renderGradeDistributionChart()
    renderWarningDistributionChart()
  } catch (e) {
    console.error('获取系主任统计数据失败', e)
  } finally {
    deptHeadLoading.value = false
  }
}

function generateCheckinReport() {
  ElMessage.info('正在生成考勤报表...')
  const stats = deptHeadStats.value
  const content = `
【考勤报表】
生成时间：${new Date().toLocaleString('zh-CN')}
院系：${authStore.user?.department_name || '-'}

一、考勤概况
- 学生总数：${stats?.total_students || 0}人
- 今日签到：${stats?.today_checkins || 0}人
- 本月签到：${stats?.month_checkins || 0}人次
- 缺勤预警：${stats?.absence_warnings || 0}次

二、考勤趋势（近30天）
${attendanceTrendData.value.map((d: any) => `${d.date}: ${d.checkin_count}人`).join('\n')}

三、预警学生列表
${warningDistributionData.value?.critical_students?.map((s: any) => `- ${s.real_name}(${s.username}): 缺勤${s.absent_count}次, 挂科${s.fail_count}门`).join('\n') || '暂无'}
`
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `考勤报表_${new Date().toISOString().slice(0, 10)}.txt`
  a.click()
  URL.revokeObjectURL(url)
  ElMessage.success('考勤报表已生成')
}

function generateGradeReport() {
  ElMessage.info('正在生成成绩报表...')
  const stats = deptHeadStats.value
  const grade = gradeDistributionData.value
  const content = `
【成绩报表】
生成时间：${new Date().toLocaleString('zh-CN')}
院系：${authStore.user?.department_name || '-'}

一、成绩概况
- 学生总数：${stats?.total_students || 0}人
- 平均分：${stats?.avg_score || 0}分
- 及格率：${stats?.pass_rate || 0}%

二、成绩分布
- 优秀(90+): ${grade?.excellent || 0}人 (${grade?.excellent_rate || 0}%)
- 良好(80-89): ${grade?.good || 0}人 (${grade?.good_rate || 0}%)
- 中等(70-79): ${grade?.medium || 0}人 (${grade?.medium_rate || 0}%)
- 及格(60-69): ${grade?.pass || 0}人 (${grade?.pass_rate || 0}%)
- 不及格(<60): ${grade?.fail || 0}人 (${grade?.fail_rate || 0}%)
`
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `成绩报表_${new Date().toISOString().slice(0, 10)}.txt`
  a.click()
  URL.revokeObjectURL(url)
  ElMessage.success('成绩报表已生成')
}

async function exportCheckinExcel() {
  try {
    ElMessage.info('正在导出考勤Excel...')
    const res: any = await checkinApi.exportCheckinExcel()
    const blob = new Blob([res], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `考勤记录_${new Date().toISOString().slice(0, 10)}.xlsx`
    a.click()
    URL.revokeObjectURL(url)
    ElMessage.success('考勤Excel已导出')
  } catch (e) {
    ElMessage.error('导出失败')
  }
}

async function exportGradeExcel() {
  try {
    ElMessage.info('正在导出成绩Excel...')
    const res: any = await reportApi.exportGradesExcel()
    const blob = new Blob([res], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `成绩记录_${new Date().toISOString().slice(0, 10)}.xlsx`
    a.click()
    URL.revokeObjectURL(url)
    ElMessage.success('成绩Excel已导出')
  } catch (e) {
    ElMessage.error('导出失败')
  }
}

function printReport() {
  window.print()
}

const currentDate = computed(() => {
  const d = new Date()
  const days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  return `${d.getMonth() + 1}月${d.getDate()}日 ${days[d.getDay()]}`
})

const greeting = computed(() => {
  const h = new Date().getHours()
  if (h < 6) return '夜深了'
  if (h < 9) return '早上好'
  if (h < 12) return '上午好'
  if (h < 14) return '中午好'
  if (h < 18) return '下午好'
  if (h < 22) return '晚上好'
  return '夜深了'
})

const welcomeText = computed(() => {
  const map: Record<string, string> = {
    student: '今天也要加油学习哦，每天进步一点点 ✨',
    teacher: '查看学生动态，发布今日任务 📋',
    admin: '平台运行正常，一切尽在掌控 🛡️',
    principal: '纵览全局，引领学校发展 🏫',
    department_head: '关注院系动态，推动教学进步 🏛️',
  }
  return map[authStore.user?.role || ''] || '欢迎使用云学平台'
})

const roleLabel = computed(() => {
  const map: Record<string, string> = { student: '学生', teacher: '老师', admin: '管理员', principal: '校长', department_head: '系主任' }
  return map[authStore.user?.role || ''] || ''
})

const roleIcon = computed(() => {
  const map: Record<string, string> = { student: '🎓', teacher: '👨‍🏫', admin: '👑', principal: '🏫', department_head: '🏛️' }
  return map[authStore.user?.role || ''] || '👤'
})

// 系主任数据概览计算属性
const attendanceRate = computed(() => {
  const stats = deptHeadStats.value
  if (!stats) return '--'
  const rate = ((stats.checked_count || 0) / ((stats.total_count || 1) * 2)) * 100
  return rate.toFixed(1)
})

const avgScore = computed(() => {
  const data = gradeDistributionData.value
  if (!data) return '--'
  return data.avg_score || '--'
})

const excellentRate = computed(() => {
  const data = gradeDistributionData.value
  if (!data) return '--'
  const total = (data.excellent || 0) + (data.good || 0) + (data.medium || 0) + (data.pass || 0) + (data.fail || 0)
  if (total === 0) return '0'
  return (((data.excellent || 0) / total) * 100).toFixed(1)
})

const warningCount = computed(() => {
  const data = warningDistributionData.value
  if (!data) return '--'
  return data.total || 0
})

const gradeDistribution = computed(() => {
  const data = gradeDistributionData.value
  if (!data) {
    return { excellentPercent: 0, goodPercent: 0, mediumPercent: 0, passPercent: 0, failPercent: 0 }
  }
  const total = (data.excellent || 0) + (data.good || 0) + (data.medium || 0) + (data.pass || 0) + (data.fail || 0)
  if (total === 0) {
    return { excellentPercent: 0, goodPercent: 0, mediumPercent: 0, passPercent: 0, failPercent: 0 }
  }
  return {
    excellentPercent: ((data.excellent || 0) / total * 100).toFixed(1),
    goodPercent: ((data.good || 0) / total * 100).toFixed(1),
    mediumPercent: ((data.medium || 0) / total * 100).toFixed(1),
    passPercent: ((data.pass || 0) / total * 100).toFixed(1),
    failPercent: ((data.fail || 0) / total * 100).toFixed(1),
  }
})

const warningTypes = computed(() => {
  const data = warningDistributionData.value
  if (!data || !data.by_type) {
    return []
  }
  const iconMap: Record<string, string> = { attendance: '⏰', grade: '📉', behavior: '🚫' }
  const nameMap: Record<string, string> = { attendance: '考勤预警', grade: '成绩预警', behavior: '行为预警' }
  return data.by_type.map((item: any) => ({
    type: item.type,
    icon: iconMap[item.type] || '⚠️',
    name: nameMap[item.type] || item.type,
    count: item.count || 0,
  }))
})

const dataCards = computed(() => {
  if (authStore.isStudent) {
    return [
      { icon: '⏰', label: '签到提醒', value: checkinReminder.value, gradient: 'linear-gradient(135deg,#6366f1,#8b5cf6)', action: 'checkin' },
      { icon: '📊', label: '学习进度', value: learningProgress.value, gradient: 'linear-gradient(135deg,#4facfe,#00f2fe)' },
      { icon: '🎯', label: '待提交作业', value: pendingCount.value, gradient: 'linear-gradient(135deg,#43e97b,#38f9d7)', action: 'pendingAssignments' },
    ]
  } else if (authStore.isAdmin) {
    return [
      { icon: '🏫', label: '学校总数', value: myStats.value?.schools || 0, gradient: 'linear-gradient(135deg,#667eea,#764ba2)', link: '/admin/schools' },
      { icon: '🎓', label: '学生总数', value: myStats.value?.students || 0, gradient: 'linear-gradient(135deg,#f093fb,#f5576c)', link: '/admin/users' },
      { icon: '👨‍🏫', label: '老师总数', value: myStats.value?.teachers || 0, gradient: 'linear-gradient(135deg,#fa709a,#fee140)', link: '/admin/users' },
    ]
  } else if (authStore.isTeacher || authStore.isPrincipal || authStore.isDepartmentHead) {
    return [
      { icon: '👥', label: '学生总数', value: myStats.value?.students || 0, gradient: 'linear-gradient(135deg,#6366f1,#8b5cf6)', action: 'studentList' },
      { icon: '👨‍🏫', label: '老师总数', value: myStats.value?.teachers || 0, gradient: 'linear-gradient(135deg,#f093fb,#f5576c)', action: 'teacherList' },
      { icon: '⚠️', label: '缺勤预警', value: myStats.value?.absentees || 0, gradient: 'linear-gradient(135deg,#ef4444,#f87171)', action: 'absenceWarningList' },
      { icon: '🔔', label: '消息通知', value: notifStore.unreadCount, gradient: 'linear-gradient(135deg,#30cfd0,#330867)', action: 'notifications' },
    ]
  } else {
    return []
  }
})

const quickActions = computed(() => {
  if (authStore.isAdmin) {
    return [
      { path: '/admin/users', title: '账号管理', desc: '管理用户角色与状态', icon: '👥', color: '#8b5cf6' },
      { path: '/admin/tools', title: '管理工具', desc: '公告、导出、批量操作', icon: '🛠️', color: '#f59e0b' },
    ]
  }
  const base = [
    { path: '/checkin', title: '打卡签到', desc: '完成今日打卡任务', icon: '⏰', color: '#6366f1' },
    { path: '/learning', title: '学习中心', desc: '浏览专区学习资料', icon: '📖', color: '#8b5cf6' },
    { path: '/assignments', title: '作业提交', desc: '查看并提交作业', icon: '📄', color: '#06b6d4' },
    { path: '/notifications', title: '消息通知', desc: '查看最新消息', icon: '🔔', color: '#10b981' },
  ]
  if (authStore.isTeacher || authStore.isPrincipal || authStore.isDepartmentHead) {
    base.push({ path: '/assignments', title: '作业管理', desc: '发布与管理作业', icon: '📄', color: '#f59e0b' })
  }
  return base
})

function notifColorRaw(type: string) {
  const map: Record<string, string> = { checkin: '#6366f1', assignment: '#f59e0b', grade: '#10b981', system: '#06b6d4' }
  return map[type] || '#909399'
}

function notifIcon(type: string) {
  const map: Record<string, string> = { checkin: '⏰', assignment: '📝', grade: '🏆', system: '📢' }
  return map[type] || '📢'
}

function formatTime(time: string) {
  const d = new Date(time)
  const now = new Date()
  const diff = now.getTime() - d.getTime()
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
  return d.toLocaleDateString('zh-CN')
}

function handleNotifClick(n: any) {
  if (!n.is_read) n.is_read = true
  if (n.type === 'assignment' || n.type === 'grade') router.push(`/assignments/${n.related_id}`)
  else if (n.type === 'checkin') router.push('/checkin')
}

onMounted(async () => {
  dismissedWarningId.value = localStorage.getItem('dismissedWarningId')
  
  notifStore.startPolling()
  
  try {
    const notifRes: any = await notificationApi.getList({ pageSize: 8 })
    notifications.value = notifRes.data?.list || []

    if (authStore.isStudent) {
      const [, checkinRes, assignRes] = await Promise.all([
        statsStore.refreshLearning(true),
        checkinApi.getTodayStatus().catch(() => ({ data: null })),
        assignmentApi.getAssignments().catch(() => ({ data: [] })),
      ])
      todayCheckin.value = (checkinRes as any)?.data || null
      const allAssignments = ((assignRes as any)?.data || []) as any[]
      pendingAssignments.value = allAssignments.filter((a: any) => !a.submission_id && !a.is_expired)
      const summary = statsStore.getSummary()
      myStats.value = {
        completed: summary.completed,
        total: learningStatsTotal.value,
        duration: summary.duration,
      }
      checkinApi.getMyAbsenceWarning().then((res: any) => {
        absenceWarning.value = res.data
        if (res.data?.is_warning) {
          const currentWarningId = res.data.absent_dates?.join(',') || ''
          if (dismissedWarningId.value !== currentWarningId) {
            showAbsenceWarning.value = true
          }
        }
      }).catch(() => {})
    } else if (authStore.isAdmin) {
      const adminRes: any = await statsApi.getAdminOverview().catch(() => ({ data: {} }))
      const admin = adminRes.data || {}
      myStats.value = { classes: admin.total_classes || 0, students: admin.total_students || 0, teachers: admin.total_teachers || 0, schools: admin.total_schools || 0, checkins: admin.today_checkins || 0 }
      try {
        const trendRes: any = await adminApi.getPlatformTrend()
        trendData.value = trendRes.data
        await nextTick()
        renderRoleChart(trendRes.data.role_distribution || [])
        renderZoneChart(trendRes.data.zone_stats || [])
        renderTrendChart()
      } catch {}
    } else if (authStore.isTeacher || authStore.isPrincipal || authStore.isDepartmentHead) {
      const overviewRes: any = await statsApi.getTeacherOverview().catch(() => ({ data: {} }))
      const absenceRes: any = await checkinApi.getAbsenceWarningList().catch(() => ({ data: [] }))
      const ov = overviewRes.data || {}
      myStats.value = {
        students: ov.student_count || 0,
        teachers: ov.teacher_count || 0,
        pending: ov.pending_grade || 0,
        absentees: (absenceRes.data || []).length || 0,
        assignments: ov.assignment_count || 0,
        materials: ov.material_count || 0,
      }
      absenceWarningList.value = absenceRes.data || []
    }

    if (authStore.isDepartmentHead) {
      await fetchDeptHeadStats()
    }

    if (authStore.isPrincipal) {
      await nextTick()
      await fetchGenderStats()
    }
  } catch {}
})

onUnmounted(() => {
  notifStore.stopPolling()
})

async function fetchGenderStats() {
  try {
    const res: any = await statsApi.getStudentGenderStats()
    const data = res.data || { male_count: 0, female_count: 0, total_count: 0 }
    renderGenderChart(data)
  } catch (e) {
    console.error('获取性别统计失败', e)
  }
}

function renderGenderChart(data: any) {
  if (!genderChartRef.value) return
  
  const chart = echarts.init(genderChartRef.value)
  const maleCount = Number(data.male_count) || 0
  const femaleCount = Number(data.female_count) || 0
  const totalCount = maleCount + femaleCount
  
  const malePercent = totalCount > 0 ? ((maleCount / totalCount) * 100).toFixed(1) : '0'
  const femalePercent = totalCount > 0 ? ((femaleCount / totalCount) * 100).toFixed(1) : '0'
  
  const option = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'item',
      formatter: '{b}: {c}人 ({d}%)',
      textStyle: {
        fontSize: 14,
        fontWeight: 'bold'
      }
    },
    graphic: [
      {
        type: 'text',
        left: '20%',
        top: '5%',
        style: {
          text: `男生 ${maleCount}人 (${malePercent}%)`,
          fontSize: 14,
          fontWeight: 'bold',
          fill: '#3b82f6'
        }
      },
      {
        type: 'text',
        left: '58%',
        top: '5%',
        style: {
          text: `女生 ${femaleCount}人 (${femalePercent}%)`,
          fontSize: 14,
          fontWeight: 'bold',
          fill: '#ec4899'
        }
      }
    ],
    legend: {
      orient: 'horizontal',
      bottom: '3%',
      left: 'center',
      data: ['男生', '女生'],
      textStyle: {
        fontSize: 13,
        fontWeight: 'bold',
        color: '#333'
      },
      itemWidth: 14,
      itemHeight: 14,
      itemGap: 16
    },
    series: [
      {
        name: '性别比例',
        type: 'pie',
        radius: ['40%', '75%'],
        center: ['50%', '50%'],
        avoidLabelOverlap: true,
        containLabel: true,
        itemStyle: {
          borderRadius: 8,
          borderColor: '#fff',
          borderWidth: 3
        },
        label: {
          show: false
        },
        labelLine: {
          show: false
        },
        emphasis: {
          label: {
            show: true,
            fontSize: 16,
            fontWeight: 'bold',
            color: '#1a1a1a',
            formatter: '{b}\n{c}人\n{d}%'
          },
          itemStyle: {
            shadowBlur: 15,
            shadowOffsetX: 0,
            shadowOffsetY: 0,
            shadowColor: 'rgba(0, 0, 0, 0.3)'
          }
        },
        data: [
          { value: maleCount, name: '男生', itemStyle: { color: '#3b82f6' } },
          { value: femaleCount, name: '女生', itemStyle: { color: '#ec4899' } }
        ]
      }
    ]
  }
  
  chart.setOption(option)
  
  const resizeObserver = new ResizeObserver(() => {
    chart.resize()
  })
  resizeObserver.observe(genderChartRef.value)
}
</script>

<style scoped>
.dashboard { width: 100%; }

.welcome-banner {
  background: #0f172a;
  border-radius: 12px;
  padding: 28px 32px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
  position: relative;
  overflow: hidden;
}

.welcome-banner.banner-student { background: linear-gradient(135deg, #064e3b, #065f46); }
.welcome-banner.banner-teacher { background: linear-gradient(135deg, #451a03, #78350f); }
.welcome-banner.banner-principal { background: linear-gradient(135deg, #7f1d1d, #991b1b); }
.welcome-banner.banner-department_head { background: linear-gradient(135deg, #1e3a5f, #1e40af); }

.banner-deco1, .banner-deco2, .banner-deco3 { display: none; }
.banner-left { position: relative; z-index: 1; }
.greeting-row { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
.greeting-text { font-size: 22px; font-weight: 700; color: #fff; letter-spacing: -0.3px; }
.greeting-wave { font-size: 22px; }
.greeting-sub { font-size: 13px; color: rgba(255,255,255,0.6); margin-bottom: 4px; }
.greeting-date { font-size: 12px; color: rgba(255,255,255,0.4); }

.role-pill {
  padding: 6px 16px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  position: relative; z-index: 1;
  letter-spacing: 0.5px;
}
.role-student { background: rgba(16,185,129,0.15); color: #6ee7b7; border: 1px solid rgba(16,185,129,0.2); }
.role-teacher { background: rgba(245,158,11,0.15); color: #fcd34d; border: 1px solid rgba(245,158,11,0.2); }
.role-admin { background: rgba(59,130,246,0.15); color: #93c5fd; border: 1px solid rgba(59,130,246,0.2); }
.role-principal { background: rgba(239,68,68,0.15); color: #fca5a5; border: 1px solid rgba(239,68,68,0.2); }
.role-department_head { background: rgba(59,130,246,0.15); color: #93c5fd; border: 1px solid rgba(59,130,246,0.2); }

.stats-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 16px;
  margin-bottom: 20px;
}

.stat-card {
  border-radius: 10px;
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 14px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.08);
  transition: all 0.15s;
  border: 1px solid transparent;
}
.stat-card.clickable { cursor: pointer; }
.stat-card.clickable:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,0.12); }

.stat-emoji { font-size: 28px; flex-shrink: 0; }
.stat-info { flex: 1; }
.stat-value { font-size: 24px; font-weight: 700; color: #fff; line-height: 1; margin-bottom: 4px; }
.stat-label { font-size: 12px; color: rgba(255,255,255,0.7); font-weight: 500; }
.stat-arrow { font-size: 16px; color: rgba(255,255,255,0.5); }

/* ===== 主体两栏 ===== */
.body-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  align-items: start;
  height: 500px;
}
.body-grid--full {
  grid-template-columns: 1fr;
}

.col-left, .col-right {
  background: var(--bg-card);
  border-radius: var(--radius-md);
  padding: 20px;
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-sm);
  min-height: 475px;
}

.col-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border-light);
}
.col-title {
  font-size: 14px;
  font-weight: 600;
  color: #1f2937;
  padding-left: 10px;
  border-left: 3px solid #1d4ed8;
}
.see-all {
  background: none; border: none;
  font-size: 12px; color: #1d4ed8;
  cursor: pointer; font-weight: 500;
  padding: 4px 8px; border-radius: 4px;
  transition: background 0.15s;
}
.see-all:hover { background: #eff6ff; }

.quick-list { display: flex; flex-direction: column; gap: 4px; }

.quick-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.15s;
  border: 1px solid transparent;
}
.quick-item:hover {
  background: #f9fafb;
  border-color: #e5e7eb;
}

.quick-icon-box {
  width: 40px; height: 40px;
  border-radius: 8px;
  background: #eff6ff;
  display: flex; align-items: center; justify-content: center;
  font-size: 20px;
  flex-shrink: 0;
}
.quick-text { flex: 1; }
.quick-name { font-size: 13px; font-weight: 600; color: #1f2937; margin-bottom: 1px; }
.quick-hint { font-size: 12px; color: #9ca3af; }
.quick-chevron { font-size: 18px; color: #d1d5db; }

.notif-list { display: flex; flex-direction: column; gap: 4px; }

.empty-notif {
  display: flex; flex-direction: column;
  align-items: center; justify-content: center;
  padding: 40px 20px; text-align: center;
}
.empty-icon { font-size: 40px; margin-bottom: 10px; opacity: 0.3; }
.empty-text { font-size: 13px; font-weight: 500; color: #9ca3af; margin-bottom: 4px; }
.empty-hint { font-size: 12px; color: #d1d5db; line-height: 1.5; max-width: 200px; }

.notif-item {
  display: flex; align-items: flex-start; gap: 10px;
  padding: 10px; border-radius: 8px;
  cursor: pointer; transition: all 0.15s; position: relative;
}
.notif-item:hover { background: #f9fafb; }
.notif-item.unread { background: #eff6ff; }

.notif-icon-box {
  width: 34px; height: 34px; border-radius: 8px;
  background: #f3f4f6; display: flex; align-items: center; justify-content: center;
  font-size: 16px; flex-shrink: 0;
}
.notif-body { flex: 1; min-width: 0; }
.notif-title { font-size: 13px; font-weight: 600; color: #1f2937; margin-bottom: 2px; }
.notif-text {
  font-size: 12px; color: #6b7280; line-height: 1.4;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.notif-time { font-size: 11px; color: #d1d5db; margin-top: 3px; }
.notif-dot {
  width: 7px; height: 7px; border-radius: 50%;
  background: #1d4ed8; flex-shrink: 0; margin-top: 4px;
}

/* 响应式 */
@media (max-width: 900px) {
  .stats-row { grid-template-columns: repeat(2, 1fr); }
  .body-grid { grid-template-columns: 1fr; }
}
@media (max-width: 600px) {
  .welcome-banner { flex-direction: column; gap: 16px; padding: 24px 20px; }
  .stats-row { grid-template-columns: repeat(2, 1fr); gap: 10px; }
}

.sl-dialog :deep(.el-dialog__body) { padding: 0 !important; }
.sl-page { min-height: 100vh; background: #f0f2f5; display: flex; flex-direction: column; }
.sl-topbar { background: #0f172a; color: #fff; padding: 16px 24px; display: flex; align-items: center; justify-content: space-between; flex-shrink: 0; }
.sl-topbar-left { display: flex; align-items: center; gap: 12px; }
.sl-topbar-icon { font-size: 28px; width: 44px; height: 44px; background: rgba(255,255,255,.08); border-radius: 10px; display: flex; align-items: center; justify-content: center; }
.sl-topbar-title { font-size: 18px; font-weight: 600; letter-spacing: -0.3px; }
.sl-topbar-sub { font-size: 12px; color: rgba(255,255,255,.5); margin-top: 2px; }
.sl-topbar-right { display: flex; align-items: center; gap: 8px; }
.sl-stat-pill { padding: 4px 12px; border-radius: 4px; font-size: 12px; font-weight: 500; }
.sl-pill-normal { background: rgba(16,185,129,.2); color: #6ee7b7; }
.sl-pill-warn { background: rgba(245,158,11,.2); color: #fcd34d; }
.sl-pill-fail { background: rgba(239,68,68,.2); color: #fca5a5; }
.sl-close-btn { width: 32px; height: 32px; border-radius: 6px; border: 1px solid rgba(255,255,255,.15); background: rgba(255,255,255,.06); color: #fff; font-size: 14px; cursor: pointer; transition: background .15s; display: flex; align-items: center; justify-content: center; }
.sl-close-btn:hover { background: rgba(255,255,255,.12); }
.sl-clear-btn { padding: 6px 14px; border-radius: 6px; border: none; background: #d97706; color: #fff; font-size: 13px; font-weight: 500; cursor: pointer; transition: opacity .15s; display: flex; align-items: center; gap: 6px; }
.sl-clear-btn:hover:not(:disabled) { opacity: 0.9; }
.sl-clear-btn:disabled { opacity: 0.6; cursor: not-allowed; }
.sl-loading { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; color: #6b7280; font-size: 14px; }
.sl-empty { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.sl-empty-icon { font-size: 48px; margin-bottom: 10px; }
.sl-empty-text { font-size: 14px; color: #9ca3af; }
.sl-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 16px; padding: 24px; }
.sl-card { background: var(--bg-card); border-radius: var(--radius-md); overflow: hidden; box-shadow: var(--shadow-sm); transition: box-shadow .15s; display: flex; border: 1px solid var(--border-color); }
.sl-card:hover { box-shadow: 0 4px 12px rgba(0,0,0,.08); }
.sl-card-failed .sl-card-accent { background: #ef4444; }
.sl-card-warn .sl-card-accent { background: #f59e0b; }
.sl-card:not(.sl-card-failed):not(.sl-card-warn) .sl-card-accent { background: #10b981; }
.sl-card-accent { width: 4px; flex-shrink: 0; }
.sl-card-body { flex: 1; padding: 16px 18px; }
.sl-card-row1 { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }
.sl-avatar { width: 38px; height: 38px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: 600; color: #fff; flex-shrink: 0; }
.avatar-ok { background: #059669; }
.avatar-warn { background: #d97706; }
.avatar-fail { background: #dc2626; }
.sl-main-info { flex: 1; min-width: 0; }
.sl-name-row { display: flex; align-items: center; gap: 8px; }
.sl-name { font-size: 14px; font-weight: 600; color: #111827; }
.sl-badge { font-size: 11px; padding: 2px 6px; border-radius: 4px; font-weight: 500; white-space: nowrap; }
.sl-badge-ok { background: #ecfdf5; color: #059669; }
.sl-badge-warn { background: #fffbeb; color: #d97706; }
.sl-badge-fail { background: #fef2f2; color: #dc2626; }
.sl-meta { font-size: 12px; color: #9ca3af; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sl-card-row2 { display: flex; gap: 6px; margin-bottom: 12px; }
.sl-info-chip { flex: 1; background: #f9fafb; border-radius: 6px; padding: 6px 8px; text-align: center; }
.sl-chip-label { display: block; font-size: 10px; color: #9ca3af; margin-bottom: 1px; }
.sl-chip-val { display: block; font-size: 12px; font-weight: 600; color: #374151; }
.chip-danger { background: #fef2f2; }
.chip-danger .sl-chip-val { color: #ef4444; }
.chip-warn { background: #fffbeb; }
.chip-warn .sl-chip-val { color: #f59e0b; }
.sl-progress-bar { height: 4px; background: #f3f4f6; border-radius: 2px; overflow: hidden; }
.sl-progress-fill { height: 100%; border-radius: 2px; transition: width .4s ease; }
.fill-ok { background: #10b981; }
.fill-warn { background: #f59e0b; }
.fill-fail { background: #ef4444; }
.sl-progress-labels { display: flex; justify-content: space-between; font-size: 10px; color: #d1d5db; margin-top: 3px; }

.empty-pending { text-align: center; padding: 40px 0; }
.empty-pending-icon { font-size: 40px; margin-bottom: 10px; }
.empty-pending-text { font-size: 14px; color: #9ca3af; }
.pending-list { display: flex; flex-direction: column; gap: 8px; max-height: 400px; overflow-y: auto; }
.pending-item { padding: 12px 14px; background: #f9fafb; border-radius: 8px; cursor: pointer; transition: background .15s; border: 1px solid #f3f4f6; }
.pending-item:hover { background: #f3f4f6; }
.pending-item-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px; }
.pending-item-title { font-size: 13px; font-weight: 600; color: #111827; }
.pending-item-meta { display: flex; gap: 16px; font-size: 12px; color: #9ca3af; }

.charts-grid .chart-card {
  background: var(--bg-card); border-radius: var(--radius-md); padding: 20px;
  border: 1px solid var(--border-color); width: 300px; overflow: hidden;
}
.chart-title {
  font-size: 13px; font-weight: 600; color: var(--text-primary);
  margin-bottom: 12px; padding-left: 10px;
  border-left: 3px solid var(--brand-primary);
}

/* ===== 系主任简洁视图样式 ===== */
.stats-overview {
  display: flex;
  gap: 32px;
  margin-bottom: 20px;
  justify-content: center;
  align-items: flex-start;
}

.stat-column {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 220px;
  flex-shrink: 0;
}

.stat-item {
  background: linear-gradient(145deg, #667eea 0%, #764ba2 100%);
  border-radius: 16px;
  padding: 20px 24px;
  text-align: center;
  border: none;
  box-shadow: 0 10px 40px rgba(102, 126, 234, 0.3);
  position: relative;
  overflow: hidden;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
  min-height: 120px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.stat-item::before {
  content: '';
  position: absolute;
  top: -50%;
  right: -50%;
  width: 100px;
  height: 100px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 50%;
  animation: float 3s ease-in-out infinite;
}

.stat-item::after {
  content: '';
  position: absolute;
  bottom: -30%;
  left: -30%;
  width: 80px;
  height: 80px;
  background: rgba(255, 255, 255, 0.08);
  border-radius: 50%;
  animation: float 4s ease-in-out infinite 1.5s;
}

.stat-item:hover {
  transform: translateY(-5px);
  box-shadow: 0 15px 50px rgba(102, 126, 234, 0.4);
}

@keyframes float {
  0%, 100% { transform: scale(1) rotate(0deg); opacity: 0.5; }
  50% { transform: scale(1.2) rotate(180deg); opacity: 0.8; }
}

.stat-icon {
  font-size: 32px;
  margin-bottom: 8px;
  animation: pulse 2s ease-in-out infinite;
  height: 40px;
}

@keyframes pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.1); }
}

.stat-value {
  font-size: 42px;
  font-weight: 800;
  color: #ffffff;
  margin-bottom: 8px;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
  letter-spacing: -1px;
}

.stat-value.warning {
  color: #ffd43b;
}

.stat-label {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.9);
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 2px;
}

.charts-grid-simple {
  display: grid;
  grid-template-columns: repeat(2, minmax(300px, 1fr));
  gap: 32px;
  flex: 1;
  min-width: 500px;
  max-width: 800px;
}

.chart-card-simple {
  background: var(--bg-card);
  border-radius: var(--radius-md);
  padding: 28px;
  border: 1px solid var(--border-color);
  min-height: 220px;
}

.chart-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;
}

.chart-icon {
  font-size: 22px;
}

.chart-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  padding-left: 0;
  margin-bottom: 0;
  border-left: none;
}

.grade-bars {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.grade-bar {
  display: flex;
  align-items: center;
  gap: 16px;
}

.bar-fill {
  flex: 1;
  height: 22px;
  border-radius: 11px;
  transition: width 0.5s ease;
}

.bar-fill.excellent { background: #10b981; }
.bar-fill.good { background: #6366f1; }
.bar-fill.medium { background: #f59e0b; }
.bar-fill.pass { background: #8b5cf6; }
.bar-fill.fail { background: #ef4444; }

.bar-label {
  font-size: 13px;
  color: var(--text-secondary);
  width: 80px;
  flex-shrink: 0;
}

.grade-scale {
  margin-top: 16px;
  font-size: 12px;
  color: var(--text-muted);
  text-align: center;
}

.warning-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.warning-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px;
  background: #f9fafb;
  border-radius: 10px;
}

.warning-icon {
  font-size: 20px;
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fff;
  border-radius: 8px;
}

.warning-info {
  flex: 1;
}

.warning-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 2px;
}

.warning-count {
  font-size: 12px;
  color: #ef4444;
  font-weight: 600;
}

.chart-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.grade-score-lines {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 12px;
  margin-bottom: 12px;
}

.score-line {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: var(--text-secondary);
}

.score-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.absence-warning-banner {
  display: flex; align-items: center; gap: 12px;
  background: #fffbeb; border: 1px solid #fbbf24;
  border-radius: 8px; padding: 12px 16px; margin-bottom: 16px;
}
.warning-icon-box { font-size: 24px; flex-shrink: 0; }
.warning-body { flex: 1; }
.warning-title-text { font-size: 14px; font-weight: 600; color: #92400e; margin-bottom: 2px; }
.warning-desc { font-size: 13px; color: #78350f; line-height: 1.5; }
.warning-action {
  flex-shrink: 0; background: #d97706; color: #fff; border: none;
  border-radius: 6px; padding: 6px 14px; font-size: 13px; font-weight: 500;
  cursor: pointer; transition: opacity .15s;
}
.warning-action:hover { opacity: 0.9; }

.warning-count { background: #ef4444; color: #fff; border-radius: 4px; padding: 2px 8px; font-size: 11px; font-weight: 600; }
.warning-list { display: flex; flex-direction: column; gap: 8px; }
.warning-student-item { background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 10px 12px; }
.warning-student-info { display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px; }
.warning-student-name { font-size: 13px; font-weight: 600; color: #991b1b; }
.warning-student-meta {
  font-size: 12px;
  color: #b91c1c;
}
.warning-student-dates {
  display: flex;
  flex-wrap: wrap;
  gap: 2px;
}

.dept-head-section {
  width: 100%;
}
.section-header {
  margin-bottom: 16px;
}
.section-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}
.section-title { font-size: 16px; font-weight: 600; color: var(--text-primary); }
.section-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.charts-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 16px; }
.report-actions-row { display: flex; flex-direction: column; gap: 8px; padding: 12px 16px; background: var(--bg-card); border-radius: var(--radius-md); border: 1px solid var(--border-color); align-items: center; min-height: 120px; }
.charts-grid .chart-card {
  background: var(--bg-card); border-radius: var(--radius-md); padding: 20px;
  border: 1px solid var(--border-color); width: 300px; overflow: hidden;
}
.chart-title {
  font-size: 13px; font-weight: 600; color: var(--text-primary);
  margin-bottom: 14px; padding-left: 10px;
  border-left: 3px solid var(--brand-primary);
}
.charts-grid .chart-card:nth-child(3) canvas {
  left: -40px !important;
}
.report-actions-row .action-btn {
  width: 190px;
}
@media (max-width: 768px) {
  .charts-grid {
    grid-template-columns: 1fr;
  }
}

.notice-card {
  background: var(--bg-card); border-radius: var(--radius-md); padding: 20px;
  border: 1px solid var(--border-color); box-shadow: var(--shadow-sm);
}
.notice-header { display: flex; align-items: center; gap: 10px; margin-bottom: 16px; padding-bottom: 12px; border-bottom: 1px solid var(--border-light); }
.notice-icon { font-size: 20px; }
.notice-title { font-size: 14px; font-weight: 600; color: var(--text-primary); padding-left: 8px; border-left: 3px solid var(--accent-amber); }
.notice-content { display: flex; flex-direction: column; gap: 8px; margin-bottom: 16px; }
.notice-item { display: flex; align-items: center; gap: 10px; padding: 10px 12px; background: #fffbeb; border-radius: 8px; transition: background .15s; }
.notice-item:hover { background: #fef3c7; }
.notice-bullet { font-size: 16px; flex-shrink: 0; }
.notice-text { font-size: 13px; font-weight: 500; color: #78350f; }
.notice-btn {
  width: 100%; padding: 10px; background: #d97706; color: #fff;
  border: none; border-radius: 8px; font-size: 13px; font-weight: 500;
  cursor: pointer; transition: opacity .15s;
}
.notice-btn:hover { opacity: 0.9; }

.modal-overlay {
  position: fixed; top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0,0,0,0.4); display: flex; align-items: center;
  justify-content: center; z-index: 1000;
}
.modal-content { background: var(--bg-card); border-radius: var(--radius-lg); width: 90%; max-width: 480px; box-shadow: var(--shadow-lg); }
.modal-header { display: flex; justify-content: space-between; align-items: center; padding: 18px 24px; border-bottom: 1px solid var(--border-color); }
.modal-header h3 { margin: 0; font-size: 16px; font-weight: 600; color: var(--text-primary); }
.modal-close { background: none; border: none; font-size: 20px; color: var(--text-muted); cursor: pointer; padding: 0; line-height: 1; }
.modal-close:hover { color: var(--text-secondary); }
.modal-body { padding: 24px; }
.modal-body .form-group { margin-bottom: 16px; }
.modal-body .form-group label { display: block; font-size: 13px; font-weight: 500; color: var(--text-primary); margin-bottom: 6px; }
.modal-body .form-group input,
.modal-body .form-group textarea,
.modal-body .form-group select {
  width: 100%; padding: 10px 12px; border: 1px solid #d1d5db;
  border-radius: 6px; font-size: 14px; box-sizing: border-box; transition: border-color 0.15s;
}
.modal-body .form-group input:focus,
.modal-body .form-group textarea:focus,
.modal-body .form-group select:focus { outline: none; border-color: #1d4ed8; box-shadow: 0 0 0 3px rgba(29,78,216,0.1); }
.modal-body .form-group textarea { resize: vertical; min-height: 80px; }
.modal-footer { display: flex; justify-content: flex-end; gap: 10px; padding: 14px 24px; border-top: 1px solid #e5e7eb; }
.btn-cancel { padding: 8px 20px; background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 6px; font-size: 13px; color: #374151; cursor: pointer; transition: background .15s; }
.btn-cancel:hover { background: #f3f4f6; }
.btn-submit { padding: 8px 20px; background: #1d4ed8; border: none; border-radius: 6px; font-size: 13px; color: #fff; cursor: pointer; transition: opacity .15s; }
.btn-submit:hover { opacity: 0.9; }

.gender-chart-container { display: flex; flex-direction: column; height: 100%; }
.gender-chart-container .chart-card { flex: 1; display: flex; flex-direction: column; height: 100%; min-height: 320px; }
.gender-chart { flex: 1; width: 100%; min-height: 260px; }

@media (max-width: 900px) {}
</style>
