/**
 * ============================================================================
 * permissionUtils.js - ২-স্তরের রোল ও গ্র্যানুলার পারমিশন কন্ট্রোল
 * ============================================================================
 * মডিউল অ্যাক্সেস (access*) এবং অ্যাকশন-স্তরের অনুমতি (can*) নিয়ন্ত্রণের
 * কেন্দ্রীয় সিঙ্গেল-সোর্স হেল্পার।
 */

export const PERMISSIONS_INITIALIZED_MARKER = 'permissionsInitialized';

export const MODULE_PERMISSION_DEFINITIONS = [
  { id: 'accessOverview', label: 'ওভারভিউ ড্যাশবোর্ড (Overview)', desc: 'দৈনিক বিক্রয় ও সারসংক্ষেপ ড্যাশবোর্ড দেখার অনুমতি' },
  { id: 'accessPOS', label: 'POS সেলস টার্মিনাল', desc: 'ক্যাটালগ, কার্ট, চেকআউট, হোল্ড কার্ট, রিটার্ন ও টেইলারিং ব্যবহার' },
  { id: 'accessOrders', label: 'অর্ডার ও ইনভয়েস (Orders)', desc: 'অর্ডার ম্যানেজমেন্ট ও ইনভয়েস লুকআপ দেখার অনুমতি' },
  { id: 'accessInventory', label: 'ইনভেন্টরি ও স্টক (Inventory)', desc: 'ইনভেন্টরি তালিকা, বারকোড ও স্টক দেখা/রিস্টক (যোগ/এডিট/ডিলিট আলাদা)' },
  { id: 'accessWholesale', label: 'পাইকারি বিক্রয় ও ডিলার হাব', desc: 'Wholesale হাব ও POS-এ খুচরা/পাইকারি দর সুইচ ব্যবহার' },
  { id: 'accessCustomers', label: 'গ্রাহক ও বাকির খাতা', desc: 'সাধারণ গ্রাহক, কাস্টমার লেজার, RFM ও কুপন ব্যবস্থাপনা' },
  { id: 'accessSuppliers', label: 'মহাজন ও পারচেজ অর্ডার (PO)', desc: 'সাপ্লায়ার তালিকা, মহাজন লেজার ও ক্রয় অর্ডার পরিচালনা' },
  { id: 'accessExpenses', label: 'দোকানের খরচের খাতা', desc: 'দৈনন্দিন খরচ ও কুইক এক্সপেন্স মডাল ব্যবহার' },
  { id: 'accessCashRegister', label: 'দৈনিক ক্যাশ ড্রয়ার ও ব্যাংক', desc: 'ক্যাশ রেজিস্টার (EOD) ও ব্যাংক/MFS হিসাব দেখা ও পরিচালনা' },
  { id: 'accessAuditLogs', label: 'সিস্টেম অডিট ট্রেইল', desc: 'ব্যবহারকারীদের কার্যকলাপের অডিট লগ দেখার অনুমতি' },
];

export const ACTION_PERMISSION_DEFINITIONS = [
  { id: 'canGiveDiscount', label: 'ডিসকাউন্ট ও বিশেষ ছাড়', desc: 'বিল কাটার সময় কুপন ছাড়াও ম্যানুয়াল ডিসকাউন্ট দেওয়ার অনুমতি' },
  { id: 'canViewBuyingPrice', label: 'পণ্যের কেনা দাম (Cost Price)', desc: 'পণ্যের পাইকারি কেনা দর ও লাভের মার্জিন দেখার অনুমতি' },
  { id: 'canManageProducts', label: 'পণ্য যোগ, এডিট ও ডিলিট', desc: 'নতুন পণ্য তৈরি, তথ্য পরিবর্তন বা ক্যাটালগ থেকে মুছে ফেলার ক্ষমতা' },
  { id: 'canDeleteOrders', label: 'অর্ডার ও ইনভয়েস বাতিল/মুছুন', desc: 'পূর্ববর্তী ইনভয়েস বা অর্ডার মুছে ফেলার প্রশাসনিক ক্ষমতা' },
  { id: 'canTransferStock', label: 'গোডাউন স্টক ট্রান্সফার ও চালান', desc: 'গোডাউন থেকে দোকানে পণ্য আনা-নেওয়া ও চালান প্রস্তুতের ক্ষমতা' },
  { id: 'canManageExpenses', label: 'খরচের খাতা এন্ট্রি', desc: 'দোকানের দৈনন্দিন নাস্তা, বিল ও অন্যান্য খরচের ভাউচার এন্ট্রি' },
  { id: 'canViewReports', label: 'P&L লাভ-ক্ষতি ও অ্যানালিটিক্স', desc: 'মালিকানা লাভ-ক্ষতি রিপোর্ট, অ্যানালিটিক্স ও নিট প্রফিট দেখা' },
];

export const ALL_PERMISSION_DEFINITIONS = [
  ...MODULE_PERMISSION_DEFINITIONS,
  ...ACTION_PERMISSION_DEFINITIONS,
];

export const ROLE_DEFAULT_PERMISSIONS = {
  admin: ALL_PERMISSION_DEFINITIONS.map((p) => p.id),
  owner: ALL_PERMISSION_DEFINITIONS.map((p) => p.id),
  মালিক: ALL_PERMISSION_DEFINITIONS.map((p) => p.id),
  manager: [
    'accessOverview',
    'accessPOS',
    'accessOrders',
    'accessInventory',
    'accessWholesale',
    'accessCustomers',
    'accessSuppliers',
    'accessExpenses',
    'accessCashRegister',
    'canGiveDiscount',
    'canManageProducts',
    'canTransferStock',
    'canManageExpenses',
    'canViewReports',
  ],
  cashier: [
    'accessPOS',
    'accessOrders',
    'accessCustomers',
    'accessCashRegister',
    'canGiveDiscount',
  ],
  salesman: ['accessPOS', 'accessOrders', 'canGiveDiscount'],
  staff: ['accessPOS', 'accessOrders'],
  customer: [],
};

const STAFF_ROLES = new Set(['admin', 'owner', 'মালিক', 'manager', 'cashier', 'salesman', 'staff']);

export function normalizeRoleKey(activeUser) {
  return String(activeUser?.Role || activeUser?.role || '').trim().toLowerCase();
}

/**
 * ব্যবহারকারী কি বৈধভাবে লগইনকৃত স্টাফ/অ্যাডমিন কি না তা যাচাই করে (Customer বা Guest নয়)
 * @param {Object} activeUser
 * @returns {boolean}
 */
export function isStaffUser(activeUser) {
  if (!activeUser || !activeUser.UserID) return false;
  if (activeUser.UserID === 'USER-GUEST' || activeUser.UserID === 'GUEST-CUSTOMER') return false;
  if (String(activeUser.Status || activeUser.status || 'Active').trim().toLowerCase() === 'inactive') return false;
  return STAFF_ROLES.has(normalizeRoleKey(activeUser));
}

/**
 * ব্যবহারকারী কি অ্যাডমিন বা মালিক কি না তা যাচাই করে
 * @param {Object} activeUser
 * @returns {boolean}
 */
export function isAdminUser(activeUser) {
  if (!activeUser || !activeUser.Role) return false;
  if (String(activeUser.Status || activeUser.status || 'Active').trim().toLowerCase() === 'inactive') return false;
  const role = normalizeRoleKey(activeUser);
  return role === 'admin' || role === 'owner' || role === 'মালিক';
}

/**
 * পারমিশন অ্যারে নিরাপদে পার্স করে এবং Legacy স্টাফ অ্যাকাউন্টের জন্য ডিফল্ট মডিউল ফলব্যাক দেয়
 * @param {Object} activeUser
 * @returns {string[]}
 */
export function getEffectivePermissions(activeUser) {
  if (!isStaffUser(activeUser)) return [];
  if (isAdminUser(activeUser)) return ROLE_DEFAULT_PERMISSIONS.admin;

  let rawPerms = [];
  const src = activeUser.Permissions ?? activeUser.permissions;
  if (Array.isArray(src)) {
    rawPerms = src.map((p) => String(p || '').trim()).filter(Boolean);
  } else if (typeof src === 'string' && src.trim().startsWith('[')) {
    try {
      const parsed = JSON.parse(src);
      if (Array.isArray(parsed)) rawPerms = parsed.map((p) => String(p || '').trim()).filter(Boolean);
    } catch {
      rawPerms = [];
    }
  }

  const hasExplicitModules = rawPerms.some(
    (p) => p.startsWith('access') || p === PERMISSIONS_INITIALIZED_MARKER
  );
  if (hasExplicitModules) {
    return rawPerms;
  }

  // পুরোনো (Legacy) স্টাফ রেকর্ড মাইগ্রেশন সুরক্ষা: প্রথম দিনই POS/অর্ডার বন্ধ না হওয়া
  const roleDefaults = ROLE_DEFAULT_PERMISSIONS[normalizeRoleKey(activeUser)] || ROLE_DEFAULT_PERMISSIONS.staff;
  return Array.from(new Set([...rawPerms, ...roleDefaults]));
}

/**
 * নির্দিষ্ট পারমিশন কী আছে কি না তা যাচাই করে
 * @param {Object} activeUser
 * @param {string} permKey
 * @param {boolean} isPinAuthorized
 * @returns {boolean}
 */
export function hasPermission(activeUser, permKey, isPinAuthorized = false) {
  if (!permKey) return true;
  if (isPinAuthorized) return true;
  if (!isStaffUser(activeUser)) return false;
  if (isAdminUser(activeUser)) return true;
  return getEffectivePermissions(activeUser).includes(permKey);
}

const ADMIN_ONLY_VIEWS = new Set(['settings', 'users', 'backup']);

const VIEW_PERMISSION_MAP = {
  overview: 'accessOverview',
  pos: 'accessPOS',
  cart: 'accessPOS',
  checkout: 'accessPOS',
  sales_returns: 'accessPOS',
  tailoring: 'accessPOS',
  fabric_wastage: 'accessInventory',
  held_carts: 'accessPOS',
  invoice_lookup: 'accessPOS',
  barcode: 'accessPOS',
  calculator: 'accessPOS',
  orders: 'accessOrders',
  inventory: 'accessInventory',
  low_stock: 'accessInventory',
  godown_low_stock: 'accessInventory',
  expiry_alerts: 'accessInventory',
  quick_restock: 'accessInventory',
  add_product: 'canManageProducts',
  edit_product: 'canManageProducts',
  stock_transfers: 'canTransferStock',
  shop_stock: 'canTransferStock',
  shop_outflow: 'canTransferStock',
  shop_challans: 'canTransferStock',
  godown_stock: 'canTransferStock',
  godown_outflow: 'canTransferStock',
  godown_transfer: 'canTransferStock',
  wholesale: 'accessWholesale',
  customers: 'accessCustomers',
  customer_ledger: 'accessCustomers',
  rfm_campaigns: 'accessCustomers',
  coupons: 'accessCustomers',
  abandoned_carts: 'accessCustomers',
  suppliers: 'accessSuppliers',
  purchase_orders: 'accessSuppliers',
  expenses: 'accessExpenses',
  quick_expense: 'accessExpenses',
  cash_register: 'accessCashRegister',
  bank: 'accessCashRegister',
  audit_logs: 'accessAuditLogs',
  analytics: 'canViewReports',
};

/**
 * ব্যবহারকারী নির্দিষ্ট ভিউ বা মডালে প্রবেশ করতে পারবে কি না তা যাচাই করে
 * @param {Object} activeUser
 * @param {string} viewOrModalKey
 * @param {boolean} isPinAuthorized
 * @returns {boolean}
 */
export function canAccessView(activeUser, viewOrModalKey, isPinAuthorized = false) {
  const key = String(viewOrModalKey || '').trim();
  if (!key) return false;
  if (ADMIN_ONLY_VIEWS.has(key)) {
    return isAdminUser(activeUser) || Boolean(isPinAuthorized);
  }
  const requiredPerm = VIEW_PERMISSION_MAP[key];
  if (!requiredPerm) {
    return isStaffUser(activeUser) || Boolean(isPinAuthorized);
  }
  if (key === 'quick_expense') {
    return hasPermission(activeUser, 'accessExpenses', isPinAuthorized) || hasPermission(activeUser, 'canManageExpenses', isPinAuthorized);
  }
  if (key === 'stock_transfers' || key.startsWith('shop_') || key.startsWith('godown_')) {
    return hasPermission(activeUser, 'canTransferStock', isPinAuthorized) || hasPermission(activeUser, 'accessInventory', isPinAuthorized);
  }
  return hasPermission(activeUser, requiredPerm, isPinAuthorized);
}

/**
 * লগইন বা রিফ্রেশের পর স্টাফের অনুমোদিত প্রথম ভিউ নির্বাচন করে
 * @param {Object} activeUser
 * @returns {string}
 */
export function getFirstAllowedView(activeUser) {
  if (!isStaffUser(activeUser)) return 'pos';
  if (canAccessView(activeUser, 'overview')) return 'overview';
  const candidates = ['pos', 'orders', 'inventory', 'customers', 'wholesale', 'expenses', 'cash_register'];
  for (const v of candidates) {
    if (canAccessView(activeUser, v)) return v;
  }
  return 'pos';
}

/**
 * ব্যবহারকারী পণ্যের কেনা দাম (Cost Price) দেখার অনুমতি রাখে কি না
 */
export function canViewCostPrice(activeUser, isPinAuthorized = false) {
  return hasPermission(activeUser, 'canViewBuyingPrice', isPinAuthorized);
}

/**
 * ব্যবহারকারী মোট লাভ বা প্রফিট অ্যানালিটিক্স দেখার অনুমতি রাখে কি না
 */
export function canViewProfit(activeUser, isPinAuthorized = false) {
  return hasPermission(activeUser, 'canViewReports', isPinAuthorized);
}

/**
 * পণ্য যোগ, এডিট বা ডিলিট করার অনুমতি যাচাই
 */
export function canManageProducts(activeUser, isPinAuthorized = false) {
  return hasPermission(activeUser, 'canManageProducts', isPinAuthorized);
}

/**
 * বিল/কার্টে ম্যানুয়াল ডিসকাউন্ট দেওয়ার অনুমতি যাচাই
 */
export function canGiveDiscount(activeUser, isPinAuthorized = false) {
  return hasPermission(activeUser, 'canGiveDiscount', isPinAuthorized);
}

/**
 * পূর্ববর্তী অর্ডার মুছে ফেলার অনুমতি যাচাই
 */
export function canDeleteOrders(activeUser, isPinAuthorized = false) {
  return hasPermission(activeUser, 'canDeleteOrders', isPinAuthorized);
}

/**
 * স্টক বা গোডাউন ট্রান্সফার পরিচালনা করার অনুমতি যাচাই
 */
export function canTransferStock(activeUser, isPinAuthorized = false) {
  return hasPermission(activeUser, 'canTransferStock', isPinAuthorized);
}

/**
 * খরচের খাতায় ভাউচার এন্ট্রি করার অনুমতি যাচাই
 */
export function canManageExpenses(activeUser, isPinAuthorized = false) {
  return hasPermission(activeUser, 'canManageExpenses', isPinAuthorized);
}

/**
 * পণ্য বা ইনভয়েস স্থায়ীভাবে মুছে ফেলার ক্ষমতা যাচাই
 */
export function canDeleteData(activeUser, isPinAuthorized = false) {
  return isAdminUser(activeUser) || Boolean(isPinAuthorized);
}

/**
 * সিস্টেম সেটিংস ও ইউজার পারমিশন পরিবর্তনের ক্ষমতা যাচাই
 */
export function canManageSystem(activeUser, isPinAuthorized = false) {
  return isAdminUser(activeUser) || Boolean(isPinAuthorized);
}

/**
 * ক্যাশিয়ারের জন্য কেনা দাম মাস্ক করার হেল্পার
 */
export function formatMaskedCostPrice(price, activeUser, currencySymbol = '৳', isPinAuthorized = false) {
  if (canViewCostPrice(activeUser, isPinAuthorized)) {
    return `${currencySymbol}${Number(price || 0).toFixed(2)}`;
  }
  return '🔒 লক করা';
}

