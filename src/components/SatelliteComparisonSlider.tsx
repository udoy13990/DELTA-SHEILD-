import React, { useState } from 'react';
import { Eye, Layers, MoveHorizontal } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface ComparisonEventOption {
  id: string;
  labelEn: string;
  labelBn: string;
  preDate: string;
  postDate: string;
  sensor: string;
  regionEn: string;
  regionBn: string;
}

const COMPARISON_EVENTS: ComparisonEventOption[] = [
  {
    id: '2024-haor',
    labelEn: 'June 2024 Haor Monsoon Surge',
    labelBn: 'জুন ২০২৪ হাওর মৌসুমি প্লাবন',
    preDate: '2024-05-12',
    postDate: '2024-06-20',
    sensor: 'Sentinel-1A GRD (IW, VH)',
    regionEn: 'Tanguar Haor & Surma Sub-basin, Sunamganj',
    regionBn: 'টাঙ্গুয়ার হাওর ও সুরমা অববাহিকা, সুনামগঞ্জ',
  },
  {
    id: '2022-haor',
    labelEn: 'June 2022 Catastrophic Haor Flood',
    labelBn: 'জুন ২০২২ ভয়াবহ হাওর বন্যা',
    preDate: '2022-05-09',
    postDate: '2022-06-19',
    sensor: 'Sentinel-1A/1B GRD (IW, VV+VH)',
    regionEn: 'Sunamganj–Sylhet Central Haor Corridor',
    regionBn: 'সুনামগঞ্জ–সিলেট কেন্দ্রীয় হাওর করিডোর',
  },
];

export function SatelliteComparisonSlider() {
  const { language } = useLanguage();
  const [sliderPos, setSliderPos] = useState(52);
  const [selectedEventId, setSelectedEventId] = useState(COMPARISON_EVENTS[0].id);
  const [showOverlay, setShowOverlay] = useState(true);

  const activeEvent =
    COMPARISON_EVENTS.find((e) => e.id === selectedEventId) ?? COMPARISON_EVENTS[0];

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-4">
        <div>
          <h3 className="text-base font-semibold text-[#101D2C]">
            {language === 'bn'
              ? 'প্রাক-বন্যা ও প্লাবন-পরবর্তী স্যাটেলাইট তুলনা'
              : 'Pre-Flood vs. Post-Flood SAR Comparison'}
          </h3>
          <p className="text-xs text-[#728196] mt-0.5">
            {language === 'bn' ? activeEvent.regionBn : activeEvent.regionEn} ·{' '}
            <span className="font-mono">{activeEvent.sensor}</span> ·{' '}
            <span className="text-[#E7A23B] font-medium">
              {language === 'bn' ? 'ডেমো রেফারেন্স' : 'Demo Reference'}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            aria-label="Select comparison event"
            className="text-xs px-3 py-2 bg-[#F5F8FB] border border-slate-200 rounded-lg text-[#182536] focus:outline-none focus:ring-2 focus:ring-[#1677C8]"
          >
            {COMPARISON_EVENTS.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {language === 'bn' ? ev.labelBn : ev.labelEn}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowOverlay((v) => !v)}
            className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              showOverlay
                ? 'bg-[#101D2C] text-white border-[#101D2C]'
                : 'bg-white text-[#182536] border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            {language === 'bn' ? 'প্লাবন স্তর' : 'Flood Mask'}
          </button>
        </div>
      </div>

      {/* Explicit Separate Dates Notice */}
      <div className="grid grid-cols-2 gap-3 mb-3 text-xs">
        <div className="bg-[#F5F8FB] border border-slate-200 rounded-lg px-3 py-2 flex items-center justify-between">
          <span className="text-[#728196]">
            {language === 'bn' ? 'প্রাক-বন্যা পর্যবেক্ষণ' : 'Pre-Flood Acquisition'}
          </span>
          <span className="font-mono font-semibold text-[#101D2C] tabular-nums">
            {activeEvent.preDate}
          </span>
        </div>
        <div className="bg-[#F5F8FB] border border-slate-200 rounded-lg px-3 py-2 flex items-center justify-between">
          <span className="text-[#728196]">
            {language === 'bn' ? 'প্লাবন-পরবর্তী পর্যবেক্ষণ' : 'Post-Flood Acquisition'}
          </span>
          <span className="font-mono font-semibold text-[#1677C8] tabular-nums">
            {activeEvent.postDate}
          </span>
        </div>
      </div>

      {/* Interactive Split Comparison Viewport (pixel-locked via clipPath) */}
      <div className="relative w-full h-[320px] sm:h-[380px] rounded-lg overflow-hidden border border-slate-200 select-none bg-[#101D2C]">
        {/* Post-flood image (underlay, full width) */}
        <img
          src="/src/assets/images/sar_postflood_tanguar_1795031919302.jpg"
          alt="Post-flood Sentinel-1 SAR backscatter composite"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />

        {/* Optional vector flood detection contour overlay on post-flood side */}
        {showOverlay && (
          <svg
            viewBox="0 0 800 450"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none"
            style={{ clipPath: `inset(0 0 0 ${sliderPos}%)` }}
          >
            <path
              d="M 140 160 C 220 120, 340 140, 420 190 C 520 240, 620 170, 710 230 L 690 360 C 560 390, 390 350, 220 370 Z"
              fill="rgba(22, 119, 200, 0.24)"
              stroke="#38BDF8"
              strokeWidth="2"
              strokeDasharray="6 4"
            />
          </svg>
        )}

        {/* Pre-flood image (pixel-locked full frame clipped at sliderPos%) */}
        <img
          src="/src/assets/images/sar_preflood_tanguar_1795031918519.jpg"
          alt="Pre-flood Sentinel-1 SAR backscatter composite"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
        />

        {/* Date labels anchored on separate halves */}
        <div className="absolute top-3 left-3 bg-[#101D2C]/88 text-white text-[11px] font-mono px-2.5 py-1 rounded-md pointer-events-none">
          PRE · {activeEvent.preDate}
        </div>
        <div className="absolute top-3 right-3 bg-[#1677C8]/92 text-white text-[11px] font-mono px-2.5 py-1 rounded-md pointer-events-none">
          POST · {activeEvent.postDate}
        </div>

        {/* Vertical divider & handle */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-white shadow-md pointer-events-none"
          style={{ left: `${sliderPos}%` }}
        >
          <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white text-[#101D2C] shadow-lg border border-slate-200 flex items-center justify-center">
            <MoveHorizontal className="w-4 h-4" />
          </div>
        </div>

        {/* Accessible Range Input overlay */}
        <input
          type="range"
          min={5}
          max={95}
          value={sliderPos}
          onChange={(e) => setSliderPos(Number(e.target.value))}
          aria-label="Slide to compare pre-flood and post-flood satellite imagery"
          className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-10"
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#728196]">
        <div className="flex items-center gap-1.5">
          <Eye className="w-3.5 h-3.5 text-[#16A6A0]" />
          <span>
            {language === 'bn'
              ? 'দুটি পৃথক তারিখের পর্যবেক্ষণ; একই সময়ের চিত্র নয়।'
              : 'Distinct acquisition dates shown for temporal change detection; not simultaneous imagery.'}
          </span>
        </div>
        <span className="font-mono tabular-nums">
          Split: {sliderPos}% / {100 - sliderPos}%
        </span>
      </div>
    </div>
  );
}
