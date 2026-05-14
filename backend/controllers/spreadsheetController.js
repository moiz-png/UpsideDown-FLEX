const Class = require('../models/Class');
const Spreadsheet = require('../models/Spreadsheet');
const {
    inspectWorkbook
} = require('../utils/spreadsheetService');

const getTeacherClass = async (classId, teacherId) => {
    const classObj = await Class.findById(classId);

    if (!classObj) {
        return { error: { status: 404, message: 'Class not found' } };
    }

    if (classObj.teacher.toString() !== teacherId) {
        return { error: { status: 401, message: 'Not authorized for this class' } };
    }

    return { classObj };
};

exports.uploadSpreadsheet = async (req, res) => {
    try {
        const { classObj, error } = await getTeacherClass(req.params.classId, req.user.id);
        if (error) {
            return res.status(error.status).json({ success: false, error: error.message });
        }

        if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
            return res.status(400).json({ success: false, error: 'Please upload an XLS or XLSX file' });
        }

        const originalName = req.get('x-file-name') || 'attendance-sheet.xlsx';
        const { data, sheetName, rollColumn, studentRows } = inspectWorkbook(req.body);

        const spreadsheet = await Spreadsheet.findOneAndUpdate(
            { classId: classObj._id },
            {
                classId: classObj._id,
                teacherId: req.user.id,
                originalName,
                mimeType: req.get('content-type') || undefined,
                data,
                sheetName,
                rollColumn,
                studentRows
            },
            { upsert: true, new: true, runValidators: true }
        ).select('-data');

        res.status(200).json({
            success: true,
            data: spreadsheet
        });
    } catch (err) {
        res.status(400).json({ success: false, error: `Could not process spreadsheet: ${err.message}` });
    }
};

exports.getSpreadsheet = async (req, res) => {
    try {
        const { error } = await getTeacherClass(req.params.classId, req.user.id);
        if (error) {
            return res.status(error.status).json({ success: false, error: error.message });
        }

        const spreadsheet = await Spreadsheet.findOne({ classId: req.params.classId }).select('-data');

        res.status(200).json({
            success: true,
            data: spreadsheet
        });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
};

exports.downloadSpreadsheet = async (req, res) => {
    try {
        const { error } = await getTeacherClass(req.params.classId, req.user.id);
        if (error) {
            return res.status(error.status).json({ success: false, error: error.message });
        }

        const spreadsheet = await Spreadsheet.findOne({ classId: req.params.classId });
        if (!spreadsheet) {
            return res.status(404).json({ success: false, error: 'No spreadsheet uploaded for this class' });
        }

        const safeName = spreadsheet.originalName.replace(/\.(xls|xlsx)$/i, '') || 'attendance-sheet';
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename="${safeName}-updated.xlsx"`);
        res.send(spreadsheet.data);
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
};
