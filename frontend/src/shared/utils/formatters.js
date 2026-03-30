/**
 * Format a number to Vietnamese Dong currency string.
 * @param {number} amount
 * @returns {string} e.g. "4.500.000 ₫"
 */
export const formatVND = (amount) => {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    minimumFractionDigits: 0,
  }).format(amount);
};

/**
 * Format price without the currency symbol (for custom display).
 * @param {number} amount
 * @returns {string} e.g. "4.500.000"
 */
export const formatPrice = (amount) => {
  return new Intl.NumberFormat('vi-VN', {
    minimumFractionDigits: 0,
  }).format(amount);
};
