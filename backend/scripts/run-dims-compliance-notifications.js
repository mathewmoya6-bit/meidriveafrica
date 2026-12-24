require('dotenv').config();

async function main() {
  const baseUrl = (process.env.BACKEND_URL || '').replace(/\/$/, '');
  const secret = process.env.DIMS_CRON_SECRET || '';
  if (!baseUrl || !secret) {
    throw new Error('BACKEND_URL and DIMS_CRON_SECRET must be configured for this cron job.');
  }

  const response = await fetch(`${baseUrl}/api/internal/dims-compliance-notifications`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(30000)
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || result.success !== true) {
    throw new Error(result.error || `DIMS notification endpoint returned HTTP ${response.status}`);
  }
  console.log(JSON.stringify({
    success: true,
    checked: result.checked,
    sent: result.sent,
    skipped: result.skipped,
    failed: result.failed
  }));
}

main().catch((error) => {
  console.error('[DIMS compliance cron]', error.message);
  process.exitCode = 1;
});
