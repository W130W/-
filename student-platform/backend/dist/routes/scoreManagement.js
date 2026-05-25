"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const scoreManagementController_1 = require("../controllers/scoreManagementController");
const router = (0, express_1.Router)();
// 获取本系成绩列表
router.get('/scores', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), scoreManagementController_1.getDepartmentScores);
// 获取本系考试列表
router.get('/exams', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), scoreManagementController_1.getDepartmentExams);
// 更新成绩
router.patch('/scores/:id', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), scoreManagementController_1.updateScore);
// 批量导入成绩
router.post('/scores/import', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), scoreManagementController_1.importScores);
// 导出成绩
router.get('/scores/export', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), scoreManagementController_1.exportScores);
// 获取成绩修正申请列表
router.get('/score-corrections', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), scoreManagementController_1.getScoreCorrections);
// 审批成绩修正申请
router.patch('/score-corrections/:id/approve', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), scoreManagementController_1.approveScoreCorrection);
exports.default = router;
