import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  FileUp,
  History,
  Radar,
  ShieldAlert,
} from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useSystem } from '../context/SystemContext';
import { apiRequest } from '../lib/api';
import type { ClaimStatus, FarmLocation, FarmerClaim } from '../types';

const STATUS_FILTERS: Array<ClaimStatus | 'All'> = [
  'All',
  'Submitted',
  'Under Review',
  'Evidence Required',
  'Verified',
  'Assistance Approved',
  'Rejected',
];

export function ClaimsPage() {
  const { language, districtName } = useLanguage();
  const { user } = useAuth();
  const { districts } = useSystem();

  const [claims, setClaims] = useState<FarmerClaim[]>([]);
  const [farms, setFarms] = useState<FarmLocation[]>([]);
  const [selectedClaimId, setSelectedClaimId] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<ClaimStatus | 'All'>('All');

  // Submission state
  const [form, setForm] = useState({
    farmId: '',
    reportedEventDate: '2024-06-20',
    description: '',
  });
  const [uploadedFiles, setUploadedFiles] = useState<
    Array<{ name: string; mimeType: string; sizeKb: number }>
  >([]);
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState('');

  // Reviewer state
  const [reviewForm, setReviewForm] = useState({
    status: 'Under Review' as ClaimStatus,
    fieldVerificationNotes: '',
    decisionExplanation: '',
  });
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState('');

  const loadAll = async () => {
    try {
      const [clmRes, frmRes] = await Promise.all([
        apiRequest<{ claims: FarmerClaim[] }>('/api/claims'),
        apiRequest<{ farms: FarmLocation[] }>('/api/farms'),
      ]);
      setClaims(clmRes.claims);
      setFarms(frmRes.farms);
      if (frmRes.farms.length > 0 && !form.farmId) {
        setForm((prev) => ({ ...prev, farmId: frmRes.farms[0].id }));
      }
      if (clmRes.claims.length > 0 && !selectedClaimId) {
        setSelectedClaimId(clmRes.claims[0].id);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const selectedClaim = claims.find((c) => c.id === selectedClaimId) ?? claims[0];

  useEffect(() => {
    if (selectedClaim) {
      setReviewForm({
        status: selectedClaim.status,
        fieldVerificationNotes: selectedClaim.fieldVerificationNotes ?? '',
        decisionExplanation: selectedClaim.decisionExplanation ?? '',
      });
    }
  }, [selectedClaimId]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSubmitError('');
    const files = Array.from(e.target.files ?? []);
    const allowed = ['image/jpeg', 'image/png', 'application/pdf'];
    const valid: Array<{ name: string; mimeType: string; sizeKb: number }> = [];

    for (const f of files) {
      if (!allowed.includes(f.type)) {
        setSubmitError(`Unsupported file type (${f.name}). Only JPG, PNG, and PDF are permitted.`);
        return;
      }
      if (f.size > 5 * 1024 * 1024) {
        setSubmitError(`File ${f.name} exceeds the 5 MB upload limit.`);
        return;
      }
      valid.push({
        name: f.name,
        mimeType: f.type,
        sizeKb: Math.max(1, Math.round(f.size / 1024)),
      });
    }
    setUploadedFiles(valid);
  };

  const handleSubmitClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitSuccess('');
    try {
      const res = await apiRequest<{ claim: FarmerClaim }>('/api/claims', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          evidenceFiles: uploadedFiles,
        }),
      });
      setClaims((prev) => [res.claim, ...prev]);
      setSelectedClaimId(res.claim.id);
      setForm((prev) => ({ ...prev, description: '' }));
      setUploadedFiles([]);
      setSubmitSuccess('Claim submitted with satellite proximity context.');
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to submit claim.');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClaim) return;
    setReviewError('');
    setReviewSuccess('');
    try {
      const res = await apiRequest<{ claim: FarmerClaim }>(
        `/api/claims/${selectedClaim.id}/review`,
        {
          method: 'PATCH',
          body: JSON.stringify(reviewForm),
        }
      );
      setClaims((prev) => prev.map((c) => (c.id === res.claim.id ? res.claim : c)));
      setReviewSuccess(`Claim transitioned to ${res.claim.status} and recorded in audit trail.`);
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Failed to update claim.');
    }
  };

  const filteredClaims =
    statusFilter === 'All' ? claims : claims.filter((c) => c.status === statusFilter);

  const canReview = user?.role === 'verifier' || user?.role === 'admin';

  const statusColor = (status: ClaimStatus) => {
    switch (status) {
      case 'Assistance Approved':
        return 'text-teal-700 font-semibold';
      case 'Verified':
        return 'text-emerald-700 font-semibold';
      case 'Rejected':
        return 'text-[#DC5555] font-semibold';
      case 'Evidence Required':
        return 'text-[#E7A23B] font-semibold';
      case 'Under Review':
        return 'text-[#1677C8] font-semibold';
      default:
        return 'text-[#728196] font-semibold';
    }
  };

  return (
    <DashboardLayout
      title={language === 'bn' ? 'ক্ষতিপূরণ দাবি যাচাইকরণ ব্যবস্থা' : 'Claim Verification System'}
      subtitle={
        language === 'bn'
          ? 'স্যটেলাইট পর্যবেক্ষণ, মাঠ পর্যায়ের প্রমাণ এবং অনুমোদিত মানব পর্যালোচনাসহ স্বচ্ছ যাচাই প্রক্রিয়া।'
          : 'Human-verified agricultural claim workflow combining satellite exposure context and field evidence.'
      }
    >
      {/* Scientific Principle Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 mb-6 flex items-start gap-3 text-xs text-[#182536]">
        <ShieldAlert className="w-4 h-4 text-[#1677C8] shrink-0 mt-0.5" />
        <div>
          {language === 'bn'
            ? 'নীতিমালা: খামারের কাছে স্যাটেলাইট শনাক্তকৃত বন্যা কেবল সহায়ক প্রমাণ; ফসলের ক্ষতির স্বয়ংক্রিয় প্রমাণ নয়। চূড়ান্ত অনুমোদনের জন্য মাঠ পর্যায়ের যাচাই ও ব্যাখ্যা আবশ্যক।'
            : 'Verification Rule: A satellite-detected flood near a farm is supporting exposure evidence, never automatic proof of crop loss. Final status requires authorized human review and an explicit decision explanation.'}
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left Column: Submit Claim + Claims Queue */}
        <div className="lg:col-span-5 space-y-6">
          {/* Submit New Claim */}
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <FileCheck2 className="w-4 h-4 text-[#1677C8]" />
              <h2 className="text-sm font-bold text-[#101D2C]">
                {language === 'bn' ? 'নতুন দাবি জমা দিন' : 'Submit Farmer Claim'}
              </h2>
            </div>

            <form onSubmit={handleSubmitClaim} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">
                  {language === 'bn' ? 'নিবন্ধিত জমি নির্বাচন করুন' : 'Registered Farm Plot'}
                </label>
                <select
                  value={form.farmId}
                  onChange={(e) => setForm({ ...form, farmId: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {farms.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.farmerName} — {f.upazila} ({f.cropType})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-medium mb-1">
                  {language === 'bn' ? 'ঘটনার তারিখ' : 'Reported Event Date'}
                </label>
                <input
                  type="date"
                  required
                  value={form.reportedEventDate}
                  onChange={(e) => setForm({ ...form, reportedEventDate: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>

              <div>
                <label className="block font-medium mb-1">
                  {language === 'bn' ? 'ক্ষতির বিবরণ' : 'Event & Exposure Description'}
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe water depth, submergence duration, and affected crop stage..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-medium mb-1">
                  <FileUp className="w-3.5 h-3.5 inline mr-1" />
                  Supporting Evidence (JPG, PNG, PDF · max 5 MB)
                </label>
                <input
                  type="file"
                  multiple
                  accept=".jpg,.jpeg,.png,.pdf"
                  onChange={handleFileChange}
                  className="block w-full text-xs text-[#728196] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-slate-200 file:text-xs file:font-semibold file:bg-[#F5F8FB] file:text-[#101D2C]"
                />
                {uploadedFiles.length > 0 && (
                  <div className="mt-1.5 text-[11px] text-[#1677C8]">
                    Attached: {uploadedFiles.map((f) => `${f.name} (${f.sizeKb} KB)`).join(', ')}
                  </div>
                )}
              </div>

              {submitError && <p className="text-[#DC5555] font-medium">{submitError}</p>}
              {submitSuccess && (
                <p className="text-emerald-700 font-medium flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> {submitSuccess}
                </p>
              )}

              <button
                type="submit"
                className="w-full py-2.5 px-4 bg-[#101D2C] hover:bg-[#142A40] text-white font-semibold rounded-lg"
              >
                {language === 'bn' ? 'দাবি জমা দিন' : 'Submit Claim for Review'}
              </button>
            </form>
          </div>

          {/* Claims List with Filter */}
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h2 className="text-sm font-bold text-[#101D2C] mb-3">
              {language === 'bn' ? 'দাখিলকৃত দাবিসমূহ' : 'Claims Queue'}
            </h2>
            <div className="flex flex-wrap gap-1 mb-3 p-1 bg-[#F5F8FB] rounded-lg border border-slate-200">
              {STATUS_FILTERS.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors ${
                    statusFilter === st
                      ? 'bg-white text-[#101D2C] shadow-xs'
                      : 'text-[#728196] hover:text-[#101D2C]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="space-y-2 max-h-96 overflow-y-auto">
              {filteredClaims.map((clm) => {
                const dist = districts.find((d) => d.id === clm.districtId);
                const active = selectedClaim?.id === clm.id;
                return (
                  <button
                    key={clm.id}
                    type="button"
                    onClick={() => setSelectedClaimId(clm.id)}
                    className={`w-full text-left p-3 rounded-lg border transition-colors text-xs ${
                      active
                        ? 'border-[#1677C8] bg-[#F5F8FB]'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#101D2C]">{clm.farmerName}</span>
                      <span className={statusColor(clm.status)}>{clm.status}</span>
                    </div>
                    <div className="text-[#728196] mt-0.5">
                      {clm.upazila}, {dist ? districtName(dist) : clm.districtId} · {clm.cropType}
                    </div>
                    <div className="font-mono text-[10px] text-[#728196] mt-1">
                      ID: {clm.id} · Event: {clm.reportedEventDate}
                    </div>
                  </button>
                );
              })}
              {filteredClaims.length === 0 && (
                <div className="text-xs text-[#728196] py-6 text-center">
                  No claims match the selected status filter.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Detailed Evidence Inspector, Decision Panel & Audit Trail */}
        <div className="lg:col-span-7">
          {selectedClaim ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <div className="font-mono text-xs text-[#728196]">{selectedClaim.id}</div>
                  <h2 className="text-lg font-bold text-[#101D2C] mt-0.5">
                    {selectedClaim.farmerName} — {selectedClaim.upazila}
                  </h2>
                  <div className="text-xs text-[#728196] mt-0.5">
                    {selectedClaim.cropType} · {selectedClaim.landAreaAcres} acres · Reported{' '}
                    <span className="font-mono">{selectedClaim.reportedEventDate}</span>
                  </div>
                </div>
                <span className={`text-sm ${statusColor(selectedClaim.status)}`}>
                  {selectedClaim.status}
                </span>
              </div>

              <p className="text-xs text-[#182536] leading-relaxed">{selectedClaim.description}</p>

              {/* Satellite Supporting Evidence Box */}
              <div className="bg-[#F5F8FB] border border-slate-200 rounded-xl p-4 text-xs">
                <div className="flex items-center gap-2 font-semibold text-[#101D2C] mb-2">
                  <Radar className="w-4 h-4 text-[#1677C8]" />
                  <span>Supporting Satellite & Geospatial Context</span>
                </div>
                <div className="grid sm:grid-cols-3 gap-3 mb-2">
                  <div>
                    <div className="text-[#728196]">Distance to Flood</div>
                    <div className="font-mono font-bold text-[#1677C8] tabular-nums">
                      {selectedClaim.satelliteContext.nearestFloodDistanceKm !== null
                        ? `${selectedClaim.satelliteContext.nearestFloodDistanceKm} km`
                        : 'Unassessed'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#728196]">District Exposure</div>
                    <div className="font-mono font-bold tabular-nums">
                      {selectedClaim.satelliteContext.districtFloodPercent !== null
                        ? `${selectedClaim.satelliteContext.districtFloodPercent}%`
                        : '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#728196]">SAR Observation</div>
                    <div className="font-mono font-semibold">
                      {selectedClaim.satelliteContext.observationDate ?? 'Pending'}
                    </div>
                  </div>
                </div>
                <p className="text-[#728196]">{selectedClaim.satelliteContext.supportingNote}</p>
              </div>

              {/* Uploaded Documents */}
              <div className="text-xs">
                <div className="font-semibold text-[#101D2C] mb-1.5">
                  Supporting Documents ({selectedClaim.evidenceFiles.length})
                </div>
                {selectedClaim.evidenceFiles.length === 0 ? (
                  <p className="text-[#728196]">No supporting files uploaded.</p>
                ) : (
                  <div className="space-y-1.5">
                    {selectedClaim.evidenceFiles.map((f, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between px-3 py-2 bg-[#F5F8FB] border border-slate-200 rounded-lg"
                      >
                        <span className="font-mono text-[#182536]">{f.name}</span>
                        <span className="text-[#728196] font-mono tabular-nums">
                          {f.mimeType} · {f.sizeKb} KB
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Decision Explanation Panel */}
              {selectedClaim.decisionExplanation && (
                <div className="border border-slate-200 rounded-xl p-4 text-xs bg-slate-50">
                  <div className="font-semibold text-[#101D2C] mb-1">
                    Human Verification Decision Explanation
                  </div>
                  <p className="text-[#182536]">{selectedClaim.decisionExplanation}</p>
                </div>
              )}

              {/* Reviewer Action Form (Verifier / Admin Only) */}
              <div className="pt-4 border-t border-slate-100">
                <div className="flex items-center gap-2 text-xs font-bold text-[#101D2C] mb-3">
                  <ClipboardCheck className="w-4 h-4 text-[#16A6A0]" />
                  <span>Authorized Human Verification Review</span>
                </div>

                {canReview ? (
                  <form onSubmit={handleReviewSubmit} className="space-y-3 text-xs">
                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-medium mb-1">Update Workflow Status</label>
                        <select
                          value={reviewForm.status}
                          onChange={(e) =>
                            setReviewForm({
                              ...reviewForm,
                              status: e.target.value as ClaimStatus,
                            })
                          }
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                        >
                          <option value="Submitted">Submitted (আবেদন জমা হয়েছে)</option>
                          <option value="Under Review">Under Review (আবেদন যাচাই করা হচ্ছে)</option>
                          <option value="Evidence Required">Evidence Required (আরও তথ্য প্রয়োজন)</option>
                          <option value="Verified">Verified (তথ্য যাচাই সম্পন্ন)</option>
                          <option value="Assistance Approved">Assistance Approved (সহায়তা অনুমোদিত)</option>
                          <option value="Rejected">Rejected (আবেদন অনুমোদিত হয়নি)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-medium mb-1">Field Inspection Notes</label>
                        <input
                          type="text"
                          value={reviewForm.fieldVerificationNotes}
                          onChange={(e) =>
                            setReviewForm({
                              ...reviewForm,
                              fieldVerificationNotes: e.target.value,
                            })
                          }
                          placeholder="On-site plot measurements..."
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-medium mb-1">
                        Decision Explanation (Required for Audit Trail)
                      </label>
                      <textarea
                        rows={2}
                        required
                        value={reviewForm.decisionExplanation}
                        onChange={(e) =>
                          setReviewForm({
                            ...reviewForm,
                            decisionExplanation: e.target.value,
                          })
                        }
                        placeholder="Explain why the claim is approved, rejected, or returned for more evidence..."
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>
                    {reviewError && <p className="text-[#DC5555] font-medium">{reviewError}</p>}
                    {reviewSuccess && <p className="text-emerald-700 font-medium">{reviewSuccess}</p>}
                    <button
                      type="submit"
                      className="px-4 py-2 bg-[#1677C8] hover:bg-[#1366AD] text-white font-semibold rounded-lg"
                    >
                      Save Verification Decision
                    </button>
                  </form>
                ) : (
                  <p className="text-xs text-[#728196]">
                    Sign in as a <strong>Field Verifier</strong> or <strong>Administrator</strong> to
                    record verification decisions. Server-side RBAC enforces this boundary.
                  </p>
                )}
              </div>

              {/* Audit Trail */}
              <div className="pt-4 border-t border-slate-100">
                <div className="flex items-center gap-2 text-xs font-bold text-[#101D2C] mb-3">
                  <History className="w-4 h-4 text-[#728196]" />
                  <span>Claim Status Audit Trail</span>
                </div>
                <div className="space-y-2">
                  {selectedClaim.auditTrail.map((entry) => (
                    <div
                      key={entry.id}
                      className="p-3 bg-[#F5F8FB] border border-slate-200 rounded-lg text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[#101D2C]">
                          {entry.fromStatus} → {entry.toStatus}
                        </span>
                        <span className="font-mono text-[11px] text-[#728196]">
                          {new Date(entry.timestamp).toLocaleString()}
                        </span>
                      </div>
                      <div className="text-[#182536] mt-1">{entry.note}</div>
                      <div className="text-[11px] text-[#728196] mt-1">
                        Actor: {entry.actorName} ({entry.actorRole})
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-[#728196]">
              Select a claim from the queue to inspect verification evidence.
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
