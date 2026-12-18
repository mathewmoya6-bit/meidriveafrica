const express = require('express');
const router = express.Router();
const axios = require('axios');
const util = require('util');
const { supabaseAdmin } = require('../config/supabase');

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
// QUIZ BANK SUBSCRIPTION (independent from course enrolments)
// -----------------------------------------------------
async function authenticatedUser(req) {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!token || !supabaseAdmin) return null;
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    return error ? null : data.user;
}

router.get('/quiz-bank/status', async (req, res) => {
    try {
        const user = await authenticatedUser(req);
        if (!user) return res.status(401).json({ success: false, error: 'Please log in to access Quiz Bank.' });
        const { data, error } = await supabaseAdmin
            .from('quiz_bank_subscriptions')
            .select('starts_at, expires_at')
            .eq('user_id', user.id)
            .maybeSingle();
        if (error) throw error;
        const active = !!data && new Date(data.expires_at).getTime() > Date.now();
        return res.json({
            success: true,
            active,
            startsAt: data?.starts_at || null,
            expiresAt: data?.expires_at || null,
            price: 300,
            validityDays: 30
        });
    } catch (error) {
        console.error('[Quiz Bank status]', error.message);
        return res.status(500).json({ success: false, error: 'Could not check Quiz Bank subscription.' });
    }
});

router.get('/quiz-bank/questions', async (req, res) => {
    try {
        const user = await authenticatedUser(req);
        if (!user) return res.status(401).json({ success: false, error: 'Please log in to access Quiz Bank.' });
        const { data: subscription, error: subscriptionError } = await supabaseAdmin
            .from('quiz_bank_subscriptions')
            .select('expires_at')
            .eq('user_id', user.id)
            .maybeSingle();
        if (subscriptionError) throw subscriptionError;
        if (!subscription || new Date(subscription.expires_at).getTime() <= Date.now()) {
            return res.status(403).json({ success: false, code: 'SUBSCRIPTION_REQUIRED', error: 'Your Quiz Bank subscription is not active.' });
        }
        const { data, error } = await supabaseAdmin
            .from('quiz_questions')
            .select('id, category, subcategory, difficulty, question, option_a, option_b, option_c, option_d, image_url')
            .eq('is_active', true)
            .order('id', { ascending: true });
        if (error) throw error;
        return res.json({ success: true, questions: data || [], expiresAt: subscription.expires_at });
    } catch (error) {
        console.error('[Quiz Bank questions]', error.message);
        return res.status(500).json({ success: false, error: 'Could not load Quiz Bank questions.' });
    }
});

router.post('/quiz-bank/answer', async (req, res) => {
    try {
        const user = await authenticatedUser(req);
        if (!user) return res.status(401).json({ success: false, error: 'Please log in to submit an answer.' });
        const questionId = Number(req.body.questionId);
        const selectedOption = Number(req.body.selectedOption);
        if (!Number.isInteger(questionId) || questionId < 1 || !Number.isInteger(selectedOption) || selectedOption < 0 || selectedOption > 3) {
            return res.status(400).json({ success: false, error: 'Invalid question or answer.' });
        }
        const { data: subscription, error: subError } = await supabaseAdmin
            .from('quiz_bank_subscriptions').select('expires_at').eq('user_id', user.id).maybeSingle();
        if (subError) throw subError;
        if (!subscription || new Date(subscription.expires_at).getTime() <= Date.now()) {
            return res.status(403).json({ success: false, code: 'SUBSCRIPTION_REQUIRED', error: 'Your Quiz Bank subscription is not active.' });
        }
        const { data: question, error } = await supabaseAdmin
            .from('quiz_questions').select('correct_option, explanation').eq('id', questionId).eq('is_active', true).maybeSingle();
        if (error) throw error;
        if (!question) return res.status(404).json({ success: false, error: 'Question not found.' });
        const correct = selectedOption === Number(question.correct_option);
        return res.json({
            success: true,
            correct,
            correctOption: Number(question.correct_option),
            explanation: question.explanation || 'Review this topic and try another question.'
        });
    } catch (error) {
        console.error('[Quiz Bank answer]', error.message);
        return res.status(500).json({ success: false, error: 'Could not check this answer.' });
    }
});

router.post('/quiz-bank/initiate', async (req, res) => {
    try {
        const user = await authenticatedUser(req);
        if (!user) return res.status(401).json({ success: false, error: 'Please log in before paying.' });
        const phone = normalizePhone(req.body.phone);
        if (!/^254[17]\d{8}$/.test(phone)) {
            return res.status(400).json({ success: false, error: 'Enter a valid Kenyan M-Pesa number.' });
        }
        if (!MPESA_CONSUMER_KEY || !MPESA_CONSUMER_SECRET || !MPESA_PASSKEY) {
            return res.status(503).json({ success: false, error: 'M-Pesa is not configured.' });
        }

        const accessToken = await getMpesaAccessToken();
        const timestamp = getTimestamp();
        const password = Buffer.from(`${MPESA_SHORTCODE}${MPESA_PASSKEY}${timestamp}`).toString('base64');
        const callbackUrl = MPESA_CALLBACK_URL;
        const stkRequest = {
            BusinessShortCode: MPESA_SHORTCODE,
            Password: password,
            Timestamp: timestamp,
            TransactionType: 'CustomerPayBillOnline',
            Amount: 300,
            PartyA: phone,
            PartyB: MPESA_SHORTCODE,
            PhoneNumber: phone,
            CallBackURL: callbackUrl,
            AccountReference: 'QUIZBANK',
            TransactionDesc: 'MEI Drive Quiz Bank 30-day access'
        };
        const response = await axios.post(
            `${MPESA_API_URL}/mpesa/stkpush/v1/processrequest`,
            stkRequest,
            { headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }, timeout: 35000 }
        );
        if (response.data?.ResponseCode !== '0' || !response.data?.CheckoutRequestID) {
            throw new Error(response.data?.ResponseDescription || 'Safaricom did not accept the STK request.');
        }
        const { error: saveError } = await supabaseAdmin.from('quiz_bank_payments').insert({
            user_id: user.id,
            checkout_request_id: response.data.CheckoutRequestID,
            merchant_request_id: response.data.MerchantRequestID || null,
            phone_number: phone,
            amount: 300,
            status: 'pending'
        });
        if (saveError) throw saveError;
        return res.json({
            success: true,
            checkoutRequestID: response.data.CheckoutRequestID,
            message: 'STK prompt sent. Complete the KES 300 payment on your phone.',
            amount: 300,
            validityDays: 30,
            paybill: MPESA_SHORTCODE
        });
    } catch (error) {
        console.error('[Quiz Bank STK initiation]', error.response?.data || error.message);
        return res.status(500).json({ success: false, error: error.response?.data?.errorMessage || error.message || 'Could not initiate payment.' });
    }
});


// -----------------------------------------------------
// QUIZ BANK ADMIN REPORTING (admin-only)
// -----------------------------------------------------
async function authenticatedQuizBankAdmin(req) {
    const user = await authenticatedUser(req);
    if (!user) return null;

    const [adminResult, dimsResult] = await Promise.all([
        supabaseAdmin.from('admin_users')
            .select('id, role, is_super_admin, is_active, permissions')
            .eq('id', user.id)
            .maybeSingle(),
        supabaseAdmin.from('dims_platform_admins')
            .select('user_id')
            .eq('user_id', user.id)
            .maybeSingle()
    ]);

    const admin = adminResult.error ? null : adminResult.data;
    const isAdminUser = !!admin && admin.is_active !== false &&
        (admin.is_super_admin === true ||
         ['admin', 'super_admin', 'platform_admin'].includes(String(admin.role || '').toLowerCase()) ||
         (Array.isArray(admin.permissions) && admin.permissions.includes('manage_quiz_bank')));
    const isDimsPlatformAdmin = !dimsResult.error && !!dimsResult.data;
    if (adminResult.error && dimsResult.error) {
        throw new Error('Could not verify administrator permissions.');
    }
    return (isAdminUser || isDimsPlatformAdmin) ? user : null;
}

router.get('/quiz-bank/admin/summary', async (req, res) => {
    try {
        const admin = await authenticatedQuizBankAdmin(req);
        if (!admin) return res.status(403).json({ success: false, error: 'Administrator access required.' });

        const [paymentsResult, subscriptionsResult, questionResult] = await Promise.all([
            supabaseAdmin.from('quiz_bank_payments')
                .select('id, user_id, phone_number, amount, status, mpesa_receipt_number, result_desc, created_at, paid_at')
                .order('created_at', { ascending: false }).limit(100),
            supabaseAdmin.from('quiz_bank_subscriptions')
                .select('user_id, starts_at, expires_at, last_receipt, updated_at')
                .order('updated_at', { ascending: false }).limit(500),
            supabaseAdmin.from('quiz_questions')
                .select('id, is_active', { count: 'exact' })
        ]);
        if (paymentsResult.error) throw paymentsResult.error;
        if (subscriptionsResult.error) throw subscriptionsResult.error;
        if (questionResult.error) throw questionResult.error;

        const userIds = [...new Set([
            ...(paymentsResult.data || []).map(x => x.user_id),
            ...(subscriptionsResult.data || []).map(x => x.user_id)
        ])];
        let profiles = [];
        if (userIds.length) {
            const profileResult = await supabaseAdmin.from('user_profiles')
                .select('id, email, full_name').in('id', userIds);
            if (!profileResult.error) profiles = profileResult.data || [];
        }
        const profileMap = Object.fromEntries(profiles.map(x => [x.id, x]));
        const now = Date.now();
        const subscriptions = (subscriptionsResult.data || []).map(x => ({
            ...x,
            active: new Date(x.expires_at).getTime() > now,
            email: profileMap[x.user_id]?.email || null,
            fullName: profileMap[x.user_id]?.full_name || null
        }));
        const payments = (paymentsResult.data || []).map(x => ({
            ...x,
            email: profileMap[x.user_id]?.email || null,
            fullName: profileMap[x.user_id]?.full_name || null
        }));
        const activeSubscriptions = subscriptions.filter(x => x.active).length;
        const paidPayments = payments.filter(x => x.status === 'paid');
        return res.json({
            success: true,
            pricing: { amount: 300, validityDays: 30, paybill: MPESA_SHORTCODE },
            stats: {
                totalQuestions: questionResult.count ?? (questionResult.data || []).length,
                activeQuestions: (questionResult.data || []).filter(x => x.is_active === true).length,
                activeSubscriptions,
                expiredSubscriptions: subscriptions.length - activeSubscriptions,
                pendingPayments: payments.filter(x => x.status === 'pending').length,
                failedPayments: payments.filter(x => x.status === 'failed').length,
                paidPayments: paidPayments.length,
                paidRevenue: paidPayments.reduce((sum, x) => sum + Number(x.amount || 0), 0)
            },
            subscriptions,
            payments
        });
    } catch (error) {
        console.error('[Quiz Bank admin summary]', error.message);
        return res.status(500).json({ success: false, error: 'Could not load Quiz Bank administration data.' });
    }
});

// -----------------------------------------------------
// M-Pesa Callback (Webhook)
// -----------------------------------------------------
router.post('/mpesa/callback', async (req, res) => {
    const callback = req.body?.Body?.stkCallback;
    if (!callback) return res.json({ ResultCode: 0, ResultDesc: 'Success' });

    const { ResultCode, ResultDesc, CheckoutRequestID, CallbackMetadata } = callback;
    try {
        const { data: quizPayment, error: lookupError } = await supabaseAdmin
            .from('quiz_bank_payments')
            .select('id, amount, status')
            .eq('checkout_request_id', CheckoutRequestID)
            .maybeSingle();
        if (lookupError) throw lookupError;

        if (quizPayment) {
            if (Number(ResultCode) === 0) {
                const items = CallbackMetadata?.Item || [];
                const value = name => items.find(item => item.Name === name)?.Value;
                const receipt = value('MpesaReceiptNumber');
                const amount = Number(value('Amount'));
                const phone = String(value('PhoneNumber') || '');
                const { data: confirmation, error: confirmError } = await supabaseAdmin.rpc('confirm_quiz_bank_payment', {
                    p_checkout_request_id: CheckoutRequestID,
                    p_receipt: receipt,
                    p_amount: amount,
                    p_phone: phone,
                    p_paid_at: new Date().toISOString()
                });
                if (confirmError) throw confirmError;
                console.log('[Quiz Bank] Payment callback processed:', confirmation?.ok ? 'confirmed' : confirmation?.reason || 'not confirmed');
            } else {
                const { error: updateError } = await supabaseAdmin.from('quiz_bank_payments')
                    .update({ status: 'failed', result_code: String(ResultCode), result_desc: String(ResultDesc || 'Payment failed') })
                    .eq('checkout_request_id', CheckoutRequestID)
                    .eq('status', 'pending');
                if (updateError) throw updateError;
                console.log('[Quiz Bank] Payment failed:', String(ResultCode));
            }
        } else {
            console.log('[M-Pesa] Non-Quiz Bank callback received:', String(CheckoutRequestID || 'unknown'));
        }
    } catch (error) {
        // Acknowledge Safaricom to avoid repeated callback storms; failed persistence is logged for operator recovery.
        console.error('[M-Pesa callback persistence error]', error.message);
    }
    return res.json({ ResultCode: 0, ResultDesc: 'Success' });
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
