import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { FileWarning, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { CommunityReportForm } from './CommunityReportForm';
import { useAuth } from '../context/AuthContext';
import { useSystem } from '../context/SystemContext';
import {
  COMMUNITY_REPORT_LIMITS as LIMITS,
  COMMUNITY_REPORT_STATUSES,
  COMMUNITY_REPORT_STATUS_LABELS as LABELS,
  COMMUNITY_REPORT_TRANSITIONS,
  communityReportTimestamp,
  formatCommunityReportDate,
} from '../data/communityReports';
import { toBnDigits } from '../data/demoFloodData';
import { ApiError, apiRequest } from '../lib/api';
import type { CommunityFloodReport, CommunityReportFeed, CommunityReportStatus } from '../types';

const fieldClass = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#087EBD]/30';
const badgeClasses: Record<CommunityReportStatus, string> = {
  'Pending verification': 'bg-amber-100 text-amber-900',
  'Under review': 'bg-sky-100 text-sky-900',
  Verified: 'bg-emerald-100 text-emerald-900',
  Resolved: 'bg-teal-100 text-teal-900',
};

export function CommunityReportsPanel({ initialDistrictId = 'sunamganj', showSubmissionForm = true }: {
  initialDistrictId?: string;
  showSubmissionForm?: boolean;
}) {
  const { districts } = useSystem();
  const { user } = useAuth();
  const canReview = user?.role === 'admin' || user?.role === 'verifier';
  const prefix = useId();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [districtId, setDistrictId] = useState('');
  const [status, setStatus] = useState<CommunityReportStatus | ''>('');
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [feed, setFeed] = useState<CommunityReportFeed | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState('');
  const [selectedReport, setSelectedReport] = useState<CommunityFloodReport | null>(null);
  const [reviewStatus, setReviewStatus] = useState<CommunityReportStatus | ''>('');
  const [note, setNote] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [staleReview, setStaleReview] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const reviewInFlight = useRef(false);
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  const authGeneration = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => { setDebouncedSearch(search.trim()); setPage(1); }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    authGeneration.current++;
    setSelectedReport(null);
    setNote('');
    setReviewError('');
    setNotice('');
  }, [user?.id, user?.role]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    let timedOut = false;
    const timer = window.setTimeout(() => { timedOut = true; controller.abort(); }, 15000);
    setLoading(true);
    setLoadError('');
    const params = new URLSearchParams({ page: String(page), pageSize: '8' });
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (districtId) params.set('districtId', districtId);
    if (status) params.set('status', status);
    apiRequest<CommunityReportFeed>(`/api/community-reports/feed?${params}`, { signal: controller.signal })
      .then(result => { if (active && !controller.signal.aborted) setFeed(result); })
      .catch(failure => {
        if (!active) return;
        if (controller.signal.aborted && !timedOut) return;
        setLoadError(timedOut ? 'তথ্য পেতে বেশি সময় লাগছে। আবার চেষ্টা করুন।'
          : failure instanceof Error ? failure.message : 'প্রতিবেদনের তালিকা লোড করা যায়নি।');
      })
      .finally(() => {
        window.clearTimeout(timer);
        if (active && (!controller.signal.aborted || timedOut)) setLoading(false);
      });
    return () => { active = false; window.clearTimeout(timer); controller.abort(); };
  }, [debouncedSearch, districtId, status, page, refresh]);

  const districtNames = useMemo(() => new Map(districts.map(district => [district.id, district.nameBn])), [districts]);
  const refreshFeed = () => setRefresh(value => value + 1);
  const trackReport = (id: string) => {
    setSearch(id);
    setDebouncedSearch(id);
    setDistrictId('');
    setStatus('');
    setPage(1);
    refreshFeed();
  };
  const startReview = (report: CommunityFloodReport) => {
    setSelectedReport(report);
    setReviewStatus('');
    setNote('');
    setReviewError('');
    setStaleReview(false);
    setNotice('');
  };
  useEffect(() => {
    if (selectedReport) reviewHeading.current?.focus();
  }, [selectedReport?.id]);

  const handleReview = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedReport || !canReview || staleReview || reviewInFlight.current) return;
    if (!reviewStatus) {
      setReviewError('পরবর্তী অবস্থা নির্বাচন করুন।');
      return;
    }
    if (note.trim().length < LIMITS.reviewNoteMin) {
      setReviewError('সিদ্ধান্তের কারণ অন্তত ৫ অক্ষরে লিখুন।');
      return;
    }
    const generation = authGeneration.current;
    reviewInFlight.current = true;
    setReviewing(true);
    setReviewError('');
    try {
      await apiRequest(`/api/community-reports/${encodeURIComponent(selectedReport.id)}`, {
        method: 'PATCH', timeoutMs: 20000,
        body: JSON.stringify({ status: reviewStatus, note: note.trim(), expectedRevision: selectedReport.revision ?? 0 }),
      });
      if (generation !== authGeneration.current) return;
      setNotice('পর্যালোচনার সিদ্ধান্ত ও ইতিহাস সংরক্ষিত হয়েছে।');
      setSelectedReport(null);
      setNote('');
      refreshFeed();
    } catch (failure) {
      if (generation !== authGeneration.current) return;
      setStaleReview(!(failure instanceof ApiError) || failure.status >= 500 ||
        ['STALE_REPORT', 'INVALID_TRANSITION', 'REQUEST_TIMEOUT'].includes(failure.code ?? ''));
      setReviewError(failure instanceof Error ? failure.message : 'পর্যালোচনা সংরক্ষণ করা যায়নি।');
    } finally {
      reviewInFlight.current = false;
      setReviewing(false);
    }
  };

  const reloadSelectedReport = async () => {
    if (!selectedReport || reviewInFlight.current) return;
    const generation = authGeneration.current;
    reviewInFlight.current = true;
    setReviewing(true);
    try {
      const result = await apiRequest<{ report: CommunityFloodReport }>(
        `/api/community-reports/${encodeURIComponent(selectedReport.id)}`, { timeoutMs: 15000 }
      );
      if (generation !== authGeneration.current) return;
      setSelectedReport(result.report);
      setReviewStatus('');
      setStaleReview(false);
      setReviewError('');
      setNotice('সর্বশেষ অবস্থা লোড হয়েছে। নতুন অবস্থা দেখে সিদ্ধান্ত আবার নির্বাচন করুন; আপনার লেখা কারণ রাখা হয়েছে।');
      refreshFeed();
    } catch (failure) {
      if (generation === authGeneration.current) setReviewError(failure instanceof Error ? failure.message : 'সর্বশেষ প্রতিবেদন লোড করা যায়নি।');
    } finally {
      reviewInFlight.current = false;
      setReviewing(false);
    }
  };

  return (
    <section className="min-w-0 space-y-4" aria-labelledby={`${prefix}-title`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 id={`${prefix}-title`} className="flex items-center gap-2 text-lg font-bold text-[#102A43]"><FileWarning className="h-5 w-5 text-[#087EBD]" aria-hidden="true" />কমিউনিটি পরিস্থিতি ও যাচাই</h3>
          <p className="mt-1 text-xs text-slate-600">এলাকার প্রতিবেদন খুঁজুন এবং যাচাই ও সমাধানের ইতিহাস দেখুন।</p>
        </div>
        {canReview && <span className="flex items-center gap-1 rounded-lg bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-900"><ShieldCheck className="h-4 w-4" aria-hidden="true" />পর্যালোচনার অনুমতি আছে</span>}
      </div>

      {showSubmissionForm && <CommunityReportForm initialDistrictId={initialDistrictId} onCreated={refreshFeed} onTrack={trackReport} />}
      {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{notice}</p>}

      {selectedReport && canReview && (
        <form onSubmit={handleReview} className="space-y-3 rounded-2xl border-2 border-sky-200 bg-sky-50 p-4" aria-busy={reviewing}>
          <h4 ref={reviewHeading} tabIndex={-1} className="break-all text-sm font-bold text-[#102A43]">পর্যালোচনা: {selectedReport.id}</h4>
          <p className="text-xs text-slate-600">বর্তমান অবস্থা: <strong>{LABELS[selectedReport.status]}</strong> · {selectedReport.upazila}, {selectedReport.villageArea}</p>
          <p className="whitespace-pre-wrap break-words text-sm text-slate-800">{selectedReport.description}</p>
          <fieldset disabled={reviewing || staleReview} className="space-y-3 disabled:opacity-60">
            <div>
              <label htmlFor={`${prefix}-review-status`} className="mb-1 block text-xs font-bold">পরবর্তী অবস্থা</label>
              <select id={`${prefix}-review-status`} value={reviewStatus} onChange={event => setReviewStatus(event.target.value as CommunityReportStatus | '')} className={fieldClass} required>
                <option value="">পরবর্তী অবস্থা নির্বাচন করুন</option>
                {COMMUNITY_REPORT_TRANSITIONS[selectedReport.status].map(value => <option key={value} value={value}>{LABELS[value]}{selectedReport.status === 'Resolved' ? ' (পুনরায় খুলুন)' : ''}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor={`${prefix}-note`} className="mb-1 block text-xs font-bold">যাচাই বা সিদ্ধান্তের কারণ *</label>
              <textarea id={`${prefix}-note`} value={note} onChange={event => setNote(event.target.value)} required minLength={LIMITS.reviewNoteMin} maxLength={LIMITS.reviewNoteMax} rows={3} className={fieldClass} aria-describedby={`${prefix}-note-help`} />
              <p id={`${prefix}-note-help`} className="mt-1 text-xs text-slate-600">কারণটি প্রতিবেদনের প্রকাশ্য ইতিহাসে থাকবে। ব্যক্তিগত যোগাযোগের তথ্য লিখবেন না।</p>
            </div>
            <button type="submit" className="rounded-xl bg-[#087EBD] px-4 py-2.5 text-sm font-bold text-white">{reviewing ? 'সংরক্ষণ হচ্ছে…' : 'সিদ্ধান্ত সংরক্ষণ করুন'}</button>
          </fieldset>
          {reviewError && <p role="alert" className="text-sm font-semibold text-red-800">{reviewError}</p>}
          <div className="flex flex-wrap gap-3">
            {staleReview && <button type="button" disabled={reviewing} onClick={() => void reloadSelectedReport()} className="rounded-xl bg-white px-3 py-2 text-sm font-bold text-[#087EBD] disabled:opacity-50">সর্বশেষ অবস্থা লোড করুন</button>}
            <button type="button" disabled={reviewing} onClick={() => setSelectedReport(null)} className="px-3 py-2 text-sm font-bold text-slate-600 disabled:opacity-50">পর্যালোচনা বন্ধ করুন</button>
          </div>
        </form>
      )}

      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor={`${prefix}-search`} className="mb-1 flex items-center gap-1 text-xs font-bold"><Search className="h-3.5 w-3.5" aria-hidden="true" />প্রতিবেদন খুঁজুন</label>
            <input id={`${prefix}-search`} type="search" value={search} maxLength={LIMITS.searchMax} onChange={event => setSearch(event.target.value)} placeholder="নম্বর, জেলা, এলাকা বা বিবরণ" className={fieldClass} />
          </div>
          <div>
            <label htmlFor={`${prefix}-filter-district`} className="mb-1 block text-xs font-bold">জেলা অনুযায়ী দেখুন</label>
            <select id={`${prefix}-filter-district`} value={districtId} onChange={event => { setDistrictId(event.target.value); setPage(1); }} className={fieldClass}>
              <option value="">সব জেলা</option>
              {districts.map(district => <option key={district.id} value={district.id}>{district.nameBn}</option>)}
            </select>
          </div>
        </div>
        <div className="flex flex-wrap gap-2" aria-label="প্রতিবেদনের অবস্থা">
          {(['', ...COMMUNITY_REPORT_STATUSES] as const).map(value => (
            <button key={value || 'all'} type="button" aria-pressed={status === value} onClick={() => { setStatus(value); setPage(1); }} className={`rounded-lg px-3 py-2 text-xs font-semibold ${status === value ? 'bg-[#102A43] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
              {value ? LABELS[value] : 'সব অবস্থা'}
              {!loading && !loadError && feed && ` (${toBnDigits(value ? feed.statusCounts[value] : Object.values(feed.statusCounts).reduce((sum, count) => sum + count, 0))})`}
            </button>
          ))}
          <button type="button" onClick={refreshFeed} disabled={loading} className="ml-auto inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-bold text-[#087EBD] disabled:opacity-50"><RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />হালনাগাদ করুন</button>
        </div>
      </div>

      <div aria-busy={loading} className="space-y-3">
        {loading ? <p role="status" className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-600">প্রতিবেদন লোড হচ্ছে…</p>
          : loadError ? <div role="alert" className="space-y-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"><p>{loadError}</p><button type="button" onClick={refreshFeed} className="font-bold underline">আবার চেষ্টা করুন</button></div>
          : !feed?.reports.length ? <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-600"><p>এই অনুসন্ধানে কোনো প্রতিবেদন পাওয়া যায়নি।</p><button type="button" onClick={() => { setSearch(''); setDebouncedSearch(''); setDistrictId(''); setStatus(''); setPage(1); }} className="mt-2 font-bold text-[#087EBD]">সব প্রতিবেদন দেখুন</button></div>
          : feed.reports.map(report => (
            <article key={report.id} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="break-all font-mono text-xs font-bold text-[#087EBD]">{report.id}</span>
                <span className={`rounded-lg px-2.5 py-1 text-xs font-bold ${badgeClasses[report.status]}`}>{LABELS[report.status]}</span>
              </div>
              <h4 className="text-sm font-bold text-[#102A43]">{report.category} · {districtNames.get(report.districtId) ?? report.districtId} · {report.upazila}</h4>
              <p className="break-words text-xs text-slate-600">{report.villageArea}</p>
              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-800">{report.description}</p>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                <span>প্রতিবেদক: {report.reporterName || 'নাগরিক প্রতিবেদক'}</span>
                <time dateTime={communityReportTimestamp(report.reportedAt) ? new Date(communityReportTimestamp(report.reportedAt)).toISOString() : undefined}>{formatCommunityReportDate(report.reportedAt)} (ঢাকা)</time>
                {report.isDemoData && <span className="font-semibold text-amber-800">ডেমো তথ্য</span>}
              </div>
              <details className="border-t border-slate-100 pt-2">
                <summary className="cursor-pointer text-xs font-bold text-[#087EBD]">যাচাই ও পরিবর্তনের ইতিহাস ({toBnDigits(report.history?.length ?? 0)})</summary>
                {report.history?.length ? <ol className="mt-3 space-y-3 border-l-2 border-sky-100 pl-3">{report.history.map(entry => (
                  <li key={entry.id} className="space-y-1 text-xs">
                    <p className="font-bold text-[#102A43]">{entry.fromStatus === 'New' ? 'নতুন প্রতিবেদন' : LABELS[entry.fromStatus]} → {LABELS[entry.toStatus]}</p>
                    <p className="whitespace-pre-wrap break-words text-slate-700">{entry.note}</p>
                    <p className="text-slate-500">{entry.actorName} · {formatCommunityReportDate(entry.timestamp)} (ঢাকা)</p>
                  </li>
                ))}</ol> : <p className="mt-2 text-xs text-slate-500">পুরোনো ডেমো প্রতিবেদনে আগের যাচাইয়ের বিস্তারিত ইতিহাস সংরক্ষিত নেই।</p>}
              </details>
              {canReview && <button type="button" disabled={reviewing} onClick={() => startReview(report)} className="inline-flex items-center gap-1.5 rounded-xl bg-sky-50 px-3 py-2 text-xs font-bold text-[#087EBD] disabled:opacity-50"><ShieldCheck className="h-4 w-4" aria-hidden="true" />{report.status === 'Resolved' ? 'পুনরায় পর্যালোচনা করুন' : 'পর্যালোচনা করুন'}</button>}
            </article>
          ))}
      </div>
      {!loading && !loadError && feed && feed.total > 0 && (
        <nav aria-label="প্রতিবেদনের পৃষ্ঠা" className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <span role="status">মোট {toBnDigits(feed.total)}টি · পৃষ্ঠা {toBnDigits(feed.page)} / {toBnDigits(Math.max(1, Math.ceil(feed.total / feed.pageSize)))}</span>
          <div className="flex gap-2">
            <button type="button" disabled={feed.page <= 1} onClick={() => setPage(feed.page - 1)} className="rounded-xl border border-slate-200 bg-white px-4 py-2 font-bold disabled:opacity-40">আগের পৃষ্ঠা</button>
            <button type="button" disabled={feed.page * feed.pageSize >= feed.total} onClick={() => setPage(feed.page + 1)} className="rounded-xl border border-slate-200 bg-white px-4 py-2 font-bold disabled:opacity-40">পরের পৃষ্ঠা</button>
          </div>
        </nav>
      )}
    </section>
  );
}
