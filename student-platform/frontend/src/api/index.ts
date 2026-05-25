import request from './request'

// ==================== 认证 ====================
export const authApi = {
  register: (data: { username: string; password: string; real_name: string; phone?: string; school_id?: number | null; department_id?: number | null; direction?: string | null }) =>
    request.post('/auth/register', data),
  login: (data: { username: string; password: string }) =>
    request.post('/auth/login', data),
  getProfile: () => request.get('/auth/profile'),
}

// ==================== 个人资料 ====================
export const profileApi = {
  update: (data: { real_name: string; gender?: string; phone?: string }) => request.put('/auth/profile', data),
  changePassword: (data: { old_password: string; new_password: string }) =>
    request.post('/auth/change-password', data),
}

// ==================== 管理员 ====================
export const adminApi = {
  getUsers: (params?: any) => request.get('/admin/users', { params }),
  updateRole: (id: number, role: string) => request.patch(`/admin/users/${id}/role`, { role }),
  updateStatus: (id: number, status: string) => request.patch(`/admin/users/${id}/status`, { status }),
  updateUserInfo: (id: number, data: { real_name?: string; gender?: string; phone?: string }) =>
    request.patch(`/admin/users/${id}/info`, data),
  resetPassword: (id: number, new_password: string) =>
    request.post(`/admin/users/${id}/reset-password`, { new_password }),
  deleteUser: (id: number) => request.delete(`/admin/users/${id}`),
  getClasses: () => request.get('/admin/classes'),
  createClass: (data: { name: string; description?: string }) => request.post('/admin/classes', data),
  refreshInviteCode: (class_id: number) => request.post(`/admin/classes/${class_id}/refresh-code`),
  dissolveClass: (class_id: number) => request.delete(`/admin/classes/${class_id}`),
  joinByInviteCode: (invite_code: string) => request.post('/admin/classes/join', { invite_code }),
  getMyClasses: () => request.get('/admin/my-classes'),
  assignTeacher: (data: { class_id: number; teacher_id: number }) =>
    request.post('/admin/classes/assign-teacher', data),
  addStudent: (data: { class_id: number; student_id: number }) =>
    request.post('/admin/classes/add-student', data),
  sendAnnouncement: (data: { title: string; content: string; target_role?: string; school_id?: number | null }) =>
    request.post('/admin/announcement', data),
  getAnnouncements: (params?: any) => request.get('/admin/announcements', { params }),
  batchUpdateStatus: (ids: number[], status: string) =>
    request.post('/admin/users/batch/status', { ids, status }),
  batchUpdateRole: (ids: number[], role: string) =>
    request.post('/admin/users/batch/role', { ids, role }),
  batchResetPassword: (ids: number[]) =>
    request.post('/admin/users/batch/reset-password', { ids }),
  exportUsers: (params?: any) => request.get('/admin/export/users', { params, responseType: 'blob' }),
  exportCheckin: (params?: any) => request.get('/admin/export/checkin', { params, responseType: 'blob' }),
  exportLearning: (params?: any) => request.get('/admin/export/learning', { params, responseType: 'blob' }),
  getPlatformTrend: () => request.get('/admin/platform-trend'),
  // 方向管理
  getDirections: () => request.get('/admin/directions'),
  updateDirection: (id: number, direction: string | null) =>
    request.patch(`/admin/users/${id}/direction`, { direction }),
  batchUpdateDirection: (ids: number[], direction: string | null) =>
    request.post('/admin/users/batch/direction', { ids, direction }),
}

// ==================== 学校/院系 ====================
export const schoolApi = {
  getSchools: () => request.get('/schools'),
  getDepartments: (school_id: number) => request.get(`/schools/${school_id}/departments`),
  getSchoolsWithStats: () => request.get('/schools/admin/stats'),
  createSchool: (data: { name: string; code?: string; description?: string }) =>
    request.post('/schools', data),
  updateSchool: (id: number, data: any) => request.put(`/schools/${id}`, data),
  deleteSchool: (id: number) => request.delete(`/schools/${id}`),
  createDepartment: (data: { school_id: number; name: string; description?: string }) =>
    request.post('/schools/departments', data),
  updateDepartment: (id: number, data: { name: string; description?: string }) =>
    request.put(`/schools/departments/${id}`, data),
  deleteDepartment: (id: number) => request.delete(`/schools/departments/${id}`),
  assignUser: (data: { user_id: number; school_id?: number | null; department_id?: number | null; direction?: string | null }) =>
    request.post('/schools/assign-user', data),
  batchAssign: (data: { user_ids: number[]; school_id?: number | null; department_id?: number | null }) =>
    request.post('/schools/batch-assign', data),
  getDeptClasses: (dept_id: number) => request.get(`/schools/departments/${dept_id}/classes`),
  removeStudentFromClass: (class_id: number, student_id: number) =>
    request.delete(`/schools/classes/${class_id}/students/${student_id}`),
  removeTeacherFromClass: (class_id: number, teacher_id: number) =>
    request.delete(`/schools/classes/${class_id}/teachers/${teacher_id}`),
}

// ==================== 打卡 ====================
export const checkinApi = {
  dailyCheckin: (data: { period?: string; note?: string }) => request.post('/checkin/daily', data),
  getTodayStatus: () => request.get('/checkin/today'),
  getMyHistory: (params?: { days?: number }) => request.get('/checkin/my-history', { params }),
  applyLeave: (data: { date: string; period: string; reason?: string }) =>
    request.post('/checkin/apply-leave', data),
  getMyLeaves: (params?: { month?: number; year?: number }) => request.get('/checkin/my-leaves', { params }),
  getZoneStats: (params?: { date?: string; period?: string }) => request.get('/checkin/zone-stats', { params }),
  getZoneLeaves: (params?: { date?: string }) => request.get('/checkin/zone-leaves', { params }),
  getMonthlyStats: (params?: { year?: number; month?: number }) =>
    request.get('/checkin/monthly-stats', { params }),
  getStudentDetail: (studentId: number, params?: { year?: number; month?: number }) =>
    request.get(`/checkin/student-detail/${studentId}`, { params }),
  addLeave: (data: { student_id: number; date: string; period: string; reason?: string }) =>
    request.post('/checkin/leave', data),
  getMyClasses: () => request.get('/checkin/my-classes'),
  getMyAbsenceWarning: () => request.get('/checkin/absence-warning'),
  getAbsenceWarningList: () => request.get('/checkin/absence-warning-list'),
  solveAbsenceWarning: (studentId: number) => request.post(`/checkin/absence-warning/${studentId}/solve`),
  unsolveAbsenceWarning: (studentId: number) => request.post(`/checkin/absence-warning/${studentId}/unsolve`),
  exportCheckinExcel: (params?: { year?: number; month?: number }) =>
    request.get('/checkin/export-excel', { params, responseType: 'blob' }),
}

// ==================== 学习中心 ====================
export const learningApi = {
  getZones: (params?: { school_id?: number; department_id?: number }) => request.get('/learning/zones', { params }),
  getZonesPublic: (departmentId?: number) => request.get('/learning/zones/public', { params: { department_id: departmentId } }),
  getMyZones: () => request.get('/learning/zones/my'),
  toggleZone: (zone_id: number) => request.post('/learning/zones/toggle', { zone_id }),
  getMaterials: (zone_id: number, params?: any) =>
    request.get(`/learning/zones/${zone_id}/materials`, { params }),
  getMyMaterials: (params?: any) => request.get('/learning/materials/my', { params }),  // 学生获取已加入专区的资料
  getAllMaterials: (params?: any) => request.get('/learning/materials/all', { params }),  // 管理员获取所有资料
  getMaterialDetail: (id: number) => request.get(`/learning/materials/${id}`),
  createMaterial: (data: FormData) =>
    request.post('/learning/materials', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  updateMaterial: (id: number, data: any) => request.put(`/learning/materials/${id}`, data),
  deleteMaterial: (id: number) => request.delete(`/learning/materials/${id}`),
  syncProgress: (data: { material_id: number; duration_seconds: number }) =>
    request.post('/learning/progress/sync', data),
  // 方向（Zone）管理
  createZone: (data: { name: string; slug: string; description?: string }) =>
    request.post('/learning/zones', data),
  deleteZone: (id: number) => request.delete(`/learning/zones/${id}`),
}

// ==================== 成果提交 ====================
export const assignmentApi = {
  getAssignments: (params?: any) => request.get('/assignments', { params }),
  getDetail: (id: number) => request.get(`/assignments/${id}`),
  createAssignment: (data: any) => {
    if (data instanceof FormData) {
      return request.post('/assignments', data, { headers: { 'Content-Type': 'multipart/form-data' } })
    }
    return request.post('/assignments', data)
  },
  submitAssignment: (data: FormData) =>
    request.post('/assignments/submit', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  getSubmissions: (assignment_id: number) => request.get(`/assignments/${assignment_id}/submissions`),
  gradeSubmission: (submission_id: number, data: { score: number; feedback?: string }) =>
    request.patch(`/assignments/submissions/${submission_id}/grade`, data),
  rejectSubmission: (submission_id: number, reason: string) =>
    request.patch(`/assignments/submissions/${submission_id}/reject`, { reason }),
  getQuestions: (id: number) => request.get(`/assignments/${id}/questions`),
}

// ==================== 通知 ====================
export const notificationApi = {
  getList: (params?: any) => request.get('/notifications', { params }),
  getUnreadCount: () => request.get('/notifications/unread-count'),
  markRead: (id: number | 'all') => request.patch(`/notifications/${id}/read`),
}

// ==================== 统计 ====================
export const statsApi = {
  getMyCheckinCalendar: () => request.get('/stats/my-checkin-calendar'),
  getMyLearning: () => request.get('/stats/my-learning'),
  getClassCheckin: (class_id: number) => request.get(`/stats/class/${class_id}/checkin`),
  getTeacherOverview: () => request.get('/stats/teacher-overview'),
  getAdminOverview: () => request.get('/stats/admin-overview'),
  getClassStudents: (class_id: number) => request.get(`/stats/class/${class_id}/students`),
  getDirectionStudents: () => request.get('/stats/direction-students'),
  getDepartmentStudents: () => request.get('/stats/department-students'),
  getDepartmentTeachers: () => request.get('/stats/department-teachers'),
  getStudentGenderStats: () => request.get('/stats/student-gender'),
}

// ==================== 测验/考试 ====================
export const examApi = {
  getExams: () => request.get('/exams'),
  createExam: (data: any) => {
    if (data instanceof FormData) {
      return request.post('/exams', data, { headers: { 'Content-Type': 'multipart/form-data' } })
    }
    return request.post('/exams', data)
  },
  getDetail: (id: number) => request.get(`/exams/${id}`),
  gradeExam: (data: { exam_id: number; student_id: number; score: number; feedback?: string }) =>
    request.post('/exams/grade', data),
  batchGrade: (data: { exam_id: number; scores: any[] }) =>
    request.post('/exams/batch-grade', data),
  submitAnswer: (data: FormData) =>
    request.post('/exams/submit-answer', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  getWarnings: (params?: any) => request.get('/exams/warnings', { params }),
  triggerWarning: (class_id: number) => request.post(`/exams/warnings/class/${class_id}`),
  exportGrades: () => request.get('/exams/export-grades', { responseType: 'blob' }),
  getExamQuestions: (id: number) => request.get(`/exams/${id}/questions`),
}

// ==================== 通讯录 & 群聊 ====================
export const chatApi = {
  getContacts: (params?: any) => request.get('/chat/contacts', { params }),
  getGroups: () => request.get('/chat/groups'),
  createGroup: (data: { name: string; description?: string }) => request.post('/chat/groups', data),
  joinGroup: (invite_code: string) => request.post('/chat/groups/join', { invite_code }),
  getGroupDetail: (id: number) => request.get(`/chat/groups/${id}`),
  getMessages: (id: number, params?: any) => request.get(`/chat/groups/${id}/messages`, { params }),
  sendMessage: (id: number, content: string) => request.post(`/chat/groups/${id}/messages`, { content }),
  refreshCode: (id: number) => request.post(`/chat/groups/${id}/refresh-code`),
  leaveGroup: (id: number) => request.delete(`/chat/groups/${id}/leave`),
  dissolveGroup: (id: number) => request.delete(`/chat/groups/${id}`),
}
export const leaveApi = {
  getLeaves: (params?: any) => request.get('/leaves', { params }),
  getStudentLeavesForTeacher: (params?: any) => request.get('/leaves/students', { params }),
  applyLeave: (data: any) => request.post('/leaves', data),
  approveLeave: (id: number, data: { approved: boolean; note?: string }) =>
    request.patch(`/leaves/${id}/approve`, data),
  returnFromLeave: (id: number) => request.patch(`/leaves/${id}/return`),
  cancelLeave: (id: number) => request.patch(`/leaves/${id}/cancel`),
}

// ==================== AI 助手 ====================
export const aiApi = {
  ask: (data: { question: string; material_id?: number }) => request.post('/ai/ask', data),
}

// ==================== 匿名意见箱 ====================
export const complaintApi = {
  // 学生端
  create: (data: { title: string; content: string; category: string }) =>
    request.post('/complaints', data),
  getPublic: (params?: { page?: number; pageSize?: number }) =>
    request.get('/complaints/public', { params }),
  getMy: (params?: { page?: number; pageSize?: number }) =>
    request.get('/complaints/my', { params }),
  getMyStats: () => request.get('/complaints/my/stats'),
  markResolved: (id: number, is_resolved: boolean) =>
    request.patch(`/complaints/${id}/resolved`, { is_resolved }),
  
  // 校长端
  getAll: (params?: { page?: number; pageSize?: number; status?: string; category?: string }) =>
    request.get('/complaints/admin/list', { params }),
  getStats: () => request.get('/complaints/admin/stats'),
  getPendingCount: () => request.get('/complaints/admin/pending-count'),
  reply: (id: number, data: { reply_content: string; reply_type: 'public' | 'private' }) =>
    request.post(`/complaints/${id}/reply`, data),
  updateStatus: (id: number, status: string) =>
    request.patch(`/complaints/${id}/status`, { status }),
  toggleTop: (id: number) => request.patch(`/complaints/${id}/top`),
  delete: (id: number) => request.delete(`/complaints/${id}`),
}

// ==================== 排行榜 ====================
export const leaderboardApi = {
  get: (params: { type?: string; class_id?: number; zone_id?: number; period?: string }) =>
    request.get('/stats/leaderboard', { params }),
}

// ==================== 周报 ====================
export const weeklyReportApi = {
  submit: (data: { content_learned: string; content_problems?: string; content_plan?: string; week_start?: string; week_end?: string }) =>
    request.post('/weekly-reports', data),
  previewReport: (data: { content_learned: string; content_problems?: string; content_plan?: string; week_start?: string; week_end?: string }) =>
    request.post('/weekly-reports/preview', data, { timeout: 120000 }),
  getList: (params?: any) => request.get('/weekly-reports', { params }),
  getDetail: (id: number) => request.get(`/weekly-reports/${id}`),
  getStudents: () => request.get('/weekly-reports/students'),
  regenerateAI: (id: number) => request.post(`/weekly-reports/${id}/regenerate`),
  getMyStats: () => request.get('/weekly-reports/my-stats'),
  generateClassAnalysis: (data: { week_start?: string; week_end?: string; class_id?: number }) =>
    request.post('/weekly-reports/class-analysis', data, { timeout: 120000 }),
}

// ==================== 系主任 ====================
export const deptHeadApi = {
  // 学生管理
  getStudents: (params?: any) => request.get('/dept-head/students', { params }),
  getStudentDetail: (id: number) => request.get(`/dept-head/students/${id}`),
  updateStudent: (id: number, data: { real_name?: string; phone?: string; email?: string; direction?: string }) =>
    request.patch(`/dept-head/students/${id}`, data),
  deleteStudent: (id: number) => request.delete(`/dept-head/students/${id}`),
  
  // 老师管理
  getTeachers: (params?: any) => request.get('/dept-head/teachers', { params }),
  updateTeacher: (id: number, data: { real_name?: string; phone?: string; email?: string; direction?: string; status?: string }) =>
    request.patch(`/dept-head/teachers/${id}`, data),
  deleteTeacher: (id: number) => request.delete(`/dept-head/teachers/${id}`),
  
  // 异动管理
  getStudentChanges: (params?: any) => request.get('/dept-head/student-changes', { params }),
  createStudentChange: (data: { student_id: number; change_type: string; reason: string; target_department_id?: number; target_school_id?: number }) =>
    request.post('/dept-head/student-changes', data),
  approveStudentChange: (id: number, data: { approved: boolean; comment?: string }) =>
    request.patch(`/dept-head/student-changes/${id}`, data),
  
  // 奖惩管理
  getStudentAwards: (params?: any) => request.get('/dept-head/student-awards', { params }),
  createStudentAward: (data: { student_id: number; award_type: string; title: string; description?: string; points?: number }) =>
    request.post('/dept-head/student-awards', data),
  deleteStudentAward: (id: number) => request.delete(`/dept-head/student-awards/${id}`),
  
  // 学籍统计
  getStudentStats: () => request.get('/dept-head/student-stats'),
  
  // 学生成绩排名
  getStudentExamRanking: (params?: any) => request.get('/dept-head/student-exam-ranking', { params }),
  
  // 授课安排
  getCourses: (params?: any) => request.get('/dept-head/courses', { params }),
  createCourse: (data: any) => request.post('/dept-head/courses', data),
  updateCourse: (id: number, data: any) => request.patch(`/dept-head/courses/${id}`, data),
  deleteCourse: (id: number) => request.delete(`/dept-head/courses/${id}`),
  getTeacherSchedule: (teacherId: number) => request.get(`/dept-head/teachers/${teacherId}/schedule`),
  getClasses: (params?: any) => request.get('/dept-head/classes', { params }),
}

// ==================== 系主任学业统计 ====================
export const academicStatsApi = {
  getDashboardStats: () => request.get('/academic-stats/dashboard-stats'),
  getAttendanceTrend: () => request.get('/academic-stats/attendance-trend'),
  getGradeDistribution: () => request.get('/academic-stats/grade-distribution'),
  getWarningDistribution: () => request.get('/academic-stats/warning-distribution'),
  getDirectionStats: () => request.get('/academic-stats/direction-stats'),
  getDirectionRanking: () => request.get('/academic-stats/direction-ranking'),
  getStudentRanking: (params?: any) => request.get('/academic-stats/student-ranking', { params }),
  getOverview: () => request.get('/academic-stats/overview'),
}

// ==================== 报表导出 ====================
export const reportApi = {
  exportGradesExcel: () =>
    request.get('/exams/export-grades', { responseType: 'blob' }),
}
