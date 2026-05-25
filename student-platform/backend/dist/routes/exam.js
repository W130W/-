"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const examController_1 = require("../controllers/examController");
const auth_1 = require("../middleware/auth");
const uploadDir = path_1.default.resolve(process.cwd(), process.env.UPLOAD_DIR || 'uploads');
if (!fs_1.default.existsSync(uploadDir)) {
    fs_1.default.mkdirSync(uploadDir, { recursive: true });
}
const upload = (0, multer_1.default)({ dest: uploadDir, limits: { fileSize: 50 * 1024 * 1024 } });
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
router.get('/', examController_1.getExams);
router.post('/', (0, auth_1.requireRole)('teacher', 'admin', 'principal', 'department_head'), upload.array('attachments', 10), examController_1.createExam);
router.get('/warnings', examController_1.getWarnings);
router.get('/export-grades', (0, auth_1.requireRole)('teacher', 'principal', 'department_head'), examController_1.exportGradeExcel);
router.get('/:id/questions', (0, auth_1.requireRole)('student'), examController_1.getExamQuestions);
router.get('/:id', examController_1.getExamDetail);
router.post('/grade', (0, auth_1.requireRole)('teacher', 'admin', 'principal', 'department_head'), examController_1.gradeExam);
router.post('/batch-grade', (0, auth_1.requireRole)('teacher', 'admin', 'principal', 'department_head'), examController_1.batchGradeExam);
router.post('/submit-answer', (0, auth_1.requireRole)('student'), upload.array('files', 10), examController_1.submitAnswer);
router.post('/warnings/class/:class_id', (0, auth_1.requireRole)('teacher', 'admin', 'principal', 'department_head'), examController_1.triggerClassWarning);
exports.default = router;
