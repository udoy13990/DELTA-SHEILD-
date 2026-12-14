import React, { useId, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import { useSystem } from '../context/SystemContext';
import { COMMUNITY_REPORT_CATEGORIES, COMMUNITY_REPORT_LIMITS as LIMITS } from '../data/communityReports';
import { getUpazilasForDistrict, toBnDigits } from '../data/demoFloodData';
import { apiRequest } from '../lib/api';
import type { CommunityFloodReport, CommunityProblemCategory } from '../types';

const fieldClass = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-[#087EBD] focus:outline-none focus:ring-2 focus:ring-[#087EBD]/20';

export function CommunityReportForm({ initialDistrictId, onCreated, onTrack }: {
  initialDistrictId: string;
  onCreated: () => void;
  onTrack: (id: string) => void;
}) {
  const { districts, refreshAll } = useSystem();
  const prefix = useId();
  const [districtChoice, setDistrictChoice] = useState(initialDistrictId);
  const districtId = districts.some(district => district.id === districtChoice)
    ? districtChoice : districts[0]?.id ?? '';
  const district = districts.find(item => item.id === districtId);
  const upazilas = useMemo(() => getUpazilasForDistrict(districtId, district?.nameBn), [districtId, district?.nameBn]);
  const [upazilaChoice, setUpazilaChoice] = useState('');
  const upazila = upazilas.includes(upazilaChoice) ? upazilaChoice : upazilas[0] ?? '';
  const [category, setCategory] = useState<CommunityProblemCategory>('পানি বৃদ্ধি');
  const [villageArea, setVillageArea] = useState('');
  const [description, setDescription] = useState('');
  const [reporterName, setReporterName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState('');
  const inFlight = useRef(false);
  const submission = useRef<{ payload: string; id: string } | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (inFlight.current) return;
    setError('');
    setReceipt('');
    if (!district || !upazila || !villageArea.trim() || description.trim().length < LIMITS.descriptionMin) {
      setError('জেলা, উপজেলা, গ্রাম বা এলাকা এবং পরিস্থিতির সংক্ষিপ্ত বিবরণ দিন।');
      return;
    }
    const payload = JSON.stringify({ districtId, upazila, category, villageArea: villageArea.trim(),
      description: description.trim(), reporterName: reporterName.trim() || undefined });
    inFlight.current = true;
    setSubmitting(true);
    try {
      // Reuse the key after a lost response; editing the payload starts a new submission.
      if (submission.current?.payload !== payload) submission.current = { payload, id: crypto.randomUUID() };
      const result = await apiRequest<{ report: CommunityFloodReport }>('/api/community-reports', {
        method: 'POST', timeoutMs: 20000,
        body: JSON.stringify({ ...JSON.parse(payload), submissionId: submission.current.id }),
      });
      setReceipt(result.report.id);
      setDescription('');
      setVillageArea('');
      submission.current = null;
      onCreated();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'প্রতিবেদন পাঠানো যায়নি। আবার চেষ্টা করুন।');
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  };

  return (
    <details className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5" open>
      <summary className="cursor-pointer text-base font-bold text-[#102A43]">নতুন পরিস্থিতি প্রতিবেদন</summary>
      <p className="mt-2 text-xs leading-relaxed text-slate-600">
        এই তথ্য ও আপনার দেওয়া নাম সবার কাছে দেখা যাবে। ব্যক্তিগত ফোন নম্বর বা সংবেদনশীল তথ্য লিখবেন না। প্রতিবেদনগুলো ডেমো সমন্বয়ের জন্য; জমা দেওয়ার অর্থ সহায়তা নিশ্চিত হওয়া নয়।
      </p>
      {districts.length === 0 && (
        <div role="alert" className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
          জেলার তালিকা এখনো পাওয়া যায়নি।{' '}
          <button type="button" onClick={() => void refreshAll()} className="font-bold underline">আবার লোড করুন</button>
        </div>
      )}
      <form onSubmit={handleSubmit} className="mt-4 space-y-3" aria-busy={submitting}>
        <fieldset disabled={submitting || !districtId} className="space-y-3 disabled:opacity-60">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={`${prefix}-district`} className="mb-1 block text-xs font-semibold">জেলা</label>
              <select id={`${prefix}-district`} value={districtId} onChange={event => { setDistrictChoice(event.target.value); setUpazilaChoice(''); }} className={fieldClass} required>
                {districts.map(item => <option key={item.id} value={item.id}>{item.nameBn}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor={`${prefix}-upazila`} className="mb-1 block text-xs font-semibold">উপজেলা</label>
              <select id={`${prefix}-upazila`} value={upazila} onChange={event => setUpazilaChoice(event.target.value)} className={fieldClass} required>
                {upazilas.map(item => <option key={item} value={item}>{item}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor={`${prefix}-category`} className="mb-1 block text-xs font-semibold">সমস্যার ধরন</label>
              <select id={`${prefix}-category`} value={category} onChange={event => setCategory(event.target.value as CommunityProblemCategory)} className={fieldClass}>
                {COMMUNITY_REPORT_CATEGORIES.map(item => <option key={item} value={item}>{item}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor={`${prefix}-village`} className="mb-1 block text-xs font-semibold">গ্রাম বা এলাকা *</label>
              <input id={`${prefix}-village`} value={villageArea} onChange={event => setVillageArea(event.target.value)} maxLength={LIMITS.locationMax} required className={fieldClass} />
            </div>
          </div>
          <div>
            <label htmlFor={`${prefix}-description`} className="mb-1 block text-xs font-semibold">পরিস্থিতির বিবরণ *</label>
            <textarea id={`${prefix}-description`} value={description} onChange={event => setDescription(event.target.value)} rows={3} minLength={LIMITS.descriptionMin} maxLength={LIMITS.descriptionMax} required className={fieldClass} aria-describedby={`${prefix}-length`} />
            <p id={`${prefix}-length`} className="mt-1 text-right text-xs text-slate-500">{toBnDigits(description.length)} / {toBnDigits(LIMITS.descriptionMax)} অক্ষর</p>
          </div>
          <div>
            <label htmlFor={`${prefix}-name`} className="mb-1 block text-xs font-semibold">আপনার নাম (ঐচ্ছিক, প্রকাশ্য; না দিলে নাগরিক প্রতিবেদক)</label>
            <input id={`${prefix}-name`} value={reporterName} onChange={event => setReporterName(event.target.value)} maxLength={LIMITS.reporterNameMax} autoComplete="name" className={fieldClass} />
          </div>
          <button type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#087EBD] px-4 py-3 text-sm font-bold text-white hover:bg-[#06689D] disabled:cursor-wait">
            <Send className="h-4 w-4" aria-hidden="true" />{submitting ? 'পাঠানো হচ্ছে…' : 'প্রতিবেদন পাঠান'}
          </button>
        </fieldset>
        {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {receipt && (
          <div role="status" className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
            <p className="flex items-center gap-2 font-bold"><CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />প্রতিবেদন সংরক্ষিত হয়েছে</p>
            <p className="break-all font-mono text-xs">{receipt}</p>
            <button type="button" onClick={() => onTrack(receipt)} className="font-bold underline">প্রতিবেদনের অবস্থা দেখুন</button>
          </div>
        )}
      </form>
    </details>
  );
}
