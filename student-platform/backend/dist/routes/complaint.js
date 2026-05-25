"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const complaintController_1 = require("../controllers/complaintController");
const router = (0, express_1.Router)();
// 学生端接口
router.use(auth_1.authenticate);
// 学生提交匿名留言（所有学生均可）
router.post('/', (0, auth_1.requireRole)('student'), complaintController_1.createComplaint);
// 学生查看公共留言墙
router.get('/public', (0, auth_1.requireRole)('student'), complaintController_1.getPublicComplaints);
// 学生查看自己提交的留言
router.get('/my', (0, auth_1.requireRole)('student'), complaintController_1.getMyComplaints);
// 学生标记问题解决状态
router.patch('/:id/resolved', (0, auth_1.requireRole)('student'), complaintController_1.markResolved);
// 学生获取自己的留言统计
router.get('/my/stats', (0, auth_1.requireRole)('student'), complaintController_1.getMyComplaintStats);
// 校长端接口
router.get('/admin/list', (0, auth_1.requireRole)('principal', 'admin'), complaintController_1.getAllComplaints);
router.get('/admin/stats', (0, auth_1.requireRole)('principal', 'admin'), complaintController_1.getComplaintStats);
router.get('/admin/pending-count', (0, auth_1.requireRole)('principal', 'admin'), complaintController_1.getPendingCount);
router.post('/:id/reply', (0, auth_1.requireRole)('principal', 'admin'), complaintController_1.replyComplaint);
router.patch('/:id/status', (0, auth_1.requireRole)('principal', 'admin'), complaintController_1.updateComplaintStatus);
router.patch('/:id/top', (0, auth_1.requireRole)('principal', 'admin'), complaintController_1.toggleTopComplaint);
router.delete('/:id', (0, auth_1.requireRole)('principal', 'admin'), complaintController_1.deleteComplaint);
exports.default = router;
