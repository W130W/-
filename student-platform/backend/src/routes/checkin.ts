import { Router } from 'express';
import {
  dailyCheckin, getTodayStatus, getMyHistory,
  getZoneCheckinStats, getMonthlyCheckinStats, getMyClasses,
  getStudentMonthlyDetail, addLeave,
  studentApplyLeave, getMyLeaves, getZoneLeaves,
  getMyAbsenceWarning, getAbsenceWarningList,
  solveAbsenceWarning, unsolveAbsenceWarning,
  exportCheckinExcel,
} from '../controllers/checkinController';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();
router.use(authenticate);

router.post('/daily', requireRole('student'), dailyCheckin);
router.get('/today', requireRole('student'), getTodayStatus);
router.get('/my-history', requireRole('student'), getMyHistory);
router.post('/apply-leave', requireRole('student'), studentApplyLeave);
router.get('/my-leaves', requireRole('student'), getMyLeaves);
router.get('/absence-warning', requireRole('student'), getMyAbsenceWarning);
router.get('/absence-warning-list', requireRole('teacher', 'admin', 'principal', 'department_head'), getAbsenceWarningList);
router.post('/absence-warning/:student_id/solve', requireRole('teacher', 'admin', 'principal', 'department_head'), solveAbsenceWarning);
router.post('/absence-warning/:student_id/unsolve', requireRole('teacher', 'admin', 'principal', 'department_head'), unsolveAbsenceWarning);
router.get('/zone-stats', requireRole('teacher', 'admin', 'principal', 'department_head'), getZoneCheckinStats);
router.get('/zone-leaves', requireRole('teacher', 'admin', 'principal', 'department_head'), getZoneLeaves);
router.get('/monthly-stats', requireRole('teacher', 'admin', 'principal', 'department_head'), getMonthlyCheckinStats);
router.get('/student-detail/:student_id', requireRole('teacher', 'admin', 'principal', 'department_head'), getStudentMonthlyDetail);
router.post('/leave', requireRole('teacher', 'admin', 'principal', 'department_head'), addLeave);
router.get('/my-classes', requireRole('teacher', 'admin', 'principal', 'department_head'), getMyClasses);
router.get('/export-excel', requireRole('teacher', 'principal', 'department_head'), exportCheckinExcel);

export default router;
