import { Router } from 'express';
import {
  getAllUsers, updateUserRole, updateUserStatus, resetUserPassword, deleteUser, updateUserInfo,
  createClass, getAllClasses, refreshInviteCode, joinByInviteCode,
  getMyClasses, assignTeacherToClass, addStudentToClass, dissolveClass,
  getDirections, updateUserDirection, batchUpdateDirection,
} from '../controllers/adminController';
import {
  sendAnnouncement, getAnnouncementHistory,
  batchUpdateStatus, batchUpdateRole, batchResetPassword,
  exportCheckinRecords, exportLearningProgress, exportUsers,
  getPlatformTrend,
} from '../controllers/adminExtraController';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();

// 用户管理（仅管理员）
router.get('/users', authenticate, requireRole('admin'), getAllUsers);
router.patch('/users/:id/role', authenticate, requireRole('admin'), updateUserRole);
router.patch('/users/:id/status', authenticate, requireRole('admin'), updateUserStatus);
router.patch('/users/:id/info', authenticate, requireRole('admin'), updateUserInfo);
router.post('/users/:id/reset-password', authenticate, requireRole('admin'), resetUserPassword);
router.delete('/users/:id', authenticate, requireRole('admin'), deleteUser);

// 批量操作（仅管理员）
router.post('/users/batch/status', authenticate, requireRole('admin'), batchUpdateStatus);
router.post('/users/batch/role', authenticate, requireRole('admin'), batchUpdateRole);
router.post('/users/batch/reset-password', authenticate, requireRole('admin'), batchResetPassword);

// 班级管理（老师和管理员）
router.get('/classes', authenticate, requireRole('admin', 'teacher'), getAllClasses);
router.post('/classes', authenticate, requireRole('admin', 'teacher'), createClass);
router.post('/classes/:id/refresh-code', authenticate, requireRole('admin', 'teacher'), refreshInviteCode);
router.post('/classes/assign-teacher', authenticate, requireRole('admin'), assignTeacherToClass);
router.post('/classes/add-student', authenticate, requireRole('admin'), addStudentToClass);
router.post('/classes/join', authenticate, joinByInviteCode);
router.get('/my-classes', authenticate, requireRole('student'), getMyClasses);
router.delete('/classes/:id', authenticate, requireRole('admin'), dissolveClass);

// 方向管理（仅管理员）
router.get('/directions', authenticate, requireRole('admin'), getDirections);
router.patch('/users/:id/direction', authenticate, requireRole('admin'), updateUserDirection);
router.post('/users/batch/direction', authenticate, requireRole('admin'), batchUpdateDirection);

// 系统公告（仅管理员）
router.post('/announcement', authenticate, requireRole('admin'), sendAnnouncement);
router.get('/announcements', authenticate, requireRole('admin'), getAnnouncementHistory);

// 数据导出（仅管理员）
router.get('/export/users', authenticate, requireRole('admin'), exportUsers);
router.get('/export/checkin', authenticate, requireRole('admin'), exportCheckinRecords);
router.get('/export/learning', authenticate, requireRole('admin'), exportLearningProgress);

// 平台统计图表（仅管理员）
router.get('/platform-trend', authenticate, requireRole('admin'), getPlatformTrend);

export default router;
