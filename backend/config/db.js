const mongoose = require('mongoose');

const ensureUserIndexes = async (connection) => {
    const users = connection.collection('users');
    const indexes = await users.indexes();
    const emailIndex = indexes.find((index) => index.name === 'email_1');

    if (emailIndex && !emailIndex.partialFilterExpression) {
        await users.dropIndex('email_1');
    }

    await users.createIndex(
        { email: 1 },
        {
            unique: true,
            partialFilterExpression: { email: { $type: 'string' } }
        }
    );

    await users.createIndex(
        { rollNumber: 1 },
        {
            unique: true,
            partialFilterExpression: {
                role: 'student',
                rollNumber: { $type: 'string' }
            }
        }
    );
};

const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGO_URI);
        console.log(`MongoDB Connected: ${conn.connection.host}`);
        await ensureUserIndexes(conn.connection);
    } catch (error) {
        console.error(`Error: ${error.message}`);
        process.exit(1);
    }
};

module.exports = connectDB;
