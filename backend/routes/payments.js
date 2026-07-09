const express = require('express');
const router = express.Router();

const mpesa = require('../services/mpesaService');
const db = require('../services/supabaseService');

const MIN_AMOUNT = Number(process.env.MINIMUM_PAYMENT_AMOUNT || 1);
const MAX_AMOUNT = Number(process.env.MAXIMUM_PAYMENT_AMOUNT || 500000);

/**
 * POST /api/payments/mpesa/initiate
 * Body (as sent by supabase.js -> initiateMpesaPayment):
 *   { phoneNumber, amount, courseId, userId, email, accountReference, transactionDesc }
 * Triggers an STK push and stores a "pending" payment row.
 */
router.post('/mpesa/initiate', async (req, res) => {
  try {
    if (process.env.ENABLE_MPESA !== 'true' || process.env.ENABLE_STK_PUSH !== 'true') {
      return res.status(503).json({ success: false, error: 'M-Pesa payments are currently disabled' });
    }

    const { phoneNumber, amount, courseId, userId, email, accountReference, transactionDesc } = req.body;

    if (!phoneNumber || !amount || !courseId || !userId) {
      return res.status(400).json({ success: false, error: 'phoneNumber, amount, courseId and userId are required' });
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount < MIN_AMOUNT || numericAmount > MAX_AMOUNT) {
      return res.status(400).json({ success: false, error: `Amount must be between ${MIN_AMOUNT} and ${MAX_AMOUNT}` });
    }

    const phoneNormalized = mpesa.normalizePhone(phoneNumber);
    if (!/^254(7|1)\d{8}$/.test(phoneNormalized)) {
      return res.status(400).json({ success: false, error: 'Invalid Kenyan phone number' });
    }

    const stkResponse = await mpesa.stkPush({
      phone: phoneNormalized,
      amount: numericAmount,
      accountReference: accountReference || `C${courseId}`,
      transactionDesc: transactionDesc || 'Course Payment'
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
      userEmail: email,
      courseName: transactionDesc
    });

    return res.json({
      success: true,
      checkoutRequestID:
