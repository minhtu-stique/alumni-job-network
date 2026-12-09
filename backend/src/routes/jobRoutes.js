const express = require('express');
const router = express.Router();
const {
  createJob,
  getAllJobs,
  getRecommendedJobs,
  getJobMatches,
  applyJob,
} = require('../controllers/jobController');
const { verifyToken, authorizeRoles } = require('../middlewares/authMiddleware');

router.get('/', getAllJobs);
router.get('/recommended/me', verifyToken, authorizeRoles('student', 'alumni'), getRecommendedJobs);
router.post('/', verifyToken, authorizeRoles('employer', 'alumni'), createJob);
router.get('/:id/matches', verifyToken, authorizeRoles('employer', 'alumni'), getJobMatches);
router.post('/:id/apply', verifyToken, authorizeRoles('student', 'alumni'), applyJob);

module.exports = router;