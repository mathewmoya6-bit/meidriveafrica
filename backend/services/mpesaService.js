const axios = require('axios');

const ENV = (process.env.MPESA_ENVIRONMENT || 'production').toLowerCase();
const BASE_URL = ENV === 'production'
  ? 'https://api.safaricom.co.ke'
  : 'https://sandbox.safaricom.co.ke';

const CONSUMER_KEY = process.env.MPESA_CONSUMER_KEY;
const CONSUMER_SECRET = process.env.MPESA_CONSUMER_SECRET;
const SHORTCODE = process.env.MPESA_SHORTCODE;
const PASSKEY = process.env.MPESA_PASSKEY;
const CALLBACK_URL = process.env.MPESA_CALLBACK_URL;

let cachedToken = null;
let cachedTokenExpiry = 0;

/**
 * Get (and cache) an OAuth access token from Daraja.
 * Tokens are valid ~3600s; we refresh a bit early to be safe.
 */
async function getAccessToken() {
  const now = Date.now();
  if (cachedToken && now < cachedTokenExpiry) {
    return cachedToken;
  }

  if (!CONSUMER_KEY || !CONSUMER_SECRET) {
    throw new Error('M-Pesa consumer key/secret not configured');
  }

  const auth = Buffer.from(`${CONSUMER_KEY}:${CONSUMER_SECRET}`).toString('base64');

  const response = await axios.get(`${BASE_URL}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${auth}` },
    timeout: 30000
  });

  cachedToken = response.data.access_token;
  // expires_in is seconds; refresh 60s before actual expiry
  cachedTokenExpiry = now + (parseInt(response.data.expires_in, 10) - 60) * 1000;
  return cachedToken;
}

function generateTimestamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return (
    d.getFullYear().toString() +
    pad(d.getMonth() + 1) +
    pad(d.getDate()) +
    pad(d.getHours()) +
    pad(d.getMinutes()) +
    pad(d.getSeconds())
  );
}

function generatePassword(timestamp) {
  if (!SHORTCODE || !PASSKEY) {
    throw new Error('M-Pesa shortcode/passkey not configured');
  }
  return Buffer.from(`${SHORTCODE}${PASSKEY}${timestamp}`).toString('base64');
}

function normalizePhone(phone) {
  // Accepts 07xxxxxxxx, 7xxxxxxxx, 2547xxxxxxxx, +2547xxxxxxxx
  let p = String(phone).trim().replace(/\s+/g, '').replace(/^\+/, '');
  if (p.startsWith('0')) p = '254' + p.slice(1);
  if (p.startsWith('7') || p.startsWith('1')) p = '254' + p;
  return p;
}

/**
 * Initiate an STK Push (Lipa na M-Pesa Online).
 */
async function stkPush({ phone, amount, accountReference, transactionDesc }) {
  if (!SHORTCODE || !PASSKEY) {
    throw new Error('M-Pesa shortcode/passkey not configured');
  }
  if (!CALLBACK_URL) {
    throw new Error('MPESA_CALLBACK_URL not configured');
  }

  const token = await getAccessToken();
  const timestamp = generateTimestamp();
  const password = generatePassword(timestamp);
  const phoneNumber = normalizePhone(phone);
  const roundedAmount = Math.round(Number(amount));

  const payload = {
    BusinessShortCode: SHORTCODE,
    Password: password,
    Timestamp: timestamp,
    TransactionType: 'CustomerPayBillOnline',
    Amount: roundedAmount,
    PartyA: phoneNumber,
    PartyB: SHORTCODE,
    PhoneNumber: phoneNumber,
    CallBackURL: CALLBACK_URL,
    AccountReference: String(accountReference).slice(0, 12),
    TransactionDesc: String(transactionDesc || 'Course Payment').slice(0, 13)
  };

  const response = await axios.post(`${BASE_URL}/mpesa/stkpush/v1/processrequest`, payload, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    timeout: 35000
  });

  return response.data; // { MerchantRequestID, CheckoutRequestID, ResponseCode, ResponseDescription, CustomerMessage }
}

/**
 * Query the status of an STK push directly from Safaricom
 * (fallback if the callback hasn't landed yet).
 */
async function stkQuery(checkoutRequestId) {
  const token = await getAccessToken();
  const timestamp = generateTimestamp();
  const password = generatePassword(timestamp);

  const payload = {
    BusinessShortCode: SHORTCODE,
    Password: password,
    Timestamp: timestamp,
    CheckoutRequestID: checkoutRequestId
  };

  const response = await axios.post(`${BASE_URL}/mpesa/stkpushquery/v1/query`, payload, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    timeout: 30000
  });

  return response.data;
}

module.exports = { stkPush, stkQuery, normalizePhone, getAccessToken };
