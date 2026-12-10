export function formatPrice(amount, currency = 'USD', fallback = '—') {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return fallback;
  }
  const code = String(currency || 'USD').toUpperCase();
  const locale = code === 'INR' ? 'en-IN' : 'en-US';
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: code,
      maximumFractionDigits: Number.isInteger(Number(amount)) ? 0 : 2,
    }).format(Number(amount));
  } catch {
    const symbol = code === 'INR' ? '₹' : '$';
    return `${symbol}${Number(amount).toLocaleString(locale)}`;
  }
}

export function getCurrencySymbol(currency = 'USD') {
  return String(currency || 'USD').toUpperCase() === 'INR' ? '₹' : '$';
}
