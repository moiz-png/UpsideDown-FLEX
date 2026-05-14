const Attendance = require('../models/Attendance');
const Session = require('../models/Session');
const Class = require('../models/Class');
const { getAttendanceDateKey, getDateRangeFromKey } = require('../utils/dateUtils');
const { markStudentPresent, updateStudentAttendanceStatus } = require('../utils/spreadsheetService');

// @desc    Mark attendance
// @route   POST /api/attendance/mark
// @access  Private/Student
exports.markAttendance = async (req, res) => {
    try {
        const { qrToken } = req.body; // Token format from QR: "sessionId:token"

        if (!qrToken || !qrToken.includes(':')) {
            return res.status(400).json({ success: false, error: 'Invalid QR code' });
        }

        const [sessionId, token] = qrToken.split(':');

        // Find the session
        const session = await Session.findById(sessionId);
        if (!session || !session.active) {
            return res.status(400).json({ success: false, error: 'Session is not active' });
        }

        // Validate time
        if (new Date() > session.endTime) {
            session.active = false;
            await session.save();
            return res.status(400).json({ success: false, error: 'Session has expired' });
        }

        // Validate token
        if (session.currentToken !== token) {
            return res.status(400).json({ success: false, error: 'QR code has expired or is invalid' });
        }

        // Check if token has expired (15s rotation)
        if (new Date() > session.tokenExpiry) {
            return res.status(400).json({ success: false, error: 'QR code has expired, please scan the new one' });
        }

        // Check if student belongs to the class
        const classObj = await Class.findById(session.classId);
        if (!classObj.students.includes(req.user.id)) {
            return res.status(403).json({ success: false, error: 'You are not enrolled in this class' });
        }

        const attendanceDate = getAttendanceDateKey(new Date());
        const { startOfDay, endOfDay } = getDateRangeFromKey(attendanceDate);

        // Check for duplicate attendance across all sessions for this class today.
        const existingAttendance = await Attendance.findOne({
            studentId: req.user.id,
            classId: session.classId,
            $or: [
                { attendanceDate },
                {
                    attendanceDate: { $exists: false },
                    timestamp: { $gte: startOfDay, $lt: endOfDay }
                }
            ]
        });

        if (existingAttendance) {
            return res.status(409).json({ success: false, error: 'Attendance already marked for this class today' });
        }

        // Create attendance record
        const attendance = await Attendance.create({
            studentId: req.user.id,
            classId: session.classId,
            sessionId: session._id,
            attendanceDate,
            status: 'present'
        });

        try {
            await markStudentPresent(session.classId, req.user.rollNumber, session.startTime);
        } catch (spreadsheetErr) {
            console.error('Spreadsheet present update failed:', spreadsheetErr.message);
        }

        res.status(201).json({
            success: true,
            data: attendance
        });
    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({ success: false, error: 'Attendance already marked for this class today' });
        }
        res.status(400).json({ success: false, error: err.message });
    }
};

// @desc    Get attendance for a class
// @route   GET /api/attendance/:classId
// @access  Private
exports.getAttendance = async (req, res) => {
    try {
        let query;

        if (req.user.role === 'student') {
            query = Attendance.find({
                classId: req.params.classId,
                studentId: req.user.id
            }).populate('sessionId', 'startTime');
        } else {
            // Teacher or Admin: see all attendance for the class
            query = Attendance.find({ classId: req.params.classId })
                .populate('studentId', 'name email rollNumber role')
                .populate('sessionId', 'startTime');
        }

        const attendance = await query;

        res.status(200).json({
            success: true,
            count: attendance.length,
            data: attendance
        });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
};

// @desc    Update an attendance record status
// @route   PUT /api/attendance/:id/status
// @access  Private/Teacher/Admin
exports.updateAttendanceStatus = async (req, res) => {
    try {
        const { status } = req.body;

        if (!['present', 'absent'].includes(status)) {
            return res.status(400).json({ success: false, error: 'Status must be present or absent' });
        }

        const attendance = await Attendance.findById(req.params.id)
            .populate('studentId', 'name email rollNumber role')
            .populate('sessionId', 'startTime');

        if (!attendance) {
            return res.status(404).json({ success: false, error: 'Attendance record not found' });
        }

        const classObj = await Class.findById(attendance.classId);
        if (!classObj) {
            return res.status(404).json({ success: false, error: 'Class not found' });
        }

        if (req.user.role === 'teacher' && classObj.teacher.toString() !== req.user.id) {
            return res.status(403).json({ success: false, error: 'Not authorized to update this class attendance' });
        }

        attendance.status = status;
        await attendance.save();

        try {
            await updateStudentAttendanceStatus(
                attendance.classId,
                attendance.studentId?.rollNumber,
                attendance.attendanceDate || attendance.timestamp,
                status
            );
        } catch (spreadsheetErr) {
            console.error('Spreadsheet status update failed:', spreadsheetErr.message);
        }

        res.status(200).json({
            success: true,
            data: attendance
        });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
};

// @desc    Get attendance health for the logged-in student
// @route   GET /api/attendance/health/me
// @access  Private/Student
exports.getAttendanceHealth = async (req, res) => {
    try {
        if (req.user.role !== 'student') {
            return res.status(403).json({ success: false, error: 'Only students can view attendance health' });
        }

        const enrolledClasses = await Class.find({ students: req.user._id }).select('_id');
        const classIds = enrolledClasses.map((classObj) => classObj._id);

        if (classIds.length === 0) {
            return res.status(200).json({
                success: true,
                data: { present: 0, total: 0, percentage: 0 }
            });
        }

        const sessions = await Session.find({
            classId: { $in: classIds },
            startTime: { $lte: new Date() }
        }).select('classId startTime');

        const sessionDays = new Set(
            sessions.map((session) => `${session.classId.toString()}:${getAttendanceDateKey(session.startTime)}`)
        );

        const attendances = await Attendance.find({
            studentId: req.user.id,
            classId: { $in: classIds }
        }).select('classId attendanceDate timestamp');

        const presentDays = new Set(
            attendances.map((attendance) => {
                const dateKey = attendance.attendanceDate || getAttendanceDateKey(attendance.timestamp);
                return `${attendance.classId.toString()}:${dateKey}`;
            })
        );

        const present = [...presentDays].filter((day) => sessionDays.has(day)).length;
        const total = sessionDays.size;
        const percentage = total > 0 ? Math.round((present / total) * 100) : 0;

        res.status(200).json({
            success: true,
            data: { present, total, percentage }
        });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
};
