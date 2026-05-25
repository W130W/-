import { Router } from 'express';
import { askAI } from '../controllers/aiController';
import { authenticate } from '../middleware/auth';

const router = Router();
router.use(authenticate);
router.post('/ask', askAI);

export default router;
