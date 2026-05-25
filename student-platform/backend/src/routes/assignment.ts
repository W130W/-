import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import {
  createAssignment, getAssignments, getAssignmentDetail, submitAssignment,
  getSubmissions, gradeSubmission, rejectSubmission, getAssignmentQuestions,
} from '../controllers/assignmentController';
import { authenticate, requireRole } from '../middleware/auth';

const uploadDir = path.resolve(process.cwd(), process.env.UPLOAD_DIR || 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const upload = multer({
  dest: uploadDir,
  limits: { fileSize: 200 * 1024 * 1024 },
});

const router = Router();

router.use(authenticate);

router.get('/', getAssignments);
router.post('/', requireRole('teacher', 'admin', 'principal', 'department_head'), upload.array('attachments', 10), createAssignment);
router.post('/submit', requireRole('student'), upload.array('files', 10), submitAssignment);
router.patch('/submissions/:submission_id/grade', requireRole('teacher', 'admin', 'principal', 'department_head'), gradeSubmission);
router.patch('/submissions/:submission_id/reject', requireRole('teacher', 'admin', 'principal', 'department_head'), rejectSubmission);
router.get('/:id/questions', requireRole('student'), getAssignmentQuestions);
router.get('/:id', getAssignmentDetail);
router.get('/:assignment_id/submissions', requireRole('teacher', 'admin', 'principal', 'department_head'), getSubmissions);

export default router;
