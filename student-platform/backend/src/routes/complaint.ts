import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import {
  createComplaint,
  getPublicComplaints,
  getMyComplaints,
  getMyComplaintStats,
  getAllComplaints,
  replyComplaint,
  updateComplaintStatus,
  toggleTopComplaint,
  deleteComplaint,
  markResolved,
  getComplaintStats,
  getPendingCount,
} from '../controllers/complaintController';

const router = Router();

// 学生端接口
router.use(authenticate);

// 学生提交匿名留言（所有学生均可）
router.post('/', requireRole('student'), createComplaint);

// 学生查看公共留言墙
router.get('/public', requireRole('student'), getPublicComplaints);

// 学生查看自己提交的留言
router.get('/my', requireRole('student'), getMyComplaints);

// 学生标记问题解决状态
router.patch('/:id/resolved', requireRole('student'), markResolved);

// 学生获取自己的留言统计
router.get('/my/stats', requireRole('student'), getMyComplaintStats);

// 校长端接口
router.get('/admin/list', requireRole('principal', 'admin'), getAllComplaints);
router.get('/admin/stats', requireRole('principal', 'admin'), getComplaintStats);
router.get('/admin/pending-count', requireRole('principal', 'admin'), getPendingCount);
router.post('/:id/reply', requireRole('principal', 'admin'), replyComplaint);
router.patch('/:id/status', requireRole('principal', 'admin'), updateComplaintStatus);
router.patch('/:id/top', requireRole('principal', 'admin'), toggleTopComplaint);
router.delete('/:id', requireRole('principal', 'admin'), deleteComplaint);

export default router;
