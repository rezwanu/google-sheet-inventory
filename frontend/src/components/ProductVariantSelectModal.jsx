import React, { useState, useMemo, useEffect } from 'react';
import { isFabricUnit, isFabricProduct, calculateTotalYards, formatFabricQuantity, parseGojGira } from '../utils/fabricUtils';
import {
  X,
  Layers,
  Check,
  ShoppingCart,
  Barcode,
  Plus,
  Minus,
  AlertCircle
} from 'lucide-react';

// রঙের বাংলা/ইংরেজি নাম থেকে হেক্স কালার কোড
const getColorHex = (colorName = '') => {
  if (!colorName) return null;
  const c = String(colorName).trim().toLowerCase();
  const map = {
    'লাল': '#EF4444', 'red': '#EF4444',
    'নীল': '#2563EB', 'blue': '#2563EB',
    'কালো': '#0F172A', 'black': '#0F172A',
    'সাদা': '#F8FAFC', 'white': '#F8FAFC',
    'সবুজ': '#10B981', 'green': '#10B981',
    'হলুদ': '#EAB308', 'yellow': '#EAB308',
    'গোলাপি': '#EC4899', 'pink': '#EC4899', 'গোলাপী': '#EC4899',
    'মেরুন': '#881337', 'maroon': '#881337',
    'অফ-হোয়াইট': '#FEF3C7', 'off-white': '#FEF3C7', 'offwhite': '#FEF3C7',
    'বেগুনি': '#8B5CF6', 'purple': '#8B5CF6',
    'কমলা': '#F97316', 'orange': '#F97316',
    'আকাশি': '#0284C7', 'sky': '#0284C7', 'আকাশী': '#0284C7',
    'ছাই': '#64748B', 'grey': '#64748B', 'gray': '#64748B',
    'বাদামি': '#78350F', 'brown': '#78350F', 'বাদামী': '#78350F',
    'গোল্ডেন': '#D97706', 'golden': '#D97706',
    'সিলভার': '#94A3B8', 'silver': '#94A3B8',
    'পেস্ট': '#0D9488', 'paste': '#0D9488',
    'ম্যাজেন্টা': '#C026D3', 'magenta': '#C026D3',
    'জলপাই': '#65A30D', 'olive': '#65A30D',
    'নেভি ব্লু': '#1E3A8A', 'navy': '#1E3A8A', 'navy blue': '#1E3A8A',
    'টিয়া': '#84CC16', 'lime': '#84CC16',
    'খয়েরি': '#78350F', 'খয়েরী': '#78350F'
  };
  return map[c] || '#6366F1';
};

// ভ্যারিয়েন্ট অবজেক্ট থেকে রং এর নাম বের করার হেল্পার
const extractVariantColor = (v) => {
  if (!v) return null;
  if (v.Color) return v.Color;
  if (v.Attributes) {
    if (v.Attributes.Color) return v.Attributes.Color;
    if (v.Attributes.color) return v.Attributes.color;
    if (v.Attributes['রং']) return v.Attributes['রং'];
    if (v.Attributes.Colour) return v.Attributes.Colour;
  }
  return null;
};

// ভ্যারিয়েন্ট এট্রিবিউট লেবেল সুন্দর করে উপস্থাপন
const formatVariantLabel = (v) => {
  if (v.VariantName && v.VariantName.trim()) {
    return v.VariantName;
  }
  if (!v.Attributes || typeof v.Attributes !== 'object') {
    return v.VariantID || '';
  }
  const entries = Object.entries(v.Attributes);
  if (entries.length === 0) return v.VariantID || '';

  return entries
    .map(([key, val]) => {
      const kLower = key.toLowerCase();
      let label = key;
      if (kLower === 'color') label = 'রং';
      else if (kLower === 'size') label = 'সাইজ';
      else if (kLower === 'weight') label = 'ওজন';
      return `${label}: ${val}`;
    })
    .join(' | ');
};

// স্টক পরিমাণ সুন্দর করে উপস্থাপন (গজ কাপড়ের ক্ষেত্রে গজ-গিরা ও থান ব্রেকডাউন)
const formatVariantStockText = (vStock, isFabric, yardsPerThan, unit = 'পিস') => {
  if (vStock <= 0) return 'স্টক শেষ';
  if (!isFabric) {
    return `${vStock} ${unit || 'পিস'} মজুদ`;
  }

  if (yardsPerThan && yardsPerThan > 0) {
    const fullThans = Math.floor(vStock / yardsPerThan);
    const cutYards = Math.round((vStock % yardsPerThan) * 10000) / 10000;
    const cutText = formatFabricQuantity(cutYards, 'গজ', false);

    if (fullThans > 0 && cutYards > 0) {
      return `${fullThans} থান + ${cutText} (${vStock} গজ) মজুদ`;
    }
    if (fullThans > 0 && cutYards === 0) {
      return `${fullThans} থান (${vStock} গজ) মজুদ`;
    }
  }

  return `${formatFabricQuantity(vStock, 'গজ', true)} মজুদ`;
};

export default function ProductVariantSelectModal({
  isOpen,
  onClose,
  product,
  currencySymbol = '৳',
  onAddToCart,
  cartItems = [],
  priceMode = 'retail',
}) {
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [fabricGoj, setFabricGoj] = useState(1);
  const [fabricGira, setFabricGira] = useState(0);

  const isFabric = isFabricProduct(product);
  const yardsPerThan = isFabric ? (Number(product?.YardsPerThan || product?.yardsPerThan || 0) || 20) : 0;
  const effectiveQuantity = isFabric ? calculateTotalYards(fabricGoj, fabricGira) : quantity;

  // ভ্যারিয়েন্ট তালিকা নিরাপদ এক্সট্র্যাক্ট
  const variants = useMemo(() => {
    if (!product || !product.Variants || !Array.isArray(product.Variants)) {
      return [];
    }
    return product.Variants;
  }, [product]);

  // ডিফল্ট সিলেক্টেড ভ্যারিয়েন্ট সেট করা
  useEffect(() => {
    if (variants.length > 0) {
      // প্রথম যে ভ্যারিয়েন্টের স্টক আছে সেটা নির্বাচন করুন, নতুবা প্রথম ভ্যারিয়েন্ট
      const inStockVariant = variants.find((v) => Number(v.StockQuantity || 0) > 0);
      const chosen = inStockVariant || variants[0];
      setSelectedVariantId(chosen.VariantID);
      setQuantity(1);
      if (isFabric) {
        const initialStock = Number(chosen?.StockQuantity || 0);
        if (initialStock > 0 && initialStock < 1) {
          const { goj, gira } = parseGojGira(initialStock);
          setFabricGoj(goj);
          setFabricGira(gira);
        } else {
          setFabricGoj(1);
          setFabricGira(0);
        }
      } else {
        setFabricGoj(1);
        setFabricGira(0);
      }
    }
  }, [variants, isOpen, isFabric]);

  const currentVariant = variants.find((v) => v.VariantID === selectedVariantId) || variants[0];
  const variantStock = currentVariant ? Number(currentVariant.StockQuantity || 0) : 0;
  const variantRetailPrice = currentVariant ? Number(currentVariant.SellingPrice || product?.SellingPrice || 0) : Number(product?.SellingPrice || 0);
  const variantWholesalePrice = currentVariant
    ? Number(currentVariant.WholesalePrice !== undefined ? currentVariant.WholesalePrice : (currentVariant.wholesalePrice || product?.WholesalePrice || 0))
    : Number(product?.WholesalePrice || 0);
  const variantPrice =
    priceMode === 'wholesale' && variantWholesalePrice > 0 ? variantWholesalePrice : variantRetailPrice;

  // কার্টে অলরেডি এই ভ্যারিয়েন্ট কয়টি আছে (সবসময় রেন্ডার হুক হিসেবে কল হবে)
  const alreadyInCartQty = useMemo(() => {
    if (!currentVariant || !product) return 0;
    const match = (cartItems || []).find((ci) => {
      const vid = ci.variantId || ci.VariantID || (ci.cartItemId ? ci.cartItemId.split('__')[1] : null);
      const pid = ci.productId || ci.ProductID || (ci.cartItemId ? ci.cartItemId.split('__')[0] : null);
      return vid === currentVariant.VariantID && pid === product.ProductID;
    });
    return match ? Number(match.quantity || 0) : 0;
  }, [cartItems, currentVariant, product]);

  const maxSelectable = Math.max(0, variantStock - alreadyInCartQty);

  // ভ্যারিয়েন্ট ক্লিক হ্যান্ডলার (স্টক সীমা অনুযায়ী কোয়ান্টিটি স্বয়ংক্রিয় সমন্বিত)
  const handleSelectVariant = (v) => {
    const vStock = Number(v.StockQuantity || 0);
    if (vStock <= 0) return;
    setSelectedVariantId(v.VariantID);

    const inCart = (cartItems || []).find((ci) => {
      const vid = ci.variantId || ci.VariantID || (ci.cartItemId ? ci.cartItemId.split('__')[1] : null);
      const pid = ci.productId || ci.ProductID || (ci.cartItemId ? ci.cartItemId.split('__')[0] : null);
      return vid === v.VariantID && pid === product.ProductID;
    });
    const inCartQty = inCart ? Number(inCart.quantity || 0) : 0;
    const vMax = Math.max(0, vStock - inCartQty);

    if (isFabric) {
      const curTotal = calculateTotalYards(fabricGoj, fabricGira);
      if (curTotal > vMax) {
        if (vMax < 1 && vMax > 0) {
          const { goj, gira } = parseGojGira(vMax);
          setFabricGoj(goj);
          setFabricGira(gira);
        } else {
          const { goj, gira } = parseGojGira(Math.max(0, vMax));
          setFabricGoj(goj);
          setFabricGira(gira);
        }
      }
    } else {
      if (quantity > vMax) {
        setQuantity(Math.max(1, Math.min(vMax, quantity)));
      }
    }
  };

  const handleConfirmAddToCart = () => {
    if (!currentVariant || !product) return;
    if (variantStock <= 0) return;
    if (effectiveQuantity <= 0) return;
    if (effectiveQuantity > maxSelectable) return;

    // বিশেষ প্রোডাক্ট অবজেক্ট তৈরি যা কার্টে ভ্যারিয়েন্টের সব ডেটাসহ যাবে
    const attributesText = currentVariant.Attributes
      ? Object.entries(currentVariant.Attributes).map(([k, v]) => {
          const kLower = k.toLowerCase();
          const label = kLower === 'color' ? 'রং' : (kLower === 'size' ? 'সাইজ' : k);
          return `${label}: ${v}`;
        }).join(', ')
      : (currentVariant.VariantName || '');

    const productWithVariant = {
      ...product,
      SellingPrice: variantRetailPrice,
      retailPrice: variantRetailPrice,
      WholesalePrice: variantWholesalePrice,
      wholesalePrice: variantWholesalePrice,
      CostPrice: Number(currentVariant.CostPrice || product.CostPrice || 0),
      MinSellingPrice: Number(currentVariant.MinSellingPrice !== undefined ? currentVariant.MinSellingPrice : (product.MinSellingPrice !== undefined ? product.MinSellingPrice : (currentVariant.CostPrice || product.CostPrice || 0))),
      StockQuantity: Number(currentVariant.StockQuantity !== undefined ? currentVariant.StockQuantity : product.StockQuantity),
      GodownStock: Number(currentVariant.GodownStock !== undefined ? currentVariant.GodownStock : product.GodownStock),
      Barcode: currentVariant.Barcode || product.Barcode,
      variantId: currentVariant.VariantID,
      variantName: attributesText || currentVariant.VariantID,
      variantAttributes: currentVariant.Attributes || {},
      _selectedVariant: currentVariant,
    };

    if (onAddToCart) {
      onAddToCart(productWithVariant, effectiveQuantity, true);
    }
    onClose();
  };

  // সব হুক ও মেমো কল করার পর সেফ গার্ড রিটার্ন
  if (!isOpen || !product) return null;

  const subTotal = Math.round(variantPrice * effectiveQuantity * 100) / 100;
  const isOverStock = effectiveQuantity > maxSelectable;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-neutral-900/40 animate-in fade-in duration-200">
      <div 
        className="bg-white rounded-lg border border-neutral-200/80 w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200"
        role="dialog"
        aria-modal="true"
      >
        {/* হেডার */}
        <div className="px-6 py-4 border-b border-neutral-200/80 flex items-center justify-between bg-[#FAFAFA]">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-[#0F172A] text-white flex items-center justify-center shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold tracking-tight text-[#111111]">
                ভ্যারিয়েন্ট বাছাই করুন
              </h3>
              <p className="text-xs font-medium text-[#525252]">
                সাইজ, রঙ বা ওজন অনুযায়ী সঠিক ভ্যারিয়েন্ট নির্বাচন করুন
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ভ্যারিয়েন্ট নির্বাচন বন্ধ করুন"
            className="min-h-[44px] sm:min-h-[36px] px-2 rounded-md flex items-center justify-center text-[#737373] hover:text-[#111111] hover:bg-[#F5F5F5] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* পণ্য পরিচিতি কার্ড */}
        <div className="p-4 sm:p-5 border-b border-neutral-200/80 bg-[#FAFAFA] flex items-center space-x-3">
          <div className="w-14 h-14 rounded-lg bg-white border border-neutral-200/80 overflow-hidden shrink-0 flex items-center justify-center">
            {product.ImageUrl ? (
              <img 
                src={product.ImageUrl} 
                alt={product.ProductName}
                className="w-full h-full object-cover"
                onError={(e) => { e.currentTarget.style.display = 'none'; }}
              />
            ) : (
              <Layers className="w-6 h-6 text-[#737373]" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="text-sm font-semibold tracking-tight text-[#111111] truncate">
              {product.ProductName}
            </h4>
            <div className="flex items-center space-x-2 text-xs text-[#525252] mt-0.5 flex-wrap">
              <span>{product.Category || 'সাধারণ'}</span>
              <span>•</span>
              <span className="font-semibold text-[#111111] font-mono tabular-nums">
                ভ্যারিয়েন্ট অপশন: {variants.length}টি
              </span>
              {isFabric && yardsPerThan > 0 && (
                <>
                  <span>•</span>
                  <span className="font-semibold font-mono tabular-nums text-[#B45309] bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                    প্রতি থান: {yardsPerThan} গজ
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* ভ্যারিয়েন্ট সিলেক্টর লিস্ট */}
        <div className="p-4 sm:p-6 max-h-72 overflow-y-auto space-y-2.5 bg-white">
          <label className="block text-xs font-semibold text-[#525252] uppercase tracking-wider mb-2">
            উপলব্ধ ভ্যারিয়েন্টসমূহ (<span className="font-mono tabular-nums">{variants.length}</span>)
          </label>

          {variants.map((v) => {
            const isSelected = v.VariantID === selectedVariantId;
            const vStock = Number(v.StockQuantity || 0);
            const vGStock = Number(v.GodownStock || 0);
            const isOutOfStock = vStock <= 0;
            const vColor = extractVariantColor(v);
            const hexColor = vColor ? getColorHex(vColor) : null;
            const attrText = formatVariantLabel(v);
            const stockDisplayText = formatVariantStockText(vStock, isFabric, yardsPerThan, product?.Unit);

            return (
              <div
                key={v.VariantID}
                onClick={() => handleSelectVariant(v)}
                className={`p-3.5 rounded-lg border transition-colors cursor-pointer flex items-center justify-between ${
                  isSelected
                    ? 'bg-[#F5F5F5] border-[#0F172A] ring-1 ring-[#0F172A]'
                    : isOutOfStock
                    ? 'bg-[#FAFAFA] border-neutral-200/80 opacity-60 cursor-not-allowed'
                    : 'bg-white border-neutral-200/80 hover:border-neutral-300 hover:bg-[#FAFAFA]'
                }`}
              >
                <div className="flex items-center space-x-3 min-w-0">
                  <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                    isSelected
                      ? 'border-[#0F172A] bg-[#0F172A] text-white'
                      : 'border-neutral-300 bg-white'
                  }`}>
                    {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>

                  <div className="flex items-center space-x-2.5 min-w-0">
                    {vColor && (
                      <span
                        className="w-4 h-4 rounded-full border border-black/15 shrink-0 inline-block"
                        style={{ backgroundColor: hexColor }}
                        title={`রং: ${vColor}`}
                      />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-semibold text-[#111111] truncate">
                        {attrText}
                      </div>
                      {v.Barcode && (
                        <div className="text-[10px] text-[#737373] font-mono tabular-nums flex items-center space-x-1 mt-0.5">
                          <Barcode className="w-3 h-3 shrink-0" />
                          <span className="truncate">{v.Barcode}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0 pl-3">
                  {(() => {
                    const vRet = Number(v.SellingPrice || product.SellingPrice || 0);
                    const vWs = Number(v.WholesalePrice !== undefined ? v.WholesalePrice : (v.wholesalePrice || product.WholesalePrice || 0));
                    const shownPrice = priceMode === 'wholesale' && vWs > 0 ? vWs : vRet;
                    return (
                      <div className="text-xs sm:text-sm font-bold font-mono tabular-nums text-[#111111]">
                        {priceMode === 'wholesale' && vWs > 0 && (
                          <span className="text-[9px] font-sans font-semibold text-[#15803D] bg-emerald-50 border border-emerald-200 px-1 py-0.5 rounded mr-1">
                            WS
                          </span>
                        )}
                        {currencySymbol}{shownPrice.toLocaleString('en-IN')}
                        {isFabric && <span className="text-[10px] font-sans font-normal text-[#525252]"> / গজ</span>}
                      </div>
                    );
                  })()}
                  <div className="text-[10px] mt-0.5 font-semibold font-mono tabular-nums">
                    {isOutOfStock ? (
                      <span className="text-[#B91C1C] font-bold">স্টক শেষ</span>
                    ) : (
                      <span className="text-[#15803D] font-bold">{stockDisplayText}</span>
                    )}
                  </div>
                  {vGStock > 0 && (
                    <div className="text-[9px] text-[#737373] font-mono tabular-nums font-medium mt-0.5">
                      গোডাউন: {vGStock} {isFabric ? 'থান' : (product?.Unit || 'টি')}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* কোয়ান্টিটি ও সাবটোটাল ফুটার */}
        <div className="p-4 sm:p-6 border-t border-neutral-200/80 bg-[#FAFAFA] space-y-3.5">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs font-semibold text-[#525252]">
              পরিমাণ {isFabric ? '(গজ ও গিরা)' : '(Quantity)'}:
            </span>
            
            {isFabric ? (
              <div className="flex items-center gap-1.5 p-1 bg-amber-50 border border-amber-200 rounded-lg">
                {/* গজ */}
                <div className="flex items-center bg-white border border-amber-200 rounded-md p-0.5">
                  <button
                    type="button"
                    onClick={() => setFabricGoj((g) => Math.max(0, g - 1))}
                    className="min-h-[44px] sm:min-h-[36px] px-2 flex items-center justify-center rounded-md bg-[#F5F5F5] hover:bg-neutral-200 text-[#111111] cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <input
                    type="number"
                    min="0"
                    value={fabricGoj}
                    onChange={(e) => setFabricGoj(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="min-h-[44px] sm:min-h-[36px] w-10 text-center font-mono tabular-nums font-bold text-xs text-[#111111] bg-transparent focus:outline-none"
                  />
                  <span className="text-[10px] font-bold text-[#B45309] pr-1 select-none">গজ</span>
                  <button
                    type="button"
                    onClick={() => setFabricGoj((g) => g + 1)}
                    className="min-h-[44px] sm:min-h-[36px] px-2 flex items-center justify-center rounded-md bg-[#F5F5F5] hover:bg-neutral-200 text-[#111111] cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>

                <span className="text-xs font-bold text-[#B45309]">+</span>

                {/* গিরা */}
                <div className="flex items-center bg-white border border-amber-200 rounded-md p-0.5">
                  <button
                    type="button"
                    onClick={() => setFabricGira((gi) => Math.max(0, gi - 1))}
                    className="min-h-[44px] sm:min-h-[36px] px-2 flex items-center justify-center rounded-md bg-[#F5F5F5] hover:bg-neutral-200 text-[#111111] cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <input
                    type="number"
                    min="0"
                    max="15"
                    value={fabricGira}
                    onChange={(e) => setFabricGira(Math.max(0, Math.min(15, parseInt(e.target.value, 10) || 0)))}
                    className="min-h-[44px] sm:min-h-[36px] w-8 text-center font-mono tabular-nums font-bold text-xs text-[#111111] bg-transparent focus:outline-none"
                  />
                  <span className="text-[10px] font-bold text-[#B45309] pr-1 select-none">গিরা</span>
                  <button
                    type="button"
                    onClick={() => setFabricGira((gi) => (gi + 1 >= 16 ? 0 : gi + 1))}
                    className="min-h-[44px] sm:min-h-[36px] px-2 flex items-center justify-center rounded-md bg-[#F5F5F5] hover:bg-neutral-200 text-[#111111] cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center space-x-2 bg-white px-1.5 py-1 rounded-md border border-neutral-200/80">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  className="min-h-[44px] sm:min-h-[36px] px-2 rounded-md flex items-center justify-center text-[#525252] hover:bg-[#F5F5F5] disabled:opacity-30 cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="text-sm font-mono tabular-nums font-bold text-[#111111] w-8 text-center">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(maxSelectable, q + 1))}
                  disabled={quantity >= maxSelectable}
                  className="min-h-[44px] sm:min-h-[36px] px-2 rounded-md flex items-center justify-center text-[#525252] hover:bg-[#F5F5F5] disabled:opacity-30 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {isFabric && (
            <div className="flex items-center justify-between text-[11px] font-semibold">
              <span className="text-[#525252]">পরিমাপ বিশ্লেষণ:</span>
              <span className="text-[#B45309] bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200 font-mono tabular-nums">
                নির্বাচিত: {formatFabricQuantity(effectiveQuantity, 'গজ', true)}
              </span>
            </div>
          )}

          {/* স্টক সতর্কতা বা কার্ট ইনফো */}
          {isOverStock ? (
            <div className="flex items-center space-x-1.5 p-2.5 rounded-md bg-red-50 border border-red-200 text-[#B91C1C] text-xs font-semibold font-mono tabular-nums">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>
                মজুদের চেয়ে বেশি পরিমাণ নির্বাচন করা হয়েছে (সর্বোচ্চ: {isFabric ? formatFabricQuantity(maxSelectable, 'গজ') : `${maxSelectable} ${product?.Unit || 'পিস'}`})
              </span>
            </div>
          ) : alreadyInCartQty > 0 ? (
            <div className="text-right text-[11px] font-medium font-mono tabular-nums text-[#525252]">
              (কার্টে ইতিমধ্যে {isFabric ? formatFabricQuantity(alreadyInCartQty, 'গজ') : `${alreadyInCartQty} ${product?.Unit || 'পিস'}`} রয়েছে)
            </div>
          ) : null}

          <div className="flex items-center justify-between text-xs pt-1">
            <span className="text-[#525252] font-medium">সাবটোটাল:</span>
            <span className="text-base font-bold font-mono tabular-nums text-[#111111]">
              {currencySymbol}{subTotal.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
            </span>
          </div>

          {/* অ্যাকশন বাটন */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] sm:min-h-[36px] w-full py-2 rounded-md border border-neutral-200/80 bg-white hover:bg-[#F5F5F5] text-[#525252] hover:text-[#111111] text-xs font-semibold transition-colors cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="button"
              onClick={handleConfirmAddToCart}
              disabled={variantStock <= 0 || maxSelectable <= 0 || effectiveQuantity <= 0 || isOverStock}
              className="min-h-[44px] sm:min-h-[36px] w-full py-2 rounded-md bg-[#0F172A] hover:bg-slate-800 disabled:bg-neutral-300 text-white text-xs font-semibold transition-colors flex items-center justify-center space-x-1.5 cursor-pointer disabled:cursor-not-allowed"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>কার্টে যোগ করুন</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
