import { sendLocalNotification } from './pushService';

const EMAILJS_SERVICE = process.env.EXPO_PUBLIC_EMAILJS_SERVICE_ID?.trim() || '';
const EMAILJS_TEMPLATE = process.env.EXPO_PUBLIC_EMAILJS_TEMPLATE_ID?.trim() || '';
const EMAILJS_PUBLIC = process.env.EXPO_PUBLIC_EMAILJS_PUBLIC_KEY?.trim() || '';
const API_BASE_URL = (process.env.EXPO_PUBLIC_API_BASE_URL?.trim() || '').replace(
  /\/+$/,
  ''
);

export const isEmailJsConfigured = Boolean(
  EMAILJS_SERVICE && EMAILJS_TEMPLATE && EMAILJS_PUBLIC
);
export const isSmsApiConfigured = Boolean(API_BASE_URL);

export async function sendOrderEmail({ toEmail, toName, subject, orderId, total, message }) {
  if (!isEmailJsConfigured) {
    return { sent: false, channel: 'email', reason: 'not_configured' };
  }
  try {
    const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: EMAILJS_SERVICE,
        template_id: EMAILJS_TEMPLATE,
        user_id: EMAILJS_PUBLIC,
        template_params: {
          to_email: toEmail,
          to_name: toName,
          subject,
          order_id: orderId,
          total: String(total ?? ''),
          message,
        },
      }),
    });
    return { sent: res.ok, channel: 'email', status: res.status };
  } catch (err) {
    return { sent: false, channel: 'email', reason: err?.message || 'email_error' };
  }
}

export async function sendOrderSms({ phone, message }) {
  if (!isSmsApiConfigured || !phone) {
    return { sent: false, channel: 'sms', reason: 'not_configured' };
  }
  try {
    const res = await fetch(`${API_BASE_URL}/api/sms/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, message }),
    });
    const data = await res.json().catch(() => ({}));
    return { sent: Boolean(res.ok && data.sent), channel: 'sms', ...data };
  } catch (err) {
    return { sent: false, channel: 'sms', reason: err?.message || 'sms_error' };
  }
}

export async function dispatchOrderAlerts({
  email,
  name,
  phone,
  orderId,
  total,
  paymentStatus,
  title,
  message,
}) {
  const [local, emailRes, smsRes] = await Promise.allSettled([
    sendLocalNotification({ title, body: message, data: { orderId } }),
    sendOrderEmail({
      toEmail: email,
      toName: name,
      subject: title,
      orderId,
      total,
      message,
    }),
    sendOrderSms({ phone, message }),
  ]);

  return {
    local: local.status === 'fulfilled' ? local.value : { sent: false },
    email: emailRes.status === 'fulfilled' ? emailRes.value : { sent: false },
    sms: smsRes.status === 'fulfilled' ? smsRes.value : { sent: false },
    paymentStatus,
  };
}
