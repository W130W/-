import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import {
  getDepartmentStudents,
  getStudentDetail,
  updateStudentInfo,
  deleteStudent,
  createStudentChange,
  getStudentChanges,
  approveStudentChange,
  createStudentAward,
  getStudentAwards,
  deleteStudentAward,
  getStudentStats,
  getDepartmentTeachers,
  updateTeacherInfo,
  deleteTeacher,
  getStudentExamScoreRanking,
  getClasses,
  getDepartmentNotifications,
  createDepartmentNotification,
  updateDepartmentNotification,
  updateNotificationStatus,
  deleteDepartmentNotification,
} from '../controllers/deptHeadController';
import {
  getCourses,
  createCourse,
  updateCourse,
  deleteCourse,
  getTeacherSchedule,
} from '../controllers/teachingController';

const router = Router();

// 学生管理
router.get('/students', authenticate, requireRole('department_head'), getDepartmentStudents);
router.get('/students/:id', authenticate, requireRole('department_head'), getStudentDetail);
router.patch('/students/:id', authenticate, requireRole('department_head'), updateStudentInfo);
router.delete('/students/:id', authenticate, requireRole('department_head'), deleteStudent);

// 异动管理
router.post('/student-changes', authenticate, requireRole('department_head'), createStudentChange);
router.get('/student-changes', authenticate, requireRole('department_head'), getStudentChanges);
router.patch('/student-changes/:id', authenticate, requireRole('department_head'), approveStudentChange);

// 奖惩管理
router.post('/student-awards', authenticate, requireRole('department_head'), createStudentAward);
router.get('/student-awards', authenticate, requireRole('department_head'), getStudentAwards);
router.delete('/student-awards/:id', authenticate, requireRole('department_head'), deleteStudentAward);

// 学籍统计
router.get('/student-stats', authenticate, requireRole('department_head'), getStudentStats);

// 老师管理
router.get('/teachers', authenticate, requireRole('department_head'), getDepartmentTeachers);
router.patch('/teachers/:id', authenticate, requireRole('department_head'), updateTeacherInfo);
router.delete('/teachers/:id', authenticate, requireRole('department_head'), deleteTeacher);

// 学生成绩排名
router.get('/student-exam-ranking', authenticate, requireRole('department_head'), getStudentExamScoreRanking);

// 班级列表
router.get('/classes', authenticate, requireRole('department_head'), getClasses);

// 授课安排
router.get('/courses', authenticate, requireRole('department_head'), getCourses);
router.post('/courses', authenticate, requireRole('department_head'), createCourse);
router.patch('/courses/:id', authenticate, requireRole('department_head'), updateCourse);
router.delete('/courses/:id', authenticate, requireRole('department_head'), deleteCourse);

// 教师课表
router.get('/teachers/:teacherId/schedule', authenticate, requireRole('department_head'), getTeacherSchedule);

// 公告通知
router.get('/notifications', authenticate, requireRole('department_head'), getDepartmentNotifications);
router.post('/notifications', authenticate, requireRole('department_head'), createDepartmentNotification);
router.put('/notifications/:id', authenticate, requireRole('department_head'), updateDepartmentNotification);
router.put('/notifications/:id/status', authenticate, requireRole('department_head'), updateNotificationStatus);
router.delete('/notifications/:id', authenticate, requireRole('department_head'), deleteDepartmentNotification);

export default router;
