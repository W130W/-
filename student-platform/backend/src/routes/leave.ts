import { Router } from 'express';
import { applyLeave, approveLeave, returnFromLeave, getLeaves, cancelLeave, getStudentLeavesForTeacher } from '../controllers/leaveController';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();
router.use(authenticate);

router.get('/', getLeaves);
router.get('/students', requireRole('teacher'), getStudentLeavesForTeacher);
router.post('/', requireRole('student', 'teacher'), applyLeave);
router.patch('/:id/approve', approveLeave);
router.patch('/:id/return', returnFromLeave);
router.patch('/:id/cancel', cancelLeave);

export default router;
