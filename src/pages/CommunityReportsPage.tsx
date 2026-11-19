import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Clock,
  FileWarning,
  MapPin,
  Send,
} from 'lucide-react';
import { PortalShell } from '../components/PortalShell';
import { useSystem } from '../context/SystemContext';
import { DIVISIONS } from '../data/bangladeshGeo';
import { getUpazilasForDistrict, toBnDigits } from '../data/demoFloodData';
import { apiRequest } from '../lib/api';
import type {
  CommunityFloodReport,
  CommunityProblemCategory,
  CommunityReportStatus,
} from '../types';

const PROBLEM_CATEGORIES: CommunityProblemCategory[] = [
  'পানি বৃদ্ধি',
  'রাস্তা ডুবে গেছে',
  'ঘরবাড়িতে পানি',
  'ফসলের ক্ষতি',
  'বাঁধ ভেঙে গেছে',
  'বিশুদ্ধ পানির সংকট',
  'আশ্রয়ের প্রয়োজন',
  'অন্যান্য',
];

const STATUS_BN: Record<
  CommunityReportStatus,
  { label: string; badgeClass: string }
> = {
  'Pending verification': {
    label: 'যাচাইয়ের অপেক্ষায়',
    badgeClass: 'bg-amber-100 text-amber-900',
  },
  'Under review': {
    label: 'পর্যালোচনাধীন',
    badgeClass: 'bg-sky-100 text-[#087EBD]',
  },
  Verified: {
    label: 'যাচাইকৃত',
    badgeClass: 'bg-emerald-100 text-emerald-800',
  },
  Resolved: {
    label: 'সমাধান হয়েছে',
    badgeClass: 'bg-teal-100 text-teal-800',
  },
};

export function CommunityReportsPage() {
  const { districts } = useSystem();
  const [reports, setReports] = useState<CommunityFloodReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const [divisionId, setDivisionId] = useState('sylhet');
  const [districtId, setDistrictId] = useState('sunamganj');
  const [upazila, setUpazila] = useState('তাহিরপুর');
  const [villageArea, setVillageArea] = useState('');
  const [category, setCategory] = useState<CommunityProblemCategory>('পানি বৃদ্ধি');
  const [description, setDescription] = useState('');
  const [reporterName, setReporterName] = useState('');
  const [photoName, setPhotoName] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedReceiptId, setSubmittedReceiptId] = useState<string | null>(null);

  const loadReports = async () => {
    try {
      const res = await apiRequest<{ reports: CommunityFloodReport[] }>('/api/community-reports');
      setReports(res.reports);
    } catch {
      // keep existing
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const divDistricts = useMemo(
    () => districts.filter((d) => d.divisionId === divisionId),
    [districts, divisionId]
  );

  const selectedDistrict = districts.find((d) => d.id === districtId);
  const upazilas = useMemo(
    () => getUpazilasForDistrict(districtId, selectedDistrict?.nameBn),
    [districtId, selectedDistrict]
  );

  useEffect(() => {
    if (divDistricts.length > 0 && !divDistricts.some((d) => d.id === districtId)) {
      setDistrictId(divDistricts[0].id);
    }
  }, [divDistricts, districtId]);

  useEffect(() => {
    if (upazilas.length > 0 && !upazilas.includes(upazila)) {
      setUpazila(upazilas[0]);
    }
  }, [upazilas, upazila]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmittedReceiptId(null);
    if (!description.trim() || description.trim().length < 5) {
      setErrorMsg('অনুগ্রহ করে এলাকার পরিস্থিতির সংক্ষিপ্ত বিবরণ লিখুন।');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<{ report: CommunityFloodReport }>(
        '/api/community-reports',
        {
          method: 'POST',
          body: JSON.stringify({
            divisionId,
            districtId,
            upazila,
            villageArea: villageArea || 'স্থানীয় এলাকা',
            category,
            description,
            photoName: photoName || undefined,
            reporterName: reporterName || undefined,
          }),
        }
      );
      setSubmittedReceiptId(res.report.id);
      setDescription('');
      setVillageArea('');
      setPhotoName('');
      await loadReports();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'রিপোর্ট পাঠানো যায়নি।');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredReports =
    statusFilter === 'all'
      ? reports
      : reports.filter((r) => r.status === statusFilter);

  return (
    <PortalShell
      pageTitle="আপনার এলাকার পরিস্থিতি জানান"
      pageSubtitle="পানি বৃদ্ধি, রাস্তা ডুবে যাওয়া, বাঁধ ভাঙা বা ফসলের ক্ষতির তথ্য জমা দিয়ে কমিউনিটি ও স্বেচ্ছাসেবকদের সহায়তা করুন"
      accentGradient="from-[#087EBD] via-[#21A9E8] to-[#8067E8]"
      pageContext="community-reports"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Submission Form */}
        <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs h-fit">
          <div className="flex items-center gap-2.5 pb-4 mb-4 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-[#087EBD]/15 text-[#087EBD] flex items-center justify-center">
              <FileWarning className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#102A43]">নতুন পরিস্থিতি রিপোর্ট</h2>
              <p className="text-xs text-slate-500">তথ্য জমা দিলে একটি ডেমো রিপোর্ট নম্বর পাবেন</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5 text-xs sm:text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#102A43] mb-1">বিভাগ</label>
                <select
                  value={divisionId}
                  onChange={(e) => setDivisionId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F4F8FC] border border-slate-200 text-xs"
                >
                  {DIVISIONS.map((div) => (
                    <option key={div.id} value={div.id}>
                      {div.nameBn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#102A43] mb-1">জেলা</label>
                <select
                  value={districtId}
                  onChange={(e) => setDistrictId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F4F8FC] border border-slate-200 text-xs"
                >
                  {divDistricts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.nameBn}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#102A43] mb-1">উপজেলা</label>
                <select
                  value={upazila}
                  onChange={(e) => setUpazila(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F4F8FC] border border-slate-200 text-xs"
                >
                  {upazilas.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#102A43] mb-1">
                  গ্রাম / এলাকা
                </label>
                <input
                  type="text"
                  value={villageArea}
                  onChange={(e) => setVillageArea(e.target.value)}
                  placeholder="যেমন: দক্ষিণ শ্রীপুর বাজার"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                সমস্যার ধরন বেছে নিন
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {PROBLEM_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-2.5 py-2 rounded-xl text-xs font-semibold text-left border transition-colors ${
                      category === cat
                        ? 'bg-[#087EBD] text-white border-[#087EBD]'
                        : 'bg-[#F4F8FC] text-[#102A43] border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                পরিস্থিতির বিবরণ
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="পানির উচ্চতা, রাস্তার অবস্থা বা কী ধরনের সহায়তা প্রয়োজন সংক্ষেপে লিখুন..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#102A43] mb-1">
                  আপনার নাম (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  placeholder="আপনার নাম"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#102A43] mb-1">
                  ছবি সংযুক্ত করুন (ঐচ্ছিক)
                </label>
                <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#F4F8FC] border border-dashed border-slate-300 text-xs text-slate-600 cursor-pointer hover:border-[#087EBD]">
                  <Camera className="w-4 h-4 text-[#087EBD] shrink-0" />
                  <span className="truncate">{photoName || 'ছবি নির্বাচন করুন'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => setPhotoName(e.target.files?.[0]?.name || '')}
                  />
                </label>
              </div>
            </div>

            {errorMsg && (
              <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                {errorMsg}
              </div>
            )}

            {submittedReceiptId && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#32B768] shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">আপনার রিপোর্ট সফলভাবে জমা হয়েছে!</div>
                  <div>
                    রিপোর্ট নম্বর: <strong className="font-mono">{submittedReceiptId}</strong> (ডেমো ডেটা — যাচাইয়ের অপেক্ষায়)
                  </div>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#087EBD] to-[#16B8A6] text-white font-bold text-xs sm:text-sm hover:opacity-95 disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'জমা দেওয়া হচ্ছে...' : 'পরিস্থিতি রিপোর্ট জমা দিন'}</span>
            </button>
          </form>
        </section>

        {/* Live Community Feed */}
        <section className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'all', label: `সব রিপোর্ট (${toBnDigits(reports.length)})` },
                { id: 'Pending verification', label: 'যাচাইয়ের অপেক্ষায়' },
                { id: 'Under review', label: 'পর্যালোচনাধীন' },
                { id: 'Verified', label: 'যাচাইকৃত' },
                { id: 'Resolved', label: 'সমাধান হয়েছে' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setStatusFilter(t.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                    statusFilter === t.id
                      ? 'bg-[#102A43] text-white'
                      : 'bg-[#F4F8FC] text-[#102A43] hover:bg-slate-100'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              কমিউনিটি রিপোর্ট লোড হচ্ছে...
            </div>
          ) : (
            <div className="space-y-3">
              {filteredReports.map((rep) => {
                const distName =
                  districts.find((d) => d.id === rep.districtId)?.nameBn ?? rep.districtId;
                const stInfo = STATUS_BN[rep.status];
                return (
                  <article
                    key={rep.id}
                    className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-bold text-[#087EBD]">{rep.id}</span>
                        <span className="px-2.5 py-0.5 rounded-lg bg-[#E6F4FC] text-[#087EBD] font-semibold">
                          {rep.category}
                        </span>
                      </div>
                      <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${stInfo.badgeClass}`}>
                        {stInfo.label}
                      </span>
                    </div>

                    <div className="font-bold text-sm text-[#102A43] inline-flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-[#FF914D]" />
                      {distName} · {rep.upazila} ({rep.villageArea})
                    </div>

                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                      {rep.description}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                      <span>প্রতিবেদক: {rep.reporterName || 'নাগরিক প্রতিবেদক (ডেমো)'}</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        ডেমো টাইমস্ট্যাম্প · {rep.photoName ? `ছবি: ${rep.photoName}` : 'ছবি নেই'}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </PortalShell>
  );
}
