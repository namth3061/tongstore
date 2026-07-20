/**
 * Format a number to Vietnamese Dong currency string.
 * @param {number} amount
 */
export const formatVND = (amount) => {
  // Coerce null/undefined/NaN/formatted-string prices to 0 so we never render "NaN ₫".
  const n = Number(amount);
  const safe = Number.isFinite(n) ? n : 0;
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', minimumFractionDigits: 0 }).format(safe);
};
