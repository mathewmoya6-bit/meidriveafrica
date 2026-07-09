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
 * Returns null if no matching record exists yet, instead of throwing,
 * since the client may poll before the row is fully committed.
 */
async function getPaymentByCheckoutId(checkoutRequestId) {
  const { data, error } = await supabaseAdmin
    .from('payments')
    .select('*')
    .eq('checkout_request_id', checkoutRequestId)
    .maybeSingle();

  if (error) throw error;
  return data || null;
}

/**
 * Create the enrollment row once payment is confirmed complete.
 */
async function createEnrollment({ userId, courseId, amountPaid, transactionId }) {
  const { data, error } = await supabaseAdmin
    .from('enrollments')
    .insert([{
      user_id: userId,
      course_id: courseId,
      amount_paid: amountPaid,
      transaction_id: transactionId
    }])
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
