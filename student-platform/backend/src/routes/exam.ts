import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { createExam, getExams, getExamDetail, gradeExam, batchGradeExam, submitAnswer, getWarnings, triggerClassWarning, exportGradeExcel, getExamQuestions } from '../controllers/examController';
import { authenticate, requireRole } from '../middleware/auth';

const uploadDir = path.resolve(process.cwd(), process.env.UPLOAD_DIR || 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const upload = multer({ dest: uploadDir, limits: { fileSize: 50 * 1024 * 1024 } });

const router = Router();
router.use(authenticate);

router.get('/', getExams);
router.post('/', requireRole('teacher', 'admin', 'principal', 'department_head'), upload.array('attachments', 10), createExam);
router.get('/warnings', getWarnings);
router.get('/export-grades', requireRole('teacher', 'principal', 'department_head'), exportGradeExcel);
router.get('/:id/questions', requireRole('student'), getExamQuestions);
router.get('/:id', getExamDetail);
router.post('/grade', requireRole('teacher', 'admin', 'principal', 'department_head'), gradeExam);
router.post('/batch-grade', requireRole('teacher', 'admin', 'principal', 'department_head'), batchGradeExam);
router.post('/submit-answer', requireRole('student'), upload.array('files', 10), submitAnswer);
router.post('/warnings/class/:class_id', requireRole('teacher', 'admin', 'principal', 'department_head'), triggerClassWarning);

export default router;
