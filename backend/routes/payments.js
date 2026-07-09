const express = require('express');
const router = express.Router();
const axios = require('axios');
const util = require('util');

// Get min/max payment amounts from environment variables
const MINIMUM_PAYMENT_AMOUNT = parseInt(process.env.MINIMUM_PAYMENT_AMOUNT) || 1;
const MAXIMUM_PAYMENT_AMOUNT = parseInt(process.env.MAXIMUM_PAYMENT_AMOUNT) || 500000;

// -----------------------------------------------------
// M-Pesa Credentials - WITH TRIMMING
// -----------------------------------------------------
const MPESA_CONSUMER_KEY = process.env.MPESA_CONSUMER_KEY?.trim();
const MPESA_CONSUMER_SECRET = process.env.MPESA_CONSUMER_SECRET?.trim();
const MPESA_PASSKEY = process.env.MPESA_PASSKEY?.trim();
const MPESA_SHORTCODE = process.env.MPESA_SHORTCODE?.trim() || '4095377';
const MPESA_ENVIRONMENT = process.env.MPESA_ENVIRONMENT?.trim() || 'production';
const MPESA_CALLBACK_URL = process.env.MPESA_CALLBACK_URL?.trim() || `${process.env.BACKEND_URL}/api/payments/mpesa/callback`;

// Determine which API URL to use
const MPESA_API_URL = MPESA_ENVIRONMENT === 'production' 
    ? 'https://api.safaricom.co.ke' 
    : 'https://sandbox.safaricom.co.ke';

// -----------------------------------------------------
// SANITIZE FUNCTION - PREVENTS XML BREAKING CHARACTERS
// -----------------------------------------------------
function sanitize(text) {
    if (!text) return '';
    return String(text)
        .replace(/&/g, 'and')
        .replace(/</g, '')
        .replace(/>/g, '')
        .replace(/"/g, '')
        .replace(/'/g, '')
        .replace(/\n/g, ' ')
        .replace(/\r/g, ' ')
        .trim();
}

// -----------------------------------------------------
// NORMALIZE PHONE NUMBER - FIXED
// -----------------------------------------------------
function normalizePhone(phone) {
    if (!phone) return '';
    let cleaned = String(phone).trim().replace(/\s/g, '');
    
    // Remove + prefix
    if (cleaned.startsWith('+')) {
        cleaned = cleaned.substring(1);
    }
    
    // Handle 07xxxxxxxx format (local)
    if (cleaned.startsWith('07')) {
        cleaned = '254' + cleaned.substring(1);
    }
    
    // Handle 01xxxxxxxx format (local)
    if (cleaned.startsWith('01')) {
        cleaned = '254' + cleaned.substring(1);
    }
    
    // Handle 7xxxxxxxx format (missing country code)
    if (cleaned.startsWith('7') && cleaned.length === 9) {
        cleaned = '254' + cleaned;
    }
    
    // Ensure it starts with 254 and is 12 digits
    if (!cleaned.startsWith('254')) {
        cleaned = '254' + cleaned;
    }
    
    return cleaned;
}

// Validate M-Pesa credentials on startup
console.log('========================================');
console.log('💰 M-PESA CONFIGURATION');
console.log('========================================');
console.log(`   Environment: ${MPESA_ENVIRONMENT}`);
console.log(`   API URL: ${MPESA_API_URL}`);
console.log(`   Shortcode: ${MPESA_SHORTCODE}`);
console.log(`   Consumer Key: ${MPESA_CONSUMER_KEY ? MPESA_CONSUMER_KEY.substring(0, 10) + '...' : 'MISSING'}`);
console.log(`   Consumer Secret: ${MPESA_CONSUMER_SECRET ? '✓ SET' : '❌ MISSING'}`);
console.log(`   Passkey: ${MPESA_PASSKEY ? '✓ SET' : '❌ MISSING'}`);
console.log(`   Passkey Length: ${MPESA_PASSKEY ? MPESA_PASSKEY.length : 0}`);
console.log(`   Callback URL: ${MPESA_CALLBACK_URL}`);
console.log('========================================');

if (!MPESA_CONSUMER_KEY || !MPESA_CONSUMER_SECRET || !MPESA_PASSKEY) {
    console.error('❌ ERROR: Missing M-Pesa credentials in environment variables!');
    console.error('   Please set: MPESA_CONSUMER_KEY, MPESA_CONSUMER_SECRET, MPESA_PASSKEY');
}

// -----------------------------------------------------
// Helper: Get timestamp
// -----------------------------------------------------
function getTimestamp() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${year}${month}${day}${hours}${minutes}${seconds}`;
}

// -----------------------------------------------------
// Helper: Get M-Pesa Access Token
// -----------------------------------------------------
async function getMpesaAccessToken() {
    if (!MPESA_CONSUMER_KEY || !MPESA_CONSUMER_SECRET) {
        throw new Error('M-Pesa credentials are not configured. Please check your environment variables.');
    }

    const auth = Buffer.from(`${MPESA_CONSUMER_KEY}:${MPESA_CONSUMER_SECRET}`).toString('base64');
    
    console.log('🔑 Requesting M-Pesa access token...');
    console.log(`   Environment: ${MPESA_ENVIRONMENT}`);
    console.log(`   API URL: ${MPESA_API_URL}`);
    
    try {
        const response = await axios.get(
            `${MPESA_API_URL}/oauth/v1/generate?grant_type=client_credentials`,
            {
                headers: { 
                    Authorization: `Basic ${auth}`,
                    'Content-Type': 'application/json'
                },
                timeout: 30000
            }
        );
        
        if (!response.data || !response.data.access_token) {
            console.error('❌ No access token in response:', response.data);
            throw new Error('No access token received from Safaricom');
        }
        
        console.log('✅ M-Pesa access token obtained successfully');
        return response.data.access_token;
        
    } catch (error) {
        console.error('❌ Error getting M-Pesa token:');
        console.error('   Status:', error.response?.status);
        console.error('   Message:', error.response?.data?.errorMessage || error.message);
        
        if (error.response?.status === 400) {
            const errorMsg = error.response?.data?.errorMessage || '';
            if (errorMsg.includes('Invalid consumer key') || errorMsg.includes('invalid_consumer_key')) {
                throw new Error('Invalid M-Pesa Consumer Key. Please check your credentials.');
            } else if (errorMsg.includes('Invalid consumer secret') || errorMsg.includes('invalid_consumer_secret')) {
                throw new Error('Invalid M-Pesa Consumer Secret. Please check your credentials.');
            } else {
                throw new Error(`M-Pesa authentication failed: ${errorMsg || 'Invalid credentials'}`);
            }
        }
        
        if (error.code === 'ECONNABORTED' || error.code === 'ENOTFOUND') {
            throw new Error(`Network error connecting to Safaricom (${MPESA_API_URL}). Please check your internet connection.`);
        }
        
        throw new Error(`Failed to get M-Pesa token: ${error.response?.data?.errorMessage || error.message}`);
    }
}

// -----------------------------------------------------
// M-Pesa STK Push Endpoint - FULLY FIXED
// -----------------------------------------------------
router.post('/mpesa/initiate', async (req, res) => {
    const startTime = Date.now();
    
    try {
        const { phone, amount, courseId, userId, email, courseName, accountReference, transactionDesc } = req.body;
        
        // NORMALIZE PHONE NUMBER
        const normalizedPhone = normalizePhone(phone);
        
        console.log('========================================');
        console.log('📱 STK PUSH INITIATION');
        console.log('========================================');
        console.log(`🌍 Environment: ${MPESA_ENVIRONMENT}`);
        console.log(`🏦 API URL: ${MPESA_API_URL}`);
        console.log('📞 Raw Phone:', phone);
        console.log('📞 Normalized Phone:', normalizedPhone);
        console.log('💰 Amount:', amount);
        console.log('📚 Course ID:', courseId);
        console.log('👤 User ID:', userId);
        console.log('========================================');
        
        // Validate required fields
        if (!phone) {
            return res.status(400).json({ success: false, error: 'Phone number is required' });
        }
        
        // Validate normalized phone
        if (!normalizedPhone || !normalizedPhone.startsWith('254') || normalizedPhone.length !== 12) {
            return res.status(400).json({ 
                success: false, 
                error: `Invalid phone number format. Expected 2547XXXXXXXX, got: ${normalizedPhone}`
            });
        }
        
        if (!amount || amount < MINIMUM_PAYMENT_AMOUNT) {
            return res.status(400).json({ 
                success: false, 
                error: `Amount must be at least ${MINIMUM_PAYMENT_AMOUNT} KES` 
            });
        }
        
        if (amount > MAXIMUM_PAYMENT_AMOUNT) {
            return res.status(400).json({ 
                success: false, 
                error: `Amount cannot exceed ${MAXIMUM_PAYMENT_AMOUNT} KES` 
            });
        }
        
        if (!courseId) {
            return res.status(400).json({ success: false, error: 'Course ID is required' });
        }
        
        if (!userId) {
            return res.status(400).json({ success: false, error: 'User ID is required' });
        }
        
        // Get access token
        let accessToken;
        try {
            accessToken = await getMpesaAccessToken();
        } catch (tokenError) {
            console.error('❌ Token error:', tokenError.message);
            return res.status(500).json({
                success: false,
                error: tokenError.message || 'Failed to authenticate with M-Pesa. Please check credentials.',
                environment: MPESA_ENVIRONMENT,
                responseTime: `${Date.now() - startTime}ms`
            });
        }
        
        const timestamp = getTimestamp();
        const password = Buffer.from(`${MPESA_SHORTCODE}${MPESA_PASSKEY}${timestamp}`).toString('base64');
        
        // SANITIZE text fields
        const sanitizedAccountRef = sanitize(accountReference || `C${courseId}`);
        const sanitizedTransactionDesc = sanitize(transactionDesc || 'Payment');
        
        const stkRequest = {
            BusinessShortCode: MPESA_SHORTCODE,
            Password: password,
            Timestamp: timestamp,
            TransactionType: 'CustomerPayBillOnline',
            Amount: Math.round(amount),
            PartyA: normalizedPhone,
            PartyB: MPESA_SHORTCODE,
            PhoneNumber: normalizedPhone,
            CallBackURL: MPESA_CALLBACK_URL,
            AccountReference: sanitizedAccountRef,
            TransactionDesc: sanitizedTransactionDesc
        };
        
        // LOG THE FULL REQUEST BEING SENT
        console.log('========== STK REQUEST ==========');
        console.log(JSON.stringify(stkRequest, null, 2));
        console.log('=================================');
        console.log('📤 Sending STK Push to Safaricom...');
        console.log(`   URL: ${MPESA_API_URL}/mpesa/stkpush/v1/processrequest`);
        console.log('   Paybill:', MPESA_SHORTCODE);
        console.log('   Amount:', Math.round(amount));
        console.log('   Phone:', normalizedPhone);
        console.log('   Callback:', MPESA_CALLBACK_URL);
        console.log('   AccountReference:', sanitizedAccountRef);
        console.log('   TransactionDesc:', sanitizedTransactionDesc);
        
        const stkResponse = await axios.post(
            `${MPESA_API_URL}/mpesa/stkpush/v1/processrequest`,
            stkRequest,
            {
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                },
                timeout: 35000
            }
        );
        
        console.log('✅ STK Push Response:', stkResponse.data);
        
        if (stkResponse.data.ResponseCode !== '0') {
            throw new Error(stkResponse.data.ResponseDescription || 'STK Push failed');
        }
        
        res.json({
            success: true,
            checkoutRequestID: stkResponse.data.CheckoutRequestID,
            merchantRequestID: stkResponse.data.MerchantRequestID,
            message: 'STK push sent. Check your phone for M-Pesa prompt.',
            warning: MPESA_ENVIRONMENT === 'production' ? '⚠️ REAL MONEY will be deducted from your M-Pesa account' : '⚠️ TEST MODE - No real money will be deducted',
            paybill: MPESA_SHORTCODE,
            environment: MPESA_ENVIRONMENT,
            responseTime: `${Date.now() - startTime}ms`
        });
        
    } catch (error) {
        console.error('❌ Payment error:', error.message);
        
        // Enhanced error logging with util.inspect
        if (error.response) {
            console.error('   Status:', error.response.status);
            console.error('   Headers:', JSON.stringify(error.response.headers, null, 2));
            console.error('   Data (JSON):', JSON.stringify(error.response.data, null, 2));
            console.error('   Data (inspect):', util.inspect(error.response.data, { depth: null, colors: false }));
            
            // Parse SOAP fault if present
            if (error.response.data?.Envelope?.Body?.Fault) {
                const fault = error.response.data.Envelope.Body.Fault;
                console.error('   SOAP Fault:', util.inspect(fault, { depth: null, colors: false }));
                const faultString = fault.faultstring || fault.detail || 'SOAP Error';
                return res.status(500).json({
                    success: false,
                    error: faultString,
                    environment: MPESA_ENVIRONMENT,
                    responseTime: `${Date.now() - startTime}ms`
                });
            }
        }
        
        res.status(500).json({
            success: false,
            error: error.message || 'Payment initiation failed',
            environment: MPESA_ENVIRONMENT,
            responseTime: `${Date.now() - startTime}ms`
        });
    }
});

// -----------------------------------------------------
// Check Payment Status
// -----------------------------------------------------
router.post('/mpesa/status', async (req, res) => {
    try {
        const { checkoutRequestID } = req.body;
        
        if (!checkoutRequestID) {
            return res.status(400).json({
                success: false,
                error: 'CheckoutRequestID required'
            });
        }
        
        console.log(`🔍 Checking payment status for: ${checkoutRequestID}`);
        
        const accessToken = await getMpesaAccessToken();
        const timestamp = getTimestamp();
        const password = Buffer.from(`${MPESA_SHORTCODE}${MPESA_PASSKEY}${timestamp}`).toString('base64');
        
        const statusResponse = await axios.post(
            `${MPESA_API_URL}/mpesa/stkpushquery/v1/query`,
            {
                BusinessShortCode: MPESA_SHORTCODE,
                Password: password,
                Timestamp: timestamp,
                CheckoutRequestID: checkoutRequestID
            },
            {
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                },
                timeout: 30000
            }
        );
        
        const resultCode = statusResponse.data.ResultCode;
        const isCompleted = resultCode === '0';
        const resultDesc = statusResponse.data.ResultDesc;
        
        console.log(`📊 Status: ${isCompleted ? 'COMPLETED' : 'PENDING'} - ${resultDesc}`);
        
        res.json({
            success: true,
            status: isCompleted ? 'completed' : 'pending',
            message: resultDesc,
            resultCode: resultCode,
            resultDesc: resultDesc
        });
        
    } catch (error) {
        console.error('Status check error:', error.response?.data || error.message);
        res.status(500).json({
            success: false,
            status: 'failed',
            error: error.response?.data?.errorMessage || error.message
        });
    }
});

// -----------------------------------------------------
// M-Pesa Callback (Webhook)
// -----------------------------------------------------
router.post('/mpesa/callback', (req, res) => {
    console.log('📞 M-Pesa Callback received at:', new Date().toISOString());
    console.log('   Body:', JSON.stringify(req.body, null, 2));
    
    const { Body } = req.body;
    if (Body && Body.stkCallback) {
        const { ResultCode, ResultDesc, CheckoutRequestID, CallbackMetadata } = Body.stkCallback;
        
        if (ResultCode === 0) {
            const items = CallbackMetadata?.Item || [];
            const receiptNumber = items.find(item => item.Name === 'MpesaReceiptNumber')?.Value;
            const amount = items.find(item => item.Name === 'Amount')?.Value;
            const phoneNumber = items.find(item => item.Name === 'PhoneNumber')?.Value;
            
            console.log(`✅ PAYMENT SUCCESSFUL!`);
            console.log(`   Receipt: ${receiptNumber}`);
            console.log(`   Amount: KES ${amount}`);
            console.log(`   Phone: ${phoneNumber}`);
            console.log(`   CheckoutID: ${CheckoutRequestID}`);
        } else {
            console.log(`❌ PAYMENT FAILED: ${ResultDesc}`);
            console.log(`   Result Code: ${ResultCode}`);
            console.log(`   CheckoutID: ${CheckoutRequestID}`);
        }
    } else {
        console.log('⚠️ No stkCallback in webhook body');
        console.log('   Full body:', JSON.stringify(req.body, null, 2));
    }
    
    res.json({ ResultCode: 0, ResultDesc: 'Success' });
});

// -----------------------------------------------------
// Test endpoint
// -----------------------------------------------------
router.get('/mpesa/test', async (req, res) => {
    const startTime = Date.now();
    try {
        const hasCredentials = !!(MPESA_CONSUMER_KEY && MPESA_CONSUMER_SECRET && MPESA_PASSKEY);
        
        if (!hasCredentials) {
            return res.status(500).json({
                success: false,
                error: 'M-Pesa credentials are not fully configured',
                missing: {
                    consumerKey: !MPESA_CONSUMER_KEY,
                    consumerSecret: !MPESA_CONSUMER_SECRET,
                    passkey: !MPESA_PASSKEY
                },
                paybill: MPESA_SHORTCODE
            });
        }
        
        const token = await getMpesaAccessToken();
        res.json({
            success: true,
            message: 'M-Pesa API connection successful',
            paybill: MPESA_SHORTCODE,
            mode: MPESA_ENVIRONMENT || 'production',
            minAmount: MINIMUM_PAYMENT_AMOUNT,
            maxAmount: MAXIMUM_PAYMENT_AMOUNT,
            credentialsConfigured: true,
            responseTime: `${Date.now() - startTime}ms`,
            warning: '⚠️ Real money will be deducted from customer accounts'
        });
    } catch (error) {
        console.error('Test endpoint error:', error.message);
        res.status(500).json({
            success: false,
            error: error.message,
            mode: MPESA_ENVIRONMENT || 'production',
            paybill: MPESA_SHORTCODE,
            credentialsConfigured: !!(MPESA_CONSUMER_KEY && MPESA_CONSUMER_SECRET && MPESA_PASSKEY),
            responseTime: `${Date.now() - startTime}ms`
        });
    }
});

// -----------------------------------------------------
// Timeout endpoint
// -----------------------------------------------------
router.post('/mpesa/timeout', (req, res) => {
    console.log('⏰ M-Pesa Timeout received:', JSON.stringify(req.body, null, 2));
    res.json({ ResultCode: 0, ResultDesc: 'Success' });
});

// -----------------------------------------------------
// Result endpoint
// -----------------------------------------------------
router.post('/mpesa/result', (req, res) => {
    console.log('📊 M-Pesa Result received:', JSON.stringify(req.body, null, 2));
    res.json({ ResultCode: 0, ResultDesc: 'Success' });
});

// -----------------------------------------------------
// Confirmation endpoint
// -----------------------------------------------------
router.post('/mpesa/confirmation', (req, res) => {
    console.log('✅ M-Pesa Confirmation received:', JSON.stringify(req.body, null, 2));
    res.json({ ResultCode: 0, ResultDesc: 'Success' });
});

// -----------------------------------------------------
// Validation endpoint
// -----------------------------------------------------
router.post('/mpesa/validation', (req, res) => {
    console.log('🔐 M-Pesa Validation received:', JSON.stringify(req.body, null, 2));
    res.json({ ResultCode: 0, ResultDesc: 'Success' });
});

module.exports = router;
