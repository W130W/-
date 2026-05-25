<template>
  <div class="page-container">
    <div class="page-header">
      <div class="header-left" v-if="authStore.isStudent">
        <h2>考勤打卡</h2>
        <p class="header-sub">每日准时签到，记录出勤情况</p>
      </div>
    </div>

    <!-- ========== 学生端：每日打卡 ========== -->
    <template v-if="authStore.isStudent">
      <div class="date-bar">
        <span class="date-text">{{ todayStatus.date }}</span>
        <span class="time-text">{{ currentTime }}</span>
      </div>

      <div class="checkin-grid">
        <!-- 上午打卡卡片 -->
        <div class="checkin-card morning" :class="{ done: todayStatus.morning?.checked }">
          <div class="card-accent-bar"></div>
          <div class="card-header">
            <div class="card-icon-wrap morning-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>
            </div>
            <el-tag v-if="todayStatus.morning?.checked" type="success" size="small">已签到</el-tag>
            <el-tag v-else-if="todayStatus.morning?.in_window" type="success" size="small" effect="dark">签到中</el-tag>
            <el-tag v-else type="info" size="small">未开放</el-tag>
          </div>
          <div class="card-title">上午签到</div>
          <div v-if="todayStatus.morning?.checked" class="card-info">
            <div class="checkin-time">签到时间：{{ formatTime(todayStatus.morning.checkin_time) }}</div>
          </div>
          <div v-else class="card-action">
            <button
              class="checkin-btn morning-btn"
              :class="{ disabled: !todayStatus.morning?.in_window }"
              :disabled="!todayStatus.morning?.in_window"
              @click="openCheckinDialog('morning')"
            >
              {{ todayStatus.morning?.in_window ? '立即签到' : '不在签到时段' }}
            </button>
          </div>
        </div>

        <!-- 下午打卡卡片 -->
        <div class="checkin-card afternoon" :class="{ done: todayStatus.afternoon?.checked }">
          <div class="card-accent-bar"></div>
          <div class="card-header">
            <div class="card-icon-wrap afternoon-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 18a5 5 0 0 0-10 0"/><path d="M12 9V2"/><path d="M4.22 10.22l1.42 1.42"/><path d="M1 18h2"/><path d="M21 18h2"/><path d="M18.36 11.64l1.42-1.42"/><path d="M23 22H1"/><path d="M16 5l-4 4-4-4"/></svg>
            </div>
            <el-tag v-if="todayStatus.afternoon?.checked" type="success" size="small">已签到</el-tag>
            <el-tag v-else-if="todayStatus.afternoon?.in_window" type="success" size="small" effect="dark">签到中</el-tag>
            <el-tag v-else type="info" size="small">未开放</el-tag>
          </div>
          <div class="card-title">下午签到</div>
          <div v-if="todayStatus.afternoon?.checked" class="card-info">
            <div class="checkin-time">签到时间：{{ formatTime(todayStatus.afternoon.checkin_time) }}</div>
          </div>
          <div v-else class="card-action">
            <button
              class="checkin-btn afternoon-btn"
              :class="{ disabled: !todayStatus.afternoon?.in_window }"
              :disabled="!todayStatus.afternoon?.in_window"
              @click="openCheckinDialog('afternoon')"
            >
              {{ todayStatus.afternoon?.in_window ? '立即签到' : '不在签到时段' }}
            </button>
          </div>
        </div>
      </div>

      <!-- 打卡统计 -->
      <div class="stats-section">
        <h3 class="section-title">近期签到统计</h3>

        <!-- 打卡日历 -->
        <div class="calendar-nav">
          <button class="cal-nav-btn" @click="calOffset--">&lt;</button>
          <span class="cal-nav-title">{{ calYear }}年{{ calMonth }}月</span>
          <button class="cal-nav-btn" @click="calOffset++">&gt;</button>
        </div>
        <div class="calendar-grid">
          <div class="cal-weekday" v-for="w in ['一','二','三','四','五','六','日']" :key="w">{{ w }}</div>
          <div
            v-for="(cell, idx) in calCells"
            :key="idx"
            :class="['cal-day', { 'cal-empty': !cell.day, 'cal-today': cell.isToday }]"
          >
            <template v-if="cell.day">
              <span class="cal-day-num">{{ cell.day }}</span>
              <div class="cal-day-status">
                <div :class="['cal-status-row', cell.morning]">
                  <span class="cal-period-label">上午</span>
                  <span class="cal-status-dot"></span>
                </div>
                <div :class="['cal-status-row', cell.afternoon]">
                  <span class="cal-period-label">下午</span>
                  <span class="cal-status-dot"></span>
                </div>
              </div>
            </template>
          </div>
        </div>
        <div class="cal-legend">
          <span class="cal-legend-item"><span class="cal-dot checked"></span>已打卡</span>
          <span class="cal-legend-item"><span class="cal-dot absent"></span>缺勤</span>
          <span class="cal-legend-item"><span class="cal-dot leave"></span>请假</span>
          <span class="cal-legend-item"><span class="cal-dot future"></span>未到</span>
        </div>
      </div>
    </template>

    <!-- ========== 老师/管理员端：月度打卡统计 ========== -->
    <template v-else>
      <div class="monthly-container">
        <div class="monthly-toolbar">
          <div class="toolbar-left">
            <span v-if="monthlyData.school_name" class="org-tag">{{ monthlyData.school_name }}</span>
            <span v-if="monthlyData.department_name" class="org-tag">{{ monthlyData.department_name }}</span>
            <span v-if="monthlyData.direction_name" class="org-tag">{{ monthlyData.direction_name }}</span>
            <span class="toolbar-info">共 {{ monthlyData.students?.length || 0 }} 名学生</span>
          </div>
          <div class="toolbar-right">
            <div class="legend-item"><span class="legend-dot checked-dot"></span>已打卡</div>
            <div class="legend-item"><span class="legend-dot absent-dot"></span>缺勤</div>
            <div class="legend-item"><span class="legend-dot leave-dot"></span>请假</div>
            <button v-if="authStore.isTeacher || authStore.isPrincipal || authStore.isDepartmentHead" class="export-btn" @click="handleExportCheckin">导出签到</button>
          </div>
        </div>
        <div v-if="monthlyLoading" style="text-align:center;padding:80px">
          <el-icon class="is-loading" :size="32"><Loading /></el-icon>
          <div style="margin-top:12px;color:#9ca3af">加载中...</div>
        </div>
        <template v-else>
          <div class="active-date-tag" v-if="selectedCalDate">{{ selectedCalDate }}</div>
          <div class="student-grid-wrap">
            <div class="student-grid" v-if="pagedStudents.length">
              <div class="student-card" v-for="s in pagedStudents" :key="s.student_id" @click="selectStudent(s)" :class="{ 'student-card-selected': selectedStudent?.student_id === s.student_id }">
                <div class="sc-info">
                  <div class="sc-name">{{ s.real_name }}</div>
                  <div class="sc-id">{{ s.username }}</div>
                </div>
                <div class="sc-status">
                  <div class="sc-row">
                    <span class="sc-label">上午</span>
                    <span :class="['sign-badge', s.days?.[activeDateStr]?.morning || 'absent']">{{ (s.days?.[activeDateStr]?.morning || 'absent') === 'checked' ? '已打卡' : (s.days?.[activeDateStr]?.morning || 'absent') === 'leave' ? '请假' : '缺勤' }}</span>
                  </div>
                  <div class="sc-row">
                    <span class="sc-label">下午</span>
                    <span :class="['sign-badge', s.days?.[activeDateStr]?.afternoon || 'absent']">{{ (s.days?.[activeDateStr]?.afternoon || 'absent') === 'checked' ? '已打卡' : (s.days?.[activeDateStr]?.afternoon || 'absent') === 'leave' ? '请假' : '缺勤' }}</span>
                  </div>
                </div>
              </div>
            </div>
            <el-empty v-else description="暂无学生数据" :image-size="80" />
            <div class="grid-pagination" v-if="monthlyData.students?.length > monthlyPageSize">
              <el-pagination
                v-model:current-page="monthlyCurrentPage"
                :page-size="monthlyPageSize"
                :total="monthlyData.students?.length || 0"
                layout="prev, pager, next"
                small
                background
              />
            </div>
          </div>
          <div class="monthly-calendar-section">
            <div class="mcal-header">
              <h3 class="section-title">日历视图</h3>
              <div v-if="selectedStudent" class="selected-student-tag">{{ selectedStudent.real_name }}的签到情况</div>
              <el-date-picker
                v-model="monthlyDate"
                type="month"
                placeholder="选择月份"
                value-format="YYYY-MM"
                size="small"
                @change="fetchMonthlyStats"
              />
            </div>
            <div class="mcal-grid">
              <div class="mcal-weekday" v-for="w in ['一','二','三','四','五','六','日']" :key="w">{{ w }}</div>
              <div
                v-for="(cell, idx) in monthlyCalCells"
                :key="idx"
                :class="['mcal-day', { 'mcal-empty': !cell.day, 'mcal-future': cell.day && cell.isFuture }]"
                @click="cell.day && !cell.isFuture && selectCalDate(cell.dateStr)"
              >
                <template v-if="cell.day">
                  <div :class="['mcal-day-num', { 'mcal-num-today': cell.isToday, 'mcal-num-selected': cell.dateStr === selectedCalDate }]">{{ cell.day }}</div>
                  <div v-if="selectedStudent" class="mcal-day-status">
                    <div :class="['mcal-status-row', getStudentDayStatus(cell.dateStr, 'morning')]">
                      <span class="mcal-period-label">上午</span>
                      <span class="mcal-status-dot"></span>
                    </div>
                    <div :class="['mcal-status-row', getStudentDayStatus(cell.dateStr, 'afternoon')]">
                      <span class="mcal-period-label">下午</span>
                      <span class="mcal-status-dot"></span>
                    </div>
                  </div>
                </template>
              </div>
            </div>
          </div>
        </template>
      </div>
    </template>

    <!-- 打卡确认弹窗 -->
    <el-dialog v-model="showCheckinDialog" title="签到确认" width="400px">
      <div class="checkin-confirm">
        <div class="confirm-icon">{{ checkinPeriod === 'morning' ? '🌅' : '☀️' }}</div>
        <div class="confirm-title">{{ checkinPeriod === 'morning' ? '上午签到' : '下午签到' }}</div>
        <div class="confirm-time">当前时间：{{ currentTime }}</div>
        <el-input v-model="checkinNote" type="textarea" :rows="3" placeholder="打卡备注（可选）：今日学习内容、心得等" />
      </div>
      <template #footer>
        <el-button @click="showCheckinDialog = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleCheckin">确认签到</el-button>
      </template>
    </el-dialog>

    <!-- 学生详情弹窗 -->
    <el-dialog v-model="showStudentDetail" :title="studentDetail.student?.real_name + ' - 月度签到详情'" width="700px">
      <div v-if="detailLoading" style="text-align:center;padding:40px">
        <el-icon class="is-loading" :size="24"><Loading /></el-icon>
      </div>
      <template v-else-if="studentDetail.student">
        <div class="detail-info">
          <div v-if="studentDetail.is_failed" class="failed-banner">该学生已挂科（累计缺勤 {{ studentDetail.total_absent_count }} 次）</div>
          <div class="info-grid">
            <div class="info-item"><span class="info-label">姓名</span><span class="info-val">{{ studentDetail.student.real_name }}</span></div>
            <div class="info-item"><span class="info-label">学号</span><span class="info-val">{{ studentDetail.student.username }}</span></div>
            <div class="info-item"><span class="info-label">学校</span><span class="info-val">{{ studentDetail.student.school_name || '-' }}</span></div>
            <div class="info-item"><span class="info-label">院系</span><span class="info-val">{{ studentDetail.student.department_name || '-' }}</span></div>
            <div class="info-item"><span class="info-label">方向</span><span class="info-val">{{ studentDetail.student.direction || '-' }}</span></div>
            <div class="info-item"><span class="info-label">打卡率</span><span class="info-val rate-highlight" :class="studentDetail.rate >= 90 ? 'rate-good' : studentDetail.rate < 60 ? 'rate-warn' : 'rate-mid'">{{ studentDetail.rate }}%</span></div>
            <div class="info-item"><span class="info-label">状态</span><span class="info-val" :class="studentDetail.is_failed ? 'status-failed' : studentDetail.total_absent_count >= 3 ? 'status-warning' : 'status-normal'">{{ studentDetail.is_failed ? '已挂科' : studentDetail.total_absent_count >= 3 ? '缺勤预警' : '正常' }}</span></div>
          </div>
        </div>

        <div class="detail-stats">
          <div class="detail-stat-card stat-late">
            <div class="detail-stat-num">{{ studentDetail.late_count }}</div>
            <div class="detail-stat-label">迟到</div>
          </div>
          <div class="detail-stat-card stat-absent">
            <div class="detail-stat-num">{{ studentDetail.absent_count }}</div>
            <div class="detail-stat-label">缺勤</div>
          </div>
          <div class="detail-stat-card stat-leave">
            <div class="detail-stat-num">{{ studentDetail.leave_count }}</div>
            <div class="detail-stat-label">请假</div>
          </div>
          <div class="detail-stat-card stat-total-absent">
            <div class="detail-stat-num" :class="{ 'text-danger': studentDetail.total_absent_count >= 5, 'text-warn': studentDetail.total_absent_count >= 3 && studentDetail.total_absent_count < 5 }">{{ studentDetail.total_absent_count || 0 }}</div>
            <div class="detail-stat-label">累计缺勤</div>
          </div>
        </div>

        <div class="detail-dates">
          <div class="date-section" v-if="studentDetail.late_dates?.length">
            <h4 class="date-title late-title">迟到日期（{{ studentDetail.late_count }}次）</h4>
            <div class="date-tags">
              <el-tag v-for="(d, i) in studentDetail.late_dates" :key="'l'+i" type="warning" size="small">{{ d }}</el-tag>
            </div>
          </div>
          <div class="date-section" v-if="studentDetail.absent_dates?.length">
            <h4 class="date-title absent-title">缺勤日期（{{ studentDetail.absent_count }}次）</h4>
            <div class="date-tags">
              <el-tag v-for="(d, i) in studentDetail.absent_dates" :key="'a'+i" type="danger" size="small">{{ d }}</el-tag>
            </div>
          </div>
          <div class="date-section" v-if="studentDetail.leave_dates?.length">
            <h4 class="date-title leave-title">请假日期（{{ studentDetail.leave_count }}次）</h4>
            <div class="date-tags">
              <el-tag v-for="(d, i) in studentDetail.leave_dates" :key="'v'+i" color="#e0e7ff" size="small" style="color:#6366f1;border-color:#c7d2fe">{{ d }}</el-tag>
            </div>
          </div>
          <el-empty v-if="!studentDetail.late_dates?.length && !studentDetail.absent_dates?.length && !studentDetail.leave_dates?.length" description="本月无迟到、缺勤、请假记录" :image-size="50" />
        </div>

        <div class="detail-leave-form">
          <h4 class="date-title">添加请假记录</h4>
          <div class="leave-form-row">
            <el-date-picker v-model="leaveForm.date" type="date" placeholder="请假日期" value-format="YYYY-MM-DD" size="small" style="width:160px" />
            <el-select v-model="leaveForm.period" placeholder="时段" size="small" style="width:110px">
              <el-option label="全天" value="allday" />
              <el-option label="上午" value="morning" />
              <el-option label="下午" value="afternoon" />
            </el-select>
            <el-input v-model="leaveForm.reason" placeholder="请假原因" size="small" style="flex:1" />
            <el-button type="primary" size="small" @click="handleAddLeave">提交</el-button>
          </div>
        </div>
      </template>
    </el-dialog>

    <el-drawer v-model="showStudentDrawer" :title="drawerData.real_name + ' - 月度签到'" size="340px" direction="rtl">
      <div v-if="drawerLoading" style="text-align:center;padding:40px">
        <el-icon class="is-loading" :size="24"><Loading /></el-icon>
      </div>
      <template v-else>
        <div class="drawer-info">
          <div class="drawer-row"><span class="drawer-label">学号</span><span class="drawer-val">{{ drawerData.username }}</span></div>
          <div class="drawer-row"><span class="drawer-label">打卡率</span><span class="drawer-val rate-highlight" :class="drawerData.rate >= 90 ? 'rate-good' : drawerData.rate < 60 ? 'rate-warn' : 'rate-mid'">{{ drawerData.rate }}%</span></div>
          <div class="drawer-row"><span class="drawer-label">状态</span><span class="drawer-val" :class="drawerData.is_failed ? 'status-failed' : drawerData.absent_count >= 3 ? 'status-warning' : 'status-normal'">{{ drawerData.is_failed ? '已挂科' : drawerData.absent_count >= 3 ? '缺勤预警' : '正常' }}</span></div>
        </div>
        <div class="drawer-stats">
          <div class="ds-item ds-absent"><div class="ds-num">{{ drawerData.absent_count }}</div><div class="ds-label">缺勤</div></div>
          <div class="ds-item ds-leave"><div class="ds-num">{{ drawerData.leave_count }}</div><div class="ds-label">请假</div></div>
        </div>
        <div class="drawer-section" v-if="drawerData.absent_list?.length">
          <h4 class="drawer-sec-title absent-title">未签到日期（{{ drawerData.absent_count }}次）</h4>
          <div class="drawer-tags"><el-tag v-for="(d, i) in drawerData.absent_list" :key="'a'+i" type="danger" size="small">{{ d.date }} {{ d.period }}</el-tag></div>
        </div>
        <el-empty v-if="!drawerData.absent_list?.length" description="本月全勤，无缺勤记录" :image-size="40" />
      </template>
    </el-drawer>

  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Loading } from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'
import { checkinApi } from '@/api'

const authStore = useAuthStore()
const submitting = ref(false)
const showCheckinDialog = ref(false)
const checkinPeriod = ref<'morning' | 'afternoon'>('morning')
const checkinNote = ref('')
const currentTime = ref('')
const monthlyLoading = ref(false)

const todayStatus = ref<any>({ date: '', morning: {}, afternoon: {} })
const historyData = ref<any>({ records: [], checked_count: 0, total_count: 0, rate: 0 })
const monthlyDate = ref(new Date().toISOString().slice(0, 7))
const monthlyData = ref<any>({ students: [], days: [], days_in_month: 0 })
const monthlyCurrentPage = ref(1)
const monthlyPageSize = 30
const pagedStudents = computed(() => {
  const students = monthlyData.value.students || []
  const start = (monthlyCurrentPage.value - 1) * monthlyPageSize
  return students.slice(start, start + monthlyPageSize)
})
const showStudentDetail = ref(false)
const detailLoading = ref(false)
const studentDetail = ref<any>({})
const leaveForm = ref({ date: '', period: 'allday', reason: '' })
const showStudentDrawer = ref(false)
const drawerLoading = ref(false)
const drawerData = ref<any>({})
const myLeaves = ref<any[]>([])
const selectedStudent = ref<any>(null)

const calOffset = ref(0)
const calYear = computed(() => {
  const now = new Date()
  now.setMonth(now.getMonth() + calOffset.value)
  return now.getFullYear()
})
const calMonth = computed(() => {
  const now = new Date()
  now.setMonth(now.getMonth() + calOffset.value)
  return now.getMonth() + 1
})

type CalCell = { day: number; isToday: boolean; morning: string; afternoon: string }

const calCells = computed<CalCell[]>(() => {
  const y = calYear.value
  const m = calMonth.value
  const firstDay = new Date(y, m - 1, 1)
  const daysInMonth = new Date(y, m, 0).getDate()
  let startWeekday = firstDay.getDay()
  if (startWeekday === 0) startWeekday = 7

  const todayStr = new Date().toISOString().slice(0, 10)
  const records = historyData.value.records || []
  const recordMap = new Map<string, Map<string, any>>()
  for (const r of records) {
    const d = String(r.date).slice(0, 10)
    if (!recordMap.has(d)) recordMap.set(d, new Map())
    recordMap.get(d)!.set(String(r.period), r)
  }

  const leaveMap = new Map<string, Set<string>>()
  for (const lv of myLeaves.value) {
    if (lv.status !== 'approved' && lv.status !== 'teacher_approved' && lv.status !== 'admin_approved') continue
    const d = String(lv.date).slice(0, 10)
    if (!leaveMap.has(d)) leaveMap.set(d, new Set())
    const p = String(lv.period)
    if (p === 'allday') {
      leaveMap.get(d)!.add('morning')
      leaveMap.get(d)!.add('afternoon')
    } else {
      leaveMap.get(d)!.add(p)
    }
  }

  const cells: CalCell[] = []
  for (let i = 1; i < startWeekday; i++) {
    cells.push({ day: 0, isToday: false, morning: '', afternoon: '' })
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    const isToday = dateStr === todayStr
    const dayRecord = recordMap.get(dateStr)
    const isFuture = new Date(dateStr) > new Date(todayStr)
    const dayLeave = leaveMap.get(dateStr)

    let morning = 'absent'
    let afternoon = 'absent'
    if (isFuture) {
      morning = 'future'
      afternoon = 'future'
    } else {
      const mRec = dayRecord?.get('morning')
      const aRec = dayRecord?.get('afternoon')
      if (mRec) {
        morning = 'checked'
      } else if (dayLeave?.has('morning')) {
        morning = 'leave'
      }
      if (aRec) {
        afternoon = 'checked'
      } else if (dayLeave?.has('afternoon')) {
        afternoon = 'leave'
      }
    }
    cells.push({ day: d, isToday, morning, afternoon })
  }
  const remainder = cells.length % 7
  if (remainder > 0) {
    for (let i = 0; i < 7 - remainder; i++) {
      cells.push({ day: 0, isToday: false, morning: '', afternoon: '' })
    }
  }
  return cells
})

const todayDateStr = computed(() => new Date().toISOString().slice(0, 10))
const selectedCalDate = ref('')
const activeDateStr = computed(() => selectedCalDate.value || todayDateStr.value)
const monthlyCalCells = computed(() => {
  if (!monthlyDate.value) return []
  const [y, m] = monthlyDate.value.split('-').map(Number)
  const firstDay = new Date(y, m - 1, 1)
  const daysInMonth = new Date(y, m, 0).getDate()
  let startWeekday = firstDay.getDay()
  if (startWeekday === 0) startWeekday = 7
  const todayStr = new Date().toISOString().slice(0, 10)

  const students = monthlyData.value.students || []
  const days = monthlyData.value.days || []

  type MCalCell = { day: number; isToday: boolean; dateStr: string; isFuture: boolean; checkedCount: number; absentCount: number; leaveCount: number }
  const cells: MCalCell[] = []

  for (let i = 1; i < startWeekday; i++) {
    cells.push({ day: 0, isToday: false, dateStr: '', isFuture: false, checkedCount: 0, absentCount: 0, leaveCount: 0 })
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    const isToday = dateStr === todayStr
    const isFuture = new Date(dateStr) > new Date(todayStr)
    let checkedCount = 0, absentCount = 0, leaveCount = 0
    if (days.includes(dateStr)) {
      for (const s of students) {
        if (s.days && s.days[dateStr]) {
          const mSt = s.days[dateStr].morning
          const aSt = s.days[dateStr].afternoon
          if (mSt === 'checked' || mSt === 'late') checkedCount++
          else if (mSt === 'leave') leaveCount++
          else absentCount++
          if (aSt === 'checked' || aSt === 'late') checkedCount++
          else if (aSt === 'leave') leaveCount++
          else absentCount++
        } else {
          absentCount += 2
        }
      }
    }
    cells.push({ day: d, isToday, isFuture, dateStr, checkedCount, absentCount, leaveCount })
  }
  const remainder = cells.length % 7
  if (remainder > 0) {
    for (let i = 0; i < 7 - remainder; i++) {
      cells.push({ day: 0, isToday: false, dateStr: '', checkedCount: 0, absentCount: 0, leaveCount: 0 })
    }
  }
  return cells
})

function selectCalDate(dateStr: string) {
  selectedCalDate.value = selectedCalDate.value === dateStr ? '' : dateStr
}

function selectStudent(student: any) {
  if (selectedStudent.value?.student_id === student.student_id) {
    selectedStudent.value = null
  } else {
    selectedStudent.value = student
  }
}

function getStudentDayStatus(dateStr: string, period: 'morning' | 'afternoon'): string {
  if (!selectedStudent.value?.days?.[dateStr]) {
    return 'absent'
  }
  const status = selectedStudent.value.days[dateStr][period]
  return status || 'absent'
}

function updateTime() {
  currentTime.value = new Date().toLocaleString('zh-CN', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  })
}

function formatTime(t: string) {
  if (!t) return ''
  return new Date(t).toLocaleString('zh-CN', {
    month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  })
}

function statusLabel(s: string) {
  if (s === 'checked') return '准时'
  if (s === 'late') return '迟到'
  if (s === 'leave') return '请假'
  return '缺勤'
}

function openCheckinDialog(period: 'morning' | 'afternoon') {
  checkinPeriod.value = period
  checkinNote.value = ''
  showCheckinDialog.value = true
}

async function handleCheckin() {
  submitting.value = true
  try {
    const res: any = await checkinApi.dailyCheckin({ period: checkinPeriod.value, note: checkinNote.value })
    ElMessage.success(res.message || '打卡成功！')
    showCheckinDialog.value = false
    localStorage.removeItem('dismissedWarningId')
    fetchTodayStatus()
    fetchHistory()
  } finally { submitting.value = false }
}

async function fetchTodayStatus() {
  try {
    const res: any = await checkinApi.getTodayStatus()
    todayStatus.value = res.data || {}
  } catch {}
}

async function fetchHistory() {
  try {
    const res: any = await checkinApi.getMyHistory({ days: 90 })
    historyData.value = res.data || { records: [], checked_count: 0, total_count: 0, rate: 0 }
  } catch {}
}

async function fetchMonthlyStats() {
  if (!monthlyDate.value) return
  monthlyLoading.value = true
  monthlyCurrentPage.value = 1
  try {
    const [y, m] = monthlyDate.value.split('-').map(Number)
    const res: any = await checkinApi.getMonthlyStats({ year: y, month: m })
    monthlyData.value = res.data || { students: [], days: [], days_in_month: 0 }
  } catch (e) {
    console.error('[MonthlyStats] error:', e)
  } finally { monthlyLoading.value = false }
}

async function handleExportCheckin() {
  if (!monthlyDate.value) return
  try {
    const [y, m] = monthlyDate.value.split('-').map(Number)
    const res: any = await checkinApi.exportCheckinExcel({ year: y, month: m })
    const blob = new Blob([res], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `打卡记录_${y}年${m}月.xlsx`
    a.click()
    URL.revokeObjectURL(url)
    ElMessage.success('导出成功')
  } catch { ElMessage.error('导出失败') }
}

async function openStudentDetail(student: any) {
  showStudentDetail.value = true
  detailLoading.value = true
  studentDetail.value = {}
  try {
    const [y, m] = monthlyDate.value.split('-').map(Number)
    const res: any = await checkinApi.getStudentDetail(student.student_id, { year: y, month: m })
    studentDetail.value = res.data || {}
  } catch {} finally { detailLoading.value = false }
}

async function openStudentDrawer(student: any) {
  showStudentDrawer.value = true
  drawerLoading.value = true
  drawerData.value = { real_name: student.real_name, username: student.username }
  try {
    const [y, m] = monthlyDate.value.split('-').map(Number)
    const res: any = await checkinApi.getStudentDetail(student.student_id, { year: y, month: m })
    const data = res.data || {}
    const days: Record<string, any> = student.days || {}
    const absentList: { date: string; period: string }[] = []
    const allDays = monthlyData.value.days || []
    for (const day of allDays) {
      const d = days[day]
      if (!d) continue
      const mAbsent = d.morning === 'absent'
      const aAbsent = d.afternoon === 'absent'
      if (mAbsent && aAbsent) absentList.push({ date: day, period: '全天' })
      else if (mAbsent) absentList.push({ date: day, period: '上午' })
      else if (aAbsent) absentList.push({ date: day, period: '下午' })
    }
    drawerData.value = {
      real_name: data.student?.real_name || student.real_name,
      username: data.student?.username || student.username,
      rate: data.rate || 0,
      is_failed: data.is_failed || false,
      absent_count: data.absent_count || 0,
      leave_count: data.leave_count || 0,
      absent_list: absentList,
    }
  } catch {} finally { drawerLoading.value = false }
}

async function handleAddLeave() {
  if (!leaveForm.value.date || !leaveForm.value.period) {
    ElMessage.warning('请选择请假日期和时段')
    return
  }
  try {
    await checkinApi.addLeave({
      student_id: studentDetail.value.student?.id,
      date: leaveForm.value.date,
      period: leaveForm.value.period,
      reason: leaveForm.value.reason,
    })
    ElMessage.success('请假记录已添加')
    leaveForm.value = { date: '', period: 'allday', reason: '' }
    if (studentDetail.value.student?.id) {
      openStudentDetail({ student_id: studentDetail.value.student.id })
    }
    fetchMonthlyStats()
  } catch {}
}

async function fetchMyLeaves() {
  try {
    const res: any = await checkinApi.getMyLeaves({ month: calMonth.value, year: calYear.value })
    myLeaves.value = res.data || []
  } catch {}
}

watch(calOffset, () => { fetchHistory(); fetchMyLeaves() })
let clockTimer: ReturnType<typeof setInterval> | null = null
let refreshTimer: ReturnType<typeof setInterval> | null = null

onMounted(() => {
  updateTime()
  clockTimer = setInterval(updateTime, 1000)

  if (authStore.isStudent) {
    fetchTodayStatus()
    fetchHistory()
    fetchMyLeaves()
    refreshTimer = setInterval(fetchTodayStatus, 60000)
  } else {
    fetchMonthlyStats()
  }
})

onUnmounted(() => {
  if (clockTimer) clearInterval(clockTimer)
  if (refreshTimer) clearInterval(refreshTimer)
})
</script>

<style scoped>
.page-container { width: 100%; height: calc(100vh - 104px); overflow: auto; }

.page-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: 24px;
}
.header-left h2 { font-size: 22px; font-weight: 700; color: var(--text-primary); margin-bottom: 2px; }
.header-sub { font-size: 13px; color: var(--text-secondary); }

.date-bar {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;
  padding: 12px 20px;
  background: var(--bg-card);
  border-radius: var(--radius-md);
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-sm);
}
.date-text { font-size: 16px; font-weight: 700; color: var(--text-primary); }
.time-text { font-size: 14px; color: var(--brand-primary); font-weight: 600; font-variant-numeric: tabular-nums; }

.checkin-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;
  margin-bottom: 24px;
  max-width: 720px;
  margin-left: auto;
  margin-right: auto;
}

.checkin-card {
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  padding: 28px 24px;
  position: relative;
  overflow: hidden;
  border: 1px solid var(--border-color);
  transition: all 0.2s;
  box-shadow: var(--shadow-sm);
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}
.checkin-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}
.checkin-card.morning { --card-accent: var(--accent-amber); }
.checkin-card.afternoon { --card-accent: var(--accent-blue); }
.checkin-card.done { border-color: var(--success); }

.card-accent-bar {
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 3px;
  background: var(--card-accent);
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin-bottom: 14px;
}

.card-icon-wrap {
  width: 36px;
  height: 36px;
  border-radius: var(--radius-sm);
  display: flex;
  align-items: center;
  justify-content: center;
}
.morning-icon { background: #fffbeb; color: var(--accent-amber); }
.afternoon-icon { background: #eff6ff; color: var(--accent-blue); }

.card-title {
  font-size: 18px;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 14px;
}
.card-info {
  padding: 10px 16px;
  background: #ecfdf5;
  border-radius: var(--radius-sm);
  width: 100%;
}
.checkin-time {
  font-size: 13px;
  color: var(--success);
  font-weight: 600;
}

.card-action { margin-top: 8px; width: 100%; }

.checkin-btn {
  width: 100%;
  padding: 12px;
  border: none;
  border-radius: var(--radius-sm);
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  color: #fff;
}
.morning-btn { background: var(--accent-amber); }
.afternoon-btn { background: var(--accent-blue); }
.checkin-btn:hover:not(.disabled) { opacity: 0.9; }
.checkin-btn.disabled {
  background: var(--border-color) !important;
  color: var(--text-muted) !important;
  cursor: not-allowed !important;
}

.stats-section {
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  padding: 20px;
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-sm);
}
.section-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 14px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin-bottom: 20px;
}
.stat-card {
  text-align: center;
  padding: 14px;
  background: var(--bg-section);
  border-radius: var(--radius-md);
}
.stat-num {
  font-size: 26px;
  font-weight: 700;
  color: var(--text-primary);
  line-height: 1;
  margin-bottom: 4px;
}
.stat-num.good { color: var(--success); }
.stat-num.warn { color: var(--danger); }
.stat-label { font-size: 12px; color: var(--text-muted); }

.calendar-nav {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  margin-bottom: 14px;
}
.cal-nav-btn {
  width: 30px; height: 30px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  background: var(--bg-card);
  cursor: pointer;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
  transition: all 0.15s;
}
.cal-nav-btn:hover { background: var(--bg-section); border-color: var(--brand-primary); color: var(--brand-primary); }
.cal-nav-title { font-size: 15px; font-weight: 700; color: var(--text-primary); min-width: 100px; text-align: center; }

.calendar-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 3px;
}
.cal-weekday {
  text-align: center;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
  padding: 5px 0;
}
.cal-day {
  min-height: 34px;
  border-radius: var(--radius-sm);
  padding: 3px 5px;
  background: var(--bg-section);
  transition: all 0.15s;
  display: flex;
  align-items: center;
  gap: 3px;
}
.cal-day:hover { background: #f3f4f6; }
.cal-day.cal-empty { background: transparent; }
.cal-day.cal-today { background: #eff6ff; border: 1px solid #93c5fd; }
.cal-day-num {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-primary);
  flex-shrink: 0;
}
.cal-today .cal-day-num { color: var(--brand-primary); }

.cal-day-status { display: flex; flex-direction: column; gap: 1px; }
.cal-status-row {
  display: flex;
  align-items: center;
  gap: 2px;
  font-size: 10px;
  padding: 0 3px;
  border-radius: 3px;
  line-height: 1.4;
}
.cal-period-label { color: var(--text-muted); flex-shrink: 0; }
.cal-status-dot {
  width: 5px; height: 5px;
  border-radius: 50%;
  flex-shrink: 0;
}

.cal-status-row.checked { background: #ecfdf5; }
.cal-status-row.checked .cal-period-label { color: var(--success); }
.cal-status-row.checked .cal-status-dot { background: var(--success); }

.cal-status-row.absent { background: #fef2f2; }
.cal-status-row.absent .cal-period-label { color: var(--danger); }
.cal-status-row.absent .cal-status-dot { background: var(--danger); }

.cal-status-row.leave { background: #eff6ff; }
.cal-status-row.leave .cal-period-label { color: var(--brand-primary); }
.cal-status-row.leave .cal-status-dot { background: var(--brand-primary); }

.cal-status-row.future { background: transparent; }
.cal-status-row.future .cal-period-label { color: #d1d5db; }
.cal-status-row.future .cal-status-dot { background: #d1d5db; }

.cal-legend {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  margin-top: 10px;
  font-size: 12px;
  color: var(--text-secondary);
}
.cal-legend-item { display: flex; align-items: center; gap: 4px; }
.cal-dot {
  width: 7px; height: 7px;
  border-radius: 50%;
  display: inline-block;
}
.cal-dot.checked { background: var(--success); }
.cal-dot.absent { background: var(--danger); }
.cal-dot.leave { background: var(--brand-primary); }
.cal-dot.future { background: #d1d5db; }

.checkin-confirm { text-align: center; }
.confirm-icon { font-size: 40px; margin-bottom: 10px; }
.confirm-title { font-size: 17px; font-weight: 700; color: var(--text-primary); margin-bottom: 6px; }
.confirm-time { font-size: 13px; color: var(--brand-primary); margin-bottom: 14px; font-weight: 600; }

.monthly-container {
  min-height: calc(100vh - 110px);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.monthly-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 16px;
  background: var(--bg-card);
  border-radius: var(--radius-md);
  border: 1px solid var(--border-color);
}
.toolbar-left {
  display: flex;
  align-items: center;
  gap: 8px;
}
.toolbar-info {
  font-size: 13px;
  color: var(--text-secondary);
  font-weight: 600;
}
.toolbar-right {
  display: flex;
  align-items: center;
  gap: 14px;
}
.export-btn {
  background: var(--brand-primary);
  color: #fff;
  border: none;
  border-radius: var(--radius-sm);
  padding: 6px 14px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
  white-space: nowrap;
}
.export-btn:hover { opacity: 0.9; }
.legend-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--text-primary);
  font-weight: 500;
}
.legend-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  display: inline-block;
}
.checked-dot { background: var(--success); }
.absent-dot { background: var(--danger); }
.leave-dot { background: var(--brand-primary); }

.student-grid-wrap {
  background: var(--bg-card);
  border-radius: var(--radius-md);
  border: 1px solid var(--border-color);
  padding: 10px;
}
.org-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 12px;
  background: #eff6ff;
  border-radius: var(--radius-sm);
  font-size: 12px;
  font-weight: 600;
  color: var(--brand-primary);
}
.student-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.student-card {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  background: var(--bg-section);
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-light);
  cursor: pointer;
  transition: background 0.15s;
}
.student-card:hover {
  background: #eff6ff;
}
.sc-info {
  white-space: nowrap;
}
.sc-name {
  font-weight: 600;
  color: var(--text-primary);
  font-size: 12px;
  line-height: 16px;
}
.sc-id {
  color: var(--text-muted);
  font-size: 10px;
  line-height: 14px;
}
.sc-status {
  display: flex;
  flex-direction: column;
  gap: 1px;
}
.sc-row {
  display: flex;
  align-items: center;
  gap: 3px;
  line-height: 16px;
}
.sc-label {
  font-size: 10px;
  color: var(--text-muted);
  font-weight: 600;
  min-width: 18px;
}
.grid-pagination {
  display: flex;
  justify-content: center;
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px solid var(--border-light);
}
.sign-badge {
  display: inline-block;
  padding: 0 6px;
  border-radius: 6px;
  font-size: 10px;
  font-weight: 600;
}
.sign-badge.checked { background: #ecfdf5; color: var(--success); }
.sign-badge.absent { background: #fef2f2; color: var(--danger); }
.sign-badge.leave { background: #eff6ff; color: var(--brand-primary); }

.student-card-selected {
  background: #eff6ff !important;
  border-color: var(--brand-primary-light) !important;
  box-shadow: 0 0 0 2px rgba(29, 78, 216, 0.15);
}

.monthly-calendar-section {
  background: var(--bg-card);
  border-radius: var(--radius-md);
  border: 1px solid var(--border-color);
  padding: 10px;
  margin-top: auto;
}
.mcal-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}
.mcal-header .section-title {
  margin-bottom: 0;
}
.selected-student-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 10px;
  background: #eff6ff;
  border-radius: var(--radius-sm);
  font-size: 12px;
  font-weight: 600;
  color: var(--brand-primary);
}
.mcal-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 2px;
}
.mcal-weekday {
  text-align: center;
  font-size: 11px;
  font-weight: 600;
  color: var(--text-muted);
  padding: 3px 0;
}
.mcal-day {
  min-height: 34px;
  border-radius: var(--radius-sm);
  padding: 2px 4px;
  background: var(--bg-section);
  cursor: pointer;
  transition: all 0.15s;
  text-align: center;
}
.mcal-day:hover:not(.mcal-empty) { background: #f3f4f6; }
.mcal-day.mcal-empty { background: transparent; cursor: default; pointer-events: none; }
.mcal-day.mcal-future { cursor: not-allowed; }
.mcal-day.mcal-future .mcal-status-row { opacity: 0.4; }
.mcal-day.mcal-future .mcal-status-row .mcal-status-dot { background-color: #d1d5db; }
.mcal-day.mcal-future .mcal-status-row.absent .mcal-status-dot { background-color: #d1d5db; }
.mcal-day.mcal-future .mcal-status-row.checked .mcal-status-dot { background-color: #d1d5db; }
.mcal-day.mcal-future .mcal-status-row.leave .mcal-status-dot { background-color: #d1d5db; }
.mcal-day-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  font-size: 11px;
  font-weight: 600;
  color: var(--text-primary);
  text-align: center;
}
.mcal-day-status {
  display: flex;
  flex-direction: column;
  gap: 1px;
  margin-top: 2px;
}
.mcal-status-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 2px;
  font-size: 9px;
  padding: 0 2px;
  border-radius: 3px;
  line-height: 1.2;
}
.mcal-period-label {
  color: var(--text-muted);
  flex-shrink: 0;
}
.mcal-status-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  flex-shrink: 0;
}
.mcal-status-row.checked { background: #ecfdf5; }
.mcal-status-row.checked .mcal-period-label { color: var(--success); }
.mcal-status-row.checked .mcal-status-dot { background: var(--success); }
.mcal-status-row.absent { background: #fef2f2; }
.mcal-status-row.absent .mcal-period-label { color: var(--danger); }
.mcal-status-row.absent .mcal-status-dot { background: var(--danger); }
.mcal-status-row.leave { background: #eff6ff; }
.mcal-status-row.leave .mcal-period-label { color: var(--brand-primary); }
.mcal-status-row.leave .mcal-status-dot { background: var(--brand-primary); }
.mcal-num-today {
  background: var(--brand-primary);
  color: #fff;
}
.mcal-num-selected {
  border: 2px solid var(--brand-primary);
  color: var(--brand-primary);
  background: transparent;
}
.mcal-day-summary {
  display: flex;
  gap: 2px;
  flex-wrap: wrap;
  justify-content: center;
}
.mcal-dot {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 9px;
  font-weight: 600;
  min-width: 14px;
  height: 13px;
  border-radius: 6px;
  padding: 0 3px;
}
.mcal-dot.mcal-checked { background: #ecfdf5; color: var(--success); }
.mcal-dot.mcal-absent { background: #fef2f2; color: var(--danger); }
.mcal-dot.mcal-leave { background: #eff6ff; color: var(--brand-primary); }

.active-date-tag {
  display: inline-block;
  padding: 2px 10px;
  background: #eff6ff;
  border-radius: var(--radius-sm);
  font-size: 12px;
  font-weight: 600;
  color: var(--brand-primary);
  margin-bottom: 8px;
}

.drawer-info {
  background: var(--bg-section);
  border-radius: var(--radius-sm);
  padding: 10px 12px;
  margin-bottom: 12px;
}
.drawer-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 0;
}
.drawer-label {
  font-size: 12px;
  color: var(--text-muted);
}
.drawer-val {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-primary);
}
.drawer-stats {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}
.ds-item {
  flex: 1;
  text-align: center;
  padding: 8px 4px;
  border-radius: var(--radius-sm);
}
.ds-num {
  font-size: 18px;
  font-weight: 700;
}
.ds-label {
  font-size: 10px;
  color: var(--text-muted);
  margin-top: 2px;
}
.ds-absent { background: #fef2f2; }
.ds-absent .ds-num { color: var(--danger); }
.ds-leave { background: #eff6ff; }
.ds-leave .ds-num { color: var(--brand-primary); }
.drawer-section {
  margin-bottom: 10px;
}
.drawer-sec-title {
  font-size: 12px;
  font-weight: 600;
  margin-bottom: 6px;
}
.drawer-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.detail-info {
  background: var(--bg-section);
  border-radius: var(--radius-md);
  padding: 14px 18px;
  margin-bottom: 14px;
}
.info-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}
.info-item {
  display: flex;
  align-items: center;
  gap: 8px;
}
.info-label {
  font-size: 12px;
  color: var(--text-muted);
  white-space: nowrap;
}
.info-val {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
}
.rate-highlight {
  font-size: 18px !important;
  font-weight: 700 !important;
}

.detail-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  margin-bottom: 14px;
}
.detail-stat-card {
  text-align: center;
  padding: 14px 10px;
  border-radius: var(--radius-md);
}
.stat-late { background: #fffbeb; border: 1px solid #fde68a; }
.stat-absent { background: #fef2f2; border: 1px solid #fecaca; }
.stat-leave { background: #eff6ff; border: 1px solid #bfdbfe; }
.stat-total-absent { background: #fef2f2; border: 1px solid #fecaca; }
.detail-stat-num {
  font-size: 26px;
  font-weight: 700;
  line-height: 1;
  margin-bottom: 4px;
}
.stat-late .detail-stat-num { color: var(--accent-amber); }
.stat-absent .detail-stat-num { color: var(--danger); }
.stat-leave .detail-stat-num { color: var(--brand-primary); }
.stat-total-absent .detail-stat-num { color: var(--danger); }
.text-danger { color: var(--danger) !important; }
.text-warn { color: var(--accent-amber) !important; }
.detail-stat-label {
  font-size: 12px;
  color: var(--text-secondary);
  font-weight: 500;
}

.failed-banner {
  background: #fef2f2;
  border: 1px solid var(--danger);
  border-radius: var(--radius-md);
  padding: 10px 16px;
  margin-bottom: 12px;
  font-size: 14px;
  font-weight: 600;
  color: var(--danger);
  text-align: center;
}
.status-failed { color: var(--danger); font-weight: 600; }
.status-warning { color: var(--accent-amber); font-weight: 600; }
.status-normal { color: var(--success); font-weight: 600; }

.detail-dates {
  margin-bottom: 14px;
}
.date-section {
  margin-bottom: 10px;
}
.date-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 6px;
}
.late-title { color: var(--accent-amber); }
.absent-title { color: var(--danger); }
.leave-title { color: var(--brand-primary); }
.date-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.detail-leave-form {
  border-top: 1px solid var(--border-color);
  padding-top: 14px;
}
.leave-form-row {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-top: 6px;
}

.leave-section {
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  padding: 20px;
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-sm);
  margin-top: 20px;
}
.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}
.leave-list {
  max-height: 200px;
  overflow-y: auto;
}
.leave-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 12px;
  border-radius: var(--radius-sm);
  margin-bottom: 5px;
  background: var(--bg-section);
}
.leave-date {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
  min-width: 90px;
}
.leave-period {
  font-size: 12px;
  color: var(--brand-primary);
  font-weight: 600;
  min-width: 40px;
}
.leave-reason {
  font-size: 12px;
  color: var(--text-secondary);
  flex: 1;
}

.leave-form-item {
  margin-bottom: 14px;
}
.leave-form-item label {
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 5px;
}
</style>
