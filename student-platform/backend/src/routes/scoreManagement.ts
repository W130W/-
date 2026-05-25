import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import {
  getDepartmentScores,
  getDepartmentExams,
  updateScore,
  importScores,
  exportScores,
  getScoreCorrections,
  approveScoreCorrection,
} from '../controllers/scoreManagementController';

const router = Router();

// 获取本系成绩列表
router.get('/scores', authenticate, requireRole('department_head'), getDepartmentScores);

// 获取本系考试列表
router.get('/exams', authenticate, requireRole('department_head'), getDepartmentExams);

// 更新成绩
router.patch('/scores/:id', authenticate, requireRole('department_head'), updateScore);

// 批量导入成绩
router.post('/scores/import', authenticate, requireRole('department_head'), importScores);

// 导出成绩
router.get('/scores/export', authenticate, requireRole('department_head'), exportScores);

// 获取成绩修正申请列表
router.get('/score-corrections', authenticate, requireRole('department_head'), getScoreCorrections);

// 审批成绩修正申请
router.patch('/score-corrections/:id/approve', authenticate, requireRole('department_head'), approveScoreCorrection);

export default router;
