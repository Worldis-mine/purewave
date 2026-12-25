import { applyCors, readJsonBody } from '../_utils.js';

export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const body = readJsonBody(req);
  const to = String(body.to || '').trim();
  const title = String(body.title || '').trim();
  const message = String(body.body || '').trim();

  if (!to || !title || !message) {
    res.status(400).json({ sent: false, error: 'to, title, and body are required.' });
    return;
  }

  try {
    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        to,
        sound: 'default',
        title,
        body: message,
        data: body.data || {},
        channelId: 'purewave-alerts',
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      res.status(response.status).json({ sent: false, error: 'Expo Push API error.', data });
      return;
    }
    res.status(200).json({ sent: true, data });
  } catch (err) {
    res.status(500).json({ sent: false, error: err?.message || 'Push send failed.' });
  }
}
