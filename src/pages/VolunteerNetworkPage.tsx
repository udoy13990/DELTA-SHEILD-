import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  MapPin,
  Phone,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { PortalShell } from '../components/PortalShell';
import { useSystem } from '../context/SystemContext';
import { getUpazilasForDistrict, toBnDigits } from '../data/demoFloodData';
import { apiRequest } from '../lib/api';
import type { VolunteerProfile } from '../types';

const SKILL_OPTIONS = [
  'নৌকা উদ্ধার সমন্বয়',
  'প্রাথমিক চিকিৎসা',
  'ত্রাণ প্যাকেজিং ও বিতরণ',
  'বিশুদ্ধ পানি বিতরণ',
  'কৃষি ও বীজতলা সহায়তা',
  'আশ্রয়কেন্দ্র ব্যবস্থাপনা',
];

export function VolunteerNetworkPage() {
  const { districts } = useSystem();
  const [volunteers, setVolunteers] = useState<VolunteerProfile[]>([]);
  const [loading, setLoading] = useState(true);

  const [nameBn, setNameBn] = useState('');
  const [phone, setPhone] = useState('');
  const [districtId, setDistrictId] = useState('sylhet');
  const [upazila, setUpazila] = useState('সিলেট সদর');
  const [preferredCategory, setPreferredCategory] = useState('উদ্ধার ও ত্রাণ সহায়তা');
  const [selectedSkills, setSelectedSkills] = useState<string[]>(['ত্রাণ প্যাকেজিং ও বিতরণ']);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadVolunteers = async () => {
    try {
      const res = await apiRequest<{ volunteers: VolunteerProfile[] }>('/api/volunteers');
      setVolunteers(res.volunteers);
    } catch {
      // keep existing
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVolunteers();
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

  const toggleSkill = (skill: string) => {
    setSelectedSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    if (!nameBn.trim() || !phone.trim()) {
      setErrorMsg('অনুগ্রহ করে আপনার নাম ও মোবাইল নম্বর দিন।');
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest('/api/volunteers', {
        method: 'POST',
        body: JSON.stringify({
          nameBn,
          phone,
          districtId,
          upazila,
          skills: selectedSkills,
          preferredCategory,
        }),
      });
      setSuccessMsg('আপনি সফলভাবে ডেল্টাশিল্ড স্বেচ্ছাসেবক নেটওয়ার্কে নিবন্ধিত হয়েছেন (ডেমো)! আপনার নম্বর নিরাপত্তা স্বার্থে আংশিক গোপন রাখা হয়েছে।');
      setNameBn('');
      setPhone('');
      await loadVolunteers();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'নিবন্ধন সম্পন্ন করা যায়নি।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PortalShell
      pageTitle="স্বেচ্ছাসেবক নেটওয়ার্ক"
      pageSubtitle="বাংলাদেশের প্রতিটি জেলায় দুর্যোগ প্রস্তুতি, উদ্ধার ও ত্রাণ সমন্বয়ে স্বেচ্ছাসেবক হিসেবে যুক্ত হোন"
      accentGradient="from-[#8067E8] via-[#21A9E8] to-[#16B8A6]"
      pageContext="volunteers"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Registration Form */}
        <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs h-fit">
          <div className="flex items-center gap-2.5 pb-4 mb-4 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-[#8067E8]/15 text-[#8067E8] flex items-center justify-center">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#102A43]">স্বেচ্ছাসেবক নিবন্ধন ফর্ম</h2>
              <p className="text-xs text-slate-500">আপনার জেলার জরুরি সাড়াদান দলে নাম যুক্ত করুন</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5 text-xs sm:text-sm">
            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">পূর্ণ নাম *</label>
              <input
                type="text"
                value={nameBn}
                onChange={(e) => setNameBn(e.target.value)}
                placeholder="যেমন: রাশেদুল ইসলাম"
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

            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                পছন্দের কাজের ক্ষেত্র
              </label>
              <select
                value={preferredCategory}
                onChange={(e) => setPreferredCategory(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#F4F8FC] border border-slate-200 text-xs"
              >
                <option value="উদ্ধার ও ত্রাণ সহায়তা">উদ্ধার ও ত্রাণ সহায়তা</option>
                <option value="চিকিৎসা ও বিশুদ্ধ পানি">চিকিৎসা ও বিশুদ্ধ পানি</option>
                <option value="কৃষি পুনর্বাসন">কৃষি পুনর্বাসন</option>
                <option value="খাদ্য ও আশ্রয়কেন্দ্র">খাদ্য ও আশ্রয়কেন্দ্র</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                দক্ষতা বা অভিজ্ঞতা (একাধিক বাছাই করুন)
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {SKILL_OPTIONS.map((sk) => {
                  const active = selectedSkills.includes(sk);
                  return (
                    <button
                      key={sk}
                      type="button"
                      onClick={() => toggleSkill(sk)}
                      className={`px-2.5 py-2 rounded-xl text-[11px] font-semibold border text-left transition-colors ${
                        active
                          ? 'bg-[#8067E8] text-white border-[#8067E8]'
                          : 'bg-[#F4F8FC] text-[#102A43] border-slate-200'
                      }`}
                    >
                      {sk}
                    </button>
                  );
                })}
              </div>
            </div>

            {errorMsg && (
              <div className="p-2.5 rounded-xl bg-red-50 text-red-700 text-xs">{errorMsg}</div>
            )}
            {successMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#32B768] shrink-0 mt-0.5" />
                <span>{successMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#8067E8] to-[#087EBD] text-white font-bold text-xs sm:text-sm hover:opacity-95"
            >
              {submitting ? 'নিবন্ধন হচ্ছে...' : 'স্বেচ্ছাসেবক হিসেবে যোগ দিন'}
            </button>
          </form>
        </section>

        {/* Active Volunteer Directory */}
        <section className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between">
            <div className="inline-flex items-center gap-2 font-bold text-sm text-[#102A43]">
              <Users className="w-4.5 h-4.5 text-[#087EBD]" />
              <span>নিবন্ধিত স্বেচ্ছাসেবক তালিকা ({toBnDigits(volunteers.length)} জন)</span>
            </div>
            <span className="text-[11px] text-slate-500">ডেমো প্রোফাইল তালিকা</span>
          </div>

          {loading ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              স্বেচ্ছাসেবক তালিকা লোড হচ্ছে...
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {volunteers.map((v) => {
                const distName =
                  districts.find((d) => d.id === v.districtId)?.nameBn ?? v.districtId;
                return (
                  <article
                    key={v.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold text-[#102A43]">{v.nameBn}</h3>
                        <div className="text-xs text-[#087EBD] font-semibold mt-0.5">
                          {v.preferredCategory}
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                          v.availability === 'সক্রিয়'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-sky-100 text-[#087EBD]'
                        }`}
                      >
                        {v.availability}
                      </span>
                    </div>

                    <div className="text-xs text-slate-600 space-y-1">
                      <div className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#FF914D]" />
                        {distName} · {v.upazila}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-[#16B8A6]" />
                        <span>{v.phoneMasked}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {v.skills.map((s) => (
                        <span
                          key={s}
                          className="px-2 py-0.5 rounded-md bg-[#F4F8FC] border border-slate-200 text-[11px] text-[#102A43]"
                        >
                          {s}
                        </span>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#32B768]" />
                        অংশগ্রহণ: {toBnDigits(v.missionsCompleted)}টি মিশন (ডেমো)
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
