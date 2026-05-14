const jwt = require('jsonwebtoken');
const User = require('../models/User');

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public (Normally Admin only for teachers/students, but keeping it open for now)
exports.register = async (req, res, next) => {
    try {
        const { name, email, password, role, rollNumber } = req.body;
        const normalizedRole = role || 'student';
        const normalizedRollNumber = rollNumber?.trim().toUpperCase();

        if (normalizedRole === 'student' && !normalizedRollNumber) {
            return res.status(400).json({
                success: false,
                error: 'Please add a roll number'
            });
        }

        // Create user
        const user = await User.create({
            name,
            email: normalizedRole === 'student' ? undefined : email,
            rollNumber: normalizedRole === 'student' ? normalizedRollNumber : undefined,
            password,
            role: normalizedRole
        });

        sendTokenResponse(user, 200, res);
    } catch (err) {
        res.status(400).json({
            success: false,
            error: err.message
        });
    }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res, next) => {
    try {
        const { email, identifier, rollNumber, password } = req.body;
        const loginId = (identifier || rollNumber || email || '').trim();

        // Validate login identifier & password
        if (!loginId || !password) {
            return res.status(400).json({
                success: false,
                error: 'Please provide an email or roll number and password'
            });
        }

        // Check for user
        const normalizedLoginId = loginId.toUpperCase();
        const user = await User.findOne({
            $or: [
                { email: loginId.toLowerCase() },
                { rollNumber: normalizedLoginId }
            ]
        }).select('+password');

        if (!user) {
            return res.status(401).json({
                success: false,
                error: 'Invalid credentials'
            });
        }

        // Check if password matches
        const isMatch = await user.matchPassword(password);

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                error: 'Invalid credentials'
            });
        }

        sendTokenResponse(user, 200, res);
    } catch (err) {
        res.status(400).json({
            success: false,
            error: err.message
        });
    }
};

// @desc    Get current logged in user
// @route   POST /api/auth/me
// @access  Private
exports.getMe = async (req, res, next) => {
    const user = await User.findById(req.user.id);

    res.status(200).json({
        success: true,
        data: user
    });
};

// @desc    Get all teachers
// @route   GET /api/auth/teachers
// @access  Private (Admin only)
exports.getTeachers = async (req, res, next) => {
    try {
        const teachers = await User.find({ role: 'teacher' }).select('name email _id');
        res.status(200).json({
            success: true,
            data: teachers
        });
    } catch (err) {
        res.status(400).json({
            success: false,
            error: err.message
        });
    }
};

// Get token from model, create cookie and send response
const sendTokenResponse = (user, statusCode, res) => {
    // Create token
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
        expiresIn: '30d'
    });

    res.status(statusCode).json({
        success: true,
        token,
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            rollNumber: user.rollNumber,
            role: user.role
        }
    });
};
