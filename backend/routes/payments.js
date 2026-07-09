const express = require('express');
const router = express.Router();

const mpesa = require('../services/mpesaService');
const db = require('../services/supabaseService');

const MIN_AMOUNT = Number(process.env.MINIMUM_PAYMENT_AMOUNT || 1);
const MAX_AMOUNT = Number(process.env.MAXIMUM_PAYMENT_AMOUNT || 500000);

/**
 * POST /api/payments/mpesa/initiate
 * Body: { phone, amount, courseId, userId, userEmail, courseName }
 * Triggers an STK push and stores a "pending" payment row.
 */
router.post('/mpesa/initiate', async (req, res) => {
  try {
    if (process.env.ENABLE_MPESA !== 'true' || process.env.ENABLE_STK_PUSH !== 'true') {
      return res.status(503).json({ success: false, error: 'M-Pesa payments are currently disabled' });
    }

    const { phone, amount, courseId, userId, userEmail, courseName } = req.body;

    if (!phone || !amount || !courseId || !userId) {
      return res.status(400).json({ success: false, error: 'phone, amount, courseId and userId are required' });
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount < MIN_AMOUNT || numericAmount > MAX_AMOUNT) {
      return res.status(400).json({ success: false, error: `Amount must be between ${MIN_AMOUNT} and ${MAX_AMOUNT}` });
    }

    const phoneNormalized = mpesa.normalizePhone(phone);
    if (!/^254(7|1)\d{8}$/.test(phoneNormalized)) {
      return res.status(400).json({ success: false, error: 'Invalid Kenyan phone number' });
    }

    const stkResponse = await mpesa.stkPush({
      phone: phoneNormalized,
      amount: numericAmount,
      accountReference: `C${courseId}`,
      transactionDesc: courseName || 'Course'
    });

    if (stkResponse.ResponseCode !== '0') {
      return res.status(502).json({
        success: false,
        error: stkResponse.ResponseDescription || 'STK push was not accepted by Safaricom'
      });
    }

    await db.createPendingPayment({
      checkoutRequestId: stkResponse.CheckoutRequestID,
      merchantRequestId: stkResponse.MerchantRequestID,
      phone: phoneNormalized,
      amount: numericAmount,
      courseId,
      userId,
      userEmail,
      courseName
    });

    return res.json({
      success: true,
      checkoutRequestID: stkResponse.CheckoutRequestID,
      merchantRequestID: stkResponse.MerchantRequestID,
      customerMessage: stkResponse.CustomerMessage
    });
  } catch (err) {
    console.error('[POST /mpesa/initiate]', err.response?.data || err.message);
    return res.status(500).json({ success: false, error: 'Failed to initiate payment. Please try again.' });
  }
});

/**
 * GET /api/payments/mpesa/status/:checkoutRequestId
 * Used by the frontend polling loop to check whether the callback has landed yet.
 */
router.get('/mpesa/status/:checkoutRequestId', async (req, res) => {
  try {
    const { checkoutRequestId } = req.params;
    const payment = await db.getPaymentByCheckoutId(checkoutRequestId);

    if (!payment) {
      return res.status(404).json({ success: false, error: 'Payment not found' });
    }

    return res.json({
      success: true,
      status: payment.status, // 'pending' | 'completed' | 'failed'
      transaction_id: payment.transaction_id || null,
      amount: payment.amount,
      course_id: payment.course_id
    });
  } catch (err) {
    console.error('[GET /mpesa/status]', err.message);
    return res.status(500).json({ success: false, error: 'Failed to check payment status' });
  }
});

/**
 * POST /api/payments/mpesa/callback
 * Safaricom calls this once the customer completes (or cancels/fails) the STK prompt.
 * This endpoint must always respond 200 with ResultCode 0, or Safaricom will retry repeatedly.
 */
router.post('/mpesa/callback', async (req, res) => {
  // Acknowledge immediately — Safaricom expects a fast response.
  res.status(200).json({ ResultCode: 0, ResultDesc: 'Accepted' });

  try {
    const callback = req.body?.Body?.stkCallback;
    if (!callback) {
      console.warn('[mpesa/callback] Malformed payload', JSON.stringify(req.body));
      return;
    }

    const { CheckoutRequestID, ResultCode, ResultDesc, CallbackMetadata } = callback;

    if (ResultCode === 0) {
      const items = {};
      (CallbackMetadata?.Item || []).forEach((item) => {
        items[item.Name] = item.Value;
      });

      const payment = await db.updatePaymentStatus(CheckoutRequestID, {
        status: 'completed',
        transaction_id: items.MpesaReceiptNumber || null,
        amount_confirmed: items.Amount || null,
        confirmed_phone: items.PhoneNumber ? String(items.PhoneNumber) : null,
        completed_at: new Date().toISOString()
      });

      if (payment) {
        await db.createEnrollment(payment.user_id, payment.course_id, payment.amount, items.MpesaReceiptNumber);
      }
    } else {
      // User cancelled, insufficient funds, timed out, etc.
      await db.updatePaymentStatus(CheckoutRequestID, {
        status: 'failed',
        failure_reason: ResultDesc,
        completed_at: new Date().toISOString()
      });
    }
  } catch (err) {
    console.error('[POST /mpesa/callback] processing error', err.message);
  }
});

/**
 * POST /api/payments/mpesa/timeout
 * Fallback URL Safaricom hits if the callback couldn't be delivered in time.
 */
router.post('/mpesa/timeout', async (req, res) => {
  res.status(200).json({ ResultCode: 0, ResultDesc: 'Accepted' });
  console.warn('[mpesa/timeout]', JSON.stringify(req.body));
});

/**
 * POST /api/payments/mpesa/result
 * Generic result URL used by some Daraja APIs (e.g. B2C). Kept for completeness.
 */
router.post('/mpesa/result', async (req, res) => {
  res.status(200).json({ ResultCode: 0, ResultDesc: 'Accepted' });
  console.log('[mpesa/result]', JSON.stringify(req.body));
});

/**
 * POST /api/payments/mpesa/validation
 * Only relevant if you register a C2B paybill validation URL. Not used by STK push.
 */
router.post('/mpesa/validation', async (req, res) => {
  res.status(200).json({ ResultCode: 0, ResultDesc: 'Accepted' });
});

/**
 * POST /api/payments/mpesa/confirmation
 * Only relevant for C2B paybill confirmations. Not used by STK push.
 */
router.post('/mpesa/confirmation', async (req, res) => {
  res.status(200).json({ ResultCode: 0, ResultDesc: 'Accepted' });
  console.log('[mpesa/confirmation]', JSON.stringify(req.body));
});

module.exports = router;
