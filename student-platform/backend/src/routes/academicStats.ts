import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import {
  getAcademicStatsByDirection,
  getDirectionRanking,
  getStudentRankingByDirection,
  getDepartmentAcademicOverview,
  getDashboardStats,
  getAttendanceTrend,
  getGradeDistribution,
  getWarningDistribution,
} from '../controllers/academicStatsController';

const router = Router();

router.get('/direction-stats', authenticate, requireRole('department_head'), getAcademicStatsByDirection);
router.get('/direction-ranking', authenticate, requireRole('department_head'), getDirectionRanking);
router.get('/student-ranking', authenticate, requireRole('department_head'), getStudentRankingByDirection);
router.get('/overview', authenticate, requireRole('department_head'), getDepartmentAcademicOverview);
router.get('/dashboard-stats', authenticate, requireRole('department_head'), getDashboardStats);
router.get('/attendance-trend', authenticate, requireRole('department_head'), getAttendanceTrend);
router.get('/grade-distribution', authenticate, requireRole('department_head'), getGradeDistribution);
router.get('/warning-distribution', authenticate, requireRole('department_head'), getWarningDistribution);

export default router;
