/**
 * ============================================================================
 * baselineData.js - প্রারম্ভিক সিস্টেম কাঠামো (Zero Dummy Business Data)
 * ============================================================================
 * কোনো ডামি পণ্য, ডামি ইউজার বা হার্ডকোডেড দোকান প্রোফাইল ছাড়াই
 * পরিচ্ছন্ন সিস্টেম কনফিগারেশন ও স্ট্যান্ডার্ড পরিমাপক একক সরবরাহ করে।
 */

export const BASELINE_SETTINGS = {
  SettingID: 'SETTING-1',
  StoreName: '',
  LogoUrl: '',
  CurrencySymbol: '৳',
  TaxRatePercent: 0,
  Address: '',
  Phone: '',
  Email: '',
  ReceiptFooter: '',
  apiUrl: ''
};

export const BASELINE_PRODUCTS = [];
export const BASELINE_CATEGORIES = [];

export const BASELINE_UNITS = [
  {
    UnitID: 'UNIT-101',
    UnitName: 'Piece (পিস)',
    ShortName: 'Pcs',
    Description: 'একক পিস পণ্য',
    Status: 'Active',
    CreatedAt: '2026-10-12T05:13:45.603Z'
  },
  {
    UnitID: 'UNIT-102',
    UnitName: 'Packet (প্যাকেট)',
    ShortName: 'Packet',
    Description: 'প্যাকেটজাত পণ্য',
    Status: 'Active',
    CreatedAt: '2026-10-12T05:13:45.603Z'
  },
  {
    UnitID: 'UNIT-103',
    UnitName: 'Kilogram (কেজি)',
    ShortName: 'Kg',
    Description: 'ওজন পরিমাপক কেজি',
    Status: 'Active',
    CreatedAt: '2026-10-12T05:13:45.603Z'
  },
  {
    UnitID: 'UNIT-104',
    UnitName: 'Gram (গ্রাম)',
    ShortName: 'gm',
    Description: 'ক্ষুদ্র ওজন একক',
    Status: 'Active',
    CreatedAt: '2026-10-12T05:13:45.603Z'
  },
  {
    UnitID: 'UNIT-105',
    UnitName: 'Litre (লিটার)',
    ShortName: 'Ltr',
    Description: 'তরল পরিমাপক লিটার',
    Status: 'Active',
    CreatedAt: '2026-10-12T05:13:45.603Z'
  },
  {
    UnitID: 'UNIT-106',
    UnitName: 'Millilitre (মিলি)',
    ShortName: 'ml',
    Description: 'ক্ষুদ্র তরল একক',
    Status: 'Active',
    CreatedAt: '2026-10-12T05:13:45.603Z'
  },
  {
    UnitID: 'UNIT-107',
    UnitName: 'Box (বক্স/কার্টন)',
    ShortName: 'Box',
    Description: 'কার্টন বা বক্স',
    Status: 'Active',
    CreatedAt: '2026-10-12T05:13:45.603Z'
  },
  {
    UnitID: 'UNIT-108',
    UnitName: 'Bottle (বোতল)',
    ShortName: 'Bottle',
    Description: 'বোতলজাত পণ্য',
    Status: 'Active',
    CreatedAt: '2026-10-12T05:13:45.603Z'
  },
  {
    UnitID: 'UNIT-109',
    UnitName: 'Dozen (ডজন)',
    ShortName: 'Dozen',
    Description: '১২ পিস বা ডজন',
    Status: 'Active',
    CreatedAt: '2026-10-12T05:13:45.603Z'
  },
  {
    UnitID: 'UNIT-110',
    UnitName: 'Pair (জোড়া)',
    ShortName: 'Pair',
    Description: 'জোড়া আইটেম',
    Status: 'Active',
    CreatedAt: '2026-10-12T05:13:45.603Z'
  },
  {
    UnitID: 'UNIT-111',
    UnitName: 'Meter (মিটার)',
    ShortName: 'Meter',
    Description: 'দৈর্ঘ্য বা কাপড়',
    Status: 'Active',
    CreatedAt: '2026-10-12T05:13:45.603Z'
  },
  {
    UnitID: 'UNIT-112',
    UnitName: 'Roll (রোল)',
    ShortName: 'Roll',
    Description: 'রোল বা ফিতা জাতীয়',
    Status: 'Active',
    CreatedAt: '2026-10-12T05:13:45.603Z'
  },
  {
    UnitID: 'UNIT-113',
    UnitName: 'থান (Than / Bolt)',
    ShortName: 'থান',
    Description: 'কাপড়ের সম্পূর্ণ থান',
    Status: 'Active',
    CreatedAt: '2026-10-23T00:00:00.000Z'
  },
  {
    UnitID: 'UNIT-114',
    UnitName: 'গজ (Yard)',
    ShortName: 'গজ',
    Description: 'কাপড় পরিমাপক গজ',
    Status: 'Active',
    CreatedAt: '2026-10-23T00:00:00.000Z'
  }
];

export const BASELINE_USERS = [];
export const BASELINE_CUSTOMERS = [];
export const BASELINE_COUPONS = [];
export const BASELINE_SALES = [];
