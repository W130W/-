import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import {
  getCourses,
  createCourse,
  updateCourse,
  deleteCourse,
  getTeacherSchedule,
  getClasses,
} from '../controllers/teachingController';

const router = Router();

// 课程安排
router.get('/courses', authenticate, requireRole('department_head'), getCourses);
router.post('/courses', authenticate, requireRole('department_head'), createCourse);
router.patch('/courses/:id', authenticate, requireRole('department_head'), updateCourse);
router.delete('/courses/:id', authenticate, requireRole('department_head'), deleteCourse);

// 教师课表
router.get('/teachers/:teacherId/schedule', authenticate, requireRole('department_head'), getTeacherSchedule);

// 班级列表
router.get('/classes', authenticate, requireRole('department_head'), getClasses);

export default router;
