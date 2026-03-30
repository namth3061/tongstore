/**
 * Format a number to Vietnamese Dong currency string.
 * @param {number} amount
 */
export const formatVND = (amount) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', minimumFractionDigits: 0 }).format(amount);
};
