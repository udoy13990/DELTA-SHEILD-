import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellRing,
  Cpu,
  FlaskConical,
  Layers,
  Network,
  RefreshCw,
  Satellite,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ApiError, apiRequest } from '../lib/api';
import { toBnDigits } from '../data/demoFloodData';
import type {
  ClimateLabSimulation,
  DistrictRecord,
  GeoIntelligenceReport,
  ImpactNetGraph,
  PredictAiForecastResult,
  PredictRiskTier,
} from '../types';
import { DataIntegrityBadge } from './DataIntegrityBadge';

type ShieldTab = 'predict' | 'geo' | 'impactnet' | 'early-alert' | 'climatelab';

const TIER_STYLES: Record<PredictRiskTier, { bg: string; border: string; text: string }> = {
  GREEN: { bg: 'bg-emerald-50', border: 'border-emerald-300', text: 'text-emerald-800' },
  YELLOW: { bg: 'bg-amber-50', border: 'border-amber-300', text: 'text-amber-800' },
  ORANGE: { bg: 'bg-orange-50', border: 'border-orange-300', text: 'text-orange-800' },
  RED: { bg: 'bg-red-50', border: 'border-red-300', text: 'text-red-800' },
};

export function ClimateShieldHub({
  districts,
  selectedDistrictId,
  onSelectDistrictId,
}: {
  districts: DistrictRecord[];
  selectedDistrictId: string;
  onSelectDistrictId: (id: string) => void;
}) {
  const [activeTab, setActiveTab] = useState<ShieldTab>('predict');
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [forecastMode, setForecastMode] = useState<'live' | 'demo'>('live');
  const [reload, setReload] = useState(0);
  const percent = (value: number | null) => value === null ? 'N/A' : (value * 100).toFixed(1) + '%';

  const [predictData, setPredictData] = useState<PredictAiForecastResult | null>(null);
  const [geoData, setGeoData] = useState<GeoIntelligenceReport | null>(null);
  const [impactData, setImpactData] = useState<ImpactNetGraph | null>(null);
  const [impactSeverity, setImpactSeverity] = useState<'moderate' | 'severe' | 'extreme'>('severe');

  // EarlyAlert AI controls
  const [alertSimMode, setAlertSimMode] = useState(false);
  const [notifStatus, setNotifStatus] = useState<string>('');

  // ClimateLab controls
  const [labScenario, setLabScenario] = useState<'extreme-monsoon' | 'flash-flood' | 'sensor-gap-fill'>('extreme-monsoon');
  const [labMultiplier, setLabMultiplier] = useState(2.0);
  const [labMissingPct, setLabMissingPct] = useState(18);
  const [labData, setLabData] = useState<ClimateLabSimulation | null>(null);

  const districtId = selectedDistrictId || 'sunamganj';

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const options = { signal: controller.signal, timeoutMs: 45000 };
    async function loadTab() {
      setLoading(true);
      setLoadError('');
      setPredictData(null); setGeoData(null); setImpactData(null); setLabData(null);
      try {
        if (activeTab === 'predict' || activeTab === 'early-alert') {
          const res = await apiRequest<PredictAiForecastResult>(
            `/api/predict-ai/forecast/${districtId}?mode=${forecastMode}`, options
          );
          if (!cancelled) setPredictData(res);
        }
        if (activeTab === 'geo') {
          const res = await apiRequest<GeoIntelligenceReport>(
            `/api/geo-intelligence/${districtId}`, options
          );
          if (!cancelled) setGeoData(res);
        }
        if (activeTab === 'impactnet') {
          const res = await apiRequest<ImpactNetGraph>(
            `/api/impactnet/${districtId}?severity=${impactSeverity}`, options
          );
          if (!cancelled) setImpactData(res);
        }
        if (activeTab === 'climatelab') {
          const res = await apiRequest<ClimateLabSimulation>('/api/climatelab/simulate', { ...options,
            method: 'POST',
            body: JSON.stringify({
              districtId,
              scenarioType: labScenario,
              rainfallMultiplier: labMultiplier,
              missingRatePct: labMissingPct,
            }),
          });
          if (!cancelled) setLabData(res);
        }
      } catch (failure) {
        if (!cancelled) {
          const details = failure instanceof ApiError ? failure.details as { reasons?: string[] } | undefined : undefined;
          setLoadError([failure instanceof Error ? failure.message : 'তথ্য পাওয়া যায়নি।', ...(details?.reasons ?? [])].join(' '));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadTab();
    return () => {
      cancelled = true; controller.abort();
    };
  }, [activeTab, districtId, impactSeverity, labScenario, labMultiplier, labMissingPct, forecastMode, reload]);

  const handleTriggerBrowserNotification = async () => {
    if (!predictData || predictData.districtId !== districtId || loading || loadError) { setNotifStatus('সাম্প্রতিক বৈধ পূর্বাভাস নেই; নোটিফিকেশন পাঠানো হয়নি।'); return; }
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotifStatus('আপনার ব্রাউজারে পুশ নোটিফিকেশন সমর্থিত নয়; পর্দায় সতর্কবার্তা দেখুন।');
      return;
    }
    try {
      const perm =
        Notification.permission === 'granted'
          ? 'granted'
          : await Notification.requestPermission();
      if (perm === 'granted') {
        const topH = predictData?.horizons?.[1];
        new Notification(`${forecastMode === 'demo' || alertSimMode ? 'DEMO / SIMULATION' : 'EXPERIMENTAL MODEL'} — ${predictData.districtNameBn}`, {
          body: topH
            ? `${topH.labelBn}: ঝুঁকি স্কোর ${topH.riskScore0to100}/100 (${topH.riskTier}) · পূর্বাভাসিত প্রবাহ ${topH.predictedDischargeM3s} m³/s`
            : 'আগাম সতর্কতা সক্রিয় (মডেল আউটপুট)',
        });
        setNotifStatus('ব্রাউজার নোটিফিকেশন সফলভাবে পাঠানো হয়েছে!');
      } else {
        setNotifStatus('নোটিফিকেশন অনুমতি পাওয়া যায়নি; নিচের সতর্কতা কার্ডে তথ্য দেখুন।');
      }
    } catch {
      setNotifStatus('ব্রাউজার iFrame সীমাবদ্ধতার কারণে সরাসরি ইন-পেজ সতর্কতা দেখানো হচ্ছে।');
    }
  };

  const tabs: Array<{ id: ShieldTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'predict', label: 'Predict AI পূর্বাভাস ও মূল্যায়ন', icon: TrendingUp },
    { id: 'geo', label: 'GeoIntelligence ও সম্পদ সুরক্ষা', icon: Satellite },
    { id: 'impactnet', label: 'ImpactNet গ্রাফ নেটওয়ার্ক', icon: Network },
    { id: 'early-alert', label: 'EarlyAlert AI সতর্কতা', icon: BellRing },
    { id: 'climatelab', label: 'ClimateLab সিন্থেটিক ল্যাব', icon: FlaskConical },
  ];

  return (
    <section
      id="climate-shield-ai"
      className="max-w-[1440px] mx-auto px-4 sm:px-6 pb-10 space-y-5"
    >
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5">
        {/* Header Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#087EBD]">
              <Cpu className="w-4 h-4" />
              <span>CLIMATE SHIELD AI INTELLIGENCE SUITE</span>
              <span className="text-slate-400">·</span>
              <span>Predict. Protect. Recover.</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#102A43] mt-1">
              AI পূর্বাভাস, স্যাটেলাইট ভূ-বিশ্লেষণ ও অবকাঠামো ঝুঁকি নেটওয়ার্ক
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              পাবলিক আবহাওয়া ও মডেল-করা নদীর প্রবাহ থেকে পরীক্ষামূলক দৈনিক পূর্বাভাস। তথ্য অনুপস্থিত হলে পূর্বাভাস বন্ধ থাকে; ডেমো আলাদা করে চালু করতে হয়।
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 text-xs">
            <label htmlFor="shield-district-select" className="font-bold text-[#102A43]">
              বিশ্লেষণ জেলা:
            </label>
            <select
              id="shield-district-select"
              value={districtId}
              onChange={(e) => onSelectDistrictId(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#F4F8FC] border border-slate-300 font-bold text-[#102A43]"
            >
              {districts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nameBn} ({d.divisionBn})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 5 Modular Engine Tabs */}
        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#087EBD] to-[#16B8A6] text-white shadow-sm'
                    : 'bg-[#F4F8FC] text-[#102A43] border border-slate-200 hover:bg-[#E6F4FC]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {loading && (
          <div className="flex items-center gap-2 text-xs text-[#087EBD] font-semibold">
            <RefreshCw className="w-4 h-4 animate-spin" />
            <span>ইনপুটের সম্পূর্ণতা ও সতেজতা যাচাই হচ্ছে; অনুপস্থিত মান শূন্য করা হচ্ছে না…</span>
          </div>
        )}

        {(activeTab === 'predict' || activeTab === 'early-alert') && (
          <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
            <p>এই মডেল নদীর প্রবাহের আপেক্ষিক পরিবর্তন অনুমান করে। এটি সরকারি বন্যা সতর্কবার্তা, বন্যার সম্ভাবনা বা ঘূর্ণিঝড়/জলোচ্ছ্বাসের মডেল নয়।</p>
            <label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={forecastMode === 'demo'} onChange={event => setForecastMode(event.target.checked ? 'demo' : 'live')} />শুধু প্রদর্শনের জন্য সিন্থেটিক ডেমো চালু করুন</label>
            {forecastMode === 'demo' && <strong className="block">DEMO / SIMULATION: এই সংখ্যাগুলো বাস্তব আবহাওয়া বা নির্ভুলতার প্রমাণ নয়।</strong>}
            <p className="text-xs">সরকারি তথ্য: <a className="underline" href="https://ffwc.gov.bd/" target="_blank" rel="noreferrer">FFWC বন্যা সতর্কতা</a> · <a className="underline" href="https://www.bmd.gov.bd/p/Cyclone-Track" target="_blank" rel="noreferrer">BMD ঘূর্ণিঝড় তথ্য</a></p>
          </div>
        )}
        {loadError && <div role="alert" className="space-y-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"><p>{loadError}</p><p>পুরোনো জেলা বা ব্যর্থ অনুরোধের ফল দেখানো হয়নি।</p><button type="button" onClick={() => setReload(value => value + 1)} className="font-bold underline">আবার চেষ্টা করুন</button></div>}

        {/* TAB 1: PREDICT AI FORECASTING & TEMPORAL EVALUATION */}
        {activeTab === 'predict' && !loading && predictData?.districtId === districtId && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F4F8FC] border border-slate-200 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <DataIntegrityBadge status={predictData.dataStatus} />
                <DataIntegrityBadge status={predictData.inputDataStatus} />
                <span className="font-bold text-[#102A43]">
                  {predictData.modelVersion} · {predictData.districtNameBn} জেলা
                </span>
              </div>
              <span className="text-slate-600">{predictData.scoreDisclaimerBn}</span>
            </div>

            <details className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs" open>
              <summary className="cursor-pointer font-bold">তথ্যের উৎস ও মূল্যায়নের সীমা</summary>
              <p className="mt-2">মডেল: {predictData.modelArchitecture} · শেষ সম্পূর্ণ UTC দিন: {predictData.forecastOriginDate}</p>
              <ul className="mt-2 list-disc space-y-1 pl-4">{predictData.evaluationWarnings.map(message => <li key={message}>{message}</li>)}</ul>
              <div className="mt-3 space-y-2">{predictData.sourceProvenance.map(source => <div key={source.id} className="flex flex-wrap items-center gap-2"><DataIntegrityBadge status={source.status} compact /><span>{source.name}</span><span>{source.coverageStart} → {source.coverageEnd} · অনুপস্থিত: {source.missingValues}</span></div>)}</div>
            </details>
            {/* 24h / 48h / 72h Forecast Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {predictData.horizons.map((h) => {
                const st = TIER_STYLES[h.riskTier];
                return (
                  <div
                    key={h.horizon}
                    className={`rounded-2xl border ${st.border} ${st.bg} p-4 space-y-2.5`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#102A43]">{h.labelBn}</span>
                      <span className={`px-2 py-0.5 rounded-md border ${st.border} bg-white text-[11px] font-extrabold ${st.text}`}>
                        {h.riskLabelBn}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-2.5 rounded-xl bg-white/85 border border-white">
                        <div className="text-slate-500">মডেল ঝুঁকি স্কোর</div>
                        <div className={`text-xl font-extrabold tabular-nums ${st.text}`}>
                          {toBnDigits(h.riskScore0to100)} / ১০০
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white/85 border border-white">
                        <div className="text-slate-500">পূর্বাভাস প্রবাহ</div>
                        <div className="text-base font-extrabold text-[#102A43] tabular-nums">
                          {toBnDigits(h.predictedDischargeM3s)} m³/s
                        </div>
                      </div>
                    </div>
                    <div className="text-[11px] text-slate-700 space-y-0.5">
                      <div>
                        {predictData.inputDataStatus === 'DEMO' ? 'সিন্থেটিক বৃষ্টি' : 'NOAA GFS বৃষ্টি'}: <strong>{toBnDigits(h.forecastRainMm)} মি.মি.</strong> · পরীক্ষামূলক ত্রুটি ব্যান্ড: {h.confidenceInterval ? `${toBnDigits(h.confidenceInterval[0])}–${toBnDigits(h.confidenceInterval[1])} m³/s` : 'অপর্যাপ্ত ক্যালিব্রেশন'}
                      </div>
                      <div>পাবলিক GloFAS পূর্বাভাস (আলাদা রেফারেন্স): {h.providerDischargeM3s == null ? 'উপলব্ধ নয়' : toBnDigits(h.providerDischargeM3s) + ' m³/s'}</div>
                      <div>{h.noteBn}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Actual vs Predicted Chart + Real Holdout Test Metrics */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 bg-[#F8FBFF] rounded-2xl border border-slate-200 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#102A43]">
                    {predictData.inputDataStatus === 'DEMO' ? 'সিন্থেটিক রেফারেন্স বনাম মডেল ফল' : 'GloFAS রেফারেন্স বনাম সংরক্ষিত আবহাওয়ার পূর্বাভাসে মডেল ফল'}
                  </h3>
                  <DataIntegrityBadge status={predictData.dataStatus} compact />
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={predictData.validationSeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(v) => String(v).slice(5)} />
                      <YAxis yAxisId="flow" tick={{ fontSize: 10 }} />
                      <YAxis yAxisId="rain" orientation="right" tick={{ fontSize: 10 }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Bar yAxisId="rain" dataKey="rainfallMm" name="বৃষ্টিপাত (মি.মি.)" fill="#93C5FD" opacity={0.45} />
                      <Line
                        type="monotone"
                        yAxisId="flow"
                        dataKey="actualDischargeM3s"
                        name={predictData.inputDataStatus === 'DEMO' ? 'সিন্থেটিক প্রবাহ (m³/s)' : 'GloFAS মডেল-করা প্রবাহ (m³/s)'}
                        stroke="#102A43"
                        strokeWidth={2.2}
                        dot={false}
                      />
                      <Line
                        type="monotone"
                        yAxisId="flow"
                        dataKey="predictedDischargeM3s"
                        name="Predict AI পূর্বাভাস (m³/s)"
                        stroke="#087EBD"
                        strokeWidth={2}
                        strokeDasharray="5 3"
                        dot={false}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-5 bg-[#F8FBFF] rounded-2xl border border-slate-200 p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#102A43]">
                    পৃথক টেস্ট অংশে ঐতিহাসিক তুলনা (বাস্তব বন্যার স্কোর নয়)
                  </h3>
                </div>
                <div className="grid grid-cols-3 gap-2 tabular-nums">
                  <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                    <div className="text-slate-500">MAE</div>
                    <div className="text-base font-extrabold text-[#102A43]">
                      {predictData.evaluationMetrics.maeM3s}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                    <div className="text-slate-500">RMSE</div>
                    <div className="text-base font-extrabold text-[#087EBD]">
                      {predictData.evaluationMetrics.rmseM3s}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                    <div className="text-slate-500">F1-Score</div>
                    <div className="text-base font-extrabold text-[#15803D]">
                      {percent(predictData.evaluationMetrics.f1Score)}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                    <div className="text-slate-500">Precision</div>
                    <div className="font-bold text-[#102A43]">
                      {percent(predictData.evaluationMetrics.precision)}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                    <div className="text-slate-500">Recall</div>
                    <div className="font-bold text-[#102A43]">
                      {percent(predictData.evaluationMetrics.recall)}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                    <div className="text-slate-500">Accuracy</div>
                    <div className="font-bold text-[#102A43]">
                      {percent(predictData.evaluationMetrics.accuracy)}
                    </div>
                  </div>
                </div>

                {/* Confusion Matrix */}
                <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1.5">
                  <div className="font-bold text-[#102A43]">
                    Confusion Matrix ({predictData.evaluationMetrics.testSamplesCount} টেস্ট দিন · সীমা {predictData.evaluationMetrics.thresholdM3s} m³/s)
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-[11px] tabular-nums">
                    <div className="p-2 rounded bg-emerald-50 border border-emerald-200">
                      True Positive (TP): <strong>{predictData.evaluationMetrics.confusionMatrix.tp}</strong>
                    </div>
                    <div className="p-2 rounded bg-amber-50 border border-amber-200">
                      False Positive (FP): <strong>{predictData.evaluationMetrics.confusionMatrix.fp}</strong>
                    </div>
                    <div className="p-2 rounded bg-orange-50 border border-orange-200">
                      False Negative (FN): <strong>{predictData.evaluationMetrics.confusionMatrix.fn}</strong>
                    </div>
                    <div className="p-2 rounded bg-sky-50 border border-sky-200">
                      True Negative (TN): <strong>{predictData.evaluationMetrics.confusionMatrix.tn}</strong>
                    </div>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-white border border-slate-200 text-[11px] text-slate-600 space-y-1">
                  <div>
                    <strong>Temporal Split:</strong> Train {predictData.splitSummary.trainDays}d · Val {predictData.splitSummary.valDays}d · Calibration {predictData.splitSummary.calibrationDays}d · Test {predictData.splitSummary.testDays}d
                  </div>
                  <div>{predictData.limitationsNoteBn}</div>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-4 text-xs">
              <h3 className="mb-2 font-bold">প্রতি ধাপে টেস্ট ফল: একই দিনে আগের প্রবাহ ধরে রাখার বেসলাইনের সঙ্গে তুলনা</h3>
              <table className="w-full text-left"><thead><tr><th className="p-2">ধাপ</th><th className="p-2">নমুনা</th><th className="p-2">মডেল RMSE</th><th className="p-2">বেসলাইন RMSE</th><th className="p-2">উচ্চ প্রবাহের উদাহরণ</th><th className="p-2">F1</th><th className="p-2">টেস্টে ব্যান্ড কভারেজ</th></tr></thead>
                <tbody>{predictData.horizonEvaluations.map(row => <tr key={row.horizon} className="border-t"><td className="p-2">{row.horizon}</td><td className="p-2">{row.samples}</td><td className="p-2">{row.rmse?.toFixed(2) ?? 'N/A'}</td><td className="p-2">{row.persistenceRmse?.toFixed(2) ?? 'N/A'}</td><td className="p-2">{row.positiveEvents}</td><td className="p-2">{percent(row.f1Score)}</td><td className="p-2">{percent(row.holdoutBandCoverage)}</td></tr>)}</tbody>
              </table><p className="mt-2 text-slate-600">N/A অর্থ স্কোরটি বিচার করার উদাহরণ নেই। কভারেজ হলো ঐতিহাসিক টেস্টে ব্যান্ডের মধ্যে থাকা ফলের অনুপাত; ভবিষ্যতের নিশ্চয়তা নয়।</p>
            </div>
            {/* Feature Weights & Explainability */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
              <div className="lg:col-span-6 p-4 rounded-xl bg-[#F4F8FC] border border-slate-200 space-y-2">
                <div className="font-bold text-[#102A43]">মডেলের বৈশিষ্ট্য গুরুত্ব (Feature Contributions)</div>
                {predictData.featureImportances.map((f) => (
                  <div key={f.featureBn} className="space-y-1">
                    <div className="flex justify-between font-semibold text-slate-700">
                      <span>{f.featureBn}</span>
                      <span className="tabular-nums">{toBnDigits(f.weightPct)}%</span>
                    </div>
                    <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#087EBD]"
                        style={{ width: `${Math.max(4, f.weightPct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="lg:col-span-6 p-4 rounded-xl bg-[#FFF8EB] border border-amber-200 space-y-1.5">
                <div className="font-bold text-[#102A43]">AI ব্যাখ্যা ও স্বচ্ছতা নোট:</div>
                {predictData.explainabilityFactorsBn.map((line, i) => (
                  <p key={i} className="text-slate-700">
                    • {line}
                  </p>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: GEOINTELLIGENCE & LIFE/ASSET PROTECTION */}
        {activeTab === 'geo' && !loading && geoData?.districtId === districtId && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-xl bg-[#F4F8FC] border border-slate-200 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <DataIntegrityBadge status={geoData.satelliteDataStatus} />
                <DataIntegrityBadge status={geoData.extentDataStatus} />
                <span className="font-bold text-[#102A43]">
                  {geoData.districtNameBn} — Sentinel-1 SAR বন্যার বিস্তার ও জীবন-সম্পদ সুরক্ষা বিশ্লেষণ
                </span>
              </div>
              <span className="text-slate-500">
                STAC স্যাটেলাইট মেটাডেটা বাস্তব; GEE কী না থাকলে প্লাবন মাস্ক ডেমো রেফারেন্স হিসেবে ব্যবহৃত হয়
              </span>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div className="p-4 rounded-2xl bg-[#E6F4FC] border border-[#21A9E8]/30">
                <div className="text-slate-600">সম্ভাব্য ঝুঁকিপূর্ণ মানুষ (Exposed)</div>
                <div className="text-xl font-extrabold text-[#087EBD] mt-1 tabular-nums">
                  {toBnDigits(geoData.assetExposure.potentiallyExposedPeople.toLocaleString('en-IN'))} জন
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">BBS ২০২২ জনশুমারি রেফারেন্স</div>
              </div>
              <div className="p-4 rounded-2xl bg-[#F0FDF4] border border-emerald-200">
                <div className="text-slate-600">সম্ভাব্য প্লাবিত জমি vs স্থায়ী নদী</div>
                <div className="text-xl font-extrabold text-[#15803D] mt-1 tabular-nums">
                  {toBnDigits(geoData.potentialFloodExtentKm2)} কি.মি.²
                </div>
                <div className="text-[11px] text-slate-600 mt-0.5">
                  স্থায়ী নদী আলাদা: {toBnDigits(geoData.permanentRiverKm2)} বর্গকি.মি.
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-[#FFF8EB] border border-amber-200">
                <div className="text-slate-600">ঝুঁকিপূর্ণ কৃষি জমি</div>
                <div className="text-xl font-extrabold text-[#B45309] mt-1 tabular-nums">
                  {toBnDigits(geoData.assetExposure.exposedCroplandKm2)} বর্গকি.মি.
                </div>
                <div className="text-[11px] text-slate-600 mt-0.5">
                  অগ্রাধিকার এলাকা: {geoData.assetExposure.highPriorityZonesBn.join(', ')}
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-[#F8F5FF] border border-purple-200">
                <div className="text-slate-600">প্রস্তুতি ও সাড়া দেওয়ার সক্ষমতা</div>
                <div className="text-xl font-extrabold text-[#6D28D9] mt-1 tabular-nums">
                  {toBnDigits(geoData.assetExposure.preparednessCoveragePct)}%
                </div>
                <div className="text-[11px] text-slate-600 mt-0.5">
                  {geoData.assetExposure.responseReadinessLabelBn}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
              <div className="lg:col-span-7 bg-[#F8FBFF] rounded-2xl border border-slate-200 p-4 space-y-2.5">
                <div className="font-bold text-sm text-[#102A43] inline-flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#087EBD]" />
                  <span>Sentinel-1 SAR + Optical প্রাক/পরবর্তী প্রক্রিয়াকরণ ধাপসমূহ</span>
                </div>
                {geoData.pipelineSteps.map((st) => (
                  <div
                    key={st.step}
                    className="p-3 rounded-xl bg-white border border-slate-200 flex items-start justify-between gap-3"
                  >
                    <div>
                      <div className="font-bold text-[#102A43]">
                        ধাপ {toBnDigits(st.step)}: {st.titleBn}
                      </div>
                      <div className="text-slate-600 mt-0.5">{st.detailBn}</div>
                    </div>
                    <DataIntegrityBadge
                      status={st.step === 1 && geoData.satelliteDataStatus === 'REAL' ? 'REAL' : 'DEMO'}
                      compact
                    />
                  </div>
                ))}
              </div>

              <div className="lg:col-span-5 bg-[#F8FBFF] rounded-2xl border border-slate-200 p-4 space-y-3">
                <div className="font-bold text-sm text-[#102A43]">সর্বশেষ আসল স্যাটেলাইট দৃশ্য (STAC)</div>
                {geoData.sentinel1Scene ? (
                  <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#087EBD]">Sentinel-1 SAR (মেঘ ভেদকারী রাডার)</span>
                      <DataIntegrityBadge status="REAL" compact />
                    </div>
                    <div className="text-[11px] text-slate-600 break-all">{geoData.sentinel1Scene.id}</div>
                    <div className="text-[11px] text-slate-500">
                      অধিগ্রহণ: {new Date(geoData.sentinel1Scene.datetime).toLocaleString('bn-BD')}
                    </div>
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-white border border-slate-200 text-slate-500">
                    সাম্প্রতিক Sentinel-1 দৃশ্য খুঁজে পাওয়া যায়নি।
                  </div>
                )}

                {geoData.sentinel2Scene && (
                  <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#15803D]">Sentinel-2 অপটিক্যাল</span>
                      <DataIntegrityBadge status="REAL" compact />
                    </div>
                    <div className="text-[11px] text-slate-600 break-all">{geoData.sentinel2Scene.id}</div>
                    <div className="text-[11px] text-slate-500">
                      মেঘের আচ্ছাদন: {geoData.sentinel2Scene.cloudCoverPercent ?? '—'}%
                    </div>
                  </div>
                )}

                <div className="p-3 rounded-xl bg-[#F0FDF4] border border-emerald-200 text-emerald-950 leading-relaxed">
                  {geoData.assetExposure.protectionNoteBn}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: IMPACTNET CASCADING INFRASTRUCTURE GRAPH */}
        {activeTab === 'impactnet' && !loading && impactData?.districtId === districtId && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F8F5FF] border border-purple-200 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <DataIntegrityBadge status="SIMULATION" />
                <span className="font-bold text-[#102A43]">
                  ImpactNet অবকাঠামো ক্যাসকেড নেটওয়ার্ক — {impactData.districtNameBn}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {(['moderate', 'severe', 'extreme'] as const).map((sev) => (
                  <button
                    key={sev}
                    type="button"
                    onClick={() => setImpactSeverity(sev)}
                    className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
                      impactSeverity === sev
                        ? 'bg-[#6D28D9] text-white'
                        : 'bg-white text-[#102A43] border border-slate-200'
                    }`}
                  >
                    {sev === 'moderate' ? 'মাঝারি' : sev === 'severe' ? 'তীব্র' : 'অতি-জরুরি'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Interactive SVG Dependency Graph */}
              <div className="lg:col-span-8 bg-[#0E2439] rounded-2xl p-4 text-white overflow-x-auto">
                <svg viewBox="0 0 760 320" className="w-full min-w-[580px] h-[300px]">
                  {impactData.edges.map((edge, idx) => {
                    const fromNode = impactData.nodes.find((n) => n.id === edge.from);
                    const toNode = impactData.nodes.find((n) => n.id === edge.to);
                    if (!fromNode || !toNode) return null;
                    const high = edge.propagatedRiskPct >= 70;
                    return (
                      <g key={idx}>
                        <line
                          x1={fromNode.x}
                          y1={fromNode.y}
                          x2={toNode.x}
                          y2={toNode.y}
                          stroke={high ? '#F87171' : '#38BDF8'}
                          strokeWidth={high ? 3 : 2}
                          strokeDasharray={high ? '6 4' : undefined}
                          opacity={0.75}
                        />
                        <text
                          x={(fromNode.x + toNode.x) / 2}
                          y={(fromNode.y + toNode.y) / 2 - 6}
                          fill="#CBD5E1"
                          fontSize="9"
                          textAnchor="middle"
                        >
                          {toBnDigits(edge.propagatedRiskPct)}%
                        </text>
                      </g>
                    );
                  })}

                  {impactData.nodes.map((node) => {
                    const fill =
                      node.status === 'disrupted'
                        ? '#DC2626'
                        : node.status === 'strained'
                          ? '#D97706'
                          : '#059669';
                    return (
                      <g key={node.id}>
                        <rect
                          x={node.x - 68}
                          y={node.y - 26}
                          width={136}
                          height={52}
                          rx={12}
                          fill={fill}
                          stroke="#FFFFFF"
                          strokeOpacity={0.35}
                          strokeWidth={1.5}
                        />
                        <text
                          x={node.x}
                          y={node.y - 4}
                          fill="#FFFFFF"
                          fontSize="11"
                          fontWeight="bold"
                          textAnchor="middle"
                        >
                          {node.labelBn}
                        </text>
                        <text
                          x={node.x}
                          y={node.y + 14}
                          fill="#F8FAFC"
                          fontSize="10"
                          textAnchor="middle"
                        >
                          ঝুঁকি: {toBnDigits(node.impactScorePct)}% ({node.status})
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="lg:col-span-4 space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200">
                    <div className="text-slate-600">ব্যাহত নোড</div>
                    <div className="text-xl font-extrabold text-red-700">
                      {toBnDigits(impactData.summaryMetrics.disruptedNodesCount)}টি
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                    <div className="text-slate-600">ঝুঁকিতে হাসপাতাল/আশ্রয়</div>
                    <div className="text-xl font-extrabold text-amber-800">
                      {toBnDigits(
                        impactData.summaryMetrics.hospitalsAtRisk +
                          impactData.summaryMetrics.isolatedShelters
                      )}টি
                    </div>
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F4F8FC] border border-slate-200 leading-relaxed text-[#102A43]">
                  <strong>অ্যাকশন পরামর্শ (সিমুলেশন):</strong> {impactData.summaryMetrics.recommendationBn}
                </div>
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {impactData.nodes.map((n) => (
                    <div
                      key={n.id}
                      className="p-2 rounded-lg bg-white border border-slate-200 flex items-center justify-between"
                    >
                      <span className="font-semibold text-[#102A43]">{n.labelBn}</span>
                      <span className="font-bold text-slate-600">{toBnDigits(n.impactScorePct)}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: EARLYALERT AI */}
        {activeTab === 'early-alert' && !loading && predictData?.districtId === districtId && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-[#FFF8EB] border border-amber-300 text-xs">
              <div className="space-y-1">
                <div className="flex items-center gap-2 font-bold text-[#102A43] text-sm">
                  <AlertTriangle className="w-4 h-4 text-[#EA580C]" />
                  <span>EarlyAlert — পরীক্ষামূলক নদী-প্রবাহ নজরদারি</span>
                  <DataIntegrityBadge status={alertSimMode || forecastMode === 'demo' ? 'SIMULATION' : 'MODEL OUTPUT'} compact />
                </div>
                <p className="text-slate-700">
                  Predict AI-এর সূত্র-ভিত্তিক স্কোরকে চারটি নজরদারি স্তরে দেখায়; এগুলো সরকারি নদীর বিপদসীমা নয় (সরকারি ৯৯৯/১০৯০ এর বিকল্প নয়)।
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAlertSimMode((v) => !v)}
                  className={`px-3 py-2 rounded-xl font-bold border cursor-pointer ${
                    alertSimMode
                      ? 'bg-[#DC2626] text-white border-[#DC2626]'
                      : 'bg-white text-[#102A43] border-slate-300'
                  }`}
                >
                  {alertSimMode ? 'সিমুলেশন সতর্কতা চালু' : 'জরুরি সতর্কতা সিমুলেট করুন'}
                </button>
                <button
                  type="button"
                  onClick={handleTriggerBrowserNotification}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#087EBD] text-white font-bold cursor-pointer"
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>ব্রাউজার এলার্ট পরীক্ষা করুন</span>
                </button>
              </div>
            </div>

            {notifStatus && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900">
                {notifStatus}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              {predictData.horizons.map((h) => {
                const effScore = alertSimMode ? Math.min(96, h.riskScore0to100 + 38) : h.riskScore0to100;
                const effTier: PredictRiskTier =
                  effScore >= 75 ? 'RED' : effScore >= 52 ? 'ORANGE' : effScore >= 30 ? 'YELLOW' : 'GREEN';
                const st = TIER_STYLES[effTier];
                return (
                  <div key={h.horizon} className={`p-4 rounded-2xl border ${st.border} ${st.bg} space-y-2`}>
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#102A43]">
                        {predictData.districtNameBn} · {h.labelBn}
                      </span>
                      <span className={`px-2 py-0.5 rounded bg-white border ${st.border} font-bold ${st.text}`}>
                        {effTier}
                      </span>
                    </div>
                    <div className="text-slate-700">
                      <strong>ট্রিগার:</strong> পূর্বাভাস বৃষ্টি {toBnDigits(h.forecastRainMm)} মি.মি., মডেল প্রবাহ {toBnDigits(h.predictedDischargeM3s)} m³/s
                    </div>
                    <div className="p-2.5 rounded-xl bg-white/90 text-[#102A43]">
                      <strong>নাগরিক করণীয়:</strong>{' '}
                      {effTier === 'RED' || effTier === 'ORANGE'
                        ? 'গুরুত্বপূর্ণ দলিল, শুকনো খাবার ও ওষুধ প্রস্তুত রাখুন; নিচু এলাকার পাকা ফসল কেটে উঁচু স্থানে তুলুন।'
                        : 'স্বাভাবিক কাজকর্ম চালিয়ে যান এবং ৬ ঘণ্টা পরপর নদী ও বৃষ্টির আপডেট দেখুন।'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 5: CLIMATELAB SYNTHETIC DATA GENERATOR */}
        {activeTab === 'climatelab' && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-purple-50 border-2 border-purple-300 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 font-extrabold text-purple-900">
                <ShieldCheck className="w-4 h-4" />
                <span>SYNTHETIC DATA — NOT REAL-WORLD OBSERVATIONS</span>
                <DataIntegrityBadge status="SIMULATION" compact />
              </div>
              <span className="text-purple-800">
                চরম বৃষ্টিপাত স্ট্রেস-টেস্ট ও সেন্সর ডেটা গ্যাপ পূরণ (Imputation) পরীক্ষাগার
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-2xl bg-[#F4F8FC] border border-slate-200 text-xs">
              <div>
                <label className="block font-bold text-[#102A43] mb-1">সিন্থেটিক দৃশ্যপট</label>
                <select
                  value={labScenario}
                  onChange={(e) =>
                    setLabScenario(
                      e.target.value as 'extreme-monsoon' | 'flash-flood' | 'sensor-gap-fill'
                    )
                  }
                  className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 font-semibold"
                >
                  <option value="extreme-monsoon">চরম বর্ষা স্ট্রেস-টেস্ট (Extreme Monsoon)</option>
                  <option value="flash-flood">আকস্মিক পাহাড়ি ঢল (Flash Flood Spike)</option>
                  <option value="sensor-gap-fill">সেন্সর ডেটা গ্যাপ পূরণ (Gap Imputation)</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-[#102A43] mb-1">
                  বৃষ্টিপাত গুণক: {toBnDigits(labMultiplier.toFixed(1))}x
                </label>
                <input
                  type="range"
                  min="1.1"
                  max="3.2"
                  step="0.1"
                  value={labMultiplier}
                  onChange={(e) => setLabMultiplier(Number(e.target.value))}
                  className="w-full"
                />
              </div>
              <div>
                <label className="block font-bold text-[#102A43] mb-1">
                  অনুপস্থিত সেন্সর হার: {toBnDigits(labMissingPct)}%
                </label>
                <input
                  type="range"
                  min="5"
                  max="40"
                  step="5"
                  value={labMissingPct}
                  onChange={(e) => setLabMissingPct(Number(e.target.value))}
                  className="w-full"
                />
              </div>
            </div>

            {labData && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-8 bg-[#F8FBFF] rounded-2xl border border-slate-200 p-4">
                  <div className="text-xs font-bold text-[#102A43] mb-2">
                    ঐতিহাসিক ERA5 ভিত্তি বনাম সিন্থেটিক বৃষ্টি ও ইমপিউটেড প্রবাহ ({labData.districtNameBn})
                  </div>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={labData.series}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="dayLabel" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                        <Bar
                          dataKey="historicalBaselineRainMm"
                          name="ERA5 ভিত্তি বৃষ্টি (মি.মি.)"
                          fill="#94A3B8"
                        />
                        <Bar
                          dataKey="syntheticRainMm"
                          name="সিন্থেটিক চরম বৃষ্টি (মি.মি.)"
                          fill="#7C3AED"
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="lg:col-span-4 space-y-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200">
                    <div className="text-slate-500">সিন্থেটিক সর্বোচ্চ দৈনিক বৃষ্টি</div>
                    <div className="text-xl font-extrabold text-purple-700 tabular-nums">
                      {toBnDigits(labData.peakSyntheticRainMm)} মি.মি.
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200">
                    <div className="text-slate-500">সিন্থেটিক সর্বোচ্চ নদী প্রবাহ</div>
                    <div className="text-xl font-extrabold text-[#087EBD] tabular-nums">
                      {toBnDigits(labData.peakSyntheticDischargeM3s)} m³/s
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200">
                    <div className="text-slate-500">গ্যাপ ইমপিউটেশন RMSE</div>
                    <div className="text-lg font-extrabold text-[#15803D] tabular-nums">
                      {toBnDigits(labData.imputationRmseMm)} মি.মি.
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      শুধুমাত্র স্ট্রেস-টেস্টিং সিমুলেশনের জন্য — প্রকৃত পর্যবেক্ষণ নয়
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
