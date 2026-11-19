import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Ambulance,
  CheckCircle2,
  Droplets,
  FileWarning,
  HeartHandshake,
  Home,
  LifeBuoy,
  MapPin,
  PhoneCall,
  Send,
  ShieldCheck,
  Sliders,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ClimateHealthAdminPanel } from '../components/ClimateHealthAdminPanel';
import { PortalShell } from '../components/PortalShell';
import { RescueOptimizerPanel } from '../components/RescueOptimizerPanel';
import { useAuth } from '../context/AuthContext';
import { useSystem } from '../context/SystemContext';
import {
  SAMPLE_EMERGENCY_FACILITIES,
  formatBdt,
  getUpazilasForDistrict,
  toBnDigits,
} from '../data/demoFloodData';
import { apiRequest } from '../lib/api';
import type {
  CommunityFloodReport,
  CommunityProblemCategory,
  DemoDonationReceipt,
  DonationCampaignItem,
  EmergencyHelpRequest,
  EmergencyHelpType,
  FarmerClaim,
  VolunteerProfile,
} from '../types';

export type ReliefTab = 'emergency' | 'donate' | 'community' | 'admin';

const EMERGENCY_CARDS: Array<{
  type: EmergencyHelpType;
  desc: string;
  gradient: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    type: 'উদ্ধার সহায়তা',
    desc: 'নৌকা বা ভেলা দিয়ে পানিবন্দী মানুষকে নিরাপদ স্থানে উদ্ধার।',
    gradient: 'from-[#DC2626] to-[#EF5350]',
    icon: LifeBuoy,
  },
  {
    type: 'আশ্রয়কেন্দ্র',
    desc: 'পানিবন্দী পরিবার, শিশু ও বয়স্কদের নিরাপদ আশ্রয়কেন্দ্রে স্থানান্তর।',
    gradient: 'from-[#087EBD] to-[#21A9E8]',
    icon: Home,
  },
  {
    type: 'খাদ্য সহায়তা',
    desc: 'শুকনো খাবার, চাল-ডাল, চিড়া, গুড় ও জরুরি খাদ্য প্যাকেট অনুরোধ।',
    gradient: 'from-[#EA580C] to-[#FFC857]',
    icon: Utensils,
  },
  {
    type: 'বিশুদ্ধ পানি',
    desc: 'পানীয় জলের জার, পানি বিশুদ্ধকরণ ট্যাবলেট ও নলকূপ সহায়তা।',
    gradient: 'from-[#0D9488] to-[#21A9E8]',
    icon: Droplets,
  },
  {
    type: 'চিকিৎসা সহায়তা',
    desc: 'ওরস্যালাইন, জ্বর/ডায়রিয়ার ওষুধ ও প্রাথমিক চিকিৎসা দলের সহায়তা।',
    gradient: 'from-[#6D28D9] to-[#8067E8]',
    icon: Ambulance,
  },
];

const COMMUNITY_CATEGORIES: CommunityProblemCategory[] = [
  'পানি বৃদ্ধি',
  'রাস্তা ডুবে গেছে',
  'ঘরবাড়িতে পানি',
  'ফসলের ক্ষতি',
  'বাঁধ ভেঙে গেছে',
  'বিশুদ্ধ পানির সংকট',
  'আশ্রয়ের প্রয়োজন',
  'অন্যান্য',
];

const PRESET_AMOUNTS = [100, 200, 500, 1000, 2500];
const PAYMENT_METHODS: Array<'bKash' | 'Nagad' | 'Rocket' | 'Bank transfer'> = [
  'bKash',
  'Nagad',
  'Rocket',
  'Bank transfer',
];

export function ReliefHubPage({ initialTab = 'emergency' }: { initialTab?: ReliefTab }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, loginDemoRole } = useAuth();
  const { districts } = useSystem();

  const tabParam = searchParams.get('tab') as ReliefTab | null;
  const distParam = searchParams.get('district') || 'sunamganj';

  const [activeTab, setActiveTab] = useState<ReliefTab>(tabParam || initialTab);

  useEffect(() => {
    if (tabParam && ['emergency', 'donate', 'community', 'admin'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  const switchTab = (tab: ReliefTab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  // Emergency state
  const [requests, setRequests] = useState<EmergencyHelpRequest[]>([]);
  const [emgName, setEmgName] = useState('');
  const [emgPhone, setEmgPhone] = useState('');
  const [emgDistrictId, setEmgDistrictId] = useState(distParam);
  const [emgUpazila, setEmgUpazila] = useState('তাহিরপুর');
  const [emgLocation, setEmgLocation] = useState('');
  const [emgType, setEmgType] = useState<EmergencyHelpType>('উদ্ধার সহায়তা');
  const [emgPeople, setEmgPeople] = useState(4);
  const [emgDesc, setEmgDesc] = useState('');
  const [emgSubmitting, setEmgSubmitting] = useState(false);
  const [emgResult, setEmgResult] = useState<string>('');

  // Donation state
  const [campaigns, setCampaigns] = useState<DonationCampaignItem[]>([]);
  const [receipts, setReceipts] = useState<DemoDonationReceipt[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [donateCampaignId, setDonateCampaignId] = useState('');
  const [donateAmount, setDonateAmount] = useState(500);
  const [donateCustomAmount, setDonateCustomAmount] = useState('');
  const [donorName, setDonorName] = useState('');
  const [donorPhone, setDonorPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<
    'bKash' | 'Nagad' | 'Rocket' | 'Bank transfer'
  >('bKash');
  const [donating, setDonating] = useState(false);
  const [latestReceipt, setLatestReceipt] = useState<DemoDonationReceipt | null>(null);
  const [donateErr, setDonateErr] = useState('');

  // Community & Volunteers state
  const [reports, setReports] = useState<CommunityFloodReport[]>([]);
  const [volunteers, setVolunteers] = useState<VolunteerProfile[]>([]);
  const [repDistrictId, setRepDistrictId] = useState(distParam);
  const [repUpazila, setRepUpazila] = useState('তাহিরপুর');
  const [repVillage, setRepVillage] = useState('');
  const [repCategory, setRepCategory] = useState<CommunityProblemCategory>('পানি বৃদ্ধি');
  const [repDesc, setRepDesc] = useState('');
  const [repMsg, setRepMsg] = useState('');

  const [volName, setVolName] = useState('');
  const [volPhone, setVolPhone] = useState('');
  const [volDistrictId, setVolDistrictId] = useState(distParam);
  const [volUpazila, setVolUpazila] = useState('তাহিরপুর');
  const [volSkill, setVolSkill] = useState('উদ্ধার ও নৌকা সহায়তা');
  const [volMsg, setVolMsg] = useState('');

  // Admin state
  const [claims, setClaims] = useState<FarmerClaim[]>([]);
  const [adminMsg, setAdminMsg] = useState('');

  const loadAllHubData = async () => {
    try {
      const [emgRes, donRes, repRes, volRes, clmRes] = await Promise.all([
        apiRequest<{ requests: EmergencyHelpRequest[] }>('/api/emergency/requests'),
        apiRequest<{ campaigns: DonationCampaignItem[]; receipts: DemoDonationReceipt[] }>(
          '/api/donations/campaigns'
        ),
        apiRequest<{ reports: CommunityFloodReport[] }>('/api/community-reports'),
        apiRequest<{ volunteers: VolunteerProfile[] }>('/api/volunteers'),
        apiRequest<{ claims: FarmerClaim[] }>('/api/claims'),
      ]);
      setRequests(emgRes.requests);
      setCampaigns(donRes.campaigns);
      setReceipts(donRes.receipts);
      if (!donateCampaignId && donRes.campaigns.length > 0) {
        setDonateCampaignId(donRes.campaigns[0].id);
      }
      setReports(repRes.reports);
      setVolunteers(volRes.volunteers);
      setClaims(clmRes.claims);
    } catch {
      // keep previous state on transient fetch error
    }
  };

  useEffect(() => {
    loadAllHubData();
  }, []);

  const emgUpazilas = useMemo(
    () =>
      getUpazilasForDistrict(
        emgDistrictId,
        districts.find((d) => d.id === emgDistrictId)?.nameBn
      ),
    [emgDistrictId, districts]
  );
  useEffect(() => {
    if (emgUpazilas.length > 0 && !emgUpazilas.includes(emgUpazila)) {
      setEmgUpazila(emgUpazilas[0]);
    }
  }, [emgUpazilas, emgUpazila]);

  const repUpazilas = useMemo(
    () =>
      getUpazilasForDistrict(
        repDistrictId,
        districts.find((d) => d.id === repDistrictId)?.nameBn
      ),
    [repDistrictId, districts]
  );
  useEffect(() => {
    if (repUpazilas.length > 0 && !repUpazilas.includes(repUpazila)) {
      setRepUpazila(repUpazilas[0]);
    }
  }, [repUpazilas, repUpazila]);

  const volUpazilas = useMemo(
    () =>
      getUpazilasForDistrict(
        volDistrictId,
        districts.find((d) => d.id === volDistrictId)?.nameBn
      ),
    [volDistrictId, districts]
  );
  useEffect(() => {
    if (volUpazilas.length > 0 && !volUpazilas.includes(volUpazila)) {
      setVolUpazila(volUpazilas[0]);
    }
  }, [volUpazilas, volUpazila]);

  const handleEmergencySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmgResult('');
    if (!emgPhone.trim() || !emgLocation.trim()) {
      setEmgResult('অনুগ্রহ করে মোবাইল নম্বর এবং এলাকার সঠিক ঠিকানা দিন।');
      return;
    }
    setEmgSubmitting(true);
    try {
      const res = await apiRequest<{ request: EmergencyHelpRequest }>(
        '/api/emergency/requests',
        {
          method: 'POST',
          body: JSON.stringify({
            requesterName: emgName,
            phone: emgPhone,
            districtId: emgDistrictId,
            upazila: emgUpazila,
            locationDescription: emgLocation,
            emergencyType: emgType,
            peopleCount: emgPeople,
            description: emgDesc,
          }),
        }
      );
      setEmgResult(`জরুরি অনুরোধ সফলভাবে গৃহীত হয়েছে! অনুরোধ নম্বর: ${res.request.id}`);
      setEmgLocation('');
      setEmgDesc('');
      await loadAllHubData();
    } catch (err) {
      setEmgResult(err instanceof Error ? err.message : 'অনুরোধ পাঠানো যায়নি।');
    } finally {
      setEmgSubmitting(false);
    }
  };

  const effectiveDonateAmount = donateCustomAmount.trim()
    ? Math.max(0, Number(donateCustomAmount))
    : donateAmount;

  const handleContribute = async (e: React.FormEvent) => {
    e.preventDefault();
    setDonateErr('');
    if (!effectiveDonateAmount || effectiveDonateAmount < 10) {
      setDonateErr('অনুগ্রহ করে ন্যূনতম ৳১০ পরিমাণ নির্বাচন করুন।');
      return;
    }
    setDonating(true);
    try {
      const res = await apiRequest<{ receipt: DemoDonationReceipt }>(
        '/api/donations/contribute',
        {
          method: 'POST',
          body: JSON.stringify({
            campaignId: donateCampaignId,
            amountBdt: effectiveDonateAmount,
            donorName,
            donorPhone,
            paymentMethod,
          }),
        }
      );
      setLatestReceipt(res.receipt);
      await loadAllHubData();
    } catch (err) {
      setDonateErr(err instanceof Error ? err.message : 'অনুদান প্রক্রিয়া সম্পন্ন হয়নি।');
    } finally {
      setDonating(false);
    }
  };

  const handleCommunityReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRepMsg('');
    if (repDesc.trim().length < 4) {
      setRepMsg('অনুগ্রহ করে পরিস্থিতির সংক্ষিপ্ত বিবরণ লিখুন।');
      return;
    }
    try {
      const dist = districts.find((d) => d.id === repDistrictId);
      const res = await apiRequest<{ report: CommunityFloodReport }>(
        '/api/community-reports',
        {
          method: 'POST',
          body: JSON.stringify({
            divisionId: dist?.divisionId || 'sylhet',
            districtId: repDistrictId,
            upazila: repUpazila,
            villageArea: repVillage || 'এলাকা কেন্দ্র',
            category: repCategory,
            description: repDesc,
          }),
        }
      );
      setRepMsg(`প্রতিবেদন গৃহীত হয়েছে! নম্বর: ${res.report.id}`);
      setRepDesc('');
      setRepVillage('');
      await loadAllHubData();
    } catch (err) {
      setRepMsg(err instanceof Error ? err.message : 'প্রতিবেদন পাঠানো যায়নি।');
    }
  };

  const handleVolunteerRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setVolMsg('');
    if (!volName.trim() || !volPhone.trim()) {
      setVolMsg('অনুগ্রহ করে নাম ও মোবাইল নম্বর দিন।');
      return;
    }
    try {
      await apiRequest('/api/volunteers', {
        method: 'POST',
        body: JSON.stringify({
          nameBn: volName,
          phone: volPhone,
          districtId: volDistrictId,
          upazila: volUpazila,
          skills: [volSkill],
          preferredCategory: volSkill,
        }),
      });
      setVolMsg('স্বেচ্ছাসেবক হিসেবে আপনার নাম সফলভাবে যুক্ত হয়েছে!');
      setVolName('');
      setVolPhone('');
      await loadAllHubData();
    } catch (err) {
      setVolMsg(err instanceof Error ? err.message : 'নিবন্ধন সম্পন্ন হয়নি।');
    }
  };

  const handleApproveClaim = async (claimId: string, status: 'Verified' | 'Assistance Approved') => {
    setAdminMsg('');
    try {
      await apiRequest(`/api/claims/${claimId}/review`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          fieldVerificationNotes: 'সমন্বয় ড্যাশবোর্ড থেকে যাচাইকৃত ও অনুমোদিত',
          decisionExplanation: `সমন্বয় ড্যাশবোর্ড থেকে যাচাই সম্পন্ন করে অবস্থা ${status} করা হলো।`,
        }),
      });
      setAdminMsg(`আবেদন ${claimId}-এর অবস্থা "${status === 'Verified' ? 'যাচাইকৃত' : 'ত্রাণ অনুমোদিত'}" করা হয়েছে।`);
      await loadAllHubData();
    } catch (err) {
      setAdminMsg(
        err instanceof Error
          ? err.message
          : 'অনুমোদনের জন্য অনুগ্রহ করে অ্যাডমিন হিসেবে লগইন করুন।'
      );
    }
  };

  const handleResolveEmergency = async (reqId: string, status: 'Coordinating (Demo)' | 'Resolved (Demo)') => {
    setAdminMsg('');
    try {
      await apiRequest(`/api/emergency/requests/${reqId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setAdminMsg(`জরুরি অনুরোধ ${reqId} আপডেট হয়েছে।`);
      await loadAllHubData();
    } catch (err) {
      setAdminMsg(err instanceof Error ? err.message : 'আপডেট করতে অ্যাডমিন লগইন প্রয়োজন।');
    }
  };

  const totalCollected = useMemo(
    () => campaigns.reduce((s, c) => s + c.collectedAmountBdt, 0),
    [campaigns]
  );
  const totalTarget = useMemo(
    () => campaigns.reduce((s, c) => s + c.targetAmountBdt, 0),
    [campaigns]
  );
  const totalSupporters = useMemo(
    () => campaigns.reduce((s, c) => s + c.supportersCount, 0),
    [campaigns]
  );
  const chartData = useMemo(
    () =>
      campaigns.map((c) => ({
        name: c.categoryBn,
        collected: Math.round(c.collectedAmountBdt / 1000),
        target: Math.round(c.targetAmountBdt / 1000),
        color: c.accentColor,
      })),
    [campaigns]
  );

  return (
    <PortalShell
      pageTitle="পৃষ্ঠা ৩: জরুরি সহায়তা, স্বচ্ছ অনুদান ও কমিউনিটি কেন্দ্র"
      pageSubtitle="পানিবন্দী মানুষের দ্রুত উদ্ধার, আশ্রয়কেন্দ্রের তথ্য, স্বচ্ছ ত্রাণ তহবিল, কমিউনিটি রিপোর্ট ও স্বেচ্ছাসেবক সমন্বয়"
      accentGradient="from-[#EF5350] via-[#8067E8] to-[#087EBD]"
      pageContext="relief-hub"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Top Segmented Tabs */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'emergency', label: 'জরুরি উদ্ধার ও আশ্রয়কেন্দ্র', icon: AlertTriangle },
              { id: 'donate', label: 'স্বচ্ছ অনুদান ও ত্রাণ তহবিল', icon: HeartHandshake },
              { id: 'community', label: 'কমিউনিটি রিপোর্ট ও স্বেচ্ছাসেবক', icon: Users },
              { id: 'admin', label: 'সমন্বয় ও যাচাই প্যানেল (অ্যাডমিন)', icon: Sliders },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => switchTab(t.id as ReliefTab)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeTab === t.id
                      ? 'bg-[#102A43] text-white shadow-sm'
                      : 'bg-[#F4F8FC] text-[#102A43] border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
          <div className="text-xs font-bold text-[#EF5350] inline-flex items-center gap-1.5">
            <PhoneCall className="w-4 h-4" />
            <span>জরুরি হেল্পলাইন: ৯৯৯ / ১০৯০</span>
          </div>
        </div>

        {/* TAB 1: EMERGENCY RESCUE & SHELTERS */}
        {activeTab === 'emergency' && (
          <div className="space-y-6">
            <div className="bg-red-50 border border-[#EF5350]/40 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm">
              <div>
                <strong className="text-[#EF5350]">বাস্তব জীবনহানির ঝুঁকিতে সরাসরি ৯৯৯-এ কল করুন:</strong>{' '}
                নিচের ফর্মটি দ্রুত ডিজিটাল সমন্বয় ও ডেমো প্রদর্শনের জন্য সংরক্ষিত হচ্ছে।
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-3 py-1.5 rounded-xl bg-[#EF5350] text-white font-bold">
                  জাতীয় সেবা: ৯৯৯
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-[#102A43] text-white font-bold">
                  দুর্যোগ বার্তা: ১০৯০
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {EMERGENCY_CARDS.map((card) => {
                const Icon = card.icon;
                const active = emgType === card.type;
                return (
                  <button
                    key={card.type}
                    type="button"
                    onClick={() => setEmgType(card.type)}
                    className={`rounded-2xl bg-gradient-to-br ${card.gradient} p-4 text-left text-white shadow-md transition-all cursor-pointer ${
                      active ? 'ring-4 ring-[#FFC857] scale-[1.02]' : 'opacity-95 hover:opacity-100'
                    }`}
                  >
                    <Icon className="w-6 h-6 mb-2" />
                    <div className="font-bold text-sm">{card.type}</div>
                    <div className="text-[11px] text-white/90 mt-1 leading-relaxed">
                      {card.desc}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleEmergencySubmit}
                className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-3.5 text-xs"
              >
                <h3 className="text-lg font-bold text-[#102A43]">
                  জরুরি সহায়তার অনুরোধ পাঠান
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">আবেদনকারীর নাম (ঐচ্ছিক)</label>
                    <input
                      type="text"
                      value={emgName}
                      onChange={(e) => setEmgName(e.target.value)}
                      placeholder="আপনার নাম"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">মোবাইল নম্বর *</label>
                    <input
                      type="tel"
                      value={emgPhone}
                      onChange={(e) => setEmgPhone(e.target.value)}
                      placeholder="০১৭XXXXXXXX"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">জেলা</label>
                    <select
                      value={emgDistrictId}
                      onChange={(e) => setEmgDistrictId(e.target.value)}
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
                      value={emgUpazila}
                      onChange={(e) => setEmgUpazila(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#F4F8FC] border border-slate-200"
                    >
                      {emgUpazilas.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">কতজন মানুষ?</label>
                    <input
                      type="number"
                      min="1"
                      value={emgPeople}
                      onChange={(e) => setEmgPeople(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold mb-1">গ্রামের নাম / সঠিক ঠিকানা *</label>
                  <input
                    type="text"
                    value={emgLocation}
                    onChange={(e) => setEmgLocation(e.target.value)}
                    placeholder="যেমন: ৩নং ওয়ার্ড, বাজার সংলগ্ন স্কুল মাঠ"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">পরিস্থিতির বিবরণ</label>
                  <textarea
                    rows={2}
                    value={emgDesc}
                    onChange={(e) => setEmgDesc(e.target.value)}
                    placeholder="কী ধরনের সাহায্য (নৌকা, খাবার, ওষুধ) জরুরি প্রয়োজন..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                {emgResult && (
                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold">
                    {emgResult}
                  </div>
                )}
                <button
                  type="submit"
                  disabled={emgSubmitting}
                  className="w-full py-3 rounded-xl bg-[#EF5350] hover:bg-[#DC2626] text-white font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{emgSubmitting ? 'পাঠানো হচ্ছে...' : `${emgType} অনুরোধ পাঠান`}</span>
                </button>
              </form>

              {/* Shelters & Active Requests */}
              <div className="lg:col-span-6 space-y-4">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
                  <h3 className="text-base font-bold text-[#102A43] inline-flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#087EBD]" />
                    আশ্রয়কেন্দ্র ও স্বাস্থ্য কেন্দ্র তালিকা (নমুনা ও ডেমো)
                  </h3>
                  <div className="space-y-2 text-xs max-h-52 overflow-y-auto">
                    {SAMPLE_EMERGENCY_FACILITIES.map((fac, idx) => (
                      <div
                        key={`${fac.name}-${idx}`}
                        className="p-3 rounded-xl bg-[#F4F8FC] border border-slate-200 flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="font-bold text-[#102A43]">{fac.name}</div>
                          <div className="text-slate-600">
                            {fac.district} · {fac.capacity}
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 font-bold text-[#087EBD] shrink-0">
                          {fac.type}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
                  <h3 className="text-base font-bold text-[#102A43]">
                    সাম্প্রতিক জরুরি অনুরোধসমূহ ({toBnDigits(requests.length)})
                  </h3>
                  <div className="space-y-2 text-xs max-h-56 overflow-y-auto">
                    {requests.slice(0, 6).map((req) => (
                      <div
                        key={req.id}
                        className="p-3 rounded-xl bg-[#FFF8F6] border border-red-200/70 flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="font-bold text-[#102A43]">
                            {req.emergencyType} · {req.upazila} ({toBnDigits(req.peopleCount)} জন)
                          </div>
                          <div className="text-slate-600">{req.locationDescription}</div>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-white border border-red-200 text-[#EF5350] font-bold shrink-0">
                          {req.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <RescueOptimizerPanel />
          </div>
        )}

        {/* TAB 2: TRANSPARENT DONATION & RELIEF FUND */}
        {activeTab === 'donate' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-2xl bg-gradient-to-br from-[#087EBD] to-[#21A9E8] text-white p-5 shadow-md">
                <div className="text-xs text-white/90 font-semibold">মোট সংগৃহীত তহবিল (ডেমো)</div>
                <div className="text-3xl font-bold mt-1 tabular-nums">
                  {formatBdt(totalCollected)}
                </div>
                <div className="text-[11px] text-white/90 mt-1">
                  লক্ষ্যমাত্রা: {formatBdt(totalTarget)}
                </div>
              </div>
              <div className="rounded-2xl bg-gradient-to-br from-[#16B8A6] to-[#32B768] text-white p-5 shadow-md">
                <div className="text-xs text-white/90 font-semibold">মোট সহায়তাকারী (ডেমো)</div>
                <div className="text-3xl font-bold mt-1 tabular-nums">
                  {toBnDigits(totalSupporters.toLocaleString('en-IN'))} জন
                </div>
                <div className="text-[11px] text-white/90 mt-1">
                  সক্রিয় খাত: {toBnDigits(campaigns.length)}টি
                </div>
              </div>
              <div className="rounded-2xl bg-gradient-to-br from-[#6D28D9] to-[#8067E8] text-white p-5 shadow-md">
                <div className="text-xs text-white/90 font-semibold">স্বচ্ছতা ও রসিদ</div>
                <div className="text-xl font-bold mt-1 inline-flex items-center gap-2">
                  <ShieldCheck className="w-6 h-6" />
                  <span>১০০% ডেমো ট্র্যাকিং</span>
                </div>
                <div className="text-[11px] text-white/90 mt-1">
                  প্রকৃত ব্যাংক বা মোবাইল ব্যাংকিং চার্জ কাটা হয় না
                </div>
              </div>
            </div>

            {/* 6 Donation Campaign Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {campaigns.map((c) => {
                const pct = Math.min(
                  100,
                  Math.round((c.collectedAmountBdt / Math.max(1, c.targetAmountBdt)) * 100)
                );
                return (
                  <div
                    key={c.id}
                    className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs flex flex-col justify-between"
                  >
                    <div>
                      <img
                        src={c.imageUrl}
                        alt={c.titleBn}
                        referrerPolicy="no-referrer"
                        className="w-full h-40 object-cover"
                      />
                      <div className="p-5 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="px-2.5 py-1 rounded-lg text-white text-[11px] font-bold"
                            style={{ backgroundColor: c.accentColor }}
                          >
                            {c.categoryBn}
                          </span>
                          <span className="text-xs font-bold text-[#087EBD]">{toBnDigits(pct)}%</span>
                        </div>
                        <h3 className="text-base font-bold text-[#102A43]">{c.titleBn}</h3>
                        <p className="text-xs text-slate-600 leading-relaxed">{c.descriptionBn}</p>
                        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${pct}%`, backgroundColor: c.accentColor }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                          <span>সংগৃহীত: {formatBdt(c.collectedAmountBdt)}</span>
                          <span>লক্ষ্য: {formatBdt(c.targetAmountBdt)}</span>
                        </div>
                      </div>
                    </div>
                    <div className="px-5 pb-5">
                      <button
                        type="button"
                        onClick={() => {
                          setDonateCampaignId(c.id);
                          setLatestReceipt(null);
                          setDonateErr('');
                          setModalOpen(true);
                        }}
                        className="w-full py-2.5 rounded-xl text-white text-xs font-bold shadow-sm hover:opacity-95 cursor-pointer"
                        style={{ backgroundColor: c.accentColor }}
                      >
                        সহায়তা দিন (ডেমো)
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Chart & Receipts */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
                <h3 className="text-base font-bold text-[#102A43] mb-3">
                  খাতভিত্তিক তহবিল সংগ্রহ চিত্র (হাজার টাকায়)
                </h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="collected" name="সংগৃহীত (হাজার ৳)" radius={[6, 6, 0, 0]}>
                        {chartData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
                <h3 className="text-base font-bold text-[#102A43]">সাম্প্রতিক ডেমো অনুদান রসিদ</h3>
                <div className="space-y-2 max-h-60 overflow-y-auto text-xs">
                  {receipts.slice(0, 6).map((r) => (
                    <div
                      key={r.id}
                      className="p-3 rounded-xl bg-[#F4F8FC] border border-slate-200 flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-bold text-[#102A43]">{r.donorName}</div>
                        <div className="text-slate-600">{r.campaignTitleBn}</div>
                      </div>
                      <span className="font-bold text-[#15803D] shrink-0">
                        {formatBdt(r.amountBdt)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: COMMUNITY FLOOD REPORTS & VOLUNTEERS */}
        {activeTab === 'community' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Community Flood Reports */}
            <section className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
              <h3 className="text-lg font-bold text-[#102A43] inline-flex items-center gap-2">
                <FileWarning className="w-5 h-5 text-[#087EBD]" />
                এলাকার বন্যা পরিস্থিতি জানান
              </h3>
              <form onSubmit={handleCommunityReportSubmit} className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">জেলা</label>
                    <select
                      value={repDistrictId}
                      onChange={(e) => setRepDistrictId(e.target.value)}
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
                      value={repUpazila}
                      onChange={(e) => setRepUpazila(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#F4F8FC] border border-slate-200"
                    >
                      {repUpazilas.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">সমস্যার ধরন</label>
                    <select
                      value={repCategory}
                      onChange={(e) => setRepCategory(e.target.value as CommunityProblemCategory)}
                      className="w-full px-3 py-2 rounded-xl bg-[#F4F8FC] border border-slate-200"
                    >
                      {COMMUNITY_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">গ্রাম বা ওয়ার্ড</label>
                    <input
                      type="text"
                      value={repVillage}
                      onChange={(e) => setRepVillage(e.target.value)}
                      placeholder="যেমন: পূর্বপাড়া"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold mb-1">সংক্ষিপ্ত বিবরণ *</label>
                  <textarea
                    rows={2}
                    value={repDesc}
                    onChange={(e) => setRepDesc(e.target.value)}
                    placeholder="রাস্তা, ঘরবাড়ি বা বাঁধের বর্তমান অবস্থা লিখুন..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                {repMsg && (
                  <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-900 font-semibold">
                    {repMsg}
                  </div>
                )}
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-[#087EBD] text-white font-bold cursor-pointer"
                >
                  প্রতিবেদন পাঠান
                </button>
              </form>

              <div className="space-y-2 max-h-56 overflow-y-auto pt-2 border-t border-slate-100 text-xs">
                {reports.slice(0, 6).map((r) => (
                  <div
                    key={r.id}
                    className="p-3 rounded-xl bg-[#F4F8FC] border border-slate-200 flex items-start justify-between gap-2"
                  >
                    <div>
                      <div className="font-bold text-[#102A43]">
                        {r.category} · {r.upazila} ({r.villageArea})
                      </div>
                      <div className="text-slate-600 mt-0.5">{r.description}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-white border border-slate-200 font-semibold text-[#087EBD] shrink-0">
                      {r.status}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Volunteer Network */}
            <section className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
              <h3 className="text-lg font-bold text-[#102A43] inline-flex items-center gap-2">
                <Users className="w-5 h-5 text-[#8067E8]" />
                স্বেচ্ছাসেবক হিসেবে যুক্ত হোন
              </h3>
              <form onSubmit={handleVolunteerRegister} className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">আপনার নাম *</label>
                    <input
                      type="text"
                      value={volName}
                      onChange={(e) => setVolName(e.target.value)}
                      placeholder="পুরো নাম"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">মোবাইল নম্বর *</label>
                    <input
                      type="tel"
                      value={volPhone}
                      onChange={(e) => setVolPhone(e.target.value)}
                      placeholder="০১৭XXXXXXXX"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">জেলা</label>
                    <select
                      value={volDistrictId}
                      onChange={(e) => setVolDistrictId(e.target.value)}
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
                      value={volUpazila}
                      onChange={(e) => setVolUpazila(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#F4F8FC] border border-slate-200"
                    >
                      {volUpazilas.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block font-semibold mb-1">কোন কাজে সহায়তা করতে চান?</label>
                  <select
                    value={volSkill}
                    onChange={(e) => setVolSkill(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#F4F8FC] border border-slate-200"
                  >
                    <option value="উদ্ধার ও নৌকা সহায়তা">উদ্ধার ও নৌকা সহায়তা</option>
                    <option value="খাদ্য ও ত্রাণ বিতরণ">খাদ্য ও ত্রাণ বিতরণ</option>
                    <option value="প্রাথমিক চিকিৎসা ও ওরস্যালাইন">প্রাথমিক চিকিৎসা ও ওরস্যালাইন</option>
                    <option value="তথ্য যাচাই ও কৃষক সহায়তা">তথ্য যাচাই ও কৃষক সহায়তা</option>
                  </select>
                </div>
                {volMsg && (
                  <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-900 font-semibold">
                    {volMsg}
                  </div>
                )}
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-[#8067E8] text-white font-bold cursor-pointer"
                >
                  স্বেচ্ছাসেবক হিসেবে নিবন্ধন করুন
                </button>
              </form>

              <div className="space-y-2 max-h-56 overflow-y-auto pt-2 border-t border-slate-100 text-xs">
                {volunteers.slice(0, 6).map((v) => (
                  <div
                    key={v.id}
                    className="p-3 rounded-xl bg-[#F8F5FF] border border-purple-200/70 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-bold text-[#102A43]">{v.nameBn}</div>
                      <div className="text-slate-600">
                        {v.upazila} · {v.preferredCategory}
                      </div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded bg-white border border-purple-200 font-bold text-[#6D28D9] shrink-0">
                      {v.availability}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* TAB 4: VERIFICATION & COORDINATION (ADMIN) */}
        {activeTab === 'admin' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-[#102A43]">
                  ত্রাণ আবেদন যাচাই ও জরুরি সমন্বয় প্যানেল
                </h3>
                <p className="text-xs text-slate-600">
                  কৃষকদের জমাকৃত ক্ষতিপূরণ/ত্রাণ দাবি এবং জরুরি অনুরোধ যাচাই ও অনুমোদন করুন
                </p>
              </div>
              {user?.role !== 'admin' ? (
                <button
                  type="button"
                  onClick={() => loginDemoRole('admin')}
                  className="px-4 py-2 rounded-xl bg-[#102A43] text-white text-xs font-bold hover:bg-[#087EBD] cursor-pointer"
                >
                  ডেমো অ্যাডমিন হিসেবে সাইন ইন করুন
                </button>
              ) : (
                <span className="px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold">
                  অ্যাডমিন সক্রিয় ({user.name})
                </span>
              )}
            </div>

            {adminMsg && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900">
                {adminMsg}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
              <div className="space-y-3">
                <h4 className="font-bold text-sm text-[#102A43]">
                  কৃষক ত্রাণ ও ক্ষতিপূরণ দাবি ({toBnDigits(claims.length)})
                </h4>
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {claims.map((c) => (
                    <div
                      key={c.id}
                      className="p-3.5 rounded-xl bg-[#F4F8FC] border border-slate-200 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#102A43]">
                          {c.farmerName} · {c.upazila} ({toBnDigits(c.landAreaAcres)} একর)
                        </span>
                        <span className="px-2 py-0.5 rounded bg-white border border-slate-200 font-bold text-[#087EBD]">
                          {c.status}
                        </span>
                      </div>
                      <p className="text-slate-700">{c.description}</p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleApproveClaim(c.id, 'Verified')}
                          className="px-3 py-1.5 rounded-lg bg-[#087EBD] text-white font-bold cursor-pointer"
                        >
                          যাচাই সম্পন্ন করুন
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApproveClaim(c.id, 'Assistance Approved')}
                          className="px-3 py-1.5 rounded-lg bg-[#32B768] text-white font-bold cursor-pointer"
                        >
                          ত্রাণ অনুমোদন দিন
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="font-bold text-sm text-[#102A43]">
                  জরুরি উদ্ধার অনুরোধ সমন্বয় ({toBnDigits(requests.length)})
                </h4>
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {requests.map((r) => (
                    <div
                      key={r.id}
                      className="p-3.5 rounded-xl bg-[#FFF8F6] border border-red-200 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#102A43]">
                          {r.emergencyType} · {r.upazila} ({toBnDigits(r.peopleCount)} জন)
                        </span>
                        <span className="font-bold text-[#EF5350]">{r.status}</span>
                      </div>
                      <div className="text-slate-600">{r.locationDescription}</div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleResolveEmergency(r.id, 'Coordinating (Demo)')}
                          className="px-3 py-1.5 rounded-lg bg-[#FF914D] text-white font-bold cursor-pointer"
                        >
                          দল পাঠানো হয়েছে
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResolveEmergency(r.id, 'Resolved (Demo)')}
                          className="px-3 py-1.5 rounded-lg bg-[#32B768] text-white font-bold cursor-pointer"
                        >
                          সমাধান সম্পন্ন
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'admin' && (
          <div className="space-y-6">
            <ClimateHealthAdminPanel />
            <RescueOptimizerPanel />
          </div>
        )}
      </div>

      {/* Donation Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[1100] bg-[#102A43]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#102A43]">
                {latestReceipt ? 'ডেমো অনুদান রসিদ' : 'সহায়তা পাঠান (ডেমো প্রদর্শনী)'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {latestReceipt ? (
              <div className="space-y-3 text-xs text-center">
                <CheckCircle2 className="w-12 h-12 text-[#32B768] mx-auto" />
                <div className="text-lg font-bold text-[#102A43]">
                  ধন্যবাদ, {latestReceipt.donorName}!
                </div>
                <div className="p-4 rounded-xl bg-[#F4F8FC] border border-slate-200 space-y-1 text-left">
                  <div>রসিদ নম্বর: <strong>{latestReceipt.id}</strong></div>
                  <div>খাত: <strong>{latestReceipt.campaignTitleBn}</strong></div>
                  <div>পরিমাণ: <strong className="text-[#15803D]">{formatBdt(latestReceipt.amountBdt)}</strong></div>
                  <div>মাধ্যম: <strong>{latestReceipt.paymentMethod}</strong></div>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="w-full py-2.5 rounded-xl bg-[#087EBD] text-white font-bold"
                >
                  বন্ধ করুন
                </button>
              </div>
            ) : (
              <form onSubmit={handleContribute} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold mb-1.5">পরিমাণ বাছাই করুন (৳)</label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {PRESET_AMOUNTS.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => {
                          setDonateAmount(amt);
                          setDonateCustomAmount('');
                        }}
                        className={`px-3 py-1.5 rounded-xl font-bold border ${
                          !donateCustomAmount && donateAmount === amt
                            ? 'bg-[#087EBD] text-white border-[#087EBD]'
                            : 'bg-[#F4F8FC] text-[#102A43] border-slate-200'
                        }`}
                      >
                        {formatBdt(amt)}
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    min="10"
                    value={donateCustomAmount}
                    onChange={(e) => setDonateCustomAmount(e.target.value)}
                    placeholder="অথবা নিজের মতো পরিমাণ লিখুন (৳)"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-semibold mb-1">দাতার নাম</label>
                    <input
                      type="text"
                      value={donorName}
                      onChange={(e) => setDonorName(e.target.value)}
                      placeholder="আপনার নাম"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">মোবাইল নম্বর</label>
                    <input
                      type="tel"
                      value={donorPhone}
                      onChange={(e) => setDonorPhone(e.target.value)}
                      placeholder="০১৭XXXXXXXX"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold mb-1">পেমেন্ট মাধ্যম (ডেমো)</label>
                  <div className="grid grid-cols-2 gap-2">
                    {PAYMENT_METHODS.map((pm) => (
                      <button
                        key={pm}
                        type="button"
                        onClick={() => setPaymentMethod(pm)}
                        className={`py-2 rounded-xl border font-bold ${
                          paymentMethod === pm
                            ? 'bg-[#102A43] text-white border-[#102A43]'
                            : 'bg-[#F4F8FC] text-[#102A43] border-slate-200'
                        }`}
                      >
                        {pm}
                      </button>
                    ))}
                  </div>
                </div>
                {donateErr && (
                  <div className="p-2 rounded-lg bg-red-50 text-red-700 font-semibold">
                    {donateErr}
                  </div>
                )}
                <button
                  type="submit"
                  disabled={donating}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#087EBD] to-[#16B8A6] text-white font-bold"
                >
                  {donating ? 'প্রক্রিয়া চলছে...' : `ডেমো অনুদান নিশ্চিত করুন (${formatBdt(effectiveDonateAmount)})`}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </PortalShell>
  );
}
