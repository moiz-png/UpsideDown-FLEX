const mongoose = require('mongoose');

const spreadsheetSchema = new mongoose.Schema({
    classId: {
        type: mongoose.Schema.ObjectId,
        ref: 'Class',
        required: true,
        unique: true
    },
    teacherId: {
        type: mongoose.Schema.ObjectId,
        ref: 'User',
        required: true
    },
    originalName: {
        type: String,
        required: true
    },
    mimeType: {
        type: String,
        default: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    },
    data: {
        type: Buffer,
        required: true
    },
    sheetName: {
        type: String,
        required: true
    },
    rollColumn: {
        type: Number,
        required: true
    },
    studentRows: {
        type: Number,
        default: 0
    },
    lastSessionDate: {
        type: String
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Spreadsheet', spreadsheetSchema);
