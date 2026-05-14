const express = require('express');
const { register, login, getMe, getTeachers } = require('../controllers/authController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', protect, authorize('admin'), register);
router.post('/login', login);
router.get('/me', protect, getMe);
router.get('/teachers', protect, authorize('admin'), getTeachers);

module.exports = router;
