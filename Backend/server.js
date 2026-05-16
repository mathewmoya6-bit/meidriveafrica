const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
    res.json({ message: 'MEI DRIVE AFRICA API RUNNING' });
});

app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.post('/api/auth/login', (req, res) => {
    console.log('Login attempt:', req.body);
    res.json({ success: true, message: 'Login successful' });
});

app.post('/api/auth/register', (req, res) => {
    console.log('Register attempt:', req.body);
    res.json({ success: true, message: 'Registration successful' });
});

app.listen(PORT, '0.0.0.0', () => {
    console.log('========================================');
    console.log('SERVER IS RUNNING!');
    console.log('http://localhost:' + PORT);
    console.log('========================================');
});
