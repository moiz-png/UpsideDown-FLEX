const Session = require('../models/Session');
const Class = require('../models/Class');
const Attendance = require('../models/Attendance');
const { generateToken } = require('../utils/qrGenerator');
const { getAttendanceDateKey } = require('../utils/dateUtils');
const { ensureSessionDateColumn, markBlankStudentsAbsent } = require('../utils/spreadsheetService');
const QRCode = require('qrcode');

// Store active intervals to clear them when session ends
const sessionIntervals = {};
const QR_ROTATION_INTERVAL_MS = 20000;

const markAbsentStudents = async (session) => {
    const classObj = await Class.findById(session.classId).select('students');
    if (!classObj || classObj.students.length === 0) return;

    const attendanceDate = getAttendanceDateKey(session.startTime);
    const absentTimestamp = new Date() > new Date(session.endTime) ? session.endTime : new Date();

    const operations = classObj.students.map((studentId) => ({
        updateOne: {
            filter: {
                studentId,
                classId: session.classId,
                attendanceDate
            },
            update: {
                $setOnInsert: {
                    studentId,
                        classId: session.classId,
                        sessionId: session._id,
                        attendanceDate,
                        timestamp: absentTimestamp,
                        status: 'absent'
                    }
                },
            upsert: true
        }
    }));

    try {
        await Attendance.bulkWrite(operations, { ordered: false });
    } catch (err) {
        if (err.code !== 11000) {
            throw err;
        }
    }

    try {
        await markBlankStudentsAbsent(session.classId, session.startTime);
    } catch (err) {
        console.error('Spreadsheet absent update failed:', err.message);
    }
};

// @desc    Start an attendance session
// @route   POST /api/sessions/start
// @access  Private/Teacher
exports.startSession = async (req, res) => {
    try {
        const { classId, durationMinutes } = req.body;

        // Check if class exists and teacher owns it
        const classObj = await Class.findById(classId);
        if (!classObj) {
            return res.status(404).json({ success: false, error: 'Class not found' });
        }

        if (classObj.teacher.toString() !== req.user.id) {
            return res.status(401).json({ success: false, error: 'Not authorized to start session for this class' });
        }

        // Check if there's already an active session for this class
        const existingSession = await Session.findOne({ classId, active: true });
        if (existingSession) {
            return res.status(400).json({ success: false, error: 'A session is already active for this class' });
        }

        const startTime = new Date();
        const endTime = new Date(startTime.getTime() + durationMinutes * 60000);
        const initialToken = generateToken();
        const tokenExpiry = new Date(Date.now() + QR_ROTATION_INTERVAL_MS);

        const session = await Session.create({
            classId,
            teacherId: req.user.id,
            startTime,
            endTime,
            currentToken: initialToken,
            tokenExpiry
        });

        try {
            await ensureSessionDateColumn(classId, startTime);
        } catch (err) {
            console.error('Spreadsheet date update failed:', err.message);
        }

        // Start token rotation logic
        const intervalId = setInterval(async () => {
            const currentSession = await Session.findById(session._id);

            if (!currentSession || !currentSession.active || new Date() > currentSession.endTime) {
                if (currentSession) {
                    currentSession.active = false;
                    await currentSession.save();
                    await markAbsentStudents(currentSession);
                }
                clearInterval(sessionIntervals[session._id]);
                delete sessionIntervals[session._id];
                return;
            }

            const newToken = generateToken();
            currentSession.currentToken = newToken;
            currentSession.tokenExpiry = new Date(Date.now() + QR_ROTATION_INTERVAL_MS);
            await currentSession.save();
        }, QR_ROTATION_INTERVAL_MS);

        sessionIntervals[session._id] = intervalId;

        res.status(201).json({
            success: true,
            data: session
        });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
};

// @desc    Get active session for a class (and current QR code)
// @route   GET /api/sessions/active/:classId
// @access  Private/Teacher
exports.getActiveSession = async (req, res) => {
    try {
        const session = await Session.findOne({
            classId: req.params.classId,
            active: true
        });

        if (!session) {
            return res.status(404).json({ success: false, error: 'No active session found' });
        }

        // Check if session should be expired
        if (new Date() > session.endTime) {
            session.active = false;
            await session.save();
            await markAbsentStudents(session);
            return res.status(404).json({ success: false, error: 'Session has expired' });
        }

        // Generate QR Code from token
        // Token format: sessionId:token
        const qrContent = `${session._id}:${session.currentToken}`;
        const qrDataUrl = await QRCode.toDataURL(qrContent);

        res.status(200).json({
            success: true,
            data: {
                ...session._doc,
                qrCode: qrDataUrl,
                expiresIn: Math.max(0, Math.floor((session.tokenExpiry - new Date()) / 1000))
            }
        });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
};

// @desc    End a session manually
// @route   PUT /api/sessions/end/:id
// @access  Private/Teacher
exports.endSession = async (req, res) => {
    try {
        const session = await Session.findById(req.params.id);

        if (!session) {
            return res.status(404).json({ success: false, error: 'Session not found' });
        }

        if (session.teacherId.toString() !== req.user.id) {
            return res.status(401).json({ success: false, error: 'Not authorized' });
        }

        session.active = false;
        await session.save();
        await markAbsentStudents(session);

        if (sessionIntervals[session._id]) {
            clearInterval(sessionIntervals[session._id]);
            delete sessionIntervals[session._id];
        }

        res.status(200).json({ success: true, data: {} });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
};
