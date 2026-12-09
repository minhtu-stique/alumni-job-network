const express = require('express');
const multer = require('multer');
const router = express.Router();
const { getMyProfile, updateMyProfile, uploadCV } = require('../controllers/profileController');
const { verifyToken, authorizeRoles } = require('../middlewares/authMiddleware');

// Lưu file tạm trên RAM (giới hạn 5MB) trước khi đẩy thẳng lên AWS S3
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

router.get('/me', verifyToken, getMyProfile);
router.put('/me', verifyToken, authorizeRoles('student', 'alumni'), updateMyProfile);
router.post('/upload-cv', verifyToken, authorizeRoles('student', 'alumni'), upload.single('cv'), uploadCV);

module.exports = router;