import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellRing,
  CheckCircle2,
  Mail,
  MapPin,
  MessageSquare,
  ShieldAlert,
} from 'lucide-react';
import { PortalShell } from '../components/PortalShell';
import { useSystem } from '../context/SystemContext';
import { apiRequest } from '../lib/api';
import type { FloodAlertItem } from '../types';

export function EarlyWarningPage() {
  const { districts } = useSystem();
  const [alerts, setAlerts] = useState<FloodAlertItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [severityFilter, setSeverityFilter] = useState<string>('all');

  const [subDistrictId, setSubDistrictId] = useState('sunamganj');
  const [smsDemoEnabled, setSmsDemoEnabled] = useState(true);
  const [emailDemoEnabled, setEmailDemoEnabled] = useState(false);
  const [phoneInput, setPhoneInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [browserPermission, setBrowserPermission] = useState<NotificationPermission | 'unsupported'>(
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  );
  const [subFeedback, setSubFeedback] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<{ alerts: FloodAlertItem[] }>('/api/alerts')
      .then((res) => setAlerts(res.alerts))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const severityStyles: Record<
    FloodAlertItem['severity'],
    { bg: string; badge: string; border: string }
  > = {
    critical: {
      bg: 'bg-red-50',
      badge: 'bg-[#EF5350] text-white',
      border: 'border-[#EF5350]/40',
    },
    high: {
      bg: 'bg-orange-50',
      badge: 'bg-[#FF914D] text-white',
      border: 'border-[#FF914D]/40',
    },
    moderate: {
      bg: 'bg-amber-50',
      badge: 'bg-[#FFC857] text-[#102A43]',
      border: 'border-[#FFC857]/60',
    },
    normal: {
      bg: 'bg-emerald-50',
      badge: 'bg-[#32B768] text-white',
      border: 'border-[#32B768]/40',
    },
  };

  const filteredAlerts =
    severityFilter === 'all'
      ? alerts
      : alerts.filter((a) => a.severity === severityFilter);

  const districtNameById = (id: string) =>
    districts.find((d) => d.id === id)?.nameBn ?? id;

  const handleBrowserNotifyOptIn = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setBrowserPermission('unsupported');
      setSubFeedback('আপনার ব্রাউজারে সরাসরি নোটিফিকেশন সুবিধা সমর্থিত নয়।');
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      setBrowserPermission(perm);
      if (perm === 'granted') {
        new Notification('ডেল্টাশিল্ড (ডেমো সতর্কতা)', {
          body: `${districtNameById(subDistrictId)} জেলার জন্য ব্রাউজার সতর্কতা চালু হয়েছে।`,
        });
        setSubFeedback('ব্রাউজার নোটিফিকেশন অনুমতি সফলভাবে চালু হয়েছে।');
      } else {
        setSubFeedback('ব্রাউজার নোটিফিকেশন অনুমতি প্রদান করা হয়নি।');
      }
    } catch {
      setSubFeedback('ব্রাউজার নোটিফিকেশন চালু করা যায়নি।');
    }
  };

  const handleSaveDemoSubscription = (e: React.FormEvent) => {
    e.preventDefault();
    const distName = districtNameById(subDistrictId);
    setSubFeedback(
      `${distName} জেলার জন্য ডেমো সতর্কতা সাবস্ক্রিপশন সংরক্ষিত হয়েছে (${
        smsDemoEnabled ? 'এসএমএস ডেমো সক্রিয়' : 'এসএমএস বন্ধ'
      }${emailDemoEnabled ? ', ইমেইল ডেমো সক্রিয়' : ''})। এটি কেবল প্রদর্শনের জন্য ডেমো মোড।`
    );
  };

  return (
    <PortalShell
      pageTitle="আগাম বন্যা সতর্কবার্তা"
      pageSubtitle="জেলাভিত্তিক ঝুঁকি সতর্কতা, করণীয় নির্দেশনা এবং ব্যক্তিগত সতর্কতা চালুকরণ কেন্দ্র"
      accentGradient="from-[#EF5350] via-[#FF914D] to-[#FFC857]"
      pageContext="alerts"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Active Alerts Feed */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'all', label: 'সকল সতর্কতা' },
                { id: 'critical', label: 'অতি উচ্চ ঝুঁকি' },
                { id: 'high', label: 'উচ্চ ঝুঁকি' },
                { id: 'moderate', label: 'সতর্ক থাকুন' },
                { id: 'normal', label: 'পরিস্থিতি স্বাভাবিক' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSeverityFilter(t.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                    severityFilter === t.id
                      ? 'bg-[#102A43] text-white'
                      : 'bg-[#F4F8FC] text-[#102A43] hover:bg-slate-100'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <span className="text-[11px] text-slate-500">
              ডেমো ডেটা — বাস্তব সময়ের সরকারি সতর্কতা নয়
            </span>
          </div>

          {loading ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              সতর্কবার্তা লোড হচ্ছে...
            </div>
          ) : (
            <div className="space-y-4">
              {filteredAlerts.map((alert) => {
                const st = severityStyles[alert.severity];
                return (
                  <article
                    key={alert.id}
                    className={`rounded-2xl border ${st.border} ${st.bg} p-5 shadow-xs space-y-3`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 mb-1">
                          <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${st.badge}`}>
                            {alert.severityLabelBn}
                          </span>
                          <span className="font-semibold text-[#102A43]">
                            {alert.categoryBn}
                          </span>
                          <span>·</span>
                          <span>{alert.timestampBn}</span>
                        </div>
                        <h2 className="text-lg font-bold text-[#102A43] inline-flex items-center gap-1.5">
                          <MapPin className="w-4 h-4 text-[#087EBD]" />
                          {districtNameById(alert.districtId)} ({alert.upazila})
                        </h2>
                      </div>
                      <span className="text-[11px] font-medium text-slate-600">
                        {alert.sourceLabelBn}
                      </span>
                    </div>

                    <p className="text-sm text-[#102A43] leading-relaxed">
                      {alert.explanationBn}
                    </p>

                    <div className="bg-white/85 rounded-xl p-3.5 border border-white space-y-1.5">
                      <div className="text-xs font-bold text-[#102A43]">করণীয় নির্দেশনা:</div>
                      <ul className="space-y-1">
                        {alert.recommendedActionsBn.map((act, idx) => (
                          <li key={idx} className="text-xs text-slate-700 flex items-start gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#32B768] shrink-0 mt-0.5" />
                            <span>{act}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Alert Subscription Center */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#FF914D]/15 text-[#FF914D] flex items-center justify-center">
                <BellRing className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#102A43]">সতর্কতা সাবস্ক্রিপশন</h3>
                <p className="text-[11px] text-slate-500">আপনার জেলার ডেমো সতর্কতা চালু করুন</p>
              </div>
            </div>

            <form onSubmit={handleSaveDemoSubscription} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-[#102A43] mb-1">
                  পছন্দের জেলা নির্বাচন করুন
                </label>
                <select
                  value={subDistrictId}
                  onChange={(e) => setSubDistrictId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F4F8FC] border border-slate-200 font-medium"
                >
                  {districts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.nameBn} ({d.divisionBn})
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex items-center justify-between p-3 rounded-xl bg-[#F4F8FC] border border-slate-200 cursor-pointer">
                <span className="inline-flex items-center gap-2 font-semibold text-[#102A43]">
                  <MessageSquare className="w-4 h-4 text-[#087EBD]" />
                  এসএমএস সতর্কতা (ডেমো সিমুলেশন)
                </span>
                <input
                  type="checkbox"
                  checked={smsDemoEnabled}
                  onChange={(e) => setSmsDemoEnabled(e.target.checked)}
                  className="accent-[#087EBD] w-4 h-4"
                />
              </label>

              {smsDemoEnabled && (
                <input
                  type="tel"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="মোবাইল নম্বর (যেমন: ০১৭XXXXXXXX)"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              )}

              <label className="flex items-center justify-between p-3 rounded-xl bg-[#F4F8FC] border border-slate-200 cursor-pointer">
                <span className="inline-flex items-center gap-2 font-semibold text-[#102A43]">
                  <Mail className="w-4 h-4 text-[#8067E8]" />
                  ইমেইল সতর্কতা (ডেমো সিমুলেশন)
                </span>
                <input
                  type="checkbox"
                  checked={emailDemoEnabled}
                  onChange={(e) => setEmailDemoEnabled(e.target.checked)}
                  className="accent-[#8067E8] w-4 h-4"
                />
              </label>

              {emailDemoEnabled && (
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="আপনার ইমেইল লিখুন"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              )}

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#087EBD] to-[#16B8A6] text-white font-bold text-xs hover:opacity-95"
              >
                ডেমো সতর্কতা সংরক্ষণ করুন
              </button>
            </form>

            <div className="pt-3 border-t border-slate-100 space-y-2">
              <div className="text-xs font-bold text-[#102A43] inline-flex items-center gap-1.5">
                <Bell className="w-3.5 h-3.5 text-[#087EBD]" />
                ব্রাউজার পুশ নোটিফিকেশন (বাস্তব ব্রাউজার অনুমতি)
              </div>
              <button
                type="button"
                onClick={handleBrowserNotifyOptIn}
                className="w-full py-2 rounded-xl border border-[#087EBD] text-[#087EBD] font-semibold text-xs hover:bg-[#E6F4FC]"
              >
                {browserPermission === 'granted'
                  ? 'ব্রাউজার নোটিফিকেশন চালু আছে (টেস্ট করুন)'
                  : 'ব্রাউজার নোটিফিকেশন চালু করুন'}
              </button>
            </div>

            {subFeedback && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 leading-relaxed">
                {subFeedback}
              </div>
            )}
          </div>

          <div className="p-4 rounded-2xl bg-[#102A43] text-white text-xs space-y-2">
            <div className="font-bold inline-flex items-center gap-1.5 text-[#FFC857]">
              <ShieldAlert className="w-4 h-4" />
              সরকারি জরুরি সতর্কতা
            </div>
            <p className="text-slate-200 leading-relaxed">
              প্রাকৃতিক দুর্যোগ ও নদ-নদীর সর্বশেষ সরকারি তথ্যের জন্য ১০৯০ নম্বরে ডায়াল করুন এবং জরুরি উদ্ধারের জন্য ৯৯৯ নম্বরে কল করুন।
            </p>
          </div>
        </aside>
      </div>
    </PortalShell>
  );
}
