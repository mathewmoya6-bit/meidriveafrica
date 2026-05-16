const express = require('express');
const router = express.Router();

console.log('✅ Auth routes loaded');

router.get('/test', (req, res) => {
    res.json({ message: 'Auth test route works!' });
});

router.post('/login', (req, res) => {
    res.json({ success: true, message: 'Login successful' });
});

router.post('/register', (req, res) => {
    res.json({ success: true, message: 'Registration successful' });
});

module.exports = router;
