import { Router } from 'express';
import { getContacts, createGroup, joinGroup, getMyGroups, getGroupDetail, getMessages, sendMessage, leaveGroup, dissolveGroup, refreshGroupCode } from '../controllers/contactController';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();
router.use(authenticate);

router.get('/contacts', getContacts);

router.get('/groups', getMyGroups);
router.post('/groups', requireRole('teacher', 'admin', 'principal', 'department_head'), createGroup);
router.post('/groups/join', joinGroup);
router.get('/groups/:id', getGroupDetail);
router.get('/groups/:id/messages', getMessages);
router.post('/groups/:id/messages', sendMessage);
router.post('/groups/:id/refresh-code', refreshGroupCode);
router.delete('/groups/:id/leave', leaveGroup);
router.delete('/groups/:id', dissolveGroup);

export default router;
