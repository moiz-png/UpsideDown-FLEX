const express = require('express');
const {
    uploadSpreadsheet,
    getSpreadsheet,
    downloadSpreadsheet
} = require('../controllers/spreadsheetController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.use(authorize('teacher'));

router.get('/:classId', getSpreadsheet);
router.get('/:classId/download', downloadSpreadsheet);
router.put(
    '/:classId',
    express.raw({
        type: [
            'application/octet-stream',
            'application/vnd.ms-excel',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        ],
        limit: '15mb'
    }),
    uploadSpreadsheet
);

module.exports = router;
