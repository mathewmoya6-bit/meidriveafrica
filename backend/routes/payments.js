const express = require('express');
const router = express.Router();

const mpesaService = require('./mpesaService');
const supabaseService = require('./supabaseService');

const MINIMUM_PAYMENT_AMOUNT = parseInt(process.env.MINIMUM_PAYMENT_AMOUNT) || 1;
const MAXIMUM_PAYMENT_AMOUNT = parseInt(process.env.MAXIMUM_PAYMENT_AMOUNT) || 500000;

// -----------------------------------------------------
// Startup sanity check — log missing env vars once,
// loudly, instead of letting them surface as opaque 500s.
// -----------------------------------------------------
const REQUIRED_ENV_VARS = [
  'MPESA_CONSUMER_KEY',
  'MPESA_CONSUMER_SECRET',
  'MPESA_PASSKEY',
  'MPESA_SHORTCODE',
  'MPESA_CALLBACK_URL',
  'SUPABASE_URL',
  'SUPABASE_SERVICE_ROLE_KEY'
];
const missingEnvVars = REQUIRED_ENV_VARS.filter((key) => !process.env[key]);
if (missingEnvVars.length) {
  console.error('❌ [payments route] Missing required env vars:', missingEnvVars.join(', '));
}

// -----------------------------------------------------
// POST /api/payments/mpesa/initiate
// -----------------------------------------------------
router.post('/mpesa/initiate', async (req, res) => {
  const startTime = Date.now();

  try {
    const { phone, amount, courseId, userId, email, courseName } = req.body;

    console.log('========================================');
    console.log('📱 STK PUSH INITIATION');
    console.log('   Phone:', phone);
    console.log('   Amount:', amount);
    console.log('   Course ID:', courseId);
    console.log('   User ID:', userId);
    console.log('========================================');

    // ---- Validate input up front, before touching M-Pesa or Supabase ----
    if (!phone) {
      return res.status(400).json({ success: false, error: 'Phone number is required' });
    }
    if (!amount || Number(amount) < MINIMUM_PAYMENT_AMOUNT) {
      return res.status(400).json({ success: false, error: `Amount must be at least ${MINIMUM_PAYMENT_AMOUNT} KES` });
    }
    if (Number(amount) > MAXIMUM_PAYMENT_AMOUNT) {
      return res.status(400).json({ success: false, error: `Amount cannot exceed ${MAXIMUM_PAYMENT_AMOUNT} KES` });
    }
    if (!courseId) {
      return res.status(400).json({ success: false, error: 'Course ID is required' });
    }
    if (!userId) {
      return res.status(400).json({ success: false, error: 'User ID is required' });
    }

    // ---- Fail fast and clearly if config is missing, instead of a bare 500 ----
    if (missingEnvVars.length) {
      console.error('❌ Cannot process payment — missing env vars:', missingEnvVars.join(', '));
      return res.status(500).json({
        success: false,
        error: `Server misconfigured. Missing: ${missingEnvVars.join(', ')}`
      });
    }

    // ---- Step 1: Ask Safaricom to send the STK push ----
    let stkResult;
    try {
      stkResult = await mpesaService.stkPush({
        phone,
        amount,
        accountReference: `C${courseId}`,
        transactionDesc: 'MEI DRIVE COURSE'
      });
    } catch (mpesaError) {
      console.error('❌ M-Pesa stkPush failed:', mpesaError.response?.data || mpesaError.message);
      return res.status(502).json({
        success: false,
        error: mpesaError.response?.data?.errorMessage || mpesaError.message || 'M-Pesa request failed',
        stage: 'mpesa_stk_push'
      });
    }

    if (stkResult.ResponseCode !== '0') {
      console.error('❌ M-Pesa rejected STK push:', stkResult);
      return res.status(502).json({
        success: false,
        error: stkResult.ResponseDescription || 'STK push rejected by Safaricom',
        stage: 'mpesa_stk_push'
      });
    }

    // ---- Step 2: Record the pending payment in Supabase ----
    try {
      await supabaseService.createPendingPayment({
        checkoutRequestId: stkResult.CheckoutRequestID,
        merchantRequestId: stkResult.MerchantRequestID,
        phone,
        amount: Math.round(Number(amount)),
        courseId,
        userId,
        userEmail: email,
        courseName
      });
    } catch (dbError) {
      // The STK push already went out to the user's phone at this point.
      // Log loudly but don't fail the request — the callback/status-poll
      // can still reconcile this later. Returning success keeps the
      // frontend polling loop (which needs CheckoutRequestID) working.
      console.error('⚠️ Failed to save pending payment to Supabase:', dbError.message || dbError);
    }

    console.log('✅ STK Push sent successfully:', stkResult.CheckoutRequestID);

    return res.json({
      success: true,
      checkoutRequestID: stkResult.CheckoutRequestID,
      merchantRequestID: stkResult.MerchantRequestID,
      message: 'STK push sent. Check your phone for M-Pesa prompt.',
      responseTime: `${Date.now() - startTime}ms`
    });

  } catch (error) {
    // Catch-all — guarantees the client NEVER sees a bare, bodyless 500.
    console.error('❌ Unexpected error in /mpesa/initiate:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Payment initiation failed',
      responseTime: `${Date.now() - startTime}ms`
    });
  }
});

// -----------------------------------------------------
// POST /api/payments/mpesa/status
// -----------------------------------------------------
router.post('/mpesa/status', async (req, res) => {
  try {
    const { checkoutRequestID } = req.body;
    if (!checkoutRequestID) {
      return res.status(400).json({ success: false, error: 'checkoutRequestID is required' });
    }

    // First check our own DB — the callback may have already updated it.
    let record = null;
    try {
      record = await supabaseService.getPaymentByCheckoutId(checkoutRequestID);
    } catch (dbError) {
      console.error('⚠️ DB lookup failed during status check:', dbError.message || dbError);
    }

    if (record && record.status === 'completed') {
      return res.json({
        success: true,
        status: 'completed',
        transaction_id: record.transaction_id || null
      });
    }
    if (record && record.status === 'failed') {
      return res.json({ success: true, status: 'failed', error: record.failure_reason || 'Payment failed' });
    }

    // Fall back to asking Safaricom directly.
    const queryResult = await mpesaService.stkQuery(checkoutRequestID);
    const isCompleted = queryResult.ResultCode === '0';

    return res.json({
      success: true,
      status: isCompleted ? 'completed' : 'pending',
      message: queryResult.ResultDesc,
      resultCode: queryResult.ResultCode
    });

  } catch (error) {
    console.error('❌ Status check error:', error.response?.data || error.message);
    return res.status(500).json({
      success: false,
      status: 'failed',
      error: error.response?.data?.errorMessage || error.message
    });
  }
});

// -----------------------------------------------------
// POST /api/payments/mpesa/callback  (Safaricom webhook)
// -----------------------------------------------------
router.post('/mpesa/callback', async (req, res) => {
  console.log('📞 M-Pesa Callback received at:', new Date().toISOString());
  console.log('   Body:', JSON.stringify(req.body, null, 2));

  try {
    const { Body } = req.body;
    if (Body && Body.stkCallback) {
      const { ResultCode, ResultDesc, CheckoutRequestID, CallbackMetadata } = Body.stkCallback;

      if (ResultCode === 0) {
        const items = CallbackMetadata?.Item || [];
        const receiptNumber = items.find((item) => item.Name === 'MpesaReceiptNumber')?.Value;
        const amount = items.find((item) => item.Name === 'Amount')?.Value;
        const phoneNumber = items.find((item) => item.Name === 'PhoneNumber')?.Value;

        console.log(`✅ PAYMENT SUCCESSFUL! Receipt: ${receiptNumber}, Amount: KES ${amount}, Phone: ${phoneNumber}`);

        await supabaseService.updatePaymentStatus(CheckoutRequestID, {
          status: 'completed',
          transaction_id: receiptNumber
        });
      } else {
        console.log(`❌ PAYMENT FAILED: ${ResultDesc} (code ${ResultCode})`);

        await supabaseService.updatePaymentStatus(CheckoutRequestID, {
          status: 'failed',
          failure_reason: ResultDesc
        });
      }
    } else {
      console.log('⚠️ No stkCallback in webhook body');
    }
  } catch (error) {
    // Never fail the callback response to Safaricom — just log it.
    console.error('❌ Error processing M-Pesa callback:', error.message || error);
  }

  // Safaricom just needs a 200 + this exact shape, regardless of what we did internally.
  res.json({ ResultCode: 0, ResultDesc: 'Success' });
});

// -----------------------------------------------------
// GET /api/payments/mpesa/test — diagnostics
// -----------------------------------------------------
router.get('/mpesa/test', async (req, res) => {
  const startTime = Date.now();
  try {
    if (missingEnvVars.length) {
      return res.status(500).json({
        success: false,
        error: 'M-Pesa/Supabase credentials are not fully configured',
        missing: missingEnvVars
      });
    }

    const token = await mpesaService.getAccessToken();
    return res.json({
      success: true,
      message: 'M-Pesa API connection successful',
      mode: process.env.MPESA_ENVIRONMENT || 'production',
      minAmount: MINIMUM_PAYMENT_AMOUNT,
      maxAmount: MAXIMUM_PAYMENT_AMOUNT,
      responseTime: `${Date.now() - startTime}ms`
    });
  } catch (error) {
    console.error('Test endpoint error:', error.response?.data || error.message);
    return res.status(500).json({
      success: false,
      error: error.response?.data?.errorMessage || error.message,
      mode: process.env.MPESA_ENVIRONMENT || 'production',
      responseTime: `${Date.now() - startTime}ms`
    });
  }
});

// -----------------------------------------------------
// Passive webhook endpoints Safaricom may hit
// -----------------------------------------------------
router.post('/mpesa/timeout', (req, res) => {
  console.log('⏰ M-Pesa Timeout received:', JSON.stringify(req.body, null, 2));
  res.json({ ResultCode: 0, ResultDesc: 'Success' });
});

router.post('/mpesa/result', (req, res) => {
  console.log('📊 M-Pesa Result received:', JSON.stringify(req.body, null, 2));
  res.json({ ResultCode: 0, ResultDesc: 'Success' });
});

router.post('/mpesa/confirmation', (req, res) => {
  console.log('✅ M-Pesa Confirmation received:', JSON.stringify(req.body, null, 2));
  res.json({ ResultCode: 0, ResultDesc: 'Success' });
});

router.post('/mpesa/validation', (req, res) => {
  console.log('🔐 M-Pesa Validation received:', JSON.stringify(req.body, null, 2));
  res.json({ ResultCode: 0, ResultDesc: 'Success' });
});

module.exports = router;
