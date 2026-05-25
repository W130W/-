"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const schoolController_1 = require("../controllers/schoolController");
const router = (0, express_1.Router)();
// 公开接口（注册时用）
router.get('/', schoolController_1.getSchools);
router.get('/:school_id/departments', schoolController_1.getDepartments);
// 管理员和校长接口
router.use(auth_1.authenticate);
router.get('/admin/stats', (0, auth_1.requireRole)('admin', 'principal'), schoolController_1.getSchoolsWithStats);
router.post('/', (0, auth_1.requireRole)('admin', 'principal'), schoolController_1.createSchool);
router.put('/:id', (0, auth_1.requireRole)('admin', 'principal'), schoolController_1.updateSchool);
router.delete('/:id', (0, auth_1.requireRole)('admin', 'principal'), schoolController_1.deleteSchool);
router.post('/departments', (0, auth_1.requireRole)('admin', 'principal'), schoolController_1.createDepartment);
router.put('/departments/:id', (0, auth_1.requireRole)('admin', 'principal'), schoolController_1.updateDepartment);
router.delete('/departments/:id', (0, auth_1.requireRole)('admin', 'principal'), schoolController_1.deleteDepartment);
router.post('/assign-user', (0, auth_1.requireRole)('admin', 'principal'), schoolController_1.assignUserToSchool);
router.post('/batch-assign', (0, auth_1.requireRole)('admin', 'principal'), schoolController_1.batchAssignUsers);
// 院系班级管理
router.get('/departments/:dept_id/classes', (0, auth_1.requireRole)('admin', 'principal'), schoolController_1.getDeptClasses);
router.delete('/classes/:class_id/students/:student_id', (0, auth_1.requireRole)('admin', 'principal'), schoolController_1.removeStudentFromClass);
router.delete('/classes/:class_id/teachers/:teacher_id', (0, auth_1.requireRole)('admin', 'principal'), schoolController_1.removeTeacherFromClass);
exports.default = router;
