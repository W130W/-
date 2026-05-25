import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import {
  getSchools, getDepartments, createSchool, updateSchool, deleteSchool,
  createDepartment, updateDepartment, deleteDepartment, getSchoolsWithStats,
  assignUserToSchool, batchAssignUsers,
  getDeptClasses, removeStudentFromClass, removeTeacherFromClass,
} from '../controllers/schoolController';

const router = Router();

// 公开接口（注册时用）
router.get('/', getSchools);
router.get('/:school_id/departments', getDepartments);

// 管理员和校长接口
router.use(authenticate);
router.get('/admin/stats', requireRole('admin', 'principal'), getSchoolsWithStats);
router.post('/', requireRole('admin', 'principal'), createSchool);
router.put('/:id', requireRole('admin', 'principal'), updateSchool);
router.delete('/:id', requireRole('admin', 'principal'), deleteSchool);
router.post('/departments', requireRole('admin', 'principal'), createDepartment);
router.put('/departments/:id', requireRole('admin', 'principal'), updateDepartment);
router.delete('/departments/:id', requireRole('admin', 'principal'), deleteDepartment);
router.post('/assign-user', requireRole('admin', 'principal'), assignUserToSchool);
router.post('/batch-assign', requireRole('admin', 'principal'), batchAssignUsers);

// 院系班级管理
router.get('/departments/:dept_id/classes', requireRole('admin', 'principal'), getDeptClasses);
router.delete('/classes/:class_id/students/:student_id', requireRole('admin', 'principal'), removeStudentFromClass);
router.delete('/classes/:class_id/teachers/:teacher_id', requireRole('admin', 'principal'), removeTeacherFromClass);

export default router;
