import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import {
  getZones,
  toggleZone,
  getMyZones,
  createMaterial,
  getMaterials,
  getMyMaterials,
  getAllMaterials,
  getMaterialDetail,
  syncProgress,
  updateMaterial,
  deleteMaterial,
  createZone,
  deleteZone,
} from '../controllers/learningController';
import { authenticate, requireRole } from '../middleware/auth';

const uploadDir = path.resolve(process.cwd(), process.env.UPLOAD_DIR || 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const upload = multer({
  dest: uploadDir,
  limits: { fileSize: 200 * 1024 * 1024 },
});

const router = Router();

router.get('/zones/public', (req, res, next) => {
  if (req.query.department_id) {
    req.query = { department_id: req.query.department_id as string };
  } else {
    req.query = {};
  }
  next();
}, getZones);

router.use(authenticate);

router.get('/zones', getZones);
router.get('/zones/my', requireRole('student'), getMyZones);
router.post('/zones/toggle', requireRole('student'), toggleZone);
router.post('/zones', requireRole('admin', 'principal'), createZone);
router.delete('/zones/:id', requireRole('admin', 'principal'), deleteZone);

router.get('/zones/:zone_id/materials', getMaterials);
router.post('/materials', requireRole('teacher', 'admin', 'principal', 'department_head'), upload.fields([
  { name: 'file', maxCount: 1 },
  { name: 'image', maxCount: 1 },
]), createMaterial);
router.get('/materials/my', requireRole('student'), getMyMaterials);
router.get('/materials/all', requireRole('teacher', 'admin', 'principal', 'department_head'), getAllMaterials);
router.get('/materials/:id', getMaterialDetail);
router.put('/materials/:id', requireRole('teacher', 'admin', 'principal', 'department_head'), updateMaterial);
router.delete('/materials/:id', requireRole('teacher', 'admin', 'principal', 'department_head'), deleteMaterial);

router.post('/progress/sync', requireRole('student'), syncProgress);

export default router;
