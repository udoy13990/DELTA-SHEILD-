import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  HeartHandshake,
  Home,
  LogIn,
  LogOut,
  Menu,
  PhoneCall,
  Sprout,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DeltaAiAssistant } from './DeltaAiAssistant';

interface PortalShellProps {
  children: React.ReactNode;
  pageTitle?: string;
  pageSubtitle?: string;
  accentGradient?: string;
  pageContext?: string;
  hideHeroBanner?: boolean;
  transparentHeader?: boolean;
}

type FooterInfoKey = 'about' | 'contact' | 'privacy' | 'disclaimer' | null;

export function PortalShell({
  children,
  pageTitle,
  pageSubtitle,
  accentGradient = 'from-[#102A43] via-[#087EBD] to-[#16B8A6]',
  pageContext = 'general',
  hideHeroBanner = false,
}: PortalShellProps) {
  const location = useLocation();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [footerModal, setFooterModal] = useState<FooterInfoKey>(null);

  const threePages = [
    {
      to: '/',
      label: 'হোম ও লাইভ ম্যাপ',
      matchPaths: ['/', '/map', '/dashboard/flood-intelligence', '/alerts', '/dashboard/ai-intelligence', '/dashboard/historical-events'],
      icon: Home,
    },
    {
      to: '/farmer',
      label: 'কৃষক ও ত্রাণ সহায়তা',
      matchPaths: ['/farmer', '/dashboard/claims'],
      icon: Sprout,
    },
    {
      to: '/relief',
      label: 'জরুরি ও অনুদান কেন্দ্র',
      matchPaths: ['/relief', '/emergency', '/donate', '/dashboard/relief-transparency', '/community-reports', '/reports', '/volunteers', '/preparedness', '/admin', '/dashboard/reports'],
      icon: HeartHandshake,
    },
  ];

  const isRouteActive = (matchPaths: string[]) =>
    matchPaths.includes(location.pathname);

  const footerModalContent: Record<
    Exclude<FooterInfoKey, null>,
    { title: string; body: string[] }
  > = {
    about: {
      title: 'ডেল্টাশিল্ড (DeltaShield) সম্পর্কে',
      body: [
        'ডেল্টাশিল্ড একটি বাংলাদেশ-কেন্দ্রিক AI-চালিত বন্যার পূর্বাভাস, ৬৪ জেলা লাইভ পর্যবেক্ষণ, কৃষক ত্রাণ সহায়তা এবং স্বচ্ছ অনুদান সমন্বয় প্ল্যাটফর্ম।',
        'আমাদের লক্ষ্য: আগাম সতর্কতা, নিরাপদ বাংলাদেশ।',
      ],
    },
    contact: {
      title: 'যোগাযোগ ও জরুরি হেল্পলাইন',
      body: [
        'জাতীয় জরুরি সেবা: ৯৯৯ (সপ্তাহে ৭ দিন ২৪ ঘণ্টা)',
        'দুর্যোগের আগাম বার্তা আইভিআর: ১০৯০',
        'কৃষি কল সেন্টার (সরকারি): ১৬১২৩',
      ],
    },
    privacy: {
      title: 'গোপনীয়তা নীতি (Privacy Policy)',
      body: [
        'নাগরিক রিপোর্ট, কৃষক আবেদন ও জরুরি অনুরোধে প্রদত্ত মোবাইল নম্বর সর্বসাধারণের তালিকায় আংশিক গোপন (মাস্ক) করে দেখানো হয়।',
        'ব্যক্তিগত তথ্য কেবল দুর্যোগ ও ত্রাণ সমন্বয় প্রদর্শনের কাজে ব্যবহৃত হয়।',
      ],
    },
    disclaimer: {
      title: 'তথ্যের উৎস ও দায়মুক্তি (Disclaimer)',
      body: [
        'এই প্ল্যাটফর্মে ৬৪ জেলার লাইভ আবহাওয়া, নদীর প্রবাহ ও স্যাটেলাইট দৃশ্য বিনামূল্যের উন্মুক্ত উৎস (Open-Meteo, Copernicus GloFAS, Microsoft Planetary Computer STAC, Element84, NASA EONET) থেকে নেওয়া হয়।',
        'ত্রাণ হিসাব, আশ্রয়কেন্দ্র তালিকা ও কিছু পূর্বাভাস সূচক সহায়ক ডেমো নির্দেশিকা হিসেবে প্রদর্শিত। বাস্তব দুর্যোগে সরকারি নির্দেশনা (BWDB/FFWC) ও ৯৯৯/১০৯০ অনুসরণ করুন।',
      ],
    },
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F8FC] text-[#102A43] pb-16 lg:pb-0">
      {/* Top Sticky 3-Page Navigation Bar with Prominent Left Brand Name & Slogan */}
      <header className="sticky top-0 z-[800] bg-white/95 backdrop-blur-md border-b border-slate-200/90 text-[#102A43] shadow-xs">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 min-h-[72px] py-2 flex items-center justify-between gap-4">
          {/* Top-Left Prominent DeltaShield Logo, Name & Slogan */}
          <Link to="/" className="flex items-center gap-3 shrink-0 group">
            <img
              src="/assets/aistudio/fa9327dc-733b-405b-8adb-f9d4834ea52b_0d35b342.png"
              alt="DeltaShield Logo"
              referrerPolicy="no-referrer"
              className="h-11 sm:h-13 w-auto object-contain mix-blend-multiply shrink-0 transition-transform group-hover:scale-105"
            />
            <div className="leading-tight">
              <div className="flex items-baseline gap-2">
                <span className="font-extrabold text-lg sm:text-2xl tracking-tight text-[#102A43] whitespace-nowrap">
                  ডেল্টাশিল্ড
                </span>
                <span className="hidden sm:inline text-xs sm:text-sm font-bold text-[#087EBD] tracking-wide whitespace-nowrap">
                  DeltaShield
                </span>
              </div>
              <div className="text-xs sm:text-sm font-bold text-[#087EBD] mt-0.5 whitespace-nowrap">
                আগাম সতর্কতা, নিরাপদ বাংলাদেশ · Predict. Protect. Recover.
              </div>
            </div>
          </Link>

          {/* Desktop 3-Page Navigation */}
          <nav className="hidden lg:flex items-center gap-2">
            {threePages.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(item.matchPaths);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-gradient-to-r from-[#087EBD] to-[#16B8A6] text-white shadow-md shadow-[#087EBD]/20'
                      : 'text-[#102A43] hover:bg-[#E6F4FC] hover:text-[#087EBD]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Action: Emergency CTA + Optional Auth */}
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/relief?tab=emergency"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#EF5350] hover:bg-[#DC2626] text-white text-xs font-bold shadow-sm transition-colors whitespace-nowrap shrink-0"
            >
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">জরুরি সহায়তা</span>
              <span className="sm:hidden">জরুরি</span>
            </Link>

            {user ? (
              <div className="hidden sm:flex items-center gap-1.5 pl-2 border-l border-slate-200">
                <Link
                  to={user.role === 'admin' ? '/relief?tab=admin' : '/farmer'}
                  className="text-xs font-semibold px-2.5 py-2 rounded-xl bg-slate-100 text-[#102A43] hover:bg-slate-200 whitespace-nowrap"
                >
                  {user.name}
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  title="লগআউট"
                  className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold border border-slate-200 text-[#102A43] bg-white hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>লগইন</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label="মেনু খুলুন"
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-[#102A43] hover:bg-slate-100"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileOpen && (
          <div className="lg:hidden bg-white text-[#102A43] border-t border-slate-200 px-4 py-3 space-y-1.5 shadow-lg">
            {threePages.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(item.matchPaths);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-bold ${
                    active ? 'bg-[#E6F4FC] text-[#087EBD]' : 'text-[#102A43] hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            <div className="pt-2 border-t border-slate-200">
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                  }}
                  className="w-full py-2.5 rounded-xl bg-slate-100 text-xs font-semibold text-[#102A43]"
                >
                  লগআউট ({user.name})
                </button>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="block w-full text-center py-2.5 rounded-xl bg-[#102A43] text-white text-xs font-semibold"
                >
                  লগইন / ভূমিকা নির্বাচন
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Honest Data Transparency Strip */}
      {!hideHeroBanner && (
        <div className="bg-[#EEF7FD] border-b border-[#087EBD]/20 text-[#102A43] text-[11px] sm:text-xs py-1.5 px-4 text-center">
          লাইভ অনলাইন ডেটা (Open-Meteo, GloFAS ও Sentinel স্যাটেলাইট) ও সহায়ক ডেমো নির্দেশিকা · জরুরি প্রয়োজনে ৯৯৯ বা ১০৯০ নম্বরে কল করুন
        </div>
      )}

      {/* Optional Colourful Page Header */}
      {pageTitle && !hideHeroBanner && (
        <section className={`bg-gradient-to-r ${accentGradient} text-white py-7 px-4 sm:px-6`}>
          <div className="max-w-[1440px] mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{pageTitle}</h1>
              {pageSubtitle && (
                <p className="text-sm text-white/95 mt-1.5 max-w-3xl leading-relaxed">
                  {pageSubtitle}
                </p>
              )}
            </div>
            <div className="text-xs font-semibold text-white/90 shrink-0">
              বাংলাদেশ ৬৪ জেলা কভারেজ · লাইভ + ডেমো সমন্বয়
            </div>
          </div>
        </section>
      )}

      {/* Page Body */}
      <main className="flex-1 w-full">{children}</main>

      {/* Authoritative Bangla Footer */}
      <footer className="bg-[#102A43] text-slate-200 border-t border-white/10 mt-12">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-8 border-b border-white/10">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <div className="bg-white rounded-xl px-2.5 py-1.5 shadow-sm inline-flex items-center">
                  <img
                    src="/assets/aistudio/fa9327dc-733b-405b-8adb-f9d4834ea52b_0d35b342.png"
                    alt="DeltaShield Logo"
                    referrerPolicy="no-referrer"
                    className="h-9 w-auto object-contain"
                  />
                </div>
                <div>
                  <div className="font-bold text-base text-white">ডেল্টাশিল্ড (DeltaShield)</div>
                  <div className="text-xs text-[#FFC857] font-semibold">
                    আগাম সতর্কতা, নিরাপদ বাংলাদেশ · Predict. Protect. Recover.
                  </div>
                </div>
              </div>
              <p className="text-xs text-sky-200/90 leading-relaxed">
                বাংলাদেশের ৬৪ জেলার নাগরিক ও কৃষকদের জন্য রিয়েল-টাইম আবহাওয়া, নদীর পানি, স্যাটেলাইট পর্যবেক্ষণ, কৃষি ত্রাণ হিসাব ও জরুরি সমন্বয় প্ল্যাটফর্ম।
              </p>
            </div>

            <div>
              <h3 className="text-sm font-bold text-white mb-3">৩টি মূল পাতা ও সেবাসমূহ</h3>
              <div className="grid grid-cols-1 gap-2 text-xs text-slate-300">
                <Link to="/" className="hover:text-[#21A9E8]">
                  ১. হোম, গুগল আর্থ ম্যাপ ও ৬৪ জেলার লাইভ ডেটা
                </Link>
                <Link to="/farmer" className="hover:text-[#21A9E8]">
                  ২. কৃষক পোর্টাল — জমি অনুযায়ী ত্রাণ ও টাকা হিসাব, AI ও আবেদন
                </Link>
                <Link to="/relief?tab=emergency" className="hover:text-[#21A9E8]">
                  ৩. জরুরি সহায়তা, আশ্রয়কেন্দ্র, অনুদান ও স্বেচ্ছাসেবক কেন্দ্র
                </Link>
                <Link to="/relief?tab=donate" className="hover:text-[#21A9E8]">
                  স্বচ্ছ অনুদান ও ত্রাণ বিতরণ ট্র্যাকার
                </Link>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-white mb-3">তথ্য ও দায়মুক্তি</h3>
              <div className="flex flex-wrap gap-3 text-xs text-sky-200 mb-3">
                <button type="button" onClick={() => setFooterModal('about')} className="hover:underline">
                  আমাদের সম্পর্কে
                </button>
                <span>·</span>
                <button type="button" onClick={() => setFooterModal('contact')} className="hover:underline">
                  যোগাযোগ
                </button>
                <span>·</span>
                <button type="button" onClick={() => setFooterModal('privacy')} className="hover:underline">
                  গোপনীয়তা নীতি
                </button>
                <span>·</span>
                <button type="button" onClick={() => setFooterModal('disclaimer')} className="hover:underline">
                  তথ্যের উৎস ও দায়মুক্তি
                </button>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-[11px] text-slate-300 flex items-start gap-2">
                <PhoneCall className="w-4 h-4 text-[#FFC857] shrink-0 mt-0.5" />
                <span>
                  সরকারি জরুরি সেবা: <strong>৯৯৯</strong> · দুর্যোগ বার্তা: <strong>১০৯০</strong> · কৃষি হেল্পলাইন: <strong>১৬১২৩</strong>
                </span>
              </div>
            </div>
          </div>
          <div className="pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-400">
            <span>ডেল্টাশিল্ড বাংলাদেশ · আগাম সতর্কতা, নিরাপদ বাংলাদেশ।</span>
            <span>উন্মুক্ত অনলাইন স্যাটেলাইট ও আবহাওয়া ডেটা + সহায়ক ডেমো নির্দেশিকা</span>
          </div>
        </div>
      </footer>

      {/* Compact Mobile Bottom Navigation Bar (3 Core Pages) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-[850] bg-white border-t border-slate-200 px-2 py-1.5 flex items-center justify-around shadow-lg">
        {threePages.map((item) => {
          const Icon = item.icon;
          const active = isRouteActive(item.matchPaths);
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl text-[11px] font-bold ${
                active ? 'text-[#087EBD] bg-[#E6F4FC]' : 'text-slate-600'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-[100px]">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer Info Modal */}
      {footerModal && (
        <div className="fixed inset-0 z-[1100] bg-[#102A43]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-[#102A43]">
                {footerModalContent[footerModal].title}
              </h3>
              <button
                type="button"
                onClick={() => setFooterModal(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
              {footerModalContent[footerModal].body.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>
            <div className="mt-5 text-right">
              <button
                type="button"
                onClick={() => setFooterModal(null)}
                className="px-4 py-2 rounded-xl bg-[#087EBD] text-white text-xs font-semibold hover:bg-[#06699E]"
              >
                বুঝেছি
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Animated Delta AI Mascot */}
      <DeltaAiAssistant pageContext={pageContext} />
    </div>
  );
}
