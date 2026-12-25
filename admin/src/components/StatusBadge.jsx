import { formatLabel } from '../lib/formatters';

const TONE_MAP = {
  success: 'bg-teal-50 text-teal-700 border-teal-200',
  primary: 'bg-sky-50 text-sky-700 border-sky-200',
  warning: 'bg-amber-50 text-amber-700 border-amber-200',
  danger: 'bg-rose-50 text-rose-700 border-rose-200',
  neutral: 'bg-slate-100 text-slate-600 border-slate-200',
};

export function getToneForStatus(status) {
  switch (status) {
    case 'delivered':
    case 'paid':
    case 'approved':
    case 'completed':
      return 'success';
    case 'confirmed':
    case 'processing':
    case 'shipped':
    case 'assigned':
    case 'in_progress':
    case 'dealer':
      return 'primary';
    case 'cancelled':
    case 'failed':
    case 'rejected':
      return 'danger';
    case 'refunded':
    case 'inactive':
      return 'neutral';
    default:
      return 'warning';
  }
}

export function StatusBadge({ status, label, tone }) {
  const resolvedTone = tone || getToneForStatus(status);
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${
        TONE_MAP[resolvedTone] || TONE_MAP.neutral
      }`}
    >
      {label || formatLabel(status)}
    </span>
  );
}
