export function applyCors(req, res) {
  const allowed = process.env.ALLOWED_ORIGINS?.trim();
  const origin = req.headers?.origin || '*';
  if (allowed) {
    const list = allowed.split(',').map((s) => s.trim());
    res.setHeader('Access-Control-Allow-Origin', list.includes(origin) ? origin : list[0]);
  } else {
    res.setHeader('Access-Control-Allow-Origin', '*');
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return true;
  }
  return false;
}

export function readJsonBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return req.body;
}
