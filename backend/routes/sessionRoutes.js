const express = require('express');
const { startSession, getActiveSession, endSession } = require('../controllers/sessionController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.post('/start', authorize('teacher'), startSession);
router.get('/active/:classId', authorize('teacher'), getActiveSession);
router.put('/end/:id', authorize('teacher'), endSession);

module.exports = router;
