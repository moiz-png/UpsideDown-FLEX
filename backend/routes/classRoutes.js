const express = require('express');
const { createClass, getClasses, getClass, enrollClass, getAvailableClasses } = require('../controllers/classController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/available', authorize('student'), getAvailableClasses);
router.post('/:id/enroll', authorize('student'), enrollClass);

router.route('/')
    .get(getClasses)
    .post(authorize('admin'), createClass);

router.route('/:id')
    .get(getClass);

module.exports = router;
