"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const adminController_1 = require("../controllers/adminController");
const adminExtraController_1 = require("../controllers/adminExtraController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// 用户管理（仅管理员）
router.get('/users', auth_1.authenticate, (0, auth_1.requireRole)('admin'), adminController_1.getAllUsers);
router.patch('/users/:id/role', auth_1.authenticate, (0, auth_1.requireRole)('admin'), adminController_1.updateUserRole);
router.patch('/users/:id/status', auth_1.authenticate, (0, auth_1.requireRole)('admin'), adminController_1.updateUserStatus);
router.patch('/users/:id/info', auth_1.authenticate, (0, auth_1.requireRole)('admin'), adminController_1.updateUserInfo);
router.post('/users/:id/reset-password', auth_1.authenticate, (0, auth_1.requireRole)('admin'), adminController_1.resetUserPassword);
router.delete('/users/:id', auth_1.authenticate, (0, auth_1.requireRole)('admin'), adminController_1.deleteUser);
// 批量操作（仅管理员）
router.post('/users/batch/status', auth_1.authenticate, (0, auth_1.requireRole)('admin'), adminExtraController_1.batchUpdateStatus);
router.post('/users/batch/role', auth_1.authenticate, (0, auth_1.requireRole)('admin'), adminExtraController_1.batchUpdateRole);
router.post('/users/batch/reset-password', auth_1.authenticate, (0, auth_1.requireRole)('admin'), adminExtraController_1.batchResetPassword);
// 班级管理（老师和管理员）
router.get('/classes', auth_1.authenticate, (0, auth_1.requireRole)('admin', 'teacher'), adminController_1.getAllClasses);
router.post('/classes', auth_1.authenticate, (0, auth_1.requireRole)('admin', 'teacher'), adminController_1.createClass);
router.post('/classes/:id/refresh-code', auth_1.authenticate, (0, auth_1.requireRole)('admin', 'teacher'), adminController_1.refreshInviteCode);
router.post('/classes/assign-teacher', auth_1.authenticate, (0, auth_1.requireRole)('admin'), adminController_1.assignTeacherToClass);
router.post('/classes/add-student', auth_1.authenticate, (0, auth_1.requireRole)('admin'), adminController_1.addStudentToClass);
router.post('/classes/join', auth_1.authenticate, adminController_1.joinByInviteCode);
router.get('/my-classes', auth_1.authenticate, (0, auth_1.requireRole)('student'), adminController_1.getMyClasses);
router.delete('/classes/:id', auth_1.authenticate, (0, auth_1.requireRole)('admin'), adminController_1.dissolveClass);
// 方向管理（仅管理员）
router.get('/directions', auth_1.authenticate, (0, auth_1.requireRole)('admin'), adminController_1.getDirections);
router.patch('/users/:id/direction', auth_1.authenticate, (0, auth_1.requireRole)('admin'), adminController_1.updateUserDirection);
router.post('/users/batch/direction', auth_1.authenticate, (0, auth_1.requireRole)('admin'), adminController_1.batchUpdateDirection);
// 系统公告（仅管理员）
router.post('/announcement', auth_1.authenticate, (0, auth_1.requireRole)('admin'), adminExtraController_1.sendAnnouncement);
router.get('/announcements', auth_1.authenticate, (0, auth_1.requireRole)('admin'), adminExtraController_1.getAnnouncementHistory);
// 数据导出（仅管理员）
router.get('/export/users', auth_1.authenticate, (0, auth_1.requireRole)('admin'), adminExtraController_1.exportUsers);
router.get('/export/checkin', auth_1.authenticate, (0, auth_1.requireRole)('admin'), adminExtraController_1.exportCheckinRecords);
router.get('/export/learning', auth_1.authenticate, (0, auth_1.requireRole)('admin'), adminExtraController_1.exportLearningProgress);
// 平台统计图表（仅管理员）
router.get('/platform-trend', auth_1.authenticate, (0, auth_1.requireRole)('admin'), adminExtraController_1.getPlatformTrend);
exports.default = router;
