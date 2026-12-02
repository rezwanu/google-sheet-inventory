import React, { useState, useMemo, useEffect } from 'react';
import { notifyToast, askConfirm, useUnsavedChangesGuard } from '../utils/uxFeedback';
import { FieldError, ActionMenu } from './ui';
import {
  X,
  Scissors,
  Plus,
  Search,
  Filter,
  Calendar,
  Clock,
  Printer,
  Share2,
  CheckCircle,
  AlertCircle,
  User,
  Phone,
  MapPin,
  ChevronRight,
  Sparkles,
  Shirt,
  DollarSign,
  Layers,
  ArrowRight,
  RotateCcw,
  Trash2,
  Edit3,
  Check,
  Send,
  Eye,
  Tag,
  UserCheck,
  History
} from 'lucide-react';
import { formatBdPhoneForWhatsApp } from '../utils/whatsappUtils';
import { playCashChime, playWarningBeep } from '../utils/soundEffects';

// পোশাকের ধরণ অনুযায়ী প্রিসেট মাপের তালিকা
export const GARMENT_PRESETS = {
  'পাঞ্জাবি': {
    name: 'পাঞ্জাবি (Panjabi)',
    icon: 'Shirt',
    fields: [
      { key: 'length', label: 'ঝুল (Length)', placeholder: '৪০', defaultVal: '40' },
      { key: 'chest', label: 'ছাতি (Chest)', placeholder: '৩৮', defaultVal: '38' },
      { key: 'waist', label: 'কোমর (Waist)', placeholder: '৩৬', defaultVal: '36' },
      { key: 'shoulder', label: 'তিড়া / পুট (Shoulder)', placeholder: '১৭', defaultVal: '17' },
      { key: 'sleeve', label: 'হাতা (Sleeve)', placeholder: '২৪', defaultVal: '24' },
      { key: 'collar', label: 'কলার (Collar)', placeholder: '১৫.৫', defaultVal: '15.5' },
      { key: 'armhole', label: 'মোহড়া (Armhole)', placeholder: '১৮', defaultVal: '18' },
      { key: 'cuff', label: 'কাফ / মোহরী (Cuff)', placeholder: '৯.৫', defaultVal: '9.5' },
      { key: 'flair', label: 'ঘেড় (Flair)', placeholder: '২৬', defaultVal: '26' }
    ],
    defaultCharges: { stitching: 450, accessories: 100 },
    defaultDesign: 'ব্যান্ড কলার, সাইড কাট পকেট, মেটাল বোতাম'
  },
  'শার্ট': {
    name: 'ফরমাল / ক্যাজুয়াল শার্ট (Shirt)',
    icon: 'Shirt',
    fields: [
      { key: 'length', label: 'ঝুল (Length)', placeholder: '২৯', defaultVal: '29' },
      { key: 'chest', label: 'ছাতি (Chest)', placeholder: '৩৯', defaultVal: '39' },
      { key: 'waist', label: 'কোমর (Waist)', placeholder: '৩৬', defaultVal: '36' },
      { key: 'shoulder', label: 'তিড়া / পুট (Shoulder)', placeholder: '১৮', defaultVal: '18' },
      { key: 'sleeve', label: 'হাতা (Sleeve)', placeholder: '২৪', defaultVal: '24' },
      { key: 'collar', label: 'কলার (Collar)', placeholder: '১৫.৫', defaultVal: '15.5' },
      { key: 'armhole', label: 'মোহড়া (Armhole)', placeholder: '১৮.৫', defaultVal: '18.5' },
      { key: 'cuff', label: 'কাফ (Cuff)', placeholder: '৯.৫', defaultVal: '9.5' }
    ],
    defaultCharges: { stitching: 350, accessories: 50 },
    defaultDesign: 'রেগুলার কলার, ১টি বুক পকেট, নরমাল ফিট'
  },
  'প্যান্ট': {
    name: 'ফরমাল / গ্যাবার্ডিন প্যান্ট (Pant)',
    icon: 'Scissors',
    fields: [
      { key: 'length', label: 'ঝুল (Length)', placeholder: '৩৯', defaultVal: '39' },
      { key: 'waist', label: 'কোমর (Waist)', placeholder: '৩২', defaultVal: '32' },
      { key: 'hip', label: 'হিপ / সিট (Seat)', placeholder: '৩৮', defaultVal: '38' },
      { key: 'thigh', label: 'থাই / রান (Thigh)', placeholder: '২৪', defaultVal: '24' },
      { key: 'bottom', label: 'মোহরী / বটম (Bottom)', placeholder: '১৫', defaultVal: '15' },
      { key: 'rise', label: 'হাই (Rise)', placeholder: '১১', defaultVal: '11' }
    ],
    defaultCharges: { stitching: 400, accessories: 80 },
    defaultDesign: 'ক্রস পকেট, বেল্ট লুপ, ১টি ব্যাক পকেট'
  },
  'পায়জামা': {
    name: 'পায়জামা / সালোয়ার (Pajama)',
    icon: 'Scissors',
    fields: [
      { key: 'length', label: 'ঝুল (Length)', placeholder: '৩৮', defaultVal: '38' },
      { key: 'waist', label: 'কোমর (Waist)', placeholder: '৩৮', defaultVal: '38' },
      { key: 'bottom', label: 'মোহরী (Bottom)', placeholder: '১৪', defaultVal: '14' },
      { key: 'rise', label: 'হাই (Rise)', placeholder: '১৫', defaultVal: '15' }
    ],
    defaultCharges: { stitching: 200, accessories: 30 },
    defaultDesign: 'ইলাস্টিক কোমর, নরমাল মোহরী'
  },
  'কামিজ': {
    name: 'থ্রি-পিস কামিজ / কুর্তি (Kameez)',
    icon: 'Shirt',
    fields: [
      { key: 'length', label: 'ঝুল (Length)', placeholder: '৪২', defaultVal: '42' },
      { key: 'chest', label: 'ছাতি (Chest)', placeholder: '৩৬', defaultVal: '36' },
      { key: 'waist', label: 'কোমর (Waist)', placeholder: '৩২', defaultVal: '32' },
      { key: 'hip', label: 'হিপ (Hip)', placeholder: '৩৮', defaultVal: '38' },
      { key: 'shoulder', label: 'পুট (Shoulder)', placeholder: '১৪.৫', defaultVal: '14.5' },
      { key: 'sleeve', label: 'হাতা (Sleeve)', placeholder: '১৯', defaultVal: '19' },
      { key: 'armhole', label: 'মোহড়া (Armhole)', placeholder: '১৬', defaultVal: '16' },
      { key: 'frontNeck', label: 'সামনের গলা', placeholder: '৬', defaultVal: '6' },
      { key: 'backNeck', label: 'পেছনের গলা', placeholder: '৫', defaultVal: '5' },
      { key: 'slit', label: 'ফাড়া (Slit)', placeholder: '২০', defaultVal: '20' }
    ],
    defaultCharges: { stitching: 450, accessories: 50 },
    defaultDesign: 'পান গলা, ফুল হাতা, সাইড ফাড়া'
  },
  'বোরকা': {
    name: 'বোরকা / আবায়া (Burqa / Abaya)',
    icon: 'Shirt',
    fields: [
      { key: 'length', label: 'ঝুল (Length)', placeholder: '৫২', defaultVal: '52' },
      { key: 'chest', label: 'বডি / ছাতি', placeholder: '৪৪', defaultVal: '44' },
      { key: 'sleeve', label: 'হাতা (Sleeve)', placeholder: '২২', defaultVal: '22' },
      { key: 'flair', label: 'ঘেড় (Flair)', placeholder: '৫০', defaultVal: '50' },
      { key: 'armhole', label: 'মোহড়া', placeholder: '১৮', defaultVal: '18' }
    ],
    defaultCharges: { stitching: 550, accessories: 100 },
    defaultDesign: 'সামনে চেইন, ইলাস্টিক হাতা, কুঁচি ওয়ালা ঘেড়'
  },
  'কোটি': {
    name: 'মুজিব কোট / ওয়েস্টকোট (Waistcoat)',
    icon: 'Shirt',
    fields: [
      { key: 'length', label: 'ঝুল (Length)', placeholder: '২৮', defaultVal: '28' },
      { key: 'chest', label: 'ছাতি (Chest)', placeholder: '৩৮', defaultVal: '38' },
      { key: 'waist', label: 'কোমর (Waist)', placeholder: '৩৬', defaultVal: '36' },
      { key: 'shoulder', label: 'পুট (Shoulder)', placeholder: '১৭', defaultVal: '17' }
    ],
    defaultCharges: { stitching: 600, accessories: 150 },
    defaultDesign: 'হাই নেক কলার, মেটাল বোতাম, আস্তরণ যুক্ত'
  },
  'অন্যান্য': {
    name: 'অন্যান্য কাস্টম পোশাক (Custom)',
    icon: 'Scissors',
    fields: [
      { key: 'length', label: 'ঝুল (Length)', placeholder: '', defaultVal: '' },
      { key: 'chest', label: 'ছাতি (Chest)', placeholder: '', defaultVal: '' },
      { key: 'waist', label: 'কোমর (Waist)', placeholder: '', defaultVal: '' },
      { key: 'shoulder', label: 'পুট (Shoulder)', placeholder: '', defaultVal: '' }
    ],
    defaultCharges: { stitching: 300, accessories: 50 },
    defaultDesign: 'গ্রাহকের পছন্দ অনুযায়ী'
  }
};

export const STATUS_MAP = {
  Pending: { label: 'অর্ডার গৃহীত', color: 'bg-amber-50 text-[#B45309] border-amber-200', dot: 'bg-[#B45309]' },
  Cutting: { label: 'কাটিং চলছে', color: 'bg-[#F5F5F5] text-[#111111] border-neutral-300', dot: 'bg-[#0F172A]' },
  Stitching: { label: 'সেলাই চলছে', color: 'bg-slate-100 text-[#0F172A] border-slate-300', dot: 'bg-slate-700' },
  Ready: { label: 'প্রস্তুত (Ready)', color: 'bg-emerald-50 text-[#15803D] border-emerald-200', dot: 'bg-[#15803D]' },
  Delivered: { label: 'ডেলিভারি সম্পন্ন', color: 'bg-[#FAFAFA] text-[#525252] border-neutral-200/80', dot: 'bg-neutral-500' },
  Cancelled: { label: 'বাতিল', color: 'bg-red-50 text-[#B91C1C] border-red-200', dot: 'bg-[#B91C1C]' }
};

export default function TailoringModal({
  isOpen,
  onClose,
  embedded = false,
  tailoringOrders = [],
  tailorMasters = [],
  products = [],
  customers = [],
  bankAccounts = [],
  currencySymbol = '৳',
  activeUser = null,
  storeSettings = {},
  initialPreload = null, // { customerName, customerPhone, fabricItem }
  onSaveOrder,
  onUpdateOrderStatus,
  onCollectDue,
  onDeleteOrder,
  onAddTailorMaster
}) {
  const [activeTab, setActiveTab] = useState('orders'); // 'orders' | 'new' | 'tailors'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('ALL');
  const [selectedGarmentFilter, setSelectedGarmentFilter] = useState('ALL');

  // নতুন অর্ডার ফর্ম স্টেট
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [garmentType, setGarmentType] = useState('পাঞ্জাবি');
  const [quantity, setQuantity] = useState(1);
  const [fabricSource, setFabricSource] = useState('store'); // 'store' | 'customer'
  const [fabricProductId, setFabricProductId] = useState('');
  const [fabricName, setFabricName] = useState('');
  const [fabricLocation, setFabricLocation] = useState('Shop'); // 'Shop' | 'Godown' (GAP 3)
  const [fabricYards, setFabricYards] = useState(2.5);
  const [tailorMaster, setTailorMaster] = useState(tailorMasters[0]?.Name || '');
  const [measurements, setMeasurements] = useState({});
  const [customFields, setCustomFields] = useState([]);
  const [newFieldName, setNewFieldName] = useState('');
  const [designDetails, setDesignDetails] = useState('');
  const [stitchingCharge, setStitchingCharge] = useState(450);
  const [accessoriesCharge, setAccessoriesCharge] = useState(100);
  const [advancePaid, setAdvancePaid] = useState(300);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [deliveryDate, setDeliveryDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 4);
    return d.toISOString().slice(0, 10);
  });
  const [deliveryTime, setDeliveryTime] = useState('18:00');
  const [orderNotes, setOrderNotes] = useState('');
  const [nameError, setNameError] = useState('');

  useUnsavedChangesGuard(
    Boolean((isOpen || embedded) && activeTab === 'new' && (customerName.trim() || customerPhone.trim() || orderNotes.trim()))
  );

  // প্রিন্ট ও ভিউ স্টেট
  const [activeSlipOrder, setActiveSlipOrder] = useState(null);
  const [slipType, setSlipType] = useState('customer'); // 'customer' | 'tailor'

  // বকেয়া আদায় পপআপ স্টেট
  const [dueCollectOrder, setDueCollectOrder] = useState(null);
  const [collectAmount, setCollectAmount] = useState(0);
  const [collectMethod, setCollectMethod] = useState('Cash');
  const [collectBankAccountId, setCollectBankAccountId] = useState('');

  const activeBankAccounts = useMemo(() => {
    const raw = Array.isArray(bankAccounts) ? bankAccounts : [];
    const active = raw.filter((a) => a && a.Status !== 'Inactive');
    return active.length > 0 ? active : raw;
  }, [bankAccounts]);

  const pickDefaultBankAccountId = (method, list) => {
    if (!Array.isArray(list) || list.length === 0) return '';
    const m = String(method || '').toLowerCase();
    const isMfs = m.includes('bkash') || m.includes('nagad') || m.includes('rocket');
    const matched = list.find((a) =>
      isMfs
        ? (a.AccountType === 'MFS Merchant' || String(a.BankName || '').toLowerCase().includes(m))
        : (a.AccountType === 'Current' || a.AccountType === 'Savings')
    ) || list[0];
    return matched?.AccountID || '';
  };

  useEffect(() => {
    if (collectMethod === 'Cash') return;
    const stillValid = activeBankAccounts.some((a) => a.AccountID === collectBankAccountId);
    if (!collectBankAccountId || !stillValid) {
      setCollectBankAccountId(pickDefaultBankAccountId(collectMethod, activeBankAccounts));
    }
  }, [collectMethod, activeBankAccounts, collectBankAccountId]);

  // পোশাক প্রিসেট পরিবর্তন হলে মাপ ও চার্জ অটো-আপডেট করা
  useEffect(() => {
    const preset = GARMENT_PRESETS[garmentType] || GARMENT_PRESETS['পাঞ্জাবি'];
    const initM = {};
    preset.fields.forEach((f) => {
      initM[f.key] = f.defaultVal || '';
    });
    setMeasurements(initM);
    setStitchingCharge(preset.defaultCharges?.stitching || 400);
    setAccessoriesCharge(preset.defaultCharges?.accessories || 50);
    setDesignDetails(preset.defaultDesign || '');
  }, [garmentType]);

  // যদি বাইরে থেকে (যেমন কার্ট থেকে) প্রিলোড ডেটা আসে
  useEffect(() => {
    if (initialPreload) {
      if (initialPreload.customerName) setCustomerName(initialPreload.customerName);
      if (initialPreload.customerPhone) setCustomerPhone(initialPreload.customerPhone);
      if (initialPreload.fabricItem) {
        setFabricSource('store');
        setFabricProductId(initialPreload.fabricItem.id || initialPreload.fabricItem.ProductID || '');
        setFabricName(initialPreload.fabricItem.name || initialPreload.fabricItem.ProductName || '');
        setFabricYards(Number(initialPreload.fabricItem.quantity || 2.5));
        if (initialPreload.fabricItem.location) {
          setFabricLocation(initialPreload.fabricItem.location);
        }
      }
      setActiveTab('new');
    }
  }, [initialPreload]);

  // স্টোরের থান কাপড় তালিকা
  const fabricProducts = useMemo(() => {
    return products.filter((p) => {
      const u = String(p.Unit || p.unit || '').toLowerCase();
      const cat = String(p.Category || p.category || '').toLowerCase();
      return u.includes('গজ') || u.includes('yard') || cat.includes('থান') || cat.includes('কাপড়');
    });
  }, [products]);

  // মোট বিল ও বকেয়া হিসাব
  const totalAmount = useMemo(() => {
    return (Number(stitchingCharge) || 0) + (Number(accessoriesCharge) || 0);
  }, [stitchingCharge, accessoriesCharge]);

  const dueAmount = useMemo(() => {
    return Math.max(0, totalAmount - (Number(advancePaid) || 0));
  }, [totalAmount, advancePaid]);

  // নির্বাচিত কাস্টমারের পূর্ববর্তী অর্ডারের মাপ রিকল করার অপশন
  const handleRecallPreviousMeasurements = () => {
    if (!customerPhone && !customerName) {
      notifyToast('অনুগ্রহ করে প্রথমে গ্রাহকের নাম বা মোবাইল নম্বর দিন।', 'error');
      return;
    }
    const pastOrder = tailoringOrders.find(
      (o) =>
        (customerPhone && o.CustomerPhone === customerPhone) ||
        (customerName && o.CustomerName.toLowerCase() === customerName.toLowerCase())
    );
    if (pastOrder && pastOrder.Measurements) {
      setMeasurements({ ...pastOrder.Measurements });
      if (pastOrder.GarmentType && GARMENT_PRESETS[pastOrder.GarmentType]) {
        setGarmentType(pastOrder.GarmentType);
      }
      playCashChime();
      notifyToast(`পূর্ববর্তী অর্ডার (${pastOrder.OrderID}) থেকে মাপ লোড করা হয়েছে!`, 'success');
    } else {
      notifyToast('এই গ্রাহকের কোনো পূর্ববর্তী সেলাই অর্ডারের রেকর্ড পাওয়া যায়নি।', 'info');
    }
  };

  // নতুন কাস্টম মাপের ফিল্ড যুক্ত করা
  const handleAddCustomField = (e) => {
    e.preventDefault();
    if (!newFieldName.trim()) return;
    const key = `custom_${Date.now()}`;
    setCustomFields((prev) => [...prev, { key, label: newFieldName.trim() }]);
    setMeasurements((prev) => ({ ...prev, [key]: '' }));
    setNewFieldName('');
  };

  // নতুন অর্ডার সেভ করা
  const handleSubmitNewOrder = (e) => {
    e.preventDefault();
    if (!customerName.trim()) {
      setNameError('অনুগ্রহ করে গ্রাহকের নাম দিন!');
      notifyToast('অনুগ্রহ করে গ্রাহকের নাম দিন!', 'error');
      return;
    }
    setNameError('');

    const newOrderPayload = {
      CustomerName: customerName.trim(),
      CustomerPhone: customerPhone.trim(),
      CustomerAddress: customerAddress.trim(),
      GarmentType: garmentType,
      Quantity: Number(quantity) || 1,
      FabricSource: fabricSource,
      FabricLocation: fabricSource === 'store' ? fabricLocation : 'Shop',
      FabricProductID: fabricSource === 'store' ? fabricProductId : '',
      FabricName: fabricSource === 'store' ? (fabricName || 'দোকানের কাপড়') : (fabricName || 'গ্রাহকের কাপড়'),
      FabricYards: Number(fabricYards) || 0,
      TailorMaster: tailorMaster,
      Measurements: measurements,
      DesignDetails: designDetails.trim(),
      StitchingCharge: Number(stitchingCharge) || 0,
      AccessoriesCharge: Number(accessoriesCharge) || 0,
      TotalAmount: totalAmount,
      AdvancePaid: Number(advancePaid) || 0,
      DueAmount: dueAmount,
      PaymentMethod: paymentMethod,
      DeliveryDate: `${deliveryDate}T${deliveryTime}:00.000Z`,
      Notes: orderNotes.trim(),
      Status: 'Pending'
    };

    if (onSaveOrder) {
      const saved = onSaveOrder(newOrderPayload);
      playCashChime();
      // সফল হলে রসিদ প্রিন্ট প্রিভিউ খোলা
      if (saved) {
        setActiveSlipOrder(saved);
        setSlipType('customer');
      }
    }

    // ফর্ম রিসেট
    setActiveTab('orders');
  };

  // স্ট্যাটাস পরবর্তী ধাপে অগ্রসর করা
  const handleAdvanceStatus = (order) => {
    const flow = ['Pending', 'Cutting', 'Stitching', 'Ready', 'Delivered'];
    const curIdx = flow.indexOf(order.Status);
    if (curIdx === -1 || curIdx >= flow.length - 1) return;

    const nextStatus = flow[curIdx + 1];
    if (nextStatus === 'Delivered' && Number(order.DueAmount) > 0) {
      // ডেলিভারি করার সময় বকেয়া থাকলে পপআপ ওপেন
      setDueCollectOrder(order);
      setCollectAmount(order.DueAmount);
      return;
    }

    if (onUpdateOrderStatus) {
      onUpdateOrderStatus(order.OrderID, nextStatus, `স্ট্যাটাস পরিবর্তন করে ${STATUS_MAP[nextStatus]?.label || nextStatus} করা হয়েছে`);
      playCashChime();
    }
  };

  // বকেয়া আদায় সাবমিট
  const handleConfirmDueCollection = (e) => {
    e.preventDefault();
    if (!dueCollectOrder) return;
    const amt = Number(collectAmount) || 0;
    if (amt <= 0) {
      notifyToast('সঠিক টাকার অংক লিখুন!', 'error');
      return;
    }

    if (onCollectDue) {
      onCollectDue(
        dueCollectOrder.OrderID,
        amt,
        collectMethod,
        collectMethod !== 'Cash' ? collectBankAccountId : ''
      );
      playCashChime();
    }
    setDueCollectOrder(null);
  };

  // হোয়াটসঅ্যাপে সেলাই মেমো পাঠানো
  const handleSendWhatsAppMemo = (order) => {
    const rawPhone = order.CustomerPhone || '';
    const phone = formatBdPhoneForWhatsApp(rawPhone);
    if (!phone) {
      notifyToast('গ্রাহকের সঠিক মোবাইল নম্বর দেওয়া নেই!', 'error');
      return;
    }

    const storeName = storeSettings.StoreName || 'Enterprise POS';
    const storePhone = storeSettings.Phone || '';
    const deliveryFormatted = new Date(order.DeliveryDate).toLocaleDateString('bn-BD', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });

    const statusLabel = STATUS_MAP[order.Status]?.label || order.Status;

    const msg = `*${storeName} - টেইলারিং ও সেলাই মেমো* 🧵
━━━━━━━━━━━━━━━━━━━━━━
📋 *অর্ডার নং:* ${order.OrderID} (টোকেন: #${order.TokenNo || '---'})
👤 *গ্রাহক:* ${order.CustomerName}
👔 *পোশাক:* ${order.GarmentType} (${order.Quantity || 1}টি)
✂️ *কারিগর:* ${order.TailorMaster || 'মাস্টার'}
📅 *ডেলিভারি তারিখ:* ${deliveryFormatted}
📍 *বর্তমান অবস্থা:* [ *${statusLabel}* ]
━━━━━━━━━━━━━━━━━━━━━━
💰 *মোট মজুরি:* ${currencySymbol}${order.TotalAmount}
💵 *অগ্রিম জমা:* ${currencySymbol}${order.AdvancePaid}
⚠️ *অবশিষ্ট বকেয়া:* ${currencySymbol}${order.DueAmount}
━━━━━━━━━━━━━━━━━━━━━━
${order.DesignDetails ? `📌 *ডিজাইন:* ${order.DesignDetails}\n` : ''}দোকানের ঠিকানা: ${storeSettings.Address || ''}
যোগাযোগ: ${storePhone}

ধন্যবাদ আমাদের সাথে থাকার জন্য! ❤️`;

    const encoded = encodeURIComponent(msg);
    const url = `https://wa.me/${phone}?text=${encoded}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  // ফিল্টার করা অর্ডার তালিকা
  const filteredOrders = useMemo(() => {
    return tailoringOrders.filter((o) => {
      const q = searchQuery.trim().toLowerCase();
      const matchQ =
        !q ||
        o.OrderID.toLowerCase().includes(q) ||
        (o.TokenNo && o.TokenNo.toLowerCase().includes(q)) ||
        o.CustomerName.toLowerCase().includes(q) ||
        (o.CustomerPhone && o.CustomerPhone.includes(q)) ||
        (o.TailorMaster && o.TailorMaster.toLowerCase().includes(q));

      const matchStatus = selectedStatusFilter === 'ALL' || o.Status === selectedStatusFilter;
      const matchGarment = selectedGarmentFilter === 'ALL' || o.GarmentType === selectedGarmentFilter;

      return matchQ && matchStatus && matchGarment;
    });
  }, [tailoringOrders, searchQuery, selectedStatusFilter, selectedGarmentFilter]);

  // KPI হিসাব
  const kpi = useMemo(() => {
    const totalOrders = tailoringOrders.length;
    const inProgress = tailoringOrders.filter((o) => o.Status === 'Cutting' || o.Status === 'Stitching').length;
    const readyCount = tailoringOrders.filter((o) => o.Status === 'Ready').length;
    const totalDue = tailoringOrders.reduce((acc, o) => acc + (Number(o.DueAmount) || 0), 0);
    return { totalOrders, inProgress, readyCount, totalDue };
  }, [tailoringOrders]);

  if (!isOpen) return null;

  return (
    <div
      className={
        embedded
          ? 'w-full h-full flex flex-col bg-[#FAFAFA]'
          : 'fixed inset-0 z-50 bg-neutral-900/40 flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-200'
      }
      role="dialog"
      aria-modal="true"
    >
      <div
        className={
          embedded
            ? 'w-full h-full flex flex-col bg-white rounded-lg border border-neutral-200/80 overflow-hidden'
            : 'bg-white rounded-lg border border-neutral-200/80 w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden my-auto animate-in zoom-in-95 duration-200'
        }
      >
        {/* ================= ১. হেডার ================= */}
        <div className="bg-[#FAFAFA] text-[#111111] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200/80">
          <div className="flex items-center space-x-3">
            <div className="w-11 h-11 rounded-lg bg-[#0F172A] flex items-center justify-center text-white shrink-0">
              <Scissors className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-[#111111]">
                  টেইলারিং ও সেলাই অর্ডার স্টুডিও
                </h2>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#F5F5F5] text-[#525252] border border-neutral-200/80 uppercase tracking-wider">
                  Phase 2 Special
                </span>
              </div>
              <p className="text-xs text-[#525252] mt-0.5">
                গ্রাহকের নিখুঁত শরীরের মাপজোখ, কারিগর কার্যপত্র ও সেলাই ডেলিভারি ট্র্যাকিং
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {/* ট্যাব নেভিগেশন */}
            <div className="bg-[#F5F5F5] p-1 rounded-lg flex items-center border border-neutral-200/80 text-xs font-semibold gap-1 flex-wrap">
              <button
                type="button"
                onClick={() => setActiveTab('orders')}
                className={`min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-md transition-colors flex items-center space-x-1.5 cursor-pointer ${
                  activeTab === 'orders'
                    ? 'bg-[#0F172A] text-white'
                    : 'text-[#525252] hover:text-[#111111]'
                }`}
              >
                <span>অর্ডার তালিকা ও ট্র্যাকিং</span>
                {tailoringOrders.length > 0 && (
                  <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono tabular-nums ${
                    activeTab === 'orders' ? 'bg-white/20 text-white' : 'bg-white border border-neutral-200/80 text-[#111111]'
                  }`}>
                    {tailoringOrders.length}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('new')}
                className={`min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-md transition-colors flex items-center space-x-1.5 cursor-pointer ${
                  activeTab === 'new'
                    ? 'bg-[#0F172A] text-white'
                    : 'text-[#525252] hover:text-[#111111]'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>নতুন সেলাই অর্ডার</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('tailors')}
                className={`min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-md transition-colors flex items-center space-x-1.5 cursor-pointer ${
                  activeTab === 'tailors'
                    ? 'bg-[#0F172A] text-white'
                    : 'text-[#525252] hover:text-[#111111]'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>কারিগর মাস্টার্স</span>
              </button>
            </div>

            <button
              onClick={onClose}
              className="min-h-[44px] sm:min-h-[36px] px-2 rounded-md bg-white border border-neutral-200/80 text-[#737373] hover:text-[#111111] hover:bg-[#F5F5F5] transition-colors cursor-pointer"
              title="বন্ধ করুন"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ================= ২. মূল কনটেন্ট এরিয়া ================= */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-[#FAFAFA] space-y-5">
          {/* ট্যাব ১: অর্ডার তালিকা ও লাইভ ট্র্যাকিং */}
          {activeTab === 'orders' && (
            <div className="space-y-5">
              {/* KPI স্ট্রিপ */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                <div className="bg-white p-4 rounded-lg border border-neutral-200/80 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-semibold text-[#525252] uppercase tracking-wider">মোট অর্ডার</span>
                    <h3 className="text-xl sm:text-2xl font-semibold tracking-tight font-mono tabular-nums text-[#111111] mt-0.5">{kpi.totalOrders}টি</h3>
                  </div>
                  <div className="w-10 h-10 rounded-md bg-[#F5F5F5] border border-neutral-200/80 text-[#0F172A] flex items-center justify-center">
                    <Scissors className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-white p-4 rounded-lg border border-neutral-200/80 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-semibold text-[#B45309] uppercase tracking-wider">সেলাই / কাটিং চলছে</span>
                    <h3 className="text-xl sm:text-2xl font-semibold tracking-tight font-mono tabular-nums text-[#B45309] mt-0.5">{kpi.inProgress}টি</h3>
                  </div>
                  <div className="w-10 h-10 rounded-md bg-amber-50 border border-amber-200 text-[#B45309] flex items-center justify-center">
                    <Clock className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-white p-4 rounded-lg border border-neutral-200/80 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-semibold text-[#15803D] uppercase tracking-wider">ডেলিভারির জন্য প্রস্তুত</span>
                    <h3 className="text-xl sm:text-2xl font-semibold tracking-tight font-mono tabular-nums text-[#15803D] mt-0.5">{kpi.readyCount}টি</h3>
                  </div>
                  <div className="w-10 h-10 rounded-md bg-emerald-50 border border-emerald-200 text-[#15803D] flex items-center justify-center">
                    <CheckCircle className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-white p-4 rounded-lg border border-neutral-200/80 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-semibold text-[#B91C1C] uppercase tracking-wider">মোট বকেয়া মজুরি</span>
                    <h3 className="text-xl sm:text-2xl font-semibold tracking-tight font-mono tabular-nums text-[#B91C1C] mt-0.5">
                      {currencySymbol}{kpi.totalDue.toLocaleString('en-IN')}
                    </h3>
                  </div>
                  <div className="w-10 h-10 rounded-md bg-red-50 border border-red-200 text-[#B91C1C] flex items-center justify-center">
                    <DollarSign className="w-5 h-5" />
                  </div>
                </div>
              </div>

              {/* ফিল্টার ও সার্চ বার */}
              <div className="bg-white p-3 sm:p-4 rounded-lg border border-neutral-200/80 flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[240px]">
                  <Search className="w-4 h-4 text-[#737373] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="অর্ডার নং, টোকেন, গ্রাহকের নাম, মোবাইল বা কারিগর দিয়ে খুঁজুন..."
                    className="min-h-[44px] sm:min-h-[36px] w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-[#FAFAFA] border border-neutral-200/80 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F172A]/15 focus:border-[#0F172A] font-medium text-[#111111]"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="min-h-[44px] sm:min-h-[36px] px-2 absolute right-2 top-1/2 -translate-y-1/2 text-[#737373] hover:text-[#111111] text-xs cursor-pointer"
                    >
                      মুছুন
                    </button>
                  )}
                </div>

                {/* স্ট্যাটাস ও পোশাক ফিল্টার */}
                <div className="flex items-center space-x-2">
                  <select
                    value={selectedStatusFilter}
                    onChange={(e) => setSelectedStatusFilter(e.target.value)}
                    className="min-h-[44px] sm:min-h-[36px] text-xs bg-[#FAFAFA] border border-neutral-200/80 rounded-md px-3 py-2 font-semibold text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#0F172A]/15 focus:border-[#0F172A]"
                  >
                    <option value="ALL">সকল স্ট্যাটাস</option>
                    <option value="Pending">অর্ডার গৃহীত</option>
                    <option value="Cutting">কাটিং চলছে</option>
                    <option value="Stitching">সেলাই চলছে</option>
                    <option value="Ready">প্রস্তুত (Ready)</option>
                    <option value="Delivered">ডেলিভারি সম্পন্ন</option>
                    <option value="Cancelled">বাতিল</option>
                  </select>

                  <select
                    value={selectedGarmentFilter}
                    onChange={(e) => setSelectedGarmentFilter(e.target.value)}
                    className="min-h-[44px] sm:min-h-[36px] text-xs bg-[#FAFAFA] border border-neutral-200/80 rounded-md px-3 py-2 font-semibold text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#0F172A]/15 focus:border-[#0F172A]"
                  >
                    <option value="ALL">সকল পোশাক</option>
                    {Object.keys(GARMENT_PRESETS).map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* অর্ডার তালিকা কার্ড / টেবিল */}
              {filteredOrders.length === 0 ? (
                <div className="bg-white rounded-lg p-10 text-center border border-neutral-200/80 space-y-3">
                  <div className="w-16 h-16 rounded-lg bg-[#F5F5F5] border border-neutral-200/80 text-[#0F172A] mx-auto flex items-center justify-center">
                    <Scissors className="w-8 h-8" />
                  </div>
                  <h3 className="text-base font-semibold tracking-tight text-[#111111]">কোনো টেইলারিং অর্ডার পাওয়া যায়নি</h3>
                  <p className="text-xs text-[#525252] max-w-md mx-auto">
                    গ্রাহকের নতুন পোশাক সেলাইয়ের জন্য "নতুন সেলাই অর্ডার" বাটনে ক্লিক করে সহজে অর্ডার তৈরি করুন।
                  </p>
                  <button
                    onClick={() => setActiveTab('new')}
                    className="min-h-[44px] sm:min-h-[36px] px-4 py-2 bg-[#0F172A] hover:bg-slate-800 text-white rounded-md text-xs font-semibold transition-colors inline-flex items-center space-x-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>নতুন অর্ডার তৈরি করুন</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredOrders.map((order) => {
                    const st = STATUS_MAP[order.Status] || STATUS_MAP.Pending;
                    const deliveryDt = new Date(order.DeliveryDate);
                    const isDueToday = deliveryDt.toDateString() === new Date().toDateString();
                    const isOverdue = deliveryDt < new Date() && order.Status !== 'Delivered' && order.Status !== 'Cancelled';
                    const isScissorsPreset = GARMENT_PRESETS[order.GarmentType]?.icon === 'Scissors';

                    return (
                      <div
                        key={order.OrderID}
                        className="bg-white rounded-lg border border-neutral-200/80 transition-colors flex flex-col justify-between overflow-hidden group"
                      >
                        {/* টপ বার */}
                        <div className="p-4 border-b border-neutral-200/80 flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center space-x-2">
                              <span className="px-2 py-0.5 rounded-md bg-[#F5F5F5] text-[#111111] font-mono tabular-nums font-bold text-xs border border-neutral-200/80">
                                #{order.TokenNo || '---'}
                              </span>
                              <span className="text-xs font-mono tabular-nums font-semibold text-[#525252]">
                                {order.OrderID}
                              </span>
                            </div>
                            <h4 className="text-sm font-semibold tracking-tight text-[#111111] mt-1 flex items-center space-x-1.5 flex-wrap">
                              <span>{order.CustomerName}</span>
                              {order.CustomerPhone && (
                                <span className="text-[11px] font-mono tabular-nums font-normal text-[#525252]">
                                  ({order.CustomerPhone})
                                </span>
                              )}
                            </h4>
                          </div>

                          <span className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border flex items-center space-x-1.5 shrink-0 ${st.color}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`}></span>
                            <span>{st.label}</span>
                          </span>
                        </div>

                        {/* পোশাক ও মেজারমেন্ট প্রিভিউ */}
                        <div className="p-4 space-y-3 flex-1 text-xs">
                          <div className="bg-[#FAFAFA] rounded-md p-2.5 border border-neutral-200/80 space-y-1">
                            <div className="flex items-center justify-between font-semibold text-[#111111]">
                              <span className="flex items-center space-x-1.5">
                                {isScissorsPreset ? (
                                  <Scissors className="w-3.5 h-3.5 text-[#0F172A]" />
                                ) : (
                                  <Shirt className="w-3.5 h-3.5 text-[#0F172A]" />
                                )}
                                <span>{order.GarmentType}</span>
                              </span>
                              <span className="text-[#111111] font-mono tabular-nums font-bold">{order.Quantity || 1}টি</span>
                            </div>
                            <p className="text-[11px] text-[#525252] font-mono tabular-nums">
                              {order.FabricSource === 'store' ? 'দোকানের কাপড়' : 'গ্রাহকের কাপড়'}: {order.FabricName} ({order.FabricYards || 0} গজ)
                            </p>
                            {order.TailorMaster && (
                              <p className="text-[11px] text-[#525252] font-medium flex items-center space-x-1">
                                <span className="font-semibold text-[#111111]">কারিগর:</span>
                                <span>{order.TailorMaster}</span>
                              </p>
                            )}
                          </div>

                          {/* মাপের সংক্ষিপ্ত বিবরণ */}
                          {order.Measurements && (
                            <div className="grid grid-cols-3 gap-1.5 text-[10px] bg-[#FAFAFA] p-2 rounded-md border border-neutral-200/80">
                              {Object.entries(order.Measurements)
                                .slice(0, 6)
                                .map(([k, v]) => (
                                  <div key={k} className="flex flex-col">
                                    <span className="text-[#737373] font-medium capitalize truncate">
                                      {GARMENT_PRESETS[order.GarmentType]?.fields?.find((f) => f.key === k)?.label?.split(' ')[0] || k}
                                    </span>
                                    <span className="font-mono tabular-nums font-bold text-[#111111]">{v || '-'}″</span>
                                  </div>
                                ))}
                            </div>
                          )}

                          {/* ডেলিভারি তারিখ */}
                          <div className="flex items-center justify-between text-[11px] pt-1">
                            <span className="text-[#525252] flex items-center space-x-1">
                              <Calendar className="w-3.5 h-3.5 text-[#737373]" />
                              <span>ডেলিভারি:</span>
                            </span>
                            <span
                              className={`font-mono tabular-nums font-bold ${
                                isOverdue
                                  ? 'text-[#B91C1C]'
                                  : isDueToday
                                  ? 'text-[#B45309]'
                                  : 'text-[#111111]'
                              }`}
                            >
                              {deliveryDt.toLocaleDateString('bn-BD', { day: 'numeric', month: 'short' })}
                              {isOverdue && ' (দেরি!)'}
                              {isDueToday && ' (আজই)'}
                            </span>
                          </div>

                          {/* ফাইন্যান্সিয়ালস (মজুরি ও বকেয়া) */}
                          <div className="bg-[#0F172A] text-white rounded-md p-2.5 flex items-center justify-between">
                            <div>
                              <span className="text-[10px] text-neutral-400 block">মোট মজুরি</span>
                              <span className="font-mono tabular-nums font-bold text-sm">{currencySymbol}{order.TotalAmount}</span>
                            </div>
                            <div className="text-right">
                              <span className="text-[10px] text-neutral-400 block">অবশিষ্ট বকেয়া</span>
                              <span className={`font-mono tabular-nums font-bold text-sm ${Number(order.DueAmount) > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                                {currencySymbol}{order.DueAmount}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* অ্যাকশন বাটনসমূহ */}
                        <div className="p-3 bg-[#FAFAFA] border-t border-neutral-200/80 flex flex-wrap items-center justify-between gap-1.5">
                          {/* স্ট্যাটাস অ্যাডভান্স বাটন */}
                          {order.Status !== 'Delivered' && order.Status !== 'Cancelled' ? (
                            <button
                              onClick={() => handleAdvanceStatus(order)}
                              className="min-h-[44px] sm:min-h-[36px] px-3 py-1.5 bg-[#0F172A] hover:bg-slate-800 text-white rounded-md text-xs font-semibold transition-colors flex items-center space-x-1 cursor-pointer"
                              title="পরবর্তী ধাপে অগ্রসর করুন"
                            >
                              <span>
                                {order.Status === 'Pending' && 'কাটিং শুরু'}
                                {order.Status === 'Cutting' && 'সেলাই শুরু'}
                                {order.Status === 'Stitching' && 'রেডি করুন'}
                                {order.Status === 'Ready' && 'ডেলিভারি দিন'}
                              </span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <span className="text-[11px] font-semibold text-[#525252] px-2.5 py-1 bg-[#F5F5F5] border border-neutral-200/80 rounded-md">
                              সম্পন্ন
                            </span>
                          )}

                          <div className="flex items-center space-x-1">
                            {/* হোয়াটসঅ্যাপ মেমো */}
                            <button
                              onClick={() => handleSendWhatsAppMemo(order)}
                              className="min-h-[44px] sm:min-h-[36px] px-2 bg-emerald-50 hover:bg-emerald-100 text-[#15803D] border border-emerald-200 rounded-md transition-colors cursor-pointer"
                              title="হোয়াটসঅ্যাপে মেমো পাঠান"
                            >
                              <Share2 className="w-3.5 h-3.5" />
                            </button>

                            {/* বকেয়া আদায় বাটন */}
                            {Number(order.DueAmount) > 0 && (
                              <button
                                onClick={() => {
                                  setDueCollectOrder(order);
                                  setCollectAmount(order.DueAmount);
                                }}
                                className="min-h-[44px] sm:min-h-[36px] px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-[#B45309] border border-amber-200 rounded-md text-[10px] font-semibold transition-colors cursor-pointer"
                                title="বকেয়া আদায় করুন"
                              >
                                আদায়
                              </button>
                            )}

                            <ActionMenu
                              label="অর্ডার অ্যাকশন"
                              items={[
                                {
                                  id: 'customer-slip',
                                  label: 'গ্রাহক কপি প্রিন্ট',
                                  icon: Printer,
                                  onClick: () => {
                                    setActiveSlipOrder(order);
                                    setSlipType('customer');
                                  },
                                },
                                {
                                  id: 'tailor-slip',
                                  label: 'কারিগর কাটিং স্লিপ',
                                  icon: Scissors,
                                  onClick: () => {
                                    setActiveSlipOrder(order);
                                    setSlipType('tailor');
                                  },
                                },
                                {
                                  id: 'delete-order',
                                  label: 'মুছে ফেলুন',
                                  icon: Trash2,
                                  destructive: true,
                                  hidden: !onDeleteOrder,
                                  onClick: async () => {
                                    const confirmed = await askConfirm({
                                      title: 'সেলাই অর্ডার মুছে ফেলুন',
                                      message: `আপনি কি নিশ্চিত যে "${order.OrderID}" অর্ডারটি মুছে ফেলতে চান?`,
                                      confirmLabel: 'মুছে ফেলুন',
                                      isDestructive: true,
                                    });
                                    if (confirmed) {
                                      onDeleteOrder(order.OrderID);
                                    }
                                  },
                                },
                              ]}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ট্যাব ২: নতুন সেলাই অর্ডার ফরম */}
          {activeTab === 'new' && (
            <form onSubmit={handleSubmitNewOrder} className="space-y-6">
              {/* স্টেপ ১: গ্রাহক তথ্য */}
              <div className="bg-white p-5 rounded-lg border border-neutral-200/80 space-y-4">
                <div className="flex items-center justify-between border-b border-neutral-200/80 pb-3">
                  <div className="flex items-center space-x-2">
                    <span className="w-6 h-6 rounded-full bg-[#0F172A] text-white text-xs font-mono tabular-nums font-bold flex items-center justify-center">
                      ১
                    </span>
                    <h3 className="text-sm font-semibold tracking-tight text-[#111111]">গ্রাহকের তথ্য ও পূর্বের মাপ</h3>
                  </div>

                  <button
                    type="button"
                    onClick={handleRecallPreviousMeasurements}
                    className="min-h-[44px] sm:min-h-[36px] px-3 py-1 bg-[#F5F5F5] hover:bg-neutral-200 text-[#111111] border border-neutral-200/80 rounded-md text-xs font-semibold transition-colors flex items-center space-x-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#0F172A]" />
                    <span>পূর্ববর্তী মাপ রিকল করুন</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div>
                    <label htmlFor="tailor-cust-name" className="block text-[#111111] font-semibold mb-1">গ্রাহকের নাম *</label>
                    <input
                      id="tailor-cust-name"
                      type="text"
                      required
                      aria-invalid={Boolean(nameError)}
                      aria-describedby={nameError ? 'tailor-name-err' : undefined}
                      value={customerName}
                      onChange={(e) => {
                        setCustomerName(e.target.value);
                        if (nameError) setNameError('');
                      }}
                      placeholder="যেমন: মো: রফিকুল ইসলাম"
                      className={`min-h-[44px] sm:min-h-[36px] w-full px-3 py-2 bg-[#FAFAFA] border rounded-md focus:ring-2 focus:outline-none font-medium text-[#111111] ${
                        nameError ? 'border-[#B91C1C] focus:border-[#B91C1C] focus:ring-[#B91C1C]/20' : 'border-neutral-200/80 focus:ring-[#0F172A]/15 focus:border-[#0F172A]'
                      }`}
                    />
                    <FieldError id="tailor-name-err" message={nameError} />
                  </div>

                  <div>
                    <label className="block text-[#111111] font-semibold mb-1">মোবাইল নম্বর (হোয়াটসঅ্যাপ) *</label>
                    <input
                      type="text"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className="min-h-[44px] sm:min-h-[36px] w-full px-3 py-2 bg-[#FAFAFA] border border-neutral-200/80 rounded-md focus:ring-2 focus:ring-[#0F172A]/15 focus:border-[#0F172A] focus:outline-none font-mono tabular-nums font-medium text-[#111111]"
                    />
                  </div>

                  <div>
                    <label className="block text-[#111111] font-semibold mb-1">ঠিকানা / এলাকা</label>
                    <input
                      type="text"
                      value={customerAddress}
                      onChange={(e) => setCustomerAddress(e.target.value)}
                      placeholder="যেমন: বসিলা, মোহাম্মদপুর"
                      className="min-h-[44px] sm:min-h-[36px] w-full px-3 py-2 bg-[#FAFAFA] border border-neutral-200/80 rounded-md focus:ring-2 focus:ring-[#0F172A]/15 focus:border-[#0F172A] focus:outline-none font-medium text-[#111111]"
                    />
                  </div>
                </div>
              </div>

              {/* স্টেপ ২: পোশাক নির্বাচন ও পরিমাপক চার্ট */}
              <div className="bg-white p-5 rounded-lg border border-neutral-200/80 space-y-4">
                <div className="flex items-center space-x-2 border-b border-neutral-200/80 pb-3">
                  <span className="w-6 h-6 rounded-full bg-[#0F172A] text-white text-xs font-mono tabular-nums font-bold flex items-center justify-center">
                    ২
                  </span>
                  <h3 className="text-sm font-semibold tracking-tight text-[#111111]">পোশাকের ধরণ ও শরীরের নিখুঁত মাপ (ইঞ্চি)</h3>
                </div>

                {/* পোশাকের কুইক পিল বাটনসমূহ */}
                <div className="flex flex-wrap gap-2">
                  {Object.entries(GARMENT_PRESETS).map(([key, data]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setGarmentType(key)}
                      className={`min-h-[44px] sm:min-h-[36px] px-3.5 py-2 rounded-md text-xs font-semibold transition-colors flex items-center space-x-1.5 cursor-pointer border ${
                        garmentType === key
                          ? 'bg-[#0F172A] text-white border-[#0F172A]'
                          : 'bg-[#F5F5F5] hover:bg-neutral-200 text-[#111111] border-neutral-200/80'
                      }`}
                    >
                      {data.icon === 'Scissors' ? (
                        <Scissors className="w-3.5 h-3.5" />
                      ) : (
                        <Shirt className="w-3.5 h-3.5" />
                      )}
                      <span>{data.name.split(' ')[0]}</span>
                    </button>
                  ))}
                </div>

                {/* মাপ ইনপুট গ্রিড */}
                <div className="bg-[#FAFAFA] p-4 rounded-lg border border-neutral-200/80">
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3 text-xs">
                    {(GARMENT_PRESETS[garmentType]?.fields || []).map((f) => (
                      <div key={f.key}>
                        <label className="block text-[#111111] font-semibold mb-1 truncate" title={f.label}>
                          {f.label}
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            value={measurements[f.key] || ''}
                            onChange={(e) =>
                              setMeasurements((prev) => ({ ...prev, [f.key]: e.target.value }))
                            }
                            placeholder={f.placeholder}
                            className="min-h-[44px] sm:min-h-[36px] w-full px-3 py-2 pr-6 bg-white border border-neutral-200/80 rounded-md focus:ring-2 focus:ring-[#0F172A]/15 focus:border-[#0F172A] focus:outline-none font-mono tabular-nums font-bold text-[#111111]"
                          />
                          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-[#737373] font-bold">
                            ″
                          </span>
                        </div>
                      </div>
                    ))}

                    {/* কাস্টম যোগ করা ফিল্ডসমূহ */}
                    {customFields.map((cf) => (
                      <div key={cf.key}>
                        <label className="block text-[#0F172A] font-semibold mb-1 truncate">
                          {cf.label}
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            value={measurements[cf.key] || ''}
                            onChange={(e) =>
                              setMeasurements((prev) => ({ ...prev, [cf.key]: e.target.value }))
                            }
                            className="min-h-[44px] sm:min-h-[36px] w-full px-3 py-2 pr-6 bg-white border border-neutral-300 rounded-md focus:ring-2 focus:ring-[#0F172A]/15 focus:border-[#0F172A] focus:outline-none font-mono tabular-nums font-bold text-[#111111]"
                          />
                          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-[#737373] font-bold">
                            ″
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* নতুন কাস্টম মাপ যোগ করার ইনপুট */}
                  <div className="mt-4 pt-3 border-t border-neutral-200/80 flex items-center space-x-2">
                    <input
                      type="text"
                      value={newFieldName}
                      onChange={(e) => setNewFieldName(e.target.value)}
                      placeholder="+ অতিরিক্ত মাপের নাম (যেমন: কাফ হাইট, পকেট সাইজ)..."
                      className="min-h-[44px] sm:min-h-[36px] text-xs px-3 py-1.5 bg-white border border-neutral-200/80 rounded-md focus:ring-2 focus:ring-[#0F172A]/15 focus:border-[#0F172A] focus:outline-none flex-1 max-w-sm text-[#111111]"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomField}
                      className="min-h-[44px] sm:min-h-[36px] px-3 py-1.5 bg-[#F5F5F5] hover:bg-neutral-200 text-[#111111] border border-neutral-200/80 rounded-md text-xs font-semibold transition-colors cursor-pointer"
                    >
                      মাপ ফিল্ড যুক্ত করুন
                    </button>
                  </div>
                </div>

                {/* ডিজাইন ও বিশেষ নির্দেশনা */}
                <div className="text-xs">
                  <label className="block text-[#111111] font-semibold mb-1">
                    ডিজাইন ও সেলাইয়ের বিশেষ নির্দেশনা (কলার, বোতাম, পকেট, কাটিং ইত্যাদি)
                  </label>
                  <textarea
                    rows={2}
                    value={designDetails}
                    onChange={(e) => setDesignDetails(e.target.value)}
                    placeholder="যেমন: ব্যান্ড কলার, মেটাল বোতাম, ডাবল সেলাই, সাইড কাট পকেট..."
                    className="w-full px-3 py-2 bg-[#FAFAFA] border border-neutral-200/80 rounded-md focus:ring-2 focus:ring-[#0F172A]/15 focus:border-[#0F172A] focus:outline-none font-medium text-[#111111]"
                  />
                </div>
              </div>

              {/* স্টেপ ৩: কাপড়ের উৎস ও কারিগর নির্বাচন */}
              <div className="bg-white p-5 rounded-lg border border-neutral-200/80 space-y-4">
                <div className="flex items-center space-x-2 border-b border-neutral-200/80 pb-3">
                  <span className="w-6 h-6 rounded-full bg-[#0F172A] text-white text-xs font-mono tabular-nums font-bold flex items-center justify-center">
                    ৩
                  </span>
                  <h3 className="text-sm font-semibold tracking-tight text-[#111111]">কাপড়ের উৎস ও কারিগর অ্যাসাইন</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  {/* কাপড়ের সোর্স */}
                  <div>
                    <label className="block text-[#111111] font-semibold mb-1">কাপড় কোথা থেকে?</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setFabricSource('store')}
                        className={`min-h-[44px] sm:min-h-[36px] py-2 px-3 rounded-md font-semibold transition-colors cursor-pointer border ${
                          fabricSource === 'store'
                            ? 'bg-[#0F172A] text-white border-[#0F172A]'
                            : 'bg-[#F5F5F5] text-[#525252] border-neutral-200/80 hover:bg-neutral-200'
                        }`}
                      >
                        দোকানের কাপড়
                      </button>
                      <button
                        type="button"
                        onClick={() => setFabricSource('customer')}
                        className={`min-h-[44px] sm:min-h-[36px] py-2 px-3 rounded-md font-semibold transition-colors cursor-pointer border ${
                          fabricSource === 'customer'
                            ? 'bg-[#0F172A] text-white border-[#0F172A]'
                            : 'bg-[#F5F5F5] text-[#525252] border-neutral-200/80 hover:bg-neutral-200'
                        }`}
                      >
                        গ্রাহকের নিজস্ব
                      </button>
                    </div>
                  </div>

                  {/* কাপড় বিবরণ বা সিলেকশন */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[#111111] font-semibold">কাপড়ের বিবরণ / থান</label>
                      {fabricSource === 'store' && (
                        <div className="flex items-center space-x-1.5 text-[10px]">
                          <span className="text-[#737373] font-semibold">স্টক উৎস:</span>
                          <button
                            type="button"
                            onClick={() => setFabricLocation('Shop')}
                            className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer transition-colors border ${
                              fabricLocation === 'Shop'
                                ? 'bg-[#0F172A] text-white border-[#0F172A]'
                                : 'bg-[#F5F5F5] text-[#525252] border-neutral-200/80 hover:bg-neutral-200'
                            }`}
                          >
                            দোকান
                          </button>
                          <button
                            type="button"
                            onClick={() => setFabricLocation('Godown')}
                            className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer transition-colors border ${
                              fabricLocation === 'Godown'
                                ? 'bg-[#0F172A] text-white border-[#0F172A]'
                                : 'bg-[#F5F5F5] text-[#525252] border-neutral-200/80 hover:bg-neutral-200'
                            }`}
                          >
                            গোডাউন
                          </button>
                        </div>
                      )}
                    </div>
                    {fabricSource === 'store' && fabricProducts.length > 0 ? (
                      <select
                        value={fabricProductId}
                        onChange={(e) => {
                          const p = fabricProducts.find((x) => (x.ProductID || x.id) === e.target.value);
                          setFabricProductId(e.target.value);
                          if (p) setFabricName(p.ProductName || p.name);
                        }}
                        className="min-h-[44px] sm:min-h-[36px] w-full px-3 py-2 bg-[#FAFAFA] border border-neutral-200/80 rounded-md focus:ring-2 focus:ring-[#0F172A]/15 focus:border-[#0F172A] font-medium text-xs text-[#111111]"
                      >
                        <option value="">দোকানের থান কাপড় নির্বাচন করুন...</option>
                        {fabricProducts.map((p) => {
                          const shopStock = Number(p.StockQuantity !== undefined ? p.StockQuantity : (p.CurrentStock || p.stock || 0));
                          const godownStock = Number(p.GodownStock !== undefined ? p.GodownStock : (p.godownStock || 0));
                          return (
                            <option key={p.ProductID || p.id} value={p.ProductID || p.id}>
                              {p.ProductName || p.name} (দোকান: {shopStock} গজ | গোডাউন: {godownStock} গজ)
                            </option>
                          );
                        })}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={fabricName}
                        onChange={(e) => setFabricName(e.target.value)}
                        placeholder="কাপড়ের নাম ও কালার (যেমন: সুতি সাদা থান)"
                        className="min-h-[44px] sm:min-h-[36px] w-full px-3 py-2 bg-[#FAFAFA] border border-neutral-200/80 rounded-md focus:ring-2 focus:ring-[#0F172A]/15 focus:border-[#0F172A] font-medium text-[#111111]"
                      />
                    )}
                  </div>

                  {/* গজ সংখ্যা */}
                  <div>
                    <label className="block text-[#111111] font-semibold mb-1">কাপড়ের পরিমাণ (গজ)</label>
                    <input
                      type="number"
                      step="0.25"
                      min="0.5"
                      value={fabricYards}
                      onChange={(e) => setFabricYards(e.target.value)}
                      className="min-h-[44px] sm:min-h-[36px] w-full px-3 py-2 bg-[#FAFAFA] border border-neutral-200/80 rounded-md focus:ring-2 focus:ring-[#0F172A]/15 focus:border-[#0F172A] font-mono tabular-nums font-bold text-[#111111]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2">
                  {/* কারিগর নির্বাচন */}
                  <div>
                    <label className="block text-[#111111] font-semibold mb-1">কারিগর / মাস্টার দর্জি</label>
                    <select
                      value={tailorMaster}
                      onChange={(e) => setTailorMaster(e.target.value)}
                      className="min-h-[44px] sm:min-h-[36px] w-full px-3 py-2 bg-[#FAFAFA] border border-neutral-200/80 rounded-md focus:ring-2 focus:ring-[#0F172A]/15 focus:border-[#0F172A] font-semibold text-[#111111]"
                    >
                      {tailorMasters.map((tm) => (
                        <option key={tm.TailorID || tm.Name} value={tm.Name}>
                          {tm.Name} ({tm.Speciality || 'কারিগর'})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* পোশাক সংখ্যা */}
                  <div>
                    <label className="block text-[#111111] font-semibold mb-1">পোশাকের সংখ্যা (Pcs)</label>
                    <input
                      type="number"
                      min="1"
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                      className="min-h-[44px] sm:min-h-[36px] w-full px-3 py-2 bg-[#FAFAFA] border border-neutral-200/80 rounded-md focus:ring-2 focus:ring-[#0F172A]/15 focus:border-[#0F172A] font-mono tabular-nums font-bold text-[#111111]"
                    />
                  </div>
                </div>
              </div>

              {/* স্টেপ ৪: মজুরি, অগ্রিম ও ডেলিভারি তারিখ */}
              <div className="bg-white p-5 rounded-lg border border-neutral-200/80 space-y-4">
                <div className="flex items-center space-x-2 border-b border-neutral-200/80 pb-3">
                  <span className="w-6 h-6 rounded-full bg-[#0F172A] text-white text-xs font-mono tabular-nums font-bold flex items-center justify-center">
                    ৪
                  </span>
                  <h3 className="text-sm font-semibold tracking-tight text-[#111111]">সেলাই মজুরি, অগ্রিম পেমেন্ট ও ডেলিভারি তারিখ</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
                  <div>
                    <label className="block text-[#111111] font-semibold mb-1">সেলাই মজুরি (৳) *</label>
                    <input
                      type="number"
                      required
                      min="0"
                      value={stitchingCharge}
                      onChange={(e) => setStitchingCharge(Math.max(0, parseFloat(e.target.value) || 0))}
                      className="min-h-[44px] sm:min-h-[36px] w-full px-3 py-2 bg-[#FAFAFA] border border-neutral-200/80 rounded-md focus:ring-2 focus:ring-[#0F172A]/15 focus:border-[#0F172A] font-mono tabular-nums font-bold text-[#111111] text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-[#111111] font-semibold mb-1">বোতাম / আস্তরণ ইত্যাদি (৳)</label>
                    <input
                      type="number"
                      min="0"
                      value={accessoriesCharge}
                      onChange={(e) => setAccessoriesCharge(Math.max(0, parseFloat(e.target.value) || 0))}
                      className="min-h-[44px] sm:min-h-[36px] w-full px-3 py-2 bg-[#FAFAFA] border border-neutral-200/80 rounded-md focus:ring-2 focus:ring-[#0F172A]/15 focus:border-[#0F172A] font-mono tabular-nums font-bold text-[#111111]"
                    />
                  </div>

                  <div>
                    <label className="block text-[#111111] font-semibold mb-1">অগ্রিম জমা (৳)</label>
                    <input
                      type="number"
                      min="0"
                      max={totalAmount}
                      value={advancePaid}
                      onChange={(e) => setAdvancePaid(Math.max(0, parseFloat(e.target.value) || 0))}
                      className="min-h-[44px] sm:min-h-[36px] w-full px-3 py-2 bg-emerald-50 border border-emerald-200 text-[#15803D] rounded-md focus:ring-2 focus:ring-[#15803D]/20 font-mono tabular-nums font-bold text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-[#111111] font-semibold mb-1">পেমেন্ট মাধ্যম</label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="min-h-[44px] sm:min-h-[36px] w-full px-3 py-2 bg-[#FAFAFA] border border-neutral-200/80 rounded-md focus:ring-2 focus:ring-[#0F172A]/15 focus:border-[#0F172A] font-semibold text-[#111111]"
                    >
                      <option value="Cash">ক্যাশ (Cash)</option>
                      <option value="bKash">বিকাশ (bKash)</option>
                      <option value="Nagad">নগদ (Nagad)</option>
                      <option value="Card">কার্ড (Card)</option>
                    </select>
                  </div>
                </div>

                {/* ডেলিভারি তারিখ ও দ্রুত শর্টকাট */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2">
                  <div>
                    <label className="block text-[#111111] font-semibold mb-1">ডেলিভারির তারিখ *</label>
                    <div className="flex items-center space-x-2">
                      <input
                        type="date"
                        required
                        value={deliveryDate}
                        onChange={(e) => setDeliveryDate(e.target.value)}
                        className="min-h-[44px] sm:min-h-[36px] px-3 py-2 bg-[#FAFAFA] border border-neutral-200/80 rounded-md focus:ring-2 focus:ring-[#0F172A]/15 focus:border-[#0F172A] font-mono tabular-nums font-semibold text-[#111111] flex-1"
                      />
                      <input
                        type="time"
                        value={deliveryTime}
                        onChange={(e) => setDeliveryTime(e.target.value)}
                        className="min-h-[44px] sm:min-h-[36px] px-2 py-2 bg-[#FAFAFA] border border-neutral-200/80 rounded-md focus:ring-2 focus:ring-[#0F172A]/15 focus:border-[#0F172A] font-mono tabular-nums font-semibold text-[#111111] w-28"
                      />
                    </div>
                    {/* কুইক ডেট চিপস */}
                    <div className="flex items-center space-x-2 mt-2">
                      <button
                        type="button"
                        onClick={() => {
                          const d = new Date();
                          d.setDate(d.getDate() + 3);
                          setDeliveryDate(d.toISOString().slice(0, 10));
                        }}
                        className="min-h-[44px] sm:min-h-[36px] text-[10px] px-2.5 py-1 bg-[#F5F5F5] hover:bg-neutral-200 border border-neutral-200/80 rounded-md text-[#111111] font-mono tabular-nums font-semibold cursor-pointer"
                      >
                        +৩ দিন
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const d = new Date();
                          d.setDate(d.getDate() + 5);
                          setDeliveryDate(d.toISOString().slice(0, 10));
                        }}
                        className="min-h-[44px] sm:min-h-[36px] text-[10px] px-2.5 py-1 bg-[#F5F5F5] hover:bg-neutral-200 border border-neutral-200/80 rounded-md text-[#111111] font-mono tabular-nums font-semibold cursor-pointer"
                      >
                        +৫ দিন
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const d = new Date();
                          d.setDate(d.getDate() + 7);
                          setDeliveryDate(d.toISOString().slice(0, 10));
                        }}
                        className="min-h-[44px] sm:min-h-[36px] text-[10px] px-2.5 py-1 bg-[#F5F5F5] hover:bg-neutral-200 border border-neutral-200/80 rounded-md text-[#111111] font-mono tabular-nums font-semibold cursor-pointer"
                      >
                        +৭ দিন (১ সপ্তাহ)
                      </button>
                    </div>
                  </div>

                  {/* বিল সারাংশ কার্ড */}
                  <div className="bg-[#0F172A] text-white p-4 rounded-lg flex items-center justify-between">
                    <div>
                      <span className="text-xs text-neutral-400 block font-medium">মোট সেলাই বিল</span>
                      <h4 className="text-xl font-bold font-mono tabular-nums">{currencySymbol}{totalAmount}</h4>
                      <span className="text-[11px] text-emerald-400 font-mono tabular-nums font-semibold mt-1 block">
                        অগ্রিম জমা: {currencySymbol}{advancePaid}
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="text-xs text-neutral-400 block font-medium">অবশিষ্ট বকেয়া</span>
                      <h4 className={`text-xl font-bold font-mono tabular-nums ${dueAmount > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                        {currencySymbol}{dueAmount}
                      </h4>
                      <span className="text-[10px] text-neutral-400 block mt-1">ডেলিভারির সময় প্রদেয়</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* সাবমিট বোতাম */}
              <div className="flex items-center justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="min-h-[44px] sm:min-h-[36px] px-5 py-2 bg-white border border-neutral-200/80 hover:bg-[#F5F5F5] text-[#525252] hover:text-[#111111] rounded-md text-xs font-semibold transition-colors cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] sm:min-h-[36px] px-6 py-2 bg-[#0F172A] hover:bg-slate-800 text-white rounded-md text-xs font-semibold transition-colors flex items-center space-x-2 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>অর্ডার নিশ্চিত ও রসিদ তৈরি করুন</span>
                </button>
              </div>
            </form>
          )}

          {/* ট্যাব ৩: কারিগর মাস্টার্স তালিকা */}
          {activeTab === 'tailors' && (
            <div className="space-y-4">
              <div className="bg-white p-4 rounded-lg border border-neutral-200/80 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold tracking-tight text-[#111111]">কারিগর ও মাস্টার্স প্যানেল</h3>
                  <p className="text-xs text-[#525252] mt-0.5">দোকানের দক্ষ কারিগরদের কাজের তালিকা ও কন্টাক্ট</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {tailorMasters.map((tm) => {
                  const assignedCount = tailoringOrders.filter(
                    (o) => o.TailorMaster === tm.Name && o.Status !== 'Delivered' && o.Status !== 'Cancelled'
                  ).length;

                  return (
                    <div
                      key={tm.TailorID || tm.Name}
                      className="bg-white p-5 rounded-lg border border-neutral-200/80 space-y-3"
                    >
                      <div className="flex items-start justify-between">
                        <div className="w-12 h-12 rounded-lg bg-[#F5F5F5] border border-neutral-200/80 text-[#0F172A] flex items-center justify-center font-bold text-lg">
                          {tm.Name.charAt(0)}
                        </div>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-50 border border-emerald-200 text-[#15803D]">
                          সক্রিয় কারিগর
                        </span>
                      </div>

                      <div>
                        <h4 className="text-base font-semibold tracking-tight text-[#111111]">{tm.Name}</h4>
                        <p className="text-xs text-[#525252] font-semibold mt-0.5">{tm.Speciality}</p>
                        <p className="text-xs text-[#525252] font-mono tabular-nums mt-1 flex items-center space-x-1">
                          <Phone className="w-3.5 h-3.5 text-[#737373]" />
                          <span>{tm.Phone || 'নম্বর নেই'}</span>
                        </p>
                      </div>

                      <div className="bg-[#FAFAFA] p-2.5 rounded-md border border-neutral-200/80 flex items-center justify-between text-xs">
                        <span className="text-[#525252] font-medium">চলতি কাজের অর্ডার:</span>
                        <span className="font-mono tabular-nums font-bold text-[#111111] bg-white border border-neutral-200/80 px-2 py-0.5 rounded-md">
                          {assignedCount}টি রানিং
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* ================= ৩. প্রিন্ট স্লিপ প্রিভিউ মডাল ================= */}
        {activeSlipOrder && (
          <div className="fixed inset-0 z-[120] bg-neutral-900/40 flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
            <div className="bg-white rounded-lg border border-neutral-200/80 w-full max-w-lg p-6 space-y-4 my-auto relative animate-in zoom-in-95">
              <button
                onClick={() => setActiveSlipOrder(null)}
                className="min-h-[44px] sm:min-h-[36px] px-2 absolute right-3 top-3 text-[#737373] hover:text-[#111111] rounded-md hover:bg-[#F5F5F5]"
              >
                <X className="w-5 h-5" />
              </button>

              {/* স্লিপ টগল */}
              <div className="flex items-center space-x-1.5 bg-[#F5F5F5] border border-neutral-200/80 p-1 rounded-lg text-xs font-semibold mt-2">
                <button
                  onClick={() => setSlipType('customer')}
                  className={`min-h-[44px] sm:min-h-[36px] flex-1 py-1.5 rounded-md transition-colors cursor-pointer ${
                    slipType === 'customer' ? 'bg-[#0F172A] text-white' : 'text-[#525252] hover:text-[#111111]'
                  }`}
                >
                  গ্রাহক রসিদ (Customer Copy)
                </button>
                <button
                  onClick={() => setSlipType('tailor')}
                  className={`min-h-[44px] sm:min-h-[36px] flex-1 py-1.5 rounded-md transition-colors cursor-pointer ${
                    slipType === 'tailor' ? 'bg-[#0F172A] text-white' : 'text-[#525252] hover:text-[#111111]'
                  }`}
                >
                  কারিগর স্লিপ (Tailor Work Slip)
                </button>
              </div>

              {/* প্রিন্ট ফ্রেম */}
              <div id="tailoring-printable-slip" className="border border-neutral-200/80 rounded-lg p-4 bg-white text-[#111111] space-y-3 font-sans">
                {/* হেড */}
                <div className="text-center border-b border-dashed border-neutral-300 pb-2">
                  <h3 className="font-semibold tracking-tight text-base text-[#111111]">{storeSettings.StoreName || 'Enterprise POS'}</h3>
                  <p className="text-[10px] text-[#525252]">{storeSettings.Address || ''}</p>
                  {storeSettings.Phone && (
                    <p className="text-[10px] text-[#525252] font-mono tabular-nums">মোবাইল: {storeSettings.Phone}</p>
                  )}
                  <span className="inline-block mt-1 px-2.5 py-0.5 bg-[#F5F5F5] border border-neutral-200/80 font-semibold text-[11px] rounded-md uppercase tracking-wider">
                    {slipType === 'customer' ? 'টেইলারিং গ্রাহক রসিদ' : 'কারিগর কাটিং ও সেলাই কার্যপত্র'}
                  </span>
                </div>

                {/* অর্ডার ও গ্রাহক তথ্য */}
                <div className="text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-[#525252]">টোকেন নং:</span>
                    <span className="font-bold font-mono tabular-nums text-sm">#{activeSlipOrder.TokenNo || '---'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#525252]">অর্ডার নং:</span>
                    <span className="font-mono tabular-nums font-bold">{activeSlipOrder.OrderID}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#525252]">গ্রাহক:</span>
                    <span className="font-semibold">{activeSlipOrder.CustomerName}</span>
                  </div>
                  {activeSlipOrder.CustomerPhone && (
                    <div className="flex justify-between">
                      <span className="text-[#525252]">মোবাইল:</span>
                      <span className="font-mono tabular-nums">{activeSlipOrder.CustomerPhone}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-[#525252]">পোশাক:</span>
                    <span className="font-semibold font-mono tabular-nums text-[#111111]">{activeSlipOrder.GarmentType} ({activeSlipOrder.Quantity || 1}টি)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#525252]">ডেলিভারি তারিখ:</span>
                    <span className="font-semibold font-mono tabular-nums text-[#B91C1C]">
                      {new Date(activeSlipOrder.DeliveryDate).toLocaleDateString('bn-BD', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </span>
                  </div>
                  {activeSlipOrder.TailorMaster && (
                    <div className="flex justify-between">
                      <span className="text-[#525252]">কারিগর:</span>
                      <span className="font-semibold">{activeSlipOrder.TailorMaster}</span>
                    </div>
                  )}
                </div>

                {/* কারিগর স্লিপের ক্ষেত্রে বিস্তারিত মাপের ছক */}
                {slipType === 'tailor' && activeSlipOrder.Measurements && (
                  <div className="border-t border-b border-dashed border-neutral-300 py-2 my-2 space-y-1.5">
                    <span className="text-[11px] font-semibold text-[#111111] block text-center">নিখুঁত কাটিং মাপ (ইঞ্চি)</span>
                    <div className="grid grid-cols-3 gap-1.5 text-xs bg-[#FAFAFA] p-2 rounded-md border border-neutral-200/80">
                      {Object.entries(activeSlipOrder.Measurements).map(([k, v]) => (
                        <div key={k} className="flex justify-between border-b border-neutral-200/80 pb-0.5">
                          <span className="text-[#525252] text-[10px]">{k}:</span>
                          <span className="font-bold font-mono tabular-nums">{v || '-'}″</span>
                        </div>
                      ))}
                    </div>
                    {activeSlipOrder.DesignDetails && (
                      <p className="text-[11px] text-[#111111] font-medium pt-1">
                        <span className="font-semibold">ডিজাইন:</span> {activeSlipOrder.DesignDetails}
                      </p>
                    )}
                  </div>
                )}

                {/* ফাইন্যান্সিয়ালস */}
                <div className="border-t border-dashed border-neutral-300 pt-2 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span>সেলাই মজুরি:</span>
                    <span className="font-mono tabular-nums font-bold">{currencySymbol}{activeSlipOrder.StitchingCharge}</span>
                  </div>
                  {activeSlipOrder.AccessoriesCharge > 0 && (
                    <div className="flex justify-between text-[#525252]">
                      <span>অন্যান্য খরচ (বোতাম/আস্তরণ):</span>
                      <span className="font-mono tabular-nums">{currencySymbol}{activeSlipOrder.AccessoriesCharge}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-sm border-t border-neutral-200/80 pt-1">
                    <span>মোট বিল:</span>
                    <span className="font-mono tabular-nums">{currencySymbol}{activeSlipOrder.TotalAmount}</span>
                  </div>
                  <div className="flex justify-between text-[#15803D] font-semibold">
                    <span>অগ্রিম জমা:</span>
                    <span className="font-mono tabular-nums">{currencySymbol}{activeSlipOrder.AdvancePaid}</span>
                  </div>
                  <div className="flex justify-between text-[#B91C1C] font-bold text-sm">
                    <span>অবশিষ্ট বকেয়া:</span>
                    <span className="font-mono tabular-nums">{currencySymbol}{activeSlipOrder.DueAmount}</span>
                  </div>
                </div>

                <div className="text-center pt-2 text-[9px] text-[#737373]">
                  <p>ডেলিভারি গ্রহণের সময় অনুগ্রহ করে এই রসিদটি সাথে আনবেন।</p>
                  <p className="mt-0.5">সিস্টেম প্রস্তুতকৃত ডিজিটাল টোকেন স্লিপ</p>
                </div>
              </div>

              {/* অ্যাকশন বাটন */}
              <div className="flex items-center space-x-2 pt-2">
                <button
                  onClick={() => window.print()}
                  className="min-h-[44px] sm:min-h-[36px] flex-1 py-2 bg-[#0F172A] hover:bg-slate-800 text-white rounded-md text-xs font-semibold transition-colors flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>প্রিন্ট করুন</span>
                </button>
                <button
                  onClick={() => handleSendWhatsAppMemo(activeSlipOrder)}
                  className="min-h-[44px] sm:min-h-[36px] flex-1 py-2 bg-[#15803D] hover:bg-emerald-800 text-white rounded-md text-xs font-semibold transition-colors flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  <span>হোয়াটসঅ্যাপে পাঠান</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================= ৪. বকেয়া আদায় মডাল ================= */}
        {dueCollectOrder && (
          <div className="fixed inset-0 z-[130] bg-neutral-900/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg border border-neutral-200/80 w-full max-w-sm p-5 space-y-4 animate-in zoom-in-95">
              <div className="flex items-center justify-between border-b border-neutral-200/80 pb-2">
                <h4 className="text-sm font-semibold tracking-tight text-[#111111]">সেলাই মজুরি বকেয়া আদায়</h4>
                <button onClick={() => setDueCollectOrder(null)} className="min-h-[44px] sm:min-h-[36px] px-2 text-[#737373] hover:text-[#111111] rounded-md hover:bg-[#F5F5F5]">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="bg-[#FAFAFA] p-3 rounded-md border border-neutral-200/80 text-xs space-y-1">
                <p><span className="font-semibold">গ্রাহক:</span> {dueCollectOrder.CustomerName}</p>
                <p><span className="font-semibold">অর্ডার নং:</span> <span className="font-mono tabular-nums">{dueCollectOrder.OrderID}</span></p>
                <p><span className="font-semibold text-[#B91C1C]">বকেয়া পরিমাণ:</span> <span className="font-mono tabular-nums font-bold text-[#B91C1C]">{currencySymbol}{dueCollectOrder.DueAmount}</span></p>
              </div>

              <form onSubmit={handleConfirmDueCollection} className="space-y-3 text-xs">
                <div>
                  <label className="block text-[#111111] font-semibold mb-1">আদায়কৃত টাকা (৳)</label>
                  <input
                    type="number"
                    required
                    min="1"
                    max={dueCollectOrder.DueAmount}
                    value={collectAmount}
                    onChange={(e) => setCollectAmount(parseFloat(e.target.value) || 0)}
                    className="min-h-[44px] sm:min-h-[36px] w-full px-3 py-2 bg-[#FAFAFA] border border-neutral-200/80 rounded-md font-mono tabular-nums font-bold text-sm focus:ring-2 focus:ring-[#0F172A]/15 focus:border-[#0F172A]"
                  />
                </div>

                <div>
                  <label className="block text-[#111111] font-semibold mb-1">পেমেন্ট মেথড</label>
                  <select
                    value={collectMethod}
                    onChange={(e) => {
                      const pm = e.target.value;
                      setCollectMethod(pm);
                      if (pm !== 'Cash') {
                        setCollectBankAccountId(pickDefaultBankAccountId(pm, activeBankAccounts));
                      }
                    }}
                    className="min-h-[44px] sm:min-h-[36px] w-full px-3 py-2 bg-[#FAFAFA] border border-neutral-200/80 rounded-md font-semibold text-[#111111]"
                  >
                    <option value="Cash">ক্যাশ (Cash)</option>
                    <option value="bKash">বিকাশ (bKash)</option>
                    <option value="Nagad">নগদ (Nagad)</option>
                    <option value="Card">কার্ড (Card)</option>
                    <option value="Bank">ব্যাংক (Bank)</option>
                  </select>
                </div>

                {collectMethod !== 'Cash' && activeBankAccounts.length > 0 && (
                  <div>
                    <label className="block text-[#111111] font-semibold mb-1">কোন ব্যাংক / MFS অ্যাকাউন্টে জমা হবে? *</label>
                    <select
                      value={collectBankAccountId}
                      onChange={(e) => setCollectBankAccountId(e.target.value)}
                      className="min-h-[44px] sm:min-h-[36px] w-full px-3 py-2 bg-[#FAFAFA] border border-neutral-200/80 rounded-md text-[#111111]"
                      required
                    >
                      {activeBankAccounts.map((acc) => (
                        <option key={acc.AccountID} value={acc.AccountID}>
                          {acc.BankName} {acc.AccountNumber ? `(${acc.AccountNumber})` : ''} — {currencySymbol}
                          {Math.round(Number(acc.CurrentBalance || 0)).toLocaleString('bn-BD')}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="flex items-center space-x-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setDueCollectOrder(null)}
                    className="min-h-[44px] sm:min-h-[36px] flex-1 py-2 bg-[#F5F5F5] border border-neutral-200/80 text-[#111111] rounded-md font-semibold cursor-pointer"
                  >
                    বাতিল
                  </button>
                  <button
                    type="submit"
                    className="min-h-[44px] sm:min-h-[36px] flex-1 py-2 bg-[#15803D] text-white rounded-md font-semibold hover:bg-emerald-800 cursor-pointer"
                  >
                    আদায় সম্পন্ন করুন
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

