"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const assignmentController_1 = require("../controllers/assignmentController");
const auth_1 = require("../middleware/auth");
const uploadDir = path_1.default.resolve(process.cwd(), process.env.UPLOAD_DIR || 'uploads');
if (!fs_1.default.existsSync(uploadDir)) {
    fs_1.default.mkdirSync(uploadDir, { recursive: true });
}
const upload = (0, multer_1.default)({
    dest: uploadDir,
    limits: { fileSize: 200 * 1024 * 1024 },
});
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
router.get('/', assignmentController_1.getAssignments);
router.post('/', (0, auth_1.requireRole)('teacher', 'admin', 'principal', 'department_head'), upload.array('attachments', 10), assignmentController_1.createAssignment);
router.post('/submit', (0, auth_1.requireRole)('student'), upload.array('files', 10), assignmentController_1.submitAssignment);
router.patch('/submissions/:submission_id/grade', (0, auth_1.requireRole)('teacher', 'admin', 'principal', 'department_head'), assignmentController_1.gradeSubmission);
router.patch('/submissions/:submission_id/reject', (0, auth_1.requireRole)('teacher', 'admin', 'principal', 'department_head'), assignmentController_1.rejectSubmission);
router.get('/:id/questions', (0, auth_1.requireRole)('student'), assignmentController_1.getAssignmentQuestions);
router.get('/:id', assignmentController_1.getAssignmentDetail);
router.get('/:assignment_id/submissions', (0, auth_1.requireRole)('teacher', 'admin', 'principal', 'department_head'), assignmentController_1.getSubmissions);
exports.default = router;
