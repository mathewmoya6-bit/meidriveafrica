const express = require('express');
const crypto = require('crypto');
const { supabaseAdmin } = require('../config/supabase');

const router = express.Router();
const TIME_ZONE = 'Africa/Nairobi';
const ANNUAL_REMINDER_DAYS = new Set([45, 30, 14, 7, 1]);

function kenyaDate(value = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(value);
}

function daysUntil(dueAt) {
  const today = kenyaDate();
  const due = kenyaDate(new Date(dueAt));
  const [ty, tm, td] = today.split('-').map(Number);
  const [dy, dm, dd] = due.split('-').map(Number);
  return Math.round((Date.UTC(dy, dm - 1, dd) - Date.UTC(ty, tm - 1, td)) / 86400000);
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a || ''));
  const right = Buffer.from(String(b || ''));
  return left.length === right.length && left.length > 0 && crypto.timingSafeEqual(left, right);
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

async function deliverEmail({ to, subject, html, idempotencyKey }) {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey
    },
    body: JSON.stringify({
      from: process.env.DIMS_EMAIL_FROM,
      to: [to],
      subject,
      html
    }),
    signal: AbortSignal.timeout(15000)
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message || payload.error || `Resend returned HTTP ${response.status}`);
  }
  return payload.id || null;
}

function reminderKey(alert, days) {
  if (alert.alert_type === 'fatal_incident') return `${alert.school_id}:fatal:${alert.record_id}`;
  if (alert.alert_type === 'annual_return') return `${alert.school_id}:annual:${alert.record_id || 'not-started'}:${days}`;
  return `${alert.school_id}:retention:${alert.record_id}:${kenyaDate()}`;
}

router.post('/', async (req, res) => {
  const expected = process.env.DIMS_CRON_SECRET;
  const supplied = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!expected || !safeEqual(supplied, expected)) {
    return res.status(401).json({ success: false, error: 'Unauthorized' });
  }
  if (!supabaseAdmin) {
    return res.status(503).json({ success: false, error: 'Supabase server client is not configured' });
  }
  if (!process.env.RESEND_API_KEY || !process.env.DIMS_EMAIL_FROM || !process.env.DIMS_ALERT_EMAIL) {
    return res.status(503).json({
      success: false,
      error: 'Email delivery is not configured. Set RESEND_API_KEY, DIMS_EMAIL_FROM and DIMS_ALERT_EMAIL.'
    });
  }

  const { data: alerts, error } = await supabaseAdmin
    .from('dims_compliance_alerts')
    .select('school_id,alert_type,record_id,title,detail,due_at,alert_status,source_table')
    .in('alert_status', ['overdue', 'due_soon', 'open', 'reported_late', 'review_due'])
    .limit(500);

  if (error) {
    console.error('[DIMS notifications] alert query failed:', error.message);
    return res.status(500).json({ success: false, error: 'Could not load compliance alerts' });
  }

  let sent = 0;
  let skipped = 0;
  let failed = 0;
  const outcomes = [];

  for (const alert of (alerts || [])) {
    const days = alert.due_at ? daysUntil(alert.due_at) : null;
    if (alert.alert_type === 'annual_return' && !ANNUAL_REMINDER_DAYS.has(days)) {
      skipped++;
      continue;
    }
    // Fatal incident notices are sent on first detection; retention reviews are sent in a monthly digest window.
    if (alert.alert_type === 'retention_review' && new Date().getUTCDate() !== 1) {
      skipped++;
      continue;
    }

    const key = reminderKey(alert, days);
    const recipient = process.env.DIMS_ALERT_EMAIL;
    const { data: prior, error: priorError } = await supabaseAdmin
      .from('dims_notification_log')
      .select('id,status')
      .eq('idempotency_key', key)
      .maybeSingle();

    if (priorError) {
      failed++;
      outcomes.push({ alert: alert.title, error: 'Could not check delivery history' });
      continue;
    }
    if (prior?.status === 'sent') {
      skipped++;
      continue;
    }

    let logId = prior?.id;
    if (logId) {
      await supabaseAdmin.from('dims_notification_log')
        .update({ status: 'pending', error_message: null, recipient })
        .eq('id', logId);
    } else {
      const { data: inserted, error: insertError } = await supabaseAdmin
        .from('dims_notification_log')
        .insert({
          idempotency_key: key,
          school_id: alert.school_id,
          alert_type: alert.alert_type,
          record_id: alert.record_id,
          recipient,
          status: 'pending'
        })
        .select('id')
        .single();
      if (insertError) {
        // A concurrent cron invocation may have claimed this key first.
        skipped++;
        continue;
      }
      logId = inserted.id;
    }

    const subject = `MEI Drive DIMS compliance: ${alert.title}`;
    const dueText = alert.due_at
      ? new Intl.DateTimeFormat('en-KE', { dateStyle: 'full', timeStyle: 'short', timeZone: TIME_ZONE }).format(new Date(alert.due_at))
      : 'Not specified';
    const html = `<div style="font-family:Arial,sans-serif;max-width:640px;color:#0a192f">
      <h2>MEI Drive Africa — DIMS compliance alert</h2>
      <p><strong>${escapeHtml(alert.title)}</strong></p>
      <p>${escapeHtml(alert.detail || '')}</p>
      <p><strong>Due / event time:</strong> ${escapeHtml(dueText)} (East Africa Time)</p>
      <p><strong>Status:</strong> ${escapeHtml(alert.alert_status)}</p>
      <p>Open the DIMS compliance dashboard to review and record the required action.</p>
      <p><a href="https://www.meidriveafrica.com/dims/compliance.html">Open DIMS compliance</a></p>
      <hr><small>Automated compliance reminder. This email does not submit a return or notify NTSA on your behalf.</small>
    </div>`;

    try {
      const messageId = await deliverEmail({ to: recipient, subject, html, idempotencyKey: key });
      const { error: updateError } = await supabaseAdmin
        .from('dims_notification_log')
        .update({ status: 'sent', provider_message_id: messageId, sent_at: new Date().toISOString(), error_message: null })
        .eq('id', logId);
      if (updateError) throw new Error('Email sent but delivery log could not be updated');
      sent++;
    } catch (sendError) {
      failed++;
      await supabaseAdmin.from('dims_notification_log')
        .update({ status: 'failed', error_message: String(sendError.message).slice(0, 1000) })
        .eq('id', logId);
      outcomes.push({ alert: alert.title, error: sendError.message });
    }
  }

  return res.json({
    success: failed === 0,
    checked: (alerts || []).length,
    sent,
    skipped,
    failed,
    outcomes
  });
});

module.exports = router;
