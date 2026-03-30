// ─── Domain Entities ────────────────────────────────────────────────────────

/**
 * @typedef {Object} Product
 * @property {number} id
 * @property {string} brand
 * @property {string} name
 * @property {string} category  - giay | tui | phu-kien
 * @property {number} price
 * @property {string} image
 * @property {string} [description]
 */

/**
 * @typedef {Object} Category
 * @property {string} id
 * @property {string} title
 */

/**
 * @typedef {Object} Slide
 * @property {number} id
 * @property {string} image
 * @property {string} title
 * @property {string} subtitle
 * @property {string} cta
 */

/**
 * @typedef {Object} CartItem
 * @property {Product} product
 * @property {number} quantity
 * @property {string|null} size
 */

/**
 * @typedef {Object} OrderRequest
 * @property {CartItem[]} items
 * @property {string|null} customerName
 * @property {string|null} customerPhone
 * @property {string|null} customerAddress
 */

/**
 * @typedef {Object} OrderResponse
 * @property {string} id
 * @property {string} status
 * @property {number} total
 * @property {string} message
 */

export const CATEGORY_IDS = {
  SHOES: 'giay',
  BAGS: 'tui',
  ACCESSORIES: 'phu-kien',
};

export const AVAILABLE_SIZES = ['40', '41', '42', '43'];
