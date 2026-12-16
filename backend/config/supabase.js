const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = (process.env.SUPABASE_URL || '').trim().replace(/\/$/, '');
const anonKey = (process.env.SUPABASE_ANON_KEY || '').trim();
const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

const isConfigured = Boolean(supabaseUrl && anonKey && serviceRoleKey);

if (supabaseUrl && !/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(supabaseUrl)) {
  console.warn('[Supabase] SUPABASE_URL should be the HTTPS project URL.');
}

const clientOptions = {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false
  }
};

// Use the anon client for operations that should obey Supabase RLS.
// Keep the service-role client server-side only; never return it to browsers.
const supabase = supabaseUrl && anonKey
  ? createClient(supabaseUrl, anonKey, clientOptions)
  : null;

const supabaseAdmin = supabaseUrl && serviceRoleKey
  ? createClient(supabaseUrl, serviceRoleKey, clientOptions)
  : null;

async function checkSupabaseConnection() {
  if (!isConfigured || !supabaseAdmin) {
    return { ok: false, configured: false, error: 'Supabase environment is incomplete' };
  }

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/`, {
      method: 'GET',
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`
      },
      signal: AbortSignal.timeout(8000)
    });

    if (!response.ok) {
      return {
        ok: false,
        configured: true,
        status: response.status,
        error: response.status === 401 || response.status === 403
          ? 'Supabase rejected the server credentials'
          : 'Supabase REST API returned an unsuccessful response'
      };
    }

    return { ok: true, configured: true, status: response.status };
  } catch (error) {
    return {
      ok: false,
      configured: true,
      error: error.name === 'TimeoutError' ? 'Supabase connection timed out' : 'Could not reach Supabase'
    };
  }
}

module.exports = { supabase, supabaseAdmin, isConfigured, checkSupabaseConnection };
