import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Ambulance,
  CheckCircle2,
  Droplets,
  Home,
  LifeBuoy,
  MapPin,
  PhoneCall,
  Send,
  Utensils,
} from 'lucide-react';
import { PortalShell } from '../components/PortalShell';
import { useSystem } from '../context/SystemContext';
import {
  SAMPLE_EMERGENCY_FACILITIES,
  getUpazilasForDistrict,
  toBnDigits,
} from '../data/demoFloodData';
import { apiRequest } from '../lib/api';
import type { EmergencyHelpRequest, EmergencyHelpType } from '../types';

const EMERGENCY_CARDS: Array<{
  type: EmergencyHelpType;
  desc: string;
  gradient: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    type: 'চিকিৎসা সহায়তা',
    desc: 'ওরস্যালাইন, জ্বর/ডায়রিয়ার ওষুধ ও প্রাথমিক চিকিৎসা দলের সহায়তা।',
    gradient: 'from-[#EF5350] to-[#FF914D]',
    icon: Ambulance,
  },
  {
    type: 'আশ্রয়কেন্দ্র',
    desc: 'পানিবন্দী পরিবার, শিশু ও বয়স্কদের নিরাপদ আশ্রয়কেন্দ্রে স্থানান্তর।',
    gradient: 'from-[#087EBD] to-[#21A9E8]',
    icon: Home,
  },
  {
    type: 'খাদ্য সহায়তা',
    desc: 'শুকনো খাবার, চাল-ডাল, চিড়া, গুড় ও জরুরি খাদ্য প্যাকেট অনুরোধ।',
    gradient: 'from-[#FF914D] to-[#FFC857]',
    icon: Utensils,
  },
  {
    type: 'বিশুদ্ধ পানি',
    desc: 'পানীয় জলের জার, পানি বিশুদ্ধকরণ ট্যাবলেট ও নলকূপ সহায়তা।',
    gradient: 'from-[#16B8A6] to-[#21A9E8]',
    icon: Droplets,
  },
  {
    type: 'উদ্ধার সহায়তা',
    desc: 'নৌকা বা ভেলা দিয়ে পানিবন্দী মানুষকে নিরাপদ স্থানে উদ্ধার।',
    gradient: 'from-[#8067E8] to-[#087EBD]',
    icon: LifeBuoy,
  },
  {
    type: 'জরুরি যোগাযোগ',
    desc: 'জাতীয় হেল্পলাইন ৯৯৯, ১০৯০ ও উপজেলা দুর্যোগ কন্ট্রোল রুম।',
    gradient: 'from-[#102A43] to-[#087EBD]',
    icon: PhoneCall,
  },
];

export function EmergencyCenterPage() {
  const { districts } = useSystem();
  const formRef = useRef<HTMLDivElement | null>(null);
  const [requests, setRequests] = useState<EmergencyHelpRequest[]>([]);

  const [requesterName, setRequesterName] = useState('');
  const [phone, setPhone] = useState('');
  const [districtId, setDistrictId] = useState('sunamganj');
  const [upazila, setUpazila] = useState('তাহিরপুর');
  const [locationDescription, setLocationDescription] = useState('');
  const [emergencyType, setEmergencyType] =
    useState<EmergencyHelpType>('উদ্ধার সহায়তা');
  const [peopleCount, setPeopleCount] = useState<number>(4);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [createdRequest, setCreatedRequest] = useState<EmergencyHelpRequest | null>(
    null
  );

  const loadRequests = async () => {
    try {
      const res = await apiRequest<{ requests: EmergencyHelpRequest[] }>(
        '/api/emergency/requests'
      );
      setRequests(res.requests);
    } catch {
      // ignore transient error
    }
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const selectedDistrict = districts.find((d) => d.id === districtId);
  const upazilas = useMemo(
    () => getUpazilasForDistrict(districtId, selectedDistrict?.nameBn),
    [districtId, selectedDistrict]
  );

  useEffect(() => {
    if (upazilas.length > 0 && !upazilas.includes(upazila)) {
      setUpazila(upazilas[0]);
    }
  }, [upazilas, upazila]);

  const handleCardSelect = (type: EmergencyHelpType) => {
    setEmergencyType(type);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setCreatedRequest(null);
    if (!phone.trim() || !locationDescription.trim()) {
      setErrorMsg('অনুগ্রহ করে মোবাইল নম্বর এবং এলাকার সঠিক ঠিকানা লিখুন।');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<{ request: EmergencyHelpRequest }>(
        '/api/emergency/requests',
        {
          method: 'POST',
          body: JSON.stringify({
            requesterName,
            phone,
            districtId,
            upazila,
            locationDescription,
            emergencyType,
            peopleCount,
            description,
          }),
        }
      );
      setCreatedRequest(res.request);
      setLocationDescription('');
      setDescription('');
      await loadRequests();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'অনুরোধ পাঠানো যায়নি, আবার চেষ্টা করুন।'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PortalShell
      pageTitle="জরুরি সহায়তা কেন্দ্র"
      pageSubtitle="পানিবন্দী ও দুর্যোগকবলিত নাগরিকদের জন্য দ্রুত জরুরি সহায়তা অনুরোধ, নমুনা আশ্রয়কেন্দ্র এবং সরকারি হেল্পলাইন নির্দেশিকা"
      accentGradient="from-[#EF5350] via-[#FF914D] to-[#102A43]"
      pageContext="emergency"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Real-World Emergency Caution Banner */}
        <div className="bg-red-50 border border-[#EF5350]/40 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-[#EF5350] shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-[#102A43] leading-relaxed">
              <div className="font-bold text-[#EF5350]">
                বাস্তব জরুরি অবস্থায় সরাসরি সরকারি নম্বরে যোগাযোগ করুন
              </div>
              <p className="mt-0.5">
                এই পাতার অনুরোধ ফর্ম ও আশ্রয়কেন্দ্র তালিকা প্রদর্শনের জন্য <strong>ডেমো ডেটা</strong>। প্রকৃত জীবনহানি বা জরুরি উদ্ধারে অবিলম্বে জাতীয় জরুরি সেবা <strong>৯৯৯</strong> অথবা দুর্যোগ বার্তা <strong>১০৯০</strong> নম্বরে কল করুন।
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href="tel:999"
              className="px-4 py-2.5 rounded-xl bg-[#EF5350] text-white text-xs font-bold hover:bg-[#D84340] whitespace-nowrap"
            >
              কল করুন: ৯৯৯
            </a>
            <a
              href="tel:1090"
              className="px-4 py-2.5 rounded-xl bg-[#102A43] text-white text-xs font-bold hover:bg-[#1D3E5E] whitespace-nowrap"
            >
              দুর্যোগ তথ্য: ১০৯০
            </a>
          </div>
        </div>

        {/* 6 Large Colourful Emergency Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {EMERGENCY_CARDS.map((card) => {
            const Icon = card.icon;
            const selected = emergencyType === card.type;
            return (
              <button
                key={card.type}
                type="button"
                onClick={() => handleCardSelect(card.type)}
                className={`text-left rounded-2xl bg-gradient-to-br ${card.gradient} text-white p-5 shadow-md hover:-translate-y-0.5 transition-all ${
                  selected ? 'ring-4 ring-[#102A43]/30' : ''
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center">
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <span className="text-[11px] font-bold bg-white/20 px-2.5 py-1 rounded-lg">
                    নির্বাচন করুন
                  </span>
                </div>
                <h2 className="text-lg font-bold">{card.type}</h2>
                <p className="text-xs text-white/90 mt-1.5 leading-relaxed">{card.desc}</p>
              </button>
            );
          })}
        </div>

        {/* Main Split: Request Form + Live Queue & Sample Facilities */}
        <div ref={formRef} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Emergency Request Form */}
          <section className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs">
            <h2 className="text-xl font-bold text-[#102A43] mb-1">
              জরুরি সহায়তা অনুরোধ পাঠান (ডেমো)
            </h2>
            <p className="text-xs text-slate-500 mb-5">
              সাহায্যের ধরন: <strong className="text-[#EF5350]">{emergencyType}</strong>
            </p>

            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs sm:text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#102A43] mb-1">
                    আপনার নাম
                  </label>
                  <input
                    type="text"
                    value={requesterName}
                    onChange={(e) => setRequesterName(e.target.value)}
                    placeholder="যেমন: মো. করিম"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102A43] mb-1">
                    মোবাইল নম্বর *
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="০১৭XXXXXXXX"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#102A43] mb-1">জেলা</label>
                  <select
                    value={districtId}
                    onChange={(e) => setDistrictId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#F4F8FC] border border-slate-200 text-xs"
                  >
                    {districts.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.nameBn}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102A43] mb-1">উপজেলা</label>
                  <select
                    value={upazila}
                    onChange={(e) => setUpazila(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#F4F8FC] border border-slate-200 text-xs"
                  >
                    {upazilas.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#102A43] mb-1">
                    সহায়তার ধরন
                  </label>
                  <select
                    value={emergencyType}
                    onChange={(e) => setEmergencyType(e.target.value as EmergencyHelpType)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#F4F8FC] border border-slate-200 text-xs"
                  >
                    {EMERGENCY_CARDS.map((c) => (
                      <option key={c.type} value={c.type}>
                        {c.type}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102A43] mb-1">
                    কতজন মানুষ আটকে আছেন / সহায়তা লাগবে
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={peopleCount}
                    onChange={(e) => setPeopleCount(Number(e.target.value) || 1)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#102A43] mb-1">
                  সঠিক অবস্থান / বাড়ি বা রাস্তার বিবরণ *
                </label>
                <input
                  type="text"
                  value={locationDescription}
                  onChange={(e) => setLocationDescription(e.target.value)}
                  placeholder="যেমন: ৩নং ওয়ার্ড, নদীর ঘাট সংলগ্ন পশ্চিম পাড়া"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#102A43] mb-1">
                  পরিস্থিতির সংক্ষিপ্ত বিবরণ
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="বয়স্ক বা শিশু আছে কি না, পানি কতটুকু উঠেছে বা কী জরুরি তা লিখুন..."
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              {errorMsg && (
                <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                  {errorMsg}
                </div>
              )}

              {createdRequest && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#32B768]" />
                    জরুরি অনুরোধ নথিভুক্ত হয়েছে (ডেমো)!
                  </div>
                  <div>
                    রেফারেন্স নম্বর: <strong className="font-mono">{createdRequest.id}</strong> · অবস্থা:{' '}
                    <strong>{createdRequest.status}</strong>
                  </div>
                  <div className="text-[11px] text-emerald-800">
                    দ্রষ্টব্য: এটি ডেমো সিস্টেমে সংরক্ষিত হয়েছে; বাস্তব উদ্ধারে ৯৯৯-এ কল করুন।
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#EF5350] to-[#FF914D] text-white font-bold text-xs sm:text-sm hover:opacity-95 inline-flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'পাঠানো হচ্ছে...' : 'জরুরি সহায়তা অনুরোধ পাঠান'}</span>
              </button>
            </form>
          </section>

          {/* Right: Illustrative Facilities & Recent Requests */}
          <div className="lg:col-span-6 space-y-5">
            {/* Illustrative Facilities Directory */}
            <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#102A43]">
                  নমুনা আশ্রয়কেন্দ্র, চিকিৎসা ও স্বেচ্ছাসেবক দল
                </h3>
                <span className="text-[11px] text-slate-500">ডেমো তালিকা</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {SAMPLE_EMERGENCY_FACILITIES.map((fac) => (
                  <div
                    key={fac.name}
                    className="p-3.5 rounded-xl bg-[#F4F8FC] border border-slate-200/80 text-xs space-y-1"
                  >
                    <div className="font-bold text-[#087EBD]">{fac.type}</div>
                    <div className="font-bold text-[#102A43]">{fac.name}</div>
                    <div className="text-slate-600">জেলা: {fac.district}</div>
                    <div className="text-slate-600">{fac.capacity}</div>
                    <div className="font-semibold text-[#32B768]">{fac.status}</div>
                  </div>
                ))}
              </div>
            </section>

            {/* Recent Emergency Requests */}
            <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#102A43]">
                  সাম্প্রতিক জরুরি অনুরোধ (মাস্ককৃত ডেমো তালিকা)
                </h3>
                <span className="text-xs font-semibold text-[#087EBD]">
                  মোট {toBnDigits(requests.length)}টি
                </span>
              </div>
              <div className="space-y-2.5 max-h-80 overflow-y-auto">
                {requests.map((req) => {
                  const distName =
                    districts.find((d) => d.id === req.districtId)?.nameBn ??
                    req.districtId;
                  return (
                    <div
                      key={req.id}
                      className="p-3.5 rounded-xl bg-[#FAFCFF] border border-slate-200 text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-[#EF5350]">
                          {req.id} · {req.emergencyType}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 font-semibold">
                          {req.status}
                        </span>
                      </div>
                      <div className="font-semibold text-[#102A43] inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#087EBD]" />
                        {distName}, {req.upazila} — {req.locationDescription}
                      </div>
                      <p className="text-slate-600">{req.description}</p>
                      <div className="text-[11px] text-slate-500">
                        আবেদনকারী: {req.requesterName} · সদস্য: {toBnDigits(req.peopleCount)} জন · যোগাযোগ: {req.phone}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
