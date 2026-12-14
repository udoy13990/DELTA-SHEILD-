import React, { useEffect, useState } from 'react';
import { Bot, Compass, RefreshCw, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { toBnDigits } from '../data/demoFloodData';
import type { RescueOptimizerResult } from '../types';
import { DataIntegrityBadge } from './DataIntegrityBadge';

export function RescueOptimizerPanel() {
  const [totalTeams, setTotalTeams] = useState(40);
  const [totalBoats, setTotalBoats] = useState(90);
  const [totalFoodKits, setTotalFoodKits] = useState(4000);
  const [totalMedicalKits, setTotalMedicalKits] = useState(1200);
  const [priorityFocus, setPriorityFocus] = useState<'balanced' | 'lives-first' | 'remote-haor'>(
    'lives-first'
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<RescueOptimizerResult | null>(null);

  const runSimulation = async () => {
    setLoading(true); setError(''); setResult(null);
    try {
      const res = await apiRequest<RescueOptimizerResult>('/api/rescue-optimizer/simulate', {
        method: 'POST',
        body: JSON.stringify({
          totalTeams,
          totalBoats,
          totalFoodKits,
          totalMedicalKits,
          priorityFocus,
        }),
      });
      setResult(res);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'বণ্টনের ফল পাওয়া যায়নি।');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runSimulation();
  }, [priorityFocus]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#6D28D9]">
            <Bot className="w-4 h-4" />
            <span>DELTASHIELD RESOURCE ALLOCATION SIMULATION</span>
            <DataIntegrityBadge status="SIMULATION" compact />
          </div>
          <h3 className="text-lg font-bold text-[#102A43] mt-0.5">
            উদ্ধার ও ত্রাণ বণ্টন অপ্টিমাইজেশন সিমুলেটর (জনসংখ্যা বনাম সূত্র-ভিত্তিক বণ্টন)
          </h3>
          <p className="text-xs text-slate-600">
            উপলব্ধ মডেল-তথ্য ও ডেমো এক্সপোজার অনুমানে উদ্ধারকারী দল, নৌকা, খাদ্য ও মেডিকেল কিট বণ্টনের তুলনামূলক সিদ্ধান্ত-সহায়তা সিমুলেশন
          </p>
        </div>

        <button
          type="button"
          onClick={runSimulation}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#6D28D9] to-[#087EBD] text-white text-xs font-bold cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>সিমুলেশন পুনরায় চালান</span>
        </button>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 text-xs bg-[#F4F8FC] p-4 rounded-2xl border border-slate-200">
        <div>
          <label className="block font-bold text-[#102A43] mb-1">উদ্ধার দল ({toBnDigits(totalTeams)})</label>
          <input
            type="range"
            min="0"
            max="120"
            step="5"
            value={totalTeams}
            onChange={(e) => setTotalTeams(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <div>
          <label className="block font-bold text-[#102A43] mb-1">উদ্ধার নৌকা ({toBnDigits(totalBoats)})</label>
          <input
            type="range"
            min="0"
            max="250"
            step="5"
            value={totalBoats}
            onChange={(e) => setTotalBoats(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <div>
          <label className="block font-bold text-[#102A43] mb-1">খাদ্য প্যাকেট ({toBnDigits(totalFoodKits)})</label>
          <input
            type="range"
            min="0"
            max="15000"
            step="500"
            value={totalFoodKits}
            onChange={(e) => setTotalFoodKits(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <div>
          <label className="block font-bold text-[#102A43] mb-1">মেডিকেল কিট ({toBnDigits(totalMedicalKits)})</label>
          <input
            type="range"
            min="0"
            max="5000"
            step="100"
            value={totalMedicalKits}
            onChange={(e) => setTotalMedicalKits(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <div className="col-span-2 lg:col-span-1">
          <label className="block font-bold text-[#102A43] mb-1">বণ্টন কৌশল</label>
          <select
            value={priorityFocus}
            onChange={(e) =>
              setPriorityFocus(e.target.value as 'balanced' | 'lives-first' | 'remote-haor')
            }
            className="w-full px-2.5 py-2 rounded-xl bg-white border border-slate-300 font-semibold"
          >
            <option value="lives-first">জীবন সুরক্ষা অগ্রাধিকার</option>
            <option value="remote-haor">দুর্গম হাওর ও চর অগ্রাধিকার</option>
            <option value="balanced">ভারসাম্যপূর্ণ বণ্টন</option>
          </select>
        </div>
      </div>

      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-900">{error}</p>}
      {result && (
        <div className="space-y-4">
          {/* Basic vs AI Comparison */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="font-bold text-slate-700 flex items-center justify-between">
                <span>সাধারণ বণ্টন (Basic Population Proportional)</span>
                <span className="text-[10px] font-bold text-slate-500">BASELINE</span>
              </div>
              <div className="grid grid-cols-3 gap-2 tabular-nums">
                <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                  <div className="text-slate-500">সম্ভাব্য সহায়তাপ্রাপ্ত</div>
                  <div className="text-base font-extrabold text-[#102A43]">
                    {toBnDigits(result.basicAllocation.estimatedPeopleReached.toLocaleString('en-IN'))} জন
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                  <div className="text-slate-500">উচ্চ-ঝুঁকি কভারেজ</div>
                  <div className="text-base font-extrabold text-[#102A43]">
                    {toBnDigits(result.basicAllocation.highRiskCoveragePct)}%
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                  <div className="text-slate-500">গড় সাড়া সময়</div>
                  <div className="text-base font-extrabold text-[#EA580C]">
                    {result.basicAllocation.avgResponseHours === null ? 'মূল্যায়িত নয়' : toBnDigits(result.basicAllocation.avgResponseHours) + ' ঘণ্টা'}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-gradient-to-br from-[#F0FDF4] to-[#E6F4FC] border border-[#16B8A6]/40 space-y-2">
              <div className="font-bold text-[#102A43] flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5">
                  <Compass className="w-4 h-4 text-[#15803D]" />
                  সূত্র-ভিত্তিক ঝুঁকি বণ্টন ({result.scenarioLabelBn})
                </span>
                <DataIntegrityBadge status="SIMULATION" compact />
              </div>
              <div className="grid grid-cols-3 gap-2 tabular-nums">
                <div className="p-2.5 rounded-xl bg-white border border-emerald-200">
                  <div className="text-slate-500">সম্ভাব্য সহায়তাপ্রাপ্ত</div>
                  <div className="text-base font-extrabold text-[#15803D]">
                    {toBnDigits(result.aiOptimizedAllocation.estimatedPeopleReached.toLocaleString('en-IN'))} জন
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-white border border-emerald-200">
                  <div className="text-slate-500">উচ্চ-ঝুঁকি কভারেজ</div>
                  <div className="text-base font-extrabold text-[#087EBD]">
                    {toBnDigits(result.aiOptimizedAllocation.highRiskCoveragePct)}%
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-white border border-emerald-200">
                  <div className="text-slate-500">গড় সাড়া সময়</div>
                  <div className="text-base font-extrabold text-[#15803D]">
                    {result.aiOptimizedAllocation.avgResponseHours === null ? 'মূল্যায়িত নয়' : toBnDigits(result.aiOptimizedAllocation.avgResponseHours) + ' ঘণ্টা'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Allocation Table */}
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#102A43] text-white">
                <tr>
                  <th className="py-2.5 px-3">অগ্রাধিকার জেলা</th>
                  <th className="py-2.5 px-3">ঝুঁকি স্কোর</th>
                  <th className="py-2.5 px-3">সাধারণ দল</th>
                  <th className="py-2.5 px-3">ঝুঁকি-ভিত্তিক দল ও নৌকা</th>
                  <th className="py-2.5 px-3">খাদ্য ও মেডিকেল কিট</th>
                  <th className="py-2.5 px-3 text-right">দল বণ্টনের পরিবর্তন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {result.allocationsByDistrict.map((row) => (
                  <tr key={row.districtId} className="hover:bg-[#F8FBFF]">
                    <td className="py-2.5 px-3 font-bold text-[#102A43]">
                      {row.districtNameBn}
                      <span className="block text-[10px] font-normal text-slate-500">
                        ঝুঁকিতে ~{toBnDigits(row.exposedPopThousands)} হাজার মানুষ
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-bold text-[#EA580C]">
                      {toBnDigits(row.riskScore0to100)} / ১০০
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{toBnDigits(row.basicTeams)} দল</td>
                    <td className="py-2.5 px-3 font-bold text-[#087EBD]">
                      {toBnDigits(row.aiTeams)} দল · {toBnDigits(row.aiBoats)} নৌকা
                    </td>
                    <td className="py-2.5 px-3 text-slate-700">
                      {toBnDigits(row.aiFoodKits)} খাদ্য · {toBnDigits(row.aiMedicalKits)} মেডিকেল
                    </td>
                    <td className={`py-2.5 px-3 text-right font-bold ${row.estimatedCoverageGainPct < 0 ? 'text-amber-800' : 'text-slate-700'}`}>
                      {row.estimatedCoverageGainPct > 0 ? '+' : ''}{toBnDigits(row.estimatedCoverageGainPct)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs space-y-1 text-slate-700">
            <div className="font-bold text-[#102A43] inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#087EBD]" />
              <span>অপ্টিমাইজেশন সিমুলেশন নোট:</span>
            </div>
            {result.keyInsightsBn.map((ins, i) => (
              <div key={i}>• {ins}</div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
