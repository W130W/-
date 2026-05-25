"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const learningController_1 = require("../controllers/learningController");
const auth_1 = require("../middleware/auth");
const uploadDir = path_1.default.resolve(process.cwd(), process.env.UPLOAD_DIR || 'uploads');
if (!fs_1.default.existsSync(uploadDir)) {
    fs_1.default.mkdirSync(uploadDir, { recursive: true });
}
const upload = (0, multer_1.default)({
    dest: uploadDir,
    limits: { fileSize: 200 * 1024 * 1024 },
});
const router = (0, express_1.Router)();
router.get('/zones/public', (req, res, next) => {
    if (req.query.department_id) {
        req.query = { department_id: req.query.department_id };
    }
    else {
        req.query = {};
    }
    next();
}, learningController_1.getZones);
router.use(auth_1.authenticate);
router.get('/zones', learningController_1.getZones);
router.get('/zones/my', (0, auth_1.requireRole)('student'), learningController_1.getMyZones);
router.post('/zones/toggle', (0, auth_1.requireRole)('student'), learningController_1.toggleZone);
router.post('/zones', (0, auth_1.requireRole)('admin', 'principal'), learningController_1.createZone);
router.delete('/zones/:id', (0, auth_1.requireRole)('admin', 'principal'), learningController_1.deleteZone);
router.get('/zones/:zone_id/materials', learningController_1.getMaterials);
router.post('/materials', (0, auth_1.requireRole)('teacher', 'admin', 'principal', 'department_head'), upload.fields([
    { name: 'file', maxCount: 1 },
    { name: 'image', maxCount: 1 },
]), learningController_1.createMaterial);
router.get('/materials/my', (0, auth_1.requireRole)('student'), learningController_1.getMyMaterials);
router.get('/materials/all', (0, auth_1.requireRole)('teacher', 'admin', 'principal', 'department_head'), learningController_1.getAllMaterials);
router.get('/materials/:id', learningController_1.getMaterialDetail);
router.put('/materials/:id', (0, auth_1.requireRole)('teacher', 'admin', 'principal', 'department_head'), learningController_1.updateMaterial);
router.delete('/materials/:id', (0, auth_1.requireRole)('teacher', 'admin', 'principal', 'department_head'), learningController_1.deleteMaterial);
router.post('/progress/sync', (0, auth_1.requireRole)('student'), learningController_1.syncProgress);
exports.default = router;
