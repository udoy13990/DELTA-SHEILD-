import React, { useEffect, useState } from 'react';
import { CheckCircle2, PackageCheck, Plus, ShieldCheck } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardLayout } from '../components/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { apiRequest } from '../lib/api';
import type { ReliefCampaign, ResourceDistributionRecord } from '../types';

export function ReliefTransparencyPage() {
  const { language, setLanguage } = useLanguage();
  const { user } = useAuth();

  useEffect(() => {
    if (typeof window !== 'undefined' && !window.localStorage.getItem('deltashield_lang')) {
      setLanguage('bn');
    }
  }, [setLanguage]);

  const [campaigns, setCampaigns] = useState<ReliefCampaign[]>([]);
  const [distributions, setDistributions] = useState<ResourceDistributionRecord[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [newCampaign, setNewCampaign] = useState({
    titleEn: '',
    objectiveEn: '',
    resourceCategory: 'Emergency Ration Kits',
    allocatedUnits: '1000',
    unitLabel: 'Kits',
  });

  const [newDist, setNewDist] = useState({
    campaignId: '',
    locationDistrict: 'Sunamganj',
    locationUpazila: '',
    quantity: '',
    evidenceReference: '',
  });

  const loadData = async () => {
    try {
      const [cRes, dRes] = await Promise.all([
        apiRequest<{ campaigns: ReliefCampaign[] }>('/api/relief/campaigns'),
        apiRequest<{ distributions: ResourceDistributionRecord[] }>('/api/relief/distributions'),
      ]);
      setCampaigns(cRes.campaigns);
      setDistributions(dRes.distributions);
      if (cRes.campaigns.length > 0 && !newDist.campaignId) {
        setNewDist((prev) => ({ ...prev, campaignId: cRes.campaigns[0].id }));
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await apiRequest('/api/relief/campaigns', {
        method: 'POST',
        body: JSON.stringify({
          ...newCampaign,
          allocatedUnits: Number(newCampaign.allocatedUnits),
        }),
      });
      await loadData();
      setNewCampaign({
        titleEn: '',
        objectiveEn: '',
        resourceCategory: 'Emergency Ration Kits',
        allocatedUnits: '1000',
        unitLabel: 'Kits',
      });
      setSuccessMsg('Relief campaign created.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Admin role required.');
    }
  };

  const handleLogDistribution = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await apiRequest('/api/relief/distributions', {
        method: 'POST',
        body: JSON.stringify({
          ...newDist,
          quantity: Number(newDist.quantity),
        }),
      });
      await loadData();
      setNewDist((prev) => ({
        ...prev,
        locationUpazila: '',
        quantity: '',
        evidenceReference: '',
      }));
      setSuccessMsg('Resource dispatch logged with Pending Audit status.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Contributor or Admin role required.');
    }
  };

  const handleVerifyRecord = async (
    id: string,
    verificationStatus: 'Verified' | 'Flagged'
  ) => {
    setErrorMsg('');
    try {
      await apiRequest(`/api/relief/distributions/${id}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({ verificationStatus }),
      });
      await loadData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Auditor or Admin role required.');
    }
  };

  const chartData = campaigns.map((c) => ({
    name: c.titleEn.slice(0, 22) + (c.titleEn.length > 22 ? '…' : ''),
    allocated: c.allocatedUnits,
    distributed: c.distributedUnits,
    pending: Math.max(0, c.allocatedUnits - c.distributedUnits),
  }));

  const canContribute = user?.role === 'contributor' || user?.role === 'admin';
  const canAudit = user?.role === 'auditor' || user?.role === 'admin';

  return (
    <DashboardLayout
      title={
        language === 'bn'
          ? 'স্বচ্ছ ত্রাণ ও সম্পদ তদারকি'
          : 'Transparent Relief & Resource Tracking'
      }
      subtitle={
        language === 'bn'
          ? 'ত্রাণ ক্যাম্পেইন, বরাদ্দ বনাম বিতরণ হিসাব এবং নিরীক্ষাযোগ্য প্রমাণপত্র।'
          : 'Role-controlled campaign allocations, contributor dispatch logs, and independent audit records.'
      }
    >
      {errorMsg && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-[#DC5555]">
          {errorMsg}
        </div>
      )}
      {successMsg && (
        <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Language Switcher for Contributor Portal (Bangla Default + English Option) */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-sm font-bold text-[#101D2C]">
            {language === 'bn'
              ? 'সহায়তাকারী ও দাতা পোর্টাল — স্বচ্ছ ত্রাণ সমন্বয়'
              : 'Contributor & Volunteer Portal — Transparent Relief Tracking'}
          </div>
          <p className="text-xs text-[#728196] mt-0.5">
            {language === 'bn'
              ? 'ক্ষতিগ্রস্ত কৃষকদের জন্য চলমান সহায়তা কার্যক্রম ও বিতরণের হিসাব এখানে দেখুন।'
              : 'Inspect live relief allocations, dispatches, and auditor-verified records.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLanguage('bn')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border ${
              language === 'bn'
                ? 'bg-[#101D2C] text-white border-[#101D2C]'
                : 'bg-white text-[#182536] border-slate-200'
            }`}
          >
            বাংলা
          </button>
          <button
            type="button"
            onClick={() => setLanguage('en')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border ${
              language === 'en'
                ? 'bg-[#101D2C] text-white border-[#101D2C]'
                : 'bg-white text-[#182536] border-slate-200'
            }`}
          >
            English
          </button>
        </div>
      </div>

      {/* Campaigns + Allocation vs Distribution Chart */}
      <div className="grid lg:grid-cols-12 gap-6 mb-6">
        <div className="lg:col-span-7 space-y-4">
          {campaigns.map((cmp) => {
            const pending = Math.max(0, cmp.allocatedUnits - cmp.distributedUnits);
            const pct = Math.min(100, Math.round((cmp.distributedUnits / cmp.allocatedUnits) * 100));
            return (
              <div key={cmp.id} className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="font-mono text-[11px] text-[#728196]">{cmp.id}</div>
                    <h2 className="text-base font-bold text-[#101D2C] mt-0.5">
                      {language === 'bn' ? cmp.titleBn : cmp.titleEn}
                    </h2>
                  </div>
                  <span className="text-xs font-semibold text-[#16A6A0]">
                    {language === 'bn'
                      ? cmp.status === 'Active'
                        ? 'চলমান'
                        : cmp.status
                      : cmp.status}
                  </span>
                </div>
                <p className="text-xs text-[#728196] mt-2">
                  {language === 'bn' ? cmp.objectiveBn : cmp.objectiveEn}
                </p>

                <div className="grid grid-cols-3 gap-3 my-4 text-xs">
                  <div className="bg-[#F5F8FB] p-3 rounded-lg border border-slate-100">
                    <div className="text-[#728196]">{language === 'bn' ? 'মোট বরাদ্দ' : 'Allocated'}</div>
                    <div className="font-mono font-bold text-[#101D2C] mt-0.5 tabular-nums">
                      {cmp.allocatedUnits.toLocaleString()} {cmp.unitLabel}
                    </div>
                  </div>
                  <div className="bg-[#F5F8FB] p-3 rounded-lg border border-slate-100">
                    <div className="text-[#728196]">{language === 'bn' ? 'বিতরণ হয়েছে' : 'Distributed'}</div>
                    <div className="font-mono font-bold text-[#1677C8] mt-0.5 tabular-nums">
                      {cmp.distributedUnits.toLocaleString()} {cmp.unitLabel}
                    </div>
                  </div>
                  <div className="bg-[#F5F8FB] p-3 rounded-lg border border-slate-100">
                    <div className="text-[#728196]">{language === 'bn' ? 'বাকি আছে' : 'Pending'}</div>
                    <div className="font-mono font-bold text-[#E7A23B] mt-0.5 tabular-nums">
                      {pending.toLocaleString()} {cmp.unitLabel}
                    </div>
                  </div>
                </div>

                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-[#1677C8]" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <h3 className="text-sm font-bold text-[#101D2C] mb-1">
            {language === 'bn' ? 'বরাদ্দ বনাম বিতরণ হিসাব' : 'Allocated vs. Distributed Units'}
          </h3>
          <p className="text-xs text-[#728196] mb-4">
            {language === 'bn'
              ? 'সর্বজনীন সারসংক্ষেপ (ব্যক্তিগত তথ্য গোপন রাখা হয়েছে)'
              : 'Public summary (personal beneficiary data omitted)'}
          </p>
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#728196' }} />
                <YAxis tick={{ fontSize: 10, fill: '#728196' }} />
                <Tooltip />
                <Bar
                  dataKey="allocated"
                  name={language === 'bn' ? 'মোট বরাদ্দ' : 'Allocated'}
                  fill="#101D2C"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="distributed"
                  name={language === 'bn' ? 'বিতরণ হয়েছে' : 'Distributed'}
                  fill="#1677C8"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Role-Controlled Action Forms */}
      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <PackageCheck className="w-4 h-4 text-[#1677C8]" />
            <h3 className="text-sm font-bold text-[#101D2C]">
              {language === 'bn'
                ? 'ত্রাণ বিতরণের তথ্য জমা দিন (সহায়তাকারী / অ্যাডমিন)'
                : 'Log Resource Distribution Record (Contributor / Admin)'}
            </h3>
          </div>
          {canContribute ? (
            <form onSubmit={handleLogDistribution} className="space-y-3 text-xs">
              <select
                value={newDist.campaignId}
                onChange={(e) => setNewDist({ ...newDist, campaignId: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {language === 'bn' ? c.titleBn : c.titleEn}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder={language === 'bn' ? 'জেলা' : 'District'}
                  value={newDist.locationDistrict}
                  onChange={(e) => setNewDist({ ...newDist, locationDistrict: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  required
                  placeholder={language === 'bn' ? 'উপজেলা' : 'Upazila'}
                  value={newDist.locationUpazila}
                  onChange={(e) => setNewDist({ ...newDist, locationUpazila: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  required
                  min="1"
                  placeholder={language === 'bn' ? 'পরিমাণ' : 'Quantity'}
                  value={newDist.quantity}
                  onChange={(e) => setNewDist({ ...newDist, quantity: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
                <input
                  type="text"
                  required
                  placeholder={language === 'bn' ? 'প্রমাণ বা চালান নম্বর' : 'Waybill / Evidence Ref'}
                  value={newDist.evidenceReference}
                  onChange={(e) => setNewDist({ ...newDist, evidenceReference: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 bg-[#1677C8] text-white font-semibold rounded-lg"
              >
                {language === 'bn' ? 'বিতরণের তথ্য জমা দিন' : 'Submit Distribution Record'}
              </button>
            </form>
          ) : (
            <p className="text-xs text-[#728196]">
              {language === 'bn'
                ? 'ত্রাণ বিতরণের তথ্য যুক্ত করতে সহায়তাকারী (Contributor) বা অ্যাডমিন অ্যাকাউন্টে প্রবেশ করুন।'
                : 'Sign in as a Contributor or Administrator to log dispatch movements.'}
            </p>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <Plus className="w-4 h-4 text-[#101D2C]" />
            <h3 className="text-sm font-bold text-[#101D2C]">
              Create Relief Campaign (Admin Only)
            </h3>
          </div>
          {user?.role === 'admin' ? (
            <form onSubmit={handleCreateCampaign} className="space-y-3 text-xs">
              <input
                type="text"
                required
                placeholder="Campaign Title"
                value={newCampaign.titleEn}
                onChange={(e) => setNewCampaign({ ...newCampaign, titleEn: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                required
                placeholder="Campaign Objective"
                value={newCampaign.objectiveEn}
                onChange={(e) => setNewCampaign({ ...newCampaign, objectiveEn: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Category"
                  value={newCampaign.resourceCategory}
                  onChange={(e) =>
                    setNewCampaign({ ...newCampaign, resourceCategory: e.target.value })
                  }
                  className="px-3 py-2 border border-slate-300 rounded-lg"
                />
                <input
                  type="number"
                  required
                  placeholder="Units"
                  value={newCampaign.allocatedUnits}
                  onChange={(e) =>
                    setNewCampaign({ ...newCampaign, allocatedUnits: e.target.value })
                  }
                  className="px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
                <input
                  type="text"
                  required
                  placeholder="Unit Label"
                  value={newCampaign.unitLabel}
                  onChange={(e) => setNewCampaign({ ...newCampaign, unitLabel: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 bg-[#101D2C] text-white font-semibold rounded-lg"
              >
                Create Campaign
              </button>
            </form>
          ) : (
            <p className="text-xs text-[#728196]">
              Sign in as an <strong>Administrator</strong> to create relief campaigns.
            </p>
          )}
        </div>
      </div>

      {/* Resource Movement Transparency Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#101D2C]">
              Published Resource Movement Ledger
            </h3>
            <p className="text-[11px] text-[#728196]">
              Role-controlled auditable records (no blockchain claimed)
            </p>
          </div>
          <ShieldCheck className="w-4 h-4 text-[#16A6A0]" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F5F8FB] border-b border-slate-200 text-[#728196]">
                <th className="py-3 px-4 font-semibold">Record ID</th>
                <th className="py-3 px-4 font-semibold">Location</th>
                <th className="py-3 px-4 font-semibold">Category</th>
                <th className="py-3 px-4 font-semibold text-right">Quantity</th>
                <th className="py-3 px-4 font-semibold">Responsible Account</th>
                <th className="py-3 px-4 font-semibold">Evidence Ref</th>
                <th className="py-3 px-4 font-semibold">Verification</th>
                {canAudit && <th className="py-3 px-4 font-semibold">Audit Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {distributions.length === 0 ? (
                <tr>
                  <td
                    colSpan={canAudit ? 8 : 7}
                    className="py-8 px-4 text-center text-xs text-[#728196]"
                  >
                    No resource distribution records logged yet.
                  </td>
                </tr>
              ) : (
                distributions.map((rec) => (
                  <tr key={rec.id} className="hover:bg-[#F5F8FB]">
                    <td className="py-3 px-4 font-mono text-[11px] text-[#101D2C]">
                      <div>{rec.id}</div>
                      <div className="text-[#728196]">{rec.campaignId}</div>
                    </td>
                    <td className="py-3 px-4">
                      {rec.locationUpazila}, {rec.locationDistrict}
                    </td>
                    <td className="py-3 px-4 text-[#728196]">{rec.resourceCategory}</td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                      {rec.quantity.toLocaleString()} {rec.unitLabel}
                    </td>
                    <td className="py-3 px-4">{rec.responsibleAccount}</td>
                    <td className="py-3 px-4 font-mono text-[11px] text-[#1677C8]">
                      {rec.evidenceReference}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`font-semibold ${
                          rec.verificationStatus === 'Verified'
                            ? 'text-emerald-700'
                            : rec.verificationStatus === 'Flagged'
                            ? 'text-[#DC5555]'
                            : 'text-[#E7A23B]'
                        }`}
                      >
                        {rec.verificationStatus}
                      </span>
                    </td>
                    {canAudit && (
                      <td className="py-3 px-4 space-x-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleVerifyRecord(rec.id, 'Verified')}
                          className="px-2 py-1 bg-emerald-700 text-white rounded text-[11px] font-medium hover:bg-emerald-800"
                        >
                          Verify
                        </button>
                        <button
                          type="button"
                          onClick={() => handleVerifyRecord(rec.id, 'Flagged')}
                          className="px-2 py-1 bg-[#DC5555] text-white rounded text-[11px] font-medium hover:bg-red-700"
                        >
                          Flag
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}
