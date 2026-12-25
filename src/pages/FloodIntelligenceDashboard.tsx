import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  CloudRain,
  Droplets,
  HelpCircle,
  Home,
  MapPin,
  Radar,
  RefreshCw,
  Satellite,
  ShieldCheck,
  Users,
  Waves,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BangladeshFloodMap } from '../components/BangladeshFloodMap';
import { PortalShell } from '../components/PortalShell';
import { useSystem } from '../context/SystemContext';
import { DIVISIONS } from '../data/bangladeshGeo';
import {
  buildDemoRiskProfile,
  getUpazilasForDistrict,
  toBnDigits,
} from '../data/demoFloodData';
import { apiRequest } from '../lib/api';
import type { DistrictLiveSnapshot } from '../types';

export function FloodIntelligenceDashboard() {
  const [searchParams] = useSearchParams();
  const {
    districts,
    selectedDistrictId,
    setSelectedDistrictId,
    liveTelemetry,
    refreshLiveTelemetry,
  } = useSystem();

  const [selectedDivisionId, setSelectedDivisionId] = useState<string>('all');
  const [selectedUpazila, setSelectedUpazila] = useState<string>('');
  const [horizon, setHorizon] = useState<'24h' | '48h' | '72h'>('48h');
  const [showAiBreakdown, setShowAiBreakdown] = useState<boolean>(true);
  const [districtLive, setDistrictLive] = useState<DistrictLiveSnapshot | null>(null);
  const [focusTrigger, setFocusTrigger] = useState(0);

  useEffect(() => {
    const qDist = searchParams.get('district');
    if (qDist && districts.some((d) => d.id === qDist)) {
      setSelectedDistrictId(qDist);
      setFocusTrigger((n) => n + 1);
    }
  }, [searchParams, districts, setSelectedDistrictId]);

  const filteredDistricts = useMemo(() => {
    if (selectedDivisionId === 'all') return districts;
    return districts.filter((d) => d.divisionId === selectedDivisionId);
  }, [districts, selectedDivisionId]);

  const selectedDistrict = useMemo(
    () =>
      districts.find((d) => d.id === selectedDistrictId) ??
      districts.find((d) => d.id === 'sunamganj') ??
      districts[0],
    [districts, selectedDistrictId]
  );

  const upazilas = useMemo(
    () =>
      selectedDistrict
        ? getUpazilasForDistrict(selectedDistrict.id, selectedDistrict.nameBn)
        : [],
    [selectedDistrict]
  );

  useEffect(() => {
    if (upazilas.length > 0 && !upazilas.includes(selectedUpazila)) {
      setSelectedUpazila(upazilas[0]);
    }
  }, [upazilas, selectedUpazila]);

  useEffect(() => {
    if (!selectedDistrict) return;
    apiRequest<DistrictLiveSnapshot>(`/api/live/district/${selectedDistrict.id}`)
      .then((snap) => setDistrictLive(snap))
      .catch(() => setDistrictLive(null));
  }, [selectedDistrict]);

  const riskProfile = useMemo(
    () =>
      selectedDistrict
        ? buildDemoRiskProfile(selectedDistrict, selectedUpazila, horizon)
        : null,
    [selectedDistrict, selectedUpazila, horizon]
  );

  const districtComparisonData = useMemo(() => {
    const ids = ['sunamganj', 'sylhet', 'kurigram', 'jamalpur', 'feni', 'bogura', 'rajshahi'];
    return ids
      .map((id) => districts.find((d) => d.id === id))
      .filter((d): d is NonNullable<typeof d> => Boolean(d))
      .map((d) => {
        const p = buildDemoRiskProfile(d, undefined, horizon);
        return {
          name: d.nameBn,
          rainfall: p.rainfallMm24h,
          riskScore:
            p.tier === 'critical' ? 92 : p.tier === 'high' ? 76 : p.tier === 'moderate' ? 52 : 24,
          color: p.colorHex,
        };
      });
  }, [districts, horizon]);

  const riskDistributionData = useMemo(() => {
    let critical = 0;
    let high = 0;
    let moderate = 0;
    let low = 0;
    for (const d of districts) {
      const t = buildDemoRiskProfile(d, undefined, horizon).tier;
      if (t === 'critical') critical += 1;
      else if (t === 'high') high += 1;
      else if (t === 'moderate') moderate += 1;
      else low += 1;
    }
    return [
      { name: 'অত্যন্ত উচ্চ ঝুঁকি', value: critical, color: '#EF5350' },
      { name: 'উচ্চ ঝুঁকি', value: high, color: '#FF914D' },
      { name: 'মাঝারি ঝুঁকি', value: moderate, color: '#FFC857' },
      { name: 'কম ঝুঁকি', value: low, color: '#32B768' },
    ];
  }, [districts, horizon]);

  const statCards = [
    {
      label: 'ঝুঁকিপূর্ণ জেলা',
      value: '১২টি',
      sub: 'ডেমো পর্যবেক্ষণ তালিকা',
      gradient: 'from-[#EF5350] to-[#FF914D]',
      icon: AlertTriangle,
    },
    {
      label: 'সক্রিয় সতর্ক এলাকা',
      value: '৮টি',
      sub: 'হাওর ও নদী অববাহিকা',
      gradient: 'from-[#FF914D] to-[#FFC857]',
      icon: Radar,
    },
    {
      label: 'খোলা আশ্রয়কেন্দ্র (নমুনা)',
      value: '১৫টি',
      sub: 'জেলা প্রশাসন ও স্কুল (ডেমো)',
      gradient: 'from-[#087EBD] to-[#21A9E8]',
      icon: Home,
    },
    {
      label: 'সহায়তার আওতাভুক্ত (নমুনা)',
      value: '২৪৮ জন',
      sub: 'জরুরি ও কৃষি সহায়তা প্রোটোটাইপ',
      gradient: 'from-[#16B8A6] to-[#32B768]',
      icon: Users,
    },
  ];

  return (
    <PortalShell
      pageTitle="বাংলাদেশ বন্যা পরিস্থিতি"
      pageSubtitle="জেলা ও উপজেলাভিত্তিক AI-চালিত বন্যার ঝুঁকি, বৃষ্টিপাত, নদ-নদীর পানির প্রবণতা এবং স্যাটেলাইট পর্যবেক্ষণ"
      accentGradient="from-[#102A43] via-[#087EBD] to-[#16B8A6]"
      pageContext="flood-intelligence"
    >
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 py-5 sm:py-6 space-y-5 sm:space-y-6 min-w-0">
        {/* TOP 4 COLOURFUL STAT CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {statCards.map((c) => {
            const Icon = c.icon;
            return (
              <div
                key={c.label}
                className={`rounded-2xl bg-gradient-to-br ${c.gradient} text-white p-4 sm:p-5 shadow-md min-w-0`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm sm:text-xs font-semibold text-white/90 leading-snug pr-2">{c.label}</span>
                  <Icon className="w-5 h-5 text-white/85" />
                </div>
                <div className="text-3xl font-bold mt-2 tabular-nums">{c.value}</div>
                <div className="text-xs sm:text-[11px] text-white/90 mt-1 leading-relaxed">{c.sub} · ডেমো ডেটা</div>
              </div>
            );
          })}
        </div>

        {/* INTERACTIVE BANGLADESH RISK MAP + SIDE DETAIL PANEL */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-3 sm:p-4 shadow-xs min-w-0">
            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2 mb-3">
              <div className="min-w-0">
                <h2 className="text-base sm:text-base font-bold text-[#102A43] leading-snug">
                  ইন্টারঅ্যাকটিভ বাংলাদেশ বন্যা ঝুঁকি মানচিত্র
                </h2>
                <p className="text-xs sm:text-xs text-slate-500 leading-relaxed mt-1">
                  যেকোনো জেলায় ক্লিক করে সেই এলাকার বিস্তারিত অবস্থা ও AI পূর্বাভাস দেখুন (ডেমো ডেটা)
                </p>
              </div>
              <Link
                to="/map"
                className="text-xs font-bold text-[#087EBD] hover:underline"
              >
                পূর্ণাঙ্গ ৬৪ জেলার ম্যাপ দেখুন →
              </Link>
            </div>
            <BangladeshFloodMap
              districts={districts}
              selectedDistrictId={selectedDistrict?.id ?? 'sunamganj'}
              onSelectDistrict={(id) => {
                setSelectedDistrictId(id);
                setFocusTrigger((n) => n + 1);
              }}
              heightClass="h-[360px] sm:h-[460px]"
              focusTrigger={focusTrigger}
            />
            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-[#32B768]" /> কম ঝুঁকি
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-[#FFC857]" /> মাঝারি ঝুঁকি
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-[#FF914D]" /> উচ্চ ঝুঁকি
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-[#EF5350]" /> অত্যন্ত উচ্চ ঝুঁকি
              </span>
            </div>
          </div>

          {/* RIGHT SIDE PANEL: SELECTED LOCATION SUMMARY */}
          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-col justify-between min-w-0">
            {selectedDistrict && riskProfile && (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="min-w-0">
                    <div className="text-xs sm:text-[11px] text-slate-500 leading-relaxed">
                      {selectedDistrict.divisionBn} বিভাগ · ডেমো ডেটা
                    </div>
                    <h3 className="text-lg sm:text-xl font-bold text-[#102A43] leading-snug">
                      {selectedDistrict.nameBn} জেলা
                    </h3>
                  </div>
                  <span
                    className="px-3 py-1 rounded-xl text-white text-xs font-bold shrink-0"
                    style={{ backgroundColor: riskProfile.colorHex }}
                  >
                    {riskProfile.tierLabelBn}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-[#F4F8FC]">
                    <div className="text-slate-500">নদীর পানি (ডেমো)</div>
                    <div className="text-base font-bold text-[#087EBD] mt-0.5 tabular-nums">
                      {toBnDigits(riskProfile.riverLevelM)} মি.
                    </div>
                    <div className="text-[11px] text-slate-500">
                      বিপৎসীমা: {toBnDigits(riskProfile.dangerLevelM)} মি.
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F4F8FC]">
                    <div className="text-slate-500">প্রবণতা ও বৃষ্টি</div>
                    <div className="text-base font-bold text-[#102A43] mt-0.5">
                      {riskProfile.riverTrendBn}
                    </div>
                    <div className="text-[11px] text-[#087EBD]">
                      ২৪ ঘণ্টা বৃষ্টি: {toBnDigits(riskProfile.rainfallMm24h)} মি.মি.
                    </div>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#E6F4FC] border border-[#21A9E8]/30 text-xs text-[#102A43] leading-relaxed">
                  <div className="font-bold text-[#087EBD] mb-1">
                    AI বিশ্লেষণ — ডেমো ডেটা
                  </div>
                  {riskProfile.explanationBn}
                </div>

                <div>
                  <div className="text-xs font-bold text-[#102A43] mb-2">
                    নজরদারিধীন উপজেলা ও এলাকা
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {riskProfile.affectedAreasBn.map((area) => (
                      <span
                        key={area}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 text-[#102A43] text-xs font-medium"
                      >
                        {area}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Live Free Open-Meteo Telemetry Snapshot */}
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <div className="flex items-start sm:items-center justify-between gap-2 mb-1">
                    <span className="font-bold text-[#102A43] inline-flex items-center gap-1.5">
                      <Satellite className="w-3.5 h-3.5 text-[#16B8A6]" />
                      উন্মুক্ত নদী ও আবহাওয়া ফিড
                    </span>
                    <button
                      type="button"
                      onClick={() => refreshLiveTelemetry(true)}
                      className="text-[#087EBD] hover:underline inline-flex items-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3" /> রিফ্রেশ
                    </button>
                  </div>
                  {districtLive?.currentDischargeM3s != null ? (
                    <div className="text-slate-600">
                      GloFAS প্রবাহ: <strong>{toBnDigits(districtLive.currentDischargeM3s)} m³/s</strong> · আজকের বৃষ্টি: <strong>{toBnDigits(districtLive.rainTodayMm ?? 0)} মি.মি.</strong>
                    </div>
                  ) : (
                    <div className="text-slate-500">
                      সেন্টিনেল-১ দৃশ্য: {toBnDigits(liveTelemetry?.sentinel1Scenes?.length ?? 0)}টি · Open-Meteo ফিড যুক্ত
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="pt-4 mt-4 border-t border-slate-100 flex flex-col sm:flex-row gap-2">
              <Link
                to="/emergency"
                className="flex-1 text-center py-2.5 px-3 rounded-xl bg-[#EF5350] text-white text-xs font-bold hover:bg-[#E04340]"
              >
                জরুরি সহায়তা
              </Link>
              <Link
                to="/farmer"
                className="flex-1 text-center py-2.5 px-3 rounded-xl bg-[#32B768] text-white text-xs font-bold hover:bg-[#2AA25A]"
              >
                কৃষি শিল্ড দেখুন
              </Link>
            </div>
          </div>
        </div>

        {/* SECTION 4: AI FLOOD INTELLIGENCE & INTERACTIVE CONTROLS */}
        <section className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-6 shadow-xs space-y-5 sm:space-y-6 min-w-0">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-bold text-[#8067E8]">
                <Bot className="w-4 h-4" />
                <span>AI বিশ্লেষণ — ডেমো ডেটা</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#102A43] mt-1">
                AI বন্যা পূর্বাভাস ও ঝুঁকি বিশ্লেষণ কেন্দ্র
              </h2>
            </div>

            {/* Interactive Forecast Selectors */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 w-full lg:w-auto">
              <select
                value={selectedDivisionId}
                onChange={(e) => {
                  const divId = e.target.value;
                  setSelectedDivisionId(divId);
                  if (divId !== 'all') {
                    const first = districts.find((d) => d.divisionId === divId);
                    if (first) setSelectedDistrictId(first.id);
                  }
                }}
                aria-label="বিভাগ নির্বাচন করুন"
                className="w-full min-w-0 px-3 py-2.5 sm:py-2 text-sm sm:text-xs bg-[#F4F8FC] border border-slate-200 rounded-xl font-medium text-[#102A43]"
              >
                <option value="all">সব বিভাগ (৮টি)</option>
                {DIVISIONS.map((div) => (
                  <option key={div.id} value={div.id}>
                    {div.nameBn} বিভাগ
                  </option>
                ))}
              </select>

              <select
                value={selectedDistrict?.id ?? 'sunamganj'}
                onChange={(e) => setSelectedDistrictId(e.target.value)}
                aria-label="জেলা নির্বাচন করুন"
                className="w-full min-w-0 px-3 py-2.5 sm:py-2 text-sm sm:text-xs bg-[#F4F8FC] border border-slate-200 rounded-xl font-medium text-[#102A43]"
              >
                {filteredDistricts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.nameBn}
                  </option>
                ))}
              </select>

              <select
                value={selectedUpazila}
                onChange={(e) => setSelectedUpazila(e.target.value)}
                aria-label="উপজেলা নির্বাচন করুন"
                className="w-full min-w-0 px-3 py-2.5 sm:py-2 text-sm sm:text-xs bg-[#F4F8FC] border border-slate-200 rounded-xl font-medium text-[#102A43]"
              >
                {upazilas.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>

              <div className="flex rounded-xl bg-[#F4F8FC] border border-slate-200 p-1 min-w-0">
                {(['24h', '48h', '72h'] as const).map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => setHorizon(h)}
                    className={`flex-1 min-w-0 py-2 sm:py-1 text-xs sm:text-[11px] font-bold rounded-lg transition-colors ${
                      horizon === h
                        ? 'bg-[#087EBD] text-white'
                        : 'text-slate-600 hover:text-[#102A43]'
                    }`}
                  >
                    {h === '24h' ? '২৪ ঘণ্টা' : h === '48h' ? '৪৮ ঘণ্টা' : '৭২ ঘণ্টা'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {riskProfile && selectedDistrict && (
            <>
              {/* AI Summary Cards + Suggested Preparations */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-7 space-y-4">
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-[#E6F4FC] to-[#F0FBF9] border border-[#21A9E8]/30">
                    <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2 mb-2">
                      <span className="text-xs sm:text-xs font-bold text-[#087EBD] inline-flex items-start gap-1.5 leading-relaxed min-w-0">
                        <MapPin className="w-3.5 h-3.5" />
                        {selectedUpazila}, {selectedDistrict.nameBn} · আগামী{' '}
                        {horizon === '24h' ? '২৪' : horizon === '48h' ? '৪৮' : '৭২'} ঘণ্টার পূর্বাভাস
                      </span>
                      <span
                        className="px-2.5 py-1 rounded-lg text-white text-xs font-bold"
                        style={{ backgroundColor: riskProfile.colorHex }}
                      >
                        {riskProfile.tierLabelBn}
                      </span>
                    </div>
                    <p className="text-sm text-[#102A43] leading-relaxed">
                      {riskProfile.explanationBn}
                    </p>
                  </div>

                  {/* Interactive "AI কেন এই ঝুঁকি দেখাচ্ছে?" Section */}
                  <div className="rounded-2xl border border-[#8067E8]/30 bg-[#F7F5FF] p-4">
                    <button
                      type="button"
                      onClick={() => setShowAiBreakdown((v) => !v)}
                      className="w-full flex items-start sm:items-center justify-between gap-2 text-left font-bold text-sm text-[#102A43]"
                    >
                      <span className="inline-flex items-start gap-2 text-[#8067E8] leading-snug min-w-0">
                        <HelpCircle className="w-4.5 h-4.5" />
                        <span>AI কেন এই ঝুঁকি দেখাচ্ছে? (ব্যাখ্যা দেখুন)</span>
                      </span>
                      <span className="text-xs text-[#8067E8] shrink-0">
                        {showAiBreakdown ? 'সংকুচিত করুন' : 'বিস্তারিত'}
                      </span>
                    </button>
                    {showAiBreakdown && (
                      <div className="mt-3 space-y-2.5">
                        {riskProfile.aiFactorsBn.map((f) => (
                          <div key={f.factor} className="bg-white rounded-xl p-3 border border-slate-200/80">
                            <div className="flex items-start sm:items-center justify-between gap-2 text-xs font-bold text-[#102A43] mb-1">
                              <span className="leading-snug">{f.factor}</span>
                              <span className="text-[#8067E8] shrink-0">প্রভাব {toBnDigits(f.weightPct)}%</span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden mb-1.5">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-[#8067E8] to-[#21A9E8]"
                                style={{ width: `${f.weightPct}%` }}
                              />
                            </div>
                            <p className="text-xs text-slate-600">{f.detail}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-5 bg-[#F4F8FC] rounded-2xl border border-slate-200 p-4 space-y-3">
                  <div className="flex items-center gap-2 font-bold text-sm text-[#102A43]">
                    <ShieldCheck className="w-4.5 h-4.5 text-[#32B768]" />
                    <span>প্রস্তাবিত প্রস্তুতি ও করণীয়</span>
                  </div>
                  <ul className="space-y-2">
                    {riskProfile.safetyActionsBn.map((action, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 bg-white p-3 rounded-xl border border-slate-200/70 text-xs text-[#102A43] leading-relaxed"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#32B768] shrink-0 mt-0.5" />
                        <span>{action}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="text-[11px] text-slate-500 pt-1">
                    বাস্তব সময়ের সরকারি তথ্যের জন্য BWDB/FFWC এবং ৯৯৯-এর সাথে মিলিয়ে নিন।
                  </div>
                </div>
              </div>

              {/* 4 INTERACTIVE RECHARTS CHARTS */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2">
                {/* Chart 1: Rainfall Trend Line Chart */}
                <div className="rounded-2xl border border-slate-200 p-3 sm:p-4 bg-[#FAFCFF] min-w-0">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 mb-3">
                    <h3 className="text-sm font-bold text-[#102A43] inline-flex items-start gap-2 leading-snug min-w-0">
                      <CloudRain className="w-4 h-4 text-[#087EBD]" />
                      বৃষ্টিপাতের পূর্বাভাস (মি.মি.) — ডেমো ডেটা
                    </h3>
                    <span className="text-xs sm:text-[11px] text-slate-500 leading-relaxed">
                      মোট ৭২ ঘ.: {toBnDigits(riskProfile.rainfallMm72h)} মি.মি.
                    </span>
                  </div>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={riskProfile.rainfallSeries}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Line
                          type="monotone"
                          dataKey="rainfall"
                          name="বৃষ্টিপাত (মি.মি.)"
                          stroke="#087EBD"
                          strokeWidth={3}
                          dot={{ r: 4, fill: '#21A9E8' }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Chart 2: Water-Level & Danger Threshold Chart */}
                <div className="rounded-2xl border border-slate-200 p-3 sm:p-4 bg-[#FAFCFF] min-w-0">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 mb-3">
                    <h3 className="text-sm font-bold text-[#102A43] inline-flex items-start gap-2 leading-snug min-w-0">
                      <Waves className="w-4 h-4 text-[#16B8A6]" />
                      নদীর পানির স্তর বনাম বিপৎসীমা (মিটার) — ডেমো ডেটা
                    </h3>
                    <span className="text-xs sm:text-[11px] text-[#EF5350] font-semibold leading-relaxed">
                      বিপৎসীমা: {toBnDigits(riskProfile.dangerLevelM)} মি.
                    </span>
                  </div>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={riskProfile.waterLevelSeries}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                        <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <ReferenceLine
                          y={riskProfile.dangerLevelM}
                          stroke="#EF5350"
                          strokeDasharray="4 4"
                          label={{ value: 'বিপৎসীমা', fill: '#EF5350', fontSize: 11 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="waterLevel"
                          name="পানির স্তর (মি.)"
                          stroke="#16B8A6"
                          strokeWidth={3}
                          dot={{ r: 4, fill: '#16B8A6' }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Chart 3: District Comparison Bar Chart */}
                <div className="rounded-2xl border border-slate-200 p-3 sm:p-4 bg-[#FAFCFF] min-w-0">
                  <h3 className="text-sm font-bold text-[#102A43] inline-flex items-start gap-2 mb-3 leading-snug">
                    <Droplets className="w-4 h-4 text-[#FF914D]" />
                    প্রধান জেলাগুলোর সম্ভাব্য ঝুঁকি সূচক তুলনা (ডেমো)
                  </h3>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={districtComparisonData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="riskScore" name="ঝুঁকি সূচক (%)" radius={[8, 8, 0, 0]}>
                          {districtComparisonData.map((entry, idx) => (
                            <Cell key={idx} fill={entry.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Chart 4: 64-District Risk Distribution Pie Chart */}
                <div className="rounded-2xl border border-slate-200 p-3 sm:p-4 bg-[#FAFCFF] min-w-0">
                  <h3 className="text-sm font-bold text-[#102A43] inline-flex items-start gap-2 mb-3 leading-snug">
                    <Radar className="w-4 h-4 text-[#8067E8]" />
                    বাংলাদেশের ৬৪ জেলার ঝুঁকি বিভাজন (ডেমো)
                  </h3>
                  <div className="h-auto sm:h-56 flex flex-col sm:flex-row items-center gap-3 sm:gap-4">
                    <div className="w-full sm:w-1/2 h-48">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={riskDistributionData}
                            dataKey="value"
                            nameKey="name"
                            innerRadius={42}
                            outerRadius={72}
                            paddingAngle={3}
                          >
                            {riskDistributionData.map((entry, idx) => (
                              <Cell key={idx} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="w-full sm:w-1/2 space-y-2 text-xs sm:text-xs">
                      {riskDistributionData.map((item) => (
                        <div
                          key={item.name}
                          className="flex items-start sm:items-center justify-between gap-2 p-2 rounded-xl bg-white border border-slate-200/80"
                        >
                          <span className="inline-flex items-start sm:items-center gap-2 font-medium text-[#102A43] leading-snug min-w-0">
                            <span
                              className="w-3 h-3 rounded-xs shrink-0"
                              style={{ backgroundColor: item.color }}
                            />
                            {item.name}
                          </span>
                          <span className="font-bold tabular-nums">
                            {toBnDigits(item.value)} জেলা
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </PortalShell>
  );
}
