const mongoose = require('mongoose');
const User = require('./models/User');
const dotenv = require('dotenv');

dotenv.config();

const seedAdmin = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected to MongoDB...');

        const adminExists = await User.findOne({ email: 'admin@upside.com' });
        if (adminExists) {
            console.log('Admin already exists.');
            process.exit(0);
        }

        const admin = new User({
            name: 'System Admin',
            email: 'admin@upside.com',
            password: 'adminpassword123',
            role: 'admin'
        });

        await admin.save();
        console.log('Admin user created successfully!');
        console.log('Email: admin@upside.com');
        console.log('Password: adminpassword123');
        process.exit(0);
    } catch (err) {
        console.error('Error seeding admin:', err.message);
        process.exit(1);
    }
};

seedAdmin();
