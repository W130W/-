import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import {
  submitReport,
  getReports,
  getReportDetail,
  getStudentList,
  regenerateAI,
  getMyWeekStats,
  generateClassAnalysis,
  previewReport,
} from '../controllers/weeklyReportController';

const router = Router();
router.use(authenticate);

router.post('/', requireRole('student'), submitReport);
router.post('/preview', requireRole('student'), previewReport);
router.get('/', getReports);
router.get('/my-stats', requireRole('student'), getMyWeekStats);
router.get('/students', requireRole('teacher', 'admin', 'principal', 'department_head'), getStudentList);
router.post('/class-analysis', requireRole('teacher', 'admin', 'principal', 'department_head'), generateClassAnalysis);
router.get('/:id', getReportDetail);
router.post('/:id/regenerate', regenerateAI);

export default router;
