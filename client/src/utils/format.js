const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

/** ₹800 */
export function formatMoney(amount) {
  if (amount === null || amount === undefined || amount === '') return '—';
  return currency.format(Number(amount));
}

const PERIOD_LABELS = {
  daily: 'per day',
  weekly: 'per week',
  monthly: 'per month',
  fixed: 'fixed',
};

export function periodLabel(period, t) {
  if (!period) return '';
  if (t) {
    const key = `salary.${period}`;
    const translated = t(key);
    if (translated !== key) return translated;
  }
  return PERIOD_LABELS[period] || period;
}

/** ₹800 per day */
export function formatSalary(amount, period, t) {
  if (amount === null || amount === undefined) return t ? t('common.notSpecified') : 'Not specified';
  if (period === 'fixed') {
    return `${formatMoney(amount)} ${t ? t('salary.fixed') : 'fixed'}`;
  }
  return `${formatMoney(amount)} ${periodLabel(period, t)}`;
}

/** 8 Dec 2026 */
export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** 8 Dec, 4:30 pm */
export function formatDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}, ${date.toLocaleTimeString(
    'en-IN',
    { hour: 'numeric', minute: '2-digit' }
  )}`;
}

/** "2 days ago" */
export function timeAgo(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const diff = Date.now() - date.getTime();
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return 'yesterday';
  if (days < 30) return `${days} days ago`;
  const months = Math.round(days / 30);
  if (months < 12) return `${months} months ago`;
  return `${Math.round(months / 12)} years ago`;
}

/** RK for Ramesh Kumar */
export function initials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

/** Turns skill rows into a comma separated list of names. */
export function skillNames(skills = []) {
  return skills.map((skill) => (typeof skill === 'string' ? skill : skill.name));
}

export function todayInputValue() {
  return new Date().toISOString().slice(0, 10);
}
