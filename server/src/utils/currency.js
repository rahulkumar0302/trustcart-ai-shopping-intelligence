export const DEFAULT_USD_TO_INR_RATE = 84.5;

export function convertUsdAmountToInr(amount, rate = DEFAULT_USD_TO_INR_RATE) {
  const num = Number(amount);
  if (!Number.isFinite(num) || num < 0) return 0;
  if (num === 0) return 0;
  return Math.max(1, Math.round(num * rate));
}

export function convertShippingTextUsdToInr(shippingText, rate = DEFAULT_USD_TO_INR_RATE) {
  if (!shippingText || typeof shippingText !== 'string') return '';
  return shippingText.replace(/\$\s*(\d+(?:\.\d+)?)/g, (_match, rawAmount) => {
    const inr = convertUsdAmountToInr(Number(rawAmount), rate);
    return formatCurrency(inr, 'INR');
  });
}

export function formatCurrency(amount, currency = 'INR', fallback = '—') {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return fallback;
  }
  const code = String(currency || 'INR').toUpperCase();
  const locale = code === 'INR' ? 'en-IN' : 'en-US';
  const num = Number(amount);
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: code,
      maximumFractionDigits: Number.isInteger(num) ? 0 : 2,
    }).format(num);
  } catch {
    const symbol = code === 'INR' ? '₹' : '$';
    return `${symbol}${num.toLocaleString(locale)}`;
  }
}

export function getCurrencySymbol(currency = 'INR') {
  return String(currency || 'INR').toUpperCase() === 'INR' ? '₹' : '$';
}
