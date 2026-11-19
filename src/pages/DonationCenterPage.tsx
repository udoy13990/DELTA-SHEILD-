import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PortalShell } from '../components/PortalShell';
import { formatBdt, toBnDigits } from '../data/demoFloodData';
import { apiRequest } from '../lib/api';
import type { DemoDonationReceipt, DonationCampaignItem } from '../types';

const PRESET_AMOUNTS = [50, 100, 200, 500, 1000];
const PAYMENT_METHODS: Array<'bKash' | 'Nagad' | 'Rocket' | 'Bank transfer'> = [
  'bKash',
  'Nagad',
  'Rocket',
  'Bank transfer',
];

export function DonationCenterPage() {
  const [campaigns, setCampaigns] = useState<DonationCampaignItem[]>([]);
  const [receipts, setReceipts] = useState<DemoDonationReceipt[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>('');
  const [amountBdt, setAmountBdt] = useState<number>(200);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [donorName, setDonorName] = useState('');
  const [donorPhone, setDonorPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<
    'bKash' | 'Nagad' | 'Rocket' | 'Bank transfer'
  >('bKash');
  const [submitting, setSubmitting] = useState(false);
  const [latestReceipt, setLatestReceipt] = useState<DemoDonationReceipt | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const loadCampaigns = async () => {
    try {
      const res = await apiRequest<{
        campaigns: DonationCampaignItem[];
        receipts: DemoDonationReceipt[];
      }>('/api/donations/campaigns');
      setCampaigns(res.campaigns);
      setReceipts(res.receipts);
      if (!selectedCampaignId && res.campaigns.length > 0) {
        setSelectedCampaignId(res.campaigns[0].id);
      }
    } catch {
      // keep existing
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCampaigns();
  }, []);

  const totalTarget = useMemo(
    () => campaigns.reduce((s, c) => s + c.targetAmountBdt, 0),
    [campaigns]
  );
  const totalCollected = useMemo(
    () => campaigns.reduce((s, c) => s + c.collectedAmountBdt, 0),
    [campaigns]
  );
  const totalSupporters = useMemo(
    () => campaigns.reduce((s, c) => s + c.supportersCount, 0),
    [campaigns]
  );

  const chartData = useMemo(
    () =>
      campaigns.map((c) => ({
        name: c.categoryBn,
        collected: Math.round(c.collectedAmountBdt / 1000),
        target: Math.round(c.targetAmountBdt / 1000),
        color: c.accentColor,
      })),
    [campaigns]
  );

  const openDonateModal = (campaignId: string) => {
    setSelectedCampaignId(campaignId);
    setStep(1);
    setLatestReceipt(null);
    setErrorMsg('');
    setModalOpen(true);
  };

  const effectiveAmount = customAmount.trim()
    ? Math.max(0, Number(customAmount))
    : amountBdt;

  const handleConfirmDemoDonation = async () => {
    setErrorMsg('');
    if (!effectiveAmount || effectiveAmount < 10) {
      setErrorMsg('অনুগ্রহ করে ন্যূনতম ৳১০ পরিমাণ নির্বাচন করুন।');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<{
        receipt: DemoDonationReceipt;
        campaign: DonationCampaignItem;
      }>('/api/donations/contribute', {
        method: 'POST',
        body: JSON.stringify({
          campaignId: selectedCampaignId,
          amountBdt: effectiveAmount,
          donorName,
          donorPhone,
          paymentMethod,
        }),
      });
      setLatestReceipt(res.receipt);
      setStep(4);
      await loadCampaigns();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ডেমো অনুদান প্রক্রিয়া ব্যর্থ হয়েছে।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PortalShell
      pageTitle="আপনার ছোট অবদান, কারও বড় আশার আলো"
      pageSubtitle="বন্যার্ত পরিবার ও ক্ষতিগ্রস্ত কৃষকদের সহায়তার জন্য স্বচ্ছ অনুদান ও ত্রাণ বিতরণ ট্র্যাকার (ডেমো প্রোটোটাইপ)"
      accentGradient="from-[#8067E8] via-[#087EBD] to-[#16B8A6]"
      pageContext="donate"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Honest Demo Payment Notice */}
        <div className="bg-amber-50 border border-[#FFC857] rounded-2xl p-4 text-xs sm:text-sm text-[#7A5200] flex items-center justify-between gap-3">
          <div>
            <strong>গুরুত্বপূর্ণ তথ্য:</strong> এটি একটি ডেমো অনুদান ব্যবস্থা। এখানে প্রকৃত অর্থ লেনদেন বা বাস্তব ব্যাংক/মোবাইল ব্যাংকিং চার্জ কাটা হয় না।
          </div>
          <span className="font-bold shrink-0">ডেমো প্রদর্শন</span>
        </div>

        {/* Summary Metrics Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-gradient-to-br from-[#087EBD] to-[#21A9E8] text-white p-5 shadow-md">
            <div className="text-xs text-white/90 font-semibold">মোট সংগৃহীত (ডেমো)</div>
            <div className="text-3xl font-bold mt-1.5 tabular-nums">
              {formatBdt(totalCollected)}
            </div>
            <div className="text-[11px] text-white/90 mt-1">
              মোট লক্ষ্যমাত্রা: {formatBdt(totalTarget)}
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-[#16B8A6] to-[#32B768] text-white p-5 shadow-md">
            <div className="text-xs text-white/90 font-semibold">মোট সহায়তাকারী (ডেমো)</div>
            <div className="text-3xl font-bold mt-1.5 tabular-nums">
              {toBnDigits(totalSupporters.toLocaleString('en-IN'))} জন
            </div>
            <div className="text-[11px] text-white/90 mt-1">
              সক্রিয় প্রচারণা: {toBnDigits(campaigns.length)}টি
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-[#8067E8] to-[#21A9E8] text-white p-5 shadow-md">
            <div className="text-xs text-white/90 font-semibold">স্বচ্ছতা ও বরাদ্দ</div>
            <div className="text-3xl font-bold mt-1.5 tabular-nums">
              {toBnDigits(Math.round((totalCollected / Math.max(1, totalTarget)) * 100))}%
            </div>
            <div className="text-[11px] text-white/90 mt-1">
              তহবিল অর্জনের গড় অগ্রগতি (ডেমো)
            </div>
          </div>
        </div>

        {/* 6 Colourful Donation Campaign Cards */}
        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            অনুদান কার্যক্রম লোড হচ্ছে...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {campaigns.map((camp) => {
              const remaining = Math.max(0, camp.targetAmountBdt - camp.collectedAmountBdt);
              const pct = Math.min(
                100,
                Math.round((camp.collectedAmountBdt / Math.max(1, camp.targetAmountBdt)) * 100)
              );
              return (
                <article
                  key={camp.id}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-lg transition-shadow flex flex-col"
                >
                  <div className="relative h-44 bg-slate-100 overflow-hidden">
                    <img
                      src={camp.imageUrl}
                      alt={camp.titleBn}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div
                      className="absolute top-3 left-3 px-2.5 py-1 rounded-lg text-white text-[11px] font-bold shadow-xs"
                      style={{ backgroundColor: camp.accentColor }}
                    >
                      {camp.categoryBn}
                    </div>
                    <div className="absolute top-3 right-3 px-2 py-0.5 rounded-md bg-white/90 text-[#102A43] text-[10px] font-bold">
                      ডেমো ডেটা
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <h2 className="text-lg font-bold text-[#102A43]">{camp.titleBn}</h2>
                      <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                        {camp.descriptionBn}
                      </p>
                    </div>

                    <div className="space-y-2.5">
                      <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: camp.accentColor,
                          }}
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-[11px]">
                        <div>
                          <div className="text-slate-500">সংগৃহীত</div>
                          <div className="font-bold text-[#102A43] tabular-nums">
                            {formatBdt(camp.collectedAmountBdt)}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-500">লক্ষ্যমাত্রা</div>
                          <div className="font-bold text-slate-700 tabular-nums">
                            {formatBdt(camp.targetAmountBdt)}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-500">বাকি আছে</div>
                          <div className="font-bold text-[#EF5350] tabular-nums">
                            {formatBdt(remaining)}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100">
                        <span className="inline-flex items-center gap-1 text-slate-600 font-medium">
                          <Users className="w-3.5 h-3.5 text-[#087EBD]" />
                          সহায়তাকারী: {toBnDigits(camp.supportersCount)} জন
                        </span>
                        <span className="font-bold text-[#087EBD]">{toBnDigits(pct)}%</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => openDonateModal(camp.id)}
                        className="w-full py-2.5 rounded-xl text-white font-bold text-xs sm:text-sm hover:opacity-95 transition-opacity inline-flex items-center justify-center gap-2 cursor-pointer"
                        style={{ backgroundColor: camp.accentColor }}
                      >
                        <HeartHandshake className="w-4 h-4" />
                        <span>অনুদান দিন (ডেমো)</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* TRANSPARENCY DASHBOARD & RECENT DEMO RECEIPTS */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#102A43] inline-flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#16B8A6]" />
                  তহবিল ও ত্রাণ স্বচ্ছতা ড্যাশবোর্ড (ডেমো)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  খাতভিত্তিক সংগৃহীত ও লক্ষ্যমাত্রার তুলনা (হাজার টাকায় — ডেমো ডেটা)
                </p>
              </div>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="collected" name="সংগৃহীত (হাজার ৳)" radius={[8, 8, 0, 0]}>
                    {chartData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <h3 className="text-base font-bold text-[#102A43]">
              সাম্প্রতিক ডেমো অনুদান রসিদ ও খাতভিত্তিক বরাদ্দ
            </h3>
            {receipts.length > 0 ? (
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {receipts.slice(0, 5).map((r) => (
                  <div
                    key={r.id}
                    className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs flex items-center justify-between"
                  >
                    <div>
                      <div className="font-bold text-[#102A43]">{r.donorName}</div>
                      <div className="text-[11px] text-slate-600">
                        {r.campaignTitleBn} · {r.paymentMethod}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-[#32B768]">{formatBdt(r.amountBdt)}</div>
                      <div className="font-mono text-[10px] text-slate-500">{r.id}</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                উপরের যেকোনো প্রচারণায় &ldquo;অনুদান দিন (ডেমো)&rdquo; বোতামে ক্লিক করে একটি ডেমো রসিদ তৈরি করে দেখুন।
              </p>
            )}

            <div className="space-y-2 pt-2 border-t border-slate-100">
              {campaigns.slice(0, 4).map((c) => (
                <div key={c.id} className="text-xs flex items-center justify-between gap-2">
                  <span className="text-slate-700 truncate">{c.allocatedSummaryBn}</span>
                  <span className="font-bold text-[#087EBD] shrink-0">
                    {toBnDigits(c.distributionPercent)}%
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* 4-STEP DEMO DONATION MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-[1100] bg-[#102A43]/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <div className="text-[11px] font-bold text-[#8067E8]">
                  ধাপ {toBnDigits(step)} / ৪ · ডেমো অনুদান
                </div>
                <h3 className="text-lg font-bold text-[#102A43]">বন্যার্তদের পাশে সহায়তা</h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-2.5 rounded-xl bg-amber-50 border border-[#FFC857] text-[11px] text-[#7A5200]">
              এটি একটি ডেমো অনুদান ব্যবস্থা। প্রকৃত অর্থ লেনদেন চালু হয়নি।
            </div>

            {step === 1 && (
              <div className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-[#102A43] mb-1">
                    প্রচারণা নির্বাচন করুন
                  </label>
                  <select
                    value={selectedCampaignId}
                    onChange={(e) => setSelectedCampaignId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#F4F8FC] border border-slate-200 font-medium"
                  >
                    {campaigns.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.titleBn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#102A43] mb-1.5">
                    অনুদানের পরিমাণ বাছাই করুন
                  </label>
                  <div className="grid grid-cols-3 gap-2 mb-2.5">
                    {PRESET_AMOUNTS.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => {
                          setAmountBdt(amt);
                          setCustomAmount('');
                        }}
                        className={`py-2.5 rounded-xl font-bold border transition-colors ${
                          !customAmount && amountBdt === amt
                            ? 'bg-[#087EBD] text-white border-[#087EBD]'
                            : 'bg-[#F4F8FC] text-[#102A43] border-slate-200'
                        }`}
                      >
                        {formatBdt(amt)}
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    min={10}
                    value={customAmount}
                    onChange={(e) => setCustomAmount(e.target.value)}
                    placeholder="অন্য পরিমাণ লিখুন (৳)"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="w-full py-2.5 rounded-xl bg-[#087EBD] text-white font-bold hover:bg-[#06699E]"
                >
                  পরবর্তী ধাপ ({formatBdt(effectiveAmount)})
                </button>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-semibold text-[#102A43] mb-1">
                    আপনার নাম (ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    value={donorName}
                    onChange={(e) => setDonorName(e.target.value)}
                    placeholder="যেমন: আনিসুর রহমান"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#102A43] mb-1">
                    মোবাইল নম্বর (ঐচ্ছিক)
                  </label>
                  <input
                    type="tel"
                    value={donorPhone}
                    onChange={(e) => setDonorPhone(e.target.value)}
                    placeholder="০১৭XXXXXXXX"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
                  />
                </div>
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="flex-1 py-2.5 rounded-xl bg-slate-100 font-bold text-[#102A43]"
                  >
                    পেছনে
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="flex-1 py-2.5 rounded-xl bg-[#087EBD] text-white font-bold"
                  >
                    পেমেন্ট মাধ্যম বেছে নিন
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-3.5 text-xs">
                <div className="font-semibold text-[#102A43]">
                  ডেমো পেমেন্ট মাধ্যম নির্বাচন করুন:
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {PAYMENT_METHODS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPaymentMethod(m)}
                      className={`py-3 rounded-xl font-bold border ${
                        paymentMethod === m
                          ? 'bg-[#8067E8] text-white border-[#8067E8]'
                          : 'bg-[#F4F8FC] text-[#102A43] border-slate-200'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                {errorMsg && (
                  <div className="p-2 rounded-lg bg-red-50 text-red-700">{errorMsg}</div>
                )}
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="flex-1 py-2.5 rounded-xl bg-slate-100 font-bold text-[#102A43]"
                  >
                    পেছনে
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleConfirmDemoDonation}
                    className="flex-1 py-2.5 rounded-xl bg-[#32B768] text-white font-bold"
                  >
                    {submitting ? 'সম্পন্ন হচ্ছে...' : `নিশ্চিত করুন (${formatBdt(effectiveAmount)})`}
                  </button>
                </div>
              </div>
            )}

            {step === 4 && latestReceipt && (
              <div className="space-y-3 text-center text-xs">
                <div className="w-12 h-12 rounded-2xl bg-[#32B768]/15 text-[#32B768] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <h4 className="text-base font-bold text-[#102A43]">
                  ধন্যবাদ! আপনার ডেমো অনুদান যুক্ত হয়েছে
                </h4>
                <div className="p-3.5 rounded-xl bg-[#F4F8FC] border border-slate-200 text-left space-y-1">
                  <div>
                    রসিদ নম্বর: <strong className="font-mono">{latestReceipt.id}</strong>
                  </div>
                  <div>প্রচারণা: {latestReceipt.campaignTitleBn}</div>
                  <div>পরিমাণ: {formatBdt(latestReceipt.amountBdt)}</div>
                  <div>মাধ্যম: {latestReceipt.paymentMethod} (ডেমো)</div>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="w-full py-2.5 rounded-xl bg-[#102A43] text-white font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-4 h-4 text-[#FFC857]" />
                  <span>সম্পন্ন হয়েছে</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </PortalShell>
  );
}
