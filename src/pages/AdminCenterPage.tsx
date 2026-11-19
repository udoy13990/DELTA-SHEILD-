import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BellPlus,
  CheckCircle2,
  FileWarning,
  HeartHandshake,
  Lock,
  MapPin,
  Radar,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { PortalShell } from '../components/PortalShell';
import { useAuth } from '../context/AuthContext';
import { useSystem } from '../context/SystemContext';
import { toBnDigits } from '../data/demoFloodData';
import { apiRequest } from '../lib/api';
import type {
  CommunityFloodReport,
  CommunityReportStatus,
  DonationCampaignItem,
  EmergencyHelpRequest,
  FloodAlertItem,
  RiskLevel,
  VolunteerProfile,
} from '../types';

type AdminTab =
  | 'risks'
  | 'alerts'
  | 'reports'
  | 'emergency'
  | 'donations'
  | 'volunteers';

export function AdminCenterPage() {
  const { user, loginDemoRole } = useAuth();
  const { districts, refreshAll } = useSystem();
  const [adminLang, setAdminLang] = useState<'bn' | 'en'>('bn');
  const [activeTab, setActiveTab] = useState<AdminTab>('risks');

  const [reports, setReports] = useState<CommunityFloodReport[]>([]);
  const [emergencyReqs, setEmergencyReqs] = useState<EmergencyHelpRequest[]>([]);
  const [campaigns, setCampaigns] = useState<DonationCampaignItem[]>([]);
  const [volunteers, setVolunteers] = useState<VolunteerProfile[]>([]);
  const [alerts, setAlerts] = useState<FloodAlertItem[]>([]);
  const [toastMsg, setToastMsg] = useState('');

  // District risk update form
  const [targetDistrictId, setTargetDistrictId] = useState('sunamganj');
  const [targetRisk, setTargetRisk] = useState<RiskLevel>('high');
  const [targetPct, setTargetPct] = useState('38');

  // New alert form
  const [alertDistrictId, setAlertDistrictId] = useState('sylhet');
  const [alertSeverity, setAlertSeverity] =
    useState<FloodAlertItem['severity']>('high');
  const [alertUpazila, setAlertUpazila] = useState('গোয়াইনঘাট');
  const [alertExplanation, setAlertExplanation] = useState('');

  // New donation campaign form
  const [campTitle, setCampTitle] = useState('');
  const [campDesc, setCampDesc] = useState('');
  const [campCat, setCampCat] = useState('জরুরি খাদ্য ও পানি');
  const [campTarget, setCampTarget] = useState('500000');

  const loadAllAdmin = async () => {
    try {
      const [repRes, emgRes, donRes, volRes, altRes] = await Promise.all([
        apiRequest<{ reports: CommunityFloodReport[] }>('/api/community-reports'),
        apiRequest<{ requests: EmergencyHelpRequest[] }>('/api/emergency/requests'),
        apiRequest<{ campaigns: DonationCampaignItem[] }>('/api/donations/campaigns'),
        apiRequest<{ volunteers: VolunteerProfile[] }>('/api/volunteers'),
        apiRequest<{ alerts: FloodAlertItem[] }>('/api/alerts'),
      ]);
      setReports(repRes.reports);
      setEmergencyReqs(emgRes.requests);
      setCampaigns(donRes.campaigns);
      setVolunteers(volRes.volunteers);
      setAlerts(altRes.alerts);
    } catch {
      // ignore initial glitch
    }
  };

  useEffect(() => {
    loadAllAdmin();
  }, [user]);

  const notify = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  const handleUpdateDistrictRisk = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest(`/api/flood/districts/${targetDistrictId}/risk`, {
        method: 'PATCH',
        body: JSON.stringify({
          riskClassification: targetRisk,
          affectedPercent: Number(targetPct),
        }),
      });
      await refreshAll();
      notify(
        adminLang === 'bn'
          ? 'জেলার ডেমো ঝুঁকি স্তর সফলভাবে হালনাগাদ হয়েছে।'
          : 'District demo risk level updated.'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error updating district risk');
    }
  };

  const handlePublishAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alertExplanation.trim()) return;
    try {
      await apiRequest('/api/alerts', {
        method: 'POST',
        body: JSON.stringify({
          districtId: alertDistrictId,
          severity: alertSeverity,
          upazila: alertUpazila,
          explanationBn: alertExplanation,
        }),
      });
      setAlertExplanation('');
      await loadAllAdmin();
      notify(
        adminLang === 'bn'
          ? 'নতুন ডেমো সতর্কবার্তা প্রকাশিত হয়েছে।'
          : 'New demo flood alert published.'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to publish alert');
    }
  };

  const handleReportStatus = async (id: string, status: CommunityReportStatus) => {
    try {
      await apiRequest(`/api/community-reports/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await loadAllAdmin();
      notify(`রিপোর্ট ${id} আপডেট করা হয়েছে: ${status}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update report');
    }
  };

  const handleEmergencyStatus = async (
    id: string,
    status: EmergencyHelpRequest['status']
  ) => {
    try {
      await apiRequest(`/api/emergency/requests/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await loadAllAdmin();
      notify(`জরুরি অনুরোধ ${id} হালনাগাদ হয়েছে।`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update request');
    }
  };

  const handleCreateDonationCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!campTitle.trim() || !campDesc.trim()) return;
    try {
      await apiRequest('/api/donations/campaigns', {
        method: 'POST',
        body: JSON.stringify({
          titleBn: campTitle,
          descriptionBn: campDesc,
          categoryBn: campCat,
          targetAmountBdt: Number(campTarget) || 500000,
        }),
      });
      setCampTitle('');
      setCampDesc('');
      await loadAllAdmin();
      notify('নতুন ডেমো অনুদান প্রচারণা তৈরি হয়েছে।');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create campaign');
    }
  };

  if (!user || user.role !== 'admin') {
    return (
      <PortalShell
        pageTitle="অ্যাডমিন কমান্ড সেন্টার"
        pageSubtitle="ডেমো প্রোটোটাইপ পরিবেশ — বন্যা ঝুঁকি, সতর্কবার্তা, কমিউনিটি রিপোর্ট, জরুরি অনুরোধ ও অনুদান ব্যবস্থাপনা"
        pageContext="admin"
      >
        <div className="max-w-xl mx-auto my-10 px-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-sm space-y-4">
            <Lock className="w-10 h-10 text-[#087EBD] mx-auto" />
            <h2 className="text-xl font-bold text-[#102A43]">
              অ্যাডমিনিস্ট্রেটর অনুমোদন প্রয়োজন
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              জেলার ঝুঁকি পরিবর্তন, সতর্কবার্তা প্রকাশ, কমিউনিটি রিপোর্ট যাচাই এবং অনুদান প্রচারণা পরিচালনার জন্য ডেমো অ্যাডমিন হিসেবে লগইন করুন।
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => loginDemoRole('admin')}
                className="px-5 py-2.5 rounded-xl bg-[#087EBD] text-white text-xs sm:text-sm font-bold hover:bg-[#06699E]"
              >
                ডেমো অ্যাডমিন হিসেবে প্রবেশ করুন
              </button>
              <Link
                to="/login"
                className="px-5 py-2.5 rounded-xl border border-slate-200 text-[#102A43] text-xs sm:text-sm font-bold hover:bg-slate-50"
              >
                লগইন পাতা
              </Link>
            </div>
          </div>
        </div>
      </PortalShell>
    );
  }

  return (
    <PortalShell
      pageTitle={adminLang === 'bn' ? 'অ্যাডমিন কমান্ড সেন্টার' : 'Admin Command Center'}
      pageSubtitle={
        adminLang === 'bn'
          ? 'ডেমো প্রোটোটাইপ পরিবেশ — ৬৪ জেলার ঝুঁকি, সতর্কবার্তা, রিপোর্ট ও স্বেচ্ছাসেবক সমন্বয়'
          : 'Demo Prototype Environment — Manage Flood Risks, Alerts, Community Reports & Campaigns'
      }
      accentGradient="from-[#102A43] via-[#8067E8] to-[#087EBD]"
      pageContext="admin"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Top Toolbar + Language Switch */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'risks', bn: 'ঝুঁকি নিয়ন্ত্রণ', en: 'Flood Risks', icon: Radar },
              { id: 'alerts', bn: `সতর্কবার্তা (${toBnDigits(alerts.length)})`, en: 'Alerts', icon: BellPlus },
              { id: 'reports', bn: `কমিউনিটি রিপোর্ট (${toBnDigits(reports.length)})`, en: 'Reports', icon: FileWarning },
              { id: 'emergency', bn: `জরুরি অনুরোধ (${toBnDigits(emergencyReqs.length)})`, en: 'Emergency', icon: ShieldAlert },
              { id: 'donations', bn: `অনুদান (${toBnDigits(campaigns.length)})`, en: 'Donations', icon: HeartHandshake },
              { id: 'volunteers', bn: `স্বেচ্ছাসেবক (${toBnDigits(volunteers.length)})`, en: 'Volunteers', icon: Users },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id as AdminTab)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold ${
                    activeTab === t.id
                      ? 'bg-[#102A43] text-white'
                      : 'bg-[#F4F8FC] text-[#102A43] hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{adminLang === 'bn' ? t.bn : t.en}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setAdminLang((l) => (l === 'bn' ? 'en' : 'bn'))}
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-[#087EBD] hover:bg-[#E6F4FC]"
          >
            {adminLang === 'bn' ? 'Switch to English' : 'বাংলায় দেখুন'}
          </button>
        </div>

        {toastMsg && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs sm:text-sm text-emerald-900 font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#32B768]" />
            <span>{toastMsg}</span>
          </div>
        )}

        {/* TAB 1: FLOOD RISK CONTROL */}
        {activeTab === 'risks' && (
          <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs max-w-2xl space-y-4">
            <h2 className="text-lg font-bold text-[#102A43]">
              {adminLang === 'bn'
                ? 'জেলাভিত্তিক ডেমো ঝুঁকি স্তর পরিবর্তন করুন'
                : 'Update District Demo Risk Level'}
            </h2>
            <form onSubmit={handleUpdateDistrictRisk} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">জেলা</label>
                <select
                  value={targetDistrictId}
                  onChange={(e) => setTargetDistrictId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F4F8FC] border border-slate-200"
                >
                  {districts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.nameBn} ({d.nameEn}) — বর্তমান: {d.riskClassification}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">ঝুঁকির মাত্রা</label>
                  <select
                    value={targetRisk}
                    onChange={(e) => setTargetRisk(e.target.value as RiskLevel)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#F4F8FC] border border-slate-200"
                  >
                    <option value="high">উচ্চ ঝুঁকি (High)</option>
                    <option value="moderate">মাঝারি ঝুঁকি (Moderate)</option>
                    <option value="low">কম ঝুঁকি (Low)</option>
                    <option value="unassessed">অমূল্যায়িত (Unassessed)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">সম্ভাব্য প্লাবিত অংশ (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={targetPct}
                    onChange={(e) => setTargetPct(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#087EBD] text-white font-bold"
              >
                হালনাগাদ সংরক্ষণ করুন
              </button>
            </form>
          </section>
        )}

        {/* TAB 2: MANAGE ALERTS */}
        {activeTab === 'alerts' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
              <h2 className="text-base font-bold text-[#102A43]">নতুন ডেমো সতর্কবার্তা প্রকাশ করুন</h2>
              <form onSubmit={handlePublishAlert} className="space-y-3 text-xs">
                <select
                  value={alertDistrictId}
                  onChange={(e) => setAlertDistrictId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F4F8FC] border border-slate-200"
                >
                  {districts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.nameBn}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2.5">
                  <select
                    value={alertSeverity}
                    onChange={(e) =>
                      setAlertSeverity(e.target.value as FloodAlertItem['severity'])
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#F4F8FC] border border-slate-200"
                  >
                    <option value="critical">অতি উচ্চ ঝুঁকি</option>
                    <option value="high">উচ্চ ঝুঁকি</option>
                    <option value="moderate">সতর্ক থাকুন</option>
                    <option value="normal">পরিস্থিতি স্বাভাবিক</option>
                  </select>
                  <input
                    type="text"
                    value={alertUpazila}
                    onChange={(e) => setAlertUpazila(e.target.value)}
                    placeholder="উপজেলা"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
                  />
                </div>
                <textarea
                  rows={3}
                  value={alertExplanation}
                  onChange={(e) => setAlertExplanation(e.target.value)}
                  placeholder="সহজ বাংলায় সতর্কবার্তার কারণ ও পরামর্শ লিখুন..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-[#EF5350] text-white font-bold"
                >
                  ডেমো সতর্কবার্তা প্রকাশ করুন
                </button>
              </form>
            </section>

            <section className="lg:col-span-7 space-y-3">
              {alerts.map((a) => (
                <div
                  key={a.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 text-xs space-y-1"
                >
                  <div className="flex justify-between font-bold text-[#102A43]">
                    <span>
                      {districts.find((d) => d.id === a.districtId)?.nameBn ?? a.districtId} ({a.upazila})
                    </span>
                    <span className="text-[#EF5350]">{a.severityLabelBn}</span>
                  </div>
                  <p className="text-slate-600">{a.explanationBn}</p>
                </div>
              ))}
            </section>
          </div>
        )}

        {/* TAB 3: REVIEW COMMUNITY REPORTS */}
        {activeTab === 'reports' && (
          <div className="space-y-3">
            {reports.map((r) => (
              <div
                key={r.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="font-bold text-[#102A43]">
                    {r.id} · {districts.find((d) => d.id === r.districtId)?.nameBn ?? r.districtId},{' '}
                    {r.upazila} — {r.category}
                  </div>
                  <p className="text-slate-600">{r.description}</p>
                </div>
                <div className="flex flex-wrap gap-1.5 shrink-0">
                  {(
                    ['Pending verification', 'Under review', 'Verified', 'Resolved'] as CommunityReportStatus[]
                  ).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => handleReportStatus(r.id, st)}
                      className={`px-2.5 py-1.5 rounded-lg font-bold border ${
                        r.status === st
                          ? 'bg-[#087EBD] text-white border-[#087EBD]'
                          : 'bg-[#F4F8FC] text-[#102A43] border-slate-200'
                      }`}
                    >
                      {st === 'Pending verification'
                        ? 'অপেক্ষায়'
                        : st === 'Under review'
                          ? 'পর্যালোচনায়'
                          : st === 'Verified'
                            ? 'যাচাইকৃত'
                            : 'সমাধান'}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 4: EMERGENCY REQUESTS */}
        {activeTab === 'emergency' && (
          <div className="space-y-3">
            {emergencyReqs.map((req) => (
              <div
                key={req.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="font-bold text-[#EF5350]">
                    {req.id} · {req.emergencyType} ({toBnDigits(req.peopleCount)} জন)
                  </div>
                  <div className="font-semibold text-[#102A43] inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {districts.find((d) => d.id === req.districtId)?.nameBn ?? req.districtId},{' '}
                    {req.upazila} — {req.locationDescription}
                  </div>
                  <p className="text-slate-600">{req.description}</p>
                </div>
                <div className="flex flex-wrap gap-1.5 shrink-0">
                  {(['Received (Demo)', 'Coordinating (Demo)', 'Resolved (Demo)'] as const).map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => handleEmergencyStatus(req.id, st)}
                        className={`px-2.5 py-1.5 rounded-lg font-bold border ${
                          req.status === st
                            ? 'bg-[#EF5350] text-white border-[#EF5350]'
                            : 'bg-[#F4F8FC] text-[#102A43] border-slate-200'
                        }`}
                      >
                        {st}
                      </button>
                    )
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 5: DONATION CAMPAIGNS */}
        {activeTab === 'donations' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
              <h2 className="text-base font-bold text-[#102A43]">নতুন ডেমো অনুদান প্রচারণা তৈরি করুন</h2>
              <form onSubmit={handleCreateDonationCampaign} className="space-y-3 text-xs">
                <input
                  type="text"
                  value={campTitle}
                  onChange={(e) => setCampTitle(e.target.value)}
                  placeholder="প্রচারণার শিরোনাম (বাংলা)"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
                />
                <input
                  type="text"
                  value={campCat}
                  onChange={(e) => setCampCat(e.target.value)}
                  placeholder="খাত / ক্যাটাগরি"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
                />
                <input
                  type="number"
                  value={campTarget}
                  onChange={(e) => setCampTarget(e.target.value)}
                  placeholder="লক্ষ্যমাত্রা (৳)"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
                />
                <textarea
                  rows={3}
                  value={campDesc}
                  onChange={(e) => setCampDesc(e.target.value)}
                  placeholder="উদ্দেশ্য ও বিবরণ..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-[#8067E8] text-white font-bold"
                >
                  প্রচারণা চালু করুন (ডেমো)
                </button>
              </form>
            </section>
            <section className="lg:col-span-7 space-y-2.5">
              {campaigns.map((c) => (
                <div
                  key={c.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 text-xs flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-bold text-sm text-[#102A43]">{c.titleBn}</div>
                    <div className="text-slate-600">{c.categoryBn}</div>
                  </div>
                  <div className="text-right font-bold text-[#087EBD]">
                    ৳{toBnDigits(c.collectedAmountBdt)} / ৳{toBnDigits(c.targetAmountBdt)}
                  </div>
                </div>
              ))}
            </section>
          </div>
        )}

        {/* TAB 6: VOLUNTEERS */}
        {activeTab === 'volunteers' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {volunteers.map((v) => (
              <div
                key={v.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 text-xs space-y-2"
              >
                <div className="flex items-center justify-between font-bold text-[#102A43]">
                  <span className="text-sm">{v.nameBn}</span>
                  <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                    {v.availability}
                  </span>
                </div>
                <div className="text-slate-600">
                  {districts.find((d) => d.id === v.districtId)?.nameBn ?? v.districtId} · {v.upazila}
                </div>
                <div className="text-[#087EBD] font-semibold">{v.preferredCategory}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </PortalShell>
  );
}
