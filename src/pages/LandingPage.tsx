import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  CloudRain,
  Compass,
  Droplets,
  HeartHandshake,
  MapPin,
  Mic,
  Mountain,
  Navigation,
  RefreshCw,
  Satellite,
  Search,
  ShieldAlert,
  Sprout,
  Thermometer,
  Users,
  Waves,
  Wind,
} from 'lucide-react';
import { BangladeshFloodMap } from '../components/BangladeshFloodMap';
import { ClimateShieldHub } from '../components/ClimateShieldHub';
import { PortalShell } from '../components/PortalShell';
import { useSystem } from '../context/SystemContext';
import { DIVISIONS } from '../data/bangladeshGeo';
import { getDistrictDetails64 } from '../data/districtProfiles64';
import {
  INITIAL_FLOOD_ALERTS,
  SUGGESTED_LOCATIONS,
  buildDemoRiskProfile,
  getUpazilasForDistrict,
  toBnDigits,
} from '../data/demoFloodData';
import type { LiveDistrictTelemetry } from '../types';

export function LandingPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    districts,
    selectedDistrictId,
    setSelectedDistrictId,
    liveTelemetry,
    refreshLiveTelemetry,
  } = useSystem();

  const [query, setQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [selectedUpazila, setSelectedUpazila] = useState<string>('');
  const [activeDistrictId, setActiveDistrictId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [mapFocusTrigger, setMapFocusTrigger] = useState(0);
  const [divisionFilter, setDivisionFilter] = useState<string>('all');
  const [directorySearch, setDirectorySearch] = useState('');
  const [sortBy, setSortBy] = useState<'rain' | 'discharge' | 'name'>('rain');
  const [refreshingLive, setRefreshingLive] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const mapSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const qDistrict = searchParams.get('district');
    if (qDistrict && districts.some((d) => d.id === qDistrict)) {
      setSelectedDistrictId(qDistrict);
      setActiveDistrictId(qDistrict);
      setMapFocusTrigger((n) => n + 1);
    }
  }, [searchParams, districts, setSelectedDistrictId]);

  const liveByDistrictId = useMemo(() => {
    const map = new Map<string, LiveDistrictTelemetry>();
    for (const item of liveTelemetry?.districtsLive ?? []) {
      map.set(item.districtId, item);
    }
    return map;
  }, [liveTelemetry]);

  const searchMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const matched: Array<{
      districtId: string;
      labelBn: string;
      subLabelBn: string;
      upazila?: string;
    }> = [];

    for (const d of districts) {
      if (
        d.nameBn.includes(q) ||
        d.nameEn.toLowerCase().includes(q) ||
        d.divisionBn.includes(q)
      ) {
        matched.push({
          districtId: d.id,
          labelBn: d.nameBn,
          subLabelBn: `${d.divisionBn} বিভাগ`,
        });
      }
      const upzList = getUpazilasForDistrict(d.id, d.nameBn);
      for (const upz of upzList) {
        if (upz.toLowerCase().includes(q)) {
          matched.push({
            districtId: d.id,
            labelBn: `${upz}, ${d.nameBn}`,
            subLabelBn: `উপজেলা · ${d.divisionBn} বিভাগ`,
            upazila: upz,
          });
        }
      }
    }
    return matched.slice(0, 10);
  }, [districts, query]);

  const activeDistrict = useMemo(
    () => (activeDistrictId ? districts.find((d) => d.id === activeDistrictId) ?? null : null),
    [districts, activeDistrictId]
  );

  const activeProfile = useMemo(
    () =>
      activeDistrict
        ? buildDemoRiskProfile(activeDistrict, selectedUpazila || undefined, '48h')
        : null,
    [activeDistrict, selectedUpazila]
  );

  const mapInspectorDistrict = useMemo(
    () =>
      districts.find((d) => d.id === (selectedDistrictId || 'sunamganj')) ??
      districts[0] ??
      null,
    [districts, selectedDistrictId]
  );

  const mapInspectorLive = mapInspectorDistrict
    ? liveByDistrictId.get(mapInspectorDistrict.id) ?? null
    : null;

  const mapInspectorDetails64 = mapInspectorDistrict
    ? getDistrictDetails64(mapInspectorDistrict.id, mapInspectorDistrict.nameBn)
    : null;

  const mapInspectorDemo = useMemo(
    () => (mapInspectorDistrict ? buildDemoRiskProfile(mapInspectorDistrict, undefined, '48h') : null),
    [mapInspectorDistrict]
  );

  const handleSelectLocation = (districtId: string, labelBn: string, upazila?: string) => {
    setQuery(labelBn);
    setActiveDistrictId(districtId);
    setSelectedDistrictId(districtId);
    setSelectedUpazila(upazila || '');
    setDropdownOpen(false);
    setStatusMessage(null);
    setMapFocusTrigger((n) => n + 1);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchMatches.length > 0) {
      const first = searchMatches[0];
      handleSelectLocation(first.districtId, first.labelBn, first.upazila);
      return;
    }
    const clean = query.trim();
    if (!clean) {
      setDropdownOpen(true);
      inputRef.current?.focus();
      return;
    }
    const fallback = districts.find((d) => d.id === 'sunamganj') ?? districts[0];
    if (fallback) {
      handleSelectLocation(fallback.id, fallback.nameBn);
      setStatusMessage(
        `"${clean}" নামে সরাসরি জেলা পাওয়া যায়নি; নমুনা হিসেবে ${fallback.nameBn} জেলার তথ্য দেখানো হচ্ছে।`
      );
    }
  };

  const handleUseGps = () => {
    setDropdownOpen(false);
    if (!navigator.geolocation) {
      const fallback = districts.find((d) => d.id === 'sylhet') ?? districts[0];
      if (fallback) {
        handleSelectLocation(fallback.id, fallback.nameBn);
        setStatusMessage('আপনার ব্রাউজারে লোকেশন সুবিধা নেই; সিলেট জেলার তথ্য দেখানো হচ্ছে।');
      }
      return;
    }

    setStatusMessage('আপনার অবস্থান শনাক্ত করা হচ্ছে...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        let closest = districts[0];
        let bestDist = Infinity;
        for (const d of districts) {
          const dist = Math.hypot(d.lat - latitude, d.lng - longitude);
          if (dist < bestDist) {
            bestDist = dist;
            closest = d;
          }
        }
        if (closest) {
          handleSelectLocation(closest.id, closest.nameBn);
          setStatusMessage(
            `জিপিএস অবস্থানের নিকটবর্তী জেলা হিসেবে ${closest.nameBn} নির্বাচন করা হয়েছে।`
          );
        }
      },
      () => {
        const fallback = districts.find((d) => d.id === 'dhaka') ?? districts[0];
        if (fallback) {
          handleSelectLocation(fallback.id, fallback.nameBn);
          setStatusMessage('অবস্থান অনুমতি না থাকায় ঢাকা জেলার তথ্য দেখানো হচ্ছে।');
        }
      },
      { timeout: 6000 }
    );
  };

  const handleVoiceSearch = () => {
    const SpeechRec =
      (
        window as unknown as {
          SpeechRecognition?: new () => unknown;
          webkitSpeechRecognition?: new () => unknown;
        }
      ).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown })
        .webkitSpeechRecognition;

    if (!SpeechRec) {
      setStatusMessage(
        'আপনার ব্রাউজারে বাংলা ভয়েস সার্চ সমর্থিত নয়; অনুগ্রহ করে জেলার নাম লিখুন বা নিচ থেকে বেছে নিন।'
      );
      setDropdownOpen(true);
      return;
    }

    try {
      const recognition = new SpeechRec() as {
        lang: string;
        onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      recognition.lang = 'bn-BD';
      setListening(true);
      setStatusMessage('কথা বলুন (যেমন: সিলেট বা সুনামগঞ্জ)...');
      recognition.onresult = (event) => {
        const spoken = event.results?.[0]?.[0]?.transcript ?? '';
        if (spoken) {
          setQuery(spoken);
          setDropdownOpen(true);
        }
      };
      recognition.onerror = () => {
        setStatusMessage('ভয়েস গ্রহণ করা যায়নি; অনুগ্রহ করে টাইপ করুন।');
      };
      recognition.onend = () => {
        setListening(false);
      };
      recognition.start();
    } catch {
      setListening(false);
    }
  };

  const handleRefreshLive = async () => {
    setRefreshingLive(true);
    await refreshLiveTelemetry(true);
    setRefreshingLive(false);
  };

  const filtered64Districts = useMemo(() => {
    const q = directorySearch.trim().toLowerCase();
    const list = districts.filter((d) => {
      if (divisionFilter !== 'all' && d.divisionId !== divisionFilter) return false;
      if (!q) return true;
      const details = getDistrictDetails64(d.id, d.nameBn);
      return (
        d.nameBn.includes(q) ||
        d.nameEn.toLowerCase().includes(q) ||
        details.riversBn.includes(q) ||
        details.upazilas.some((u) => u.includes(q))
      );
    });

    return [...list].sort((a, b) => {
      const liveA = liveByDistrictId.get(a.id);
      const liveB = liveByDistrictId.get(b.id);
      if (sortBy === 'rain') {
        return (liveB?.rain24hMm ?? 0) - (liveA?.rain24hMm ?? 0);
      }
      if (sortBy === 'discharge') {
        return (liveB?.currentDischargeM3s ?? 0) - (liveA?.currentDischargeM3s ?? 0);
      }
      return a.nameBn.localeCompare(b.nameBn, 'bn');
    });
  }, [districts, divisionFilter, directorySearch, sortBy, liveByDistrictId]);

  const topLiveRainDistrict = useMemo(() => {
    const arr = (liveTelemetry?.districtsLive ?? []).filter(row => row.rain24hMm !== null);
    if (arr.length === 0) return null;
    return [...arr].sort((a, b) => b.rain24hMm! - a.rain24hMm!)[0];
  }, [liveTelemetry]);

  const topLiveDischargeDistrict = useMemo(() => {
    const arr = (liveTelemetry?.districtsLive ?? []).filter(row => row.currentDischargeM3s !== null);
    if (arr.length === 0) return null;
    return [...arr].sort((a, b) => b.currentDischargeM3s! - a.currentDischargeM3s!)[0];
  }, [liveTelemetry]);

  const quickCards = [
    {
      action: () => mapSectionRef.current?.scrollIntoView({ behavior: 'smooth' }),
      emoji: '🛰️',
      title: '৬৪ জেলার লাইভ ম্যাপ',
      desc: 'রিয়েল-টাইম বৃষ্টি, তাপমাত্রা ও নদীর পানি দেখুন',
      gradient: 'from-[#087EBD] via-[#1395D9] to-[#21A9E8]',
    },
    {
      to: '/farmer',
      emoji: '🌾',
      title: 'কৃষকের ত্রাণ ও টাকা হিসাব',
      desc: 'জমির পরিমাণ অনুযায়ী টাকা, বীজ ও সার হিসাব করুন',
      gradient: 'from-[#15803D] via-[#32B768] to-[#16B8A6]',
    },
    {
      to: '/relief?tab=emergency',
      emoji: '🚨',
      title: 'জরুরি উদ্ধার ও আশ্রয়কেন্দ্র',
      desc: 'পানিবন্দী মানুষের দ্রুত সহায়তা ও হেল্পলাইন',
      gradient: 'from-[#DC2626] via-[#EF5350] to-[#FF914D]',
    },
    {
      to: '/relief?tab=donate',
      emoji: '❤️',
      title: 'অনুদান ও স্বেচ্ছাসেবক',
      desc: 'বন্যার্ত ও কৃষকদের পাশে স্বচ্ছ সহায়তা পৌঁছে দিন',
      gradient: 'from-[#6D28D9] via-[#8067E8] to-[#D946EF]',
    },
  ];

  const floatingParticles = [
    { left: '7%', top: '20%', delay: '0s', size: 'w-2.5 h-2.5' },
    { left: '16%', top: '64%', delay: '1.1s', size: 'w-3 h-3' },
    { left: '28%', top: '16%', delay: '0.6s', size: 'w-2 h-2' },
    { left: '48%', top: '76%', delay: '1.7s', size: 'w-2 h-2' },
    { left: '68%', top: '22%', delay: '1.4s', size: 'w-2.5 h-2.5' },
    { left: '82%', top: '56%', delay: '0.4s', size: 'w-3 h-3' },
    { left: '91%', top: '28%', delay: '2.0s', size: 'w-2 h-2' },
  ];

  const signalBadge = (signal?: 'Normal' | 'Elevated' | 'High Watch' | 'Unassessed') => {
    if (!signal || signal === 'Unassessed') return { label: 'তথ্য অপর্যাপ্ত—মূল্যায়িত নয়', cls: 'bg-slate-100 text-slate-700 border-slate-300' };
    if (signal === 'High Watch') {
      return { label: 'উচ্চ আপেক্ষিক প্রবাহ (মডেল)', cls: 'bg-red-100 text-red-800 border-red-200' };
    }
    if (signal === 'Elevated') {
      return { label: 'বর্ধিত প্রবাহ (মডেল)', cls: 'bg-amber-100 text-amber-800 border-amber-200' };
    }
    return { label: 'কম আপেক্ষিক প্রবাহ (মডেল)', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
  };

  return (
    <PortalShell hideHeroBanner pageContext="landing">
      {/* FULL-SCREEN ANIMATED GOOGLE EARTH + BLUE WATER HERO (NO CENTER WHITE LOGO BOX) */}
      <section className="relative min-h-[calc(100vh-4.5rem)] flex flex-col justify-center overflow-hidden bg-[#081F37] text-white">
        {/* Subtle Live Google Earth Satellite Map Layer in Background */}
        <div
          aria-hidden="true"
          className="absolute inset-0 z-0 opacity-45 pointer-events-none scale-[1.03]"
        >
          {districts.length > 0 ? (
            <BangladeshFloodMap
              districts={districts}
              selectedDistrictId={activeDistrictId ?? selectedDistrictId ?? 'sunamganj'}
              onSelectDistrict={() => {}}
              earthBackdropMode
              externalBasemap="google-hybrid"
              focusTrigger={mapFocusTrigger}
            />
          ) : (
            <img
              src="/src/assets/images/hero_delta_river_1795083895056.jpg"
              alt="বাংলাদেশের নদী ও সবুজ বদ্বীপ"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-55"
            />
          )}
        </div>

        {/* Soft Translucent Blue-to-Teal Atmospheric Wash Over Google Earth */}
        <div
          aria-hidden="true"
          className="absolute inset-0 z-[1] pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 35%, rgba(8,126,189,0.48) 0%, rgba(16,42,67,0.78) 65%, rgba(10,30,52,0.9) 100%)',
          }}
        />

        {/* Orbital Satellite Scan Beam */}
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-1/3 z-[2] pointer-events-none animate-scan-sweep"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(56,189,248,0.16) 50%, transparent 100%)',
          }}
        />

        {/* Animated Flowing Blue/Teal River Lines SVG */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 520"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 w-full h-[68%] z-[3] pointer-events-none opacity-45"
        >
          <path
            d="M-60,315 C220,235 440,405 740,305 C1020,210 1240,365 1510,265"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="3.5"
            strokeDasharray="16 14"
            className="animate-river-flow"
          />
          <path
            d="M-60,385 C280,295 520,455 840,350 C1120,255 1300,410 1510,325"
            fill="none"
            stroke="#2DD4BF"
            strokeWidth="2.8"
            strokeDasharray="12 12"
            className="animate-river-flow"
          />
          <path
            d="M-60,445 C260,375 590,485 920,395 C1180,325 1340,450 1510,400"
            fill="none"
            stroke="#FFC857"
            strokeWidth="1.6"
            strokeOpacity="0.65"
            strokeDasharray="10 16"
            className="animate-river-flow"
          />
        </svg>

        {/* Animated Radar Pulse Rings */}
        <div
          aria-hidden="true"
          className="hidden lg:block absolute right-14 top-1/2 -translate-y-1/2 w-[320px] h-[320px] z-[3] pointer-events-none opacity-40"
        >
          <div className="absolute inset-0 rounded-full border border-[#38BDF8]/40 animate-radar-pulse" />
          <div
            className="absolute inset-10 rounded-full border border-[#2DD4BF]/50 animate-radar-pulse"
            style={{ animationDelay: '1.1s' }}
          />
        </div>

        {/* Floating Water Shimmer Particles */}
        {floatingParticles.map((p, i) => (
          <span
            key={i}
            aria-hidden="true"
            style={{ left: p.left, top: p.top, animationDelay: p.delay }}
            className={`absolute ${p.size} z-[4] rounded-full bg-sky-200/60 shadow-sm shadow-sky-300 animate-float-particle pointer-events-none`}
          />
        ))}

        {/* Hero Main Content */}
        <div className="relative z-10 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14 flex flex-col items-center text-center">
          {/* Live Telemetry Readout Strip */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs sm:text-sm text-sky-100/95 mb-5"
          >
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#FFC857]">
              <Satellite className="w-4 h-4" />
              লাইভ অনলাইন পর্যবেক্ষণ · বাংলাদেশের ৬৪ জেলা
            </span>
            <span className="hidden sm:inline text-white/35">|</span>
            <span className="inline-flex items-center gap-1.5">
              <CloudRain className="w-3.5 h-3.5 text-sky-300" />
              উজানে (চেরাপুঞ্জি) বৃষ্টি:{' '}
              {liveTelemetry?.upstreamMeghalayaRain24hMm != null
                ? `${toBnDigits(liveTelemetry.upstreamMeghalayaRain24hMm)} মি.মি. (লাইভ)`
                : 'সংযুক্ত হচ্ছে...'}
            </span>
            {topLiveRainDistrict && (
              <>
                <span className="hidden sm:inline text-white/35">|</span>
                <span>
                  সর্বোচ্চ বৃষ্টি ({topLiveRainDistrict.nameBn}):{' '}
                  {toBnDigits(topLiveRainDistrict.rain24hMm ?? 0)} মি.মি.
                </span>
              </>
            )}
          </motion.div>

          {/* Hero Title & Subtitle */}
          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08 }}
            className="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.18] max-w-4xl drop-shadow-md text-balance"
          >
            বন্যার আগে জানুন, নিরাপদে থাকুন।
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.14 }}
            className="mt-4 text-sm sm:text-lg text-sky-100/95 max-w-2xl leading-relaxed"
          >
            বাংলাদেশের সব ৬৪ জেলার রিয়েল-টাইম আবহাওয়া, নদীর পানি ও স্যাটেলাইট তথ্য, কৃষকের জমি অনুযায়ী ত্রাণ হিসাব এবং জরুরি সহায়তা — সব একত্রে।
          </motion.p>

          {/* GOOGLE-INSPIRED CENTRAL SEARCH BAR */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.2 }}
            className="w-full max-w-2xl mt-7 relative z-30"
          >
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center bg-white rounded-full p-1.5 sm:p-2 shadow-2xl shadow-[#081F37]/50 border border-white/70 focus-within:ring-4 focus-within:ring-[#21A9E8]/55 transition-shadow"
            >
              <div className="pl-3 sm:pl-4 pr-2 text-[#087EBD] shrink-0">
                <Search className="w-5 h-5" />
              </div>
              <input
                ref={inputRef}
                type="text"
                value={query}
                onFocus={() => setDropdownOpen(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setDropdownOpen(true);
                }}
                placeholder="বাংলাদেশের যেকোনো জেলা বা উপজেলার নাম লিখুন..."
                aria-label="বাংলাদেশের যেকোনো জেলা বা উপজেলার নাম লিখুন"
                className="flex-1 min-w-0 bg-transparent text-sm sm:text-base text-[#102A43] placeholder-slate-400 focus:outline-none py-2 px-1"
              />
              <button
                type="button"
                onClick={handleVoiceSearch}
                title="ভয়েস দিয়ে খুঁজুন"
                aria-label="ভয়েস দিয়ে খুঁজুন"
                className={`p-2 sm:p-2.5 rounded-full transition-colors shrink-0 mr-1 ${
                  listening
                    ? 'bg-[#EF5350] text-white'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-[#087EBD]'
                }`}
              >
                <Mic className="w-4.5 h-4.5" />
              </button>
              <button
                type="submit"
                className="px-4 sm:px-6 py-2.5 sm:py-3 rounded-full bg-gradient-to-r from-[#087EBD] to-[#16B8A6] hover:from-[#06699E] hover:to-[#129E8E] text-white text-xs sm:text-sm font-bold shadow-md transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                তথ্য দেখুন
              </button>
            </form>

            {/* Location Dropdown Suggestions + GPS Button */}
            <AnimatePresence>
              {dropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  className="absolute left-0 right-0 mt-2 bg-white text-[#102A43] rounded-2xl shadow-2xl border border-slate-200 overflow-hidden text-left z-40"
                >
                  <button
                    type="button"
                    onClick={handleUseGps}
                    className="w-full px-4 py-3 bg-[#E6F4FC] hover:bg-[#D5ECFA] text-[#087EBD] text-xs sm:text-sm font-semibold flex items-center justify-between border-b border-slate-200 transition-colors"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Navigation className="w-4 h-4" />
                      <span>আপনার বর্তমান অবস্থান ব্যবহার করুন (GPS)</span>
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  {searchMatches.length > 0 ? (
                    <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                      {searchMatches.map((m, idx) => (
                        <button
                          key={`${m.districtId}-${idx}`}
                          type="button"
                          onClick={() =>
                            handleSelectLocation(m.districtId, m.labelBn, m.upazila)
                          }
                          className="w-full px-4 py-2.5 hover:bg-[#F4F8FC] flex items-center justify-between text-xs sm:text-sm"
                        >
                          <span className="font-semibold text-[#102A43] inline-flex items-center gap-2">
                            <MapPin className="w-3.5 h-3.5 text-[#087EBD]" />
                            {m.labelBn}
                          </span>
                          <span className="text-slate-500 text-xs">{m.subLabelBn}</span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="p-3.5">
                      <div className="text-[11px] font-semibold text-slate-500 mb-2">
                        দ্রুত জেলা নির্বাচন করুন (সব ৬৪ জেলা নিচে তালিকায় রয়েছে)
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {SUGGESTED_LOCATIONS.map((loc) => (
                          <button
                            key={loc.districtId}
                            type="button"
                            onClick={() =>
                              handleSelectLocation(loc.districtId, loc.nameBn)
                            }
                            className="px-3 py-1.5 rounded-xl bg-[#F4F8FC] hover:bg-[#E6F4FC] border border-slate-200 hover:border-[#087EBD] text-xs font-semibold text-[#102A43] transition-colors"
                          >
                            {loc.nameBn}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="px-4 py-2 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <span>যেকোনো জেলা বা উপজেলা নির্বাচন করে লাইভ ও ডেমো তথ্য দেখুন</span>
                    <button
                      type="button"
                      onClick={() => setDropdownOpen(false)}
                      className="text-[#087EBD] font-semibold hover:underline"
                    >
                      বন্ধ করুন
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Quick Location Chips Always Accessible Below Bar */}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 text-xs">
              <span className="text-sky-100/85 mr-1">দ্রুত দেখুন:</span>
              {SUGGESTED_LOCATIONS.slice(0, 6).map((loc) => (
                <button
                  key={loc.districtId}
                  type="button"
                  onClick={() => handleSelectLocation(loc.districtId, loc.nameBn)}
                  className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 backdrop-blur-xs border border-white/25 text-white text-xs font-medium transition-colors"
                >
                  {loc.nameBn}
                </button>
              ))}
            </div>
          </motion.div>

          {statusMessage && (
            <div className="mt-3 text-xs bg-white/15 border border-white/25 rounded-xl px-4 py-2 text-sky-50 max-w-xl">
              {statusMessage}
            </div>
          )}

          {/* INSTANT COMBINED LIVE + DEMO SEARCH RESULT CARD */}
          <AnimatePresence>
            {activeDistrict && activeProfile && (
              <motion.div
                initial={{ opacity: 0, y: 18, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10 }}
                transition={{ duration: 0.28 }}
                className="w-full max-w-3xl mt-5 bg-white text-[#102A43] rounded-2xl shadow-2xl border border-slate-200 p-5 text-left"
              >
                {(() => {
                  const live = liveByDistrictId.get(activeDistrict.id);
                  const sig = signalBadge(live?.signalLevel);
                  return (
                    <>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                        <div>
                          <div className="text-[11px] text-[#087EBD] font-semibold">
                            লাইভ অনলাইন ডেটা (Open-Meteo ও GloFAS) + জেলা প্রোফাইল
                          </div>
                          <h2 className="text-lg sm:text-xl font-bold text-[#102A43] mt-0.5">
                            {selectedUpazila
                              ? `${selectedUpazila}, ${activeDistrict.nameBn}`
                              : `${activeDistrict.nameBn} জেলা (${activeDistrict.divisionBn} বিভাগ)`}
                          </h2>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold shrink-0 ${sig.cls}`}
                        >
                          <Droplets className="w-3.5 h-3.5" />
                          <span>{sig.label}</span>
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-3.5 text-xs">
                        <div className="p-3 rounded-xl bg-[#E6F4FC] border border-[#21A9E8]/30">
                          <div className="text-slate-600">বর্তমান তাপমাত্রা (লাইভ)</div>
                          <div className="text-base font-bold text-[#087EBD] mt-0.5 tabular-nums">
                            {live?.temperatureC != null
                              ? `${toBnDigits(live.temperatureC)}° সে.`
                              : 'লোড হচ্ছে'}
                          </div>
                          <div className="text-[11px] text-slate-600">
                            {live?.weatherLabelBn ?? ''}
                          </div>
                        </div>
                        <div className="p-3 rounded-xl bg-[#F4F8FC] border border-slate-200/70">
                          <div className="text-slate-600">গত ২৪ ঘণ্টার মডেল-করা বৃষ্টি</div>
                          <div className="text-base font-bold text-[#102A43] mt-0.5 tabular-nums">
                            {live?.rain24hMm != null
                              ? `${toBnDigits(live.rain24hMm)} মি.মি.`
                              : `${toBnDigits(activeProfile.rainfallMm24h)} মি.মি. (ডেমো)`}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            ৭২ ঘণ্টা: {toBnDigits(live?.rain72hMm ?? 'তথ্য নেই')} মি.মি.
                          </div>
                        </div>
                        <div className="p-3 rounded-xl bg-[#F0FDF4] border border-emerald-200">
                          <div className="text-slate-600">নদীর প্রবাহ (GloFAS)</div>
                          <div className="text-base font-bold text-[#15803D] mt-0.5 tabular-nums">
                            {live?.currentDischargeM3s != null
                              ? `${toBnDigits(live.currentDischargeM3s)} m³/s`
                              : 'তথ্য নেই'}
                          </div>
                          <div className="text-[11px] text-slate-600">
                            ৭ দিনের সর্বোচ্চ: {toBnDigits(live?.sevenDayPeakM3s ?? '—')} m³/s
                          </div>
                        </div>
                        <div className="p-3 rounded-xl bg-[#FFF8EB] border border-amber-200">
                          <div className="text-slate-600">উচ্চতা ও প্রধান নদী</div>
                          <div className="text-base font-bold text-[#B45309] mt-0.5 tabular-nums">
                            {live?.elevationM != null ? `${toBnDigits(live.elevationM)} মিটার` : 'সমতল'}
                          </div>
                          <div className="text-[11px] text-slate-600 truncate">
                            {activeProfile.riverNameBn}
                          </div>
                        </div>
                      </div>

                      <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                        <strong>ডেমো প্রস্তুতি বিশ্লেষণ:</strong> {activeProfile.explanationBn} · প্রধান ফসল: {activeProfile.majorCropsBn}।
                      </p>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="text-[11px] text-slate-500">
                          উপজেলাসমূহ: {activeProfile.affectedAreasBn.join(', ')}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              mapSectionRef.current?.scrollIntoView({ behavior: 'smooth' })
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#102A43] text-white text-xs font-bold hover:bg-[#087EBD] cursor-pointer"
                          >
                            <span>মানচিত্রে দেখুন</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              navigate(`/farmer?district=${activeDistrict.id}`)
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#15803D] to-[#16B8A6] text-white text-xs font-bold hover:opacity-95 cursor-pointer"
                          >
                            <span>কৃষক ত্রাণ হিসাব দেখুন</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </>
                  );
                })()}
              </motion.div>
            )}
          </AnimatePresence>

          {/* 4 DISTINCTLY COLOURED QUICK-ACCESS CARDS */}
          <div className="w-full max-w-5xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
            {quickCards.map((card, idx) => {
              const cardContent = (
                <div
                  className={`group block h-full rounded-2xl bg-gradient-to-br ${card.gradient} p-5 text-left text-white shadow-xl border border-white/25 transition-all`}
                >
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-2xl" aria-hidden="true">
                      {card.emoji}
                    </span>
                    <ArrowRight className="w-4 h-4 text-white/85 group-hover:translate-x-1 transition-transform" />
                  </div>
                  <div className="font-bold text-base">{card.title}</div>
                  <div className="text-xs text-white/95 mt-1 leading-relaxed">{card.desc}</div>
                </div>
              );

              return (
                <motion.div
                  key={card.title}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.28 + idx * 0.07 }}
                  whileHover={{ y: -6, scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  {card.to ? (
                    <Link to={card.to} className="block h-full">
                      {cardContent}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={card.action}
                      className="block w-full h-full cursor-pointer text-left"
                    >
                      {cardContent}
                    </button>
                  )}
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* LIVE REAL-TIME SUMMARY RIBBON */}
      <section className="bg-white border-b border-slate-200 py-4 px-4 sm:px-6">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <div>
              <span className="text-slate-500">পাবলিক মডেল-তথ্য:</span>{' '}
              <strong className="text-[#15803D]">
                {liveTelemetry?.districtsLive?.length
                  ? `আবহাওয়া ${toBnDigits(liveTelemetry.districtsLive.filter(row => row.temperatureC !== null && row.rain24hMm !== null).length)}/৬৪ · নদী ${toBnDigits(liveTelemetry.districtsLive.filter(row => row.currentDischargeM3s !== null).length)}/৬৪ জেলা`
                  : 'সংযুক্ত হচ্ছে...'}
              </strong>
            </div>
            <div>
              <span className="text-slate-500">সর্বশেষ স্যাটেলাইট (Sentinel-1/2):</span>{' '}
              <strong className="text-[#087EBD]">
                {liveTelemetry?.sentinel1Scenes?.[0]?.datetime
                  ? new Date(liveTelemetry.sentinel1Scenes[0].datetime).toLocaleDateString('bn-BD')
                  : 'তথ্য অনুপলব্ধ'}
              </strong>
            </div>
            {topLiveDischargeDistrict && (
              <div>
                <span className="text-slate-500">সর্বোচ্চ মডেল-করা নদীর প্রবাহ:</span>{' '}
                <strong className="text-[#EA580C]">
                  {topLiveDischargeDistrict.nameBn} ({toBnDigits(topLiveDischargeDistrict.currentDischargeM3s ?? 0)} m³/s)
                </strong>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={handleRefreshLive}
            disabled={refreshingLive}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E6F4FC] text-[#087EBD] font-bold hover:bg-[#D5ECFA] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshingLive ? 'animate-spin' : ''}`} />
            <span>{refreshingLive ? 'আপডেট হচ্ছে...' : 'লাইভ ডেটা রিফ্রেশ করুন'}</span>
          </button>
        </div>
      </section>

      {/* SECTION A: INTERACTIVE 64-DISTRICT GOOGLE EARTH MAP + SELECTED DISTRICT INSPECTOR */}
      <section
        ref={mapSectionRef}
        id="live-map-explorer"
        className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10 space-y-6"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#102A43]">
              ৬৪ জেলার গুগল আর্থ স্যাটেলাইট ও লাইভ বন্যা মানচিত্র
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              মানচিত্রে যেকোনো জেলায় ক্লিক করুন — ডানপাশে ওই জেলার আসল অনলাইন আবহাওয়া, নদীর প্রবাহ ও ডেমো প্রস্তুতি তথ্য দেখতে পাবেন।
            </p>
          </div>
          <Link
            to="/farmer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#15803D] to-[#16B8A6] text-white text-xs font-bold shadow-sm hover:opacity-95 shrink-0"
          >
            <Sprout className="w-4 h-4" />
            <span>পৃষ্ঠা ২: কৃষক ত্রাণ ক্যালকুলেটরে যান</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-white">
            {districts.length > 0 && (
              <BangladeshFloodMap
                districts={districts}
                selectedDistrictId={selectedDistrictId}
                onSelectDistrict={(id) => {
                  setSelectedDistrictId(id);
                  setActiveDistrictId(id);
                }}
                heightClass="h-[520px]"
                focusTrigger={mapFocusTrigger}
              />
            )}
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm flex flex-col justify-between space-y-4">
            {mapInspectorDistrict && mapInspectorDetails64 && mapInspectorDemo ? (
              <>
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
                    <div>
                      <div className="text-xs font-semibold text-[#087EBD]">
                        {mapInspectorDistrict.divisionBn} বিভাগ · {mapInspectorDetails64.zoneBn}
                      </div>
                      <h3 className="text-2xl font-bold text-[#102A43] mt-0.5">
                        {mapInspectorDistrict.nameBn} জেলা
                      </h3>
                    </div>
                    {(() => {
                      const sig = signalBadge(mapInspectorLive?.signalLevel);
                      return (
                        <span
                          className={`px-3 py-1 rounded-xl border text-xs font-bold shrink-0 ${sig.cls}`}
                        >
                          {sig.label}
                        </span>
                      );
                    })()}
                  </div>

                  {/* Live Real-Time Online Metrics Grid */}
                  <div>
                    <div className="text-[11px] font-bold text-[#087EBD] mb-2">
                      লাইভ অনলাইন তথ্য (Open-Meteo, GloFAS ও DEM)
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                      <div className="p-3 rounded-xl bg-[#F4F8FC] border border-slate-200/70">
                        <div className="text-slate-500 inline-flex items-center gap-1">
                          <Thermometer className="w-3.5 h-3.5 text-[#EF5350]" />
                          তাপমাত্রা
                        </div>
                        <div className="text-base font-bold text-[#102A43] mt-0.5 tabular-nums">
                          {mapInspectorLive?.temperatureC != null
                            ? `${toBnDigits(mapInspectorLive.temperatureC)}° সে.`
                            : '—'}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {mapInspectorLive?.weatherLabelBn ?? ''}
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-[#F4F8FC] border border-slate-200/70">
                        <div className="text-slate-500 inline-flex items-center gap-1">
                          <CloudRain className="w-3.5 h-3.5 text-[#087EBD]" />
                          ২৪ ঘণ্টা বৃষ্টি
                        </div>
                        <div className="text-base font-bold text-[#087EBD] mt-0.5 tabular-nums">
                          {mapInspectorLive?.rain24hMm != null
                            ? `${toBnDigits(mapInspectorLive.rain24hMm)} মি.মি.`
                            : '—'}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          আগামী ৩ দিন: {toBnDigits(mapInspectorLive?.forecastRain3dMm ?? '—')} মি.মি.
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-[#F4F8FC] border border-slate-200/70">
                        <div className="text-slate-500 inline-flex items-center gap-1">
                          <Waves className="w-3.5 h-3.5 text-[#16B8A6]" />
                          নদীর প্রবাহ
                        </div>
                        <div className="text-base font-bold text-[#15803D] mt-0.5 tabular-nums">
                          {mapInspectorLive?.currentDischargeM3s != null
                            ? `${toBnDigits(mapInspectorLive.currentDischargeM3s)} m³/s`
                            : '—'}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          ৭ দিনে সর্বোচ্চ: {toBnDigits(mapInspectorLive?.sevenDayPeakM3s ?? '—')} m³/s
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-[#F4F8FC] border border-slate-200/70">
                        <div className="text-slate-500 inline-flex items-center gap-1">
                          <Mountain className="w-3.5 h-3.5 text-[#8067E8]" />
                          ভূমির উচ্চতা
                        </div>
                        <div className="text-sm font-bold text-[#102A43] mt-0.5 tabular-nums">
                          {mapInspectorLive?.elevationM != null
                            ? `${toBnDigits(mapInspectorLive.elevationM)} মিটার`
                            : '—'}
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-[#F4F8FC] border border-slate-200/70">
                        <div className="text-slate-500 inline-flex items-center gap-1">
                          <Wind className="w-3.5 h-3.5 text-[#087EBD]" />
                          বাতাস ও আর্দ্রতা
                        </div>
                        <div className="text-sm font-bold text-[#102A43] mt-0.5 tabular-nums">
                          {toBnDigits(mapInspectorLive?.windSpeedKmh ?? '—')} কি.মি./ঘ.
                        </div>
                        <div className="text-[10px] text-slate-500">
                          আর্দ্রতা: {toBnDigits(mapInspectorLive?.humidityPct ?? '—')}%
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-[#F4F8FC] border border-slate-200/70">
                        <div className="text-slate-500 inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-[#FF914D]" />
                          জনসংখ্যা ও আয়তন
                        </div>
                        <div className="text-sm font-bold text-[#102A43] mt-0.5 tabular-nums">
                          {(mapInspectorDistrict.populationRef / 100000).toFixed(1).replace(/\d/g, (d) => toBnDigits(d))} লক্ষ
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {toBnDigits(mapInspectorDistrict.areaKm2)} বর্গকি.মি.
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Authentic District Geography & Demo Flood Scenario */}
                  <div className="p-3.5 rounded-xl bg-[#FFF8EB] border border-amber-200/80 text-xs space-y-1.5">
                    <div className="font-bold text-[#102A43]">
                      প্রধান নদ-নদী: {mapInspectorDetails64.riversBn}
                    </div>
                    <div className="text-slate-700">
                      <strong>প্রধান ফসল:</strong> {mapInspectorDetails64.majorCropsBn}
                    </div>
                    <div className="text-slate-700">
                      <strong>গুরুত্বপূর্ণ উপজেলা:</strong> {mapInspectorDetails64.upazilas.join(', ')}
                    </div>
                    <div className="text-slate-700 pt-1 border-t border-amber-200/60">
                      <strong>ডেমো সতর্কতা সূচক:</strong> {mapInspectorDemo.tierLabelBn} · সম্ভাব্য প্লাবন প্রবণতা: {mapInspectorDemo.riverTrendBn}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  <Link
                    to={`/farmer?district=${mapInspectorDistrict.id}`}
                    className="flex-1 text-center px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#15803D] to-[#16B8A6] text-white text-xs font-bold hover:opacity-95"
                  >
                    এই জেলার কৃষক ত্রাণ হিসাব
                  </Link>
                  <Link
                    to={`/relief?tab=emergency&district=${mapInspectorDistrict.id}`}
                    className="px-4 py-2.5 rounded-xl bg-[#EF5350] text-white text-xs font-bold hover:bg-[#DC2626]"
                  >
                    জরুরি সহায়তা
                  </Link>
                </div>
              </>
            ) : (
              <div className="py-12 text-center text-sm text-slate-500">
                জেলার তথ্য লোড হচ্ছে...
              </div>
            )}
          </div>
        </div>
      </section>

      {/* SECTION B: ALL 64 DISTRICTS SEARCHABLE LIVE + DEMO DIRECTORY */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 pb-10 space-y-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#102A43]">
                বাংলাদেশের সকল ৬৪ জেলার লাইভ আবহাওয়া ও বন্যা তথ্য
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                প্রতিটি জেলার রিয়েল-টাইম তাপমাত্রা, বৃষ্টিপাত, নদীর প্রবাহ (Open-Meteo / GloFAS) ও প্রধান ফসল-নদীর তালিকা (ক্লিক করলে মানচিত্রে দেখাবে)
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <input
                type="text"
                value={directorySearch}
                onChange={(e) => setDirectorySearch(e.target.value)}
                placeholder="জেলা, নদী বা উপজেলা খুঁজুন..."
                className="px-3.5 py-2 rounded-xl border border-slate-300 bg-[#F4F8FC] text-[#102A43] w-56"
              />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'rain' | 'discharge' | 'name')}
                className="px-3 py-2 rounded-xl border border-slate-300 bg-[#F4F8FC] font-semibold"
              >
                <option value="rain">বেশি বৃষ্টিপাত আগে</option>
                <option value="discharge">বেশি নদীর প্রবাহ আগে</option>
                <option value="name">জেলার নাম অনুযায়ী</option>
              </select>
            </div>
          </div>

          {/* 8 Division Filter Buttons */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setDivisionFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                divisionFilter === 'all'
                  ? 'bg-[#102A43] text-white'
                  : 'bg-[#F4F8FC] text-[#102A43] hover:bg-slate-200'
              }`}
            >
              সব ৬৪ জেলা
            </button>
            {DIVISIONS.map((div) => (
              <button
                key={div.id}
                type="button"
                onClick={() => setDivisionFilter(div.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  divisionFilter === div.id
                    ? 'bg-[#087EBD] text-white'
                    : 'bg-[#F4F8FC] text-[#102A43] hover:bg-[#E6F4FC]'
                }`}
              >
                {div.nameBn} বিভাগ
              </button>
            ))}
          </div>

          {/* 64-District Interactive Table */}
          <div className="overflow-x-auto max-h-[460px] overflow-y-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#102A43] text-white sticky top-0 z-10">
                <tr>
                  <th className="py-3 px-3.5 font-bold">জেলা ও বিভাগ</th>
                  <th className="py-3 px-3 font-bold">আবহাওয়া (লাইভ)</th>
                  <th className="py-3 px-3 font-bold">২৪ঘণ্টা / ৭২ঘণ্টা বৃষ্টি</th>
                  <th className="py-3 px-3 font-bold">নদীর প্রবাহ (GloFAS)</th>
                  <th className="py-3 px-3 font-bold">প্রধান নদ-নদী ও ফসল</th>
                  <th className="py-3 px-3 font-bold">উপজেলাসমূহ</th>
                  <th className="py-3 px-3.5 font-bold text-right">পদক্ষেপ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered64Districts.map((dist) => {
                  const live = liveByDistrictId.get(dist.id);
                  const details = getDistrictDetails64(dist.id, dist.nameBn);
                  const isSelected = selectedDistrictId === dist.id;
                  const sig = signalBadge(live?.signalLevel);

                  return (
                    <tr
                      key={dist.id}
                      onClick={() => {
                        setSelectedDistrictId(dist.id);
                        setActiveDistrictId(dist.id);
                        setMapFocusTrigger((n) => n + 1);
                        mapSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-[#E6F4FC]' : 'hover:bg-[#F8FBFF]'
                      }`}
                    >
                      <td className="py-3 px-3.5">
                        <div className="font-bold text-[#102A43] text-sm">{dist.nameBn}</div>
                        <div className="text-[11px] text-slate-500">
                          {dist.divisionBn} · {toBnDigits(live?.elevationM ?? '—')} মি. উচ্চতা
                        </div>
                      </td>
                      <td className="py-3 px-3 tabular-nums">
                        <div className="font-bold text-[#102A43]">
                          {live?.temperatureC != null ? `${toBnDigits(live.temperatureC)}° সে.` : '—'}
                        </div>
                        <div className="text-[11px] text-slate-500">{live?.weatherLabelBn ?? '—'}</div>
                      </td>
                      <td className="py-3 px-3 tabular-nums">
                        <div className="font-bold text-[#087EBD]">
                          {live?.rain24hMm != null ? `${toBnDigits(live.rain24hMm)} মি.মি.` : '—'}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          ৭২ঘণ্টা: {toBnDigits(live?.rain72hMm ?? '—')} মি.মি.
                        </div>
                      </td>
                      <td className="py-3 px-3 tabular-nums">
                        <div className="font-bold text-[#15803D]">
                          {live?.currentDischargeM3s != null
                            ? `${toBnDigits(live.currentDischargeM3s)} m³/s`
                            : '—'}
                        </div>
                        <span
                          className={`inline-block mt-0.5 px-2 py-0.5 rounded-md border text-[10px] font-bold ${sig.cls}`}
                        >
                          {sig.label}
                        </span>
                      </td>
                      <td className="py-3 px-3 max-w-[230px]">
                        <div className="font-semibold text-[#102A43] truncate">{details.riversBn}</div>
                        <div className="text-[11px] text-slate-500 truncate">{details.majorCropsBn}</div>
                      </td>
                      <td className="py-3 px-3 max-w-[200px] text-[11px] text-slate-600">
                        {details.upazilas.slice(0, 3).join(', ')}
                      </td>
                      <td className="py-3 px-3.5 text-right">
                        <Link
                          to={`/farmer?district=${dist.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#32B768] text-white text-[11px] font-bold hover:bg-[#279B55] whitespace-nowrap"
                        >
                          কৃষি ত্রাণ
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* SECTION B2: CLIMATE SHIELD AI SUITE (PREDICT AI, GEOINTELLIGENCE, IMPACTNET, EARLYALERT, CLIMATELAB) */}
      <ClimateShieldHub
        districts={districts}
        selectedDistrictId={selectedDistrictId}
        onSelectDistrictId={(id) => {
          setSelectedDistrictId(id);
          setActiveDistrictId(id);
          setMapFocusTrigger((n) => n + 1);
        }}
      />

      {/* SECTION C: LIVE SENTINEL SATELLITE PASSES + DEMO ALERTS + 3-PAGE CONTINUATION */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 pb-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Live Satellite STAC + EONET */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-lg font-bold text-[#102A43] inline-flex items-center gap-2">
                <Satellite className="w-5 h-5 text-[#087EBD]" />
                লাইভ স্যাটেলাইট পাস ও দুর্যোগ পর্যবেক্ষণ
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Microsoft Planetary Computer (Sentinel-1 SAR) · Element84 (Sentinel-2) · NASA EONET
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {(liveTelemetry?.sentinel1Scenes ?? []).slice(0, 2).map((s) => (
              <div
                key={s.id}
                className="p-3 rounded-xl bg-[#F4F8FC] border border-slate-200 space-y-1.5"
              >
                <div className="font-bold text-[#087EBD]">{s.mission}</div>
                <div className="text-[11px] text-slate-600 truncate" title={s.id}>
                  দৃশ্য: {s.id}
                </div>
                <div className="text-[11px] text-slate-500">
                  তারিখ: {s.datetime ? new Date(s.datetime).toLocaleString('bn-BD') : '—'}
                </div>
              </div>
            ))}
            {(liveTelemetry?.sentinel2Scenes ?? []).slice(0, 2).map((s) => (
              <div
                key={s.id}
                className="p-3 rounded-xl bg-[#F0FDF4] border border-emerald-200 space-y-1.5"
              >
                <div className="font-bold text-[#15803D]">{s.mission}</div>
                <div className="text-[11px] text-slate-600 truncate" title={s.id}>
                  দৃশ্য: {s.id}
                </div>
                <div className="text-[11px] text-slate-500">
                  মেঘ: {s.cloudCoverPercent != null ? `${toBnDigits(s.cloudCoverPercent)}%` : '—'}
                </div>
              </div>
            ))}
          </div>

          {(liveTelemetry?.eonetFloodEvents ?? []).length > 0 && (
            <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs">
              <div className="font-bold text-[#102A43]">NASA EONET বৈশ্বিক সক্রিয় দুর্যোগ ফিড:</div>
              {liveTelemetry!.eonetFloodEvents.slice(0, 3).map((ev) => (
                <div key={ev.id} className="text-slate-600 flex items-center justify-between gap-2">
                  <span className="truncate">• {ev.title}</span>
                  <span className="text-[11px] text-slate-400 shrink-0">
                    {ev.date ? new Date(ev.date).toLocaleDateString('bn-BD') : ''}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Distinctly Coloured Cards to Page 2 & Page 3 + Demo Alerts */}
        <div className="lg:col-span-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Link
              to="/farmer"
              className="group rounded-2xl bg-gradient-to-br from-[#15803D] via-[#32B768] to-[#16B8A6] p-5 text-white shadow-md hover:shadow-xl transition-all flex flex-col justify-between"
            >
              <div>
                <Sprout className="w-7 h-7 mb-2.5" />
                <h3 className="text-lg font-bold">পৃষ্ঠা ২: কৃষক ও ত্রাণ পোর্টাল</h3>
                <p className="text-xs text-white/95 mt-1.5 leading-relaxed">
                  কত শতাংশ/বিঘা জমিতে কত টাকা, বীজ, সার ও খাদ্য ত্রাণ পাবেন তা হিসাব করুন এবং আবেদন করুন।
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-white/25 flex items-center justify-between text-xs font-bold">
                <span>কৃষক পোর্টালে যান</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>

            <Link
              to="/relief"
              className="group rounded-2xl bg-gradient-to-br from-[#6D28D9] via-[#8067E8] to-[#087EBD] p-5 text-white shadow-md hover:shadow-xl transition-all flex flex-col justify-between"
            >
              <div>
                <HeartHandshake className="w-7 h-7 mb-2.5" />
                <h3 className="text-lg font-bold">পৃষ্ঠা ৩: জরুরি ও অনুদান কেন্দ্র</h3>
                <p className="text-xs text-white/95 mt-1.5 leading-relaxed">
                  জরুরি উদ্ধার অনুরোধ, আশ্রয়কেন্দ্র, স্বচ্ছ অনুদান, কমিউনিটি রিপোর্ট ও স্বেচ্ছাসেবক সমন্বয়।
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-white/25 flex items-center justify-between text-xs font-bold">
                <span>জরুরি ও অনুদান কেন্দ্রে যান</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#EA580C] inline-flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4" />
                নমুনা আগাম সতর্কবার্তা (ডেমো ও প্রস্তুতি)
              </span>
              <span className="text-[11px] text-slate-500">ডেমো প্রদর্শনী</span>
            </div>
            {INITIAL_FLOOD_ALERTS.slice(0, 2).map((al) => (
              <div
                key={al.id}
                className="p-3 rounded-xl bg-[#FFF8EB] border border-amber-200/70 text-xs"
              >
                <div className="font-bold text-[#102A43]">
                  {al.upazila} — {al.severityLabelBn}
                </div>
                <p className="text-slate-700 mt-0.5 line-clamp-2">{al.explanationBn}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PortalShell>
  );
}
