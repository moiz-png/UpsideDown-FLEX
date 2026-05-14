const Class = require('../models/Class');
const User = require('../models/User');

// @desc    Create a new class
// @route   POST /api/classes
// @access  Private/Admin
exports.createClass = async (req, res) => {
    try {
        const { name, teacherId, students } = req.body;

        // Check if teacher exists and is a teacher
        const teacher = await User.findById(teacherId);
        if (!teacher || teacher.role !== 'teacher') {
            return res.status(400).json({
                success: false,
                error: 'Invalid teacher ID'
            });
        }

        const newClass = await Class.create({
            name,
            teacher: teacherId,
            students: students || []
        });

        res.status(201).json({
            success: true,
            data: newClass
        });
    } catch (err) {
        res.status(400).json({
            success: false,
            error: err.message
        });
    }
};

// @desc    Get all classes (filtered by role)
// @route   GET /api/classes
// @access  Private
exports.getClasses = async (req, res) => {
    try {
        console.log(`GET /api/classes - User Role: ${req.user.role}, ID: ${req.user.id}`);
        let query;

        if (req.user.role === 'admin') {
            query = Class.find().populate('teacher', 'name email');
        } else if (req.user.role === 'teacher') {
            query = Class.find({ teacher: req.user._id });
        } else {
            // Student: find classes where student is enrolled
            query = Class.find({ students: req.user._id }).populate('teacher', 'name email');
        }

        const classes = await query;
        console.log(`Found ${classes.length} enrolled classes for student`);

        res.status(200).json({
            success: true,
            count: classes.length,
            data: classes
        });
    } catch (err) {
        console.error('Error in getClasses:', err);
        res.status(400).json({
            success: false,
            error: err.message
        });
    }
};

// @desc    Get single class
// @route   GET /api/classes/:id
// @access  Private
exports.getClass = async (req, res) => {
    try {
        const singleClass = await Class.findById(req.params.id)
            .populate('teacher', 'name email')
            .populate('students', 'name email rollNumber role');

        if (!singleClass) {
            return res.status(404).json({
                success: false,
                error: 'Class not found'
            });
        }

        res.status(200).json({
            success: true,
            data: singleClass
        });
    } catch (err) {
        res.status(400).json({
            success: false,
            error: err.message
        });
    }
};

// @desc    Enroll in a class
// @route   POST /api/classes/:id/enroll
// @access  Private (Student only)
exports.enrollClass = async (req, res) => {
    try {
        const studentId = req.user.id;
        const classId = req.params.id;

        const updatedClass = await Class.findById(classId);

        if (!updatedClass) {
            return res.status(404).json({
                success: false,
                error: 'Class not found'
            });
        }

        // Check if student is already enrolled
        if (updatedClass.students.includes(studentId)) {
            return res.status(400).json({
                success: false,
                error: 'Already enrolled in this class'
            });
        }

        updatedClass.students.push(studentId);
        await updatedClass.save();

        res.status(200).json({
            success: true,
            data: updatedClass
        });
    } catch (err) {
        res.status(400).json({
            success: false,
            error: err.message
        });
    }
};

// @desc    Get all available classes for enrollment
// @route   GET /api/classes/available
// @access  Private (Student only)
exports.getAvailableClasses = async (req, res) => {
    try {
        console.log(`Fetching available classes for user: ${req.user._id}`);
        const all_classes = await Class.find().populate('teacher', 'name email');

        // Filter manually to be safe
        const available = all_classes.filter(c =>
            !c.students.some(s => s.toString() === req.user._id.toString())
        );

        console.log(`Total: ${all_classes.length}, Available: ${available.length}`);

        res.status(200).json({
            success: true,
            count: available.length,
            data: available
        });
    } catch (err) {
        console.error('Error in getAvailableClasses:', err);
        res.status(400).json({
            success: false,
            error: err.message
        });
    }
};
