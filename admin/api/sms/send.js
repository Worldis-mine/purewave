import { applyCors, readJsonBody } from '../_utils.js';

export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const apiKey = process.env.TEXTBEE_API_KEY?.trim();
  const deviceId = process.env.TEXTBEE_DEVICE_ID?.trim();
  if (!apiKey || !deviceId) {
    res.status(503).json({
      sent: false,
      error: 'TextBee SMS credentials are not configured in Vercel.',
    });
    return;
  }

  const body = readJsonBody(req);
  const rawPhone = String(body.phone || '').replace(/\D/g, '');
  const phone = rawPhone.length === 10 ? `+91${rawPhone}` : `+${rawPhone}`;
  const message = String(body.message || '').trim();

  if (rawPhone.length < 10 || !message) {
    res.status(400).json({ sent: false, error: 'Valid phone and message are required.' });
    return;
  }

  try {
    const response = await fetch(
      `https://api.textbee.dev/api/v1/gateway/devices/${deviceId}/send-sms`,
      {
        method: 'POST',
        headers: {
          'x-api-key': apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          recipients: [phone],
          message,
        }),
      }
    );
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      res.status(response.status).json({
        sent: false,
        error: data?.message || 'TextBee SMS request failed.',
      });
      return;
    }
    res.status(200).json({ sent: true, provider: 'textbee', data });
  } catch (err) {
    res.status(500).json({ sent: false, error: err?.message || 'SMS dispatch failed.' });
  }
}
