const express = require('express');
const { markAttendance, getAttendance, getAttendanceHealth, updateAttendanceStatus } = require('../controllers/attendanceController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.post('/mark', authorize('student'), markAttendance);
router.get('/health/me', authorize('student'), getAttendanceHealth);
router.put('/:id/status', authorize('teacher', 'admin'), updateAttendanceStatus);
router.get('/:classId', getAttendance);

module.exports = router;
