import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Bot,
  Calculator,
  Camera,
  CheckCircle2,
  CloudRain,
  Coins,
  FileCheck2,
  HandHelping,
  MapPin,
  PhoneCall,
  Send,
  Sparkles,
  Sprout,
  Upload,
} from 'lucide-react';
import { PortalShell } from '../components/PortalShell';
import { useAuth } from '../context/AuthContext';
import { useSystem } from '../context/SystemContext';
import { getDistrictDetails64 } from '../data/districtProfiles64';
import {
  formatBdt,
  getUpazilasForDistrict,
  toBnDigits,
} from '../data/demoFloodData';
import {
  DEMO_RELIEF_DISBURSEMENT_EXAMPLES,
  LAND_UNIT_LABELS,
  RELIEF_TIERS_GUIDE,
  calculateFarmerReliefEntitlement,
  type LandUnit,
} from '../data/farmerReliefRules';
import { apiRequest } from '../lib/api';
import type {
  FarmLocation,
  FarmerAssistanceApplication,
  FarmerClaim,
  PredictAiForecastResult,
  ReliefCampaign,
} from '../types';
import { DataIntegrityBadge } from '../components/DataIntegrityBadge';

type KrishiTab =
  | 'relief-calc'
  | 'assessment'
  | 'crop-vision'
  | 'recovery-ai'
  | 'farms-claims';

const CROP_OPTIONS = [
  'আমন ধান (বর্ষাকালীন)',
  'বোরো ধান',
  'আউশ ধান',
  'শাকসবজি ও চারা',
  'পাট ও ভুট্টা',
];

const STAGE_OPTIONS = [
  'বীজতলা / চারা রোপণ পর্যায়',
  'বৃদ্ধি ও কুশি গজানো পর্যায়',
  'থোড় বা ফুল আসার পর্যায়',
  'পাকা ও কাটার উপযোগী পর্যায়',
];

const DAMAGE_OPTIONS = [
  { pct: 25, labelBn: '২৫% — আংশিক ক্ষতি (জমি ডুবে গেছে)' },
  { pct: 50, labelBn: '৫০% — মাঝারি ক্ষতি (অর্ধেক ফসল নষ্ট)' },
  { pct: 75, labelBn: '৭৫% — গুরুতর ক্ষতি (অধিকাংশ ফসল নষ্ট)' },
  { pct: 100, labelBn: '১০০% — সম্পূর্ণ ক্ষতি (পুরো ফসল তলিয়ে গেছে)' },
];

export function FarmerPortalPage() {
  const [searchParams] = useSearchParams();
  const { user, loginDemoRole } = useAuth();
  const { districts, liveTelemetry } = useSystem();

  const initialDist = searchParams.get('district') || 'sunamganj';

  const [activeTab, setActiveTab] = useState<KrishiTab>('relief-calc');
  const [farms, setFarms] = useState<FarmLocation[]>([]);
  const [claims, setClaims] = useState<FarmerClaim[]>([]);
  const [campaigns, setCampaigns] = useState<ReliefCampaign[]>([]);
  const [applications, setApplications] = useState<FarmerAssistanceApplication[]>([]);

  // Section 1: Relief & Compensation Calculator state
  const [calcDistrictId, setCalcDistrictId] = useState(initialDist);
  const [calcUpazila, setCalcUpazila] = useState('তাহিরপুর');
  const [landInput, setLandInput] = useState('50');
  const [landUnit, setLandUnit] = useState<LandUnit>('decimal');
  const [calcCrop, setCalcCrop] = useState(CROP_OPTIONS[0]);
  const [damagePct, setDamagePct] = useState(75);
  const [payoutChannel, setPayoutChannel] = useState('বিকাশ (bKash)');
  const [calcFarmerName, setCalcFarmerName] = useState('');
  const [calcMobile, setCalcMobile] = useState('');
  const [calcSubmitting, setCalcSubmitting] = useState(false);
  const [calcSubmitMsg, setCalcSubmitMsg] = useState('');

  // Section 2: Crop Flood Risk Assessment state
  const [assessDistrictId, setAssessDistrictId] = useState(initialDist);
  const [assessUpazila, setAssessUpazila] = useState('তাহিরপুর');
  const [assessCrop, setAssessCrop] = useState(CROP_OPTIONS[0]);
  const [assessStage, setAssessStage] = useState(STAGE_OPTIONS[1]);
  const [assessPredict, setAssessPredict] = useState<PredictAiForecastResult | null>(null);
  const [assessmentLoading, setAssessmentLoading] = useState(false);
  const [assessmentError, setAssessmentError] = useState('');

  // Section 3: Crop Image Analysis state
  const [visionCrop, setVisionCrop] = useState(CROP_OPTIONS[0]);
  const [visionNote, setVisionNote] = useState('');
  const [visionPreview, setVisionPreview] = useState<string | null>(null);
  const [visionBase64, setVisionBase64] = useState<string | undefined>(undefined);
  const [visionMime, setVisionMime] = useState<string | undefined>(undefined);
  const [visionLoading, setVisionLoading] = useState(false);
  const [visionResult, setVisionResult] = useState<{
    conditionBn: string;
    confidenceLabelBn: string;
    severityBn: string;
    adviceStepsBn: string[];
    disclaimerBn: string;
  } | null>(null);

  // Section 4: Crop Recovery Assistant state
  const [recoveryPrompt, setRecoveryPrompt] = useState('');
  const [recoveryAnswer, setRecoveryAnswer] = useState<string | null>(null);
  const [recoveryLoading, setRecoveryLoading] = useState(false);

  // Section 5: Farm Registration & Claims state
  const [farmName, setFarmName] = useState('');
  const [farmDistrictId, setFarmDistrictId] = useState(initialDist);
  const [farmUpazila, setFarmUpazila] = useState('তাহিরপুর');
  const [farmAcres, setFarmAcres] = useState('1.5');
  const [farmCrop, setFarmCrop] = useState(CROP_OPTIONS[0]);
  const [farmMsg, setFarmMsg] = useState('');

  const [claimFarmId, setClaimFarmId] = useState('');
  const [claimDate, setClaimDate] = useState('2026-06-20');
  const [claimDesc, setClaimDesc] = useState('');
  const [claimMsg, setClaimMsg] = useState('');
  const [applyCampaignId, setApplyCampaignId] = useState('');
  const [applyMobile, setApplyMobile] = useState('');
  const [applyMsg, setApplyMsg] = useState('');

  useEffect(() => {
    const qDist = searchParams.get('district');
    if (qDist && districts.some((d) => d.id === qDist)) {
      setCalcDistrictId(qDist);
      setAssessDistrictId(qDist);
      setFarmDistrictId(qDist);
    }
  }, [searchParams, districts]);

  const loadFarmerData = async () => {
    try {
      const [fRes, cRes, cmpRes, appRes] = await Promise.all([
        apiRequest<{ farms: FarmLocation[] }>('/api/farms'),
        apiRequest<{ claims: FarmerClaim[] }>('/api/claims'),
        apiRequest<{ campaigns: ReliefCampaign[] }>('/api/relief/campaigns'),
        apiRequest<{ applications: FarmerAssistanceApplication[] }>('/api/relief/applications'),
      ]);
      setFarms(fRes.farms);
      setClaims(cRes.claims);
      setCampaigns(cmpRes.campaigns);
      setApplications(appRes.applications);
      if (!claimFarmId && fRes.farms.length > 0) {
        setClaimFarmId(fRes.farms[0].id);
      }
      if (!applyCampaignId && cmpRes.campaigns.length > 0) {
        setApplyCampaignId(cmpRes.campaigns[0].id);
      }
    } catch {
      // ignore transient load error
    }
  };

  useEffect(() => {
    loadFarmerData();
  }, []);

  const calcDistrict = districts.find((d) => d.id === calcDistrictId);
  const calcUpazilas = useMemo(
    () => getUpazilasForDistrict(calcDistrictId, calcDistrict?.nameBn),
    [calcDistrictId, calcDistrict]
  );

  useEffect(() => {
    if (calcUpazilas.length > 0 && !calcUpazilas.includes(calcUpazila)) {
      setCalcUpazila(calcUpazilas[0]);
    }
  }, [calcUpazilas, calcUpazila]);

  const calcLive = useMemo(
    () => liveTelemetry?.districtsLive?.find((d) => d.districtId === calcDistrictId) ?? null,
    [liveTelemetry, calcDistrictId]
  );

  const entitlement = useMemo(
    () =>
      calculateFarmerReliefEntitlement({
        amount: Number(landInput) || 1,
        unit: landUnit,
        cropType: calcCrop,
        damagePercent: damagePct,
      }),
    [landInput, landUnit, calcCrop, damagePct]
  );

  const assessDistrict = districts.find((d) => d.id === assessDistrictId);
  const assessUpazilas = useMemo(
    () => getUpazilasForDistrict(assessDistrictId, assessDistrict?.nameBn),
    [assessDistrictId, assessDistrict]
  );

  useEffect(() => {
    if (assessUpazilas.length > 0 && !assessUpazilas.includes(assessUpazila)) {
      setAssessUpazila(assessUpazilas[0]);
    }
  }, [assessUpazilas, assessUpazila]);

  const assessLive = useMemo(
    () => liveTelemetry?.districtsLive?.find((d) => d.districtId === assessDistrictId) ?? null,
    [liveTelemetry, assessDistrictId]
  );

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    setAssessPredict(null); setAssessmentError(''); setAssessmentLoading(true);
    apiRequest<PredictAiForecastResult>(`/api/predict-ai/forecast/${assessDistrictId}`, { signal: controller.signal, timeoutMs: 45000 })
      .then(res => { if (!cancelled) setAssessPredict(res); })
      .catch(error => { if (!cancelled) setAssessmentError(error instanceof Error ? error.message : 'পূর্বাভাস পাওয়া যায়নি।'); })
      .finally(() => { if (!cancelled) setAssessmentLoading(false); });
    return () => { cancelled = true; controller.abort(); };
  }, [assessDistrictId]);

  const assessProfile = useMemo(() => {
    if (!assessDistrict) return null;
    const forecast = assessPredict?.districtId === assessDistrictId ? assessPredict : null;
    const tier = forecast?.horizons[1]?.riskTier;
    return { tier, colorHex: tier === 'RED' ? '#DC2626' : tier === 'ORANGE' ? '#EA580C' : tier === 'YELLOW' ? '#A16207' : tier === 'GREEN' ? '#087EBD' : '#64748B' };
  }, [assessDistrict, assessDistrictId, assessPredict]);

  const cropStageGuidance = useMemo(() => {
    if (!assessProfile) return null;
    const tier = assessProfile.tier;
    return {
      exposureBn: !tier ? 'তথ্য অপর্যাপ্ত—ঝুঁকি মূল্যায়িত নয়' : tier === 'RED' || tier === 'ORANGE' ? 'বর্ধিত নদী-প্রবাহ নজরদারি (পরীক্ষামূলক)' : 'নদী-প্রবাহ সূচক কম; ফসল নিরাপদ থাকার নিশ্চয়তা নয়',
      mainRisksBn: !tier ? 'বর্তমান ইনপুট ছাড়া স্থানীয় ফসলের ঝুঁকি অনুমান করা হয়নি।' : `${assessCrop}-এর ${assessStage} পর্যায়ের ক্ষতি এই জেলা-স্তরের নদীর মডেল দিয়ে নিশ্চিত করা যায় না। জমির উচ্চতা, পানির গভীরতা ও মাঠপর্যায়ের তথ্য প্রয়োজন।`,
      preparationBn: 'স্থানীয় কৃষি কর্মকর্তা ও সরকারি পূর্বাভাসের তথ্য মিলিয়ে প্রস্তুতি নিন। এই সূচক একা ফসল কাটা, সার বা ওষুধ ব্যবহারের সিদ্ধান্ত দেয় না।',
      recoveryBn: 'পানি নেমে যাওয়ার পর জমির প্রকৃত অবস্থা ও ফসলের লক্ষণ দেখে উপজেলা কৃষি কর্মকর্তার পরামর্শ নিন।',
    };
  }, [assessProfile, assessCrop, assessStage]);

  const handleSubmitCalculatedRelief = async (e: React.FormEvent) => {
    e.preventDefault();
    setCalcSubmitMsg('');
    const dist = calcDistrict;
    if (!dist) return;
    const cleanName = calcFarmerName.trim() || user?.name || 'কৃষক বন্ধু';
    const cleanPhone = calcMobile.trim() || '০১৭XXXXXXXX';

    setCalcSubmitting(true);
    try {
      // 1. Register the plot
      const farmRes = await apiRequest<{ farm: FarmLocation }>('/api/farms', {
        method: 'POST',
        body: JSON.stringify({
          farmerName: cleanName,
          districtId: calcDistrictId,
          upazila: calcUpazila,
          lat: dist.lat,
          lng: dist.lng,
          landAreaAcres: entitlement.acres,
          cropType: calcCrop,
        }),
      });

      // 2. Submit quantified relief/compensation claim
      const summaryNote = `${toBnDigits(entitlement.decimals)} শতাংশ (${toBnDigits(
        entitlement.acres
      )} একর) জমিতে ${calcCrop}-এর ${toBnDigits(entitlement.damagePercent)}% ক্ষতি। প্রাপ্য হিসাব: নগদ ${formatBdt(
        entitlement.cashGrantBdt
      )}, বীজ ${toBnDigits(entitlement.seedKg)} কেজি, সার ${toBnDigits(
        entitlement.fertilizerKg
      )} কেজি, চাল ${toBnDigits(entitlement.foodRiceKg)} কেজি (${payoutChannel}, মোবাইল: ${cleanPhone})`;

      const claimRes = await apiRequest<{ claim: FarmerClaim }>('/api/claims', {
        method: 'POST',
        body: JSON.stringify({
          farmId: farmRes.farm.id,
          reportedEventDate: new Date().toISOString().slice(0, 10),
          description: summaryNote,
          damagedAreaAcres: Number(
            ((entitlement.acres * entitlement.damagePercent) / 100).toFixed(2)
          ),
          damageType: `${toBnDigits(entitlement.damagePercent)}% প্লাবন ক্ষতি`,
        }),
      });

      setCalcSubmitMsg(
        `আপনার ত্রাণ ও অর্থ সহায়তার আবেদন সফলভাবে জমা হয়েছে! আবেদন নম্বর: ${claimRes.claim.id} · প্রাক্কলিত সহায়তা: ${formatBdt(
          entitlement.cashGrantBdt
        )} (${payoutChannel})`
      );
      setCalcFarmerName('');
      await loadFarmerData();
    } catch (err) {
      setCalcSubmitMsg(
        err instanceof Error ? err.message : 'আবেদন জমা দেওয়া যায়নি, আবার চেষ্টা করুন।'
      );
    } finally {
      setCalcSubmitting(false);
    }
  };

  const handleCropImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setVisionPreview(dataUrl);
      const comma = dataUrl.indexOf(',');
      if (comma > -1) {
        setVisionBase64(dataUrl.slice(comma + 1));
        setVisionMime(file.type || 'image/jpeg');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyzeCropImage = async (e: React.FormEvent) => {
    e.preventDefault();
    setVisionLoading(true);
    setVisionResult(null);
    try {
      const res = await apiRequest<{
        result: {
          conditionBn: string;
          confidenceLabelBn: string;
          severityBn: string;
          adviceStepsBn: string[];
          disclaimerBn: string;
        };
      }>('/api/ai/crop-vision', {
        method: 'POST',
        body: JSON.stringify({
          cropType: visionCrop,
          note: visionNote,
          imageBase64: visionBase64,
          mimeType: visionMime,
        }),
      });
      setVisionResult(res.result);
    } catch {
      setVisionResult({
        conditionBn: `${visionCrop} ফসলে জলাবদ্ধতাজনিত পাতা হলুদ হওয়া লক্ষণ দেখা গেছে (ডেমো বিশ্লেষণ)।`,
        confidenceLabelBn: 'AI বিশ্লেষণ — ডেমো ডেটা',
        severityBn: 'মাঝারি পর্যবেক্ষণ',
        adviceStepsBn: [
          'জমির জমে থাকা পানি দ্রুত সরানোর ব্যবস্থা নিন।',
          'উপ-সহকারী কৃষি কর্মকর্তার পরামর্শ ছাড়া অতিরিক্ত কীটনাশক দেবেন না।',
        ],
        disclaimerBn: 'এটি প্রাথমিক AI মূল্যায়ন মাত্র, চূড়ান্ত রোগ নির্ণয় নয়।',
      });
    } finally {
      setVisionLoading(false);
    }
  };

  const handleRecoveryQuery = async (question: string) => {
    const q = question.trim();
    if (!q) return;
    setRecoveryPrompt(q);
    setRecoveryLoading(true);
    try {
      const res = await apiRequest<{ answerBn: string }>('/api/ai/assistant', {
        method: 'POST',
        body: JSON.stringify({
          message: `কৃষি ও ফসল সহায়তা প্রশ্ন (${assessCrop}): ${q}`,
          districtId: assessDistrictId,
          pageContext: 'krishi-shield',
        }),
      });
      setRecoveryAnswer(res.answerBn);
    } catch {
      setRecoveryAnswer(
        'বন্যার পর জমি থেকে পানি নেমে গেলে দ্রুত আগাছা ও পচা পাতা সরিয়ে ফেলুন এবং উপজেলা কৃষি অফিস থেকে নাবী আমন বা স্বল্পমেয়াদী সবজি বীজের পরামর্শ নিন।'
      );
    } finally {
      setRecoveryLoading(false);
    }
  };

  const handleRegisterFarm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFarmMsg('');
    const dist = districts.find((d) => d.id === farmDistrictId);
    if (!farmName.trim() || !dist) {
      setFarmMsg('দয়া করে কৃষকের নাম ও জেলা লিখুন।');
      return;
    }
    try {
      await apiRequest('/api/farms', {
        method: 'POST',
        body: JSON.stringify({
          farmerName: farmName,
          districtId: farmDistrictId,
          upazila: farmUpazila,
          lat: dist.lat,
          lng: dist.lng,
          landAreaAcres: Number(farmAcres) || 1.5,
          cropType: farmCrop,
        }),
      });
      setFarmMsg('আপনার জমি সফলভাবে নিবন্ধিত হয়েছে! নিচের তালিকায় ঝুঁকির ফলাফল দেখুন।');
      setFarmName('');
      await loadFarmerData();
    } catch (err) {
      setFarmMsg(err instanceof Error ? err.message : 'জমি নিবন্ধন করা যায়নি।');
    }
  };

  const handleSubmitClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setClaimMsg('');
    try {
      const res = await apiRequest<{ claim: FarmerClaim }>('/api/claims', {
        method: 'POST',
        body: JSON.stringify({
          farmId: claimFarmId,
          reportedEventDate: claimDate,
          description: claimDesc,
        }),
      });
      setClaimMsg(`ক্ষয়ক্ষতির আবেদন জমা হয়েছে! আবেদন নম্বর: ${res.claim.id}`);
      setClaimDesc('');
      await loadFarmerData();
    } catch (err) {
      setClaimMsg(err instanceof Error ? err.message : 'আবেদন জমা দেওয়া যায়নি।');
    }
  };

  const handleApplyRelief = async (e: React.FormEvent) => {
    e.preventDefault();
    setApplyMsg('');
    try {
      const res = await apiRequest<{ application: FarmerAssistanceApplication }>(
        '/api/relief/apply',
        {
          method: 'POST',
          body: JSON.stringify({
            campaignId: applyCampaignId,
            farmerName: user?.name || 'কৃষক বন্ধু (ডেমো)',
            districtId: assessDistrictId,
            upazila: assessUpazila,
            mobileNumber: applyMobile || '০১৭XXXXXXXX',
          }),
        }
      );
      setApplyMsg(`বীজ ও সার সহায়তার আবেদন গৃহীত হয়েছে! নম্বর: ${res.application.id}`);
      await loadFarmerData();
    } catch (err) {
      setApplyMsg(err instanceof Error ? err.message : 'আবেদন সম্পন্ন হয়নি।');
    }
  };

  const farmDistrict = districts.find((d) => d.id === farmDistrictId);
  const farmUpazilas = useMemo(
    () => getUpazilasForDistrict(farmDistrictId, farmDistrict?.nameBn),
    [farmDistrictId, farmDistrict]
  );

  useEffect(() => {
    if (farmUpazilas.length > 0 && !farmUpazilas.includes(farmUpazila)) {
      setFarmUpazila(farmUpazilas[0]);
    }
  }, [farmUpazilas, farmUpazila]);

  return (
    <PortalShell
      pageTitle="পৃষ্ঠা ২: কৃষক ও ত্রাণ সহায়তা পোর্টাল (কৃষি শিল্ড)"
      pageSubtitle="কতটুকু জমিতে কত টাকা, বীজ, সার ও খাদ্য ত্রাণ পাবেন তার হিসাব, লাইভ আবহাওয়া ও ফসলের AI সুরক্ষা"
      accentGradient="from-[#15803D] via-[#16B8A6] to-[#087EBD]"
      pageContext="krishi-shield"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Welcome & 5 Clean Tabs */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#102A43]">
                স্বাগতম! আপনার জমি ও ফসলের ত্রাণ হিসাব এবং সর্বশেষ তথ্য এখানে দেখুন।
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                শতাংশ, বিঘা বা একর অনুযায়ী প্রাপ্য আর্থিক সহায়তা ও উপকরণের পূর্ণ হিসাব + সরাসরি আবেদন সুবিধা।
              </p>
            </div>
            {!user && (
              <button
                type="button"
                onClick={() => loginDemoRole('farmer')}
                className="px-4 py-2 rounded-xl bg-[#32B768] text-white text-xs font-bold hover:bg-[#2AA25A] shrink-0 cursor-pointer"
              >
                ডেমো কৃষক হিসেবে লগইন করুন
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { id: 'relief-calc', label: 'ত্রাণ ও টাকা হিসাব (জমি অনুযায়ী)', icon: Calculator },
              { id: 'assessment', label: 'ফসলের ঝুঁকি ও লাইভ আবহাওয়া', icon: CloudRain },
              { id: 'crop-vision', label: 'ফসলের ছবি বিশ্লেষণ (AI)', icon: Camera },
              { id: 'recovery-ai', label: 'কৃষি পুনরুদ্ধার সহায়ক', icon: Bot },
              {
                id: 'farms-claims',
                label: `জমি ও আবেদন ট্র্যাকার (${toBnDigits(farms.length + claims.length)})`,
                icon: MapPin,
              },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id as KrishiTab)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    activeTab === t.id
                      ? 'bg-[#15803D] text-white shadow-xs'
                      : 'bg-[#F4F8FC] text-[#102A43] border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* TAB 1: FARMER RELIEF & CASH ENTITLEMENT CALCULATOR */}
        {activeTab === 'relief-calc' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Calculator Form */}
              <form
                onSubmit={handleSubmitCalculatedRelief}
                className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4"
              >
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="text-lg font-bold text-[#102A43] inline-flex items-center gap-2">
                      <Coins className="w-5 h-5 text-[#15803D]" />
                      কতটুকু জমিতে কত টাকা ও ত্রাণ পাবেন?
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      আপনার জমির পরিমাণ ও ক্ষতির মাত্রা দিন — তাৎক্ষণিক হিসাব দেখুন ও আবেদন করুন
                    </p>
                  </div>
                </div>

                {/* Live District Info Strip */}
                {calcDistrict && (
                  <div className="p-3 rounded-xl bg-[#E6F4FC] border border-[#21A9E8]/30 text-xs flex flex-wrap items-center justify-between gap-2">
                    <span>
                      <strong>{calcDistrict.nameBn}:</strong>{' '}
                      {calcLive?.temperatureC != null
                        ? `${toBnDigits(calcLive.temperatureC)}° সে., বৃষ্টি ২৪ঘণ্টা ${toBnDigits(
                            calcLive.rain24hMm ?? 0
                          )} মি.মি.`
                        : 'লাইভ তথ্য লোড হচ্ছে'}
                    </span>
                    <span className="font-bold text-[#087EBD]">
                      নদী: {getDistrictDetails64(calcDistrict.id, calcDistrict.nameBn).riversBn}
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold text-[#102A43] mb-1">জেলা (সব ৬৪ জেলা)</label>
                    <select
                      value={calcDistrictId}
                      onChange={(e) => setCalcDistrictId(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#F4F8FC] border border-slate-200"
                    >
                      {districts.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.nameBn} ({d.divisionBn})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#102A43] mb-1">উপজেলা</label>
                    <select
                      value={calcUpazila}
                      onChange={(e) => setCalcUpazila(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#F4F8FC] border border-slate-200"
                    >
                      {calcUpazilas.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold text-[#102A43] mb-1">জমির পরিমাণ</label>
                    <input
                      type="number"
                      min="1"
                      step="0.5"
                      value={landInput}
                      onChange={(e) => setLandInput(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-bold text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#102A43] mb-1">জমির একক বেছে নিন</label>
                    <select
                      value={landUnit}
                      onChange={(e) => setLandUnit(e.target.value as LandUnit)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#F4F8FC] border border-slate-200 font-semibold"
                    >
                      {(Object.keys(LAND_UNIT_LABELS) as LandUnit[]).map((u) => (
                        <option key={u} value={u}>
                          {LAND_UNIT_LABELS[u].labelBn}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Instant Unit Conversion Pill Bar */}
                <div className="p-2.5 rounded-xl bg-[#F0FDF4] border border-emerald-200 text-xs text-[#15803D] font-bold flex flex-wrap gap-x-4 gap-y-1">
                  <span>সমতুল্য জমি: {toBnDigits(entitlement.decimals)} শতাংশ</span>
                  <span>·</span>
                  <span>{toBnDigits(entitlement.bighas)} বিঘা</span>
                  <span>·</span>
                  <span>{toBnDigits(entitlement.acres)} একর</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold text-[#102A43] mb-1">ক্ষতিগ্রস্ত ফসলের ধরন</label>
                    <select
                      value={calcCrop}
                      onChange={(e) => setCalcCrop(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#F4F8FC] border border-slate-200"
                    >
                      {CROP_OPTIONS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#102A43] mb-1">বন্যার ক্ষতির মাত্রা</label>
                    <select
                      value={damagePct}
                      onChange={(e) => setDamagePct(Number(e.target.value))}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#F4F8FC] border border-slate-200"
                    >
                      {DAMAGE_OPTIONS.map((opt) => (
                        <option key={opt.pct} value={opt.pct}>
                          {opt.labelBn}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold text-[#102A43] mb-1">কৃষকের নাম</label>
                    <input
                      type="text"
                      value={calcFarmerName}
                      onChange={(e) => setCalcFarmerName(e.target.value)}
                      placeholder="যেমন: রহিমা বেগম"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#102A43] mb-1">মোবাইল নম্বর</label>
                    <input
                      type="tel"
                      value={calcMobile}
                      onChange={(e) => setCalcMobile(e.target.value)}
                      placeholder="০১৭XXXXXXXX"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#102A43] mb-1">টাকা গ্রহণের মাধ্যম</label>
                    <select
                      value={payoutChannel}
                      onChange={(e) => setPayoutChannel(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#F4F8FC] border border-slate-200"
                    >
                      {entitlement.payoutChannelSuggestionsBn.map((ch) => (
                        <option key={ch} value={ch}>
                          {ch}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {calcSubmitMsg && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900">
                    {calcSubmitMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={calcSubmitting}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-[#15803D] via-[#32B768] to-[#16B8A6] text-white text-sm font-bold shadow-md hover:opacity-95 cursor-pointer"
                >
                  {calcSubmitting
                    ? 'আবেদন জমা হচ্ছে...'
                    : 'এই হিসাবে ত্রাণ ও অর্থ সহায়তার আবেদন জমা দিন'}
                </button>
              </form>

              {/* Calculated Result Showcase */}
              <section className="lg:col-span-6 space-y-4">
                <div className="rounded-2xl bg-gradient-to-br from-[#102A43] via-[#087EBD] to-[#16B8A6] text-white p-6 shadow-lg space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs text-sky-200 font-semibold">
                        {entitlement.tierLabelBn} ({entitlement.tierRangeBn})
                      </div>
                      <h3 className="text-lg sm:text-xl font-bold mt-0.5">
                        সম্ভাব্য মোট প্রাপ্য সহায়তা ও ত্রাণ প্যাকেজ
                      </h3>
                    </div>
                    <span className="px-3 py-1 rounded-xl bg-white/15 border border-white/25 text-xs font-bold">
                      ডেমো নির্দেশিকা
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="p-4 rounded-xl bg-white/15 backdrop-blur-xs border border-white/20">
                      <div className="text-xs text-sky-100">নগদ অর্থ সহায়তা</div>
                      <div className="text-2xl sm:text-3xl font-extrabold text-[#FFC857] mt-1 tabular-nums">
                        {formatBdt(entitlement.cashGrantBdt)}
                      </div>
                      <div className="text-[11px] text-white/85 mt-0.5">
                        {payoutChannel} মাধ্যমে
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-white/15 backdrop-blur-xs border border-white/20">
                      <div className="text-xs text-sky-100">বিনামূল্যে বীজ ও সার</div>
                      <div className="text-xl sm:text-2xl font-bold mt-1 tabular-nums">
                        {toBnDigits(entitlement.seedKg)} কেজি বীজ
                      </div>
                      <div className="text-xs text-emerald-200 font-semibold mt-0.5">
                        + {toBnDigits(entitlement.fertilizerKg)} কেজি সার
                      </div>
                    </div>

                    <div className="col-span-2 sm:col-span-1 p-4 rounded-xl bg-white/15 backdrop-blur-xs border border-white/20">
                      <div className="text-xs text-sky-100">পরিবার খাদ্য ত্রাণ</div>
                      <div className="text-xl font-bold mt-1 tabular-nums">
                        {toBnDigits(entitlement.foodRiceKg)} কেজি চাল
                      </div>
                      <div className="text-[11px] text-white/90 mt-0.5">
                        + {toBnDigits(entitlement.foodPulseKg)} কেজি ডাল,{' '}
                        {toBnDigits(entitlement.cookingOilLiters)} লি. তেল
                      </div>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-black/20 border border-white/15 text-xs space-y-1.5">
                    <div className="font-bold text-[#FFC857]">অতিরিক্ত সুবিধা ও যাচাই প্রক্রিয়া:</div>
                    <p className="text-white/95">• {entitlement.creditSupportBn}</p>
                    {entitlement.verificationStepsBn.map((st, idx) => (
                      <p key={idx} className="text-sky-100">
                        {st}
                      </p>
                    ))}
                  </div>
                </div>

                {/* Tier Policy Guide Table */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
                  <h4 className="text-base font-bold text-[#102A43]">
                    জমির স্তর অনুযায়ী সরকারি ও মানবিক ত্রাণ নীতিমালা (গাইড ও ডেমো)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {RELIEF_TIERS_GUIDE.map((tier) => (
                      <div
                        key={tier.id}
                        className={`p-3.5 rounded-xl border transition-all ${
                          entitlement.tierId === tier.id
                            ? 'bg-[#F0FDF4] border-[#15803D] ring-2 ring-[#32B768]/30'
                            : 'bg-[#F8FBFF] border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-bold text-[#102A43]">{tier.titleBn}</span>
                          <span
                            className="px-2 py-0.5 rounded-md text-white text-[10px] font-bold shrink-0"
                            style={{ backgroundColor: tier.badgeColor }}
                          >
                            {tier.cashRangeBn}
                          </span>
                        </div>
                        <div className="text-[#087EBD] font-semibold mb-1">{tier.landRangeBn}</div>
                        <div className="text-slate-700">• {tier.agriInputsBn}</div>
                        <div className="text-slate-700">• {tier.foodAidBn}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            </div>

            {/* Demo + Submitted Farmers Disbursement Examples */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-lg font-bold text-[#102A43]">
                    কৃষক ত্রাণ বিতরণের নমুনা ও জমাকৃত আবেদন তালিকা
                  </h3>
                  <p className="text-xs text-slate-600">
                    ডেমো তথ্য ও আপনার জমাকৃত আবেদন — কোন কৃষক কত জমি অনুযায়ী কত টাকা ও উপকরণ পেয়েছেন তা দেখুন
                  </p>
                </div>
                <span className="text-xs font-bold text-[#15803D]">
                  মোট সংরক্ষিত দাবি: {toBnDigits(claims.length)}টি
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                {DEMO_RELIEF_DISBURSEMENT_EXAMPLES.map((ex) => (
                  <div
                    key={ex.id}
                    className="p-4 rounded-xl bg-[#F4F8FC] border border-slate-200 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-bold text-[#102A43] text-sm">{ex.farmerNameBn}</span>
                      <span className="text-[10px] font-bold text-[#087EBD]">{ex.id}</span>
                    </div>
                    <div className="text-slate-600">{ex.locationBn}</div>
                    <div className="p-2.5 rounded-lg bg-white border border-slate-200/80 space-y-1">
                      <div>
                        জমি: <strong>{ex.landSummaryBn}</strong> ({toBnDigits(ex.damagePct)}% ক্ষতি)
                      </div>
                      <div className="text-base font-extrabold text-[#15803D]">
                        অনুমোদিত: {formatBdt(ex.approvedCashBdt)}
                      </div>
                      <div className="text-[11px] text-slate-600">{ex.inputsSummaryBn}</div>
                    </div>
                    <div className="flex items-center justify-between pt-1 text-[11px]">
                      <span className="text-slate-500">{ex.channelBn}</span>
                      <span className="font-bold text-[#087EBD]">{ex.statusBn}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: CROP FLOOD RISK ASSESSMENT */}
        {activeTab === 'assessment' && assessProfile && cropStageGuidance && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
              <h3 className="text-base font-bold text-[#102A43] inline-flex items-center gap-2">
                <Sprout className="w-5 h-5 text-[#32B768]" />
                ফসল ও এলাকার তথ্য নির্বাচন করুন
              </h3>
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-[#102A43] mb-1">জেলা</label>
                  <select
                    value={assessDistrictId}
                    onChange={(e) => setAssessDistrictId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#F4F8FC] border border-slate-200"
                  >
                    {districts.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.nameBn} ({d.divisionBn})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#102A43] mb-1">উপজেলা</label>
                  <select
                    value={assessUpazila}
                    onChange={(e) => setAssessUpazila(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#F4F8FC] border border-slate-200"
                  >
                    {assessUpazilas.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#102A43] mb-1">ফসলের ধরন</label>
                  <select
                    value={assessCrop}
                    onChange={(e) => setAssessCrop(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#F4F8FC] border border-slate-200"
                  >
                    {CROP_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#102A43] mb-1">
                    রোপণ বা ফসলের বর্তমান পর্যায়
                  </label>
                  <select
                    value={assessStage}
                    onChange={(e) => setAssessStage(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#F4F8FC] border border-slate-200"
                  >
                    {STAGE_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <div className="text-[11px] text-[#087EBD] font-semibold">
                    লাইভ আবহাওয়া ও কৃষি শিল্ড মূল্যায়ন
                  </div>
                  <h3 className="text-xl font-bold text-[#102A43]">
                    {assessUpazila}, {assessDistrict?.nameBn} — {assessCrop}
                  </h3>
                </div>
                <span
                  className="px-3 py-1.5 rounded-xl text-white text-xs font-bold"
                  style={{ backgroundColor: assessProfile.colorHex }}
                >
                  {cropStageGuidance.exposureBn}
                </span>
              </div>

              {assessmentLoading && <p role="status" className="text-xs text-slate-600">সাম্প্রতিক ইনপুট যাচাই হচ্ছে…</p>}
              {assessmentError && <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{assessmentError}</p>}
              {assessLive && (
                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-[#F4F8FC] border border-slate-200">
                    <div className="text-slate-500">তাপমাত্রা (লাইভ)</div>
                    <div className="font-bold text-sm text-[#102A43]">
                      {toBnDigits(assessLive.temperatureC ?? '—')}° সে.
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F4F8FC] border border-slate-200">
                    <div className="text-slate-500">২৪ ঘণ্টা বৃষ্টি</div>
                    <div className="font-bold text-sm text-[#087EBD]">
                      {toBnDigits(assessLive.rain24hMm ?? '—')} মি.মি.
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F4F8FC] border border-slate-200">
                    <div className="text-slate-500">নদীর প্রবাহ (GloFAS)</div>
                    <div className="font-bold text-sm text-[#15803D]">
                      {toBnDigits(assessLive.currentDischargeM3s ?? '—')} m³/s
                    </div>
                  </div>
                </div>
              )}

              {!assessmentLoading && assessPredict?.districtId === assessDistrictId && (
                <div className="p-3.5 rounded-xl bg-[#F8FBFF] border border-sky-200 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-[#087EBD]">
                      Predict AI: পরীক্ষামূলক জেলা-স্তরের দৈনিক নদীর প্রবাহ
                    </span>
                    <DataIntegrityBadge status="MODEL OUTPUT" compact />
                  </div>
                  <div className="grid grid-cols-3 gap-2 tabular-nums">
                    {assessPredict.horizons.map((h) => (
                      <div key={h.horizon} className="p-2.5 rounded-lg bg-white border border-slate-200">
                        <div className="text-[11px] text-slate-500">{h.labelBn}</div>
                        <div className="font-extrabold text-[#102A43]">
                          স্কোর {toBnDigits(h.riskScore0to100)}/১০০ ({h.riskTier})
                        </div>
                        <div className="text-[10px] text-slate-600">
                          বৃষ্টি {toBnDigits(h.forecastRainMm)} মি.মি.
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200/70 space-y-1">
                  <div className="font-bold text-[#102A43]">সম্ভাব্য ফসল ঝুঁকি</div>
                  <p className="text-slate-700 leading-relaxed">{cropStageGuidance.mainRisksBn}</p>
                </div>
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200/70 space-y-1">
                  <div className="font-bold text-[#32B768]">আগাম প্রস্তুতি</div>
                  <p className="text-slate-700 leading-relaxed">{cropStageGuidance.preparationBn}</p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#E6F4FC] border border-[#21A9E8]/30 text-xs space-y-1">
                <div className="font-bold text-[#087EBD]">বন্যার পর পুনরুদ্ধার পরামর্শ</div>
                <p className="text-[#102A43] leading-relaxed">{cropStageGuidance.recoveryBn}</p>
              </div>
            </section>
          </div>
        )}

        {/* TAB 3: CROP IMAGE ANALYSIS */}
        {activeTab === 'crop-vision' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
              <h3 className="text-base font-bold text-[#102A43] inline-flex items-center gap-2">
                <Camera className="w-5 h-5 text-[#087EBD]" />
                ক্ষতিগ্রস্ত বা রোগাক্রান্ত ফসলের ছবি দিন
              </h3>
              <form onSubmit={handleAnalyzeCropImage} className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-semibold text-[#102A43] mb-1">ফসলের ধরন</label>
                  <select
                    value={visionCrop}
                    onChange={(e) => setVisionCrop(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#F4F8FC] border border-slate-200"
                  >
                    {CROP_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#102A43] mb-1">
                    ফসলের ছবি আপলোড করুন (ঐচ্ছিক)
                  </label>
                  <label className="flex flex-col items-center justify-center gap-2 p-5 rounded-2xl bg-[#F4F8FC] border-2 border-dashed border-slate-300 hover:border-[#087EBD] cursor-pointer text-center">
                    <Upload className="w-6 h-6 text-[#087EBD]" />
                    <span className="font-semibold text-[#102A43]">ছবি নির্বাচন করতে ক্লিক করুন</span>
                    <span className="text-[11px] text-slate-500">
                      JPG বা PNG ছবি (ছবি না দিলেও নমুনা বিশ্লেষণ দেখা যাবে)
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleCropImageSelect}
                    />
                  </label>
                  {visionPreview && (
                    <img
                      src={visionPreview}
                      alt="আপলোডকৃত ফসলের ছবি"
                      className="mt-3 w-full h-40 object-cover rounded-xl border border-slate-200"
                    />
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-[#102A43] mb-1">
                    কী সমস্যা দেখছেন? (যেমন: পাতা হলুদ, গোড়া পচা)
                  </label>
                  <textarea
                    rows={2}
                    value={visionNote}
                    onChange={(e) => setVisionNote(e.target.value)}
                    placeholder="যেমন: ৩ দিন পানিতে ডুবে থাকার পর পাতা পচে যাচ্ছে..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>

                <button
                  type="submit"
                  disabled={visionLoading}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-[#087EBD] to-[#32B768] text-white font-bold cursor-pointer"
                >
                  {visionLoading ? 'AI বিশ্লেষণ করছে...' : 'ছবি বিশ্লেষণ করুন (AI)'}
                </button>
              </form>
            </section>

            <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
              {visionResult ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <span className="text-xs font-bold text-[#8067E8]">
                      {visionResult.confidenceLabelBn}
                    </span>
                    <span className="px-3 py-1 rounded-lg bg-amber-100 text-amber-900 text-xs font-bold">
                      {visionResult.severityBn}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#102A43] leading-relaxed">
                    {visionResult.conditionBn}
                  </p>
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-[#32B768]">করণীয় পরামর্শ:</div>
                    {visionResult.adviceStepsBn.map((step, i) => (
                      <div
                        key={i}
                        className="p-3 rounded-xl bg-[#F4F8FC] border border-slate-200/70 text-xs text-[#102A43] flex items-start gap-2"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#32B768] shrink-0 mt-0.5" />
                        <span>{step}</span>
                      </div>
                    ))}
                  </div>
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
                    {visionResult.disclaimerBn}
                  </div>
                </>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center py-10 space-y-2 text-slate-500">
                  <Sparkles className="w-9 h-9 text-[#21A9E8]" />
                  <div className="font-bold text-sm text-[#102A43]">
                    AI ফসল পর্যবেক্ষণ ফলাফল এখানে দেখা যাবে
                  </div>
                  <p className="text-xs max-w-md">
                    বাম পাশ থেকে আপনার ফসলের ধরন বেছে নিন এবং ছবি বা লক্ষণ লিখে &ldquo;ছবি বিশ্লেষণ করুন&rdquo; বোতামে ক্লিক করুন।
                  </p>
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 4: AI CROP RECOVERY ASSISTANT */}
        {activeTab === 'recovery-ai' && (
          <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#32B768]/15 text-[#32B768] flex items-center justify-center">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#102A43]">
                  কৃষি পুনরুদ্ধার AI সহায়ক (সহজ বাংলায় পরামর্শ)
                </h3>
                <p className="text-xs text-slate-500">
                  বন্যার পর জমি তৈরি, পরবর্তী ফসল নির্বাচন ও পশুখাদ্য নিয়ে যেকোনো প্রশ্ন করুন
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                'বন্যার পানি নামার পর কোন ফসল দ্রুত চাষ করা যায়?',
                'পানিতে ডোবা ধানের বীজতলা নষ্ট হলে কী করব?',
                'বন্যার পর সবজির জমিতে কী কী সার প্রয়োজন?',
                'গবাদিপশুর খাদ্য ও সুরক্ষার উপায় কী?',
              ].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleRecoveryQuery(q)}
                  className="px-3 py-1.5 rounded-xl bg-[#F4F8FC] border border-slate-200 text-xs font-semibold text-[#102A43] hover:border-[#32B768] cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleRecoveryQuery(recoveryPrompt);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={recoveryPrompt}
                onChange={(e) => setRecoveryPrompt(e.target.value)}
                placeholder="আপনার কৃষি বিষয়ক প্রশ্নটি বাংলায় লিখুন..."
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm"
              />
              <button
                type="submit"
                disabled={recoveryLoading}
                className="px-5 py-2.5 rounded-xl bg-[#32B768] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{recoveryLoading ? 'ভাবছে...' : 'জিজ্ঞাসা করুন'}</span>
              </button>
            </form>

            {recoveryAnswer && (
              <div className="p-4 rounded-2xl bg-[#F0FBF4] border border-[#32B768]/30 text-xs sm:text-sm text-[#102A43] leading-relaxed whitespace-pre-line">
                <div className="text-[11px] font-bold text-[#32B768] mb-1">
                  AI কৃষি পরামর্শ — সহায়ক তথ্য
                </div>
                {recoveryAnswer}
              </div>
            )}
          </section>
        )}

        {/* TAB 5: FARM REGISTRATION, CLAIMS & SEED RELIEF TRACKER */}
        {activeTab === 'farms-claims' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
                <h3 className="text-base font-bold text-[#102A43]">নতুন জমি নিবন্ধন করুন</h3>
                <form onSubmit={handleRegisterFarm} className="space-y-3 text-xs">
                  <div>
                    <label className="block font-semibold mb-1">কৃষকের নাম *</label>
                    <input
                      type="text"
                      value={farmName}
                      onChange={(e) => setFarmName(e.target.value)}
                      placeholder="যেমন: আব্দুল করিম মিয়া"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-semibold mb-1">জেলা</label>
                      <select
                        value={farmDistrictId}
                        onChange={(e) => setFarmDistrictId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-[#F4F8FC] border border-slate-200"
                      >
                        {districts.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.nameBn}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">উপজেলা</label>
                      <select
                        value={farmUpazila}
                        onChange={(e) => setFarmUpazila(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-[#F4F8FC] border border-slate-200"
                      >
                        {farmUpazilas.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-semibold mb-1">জমির পরিমাণ (একর)</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0.1"
                        value={farmAcres}
                        onChange={(e) => setFarmAcres(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">ফসলের ধরন</label>
                      <select
                        value={farmCrop}
                        onChange={(e) => setFarmCrop(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-[#F4F8FC] border border-slate-200"
                      >
                        {CROP_OPTIONS.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  {farmMsg && (
                    <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-900">{farmMsg}</div>
                  )}
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-[#32B768] text-white font-bold cursor-pointer"
                  >
                    জমি নিবন্ধন করুন
                  </button>
                </form>
              </section>

              <section className="lg:col-span-7 space-y-3">
                <h3 className="text-base font-bold text-[#102A43]">নিবন্ধিত জমি ও ঝুঁকি অবস্থা</h3>
                {farms.map((f) => {
                  const distName =
                    districts.find((d) => d.id === f.districtId)?.nameBn ?? f.districtId;
                  return (
                    <div
                      key={f.id}
                      className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-[#102A43]">
                          {f.farmerName} — {distName}, {f.upazila}
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-[#E6F4FC] text-[#087EBD] font-bold">
                          {f.assessment.potentialExposure === 'High Exposure'
                            ? 'উচ্চ প্লাবন ঝুঁকি'
                            : f.assessment.potentialExposure === 'Moderate Exposure'
                              ? 'মাঝারি ঝুঁকি'
                              : 'কম / স্বাভাবিক'}
                        </span>
                      </div>
                      <div className="text-slate-600">
                        ফসল: {f.cropType} · জমি: {toBnDigits(f.landAreaAcres)} একর (
                        {toBnDigits(Math.round(f.landAreaAcres * 100))} শতাংশ)
                      </div>
                      <p className="text-slate-700 bg-[#F4F8FC] p-2.5 rounded-xl">
                        {f.assessment.recommendedActionBn}
                      </p>
                    </div>
                  );
                })}
              </section>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Seed & Fertilizer Aid Application */}
              <section className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
                <h3 className="text-base font-bold text-[#102A43] inline-flex items-center gap-2">
                  <HandHelping className="w-5 h-5 text-[#087EBD]" />
                  বীজ, সার ও কৃষি সহায়তার আবেদন
                </h3>
                <form onSubmit={handleApplyRelief} className="space-y-3 text-xs">
                  <div>
                    <label className="block font-semibold mb-1">সহায়তা কার্যক্রম বাছাই করুন</label>
                    <select
                      value={applyCampaignId}
                      onChange={(e) => setApplyCampaignId(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#F4F8FC] border border-slate-200"
                    >
                      {campaigns.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.titleBn}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">মোবাইল নম্বর</label>
                    <input
                      type="tel"
                      value={applyMobile}
                      onChange={(e) => setApplyMobile(e.target.value)}
                      placeholder="০১৭XXXXXXXX"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200"
                    />
                  </div>
                  {applyMsg && (
                    <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-900">{applyMsg}</div>
                  )}
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-[#087EBD] text-white font-bold cursor-pointer"
                  >
                    সহায়তার আবেদন জমা দিন
                  </button>
                </form>

                <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
                  <div className="font-bold text-[#102A43]">স্থানীয় কৃষি সহায়তা ডিরেক্টরি:</div>
                  <div className="p-3 rounded-xl bg-[#F4F8FC] flex items-center justify-between">
                    <span>কৃষি কল সেন্টার (সরকারি)</span>
                    <strong className="text-[#087EBD] inline-flex items-center gap-1">
                      <PhoneCall className="w-3.5 h-3.5" /> ১৬১২৩
                    </strong>
                  </div>
                  {applications.length > 0 && (
                    <div className="text-[11px] text-emerald-800 font-semibold">
                      জমাকৃত বীজ-সার আবেদন: {toBnDigits(applications.length)}টি
                    </div>
                  )}
                </div>
              </section>

              {/* Crop Loss Claim Reporting & Tracking */}
              <section className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
                <h3 className="text-base font-bold text-[#102A43] inline-flex items-center gap-2">
                  <FileCheck2 className="w-5 h-5 text-[#FF914D]" />
                  ফসল ক্ষয়ক্ষতি ও ত্রাণ দাবি তালিকা
                </h3>
                <form onSubmit={handleSubmitClaim} className="space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-semibold mb-1">নিবন্ধিত জমি</label>
                      <select
                        value={claimFarmId}
                        onChange={(e) => setClaimFarmId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-[#F4F8FC] border border-slate-200"
                      >
                        {farms.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.farmerName} ({f.upazila})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">ঘটনার তারিখ</label>
                      <input
                        type="date"
                        value={claimDate}
                        onChange={(e) => setClaimDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">ক্ষয়ক্ষতির বিবরণ</label>
                    <textarea
                      rows={2}
                      value={claimDesc}
                      onChange={(e) => setClaimDesc(e.target.value)}
                      placeholder="কত একর বা শতাংশ ফসল তলিয়ে গেছে তা লিখুন..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-200"
                    />
                  </div>
                  {claimMsg && (
                    <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-900">{claimMsg}</div>
                  )}
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-[#FF914D] text-white font-bold cursor-pointer"
                  >
                    ক্ষয়ক্ষতি প্রতিবেদন পাঠান
                  </button>
                </form>

                <div className="space-y-2 max-h-56 overflow-y-auto pt-2 border-t border-slate-100">
                  {claims.map((c) => (
                    <div
                      key={c.id}
                      className="p-3 rounded-xl bg-[#F4F8FC] border border-slate-200 text-xs flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[#102A43]">
                          {c.farmerName} · {c.upazila} ({toBnDigits(c.landAreaAcres)} একর)
                        </div>
                        <div className="text-slate-600 line-clamp-2">{c.description}</div>
                      </div>
                      <span className="px-2 py-1 rounded-md bg-white border border-slate-200 font-bold text-[#087EBD] shrink-0">
                        {c.status === 'Verified'
                          ? 'যাচাইকৃত'
                          : c.status === 'Assistance Approved'
                            ? 'ত্রাণ অনুমোদিত'
                            : c.status === 'Under Review'
                              ? 'পর্যালোচনাধীন'
                              : 'জমাকৃত'}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        )}
      </div>
    </PortalShell>
  );
}
