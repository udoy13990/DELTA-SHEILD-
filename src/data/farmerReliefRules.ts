export type LandUnit = 'decimal' | 'katha' | 'bigha' | 'acre';

export interface ReliefEntitlementCalculation {
  inputAmount: number;
  unit: LandUnit;
  decimals: number; // শতাংশ (১০০ শতাংশ = ১ একর)
  acres: number;
  bighas: number;
  tierId: 'marginal' | 'small' | 'medium' | 'large';
  tierLabelBn: string;
  tierRangeBn: string;
  baseRatePerDecimalBdt: number;
  cropMultiplier: number;
  damagePercent: number;
  cashGrantBdt: number;
  seedKg: number;
  fertilizerKg: number;
  foodRiceKg: number;
  foodPulseKg: number;
  cookingOilLiters: number;
  orsPackets: number;
  creditSupportBn: string;
  payoutChannelSuggestionsBn: string[];
  verificationStepsBn: string[];
}

export interface ReliefTierGuideItem {
  id: 'marginal' | 'small' | 'medium' | 'large';
  titleBn: string;
  landRangeBn: string;
  cashRangeBn: string;
  agriInputsBn: string;
  foodAidBn: string;
  extraSupportBn: string;
  badgeColor: string;
}

export const LAND_UNIT_LABELS: Record<LandUnit, { labelBn: string; toDecimals: number }> = {
  decimal: { labelBn: 'শতাংশ (Decimal)', toDecimals: 1 },
  katha: { labelBn: 'কাঠা (১ কাঠা = ১.৬৫ শতাংশ)', toDecimals: 1.65 },
  bigha: { labelBn: 'বিঘা (১ বিঘা = ৩৩ শতাংশ)', toDecimals: 33 },
  acre: { labelBn: 'একর (১ একর = ১০০ শতাংশ)', toDecimals: 100 },
};

export const CROP_VALUE_MULTIPLIER: Record<string, { factor: number; seedNameBn: string }> = {
  'আমন ধান (বর্ষাকালীন)': { factor: 1.0, seedNameBn: 'উচ্চফলনশীল নাবী আমন ধানের বীজ' },
  'বোরো ধান': { factor: 1.05, seedNameBn: 'বোরো ধানের বীজ' },
  'আউশ ধান': { factor: 0.95, seedNameBn: 'স্বল্পমেয়াদী আউশ বীজ' },
  'শাকসবজি ও চারা': { factor: 1.25, seedNameBn: 'দ্রুত বর্ধনশীল সবজি বীজ (লালশাক, পালং, শসা)' },
  'পাট ও ভুট্টা': { factor: 1.1, seedNameBn: 'ভুট্টা ও ডাল বীজ' },
};

export const RELIEF_TIERS_GUIDE: ReliefTierGuideItem[] = [
  {
    id: 'marginal',
    titleBn: 'স্তর ১: অতি ক্ষুদ্র ও প্রান্তিক কৃষক',
    landRangeBn: '১ – ৩৩ শতাংশ (১ বিঘা পর্যন্ত)',
    cashRangeBn: '৳২,৫০০ – ৳৫,২০০ টাকা',
    agriInputsBn: '৫ কেজি ধানের/সবজি বীজ + ১০ কেজি ডিএপি ও ইউরিয়া সার',
    foodAidBn: '২০ কেজি চাল, ২ কেজি মসুর ডাল, ১ লিটার সয়াবিন তেল, ১০ পিস ওরস্যালাইন',
    extraSupportBn: 'জরুরি পরিবারের জন্য অগ্রাধিকার তালিকা ও তাৎক্ষণিক খাদ্য সহায়তা',
    badgeColor: '#32B768',
  },
  {
    id: 'small',
    titleBn: 'স্তর ২: ক্ষুদ্র কৃষক',
    landRangeBn: '৩৪ – ১০০ শতাংশ (১ বিঘা – ১ একর)',
    cashRangeBn: '৳৫,২০০ – ৳১১,৫০০ টাকা',
    agriInputsBn: '১২ কেজি ধানের/সবজি বীজ + ২৫ কেজি সার',
    foodAidBn: '৩০ কেজি চাল, ৩ কেজি ডাল, ২ লিটার তেল, ১৫ পিস ওরস্যালাইন',
    extraSupportBn: 'বীজতলা তৈরির চারা ও পাম্প/সেচ ভর্তুকি কুপন',
    badgeColor: '#087EBD',
  },
  {
    id: 'medium',
    titleBn: 'স্তর ৩: মাঝারি কৃষক',
    landRangeBn: '১০১ – ২৫০ শতাংশ (১ – ২.৫ একর)',
    cashRangeBn: '৳১১,৫০০ – ৳২২,০০০ টাকা',
    agriInputsBn: '২৫ কেজি বীজ + ৫০ কেজি সার + চারা পুনঃরোপণ সহায়তা',
    foodAidBn: '৪০ কেজি চাল, ৪ কেজি ডাল, ২ লিটার তেল, গো-খাদ্য ভর্তুকি',
    extraSupportBn: '৪% সুদে সহজ কৃষি পুনর্বাসন ঋণ সুপারিশপত্র',
    badgeColor: '#FF914D',
  },
  {
    id: 'large',
    titleBn: 'স্তর ৪: বড় ও সমবায় কৃষক',
    landRangeBn: '২৫১+ শতাংশ (২.৫ একরের বেশি)',
    cashRangeBn: '৳২২,০০০ – ৳৩০,০০০ টাকা (সর্বোচ্চ সিলিং)',
    agriInputsBn: '৪০ কেজি বীজ + ৮০ কেজি সার + কৃষি যন্ত্রপাতি ভাড়া ভর্তুকি',
    foodAidBn: '৫০ কেজি চাল, ৫ কেজি ডাল, ৩ লিটার তেল ও পশুখাদ্য সহায়তা',
    extraSupportBn: 'সমবায় ভিত্তিতে শস্য বীমা ও ব্যাংক ঋণ পুনঃতফসিল সুবিধা',
    badgeColor: '#8067E8',
  },
];

export function calculateFarmerReliefEntitlement(params: {
  amount: number;
  unit: LandUnit;
  cropType: string;
  damagePercent: number; // 25 | 50 | 75 | 100
}): ReliefEntitlementCalculation {
  const safeAmount = Math.max(1, Number.isFinite(params.amount) ? params.amount : 1);
  const unitMeta = LAND_UNIT_LABELS[params.unit];
  const decimals = Math.max(1, Number((safeAmount * unitMeta.toDecimals).toFixed(1)));
  const acres = Number((decimals / 100).toFixed(2));
  const bighas = Number((decimals / 33).toFixed(2));
  const damagePct = Math.min(100, Math.max(15, params.damagePercent));
  const cropMeta = CROP_VALUE_MULTIPLIER[params.cropType] ?? {
    factor: 1.0,
    seedNameBn: 'মানসম্মত কৃষি বীজ',
  };

  let tierId: ReliefEntitlementCalculation['tierId'] = 'marginal';
  let tierLabelBn = 'স্তর ১: প্রান্তিক ও ক্ষুদ্র কৃষক';
  let tierRangeBn = '১ – ৩৩ শতাংশ (১ বিঘা পর্যন্ত)';
  let baseRatePerDecimalBdt = 125;
  let foodRiceKg = 20;
  let foodPulseKg = 2;
  let cookingOilLiters = 1;
  let orsPackets = 10;
  let creditSupportBn = 'বিনা জামানতে ৫,০০০ টাকা পর্যন্ত ক্ষুদ্র কৃষি সহায়তা অগ্রাধিকার';

  if (decimals > 250) {
    tierId = 'large';
    tierLabelBn = 'স্তর ৪: বড় ও বাণিজ্যিক কৃষক';
    tierRangeBn = '২৫১+ শতাংশ (২.৫ একরের বেশি)';
    baseRatePerDecimalBdt = 88;
    foodRiceKg = 50;
    foodPulseKg = 5;
    cookingOilLiters = 3;
    orsPackets = 20;
    creditSupportBn = 'কৃষি ব্যাংক থেকে ৪% সুদে পুনর্বাসন ঋণ ও পূর্বের ঋণ কিস্তি স্থগিত সুবিধা';
  } else if (decimals > 100) {
    tierId = 'medium';
    tierLabelBn = 'স্তর ৩: মাঝারি কৃষক';
    tierRangeBn = '১০১ – ২৫০ শতাংশ (১ – ২.৫ একর)';
    baseRatePerDecimalBdt = 98;
    foodRiceKg = 40;
    foodPulseKg = 4;
    cookingOilLiters = 2;
    orsPackets = 15;
    creditSupportBn = 'উপজেলা কৃষি অফিসের মাধ্যমে ৪% সুদে সহজ শস্য ঋণ সুপারিশ';
  } else if (decimals > 33) {
    tierId = 'small';
    tierLabelBn = 'স্তর ২: ক্ষুদ্র কৃষক';
    tierRangeBn = '৩৪ – ১০০ শতাংশ (১ বিঘা – ১ একর)';
    baseRatePerDecimalBdt = 112;
    foodRiceKg = 30;
    foodPulseKg = 3;
    cookingOilLiters = 2;
    orsPackets = 15;
    creditSupportBn = 'সেচ পাম্প, বীজতলা ও বিনামূল্যে সার-বীজ প্রণোদনা কার্ড';
  }

  // Raw proportional calculation with practical floor and cap (2,500 BDT minimum, 30,000 BDT ceiling)
  const damageFactor = damagePct / 100;
  const rawCash =
    tierId === 'marginal'
      ? Math.max(2500, decimals * baseRatePerDecimalBdt * cropMeta.factor * (0.55 + 0.45 * damageFactor))
      : decimals * baseRatePerDecimalBdt * cropMeta.factor * (0.45 + 0.55 * damageFactor);

  const cashGrantBdt = Math.min(30000, Math.max(2500, Math.round(rawCash / 50) * 50));

  const seedKg = Math.min(50, Math.max(5, Math.round((decimals / 100) * 14 * (0.6 + 0.4 * damageFactor))));
  const fertilizerKg = Math.min(100, Math.max(10, Math.round((decimals / 100) * 30 * (0.6 + 0.4 * damageFactor))));

  return {
    inputAmount: safeAmount,
    unit: params.unit,
    decimals,
    acres,
    bighas,
    tierId,
    tierLabelBn,
    tierRangeBn,
    baseRatePerDecimalBdt,
    cropMultiplier: cropMeta.factor,
    damagePercent: damagePct,
    cashGrantBdt,
    seedKg,
    fertilizerKg,
    foodRiceKg,
    foodPulseKg,
    cookingOilLiters,
    orsPackets,
    creditSupportBn,
    payoutChannelSuggestionsBn: ['বিকাশ (bKash)', 'নগদ (Nagad)', 'রকেট', 'কৃষি ব্যাংক হিসাব'],
    verificationStepsBn: [
      '১. জমির পরিমাণ, জেলা-উপজেলা ও ফসলের ক্ষতির তথ্য জমা দিন',
      '২. স্যাটেলাইট প্লাবন মানচিত্র ও ইউনিয়ন কৃষি কর্মকর্তার প্রাথমিক যাচাই (২৪-৪৮ ঘণ্টা)',
      '৩. অনুমোদিত অর্থ সরাসরি কৃষকের বিকাশ/নগদ/ব্যাংক হিসাবে প্রেরণ এবং ইউনিয়ন কেন্দ্র থেকে বীজ-সার গ্রহণ',
    ],
  };
}

export interface DemoReliefDisbursementSample {
  id: string;
  farmerNameBn: string;
  locationBn: string;
  landSummaryBn: string;
  cropBn: string;
  damagePct: number;
  approvedCashBdt: number;
  inputsSummaryBn: string;
  channelBn: string;
  statusBn: 'বিতরণ সম্পন্ন (ডেমো)' | 'যাচাইকৃত · অর্থ প্রক্রিয়াধীন (ডেমো)' | 'পর্যালোচনাধীন (ডেমো)';
}

export const DEMO_RELIEF_DISBURSEMENT_EXAMPLES: DemoReliefDisbursementSample[] = [
  {
    id: 'REL-2026-101',
    farmerNameBn: 'মোছাঃ রহিমা বেগম',
    locationBn: 'তাহিরপুর, সুনামগঞ্জ',
    landSummaryBn: '৫০ শতাংশ (১.৫ বিঘা)',
    cropBn: 'আমন ধান (বর্ষাকালীন)',
    damagePct: 75,
    approvedCashBdt: 4850,
    inputsSummaryBn: '৮ কেজি বীজ + ১৫ কেজি সার + ৩০ কেজি চাল',
    channelBn: 'বিকাশ (bKash)',
    statusBn: 'বিতরণ সম্পন্ন (ডেমো)',
  },
  {
    id: 'REL-2026-102',
    farmerNameBn: 'মোঃ আব্দুল করিম মিয়া',
    locationBn: 'চিলমারী, কুড়িগ্রাম',
    landSummaryBn: '১৫০ শতাংশ (১.৫ একর)',
    cropBn: 'ভুট্টা ও আমন ধান',
    damagePct: 100,
    approvedCashBdt: 14700,
    inputsSummaryBn: '২১ কেজি বীজ + ৪৫ কেজি সার + ৪০ কেজি চাল',
    channelBn: 'নগদ (Nagad)',
    statusBn: 'যাচাইকৃত · অর্থ প্রক্রিয়াধীন (ডেমো)',
  },
  {
    id: 'REL-2026-103',
    farmerNameBn: 'জসিম উদ্দিন',
    locationBn: 'ফুলগাজী, ফেনী',
    landSummaryBn: '২৫ শতাংশ (প্রান্তিক কৃষক)',
    cropBn: 'শাকসবজি ও চারা',
    damagePct: 100,
    approvedCashBdt: 3900,
    inputsSummaryBn: '৫ কেজি সবজি বীজ + ১০ কেজি সার + ২০ কেজি চাল',
    channelBn: 'বিকাশ (bKash)',
    statusBn: 'বিতরণ সম্পন্ন (ডেমো)',
  },
  {
    id: 'REL-2026-104',
    farmerNameBn: 'আনোয়ারা খাতুন',
    locationBn: 'শাহজাদপুর, সিরাজগঞ্জ',
    landSummaryBn: '২২০ শতাংশ (২.২ একর)',
    cropBn: 'বোরো ও আমন ধান',
    damagePct: 50,
    approvedCashBdt: 16400,
    inputsSummaryBn: '২৫ কেজি বীজ + ৫৩ কেজি সার + ঋণ সুপারিশ',
    channelBn: 'কৃষি ব্যাংক হিসাব',
    statusBn: 'পর্যালোচনাধীন (ডেমো)',
  },
];
