const express = require('express');
const router = express.Router();
const axios = require('axios');

// Get min/max payment amounts from environment variables
const MINIMUM_PAYMENT_AMOUNT = parseInt(process.env.MINIMUM_PAYMENT_AMOUNT) || 49;
const MAXIMUM_PAYMENT_AMOUNT = parseInt(process.env.MAXIMUM_PAYMENT_AMOUNT) || 500000;

// -----------------------------------------------------
// M-Pesa Credentials
// -----------------------------------------------------
const MPESA_CONSUMER_KEY = process.env.MPESA_CONSUMER_KEY;
const MPESA_CONSUMER_SECRET = process.env.MPESA_CONSUMER_SECRET;
const MPESA_PASSKEY = process.env.MPESA_PASSKEY;
const MPESA_SHORTCODE = process.env.MPESA_SHORTCODE || '4095377';
const MPESA_CALLBACK_URL = process.env.MPESA_CALLBACK_URL || `${process.env.BACKEND_URL}/api/payments/mpesa/callback`;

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
  const auth = Buffer.from(`${MPESA_CONSUMER_KEY}:${MPESA_CONSUMER_SECRET}`).toString('base64');
  
  try {
    const response = await axios.get(
      'https://api.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials',
      {
        headers: { Authorization: `Basic ${auth}` },
        timeout: 30000
      }
    );
    
    if (!response.data.access_token) {
      throw new Error('No access token received from Safaricom');
    }
    
    return response.data.access_token;
  } catch (error) {
    console.error('❌ Error getting M-Pesa token:', error.message);
    if (error.code === 'ECONNABORTED' || error.code === 'ENOTFOUND') {
      throw new Error('Network error connecting to Safaricom. Please check your internet connection.');
    }
    throw new Error(`Failed to get M-Pesa token: ${error.response?.data?.errorMessage || error.message}`);
  }
}

// -----------------------------------------------------
// M-Pesa STK Push Endpoint
// -----------------------------------------------------
router.post('/mpesa/initiate', async (req, res) => {
  const startTime = Date.now();
  
  try {
    const { phone, amount, courseId, userId, email, courseName, accountReference, transactionDesc } = req.body;
    
    console.log('========================================');
    console.log('📱 STK PUSH INITIATION');
    console.log('========================================');
    console.log('📞 Phone:', phone);
    console.log('💰 Amount:', amount);
    console.log('📚 Course ID:', courseId);
    console.log('👤 User ID:', userId);
    console.log('========================================');
    
    // Validate required fields
    if (!phone) {
      return res.status(400).json({ success: false, error: 'Phone number is required' });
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
    const accessToken = await getMpesaAccessToken();
    
    const timestamp = getTimestamp();
    const password = Buffer.from(`${MPESA_SHORTCODE}${MPESA_PASSKEY}${timestamp}`).toString('base64');
    
    const stkRequest = {
      BusinessShortCode: MPESA_SHORTCODE,
      Password: password,
      Timestamp: timestamp,
      TransactionType: 'CustomerPayBillOnline',
      Amount: Math.round(amount),
      PartyA: phone,
      PartyB: MPESA_SHORTCODE,
      PhoneNumber: phone,
      CallBackURL: MPESA_CALLBACK_URL,
      AccountReference: accountReference || `C${courseId}`,
      TransactionDesc: transactionDesc || 'MEI DRIVE COURSE'
    };
    
    console.log('📤 Sending STK Push to Safaricom...');
    
    const stkResponse = await axios.post(
      'https://api.safaricom.co.ke/mpesa/stkpush/v1/processrequest',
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
      warning: '⚠️ REAL MONEY will be deducted from your M-Pesa account',
      paybill: MPESA_SHORTCODE,
      responseTime: `${Date.now() - startTime}ms`
    });
    
  } catch (error) {
    console.error('❌ Payment error:', error.message);
    res.status(500).json({
      success: false,
      error: error.message || 'Payment initiation failed',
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
      'https://api.safaricom.co.ke/mpesa/stkpushquery/v1/query',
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
  }
  
  res.json({ ResultCode: 0, ResultDesc: 'Success' });
});

// -----------------------------------------------------
// Test endpoint
// -----------------------------------------------------
router.get('/mpesa/test', async (req, res) => {
  const startTime = Date.now();
  try {
    const token = await getMpesaAccessToken();
    res.json({
      success: true,
      message: 'M-Pesa API connection successful',
      paybill: MPESA_SHORTCODE,
      mode: 'PRODUCTION - REAL MONEY',
      minAmount: MINIMUM_PAYMENT_AMOUNT,
      maxAmount: MAXIMUM_PAYMENT_AMOUNT,
      responseTime: `${Date.now() - startTime}ms`,
      warning: '⚠️ Real money will be deducted from customer accounts'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
      mode: 'PRODUCTION',
      paybill: MPESA_SHORTCODE,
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
