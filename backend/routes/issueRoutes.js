const express = require('express');
const router = express.Router();
const {
  createIssue,
  getIssues,
  getIssueById,
  getMyIssues,
  updateStatus,
  assignDepartment,
  toggleSupport,
  deleteIssue,
  getStats,
  getPublicStats,
  getNearbyIssues
} = require('../controllers/issueController');

const { protect, adminOnly } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.post(
  '/',
  protect,
  (req, res, next) => {
    upload.single('photo')(req, res, (err) => {
      if (err) {
        console.error('========== UPLOAD ERROR ==========');
        console.error(err);
        console.error('Message:', err.message);
        console.error('==================================');

        return res.status(400).json({
          message: err.message || 'Photo upload failed'
        });
      }

      next();
    });
  },
  createIssue
);

router.get('/', getIssues);
router.get('/public-stats', getPublicStats);
router.get('/stats', protect, adminOnly, getStats);
router.get('/my-issues', protect, getMyIssues);
router.get('/nearby', getNearbyIssues);
router.get('/:id', getIssueById);
router.put('/:id/status', protect, adminOnly, updateStatus);
router.put('/:id/department', protect, adminOnly, assignDepartment);
router.put('/:id/support', protect, toggleSupport);
router.delete('/:id', protect, deleteIssue);

module.exports = router;