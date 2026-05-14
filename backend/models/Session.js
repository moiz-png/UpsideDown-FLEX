const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema({
    classId: {
        type: mongoose.Schema.ObjectId,
        ref: 'Class',
        required: true
    },
    teacherId: {
        type: mongoose.Schema.ObjectId,
        ref: 'User',
        required: true
    },
    active: {
        type: Boolean,
        default: true
    },
    startTime: {
        type: Date,
        default: Date.now
    },
    endTime: {
        type: Date,
        required: true
    },
    currentToken: {
        type: String
    },
    tokenExpiry: {
        type: Date
    }
});

module.exports = mongoose.model('Session', sessionSchema);
