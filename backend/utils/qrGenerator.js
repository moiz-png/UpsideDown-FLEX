const crypto = require('crypto');

/**
 * Generate a random token for QR code rotation
 * @returns {string} Random hex string
 */
exports.generateToken = () => {
    return crypto.randomBytes(20).toString('hex');
};
