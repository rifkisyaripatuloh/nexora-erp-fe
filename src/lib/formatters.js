const LOCALE_MAP = {
  id: 'id-ID',
  en: 'en-US',
};

export function formatCurrency(amount, locale = 'id', currency = 'IDR') {
  const numeric = Number(amount ?? 0);
  if (Number.isNaN(numeric)) return 'Rp 0';
  const intlLocale = LOCALE_MAP[locale] || 'id-ID';
  return new Intl.NumberFormat(intlLocale, {
    style: 'currency',
    currency,
    minimumFractionDigits: currency === 'IDR' ? 0 : 2,
    maximumFractionDigits: currency === 'IDR' ? 0 : 2,
  }).format(numeric);
}

export function formatNumber(value, locale = 'id', options = {}) {
  const numeric = Number(value ?? 0);
  if (Number.isNaN(numeric)) return '0';
  const intlLocale = LOCALE_MAP[locale] || 'id-ID';
  return new Intl.NumberFormat(intlLocale, options).format(numeric);
}

export function formatDate(value, locale = 'id', withTime = false) {
  if (!value) return '-';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  const intlLocale = LOCALE_MAP[locale] || 'id-ID';
  return new Intl.DateTimeFormat(intlLocale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(date);
}

export function formatPercent(value, locale = 'id') {
  const numeric = Number(value ?? 0);
  if (Number.isNaN(numeric)) return '0%';
  const intlLocale = LOCALE_MAP[locale] || 'id-ID';
  return new Intl.NumberFormat(intlLocale, {
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(numeric / 100);
}
