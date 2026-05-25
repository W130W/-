"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const deptHeadController_1 = require("../controllers/deptHeadController");
const teachingController_1 = require("../controllers/teachingController");
const router = (0, express_1.Router)();
// 学生管理
router.get('/students', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), deptHeadController_1.getDepartmentStudents);
router.get('/students/:id', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), deptHeadController_1.getStudentDetail);
router.patch('/students/:id', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), deptHeadController_1.updateStudentInfo);
router.delete('/students/:id', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), deptHeadController_1.deleteStudent);
// 异动管理
router.post('/student-changes', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), deptHeadController_1.createStudentChange);
router.get('/student-changes', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), deptHeadController_1.getStudentChanges);
router.patch('/student-changes/:id', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), deptHeadController_1.approveStudentChange);
// 奖惩管理
router.post('/student-awards', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), deptHeadController_1.createStudentAward);
router.get('/student-awards', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), deptHeadController_1.getStudentAwards);
router.delete('/student-awards/:id', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), deptHeadController_1.deleteStudentAward);
// 学籍统计
router.get('/student-stats', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), deptHeadController_1.getStudentStats);
// 老师管理
router.get('/teachers', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), deptHeadController_1.getDepartmentTeachers);
router.patch('/teachers/:id', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), deptHeadController_1.updateTeacherInfo);
router.delete('/teachers/:id', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), deptHeadController_1.deleteTeacher);
// 学生成绩排名
router.get('/student-exam-ranking', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), deptHeadController_1.getStudentExamScoreRanking);
// 班级列表
router.get('/classes', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), deptHeadController_1.getClasses);
// 授课安排
router.get('/courses', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), teachingController_1.getCourses);
router.post('/courses', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), teachingController_1.createCourse);
router.patch('/courses/:id', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), teachingController_1.updateCourse);
router.delete('/courses/:id', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), teachingController_1.deleteCourse);
// 教师课表
router.get('/teachers/:teacherId/schedule', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), teachingController_1.getTeacherSchedule);
// 公告通知
router.get('/notifications', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), deptHeadController_1.getDepartmentNotifications);
router.post('/notifications', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), deptHeadController_1.createDepartmentNotification);
router.put('/notifications/:id', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), deptHeadController_1.updateDepartmentNotification);
router.put('/notifications/:id/status', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), deptHeadController_1.updateNotificationStatus);
router.delete('/notifications/:id', auth_1.authenticate, (0, auth_1.requireRole)('department_head'), deptHeadController_1.deleteDepartmentNotification);
exports.default = router;
