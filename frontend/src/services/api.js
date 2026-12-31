/**
 * ============================================================================
 * api.js - গুগল অ্যাপস স্ক্রিপ্ট ব্যাকএন্ড API ক্লায়েন্ট
 * ============================================================================
 * React ফ্রন্টএন্ড এবং Apps Script ওয়েব অ্যাপের মধ্যে যোগাযোগ তৈরি করে।
 */

import { getFriendlyErrorMessage } from '../utils/uxFeedback';

// ইন-মেমোরি স্মার্ট ক্যাশ ও ইন-ফ্লাইট প্রমিজ ডিডুপ্লিকেশন (Zero-Redundancy Network Calls)
let cachedInitialData = null;
let lastInitialDataFetchTime = 0;
let inFlightInitialDataPromise = null;
const INITIAL_DATA_CACHE_TTL_MS = 60 * 1000; // ৬০ সেকেন্ড মেমোরি ক্যাশ

/**
 * এপিআই ক্যাশ বাতিল করার ফাংশন (যেকোনো মিউটেশন বা সেলস সম্পন্ন হলে স্বয়ংক্রিয়ভাবে ক্যাশ ক্লিয়ার হয়)
 */
export function invalidateApiCache() {
  cachedInitialData = null;
  lastInitialDataFetchTime = 0;
  inFlightInitialDataPromise = null;
}

/**
 * প্রাথমিক ডাটা (Settings, Products, Users) সিঙ্ক করার মেথড
 * @param {string} apiUrl - Apps Script Web App URL
 * @param {boolean} force - ক্যাশ উপেক্ষা করে জোরপূর্বক লাইভ কল (ম্যানুয়াল সিঙ্ক)
 */
export async function fetchInitialData(apiUrl, force = false) {
  if (!apiUrl || !apiUrl.trim()) {
    throw new Error('API URL প্রদান করা হয়নি। অনুগ্রহ করে Settings এ গিয়ে URL দিন।');
  }

  const cleanUrl = apiUrl.trim();

  // ১. মেমোরি ক্যাশ চেক (যদি ৬০ সেকেন্ডের মধ্যে ডাটা আনা হয়ে থাকে এবং force=false হয়)
  if (force) {
    cachedInitialData = null;
    lastInitialDataFetchTime = 0;
  } else if (cachedInitialData && (Date.now() - lastInitialDataFetchTime < INITIAL_DATA_CACHE_TTL_MS)) {
    return cachedInitialData;
  }

  // ২. চলমান নেটওয়ার্ক রিকোয়েস্ট ডিডুপ্লিকেশন (একই সাথে একাধিক কল হলে একই প্রমিজ শেয়ার করবে)
  if (!force && inFlightInitialDataPromise) {
    return inFlightInitialDataPromise;
  }

  const endpoint = `${cleanUrl}${cleanUrl.includes('?') ? '&' : '?'}action=getInitialData${force ? '&force=true&nocache=true' : ''}`;

  inFlightInitialDataPromise = (async () => {
    try {
      const response = await fetch(endpoint, {
        method: 'GET',
        redirect: 'follow',
      });

      if (!response.ok) {
        throw new Error(`সার্ভার এরর: ${response.status} ${response.statusText}`);
      }

      const result = await response.json();
      if (!result.success) {
        throw new Error(result.message || 'ডাটা ফেচ ব্যর্থ হয়েছে।');
      }

      cachedInitialData = result.data;
      lastInitialDataFetchTime = Date.now();
      return result.data;
    } finally {
      inFlightInitialDataPromise = null;
    }
  })();

  return inFlightInitialDataPromise;
}

/**
 * নতুন স্টক যোগ করার API কল (action: 'addStock')
 * @param {string} apiUrl - Apps Script Web App URL
 * @param {Object} stockData - স্টকের বিবরণ
 */
export async function postAddStock(apiUrl, stockData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: স্টক শুধুমাত্র লোকাল স্টোরেজে আপডেট হয়েছে।',
    };
  }

  const payload = {
    action: 'addStock',
    ...stockData,
  };

  const response = await fetch(apiUrl.trim(), {
    method: 'POST',
    // Google Apps Script CORS হ্যান্ডলিংয়ের জন্য text/plain ব্যবহার করলে প্রাক-ফ্লাইট এরর এড়ানো যায়
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });

  const result = await response.json();
  if (result && result.success) {
    invalidateApiCache();
  }
  return result;
}

/**
 * POS সেলস অর্ডার প্রসেস করার API কল (action: 'createSale')
 * @param {string} apiUrl - Apps Script Web App URL
 * @param {Object} saleData - বিক্রয় অর্ডারের বিবরণ
 */
export async function postCreateSale(apiUrl, saleData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: অর্ডার শুধুমাত্র লোকাল ক্যাশে সফল হয়েছে।',
    };
  }

  const payload = {
    action: 'createSale',
    ...saleData,
  };

  const response = await fetch(apiUrl.trim(), {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });

  const result = await response.json();
  if (result && result.success) {
    invalidateApiCache();
  }
  return result;
}

/**
 * নতুন পণ্য তৈরি করার API কল (action: 'addProduct')
 * @param {string} apiUrl - Apps Script Web App URL
 * @param {Object} productData - পণ্যের তথ্য
 */
export async function postAddProduct(apiUrl, productData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: পণ্য শুধুমাত্র লোকাল স্টোরেজে যুক্ত হয়েছে।',
    };
  }

  const payload = {
    action: 'addProduct',
    ...productData,
    barcode: productData.barcode || productData.Barcode || '',
    Barcode: productData.barcode || productData.Barcode || '',
    productName: productData.productName || productData.ProductName || '',
    ProductName: productData.productName || productData.ProductName || '',
    category: productData.category || productData.Category || 'General',
    Category: productData.category || productData.Category || 'General',
    subCategory: productData.subCategory || productData.SubCategory || '',
    SubCategory: productData.subCategory || productData.SubCategory || '',
    imageUrl: productData.imageUrl || productData.ImageUrl || '',
    ImageUrl: productData.imageUrl || productData.ImageUrl || '',
    imageCaption: productData.imageCaption || productData.ImageCaption || '',
    ImageCaption: productData.imageCaption || productData.ImageCaption || '',
    imageBase64: productData.imageBase64 || productData.ImageBase64 || '',
    imageMimeType: productData.imageMimeType || productData.ImageMimeType || '',
    imageFileName: productData.imageFileName || productData.ImageFileName || '',
    costPrice: Number(productData.costPrice !== undefined ? productData.costPrice : productData.CostPrice) || 0,
    CostPrice: Number(productData.costPrice !== undefined ? productData.costPrice : productData.CostPrice) || 0,
    sellingPrice: Number(productData.sellingPrice !== undefined ? productData.sellingPrice : productData.SellingPrice) || 0,
    SellingPrice: Number(productData.sellingPrice !== undefined ? productData.sellingPrice : productData.SellingPrice) || 0,
    initialStock: Number(productData.initialStock !== undefined ? productData.initialStock : (productData.stockQuantity !== undefined ? productData.stockQuantity : productData.StockQuantity)) || 0,
    stockQuantity: Number(productData.initialStock !== undefined ? productData.initialStock : (productData.stockQuantity !== undefined ? productData.stockQuantity : productData.StockQuantity)) || 0,
    minStockAlert: Number(productData.minStockAlert !== undefined ? productData.minStockAlert : productData.MinStockAlert) || 5,
    unit: (productData.unit || productData.Unit || (Number(productData.yardsPerThan || productData.YardsPerThan) > 0 ? 'থান' : 'Pcs')),
    Unit: (productData.unit || productData.Unit || (Number(productData.yardsPerThan || productData.YardsPerThan) > 0 ? 'থান' : 'Pcs')),
    wholesalePrice: Number(productData.wholesalePrice !== undefined ? productData.wholesalePrice : productData.WholesalePrice) || 0,
    WholesalePrice: Number(productData.wholesalePrice !== undefined ? productData.wholesalePrice : productData.WholesalePrice) || 0,
    minSellingPrice: Number(productData.minSellingPrice !== undefined ? productData.minSellingPrice : (productData.MinSellingPrice || productData.FloorPrice || 0)) || 0,
    MinSellingPrice: Number(productData.minSellingPrice !== undefined ? productData.minSellingPrice : (productData.MinSellingPrice || productData.FloorPrice || 0)) || 0,
    godownStock: Number(productData.godownStock !== undefined ? productData.godownStock : (productData.GodownStock !== undefined ? productData.GodownStock : productData.initialGodownStock)) || 0,
    GodownStock: Number(productData.godownStock !== undefined ? productData.godownStock : (productData.GodownStock !== undefined ? productData.GodownStock : productData.initialGodownStock)) || 0,
    totalStock: Number(productData.totalStock !== undefined ? productData.totalStock : productData.TotalStock) || 0,
    TotalStock: Number(productData.totalStock !== undefined ? productData.totalStock : productData.TotalStock) || 0,
    yardsPerThan: Number(productData.yardsPerThan !== undefined ? productData.yardsPerThan : productData.YardsPerThan) || 0,
    YardsPerThan: Number(productData.yardsPerThan !== undefined ? productData.yardsPerThan : productData.YardsPerThan) || 0,
    thanCount: Number(productData.thanCount !== undefined ? productData.thanCount : (productData.TotalThan !== undefined ? productData.TotalThan : productData.ThanCount)) || 0,
    ThanCount: Number(productData.thanCount !== undefined ? productData.thanCount : (productData.TotalThan !== undefined ? productData.TotalThan : productData.ThanCount)) || 0,
    totalYards: Number(productData.totalYards !== undefined ? productData.totalYards : (productData.TotalGoj !== undefined ? productData.TotalGoj : productData.TotalYards)) || 0,
    TotalYards: Number(productData.totalYards !== undefined ? productData.totalYards : (productData.TotalGoj !== undefined ? productData.TotalGoj : productData.TotalYards)) || 0,
    hasVariants: productData.hasVariants !== undefined ? productData.hasVariants : Boolean(productData.variants?.length),
    HasVariants: productData.hasVariants !== undefined ? productData.hasVariants : Boolean(productData.variants?.length),
    variants: productData.variants || productData.Variants || [],
    Variants: productData.variants || productData.Variants || [],
    variantsJSON: productData.variantsJSON || productData.VariantsJSON || (productData.variants ? JSON.stringify(productData.variants) : ''),
    VariantsJSON: productData.variantsJSON || productData.VariantsJSON || (productData.variants ? JSON.stringify(productData.variants) : ''),
  };

  const response = await fetch(apiUrl.trim(), {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });

  const result = await response.json();
  if (result && result.success) {
    invalidateApiCache();
  }
  return result;
}

/**
 * বিদ্যমান পণ্য আপডেট করার API কল (action: 'updateProduct')
 * @param {string} apiUrl - Apps Script Web App URL
 * @param {Object} productData - পণ্যের হালনাগাদ তথ্য
 */
export async function postUpdateProduct(apiUrl, productData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: পণ্য শুধুমাত্র লোকাল স্টোরেজে আপডেট হয়েছে।',
    };
  }

  const payload = {
    action: 'updateProduct',
    ...productData,
    productId: productData.productId || productData.ProductID || '',
    ProductID: productData.productId || productData.ProductID || '',
    barcode: productData.barcode || productData.Barcode || '',
    Barcode: productData.barcode || productData.Barcode || '',
    productName: productData.productName || productData.ProductName || '',
    ProductName: productData.productName || productData.ProductName || '',
    category: productData.category || productData.Category || 'General',
    Category: productData.category || productData.Category || 'General',
    subCategory: productData.subCategory !== undefined ? productData.subCategory : (productData.SubCategory || ''),
    SubCategory: productData.subCategory !== undefined ? productData.subCategory : (productData.SubCategory || ''),
    imageUrl: productData.imageUrl !== undefined ? productData.imageUrl : (productData.ImageUrl || ''),
    ImageUrl: productData.imageUrl !== undefined ? productData.imageUrl : (productData.ImageUrl || ''),
    imageCaption: productData.imageCaption !== undefined ? productData.imageCaption : (productData.ImageCaption || ''),
    ImageCaption: productData.imageCaption !== undefined ? productData.imageCaption : (productData.ImageCaption || ''),
    imageBase64: productData.imageBase64 || productData.ImageBase64 || '',
    imageMimeType: productData.imageMimeType || productData.ImageMimeType || '',
    imageFileName: productData.imageFileName || productData.ImageFileName || '',
    costPrice: Number(productData.costPrice !== undefined ? productData.costPrice : productData.CostPrice) || 0,
    CostPrice: Number(productData.costPrice !== undefined ? productData.costPrice : productData.CostPrice) || 0,
    sellingPrice: Number(productData.sellingPrice !== undefined ? productData.sellingPrice : productData.SellingPrice) || 0,
    SellingPrice: Number(productData.sellingPrice !== undefined ? productData.sellingPrice : productData.SellingPrice) || 0,
    wholesalePrice: Number(productData.wholesalePrice !== undefined ? productData.wholesalePrice : productData.WholesalePrice) || 0,
    WholesalePrice: Number(productData.wholesalePrice !== undefined ? productData.wholesalePrice : productData.WholesalePrice) || 0,
    minSellingPrice: Number(productData.minSellingPrice !== undefined ? productData.minSellingPrice : (productData.MinSellingPrice || productData.FloorPrice || 0)) || 0,
    MinSellingPrice: Number(productData.minSellingPrice !== undefined ? productData.minSellingPrice : (productData.MinSellingPrice || productData.FloorPrice || 0)) || 0,
    stockQuantity: Number(productData.stockQuantity !== undefined ? productData.stockQuantity : productData.StockQuantity) || 0,
    StockQuantity: Number(productData.stockQuantity !== undefined ? productData.stockQuantity : productData.StockQuantity) || 0,
    godownStock: Number(productData.godownStock !== undefined ? productData.godownStock : productData.GodownStock) || 0,
    GodownStock: Number(productData.godownStock !== undefined ? productData.godownStock : productData.GodownStock) || 0,
    totalStock: Number(productData.totalStock !== undefined ? productData.totalStock : productData.TotalStock) || 0,
    TotalStock: Number(productData.totalStock !== undefined ? productData.totalStock : productData.TotalStock) || 0,
    minStockAlert: Number(productData.minStockAlert !== undefined ? productData.minStockAlert : productData.MinStockAlert) || 5,
    ...(productData.unit !== undefined || productData.Unit !== undefined
      ? {
          unit: String(productData.unit !== undefined ? productData.unit : productData.Unit).trim(),
          Unit: String(productData.unit !== undefined ? productData.unit : productData.Unit).trim()
        }
      : {}),
    ...(productData.yardsPerThan !== undefined || productData.YardsPerThan !== undefined
      ? {
          yardsPerThan: Number(productData.yardsPerThan !== undefined ? productData.yardsPerThan : productData.YardsPerThan) || 0,
          YardsPerThan: Number(productData.yardsPerThan !== undefined ? productData.yardsPerThan : productData.YardsPerThan) || 0
        }
      : {}),
    ...(productData.thanCount !== undefined || productData.ThanCount !== undefined || productData.TotalThan !== undefined
      ? {
          thanCount: Number(productData.thanCount !== undefined ? productData.thanCount : (productData.TotalThan !== undefined ? productData.TotalThan : productData.ThanCount)) || 0,
          ThanCount: Number(productData.thanCount !== undefined ? productData.thanCount : (productData.TotalThan !== undefined ? productData.TotalThan : productData.ThanCount)) || 0
        }
      : {}),
    ...(productData.totalYards !== undefined || productData.TotalYards !== undefined || productData.TotalGoj !== undefined
      ? {
          totalYards: Number(productData.totalYards !== undefined ? productData.totalYards : (productData.TotalGoj !== undefined ? productData.TotalGoj : productData.TotalYards)) || 0,
          TotalYards: Number(productData.totalYards !== undefined ? productData.totalYards : (productData.TotalGoj !== undefined ? productData.TotalGoj : productData.TotalYards)) || 0
        }
      : {}),
    shortDescription: productData.shortDescription !== undefined ? productData.shortDescription : (productData.ShortDescription || ''),
    description: productData.description !== undefined ? productData.description : (productData.Description || ''),
    features: productData.features !== undefined ? productData.features : (productData.Features || ''),
    hasVariants: productData.hasVariants !== undefined ? productData.hasVariants : Boolean(productData.variants?.length),
    HasVariants: productData.hasVariants !== undefined ? productData.hasVariants : Boolean(productData.variants?.length),
    variants: productData.variants || productData.Variants || [],
    Variants: productData.variants || productData.Variants || [],
    variantsJSON: productData.variantsJSON || productData.VariantsJSON || (productData.variants ? JSON.stringify(productData.variants) : ''),
    VariantsJSON: productData.variantsJSON || productData.VariantsJSON || (productData.variants ? JSON.stringify(productData.variants) : ''),
  };

  const response = await fetch(apiUrl.trim(), {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });

  const result = await response.json();
  if (result && result.success) {
    invalidateApiCache();
  }
  return result;
}

/**
 * বিদ্যমান পণ্য মুছে ফেলার API কল (action: 'deleteProduct')
 * @param {string} apiUrl - Apps Script Web App URL
 * @param {string} productId - পণ্যের আইডি
 */
export async function postDeleteProduct(apiUrl, productId, barcode = '') {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: পণ্য শুধুমাত্র লোকাল স্টোরেজ থেকে মুছে ফেলা হয়েছে।',
    };
  }

  const payload = {
    action: 'deleteProduct',
    productId: productId,
    ProductID: productId,
    barcode: barcode,
    Barcode: barcode,
  };

  const response = await fetch(apiUrl.trim(), {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });

  const result = await response.json();
  if (result && result.success) {
    invalidateApiCache();
  }
  return result;
}

/**
 * স্টোর সেটিংস আপডেট করার API কল (action: 'updateSettings')
 * @param {string} apiUrl - Apps Script Web App URL
 * @param {Object} settingsData - সেটিংস ডাটা
 */
export async function postUpdateSettings(apiUrl, settingsData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: সেটিংস লোকাল স্টোরেজে আপডেট হয়েছে।',
    };
  }

  const payload = {
    action: 'updateSettings',
    ...settingsData,
    // PascalCase এবং camelCase উভয় সাপোর্ট নিশ্চিত করা
    StoreName: settingsData.StoreName || settingsData.storeName || '',
    storeName: settingsData.StoreName || settingsData.storeName || '',
    LogoUrl: settingsData.LogoUrl || settingsData.logoUrl || '',
    logoUrl: settingsData.LogoUrl || settingsData.logoUrl || '',
    CurrencySymbol: settingsData.CurrencySymbol || settingsData.currencySymbol || '৳',
    currencySymbol: settingsData.CurrencySymbol || settingsData.currencySymbol || '৳',
    TaxRatePercent: Number(settingsData.TaxRatePercent !== undefined ? settingsData.TaxRatePercent : settingsData.taxRatePercent) || 0,
    taxRatePercent: Number(settingsData.TaxRatePercent !== undefined ? settingsData.TaxRatePercent : settingsData.taxRatePercent) || 0,
    Address: settingsData.Address || settingsData.address || '',
    address: settingsData.Address || settingsData.address || '',
    Phone: settingsData.Phone || settingsData.phone || '',
    phone: settingsData.Phone || settingsData.phone || '',
    Email: settingsData.Email || settingsData.email || '',
    email: settingsData.Email || settingsData.email || '',
    ReceiptFooter: settingsData.ReceiptFooter || settingsData.receiptFooter || '',
    receiptFooter: settingsData.ReceiptFooter || settingsData.receiptFooter || '',
    ApiUrl: apiUrl.trim() || settingsData.apiUrl || settingsData.ApiUrl || '',
    apiUrl: apiUrl.trim() || settingsData.apiUrl || settingsData.ApiUrl || '',
  };

  const response = await fetch(apiUrl.trim(), {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });

  const result = await response.json();
  return result;
}

/**
 * নতুন ক্যাটাগরি তৈরি করার API কল (action: 'addCategory')
 * @param {string} apiUrl - Apps Script Web App URL
 * @param {Object} categoryData - ক্যাটাগরি ডাটা
 */
export async function postAddCategory(apiUrl, categoryData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: ক্যাটাগরি শুধুমাত্র লোকাল স্টোরেজে যুক্ত হয়েছে।',
    };
  }

  const payload = {
    action: 'addCategory',
    ...categoryData,
    categoryName: categoryData.categoryName || categoryData.CategoryName || '',
    CategoryName: categoryData.categoryName || categoryData.CategoryName || '',
    subCategoryName: categoryData.subCategoryName || categoryData.SubCategoryName || '',
    SubCategoryName: categoryData.subCategoryName || categoryData.SubCategoryName || '',
    description: categoryData.description || categoryData.Description || '',
    Description: categoryData.description || categoryData.Description || '',
  };

  const response = await fetch(apiUrl.trim(), {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });

  const result = await response.json();
  return result;
}

/**
 * নতুন পরিমাপক একক তৈরি করার API কল (action: 'addUnit')
 * @param {string} apiUrl - Apps Script Web App URL
 * @param {Object} unitData - এককের ডাটা
 */
export async function postAddUnit(apiUrl, unitData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: পরিমাপক একক শুধুমাত্র লোকাল স্টোরেজে যুক্ত হয়েছে।',
    };
  }

  const payload = {
    action: 'addUnit',
    ...unitData,
    unitName: unitData.unitName || unitData.UnitName || '',
    UnitName: unitData.unitName || unitData.UnitName || '',
    shortName: unitData.shortName || unitData.ShortName || unitData.unitName || '',
    ShortName: unitData.shortName || unitData.ShortName || unitData.unitName || '',
    description: unitData.description || unitData.Description || '',
    Description: unitData.description || unitData.Description || '',
  };

  const response = await fetch(apiUrl.trim(), {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });

  const result = await response.json();
  return result;
}

export async function postAddVariantOption(apiUrl, variantData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: ভ্যারিয়েন্ট শুধুমাত্র লোকাল স্টোরেজে যুক্ত হয়েছে।',
    };
  }

  const payload = {
    action: 'addVariant',
    type: variantData.type || variantData.Type || 'Color',
    Type: variantData.type || variantData.Type || 'Color',
    name: variantData.name || variantData.Name || '',
    Name: variantData.name || variantData.Name || '',
    value: variantData.value || variantData.Value || '',
    Value: variantData.value || variantData.Value || '',
    description: variantData.description || variantData.Description || '',
    Description: variantData.description || variantData.Description || '',
  };

  const response = await fetch(apiUrl.trim(), {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });

  const resJson = await response.json();
  return resJson;
}

/**
 * গুগল স্প্রেডশিটে Variants শিট তৈরি ও নিশ্চিতকরণ API কল
 * @param {string} apiUrl - Apps Script Web App URL
 */
export async function ensureVariantsSheetAPI(apiUrl) {
  if (!apiUrl || !apiUrl.trim()) return { success: false, message: 'API URL missing' };
  try {
    const sep = apiUrl.includes('?') ? '&' : '?';
    const response = await fetch(`${apiUrl.trim()}${sep}action=ensureVariants&force=true`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' }
    });
    return await response.json();
  } catch (err) {
    console.error('ensureVariantsSheetAPI error:', err);
    return { success: false, error: err.message };
  }
}

/**
 * গুগল শিট থেকে সম্পূর্ণ বিক্রয় হিস্ট্রি লোড করার API কল (action: 'getSales')
 * @param {string} apiUrl - Apps Script Web App URL
 * @param {number} limit - কতটি রেকর্ড লোড হবে (ডিফল্ট ১০০০)
 */
export async function fetchSalesHistory(apiUrl, limit = 1000) {
  if (!apiUrl || !apiUrl.trim()) return [];

  const endpoint = `${apiUrl.trim()}${apiUrl.includes('?') ? '&' : '?'}action=getSales&limit=${limit}`;
  const response = await fetch(endpoint, {
    method: 'GET',
    redirect: 'follow',
  });

  if (!response.ok) {
    throw new Error(`সার্ভার এরর: ${response.status}`);
  }

  const result = await response.json();
  if (result.success && Array.isArray(result.data)) {
    return result.data;
  }
  return [];
}

/**
 * গুগল শিট থেকে সম্পূর্ণ কাস্টমার তালিকা ফেচ করার API কল (action: 'getCustomers')
 * @param {string} apiUrl - Apps Script Web App URL
 */
export async function fetchCustomers(apiUrl) {
  if (!apiUrl || !apiUrl.trim()) return [];

  const endpoint = `${apiUrl.trim()}${apiUrl.includes('?') ? '&' : '?'}action=getCustomers`;
  const response = await fetch(endpoint, {
    method: 'GET',
    redirect: 'follow',
  });

  if (!response.ok) {
    throw new Error(`সার্ভার এরর: ${response.status}`);
  }

  const result = await response.json();
  if (result.success && Array.isArray(result.data)) {
    return result.data;
  }
  return [];
}

/**
 * গুগল শিটে নতুন কাস্টমার যোগ করার API কল (action: 'addCustomer')
 * @param {string} apiUrl - Apps Script Web App URL
 * @param {Object} customerData - গ্রাহকের তথ্য
 */
export async function postAddCustomer(apiUrl, customerData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: কাস্টমার তথ্য লোকাল স্টোরেজে সেভ হয়েছে।',
    };
  }

  const payload = {
    action: 'addCustomer',
    ...customerData,
  };

  const response = await fetch(apiUrl.trim(), {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });

  const result = await response.json();
  return result;
}

/**
 * গুগল শিটে কাস্টমার তথ্য আপডেট করার API কল (action: 'updateCustomer')
 * @param {string} apiUrl - Apps Script Web App URL
 * @param {Object} customerData - গ্রাহকের তথ্য
 */
export async function postUpdateCustomer(apiUrl, customerData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: গ্রাহকের তথ্য লোকাল স্টোরেজে আপডেট হয়েছে।',
    };
  }

  const payload = {
    action: 'updateCustomer',
    ...customerData,
  };

  const response = await fetch(apiUrl.trim(), {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });

  return await response.json();
}

/**
 * গুগল শিট থেকে কাস্টমার মুছে ফেলার API কল (action: 'deleteCustomer')
 * @param {string} apiUrl - Apps Script Web App URL
 * @param {string} customerId - কাস্টমার আইডি
 * @param {string} phone - ফোন নম্বর
 */
export async function postDeleteCustomer(apiUrl, customerId, phone) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: গ্রাহক লোকাল ডাটাবেস থেকে মুছে ফেলা হয়েছে।',
    };
  }

  const payload = {
    action: 'deleteCustomer',
    customerId: customerId,
    phone: phone,
  };

  const response = await fetch(apiUrl.trim(), {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });

  return await response.json();
}

/**
 * ইনভয়েস নম্বর দিয়ে গুগল শিট থেকে বিক্রয়ের তথ্য ফেচ করার API কল (action: 'getSaleByInvoice')
 * @param {string} apiUrl - Apps Script Web App URL
 * @param {string} invoiceNo - ইনভয়েস নম্বর বা রেফারেন্স আইডি
 */
export async function fetchSaleByInvoice(apiUrl, invoiceNo) {
  if (!apiUrl || !apiUrl.trim() || !invoiceNo || !invoiceNo.trim()) return null;

  const endpoint = `${apiUrl.trim()}${apiUrl.includes('?') ? '&' : '?'}action=getSaleByInvoice&invoiceNo=${encodeURIComponent(invoiceNo.trim())}`;
  const response = await fetch(endpoint, {
    method: 'GET',
    redirect: 'follow',
  });

  if (!response.ok) {
    throw new Error(`সার্ভার এরর: ${response.status}`);
  }

  const result = await response.json();
  if (result.success && result.data) {
    return result.data;
  }
  return null;
}

/**
 * গুগল শিট থেকে কুপনের তালিকা ফেচ করার API কল (action: 'getCoupons')
 * @param {string} apiUrl - Apps Script Web App URL
 */
export async function fetchCoupons(apiUrl) {
  if (!apiUrl || !apiUrl.trim()) return [];

  const endpoint = `${apiUrl.trim()}${apiUrl.includes('?') ? '&' : '?'}action=getCoupons`;
  const response = await fetch(endpoint, {
    method: 'GET',
    redirect: 'follow',
  });

  if (!response.ok) {
    throw new Error(`সার্ভার এরর: ${response.status}`);
  }

  const result = await response.json();
  if (result.success && Array.isArray(result.data)) {
    return result.data;
  }
  return [];
}

/**
 * গুগল শিটে নতুন কুপন যোগ করার API কল (action: 'addCoupon')
 * @param {string} apiUrl - Apps Script Web App URL
 * @param {Object} couponData - কুপনের তথ্য
 */
export async function postAddCoupon(apiUrl, couponData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: কুপন শুধুমাত্র লোকাল স্টোরেজে তৈরি হয়েছে।',
    };
  }

  const payload = {
    action: 'addCoupon',
    ...couponData,
  };

  const response = await fetch(apiUrl.trim(), {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });

  return await response.json();
}

/**
 * গুগল শিটে বিদ্যমান কুপন আপডেট করার API কল (action: 'updateCoupon')
 * @param {string} apiUrl - Apps Script Web App URL
 * @param {Object} couponData - কুপনের তথ্য
 */
export async function postUpdateCoupon(apiUrl, couponData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: কুপন শুধুমাত্র লোকাল স্টোরেজে আপডেট হয়েছে।',
    };
  }

  const payload = {
    action: 'updateCoupon',
    ...couponData,
  };

  const response = await fetch(apiUrl.trim(), {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });

  return await response.json();
}

/**
 * গুগল শিট থেকে কুপন মুছে ফেলার API কল (action: 'deleteCoupon')
 * @param {string} apiUrl - Apps Script Web App URL
 * @param {string} couponId - কুপন আইডি
 * @param {string} couponCode - কুপন কোড
 */
export async function postDeleteCoupon(apiUrl, couponId, couponCode) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: কুপন লোকাল ডাটাবেস থেকে মুছে ফেলা হয়েছে।',
    };
  }

  const payload = {
    action: 'deleteCoupon',
    couponId: couponId,
    couponCode: couponCode,
  };

  const response = await fetch(apiUrl.trim(), {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });

  return await response.json();
}

/**
 * ============================================================================
 * ব্যবহারকারী ও স্টাফ অ্যাকাউন্ট API মেথডসমূহ
 * ============================================================================
 */

/**
 * গুগল শিট থেকে সকল ব্যবহারকারী তালিকা আনার API কল (action: 'getUsers')
 * @param {string} apiUrl - Apps Script Web App URL
 */
export async function fetchUsers(apiUrl) {
  if (!apiUrl || !apiUrl.trim()) return [];

  const endpoint = `${apiUrl.trim()}${apiUrl.includes('?') ? '&' : '?'}action=getUsers`;
  const response = await fetch(endpoint, {
    method: 'GET',
    redirect: 'follow',
  });

  if (!response.ok) {
    throw new Error(`সার্ভার এরর: ${response.status}`);
  }

  const result = await response.json();
  if (result.success && Array.isArray(result.data)) {
    return result.data;
  }
  return [];
}

/**
 * গুগল শিটে নতুন ব্যবহারকারী তৈরি (এডমিন কর্তৃক রোল নির্বাচন সহ) API কল (action: 'addUser')
 * @param {string} apiUrl - Apps Script Web App URL
 * @param {Object} userData - ব্যবহারকারীর তথ্য
 */
export async function postAddUser(apiUrl, userData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: ব্যবহারকারী লোকাল স্টোরেজে তৈরি হয়েছে।',
      data: userData,
    };
  }

  const payload = {
    action: 'addUser',
    ...userData,
  };

  const response = await fetch(apiUrl.trim(), {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });

  return await response.json();
}

/**
 * সাধারণ গ্রাহক সাইনআপ API কল (action: 'registerUser')
 * @param {string} apiUrl - Apps Script Web App URL
 * @param {Object} userData - রেজিস্ট্রেশন ফর্ম ডাটা
 */
export async function postRegisterUser(apiUrl, userData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: অ্যাকাউন্ট শুধুমাত্র লোকাল ব্রাউজারে সংরক্ষিত হয়েছে।',
      data: { ...userData, Role: 'Customer' },
    };
  }

  const payload = {
    action: 'registerUser',
    ...userData,
  };

  const response = await fetch(apiUrl.trim(), {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });

  return await response.json();
}

/**
 * ব্যবহারকারীর প্রোফাইল ও ভূমিকা আপডেট API কল (action: 'updateUser')
 * @param {string} apiUrl - Apps Script Web App URL
 * @param {Object} userData - ব্যবহারকারীর আপডেট তথ্য
 */
export async function postUpdateUser(apiUrl, userData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: তথ্য লোকাল স্টোরেজে আপডেট হয়েছে।',
      data: userData,
    };
  }

  const payload = {
    action: 'updateUser',
    ...userData,
  };

  const response = await fetch(apiUrl.trim(), {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });

  return await response.json();
}

/**
 * ব্যবহারকারী মুছে ফেলার API কল (action: 'deleteUser')
 * @param {string} apiUrl - Apps Script Web App URL
 * @param {string} userId - ইউজার আইডি
 * @param {string} [phone] - ফোন নম্বর
 * @param {string} [email] - ইমেইল
 */
export async function postDeleteUser(apiUrl, userId, phone = '', email = '') {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: ব্যবহারকারী লোকাল স্টোরেজ থেকে মুছে ফেলা হয়েছে।',
    };
  }

  const payload = {
    action: 'deleteUser',
    userId,
    phone,
    email,
  };

  const response = await fetch(apiUrl.trim(), {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });

  return await response.json();
}

/**
 * ব্যবহারকারী লাইভ লগইন ভেরিফিকেশন API কল (action: 'loginUser')
 * @param {string} apiUrl - Apps Script Web App URL
 * @param {Object} credentials - { identifier, pin, role }
 */
export async function postLoginUser(apiUrl, credentials) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: false,
      message: 'API URL কনফিগার করা নেই।',
    };
  }

  const payload = {
    action: 'loginUser',
    ...credentials,
  };

  const response = await fetch(apiUrl.trim(), {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });

  return await response.json();
}

/**
 * ব্যবহারকারীর প্রোফাইল ছবি গুগল ড্রাইভে আপলোড API কল (action: 'uploadUserAvatar')
 * @param {string} apiUrl - Apps Script Web App URL
 * @param {Object} uploadData - { userId, userName, imageBase64, imageMimeType, avatarUrl }
 */
export async function postUploadUserAvatar(apiUrl, uploadData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: ছবি লোকাল প্রিভিউ হিসেবে সংরক্ষিত হয়েছে।',
      url: uploadData.avatarUrl || uploadData.imageBase64 || '',
      avatarUrl: uploadData.avatarUrl || uploadData.imageBase64 || '',
    };
  }

  const payload = {
    action: 'uploadUserAvatar',
    ...uploadData,
  };

  const response = await fetch(apiUrl.trim(), {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });

  return await response.json();
}

/**
 * নতুন অর্ডার তৈরি করার API কল (action: 'createOrder')
 * @param {string} apiUrl - Apps Script Web App URL
 * @param {Object} orderData - অর্ডারের বিস্তারিত তথ্য
 */
export async function postCreateOrder(apiUrl, orderData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: অর্ডার সফলভাবে লোকাল স্টোরেজে তৈরি হয়েছে।',
      data: orderData,
    };
  }

  const payload = {
    action: 'createOrder',
    ...orderData,
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    const result = await response.json();
    if (result && result.success) invalidateApiCache();
    return result;
  } catch (err) {
    return {
      success: false,
      offline: true,
      message: `${getFriendlyErrorMessage(err, 'নেটওয়ার্ক সংযোগ বিচ্ছিন্ন')}: অর্ডার লোকাল স্টোরেজে সংরক্ষিত হয়েছে।`,
      data: orderData,
    };
  }
}

/**
 * অর্ডারের স্ট্যাটাস বা ট্র্যাকিং কোড আপডেট করার API কল (action: 'updateOrderStatus')
 * @param {string} apiUrl - Apps Script Web App URL
 * @param {Object} updateData - { orderId, status, trackingId, courierName, notes }
 */
export async function postUpdateOrderStatus(apiUrl, updateData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: অর্ডারের স্ট্যাটাস লোকাল স্টোরেজে আপডেট হয়েছে।',
    };
  }

  const payload = {
    action: 'updateOrderStatus',
    ...updateData,
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    const result = await response.json();
    if (result && result.success) invalidateApiCache();
    return result;
  } catch (err) {
    return {
      success: false,
      offline: true,
      message: `${getFriendlyErrorMessage(err, 'নেটওয়ার্ক সংযোগ বিচ্ছিন্ন')}: স্ট্যাটাস লোকালভাবে আপডেট হয়েছে।`,
    };
  }
}

/**
 * একাধিক অর্ডারের স্ট্যাটাস বাল্ক আপডেট করার API কল (action: 'bulkUpdateOrderStatus')
 */
export async function postBulkUpdateOrderStatus(apiUrl, payloadData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: বাল্ক স্ট্যাটাস লোকালভাবে আপডেট হয়েছে।',
    };
  }

  const payload = {
    action: 'bulkUpdateOrderStatus',
    ...payloadData,
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    return await response.json();
  } catch (err) {
    return {
      success: false,
      message: getFriendlyErrorMessage(err, 'নেটওয়ার্ক সংযোগ ব্যর্থ।'),
    };
  }
}

/**
 * Steadfast Courier API-তে এক ক্লিকে বাল্ক পার্সেল বুকিং (action: 'steadfastBulkDispatch')
 */
export async function postSteadfastBulkDispatch(apiUrl, payloadData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: false,
      message: 'গুগল শিট API URL পাওয়া যায়নি। Settings চেক করুন।',
    };
  }

  const payload = {
    action: 'steadfastBulkDispatch',
    ...payloadData,
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    return await response.json();
  } catch (err) {
    return {
      success: false,
      message: getFriendlyErrorMessage(err, 'Steadfast সার্ভার সংযোগ ব্যর্থ।'),
    };
  }
}

/**
 * Steadfast লাইভ ডেলিভারি ট্র্যাকিং স্ট্যাটাস চেক (action: 'steadfastCheckStatus')
 */
export async function postSteadfastCheckStatus(apiUrl, payloadData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: false,
      message: 'গুগল শিট API URL পাওয়া যায়নি।',
    };
  }

  const payload = {
    action: 'steadfastCheckStatus',
    ...payloadData,
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    return await response.json();
  } catch (err) {
    return {
      success: false,
      message: getFriendlyErrorMessage(err, 'ট্র্যাকিং তথ্য আনতে সমস্যা।'),
    };
  }
}

/**
 * কাস্টমারকে স্বয়ংক্রিয় SMS নোটিফিকেশন প্রেরণ (action: 'sendSmsNotification')
 */
export async function postSendSmsNotification(apiUrl, payloadData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: false,
      message: 'গুগল শিট API URL পাওয়া যায়নি।',
    };
  }

  const payload = {
    action: 'sendSmsNotification',
    ...payloadData,
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    return await response.json();
  } catch (err) {
    return {
      success: false,
      message: getFriendlyErrorMessage(err, 'SMS পাঠাতে সমস্যা হয়েছে।'),
    };
  }
}

/**
 * ============================================================================
 * Phase 2: কাস্টমার বকেয়া পরিশোধ (Due Collection) ও ক্রেডিট লিমিট API
 * ============================================================================
 */

/**
 * কাস্টমারের বকেয়া পরিশোধ রেকর্ড করা (action: 'recordCustomerPayment')
 */
export async function postRecordCustomerPayment(apiUrl, paymentData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: false,
      message: 'গুগল শিট API URL পাওয়া যায়নি।',
    };
  }

  const payload = {
    action: 'recordCustomerPayment',
    ...paymentData,
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    return await response.json();
  } catch (err) {
    return {
      success: false,
      message: getFriendlyErrorMessage(err, 'বকেয়া পরিশোধ সার্ভারে পাঠাতে সমস্যা হয়েছে।'),
    };
  }
}

/**
 * কাস্টমারের ক্রেডিট লিমিট আপডেট করা (action: 'updateCustomerCreditLimit')
 */
export async function postUpdateCustomerCreditLimit(apiUrl, customerId, creditLimit, customerPhone = '') {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: false,
      message: 'গুগল শিট API URL পাওয়া যায়নি।',
    };
  }

  const payload = {
    action: 'updateCustomerCreditLimit',
    customerId: customerId,
    customerPhone: customerPhone,
    creditLimit: creditLimit,
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    return await response.json();
  } catch (err) {
    return {
      success: false,
      message: getFriendlyErrorMessage(err, 'ক্রেডিট লিমিট আপডেট করতে সমস্যা হয়েছে।'),
    };
  }
}

/**
 * কাস্টমারের ম্যানুয়াল বাকি / পূর্বের জের (OpeningDue) অথবা সমন্বয়/মওকুফ (Adjustment) যোগ করা (action: 'addCustomerDue')
 */
export async function postAddCustomerDue(apiUrl, dueData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: false,
      message: 'গুগল শিট API URL পাওয়া যায়নি।',
    };
  }

  const payload = {
    action: 'addCustomerDue',
    ...dueData,
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    return await response.json();
  } catch (err) {
    return {
      success: false,
      message: getFriendlyErrorMessage(err, 'বকেয়া এন্ট্রি সার্ভারে পাঠাতে সমস্যা হয়েছে।'),
    };
  }
}

/**
 * ============================================================================
 * Phase 3: ডিজিটাল স্টোরফ্রন্ট, লয়ালটি ও ড্রপ-অফ কার্ট রিকভারি API
 * ============================================================================
 */

/**
 * ড্রপ-অফ বা অসম্পূর্ণ কার্ট সার্ভারে সংরক্ষণ করা (action: 'saveAbandonedCart')
 */
export async function postSaveAbandonedCart(apiUrl, cartData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'লোকাল মোড: কার্ট ব্রাউজারে সংরক্ষিত হয়েছে।',
    };
  }

  const payload = {
    action: 'saveAbandonedCart',
    ...cartData,
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    return await response.json();
  } catch (err) {
    return {
      success: false,
      message: getFriendlyErrorMessage(err, 'কার্ট ডাটাবেসে সেভ করতে সমস্যা।'),
    };
  }
}

/**
 * অসম্পূর্ণ কার্টের স্ট্যাটাস আপডেট করা (action: 'updateAbandonedCartStatus')
 */
export async function postUpdateAbandonedCartStatus(apiUrl, cartId, status = 'Contacted', notes = '') {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'লোকাল মোড: কার্ট স্ট্যাটাস আপডেট হয়েছে।',
    };
  }

  const payload = {
    action: 'updateAbandonedCartStatus',
    cartId: cartId,
    status: status,
    notes: notes,
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    return await response.json();
  } catch (err) {
    return {
      success: false,
      message: getFriendlyErrorMessage(err, 'কার্ট স্ট্যাটাস আপডেট করতে সমস্যা।'),
    };
  }
}

/**
 * গ্রাহকের লয়ালটি পয়েন্ট আপডেট করা (action: 'updateCustomerLoyalty')
 */
export async function postUpdateCustomerLoyalty(apiUrl, { customerId, phone, pointsDelta, isRedeem = false, notes = '' }) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'লোকাল মোড: লয়ালটি পয়েন্ট আপডেট হয়েছে।',
    };
  }

  const payload = {
    action: 'updateCustomerLoyalty',
    customerId: customerId,
    phone: phone,
    pointsDelta: pointsDelta,
    isRedeem: isRedeem,
    notes: notes,
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    return await response.json();
  } catch (err) {
    return {
      success: false,
      message: getFriendlyErrorMessage(err, 'লয়ালটি পয়েন্ট আপডেট করতে সমস্যা।'),
    };
  }
}

/**
 * ============================================================================
 * Phase 4: সাপ্লায়ার ও পারচেজ অর্ডার API কলসমূহ
 * ============================================================================
 */

/**
 * গুগল শিটে সাপ্লায়ার তথ্য সংরক্ষণ বা আপডেট (action: 'saveSupplier')
 */
export async function postSaveSupplier(apiUrl, supplierData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: সাপ্লায়ার তথ্য লোকাল স্টোরেজে সেভ হয়েছে।',
    };
  }

  const payload = {
    action: 'saveSupplier',
    ...supplierData,
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    return await response.json();
  } catch (err) {
    return {
      success: false,
      message: getFriendlyErrorMessage(err, 'সাপ্লায়ার সিঙ্ক ব্যর্থ।'),
    };
  }
}

/**
 * গুগল শিট থেকে সাপ্লায়ার মুছে ফেলা (action: 'deleteSupplier')
 */
export async function postDeleteSupplier(apiUrl, supplierId) {
  if (!apiUrl || !apiUrl.trim()) {
    return { success: true, offline: true };
  }

  const payload = {
    action: 'deleteSupplier',
    supplierId: supplierId,
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    return await response.json();
  } catch (err) {
    return {
      success: false,
      message: getFriendlyErrorMessage(err, 'সাপ্লায়ার মুছতে সমস্যা।'),
    };
  }
}

/**
 * নতুন পারচেজ অর্ডার (PO) তৈরি করা (action: 'createPurchaseOrder')
 */
export async function postCreatePurchaseOrder(apiUrl, poData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: পারচেজ অর্ডার লোকাল ক্যাশে তৈরি হয়েছে।',
    };
  }

  const payload = {
    action: 'createPurchaseOrder',
    ...poData,
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    return await response.json();
  } catch (err) {
    return {
      success: false,
      message: getFriendlyErrorMessage(err, 'পারচেজ অর্ডার তৈরি ব্যর্থ।'),
    };
  }
}

/**
 * পারচেজ অর্ডার স্ট্যাটাস আপডেট ও স্টক রিসিভ (action: 'updatePOStatus')
 */
export async function postUpdatePOStatus(apiUrl, { poId, status, receivedBy = 'Admin' }) {
  if (!apiUrl || !apiUrl.trim()) {
    return { success: true, offline: true };
  }

  const payload = {
    action: 'updatePOStatus',
    poId: poId,
    status: status,
    receivedBy: receivedBy,
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    return await response.json();
  } catch (err) {
    return {
      success: false,
      message: getFriendlyErrorMessage(err, 'PO স্ট্যাটাস আপডেট ব্যর্থ।'),
    };
  }
}

/**
 * সাপ্লায়ারের বকেয়া পাওনা পরিশোধ রেকর্ড (action: 'recordSupplierPayment')
 */
export async function postRecordSupplierPayment(apiUrl, paymentData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: সাপ্লায়ার পেমেন্ট রেকর্ড হয়েছে।',
    };
  }

  const payload = {
    action: 'recordSupplierPayment',
    ...paymentData,
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    return await response.json();
  } catch (err) {
    return {
      success: false,
      message: getFriendlyErrorMessage(err, 'সাপ্লায়ার পেমেন্ট সিঙ্ক ব্যর্থ।'),
    };
  }
}

/**
 * ============================================================================
 * Phase 5: দৈনন্দিন খরচের খাতা API মেথডসমূহ
 * ============================================================================
 */

/**
 * খরচের ভাউচার ক্লাউড ডাটাবেসে সংরক্ষণ (action: 'saveExpense')
 */
export async function postSaveExpense(apiUrl, expenseData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: খরচ লোকাল স্টোরেজে সংরক্ষিত হয়েছে।',
    };
  }

  const payload = {
    action: 'saveExpense',
    ...expenseData,
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    return await response.json();
  } catch (err) {
    return {
      success: false,
      message: getFriendlyErrorMessage(err, 'খরচ সিঙ্ক ব্যর্থ।'),
    };
  }
}

/**
 * খরচের ভাউচার ক্লাউড ডাটাবেস থেকে মুছে ফেলা (action: 'deleteExpense')
 */
export async function postDeleteExpense(apiUrl, expenseId) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: খরচ লোকাল স্টোরেজ থেকে মুছে ফেলা হয়েছে।',
    };
  }

  const payload = {
    action: 'deleteExpense',
    expenseId: expenseId,
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    return await response.json();
  } catch (err) {
    return {
      success: false,
      message: getFriendlyErrorMessage(err, 'খরচ ডিলিট ব্যর্থ।'),
    };
  }
}

/**
 * দৈনিক বিক্রির খাতা এন্ট্রি ক্লাউড ডাটাবেসে সংরক্ষণ (action: 'saveDailySale')
 */
export async function postSaveDailySale(apiUrl, saleData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: দৈনিক বিক্রি লোকাল স্টোরেজে সংরক্ষিত হয়েছে।',
    };
  }

  const payload = {
    action: 'saveDailySale',
    ...saleData,
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    const result = await response.json();
    if (result && result.success) {
      invalidateApiCache();
    }
    return result;
  } catch (err) {
    return {
      success: false,
      message: getFriendlyErrorMessage(err, 'দৈনিক বিক্রি সিঙ্ক ব্যর্থ।'),
    };
  }
}

/**
 * দৈনিক বিক্রির খাতা এন্ট্রি ক্লাউড ডাটাবেস থেকে মুছে ফেলা (action: 'deleteDailySale')
 */
export async function postDeleteDailySale(apiUrl, dailySaleId) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: দৈনিক বিক্রি লোকাল স্টোরেজ থেকে মুছে ফেলা হয়েছে।',
    };
  }

  const payload = {
    action: 'deleteDailySale',
    dailySaleId: dailySaleId,
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    const result = await response.json();
    if (result && result.success) {
      invalidateApiCache();
    }
    return result;
  } catch (err) {
    return {
      success: false,
      message: getFriendlyErrorMessage(err, 'দৈনিক বিক্রি ডিলিট ব্যর্থ।'),
    };
  }
}

/**
 * ============================================================================
 * Phase 5: ক্যাশ রেজিস্টার ও ইওডি API মেথডসমূহ
 * ============================================================================
 */

/**
 * সকালের ক্যাশ রেজিস্টার সেশন ওপেন (action: 'openCashRegister')
 */
export async function postOpenCashRegister(apiUrl, sessionData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: ক্যাশ রেজিস্টার খোলা হয়েছে।',
    };
  }

  const payload = {
    action: 'openCashRegister',
    ...sessionData,
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    return await response.json();
  } catch (err) {
    return {
      success: false,
      message: getFriendlyErrorMessage(err, 'ক্যাশ রেজিস্টার ওপেন ব্যর্থ।'),
    };
  }
}

/**
 * দিন শেষে ক্যাশ রেজিস্টার ক্লোজ ও EOD রিপোর্ট (action: 'closeCashRegister')
 */
export async function postCloseCashRegister(apiUrl, closingData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: ক্যাশ রেজিস্টার ক্লোজ করা হয়েছে।',
    };
  }

  const payload = {
    action: 'closeCashRegister',
    ...closingData,
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    return await response.json();
  } catch (err) {
    return {
      success: false,
      message: getFriendlyErrorMessage(err, 'ক্যাশ রেজিস্টার ক্লোজ ব্যর্থ।'),
    };
  }
}

/**
 * ============================================================================
 * Phase 5: অডিট লগ API মেথডসমূহ
 * ============================================================================
 */

/**
 * সিকিউরিটি ও সিস্টেম অডিট লগ ক্লাউডে প্রেরণ (action: 'logAuditEvent')
 */
export async function postLogAuditEvent(apiUrl, logData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
    };
  }

  const payload = {
    action: 'logAuditEvent',
    ...logData,
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    return await response.json();
  } catch (err) {
    return {
      success: false,
      message: getFriendlyErrorMessage(err, 'অডিট লগ সিঙ্ক ব্যর্থ।'),
    };
  }
}

/**
 * ============================================================================
 * Phase 7: পণ্য বিক্রয় রিটার্ন ও রিফান্ড API মেথডসমূহ
 * ============================================================================
 */

/**
 * বিক্রয় রিটার্ন তৈরি এবং ইনভেন্টরি রিস্টক (action: 'createSalesReturn')
 */
export async function postCreateSalesReturn(apiUrl, returnData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: রিটার্ন রেকর্ড শুধুমাত্র লোকাল স্টোরেজে সেভ হয়েছে।',
    };
  }

  const payload = {
    action: 'createSalesReturn',
    ...returnData,
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    return await response.json();
  } catch (err) {
    return {
      success: false,
      message: getFriendlyErrorMessage(err, 'রিটার্ন সিঙ্ক ব্যর্থ।'),
    };
  }
}

/**
 * স্টোর ক্রেডিট ভাউচার রিডিম / ব্যবহার করা (action: 'redeemStoreCredit')
 */
export async function postRedeemStoreCredit(apiUrl, { creditNoteCode, cashier = 'Cashier' }) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: স্টোর ক্রেডিট রিডিম হয়েছে।',
    };
  }

  const payload = {
    action: 'redeemStoreCredit',
    creditNoteCode,
    cashier,
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    return await response.json();
  } catch (err) {
    return {
      success: false,
      message: getFriendlyErrorMessage(err, 'স্টোর ক্রেডিট রিডিম ব্যর্থ।'),
    };
  }
}

/**
 * ============================================================================
 * Phase 7: গোডাউন ও দোকান স্টক ট্রান্সফার চালান API মেথডসমূহ
 * ============================================================================
 */

/**
 * স্টক ট্রান্সফার চালান তৈরি (action: 'createStockTransfer')
 */
export async function postCreateStockTransfer(apiUrl, transferData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: চালান শুধুমাত্র লোকাল স্টোরেজে সংরক্ষিত হয়েছে।',
    };
  }

  const payload = {
    action: 'createStockTransfer',
    ...transferData,
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    return await response.json();
  } catch (err) {
    return {
      success: false,
      message: getFriendlyErrorMessage(err, 'চালান সিঙ্ক ব্যর্থ।'),
    };
  }
}

/**
 * স্টক ট্রান্সফার চালান স্ট্যাটাস আপডেট (action: 'updateStockTransferStatus')
 */
export async function postUpdateStockTransferStatus(apiUrl, { transferId, status, receivedBy = 'Manager' }) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: চালানের স্ট্যাটাস আপডেট হয়েছে।',
    };
  }

  const payload = {
    action: 'updateStockTransferStatus',
    transferId,
    status,
    receivedBy,
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    return await response.json();
  } catch (err) {
    return {
      success: false,
      message: getFriendlyErrorMessage(err, 'চালান স্ট্যাটাস আপডেট ব্যর্থ।'),
    };
  }
}

/**
 * স্টক ট্রান্সফার চালান ডাটাবেস থেকে মুছে ফেলা (action: 'deleteStockTransfer')
 */
export async function postDeleteStockTransfer(apiUrl, { transferId, deletedBy = 'Admin' }) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: চালান লোকাল স্টোরেজ থেকে মুছে ফেলা হয়েছে।',
    };
  }

  const payload = {
    action: 'deleteStockTransfer',
    transferId,
    deletedBy,
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    return await response.json();
  } catch (err) {
    return {
      success: false,
      message: getFriendlyErrorMessage(err, 'চালান মুছে ফেলা ব্যর্থ।'),
    };
  }
}

/**
 * ============================================================================
 * Phase 8: টার্গেটেড বাল্ক এসএমএস রি-অ্যাক্টিভেশন ক্যাম্পেইন API (action: 'sendBulkTargetedSms')
 * ============================================================================
 */
export async function postSendBulkTargetedSms(apiUrl, campaignPayload) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: এসএমএস ক্যাম্পেইন স্থানীয়ভাবে সম্পন্ন হিসেবে সংরক্ষিত হয়েছে।',
    };
  }

  const payload = {
    action: 'sendBulkTargetedSms',
    ...campaignPayload,
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    return await response.json();
  } catch (err) {
    return {
      success: false,
      message: getFriendlyErrorMessage(err, 'বাল্ক এসএমএস ক্যাম্পেইন প্রেরণ ব্যর্থ।'),
    };
  }
}

/**
 * ============================================================================
 * ডিজিটাল হাজিরা খাতা API মেথডসমূহ (Staff Attendance APIs)
 * ============================================================================
 */

/**
 * গুগল শিট থেকে স্টাফ হাজিরা তালিকা ফেচ করা (action: 'getAttendance')
 * @param {string} apiUrl - Apps Script Web App URL
 * @param {string} [date] - নির্দিষ্ট তারিখ (YYYY-MM-DD)
 */
export async function fetchAttendance(apiUrl, date = '') {
  if (!apiUrl || !apiUrl.trim()) return [];

  const queryDate = date ? `&date=${encodeURIComponent(date.trim())}` : '';
  const endpoint = `${apiUrl.trim()}${apiUrl.includes('?') ? '&' : '?'}action=getAttendance${queryDate}`;
  try {
    const response = await fetch(endpoint, {
      method: 'GET',
      redirect: 'follow',
    });

    if (!response.ok) return [];
    const result = await response.json();
    return result.success && Array.isArray(result.data) ? result.data : [];
  } catch (e) {
    console.warn('Attendance fetch error:', e);
    return [];
  }
}

/**
 * স্টাফ ক্লক-ইন API কল (action: 'clockInStaff')
 * @param {string} apiUrl - Apps Script Web App URL
 * @param {Object} clockInData - { userId, userName, date, clockIn, notes }
 */
export async function postClockInStaff(apiUrl, clockInData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: হাজিরা স্থানীয় ব্রাউজারে সংরক্ষিত হয়েছে।',
      data: clockInData,
    };
  }

  const payload = {
    action: 'clockInStaff',
    ...clockInData,
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    return await response.json();
  } catch (err) {
    return {
      success: false,
      message: getFriendlyErrorMessage(err, 'ক্লক-ইন ব্যর্থ।'),
    };
  }
}

/**
 * স্টাফ ক্লক-আউট API কল (action: 'clockOutStaff')
 * @param {string} apiUrl - Apps Script Web App URL
 * @param {Object} clockOutData - { userId, date, clockOut, notes }
 */
export async function postClockOutStaff(apiUrl, clockOutData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: প্রস্থান সময় স্থানীয় ব্রাউজারে সংরক্ষিত হয়েছে।',
      data: clockOutData,
    };
  }

  const payload = {
    action: 'clockOutStaff',
    ...clockOutData,
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    return await response.json();
  } catch (err) {
    return {
      success: false,
      message: getFriendlyErrorMessage(err, 'ক্লক-আউট ব্যর্থ।'),
    };
  }
}

/**
 * বাল্ক ক্লক-ইন API কল (action: 'bulkClockInStaff')
 * @param {string} apiUrl - Apps Script Web App URL
 * @param {Array} staffList - অন-ডিউটি স্টাফ তালিকা
 * @param {string} [date] - তারিখ
 */
export async function postBulkClockInStaff(apiUrl, staffList, date = '') {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: বাল্ক হাজিরা স্থানীয়ভাবে সংরক্ষিত হয়েছে।',
    };
  }

  const payload = {
    action: 'bulkClockInStaff',
    staff: staffList,
    date: date || new Date().toISOString().split('T')[0],
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    return await response.json();
  } catch (err) {
    return {
      success: false,
      message: getFriendlyErrorMessage(err, 'বাল্ক ক্লক-ইন ব্যর্থ।'),
    };
  }
}

/**
 * স্টাফ শিফট হাজিরা সমন্বয়/আপডেট API কল (action: 'adjustAttendance')
 * @param {string} apiUrl - Apps Script Web App URL
 * @param {Object} adjustmentData - { attendanceId, userId, userName, date, clockIn, clockOut, duration, status, notes }
 */
export async function postAdjustAttendance(apiUrl, adjustmentData) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: হাজিরা স্থানীয়ভাবে আপডেট হয়েছে।',
      data: adjustmentData,
    };
  }

  const payload = {
    action: 'adjustAttendance',
    ...adjustmentData,
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    return await response.json();
  } catch (err) {
    return {
      success: false,
      message: getFriendlyErrorMessage(err, 'হাজিরা সমন্বয় ব্যর্থ।'),
    };
  }
}

/**
 * মাসিক বা সাময়িক P&L ব্যালেন্স শিট ক্লাউডে সংরক্ষণ API কল (action: 'saveMonthlyPnL')
 * @param {string} apiUrl - Apps Script Web App URL
 * @param {Object} reportPayload - P&L রিপোর্ট ডাটা
 */
export async function postSaveMonthlyPnL(apiUrl, reportPayload) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: true,
      offline: true,
      message: 'অফলাইন মোড: P&L ব্যালেন্স শিট স্থানীয় ডিভাইসে সংরক্ষিত হয়েছে।',
      data: reportPayload,
    };
  }

  const payload = {
    action: 'saveMonthlyPnL',
    ...reportPayload,
  };

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    return await response.json();
  } catch (err) {
    return {
      success: false,
      message: getFriendlyErrorMessage(err, 'P&L ক্লাউড সংরক্ষণ ব্যর্থ।'),
    };
  }
}

/**
 * সংরক্ষিত P&L রিপোর্ট তালিকা আনা API কল (action: 'getMonthlyPnL')
 * @param {string} apiUrl - Apps Script Web App URL
 */
export async function fetchMonthlyPnL(apiUrl) {
  if (!apiUrl || !apiUrl.trim()) {
    return { success: false, data: [] };
  }

  try {
    const url = new URL(apiUrl.trim());
    url.searchParams.append('action', 'getMonthlyPnL');
    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
      redirect: 'follow',
    });

    const result = await response.json();
    return result;
  } catch (err) {
    return {
      success: false,
      message: getFriendlyErrorMessage(err, 'P&L রিপোর্ট লোড ব্যর্থ।'),
      data: [],
    };
  }
}

/**
 * ডাইনামিক অ্যাকশন পোস্ট করার শেয়ার্ড হেল্পার
 */
export async function postGasAction(apiUrl, action, data = {}) {
  if (!apiUrl || !apiUrl.trim()) {
    return {
      success: false,
      offline: true,
      message: 'অফলাইন মোড: API URL কনফিগার করা নেই।',
    };
  }

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, ...data }),
      redirect: 'follow',
    });
    const result = await response.json();
    if (result && result.success) {
      invalidateApiCache();
    }
    return result;
  } catch (err) {
    return {
      success: false,
      offline: true,
      message: getFriendlyErrorMessage(err, 'নেটওয়ার্ক সংযোগ ব্যর্থ হয়েছে।'),
    };
  }
}

export const postAddBankAccount = (apiUrl, accountData) =>
  postGasAction(apiUrl, 'addBankAccount', accountData);

export const postUpdateBankAccount = (apiUrl, accountId, updateData) =>
  postGasAction(apiUrl, 'updateBankAccount', { accountId, ...updateData });

export const postDeleteBankAccount = (apiUrl, accountId, options = {}) =>
  postGasAction(apiUrl, 'deleteBankAccount', { accountId, ...options });

export const postSaveBankTransaction = (apiUrl, txData) =>
  postGasAction(apiUrl, 'saveBankTransaction', txData);

export const postDeleteBankTransaction = (apiUrl, transactionId, options = {}) =>
  postGasAction(apiUrl, 'deleteBankTransaction', { transactionId, ...options });

export const postDeleteOrder = (apiUrl, orderId) =>
  postGasAction(apiUrl, 'deleteOrder', { orderId });

export const postSaveTailoringOrder = (apiUrl, orderData) =>
  postGasAction(apiUrl, 'saveTailoringOrder', orderData);

export const postDeleteTailoringOrder = (apiUrl, orderId) =>
  postGasAction(apiUrl, 'deleteTailoringOrder', { orderId });

export const postSaveTailorMaster = (apiUrl, masterData) =>
  postGasAction(apiUrl, 'saveTailorMaster', masterData);

export const postSaveFabricWastage = (apiUrl, wastageData) =>
  postGasAction(apiUrl, 'saveFabricWastage', wastageData);

export const postDeleteFabricWastage = (apiUrl, wastageId) =>
  postGasAction(apiUrl, 'deleteFabricWastage', { wastageId });

export const postSaveRecurringBills = (apiUrl, bills, replaceAll = false) =>
  postGasAction(apiUrl, 'saveRecurringBills', { bills, replaceAll });

export const postDeleteRecurringBill = (apiUrl, billId) =>
  postGasAction(apiUrl, 'deleteRecurringBill', { billId });

export const postSaveExpenseBudgets = (apiUrl, budgets) =>
  postGasAction(apiUrl, 'saveExpenseBudgets', { budgets });

export const postSaveCustomExpenseCategory = (apiUrl, categoryData) =>
  postGasAction(apiUrl, 'saveCustomExpenseCategory', categoryData);

export const postDeleteCustomExpenseCategory = (apiUrl, categoryId) =>
  postGasAction(apiUrl, 'deleteCustomExpenseCategory', { categoryId });

export const postSaveCampaign = (apiUrl, campaignData) =>
  postGasAction(apiUrl, 'saveCampaign', campaignData);

export const postSetupInitialAdmin = (apiUrl, adminData) =>
  postGasAction(apiUrl, 'setupInitialAdmin', adminData);


