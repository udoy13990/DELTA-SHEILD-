import { getDistrictDetails64 } from './districtProfiles64';
import type {
  CommunityFloodReport,
  DistrictRecord,
  DonationCampaignItem,
  EmergencyHelpRequest,
  FloodAlertItem,
  VolunteerProfile,
} from '../types';

const BN_NUMS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBnDigits(input: string | number | null | undefined): string {
  if (input === null || input === undefined) return '—';
  return String(input).replace(/\d/g, (d) => BN_NUMS[Number(d)] ?? d);
}

export function formatBdt(amount: number): string {
  return `৳${toBnDigits(Math.round(amount).toLocaleString('en-IN'))}`;
}

export const SUGGESTED_LOCATIONS: Array<{
  districtId: string;
  nameBn: string;
  divisionBn: string;
  riverBn: string;
}> = [
  { districtId: 'sylhet', nameBn: 'সিলেট', divisionBn: 'সিলেট', riverBn: 'সুরমা ও কুশিয়ারা' },
  { districtId: 'sunamganj', nameBn: 'সুনামগঞ্জ', divisionBn: 'সিলেট', riverBn: 'সুরমা ও যাদুকাটা' },
  { districtId: 'kurigram', nameBn: 'কুড়িগ্রাম', divisionBn: 'রংপুর', riverBn: 'ব্রহ্মপুত্র ও ধরলা' },
  { districtId: 'gaibandha', nameBn: 'গাইবান্ধা', divisionBn: 'রংপুর', riverBn: 'ব্রহ্মপুত্র ও ঘাঘট' },
  { districtId: 'jamalpur', nameBn: 'জামালপুর', divisionBn: 'ময়মনসিংহ', riverBn: 'যমুনা ও পুরাতন ব্রহ্মপুত্র' },
  { districtId: 'bogura', nameBn: 'বগুড়া', divisionBn: 'রাজশাহী', riverBn: 'যমুনা ও বাঙালি' },
  { districtId: 'netrokona', nameBn: 'নেত্রকোনা', divisionBn: 'ময়মনসিংহ', riverBn: 'কংস ও সোমেশ্বরী' },
  { districtId: 'feni', nameBn: 'ফেনী', divisionBn: 'চট্টগ্রাম', riverBn: 'মুহুরী ও ফেনী নদী' },
];

export function getUpazilasForDistrict(districtId: string, districtNameBn?: string): string[] {
  return getDistrictDetails64(districtId, districtNameBn).upazilas;
}

export type DemoRiskTier = 'critical' | 'high' | 'moderate' | 'low';

export interface DemoLocationRiskProfile {
  tier: DemoRiskTier;
  tierLabelBn: string;
  colorHex: string;
  rainfallMm24h: number;
  rainfallMm72h: number;
  riverNameBn: string;
  zoneBn: string;
  majorCropsBn: string;
  riverLevelM: number;
  dangerLevelM: number;
  riverTrendBn: 'দ্রুত বাড়ছে' | 'ধীরে বাড়ছে' | 'স্থিতিশীল' | 'কমছে';
  affectedAreasBn: string[];
  explanationBn: string;
  aiFactorsBn: Array<{ factor: string; weightPct: number; detail: string }>;
  safetyActionsBn: string[];
  rainfallSeries: Array<{ label: string; rainfall: number }>;
  waterLevelSeries: Array<{ label: string; waterLevel: number; dangerLevel: number }>;
}

const HIGH_RISK_IDS = new Set([
  'sunamganj',
  'sylhet',
  'kurigram',
  'sirajganj',
  'feni',
  'jamalpur',
]);
const MODERATE_RISK_IDS = new Set([
  'gaibandha',
  'bogura',
  'netrokona',
  'kishoreganj',
  'habiganj',
  'moulvibazar',
  'chandpur',
  'shariatpur',
]);

export function buildDemoRiskProfile(
  district: DistrictRecord,
  upazila?: string,
  horizon: '24h' | '48h' | '72h' = '48h'
): DemoLocationRiskProfile {
  const hashSeed = district.id.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const horizonBoost = horizon === '72h' ? 1.18 : horizon === '48h' ? 1.08 : 1.0;

  let tier: DemoRiskTier = 'low';
  if (district.riskClassification === 'high' || HIGH_RISK_IDS.has(district.id)) {
    tier = hashSeed % 2 === 0 ? 'critical' : 'high';
  } else if (district.riskClassification === 'moderate' || MODERATE_RISK_IDS.has(district.id)) {
    tier = 'moderate';
  } else if (hashSeed % 5 === 0) {
    tier = 'moderate';
  }

  const tierMap: Record<DemoRiskTier, { label: string; color: string }> = {
    critical: { label: 'অত্যন্ত উচ্চ ঝুঁকি', color: '#EF5350' },
    high: { label: 'উচ্চ ঝুঁকি', color: '#FF914D' },
    moderate: { label: 'মাঝারি ঝুঁকি', color: '#FFC857' },
    low: { label: 'কম ঝুঁকি', color: '#32B768' },
  };

  const baseRain =
    tier === 'critical' ? 112 : tier === 'high' ? 84 : tier === 'moderate' ? 48 : 18;
  const rainfallMm24h = Math.round(baseRain * horizonBoost + (hashSeed % 14));
  const rainfallMm72h = Math.round(rainfallMm24h * 2.35);

  const dangerLevelM = Number((8.5 + (hashSeed % 5) * 1.1).toFixed(2));
  const delta =
    tier === 'critical' ? 0.58 : tier === 'high' ? 0.14 : tier === 'moderate' ? -0.35 : -1.45;
  const riverLevelM = Number((dangerLevelM + delta * horizonBoost).toFixed(2));

  const details64 = getDistrictDetails64(district.id, district.nameBn);
  const riverNameBn = details64.riversBn;

  const riverTrendBn =
    tier === 'critical'
      ? 'দ্রুত বাড়ছে'
      : tier === 'high'
        ? 'ধীরে বাড়ছে'
        : tier === 'moderate'
          ? 'স্থিতিশীল'
          : 'কমছে';

  const upzList = details64.upazilas;
  const chosenUpz = upazila || upzList[0];

  const horizonText =
    horizon === '24h' ? 'আগামী ২৪ ঘণ্টায়' : horizon === '48h' ? 'আগামী ৪৮ ঘণ্টায়' : 'আগামী ৭২ ঘণ্টায়';

  const explanationBn =
    tier === 'critical' || tier === 'high'
      ? `আপনার নির্বাচিত এলাকা (${chosenUpz}, ${district.nameBn})-এ ${horizonText} উজানের বৃষ্টিপাত ও নদীর পানি বৃদ্ধির কারণে বন্যার ঝুঁকি বাড়তে পারে। প্রয়োজনীয় প্রস্তুতি নেওয়ার পরামর্শ দেওয়া হচ্ছে।`
      : tier === 'moderate'
        ? `${chosenUpz}, ${district.nameBn} এলাকায় ${horizonText} মাঝারি বৃষ্টিপাতের সাথে নিম্নাঞ্চলে পানি জমতে পারে। নিয়মিত সতর্কবার্তা নজরে রাখুন।`
        : `${chosenUpz}, ${district.nameBn} এলাকায় ${horizonText} পরিস্থিতি তুলনামূলকভাবে স্বাভাবিক থাকার সম্ভাবনা রয়েছে।`;

  const labels =
    horizon === '24h'
      ? ['এখন', '+৪ ঘণ্টা', '+৮ ঘণ্টা', '+১২ ঘণ্টা', '+১৬ ঘণ্টা', '+২০ ঘণ্টা', '+২৪ ঘণ্টা']
      : horizon === '48h'
        ? ['এখন', '+৮ ঘণ্টা', '+১৬ ঘণ্টা', '+২৪ ঘণ্টা', '+৩২ ঘণ্টা', '+৪০ ঘণ্টা', '+৪৮ ঘণ্টা']
        : ['এখন', '+১২ ঘণ্টা', '+২৪ ঘণ্টা', '+৩৬ ঘণ্টা', '+৪৮ ঘণ্টা', '+৬০ ঘণ্টা', '+৭২ ঘণ্টা'];

  const rainfallSeries = labels.map((label, idx) => ({
    label,
    rainfall: Math.max(
      4,
      Math.round((rainfallMm24h / 3.4) * (0.65 + idx * 0.14) + ((hashSeed + idx * 7) % 9))
    ),
  }));

  const waterLevelSeries = labels.map((label, idx) => ({
    label,
    waterLevel: Number(
      (riverLevelM - 0.55 + idx * (tier === 'critical' || tier === 'high' ? 0.11 : 0.03)).toFixed(2)
    ),
    dangerLevel: dangerLevelM,
  }));

  const safetyActionsBn =
    tier === 'critical' || tier === 'high'
      ? [
          'গুরুত্বপূর্ণ দলিল, জাতীয় পরিচয়পত্র ও নগদ অর্থ পানি-নিরোধক ব্যাগে সংরক্ষণ করুন।',
          'নিরাপদ শুকনো খাবার, বিশুদ্ধ পানি ও প্রাথমিক চিকিৎসার ওষুধ হাতের কাছে রাখুন।',
          'পাকা ফসল থাকলে দ্রুত কেটে উঁচু স্থানে রাখুন এবং গবাদিপশু নিরাপদ স্থানে সরান।',
          'নিকটবর্তী আশ্রয়কেন্দ্রের অবস্থান ও যাতায়াতের পথ আগে থেকেই দেখে রাখুন।',
        ]
      : [
          'আবহাওয়া ও নদীর পানির পূর্বাভাস প্রতিদিন যাচাই করুন।',
          'বাড়ির চারপাশের পানি নিষ্কাশন নালা পরিষ্কার রাখুন।',
          'কৃষিজমির বীজতলা ও ফসল সুরক্ষায় উঁচু জমি চিহ্নিত করে রাখুন।',
        ];

  return {
    tier,
    tierLabelBn: tierMap[tier].label,
    colorHex: tierMap[tier].color,
    rainfallMm24h,
    rainfallMm72h,
    riverNameBn,
    zoneBn: details64.zoneBn,
    majorCropsBn: details64.majorCropsBn,
    riverLevelM,
    dangerLevelM,
    riverTrendBn,
    affectedAreasBn: upzList.slice(0, 4),
    explanationBn,
    aiFactorsBn: [
      {
        factor: 'উজান ও স্থানীয় বৃষ্টিপাত (ডেমো সূচক)',
        weightPct: 42,
        detail: `${horizonText} আনুমানিক ${toBnDigits(rainfallMm72h)} মি.মি. ক্রমবর্ধমান বৃষ্টিপাতের অনুমান বিবেচনা করা হয়েছে।`,
      },
      {
        factor: 'নদীর পানি ও বিপৎসীমার ব্যবধান',
        weightPct: 33,
        detail: `${riverNameBn} নদীতে ডেমো পানির স্তর ${toBnDigits(riverLevelM)} মিটার (বিপৎসীমা ${toBnDigits(dangerLevelM)} মিটার)।`,
      },
      {
        factor: 'ভূ-প্রকৃতি ও পূর্ববর্তী বন্যা প্রবণতা',
        weightPct: 25,
        detail: `${district.nameBn} জেলার নিম্নাঞ্চল, হাওর বা চরাঞ্চলের ঐতিহাসিক প্লাবন ঝুঁকির ধরন যুক্ত করা হয়েছে।`,
      },
    ],
    safetyActionsBn,
    rainfallSeries,
    waterLevelSeries,
  };
}

export const INITIAL_DONATION_CAMPAIGNS: DonationCampaignItem[] = [
  {
    id: 'don-food-relief',
    titleBn: 'বন্যার্তদের জন্য খাদ্য সহায়তা',
    descriptionBn:
      'পানিবন্দী পরিবারগুলোর জন্য চাল, ডাল, চিড়া, গুড়, তেল ও জরুরি শুকনো খাবারের প্যাকেট পৌঁছে দেওয়া।',
    imageUrl: '/src/assets/images/aid_food_packets_1795083896007.jpg',
    accentColor: '#FF914D',
    targetAmountBdt: 1500000,
    collectedAmountBdt: 1085000,
    supportersCount: 1420,
    categoryBn: 'খাদ্য ও পুষ্টি',
    allocatedSummaryBn: 'সিলেট, সুনামগঞ্জ ও কুড়িগ্রামে ২,১৭০টি খাদ্য প্যাকেট (ডেমো বরাদ্দ)',
    distributionPercent: 72,
    isDemoData: true,
  },
  {
    id: 'don-clean-water',
    titleBn: 'বিশুদ্ধ পানির ব্যবস্থা',
    descriptionBn:
      'প্লাবিত এলাকায় নিরাপদ পানীয় জলের জার, পানি বিশুদ্ধকরণ ট্যাবলেট ও পোর্টেবল ফিল্টার স্থাপন।',
    imageUrl: '/src/assets/images/aid_clean_water_1795083895415.jpg',
    accentColor: '#087EBD',
    targetAmountBdt: 900000,
    collectedAmountBdt: 684000,
    supportersCount: 965,
    categoryBn: 'বিশুদ্ধ পানি',
    allocatedSummaryBn: '৪৮টি ইউনিয়নে পোর্টেবল ফিল্টার ও পানি বিশুদ্ধকরণ কিট (ডেমো বরাদ্দ)',
    distributionPercent: 76,
    isDemoData: true,
  },
  {
    id: 'don-medical-aid',
    titleBn: 'জরুরি চিকিৎসা সহায়তা',
    descriptionBn:
      'পানিবাহিত রোগ প্রতিরোধে ওরস্যালাইন, প্রাথমিক চিকিৎসা কিট, জরুরি ওষুধ ও ভ্রাম্যমাণ স্বাস্থ্য ক্যাম্প।',
    imageUrl: '/src/assets/images/sylhet_delta_aerial_1795031918344.jpg',
    accentColor: '#EF5350',
    targetAmountBdt: 1200000,
    collectedAmountBdt: 732000,
    supportersCount: 812,
    categoryBn: 'স্বাস্থ্য ও চিকিৎসা',
    allocatedSummaryBn: '১৪টি অস্থায়ী মেডিকেল টিমের জন্য জরুরি ওষুধ সরবরাহ (ডেমো বরাদ্দ)',
    distributionPercent: 61,
    isDemoData: true,
  },
  {
    id: 'don-farmer-recovery',
    titleBn: 'ক্ষতিগ্রস্ত কৃষকদের পুনর্বাসন',
    descriptionBn:
      'বন্যার পানি নেমে যাওয়ার পর আমন ধানের চারা, সবজি বীজ ও সার দিয়ে ক্ষতিগ্রস্ত কৃষকদের সহায়তা।',
    imageUrl: '/src/assets/images/aid_agri_seedlings_1795083896258.jpg',
    accentColor: '#32B768',
    targetAmountBdt: 2000000,
    collectedAmountBdt: 1340000,
    supportersCount: 1680,
    categoryBn: 'কৃষি পুনর্বাসন',
    allocatedSummaryBn: '১,৮৫০ জন ক্ষুদ্র কৃষকের জন্য ধানের চারা ও বীজ সহায়তা (ডেমো বরাদ্দ)',
    distributionPercent: 67,
    isDemoData: true,
  },
  {
    id: 'don-family-essentials',
    titleBn: 'শিশু ও পরিবারের প্রয়োজনীয় সামগ্রী',
    descriptionBn:
      'শিশু খাদ্য, মশারি, সোলার টর্চলাইট, গামছা, সাবান ও নারী স্বাস্থ্য সুরক্ষা সামগ্রী বিতরণ।',
    imageUrl: '/src/assets/images/hero_delta_river_1795083895056.jpg',
    accentColor: '#8067E8',
    targetAmountBdt: 800000,
    collectedAmountBdt: 520000,
    supportersCount: 640,
    categoryBn: 'শিশু ও পরিবার সুরক্ষা',
    allocatedSummaryBn: '১,০৪০টি পরিবার ও শিশুর জন্য জরুরি হাইজিন প্যাকেট (ডেমো বরাদ্দ)',
    distributionPercent: 65,
    isDemoData: true,
  },
  {
    id: 'don-shelter-support',
    titleBn: 'আশ্রয়কেন্দ্র সহায়তা',
    descriptionBn:
      'বন্যা আশ্রয়কেন্দ্রে ত্রিপল, শুকনো রান্নার ব্যবস্থা, চার্জিং স্টেশন ও রাতের আলোর ব্যবস্থা।',
    imageUrl: '/src/assets/images/aid_food_packets_1795083896007.jpg',
    accentColor: '#16B8A6',
    targetAmountBdt: 1000000,
    collectedAmountBdt: 610000,
    supportersCount: 545,
    categoryBn: 'আশ্রয়কেন্দ্র উন্নয়ন',
    allocatedSummaryBn: '২২টি বিদ্যালয় ও কমিউনিটি আশ্রয়কেন্দ্রে ত্রিপল ও আলো (ডেমো বরাদ্দ)',
    distributionPercent: 61,
    isDemoData: true,
  },
];

export const INITIAL_FLOOD_ALERTS: FloodAlertItem[] = [
  {
    id: 'alt-1',
    severity: 'critical',
    severityLabelBn: 'অতি উচ্চ ঝুঁকি',
    districtId: 'sunamganj',
    upazila: 'তাহিরপুর ও জামালগঞ্জ',
    categoryBn: 'হাওর ও নদী অববাহিকা সতর্কতা',
    timestampBn: 'আজ · সকাল ০৯:৩০ (ডেমো)',
    explanationBn:
      'উজানে ভারী বর্ষণের প্রভাবে সুরমা ও যাদুকাটা অববাহিকায় পানি দ্রুত বৃদ্ধি পেতে পারে এবং নিম্নাঞ্চল প্লাবিত হওয়ার আশঙ্কা রয়েছে।',
    recommendedActionsBn: [
      'নিম্নাঞ্চলের পরিবারগুলোকে দ্রুত নিকটস্থ উঁচু আশ্রয়কেন্দ্রের প্রস্তুতি নিতে অনুরোধ করা হচ্ছে।',
      'ফসল ও গবাদিপশু নিরাপদ উঁচু স্থানে সরিয়ে রাখুন।',
    ],
    sourceLabelBn: 'ডেমো সতর্কতা সিমুলেশন',
    isDemoData: true,
  },
  {
    id: 'alt-2',
    severity: 'high',
    severityLabelBn: 'উচ্চ ঝুঁকি',
    districtId: 'kurigram',
    upazila: 'চিলমারী ও রৌমারী',
    categoryBn: 'নদী তীরবর্তী ও চরাঞ্চল সতর্কতা',
    timestampBn: 'আজ · সকাল ০৮:১৫ (ডেমো)',
    explanationBn:
      'ব্রহ্মপুত্র ও ধরলা নদীর পানির প্রবাহ বাড়ছে; চরাঞ্চলের কাঁচা রাস্তা ও নিচু জমি প্লাবিত হওয়ার সম্ভাবনা রয়েছে।',
    recommendedActionsBn: [
      'নৌ-চলাচলের সময় সাবধানতা অবলম্বন করুন এবং বিশুদ্ধ পানি সংরক্ষণ করুন।',
      'শিশু ও বয়স্কদের নিরাপদ স্থানে রাখুন।',
    ],
    sourceLabelBn: 'ডেমো সতর্কতা সিমুলেশন',
    isDemoData: true,
  },
  {
    id: 'alt-3',
    severity: 'moderate',
    severityLabelBn: 'সতর্ক থাকুন',
    districtId: 'feni',
    upazila: 'ফুলগাজী ও পরশুরাম',
    categoryBn: 'বৃষ্টিপাত ও বাঁধ পর্যবেক্ষণ',
    timestampBn: 'গতকাল · বিকাল ০৫:০০ (ডেমো)',
    explanationBn:
      'মুহুরী ও ফেনী নদী সংলগ্ন এলাকায় মাঝারি থেকে ভারী বৃষ্টিপাত অব্যাহত থাকলে পানি বাড়তে পারে।',
    recommendedActionsBn: [
      'বাঁধ ও স্লুইস গেটের আশপাশে পানি জমার খবর পেলে কমিউনিটি রিপোর্ট পাঠান।',
    ],
    sourceLabelBn: 'ডেমো সতর্কতা সিমুলেশন',
    isDemoData: true,
  },
  {
    id: 'alt-4',
    severity: 'normal',
    severityLabelBn: 'পরিস্থিতি স্বাভাবিক',
    districtId: 'rajshahi',
    upazila: 'গোদাগাড়ী ও পবা',
    categoryBn: 'নিয়মিত পর্যবেক্ষণ',
    timestampBn: 'আজ · সকাল ০৭:০০ (ডেমো)',
    explanationBn:
      'পদ্মা নদীর এই অংশে পানির স্তর বিপৎসীমার নিচে ও স্বাভাবিক পর্যায়ে রয়েছে।',
    recommendedActionsBn: [
      'দৈনন্দিন কৃষি ও যাতায়াত কার্যক্রম স্বাভাবিকভাবে চালানো যাবে, তবে পূর্বাভাস অনুসরণ করুন।',
    ],
    sourceLabelBn: 'ডেমো সতর্কতা সিমুলেশন',
    isDemoData: true,
  },
];

export const INITIAL_COMMUNITY_REPORTS: CommunityFloodReport[] = [
  {
    id: 'REP-2026-101',
    divisionId: 'sylhet',
    districtId: 'sunamganj',
    upazila: 'তাহিরপুর',
    villageArea: 'দক্ষিণ শ্রীপুর বাজার সংলগ্ন',
    category: 'রাস্তা ডুবে গেছে',
    description: 'রাতভর বৃষ্টির কারণে ইউনিয়ন সংযোগ সড়কের প্রায় ২০০ মিটার অংশে হাঁটু পানি জমেছে।',
    reportedAt: '২০২৬-১১-১৯T০৭:৩০:০০Z',
    status: 'Verified',
    reporterName: 'মাহবুব আলম (ডেমো)',
    isDemoData: true,
  },
  {
    id: 'REP-2026-102',
    divisionId: 'rangpur',
    districtId: 'kurigram',
    upazila: 'চিলমারী',
    villageArea: 'অষ্টমীর চর',
    category: 'পানি বৃদ্ধি',
    description: 'চরের নিচু অংশে ব্রহ্মপুত্রের পানি দ্রুত প্রবেশ করছে, গবাদিপশু সরানো জরুরি।',
    reportedAt: '২০২৬-১১-১৯T০৬:১০:০০Z',
    status: 'Under review',
    reporterName: 'সালমা খাতুন (ডেমো)',
    isDemoData: true,
  },
  {
    id: 'REP-2026-103',
    divisionId: 'chattogram',
    districtId: 'feni',
    upazila: 'ফুলগাজী',
    villageArea: 'মুন্সিরহাট পূর্বপাড়া',
    category: 'ফসলের ক্ষতি',
    description: 'নিম্নাঞ্চলের সবজি ও বীজতলায় পানি জমে চারার ক্ষতি হতে শুরু করেছে।',
    reportedAt: '২০২৬-১১-১৮T১৬:৪৫:০০Z',
    status: 'Pending verification',
    reporterName: 'জাহিদুল ইসলাম (ডেমো)',
    isDemoData: true,
  },
  {
    id: 'REP-2026-104',
    divisionId: 'sylhet',
    districtId: 'sylhet',
    upazila: 'কোম্পানীগঞ্জ',
    villageArea: 'ইসলামপুর পশ্চিম',
    category: 'বিশুদ্ধ পানির সংকট',
    description: 'টিউবওয়েল ডুবে যাওয়ায় এলাকায় বিশুদ্ধ পানির সংকট দেখা দিয়েছে; অস্থায়ী ফিল্টার স্থাপিত হয়েছে।',
    reportedAt: '২০২৬-১১-১৮T১২:২০:০০Z',
    status: 'Resolved',
    reporterName: 'আরিফুল হক (ডেমো)',
    isDemoData: true,
  },
];

export const INITIAL_EMERGENCY_REQUESTS: EmergencyHelpRequest[] = [
  {
    id: 'EMG-9041',
    requesterName: 'রফিক মিয়া (ডেমো)',
    phone: '০১৭XX-XXX৪১২',
    districtId: 'sunamganj',
    upazila: 'জামালগঞ্জ',
    locationDescription: 'সাচনা বাজার নদীর ঘাট সংলগ্ন পশ্চিম পাড়া',
    emergencyType: 'বিশুদ্ধ পানি',
    peopleCount: 18,
    description: 'চারটি পরিবারের নলকূপ পানিতে তলিয়ে যাওয়ায় জরুরি বিশুদ্ধ পানি প্রয়োজন।',
    status: 'Coordinating (Demo)',
    createdAt: '২০২৬-১১-১৯T০৮:০০:০০Z',
    isDemoData: true,
  },
  {
    id: 'EMG-9038',
    requesterName: 'হালিমা বেগম (ডেমো)',
    phone: '০১৮XX-XXX৭৮৯',
    districtId: 'kurigram',
    upazila: 'উলিপুর',
    locationDescription: 'হাতীয়া ইউনিয়ন স্কুল সংলগ্ন',
    emergencyType: 'আশ্রয়কেন্দ্র',
    peopleCount: 7,
    description: 'বাড়িতে পানি ঢুকে যাওয়ায় বয়স্ক ও শিশুসহ আশ্রয়কেন্দ্রে যাওয়ার সহায়তা প্রয়োজন।',
    status: 'Received (Demo)',
    createdAt: '২০২৬-১১-১৯T০৬:৪৫:০০Z',
    isDemoData: true,
  },
];

export const INITIAL_VOLUNTEERS: VolunteerProfile[] = [
  {
    id: 'vol-1',
    nameBn: 'তানভীর আহমেদ',
    phoneMasked: '০১৭XX-XXX৩১১',
    districtId: 'sylhet',
    upazila: 'সিলেট সদর',
    skills: ['নৌকা উদ্ধার সমন্বয়', 'প্রাথমিক চিকিৎসা', 'ত্রাণ প্যাকেজিং'],
    preferredCategory: 'উদ্ধার ও আশ্রয় সহায়তা',
    availability: 'সক্রিয়',
    missionsCompleted: 14,
    isDemoData: true,
  },
  {
    id: 'vol-2',
    nameBn: 'নুসরাত জাহান মিম',
    phoneMasked: '০১৯XX-XXX৫২৪',
    districtId: 'sunamganj',
    upazila: 'তাহিরপুর',
    skills: ['নারী ও শিশু স্বাস্থ্য', 'বিশুদ্ধ পানি বিতরণ', 'তথ্য যাচাই'],
    preferredCategory: 'চিকিৎসা ও বিশুদ্ধ পানি',
    availability: 'সক্রিয়',
    missionsCompleted: 11,
    isDemoData: true,
  },
  {
    id: 'vol-3',
    nameBn: 'মেহেদী হাসান রনি',
    phoneMasked: '০১৬XX-XXX৮৯০',
    districtId: 'kurigram',
    upazila: 'চিলমারী',
    skills: ['কৃষি সহায়তা', 'বীজতলা সংরক্ষণ', 'জরুরি যোগাযোগ'],
    preferredCategory: 'কৃষি পুনর্বাসন',
    availability: 'প্রস্তুত',
    missionsCompleted: 9,
    isDemoData: true,
  },
  {
    id: 'vol-4',
    nameBn: 'সুমাইয়া আক্তার',
    phoneMasked: '০১৮XX-XXX২০৫',
    districtId: 'feni',
    upazila: 'ফুলগাজী',
    skills: ['আশ্রয়কেন্দ্র ব্যবস্থাপনা', 'শিশু সুরক্ষা', 'খাদ্য বিতরণ'],
    preferredCategory: 'খাদ্য ও আশ্রয়কেন্দ্র',
    availability: 'প্রস্তুত',
    missionsCompleted: 7,
    isDemoData: true,
  },
];

export const SAMPLE_EMERGENCY_FACILITIES = [
  {
    type: 'আশ্রয়কেন্দ্র',
    name: 'তাহিরপুর সরকারি মডেল উচ্চ বিদ্যালয় আশ্রয়কেন্দ্র (ডেমো)',
    district: 'সুনামগঞ্জ',
    capacity: '৪৫০ জন (নমুনা)',
    status: 'খোলা আছে (ডেমো)',
  },
  {
    type: 'চিকিৎসা সহায়তা',
    name: 'চিলমারী ভ্রাম্যমাণ নদী-স্বাস্থ্য কেন্দ্র (ডেমো)',
    district: 'কুড়িগ্রাম',
    capacity: 'ওরস্যালাইন ও প্রাথমিক চিকিৎসা',
    status: 'সক্রিয় (ডেমো)',
  },
  {
    type: 'ত্রাণ বিতরণ কেন্দ্র',
    name: 'সিলেট সদর কমিউনিটি ত্রাণ ডিপো (ডেমো)',
    district: 'সিলেট',
    capacity: '১,২০০ খাদ্য ও পানি প্যাকেট',
    status: 'চালু আছে (ডেমো)',
  },
  {
    type: 'স্বেচ্ছাসেবক দল',
    name: 'যমুনা চরাঞ্চল দ্রুত সাড়াদান দল — ৪ (ডেমো)',
    district: 'সিরাজগঞ্জ',
    capacity: '১২ জন প্রশিক্ষিত স্বেচ্ছাসেবক',
    status: 'প্রস্তুত (ডেমো)',
  },
];

export const PREPAREDNESS_GUIDES = [
  {
    id: 'prep-before',
    title: 'বন্যার আগে করণীয়',
    color: '#087EBD',
    summary: 'বর্ষার শুরুতেই পরিবার, প্রয়োজনীয় কাগজপত্র ও খাবারের আগাম ব্যবস্থা নিন।',
    points: [
      'জাতীয় পরিচয়পত্র, জমির দলিল ও শিক্ষাসনদ পলিথিন বা পানি-নিরোধক ব্যাগে ভরে রাখুন।',
      'চিড়া, মুড়ি, গুড়, বিস্কুট, মোমবাতি, ম্যাচ ও শুকনো জ্বালানি মজুত রাখুন।',
      'বাড়ির বৈদ্যুতিক সুইচ ও তার নিরাপদ উচ্চতায় আছে কি না পরীক্ষা করুন।',
    ],
  },
  {
    id: 'prep-during',
    title: 'বন্যার সময় করণীয়',
    color: '#FF914D',
    summary: 'পানি বাড়তে থাকলে আতঙ্কিত না হয়ে নিরাপত্তা ও স্বাস্থ্যবিধি মেনে চলুন।',
    points: [
      'ঘরে পানি প্রবেশ করলে দ্রুত মূল বৈদ্যুতিক সংযোগ (মেইন সুইচ) বন্ধ করে দিন।',
      'শুধুমাত্র ফোটানো পানি বা বিশুদ্ধকরণ ট্যাবলেট দেওয়া পানি পান করুন।',
      'সাপ ও পোকামাকড়ের উপদ্রব থেকে বাঁচতে মশারি ও টর্চ ব্যবহার করুন।',
    ],
  },
  {
    id: 'prep-after',
    title: 'বন্যার পরে করণীয়',
    color: '#16B8A6',
    summary: 'পানি নেমে যাওয়ার পর বাড়ি পরিষ্কার ও রোগ প্রতিরোধে বিশেষ যত্ন নিন।',
    points: [
      'বসতবাড়ি ও নলকূপের গোড়া ব্লিচিং পাউডার বা জীবাণুনাশক দিয়ে পরিষ্কার করুন।',
      'ডায়রিয়া, চর্মরোগ বা জ্বর দেখা দিলে দ্রুত নিকটস্থ স্বাস্থ্যকেন্দ্রে যান।',
      'পচা খাবার ও বন্যার পানিতে ভেজা শাকসবজি খাওয়া থেকে বিরত থাকুন।',
    ],
  },
  {
    id: 'prep-water',
    title: 'নিরাপদ পানি ও স্যানিটেশন',
    color: '#21A9E8',
    summary: 'দূষিত পানির মাধ্যমে রোগ ছড়ানো ঠেকাতে পরিচ্ছন্নতা অত্যন্ত জরুরি।',
    points: [
      'পানি অন্তত ১০-১৫ মিনিট ভালোভাবে ফুটিয়ে ঠান্ডা করে পান করুন।',
      'প্রতি লিটার পরিষ্কার পানিতে পরিমাণমতো পানি বিশুদ্ধকরণ ট্যাবলেট ব্যবহার করুন।',
      'নলকূপের মুখ প্লাস্টিক দিয়ে বেঁধে উঁচু করে রাখুন যেন বন্যার পানি না ঢোকে।',
    ],
  },
  {
    id: 'prep-vulnerable',
    title: 'শিশু ও বয়স্কদের সুরক্ষা',
    color: '#8067E8',
    summary: 'দুর্যোগকালে শিশু, গর্ভবতী মা ও প্রবীণদের নিরাপত্তা অগ্রাধিকার দিন।',
    points: [
      'শিশুদের চোখের আড়াল হতে দেবেন না এবং বন্যার পানিতে নামতে নিষেধ করুন।',
      'বয়স্কদের নিয়মিত ওষুধ ও চশমা আলাদা ব্যাগে সবসময় সাথে রাখুন।',
      'গর্ভবতী মায়েদের জন্য আগেই নিকটস্থ স্বাস্থ্যকর্মীর যোগাযোগ নম্বর সংরক্ষণ করুন।',
    ],
  },
  {
    id: 'prep-livestock',
    title: 'গবাদিপশুর সুরক্ষা',
    color: '#FFC857',
    summary: 'হাঁস-মুরগি ও গরু-ছাগল বাঁচাতে আগাম উঁচু মাচা ও গো-খাদ্যের ব্যবস্থা করুন।',
    points: [
      'বন্যার আগেই খড়, ভুসি ও শুকনো গো-খাদ্য উঁচু মাচায় তুলে রাখুন।',
      'পানি উঠলে গবাদিপশু বাঁধ খুলে উঁচু রাস্তা বা পশু আশ্রয়কেন্দ্রে নিয়ে যান।',
      'বন্যার পর রোগ প্রতিরোধে পশুচিকিৎসকের পরামর্শে টিকা দিন।',
    ],
  },
  {
    id: 'prep-agri',
    title: 'কৃষি পুনরুদ্ধার',
    color: '#32B768',
    summary: 'পানি নামার পর দ্রুত পরবর্তী ফসলের প্রস্তুতি নিতে বিজ্ঞানসম্মত পরামর্শ মানুন।',
    points: [
      'জমির পানি নিষ্কাশন করে মাটির অবস্থা অনুযায়ী নাবী আমন বা স্বল্পমেয়াদী সবজি বেছে নিন।',
      'উপজেলা কৃষি অফিস ও ভাসমান বীজতলার সহায়তা সম্পর্কে খোঁজ নিন।',
      'ক্ষতিগ্রস্ত ফসলের ছবি ও তথ্য সংরক্ষণ করে কৃষি সহায়তা পোর্টালে জমা দিন।',
    ],
  },
];

export const PREPAREDNESS_CHECKLIST = [
  'জরুরি কাগজপত্র (এনআইডি, দলিল) পানি-নিরোধক ব্যাগে সংরক্ষণ করেছি',
  'কমপক্ষে ৩ দিনের শুকনো খাবার ও বিশুদ্ধ পানি মজুত রেখেছি',
  'প্রাথমিক চিকিৎসার ওষুধ, ওরস্যালাইন ও টর্চলাইট প্রস্তুত আছে',
  'নিকটস্থ আশ্রয়কেন্দ্র ও উঁচু রাস্তার অবস্থান পরিবারের সবাই জানি',
  'উপজেলা কৃষি বা দুর্যোগ সহায়তা হেল্পলাইন নম্বর (৯৯৯ / ১০৯০) লিখে রেখেছি',
  'গবাদিপশু ও ফসল সরানোর জন্য নিরাপদ উঁচু জায়গা ঠিক করে রেখেছি',
];
