const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Please add a name']
    },
    email: {
        type: String,
        required: [
            function() {
                return this.role !== 'student';
            },
            'Please add an email'
        ],
        trim: true,
        lowercase: true,
        match: [
            /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
            'Please add a valid email'
        ]
    },
    rollNumber: {
        type: String,
        trim: true,
        uppercase: true,
        required: [
            function() {
                return this.role === 'student';
            },
            'Please add a roll number'
        ]
    },
    password: {
        type: String,
        required: [true, 'Please add a password'],
        minlength: 6,
        select: false
    },
    role: {
        type: String,
        enum: ['admin', 'teacher', 'student'],
        default: 'student'
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

userSchema.index(
    { email: 1 },
    {
        unique: true,
        partialFilterExpression: {
            email: { $type: 'string' }
        }
    }
);

userSchema.index(
    { rollNumber: 1 },
    {
        unique: true,
        partialFilterExpression: {
            role: 'student',
            rollNumber: { $type: 'string' }
        }
    }
);

userSchema.pre('validate', function() {
    if (this.role === 'student' && this.rollNumber) {
        this.rollNumber = this.rollNumber.toUpperCase();
    }

    if (this.role === 'student') {
        this.email = undefined;
    }
});

// Encrypt password using bcrypt
userSchema.pre('save', async function() {
    if (!this.isModified('password')) {
        return;
    }
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});

// Match user entered password to hashed password in database
userSchema.methods.matchPassword = async function(enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
