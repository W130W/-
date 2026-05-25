"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const teachingController_1 = require("../controllers/teachingController");
const router = (0, express_1.Router)();
// 课程安排
router.get('/courses', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), teachingController_1.getCourses);
router.post('/courses', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), teachingController_1.createCourse);
router.patch('/courses/:id', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), teachingController_1.updateCourse);
router.delete('/courses/:id', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), teachingController_1.deleteCourse);
// 教师课表
router.get('/teachers/:teacherId/schedule', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), teachingController_1.getTeacherSchedule);
// 班级列表
router.get('/classes', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), teachingController_1.getClasses);
exports.default = router;
