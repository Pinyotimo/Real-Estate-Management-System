const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const upload = require('../middleware/upload');
const { registerUser, loginUser, getMe, updateProfile, getDemoConfig, demoLogin } = require('../controllers/authController');
const rateLimit = require('../middleware/rateLimit');

const loginLimit = rateLimit({ max: 10, skipSuccessful: true, key: (req) => String(req.body?.email || '').toLowerCase() });
const registerLimit = rateLimit({ windowMs: 60 * 60 * 1000, max: 10 });

router.post('/register', registerLimit, registerUser);
router.post('/login', loginLimit, loginUser);
router.get('/demo', getDemoConfig);
router.post('/demo', demoLogin);
router.get('/me', protect, getMe);
router.put('/me', protect, upload.single('profilePicture'), updateProfile);

module.exports = router;