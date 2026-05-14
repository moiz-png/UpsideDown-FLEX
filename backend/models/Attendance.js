const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
    studentId: {
        type: mongoose.Schema.ObjectId,
        ref: 'User',
        required: true
    },
    classId: {
        type: mongoose.Schema.ObjectId,
        ref: 'Class',
        required: true
    },
    sessionId: {
        type: mongoose.Schema.ObjectId,
        ref: 'Session',
        required: true
    },
    timestamp: {
        type: Date,
        default: Date.now
    },
    attendanceDate: {
        type: String,
        required: true
    },
    status: {
        type: String,
        enum: ['present', 'absent'],
        default: 'present'
    }
});

// Prevent duplicate attendance for same student in same session
attendanceSchema.index({ studentId: 1, sessionId: 1 }, { unique: true });
// Prevent duplicate attendance for the same class day, even across sessions
attendanceSchema.index(
    { studentId: 1, classId: 1, attendanceDate: 1 },
    { unique: true, partialFilterExpression: { attendanceDate: { $exists: true } } }
);

module.exports = mongoose.model('Attendance', attendanceSchema);
