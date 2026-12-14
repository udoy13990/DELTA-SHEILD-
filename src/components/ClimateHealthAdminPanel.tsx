import React, { useEffect, useState } from 'react';
import { Activity, Cpu, Database, RefreshCw } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { toBnDigits } from '../data/demoFloodData';
import type { ClimateHealthReport } from '../types';
import { DataIntegrityBadge } from './DataIntegrityBadge';

export function ClimateHealthAdminPanel() {
  const [report, setReport] = useState<ClimateHealthReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadHealth = async (force = false) => {
    setLoading(true); setError(''); setReport(null);
    try {
      const res = await apiRequest<ClimateHealthReport>(
        `/api/climate/health${force ? '?refresh=1' : ''}`
      );
      setReport(res);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'API স্বাস্থ্য তথ্য পাওয়া যায়নি।');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHealth(false);
  }, []);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#087EBD]">
            <Database className="w-4 h-4" />
            <span>CLIMATE DATA INTEGRITY & MODEL MONITORING CENTER</span>
          </div>
          <h3 className="text-lg font-bold text-[#102A43] mt-0.5">
            বাস্তব API স্বাস্থ্য, ডেটা সতেজতা ও AI মডেল নিরীক্ষা প্যানেল
          </h3>
          <p className="text-xs text-slate-600">
            প্রতিটি জলবায়ু API-এর আসল সংযোগ স্থিতি (REAL vs UNAVAILABLE), লেটেন্সি এবং Predict AI মডেল স্পেসিফিকেশন
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadHealth(true)}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E6F4FC] text-[#087EBD] text-xs font-bold hover:bg-[#D5ECFA] cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>API স্বাস্থ্য পরীক্ষা করুন</span>
        </button>
      </div>

      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-900">{error}</p>}
      {report ? (
        <div className="space-y-4">
          {/* Summary KPI Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs tabular-nums">
            <div className="p-3.5 rounded-xl bg-[#F0FDF4] border border-emerald-200">
              <div className="text-slate-600">সক্রিয় রিয়েল API উৎস</div>
              <div className="text-xl font-extrabold text-[#15803D] mt-0.5">
                {toBnDigits(report.connectedCount)} / {toBnDigits(report.totalSources)}
              </div>
              <div className="text-[11px] text-slate-500">Zero-key ওপেন ফিড সক্রিয়</div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#E6F4FC] border border-[#21A9E8]/30">
              <div className="text-slate-600">ডেটা অনুপস্থিতির হার (Missingness)</div>
              <div className="text-xl font-extrabold text-[#087EBD] mt-0.5">
                {report.missingDataRatePct === null ? 'N/A' : toBnDigits(report.missingDataRatePct) + '%'}
              </div>
              <div className="text-[11px] text-slate-500">৬৪ জেলা লাইভ পর্যবেক্ষণে</div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F4F8FC] border border-slate-200">
              <div className="text-slate-600">মডেল সংস্করণ</div>
              <div className="text-sm font-extrabold text-[#102A43] mt-1 inline-flex items-center gap-1">
                <Cpu className="w-4 h-4 text-[#087EBD]" />
                {report.modelStatus.version}
              </div>
              <div className="text-[11px] text-slate-500">৬০/১৫/১০/১৫ কালানুক্রমিক ভাগ</div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#FFF8EB] border border-amber-200">
              <div className="text-slate-600">প্ল্যাটফর্ম পলিগন মোড</div>
              <div className="text-base font-extrabold text-[#B45309] mt-0.5">
                {report.activeMode === 'LIVE' ? 'LIVE GEE' : 'DEMO POLYGONS'}
              </div>
              <div className="text-[11px] text-slate-500">স্বচ্ছ ডেটা লেবেলিং সক্রিয়</div>
            </div>
          </div>

          {/* Per-Source Health Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {report.sources.map((src) => (
              <div
                key={src.id}
                className="p-3.5 rounded-xl bg-[#F8FBFF] border border-slate-200 flex flex-col justify-between space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-[#102A43]">{src.nameBn}</div>
                    <div className="text-[11px] text-slate-500">{src.name}</div>
                  </div>
                  <DataIntegrityBadge status={src.status} compact />
                </div>
                <div className="text-[11px] text-slate-700">{src.details}</div>
                <div className="flex items-center justify-between pt-1 border-t border-slate-200/70 text-[10px] text-slate-500 tabular-nums">
                  <span>{src.category}</span>
                  <span>
                    {src.latencyMs != null ? `${src.latencyMs} ms` : src.optionalEnvVar ?? '—'}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="p-3.5 rounded-xl bg-[#102A43] text-slate-200 text-xs flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#38BDF8]" />
              <span>
                <strong>Model Architecture:</strong> {report.modelStatus.architecture}<br />সর্বশেষ প্রকৃত মডেল মূল্যায়ন: {report.modelStatus.lastEvaluatedAt ? new Date(report.modelStatus.lastEvaluatedAt).toLocaleString('bn-BD') : 'এখনো হয়নি'}
              </span>
            </div>
            <span className="text-[11px] text-sky-200">
              সর্বশেষ নিরীক্ষা: {new Date(report.checkedAt).toLocaleTimeString('bn-BD')}
            </span>
          </div>
        </div>
      ) : (
        <div className="py-8 text-center text-xs text-slate-500">
          {loading ? 'জলবায়ু API স্বাস্থ্য তথ্য লোড হচ্ছে...' : 'তথ্য পাওয়া যায়নি। আবার স্বাস্থ্য পরীক্ষা করুন।'}
        </div>
      )}
    </div>
  );
}
