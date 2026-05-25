import { Router } from 'express';
import {
  getMyCheckinCalendar,
  getMyLearningStats,
  getClassCheckinStats,
  getTeacherOverview,
  getAdminOverview,
  getClassStudents,
  getLeaderboard,
  getDirectionStudents,
  getDepartmentStudents,
  getDepartmentTeachers,
  getStudentGenderStats,
} from '../controllers/statsController';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/my-checkin-calendar', requireRole('student'), getMyCheckinCalendar);
router.get('/my-learning', requireRole('student'), getMyLearningStats);
router.get('/class/:class_id/checkin', requireRole('teacher', 'admin', 'principal', 'department_head'), getClassCheckinStats);
router.get('/teacher-overview', requireRole('teacher', 'admin', 'principal', 'department_head'), getTeacherOverview);
router.get('/direction-students', requireRole('teacher', 'admin', 'principal', 'department_head'), getDirectionStudents);
router.get('/department-students', requireRole('department_head'), getDepartmentStudents);
router.get('/department-teachers', requireRole('department_head', 'principal', 'admin'), getDepartmentTeachers);
router.get('/student-gender', requireRole('principal', 'admin'), getStudentGenderStats);
router.get('/admin-overview', requireRole('admin'), getAdminOverview);
router.get('/class/:class_id/students', requireRole('teacher', 'admin', 'principal', 'department_head'), getClassStudents);
router.get('/leaderboard', getLeaderboard);

export default router;
