const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('[supabaseService] Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY env vars');
}

// Server-side client — uses the SERVICE ROLE key, which bypasses RLS.
// This client must NEVER be exposed to the frontend. It only lives here.
const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false }
});

/**
 * Create a pending payment record before sending the STK push.
 */
async function createPendingPayment({ checkoutRequestId, merchantRequestId, phone, amount, courseId, userId, userEmail, courseName }) {
  const { data, error } = await supabaseAdmin
    .from('payments')
    .insert([{
      checkout_request_id: checkoutRequestId,
      merchant_request_id: merchantRequestId,
      phone,
      amount,
      course_id: courseId,
      user_id: userId,
      user_email: userEmail,
      course_name: courseName,
      status: 'pending'
    }])
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Update a payment record once the M-Pesa callback arrives.
 */
async function updatePaymentStatus(checkoutRequestId, updates) {
  const { data, error } = await supabaseAdmin
    .from('payments')
    .update(updates)
    .eq('checkout_request_id', checkoutRequestId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Fetch a payment record by CheckoutRequestID — used by the frontend polling loop.
 */
async function getPaymentByCheckoutId(checkoutRequestId) {
  const { data, error } = await supabaseAdmin
    .from('payments')
    .select('*')
    .eq('checkout_request_id', checkoutRequestId)
    .single();

  if (error && error.code !== 'PGRST116') throw error; // PGRST116 = no rows
  return data || null;
}

/**
 * Create an enrollment once a payment is confirmed (or immediately for free courses).
 * Uses upsert on (user_id, course_id) to stay idempotent if the callback fires more than once.
 */
async function createEnrollment(userId, courseId, amountPaid, transactionId) {
  const { data, error } = await supabaseAdmin
    .from('enrollments')
    .upsert([{
      user_id: userId,
      course_id: courseId,
      amount_paid: amountPaid || 0,
      transaction_id: transactionId || null,
      enrolled_at: new Date().toISOString()
    }], { onConflict: 'user_id,course_id' })
    .select()
    .single();

  if (error) throw error;
  return data;
}

module.exports = {
  supabaseAdmin,
  createPendingPayment,
  updatePaymentStatus,
  getPaymentByCheckoutId,
  createEnrollment
};
