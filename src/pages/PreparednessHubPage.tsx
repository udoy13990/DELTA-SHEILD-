import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  CheckSquare,
  Download,
  Printer,
  Square,
} from 'lucide-react';
import { PortalShell } from '../components/PortalShell';
import {
  PREPAREDNESS_CHECKLIST,
  PREPAREDNESS_GUIDES,
  toBnDigits,
} from '../data/demoFloodData';

const STORAGE_KEY = 'deltashield_preparedness_checks_v1';

export function PreparednessHubPage() {
  const [checkedItems, setCheckedItems] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? (JSON.parse(saved) as number[]) : [0];
    } catch {
      return [0];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(checkedItems));
    } catch {
      // ignore storage quota errors
    }
  }, [checkedItems]);

  const toggleItem = (idx: number) => {
    setCheckedItems((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  const progressPct = Math.round(
    (checkedItems.length / Math.max(1, PREPAREDNESS_CHECKLIST.length)) * 100
  );

  const handleDownloadGuide = () => {
    const lines: string[] = [
      'ডেল্টাশিল্ড — বাংলাদেশের বন্যা ও দুর্যোগ প্রস্তুতি গাইড (বাংলা)',
      '======================================================',
      '',
    ];
    for (const g of PREPAREDNESS_GUIDES) {
      lines.push(`# ${g.title}`);
      lines.push(g.summary);
      g.points.forEach((p, idx) => lines.push(`  ${idx + 1}. ${p}`));
      lines.push('');
    }
    lines.push('জরুরি সরকারি হেল্পলাইন: ৯৯৯ (জরুরি সেবা) | ১০৯০ (দুর্যোগ বার্তা)');

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'deltashield-flood-preparedness-guide-bn.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <PortalShell
      pageTitle="দুর্যোগ প্রস্তুতি ও সচেতনতা"
      pageSubtitle="বন্যার আগে, বন্যার সময় এবং বন্যার পরে পরিবারের নিরাপত্তা, স্বাস্থ্য ও কৃষি রক্ষার সহজ বাংলা নির্দেশিকা"
      accentGradient="from-[#16B8A6] via-[#087EBD] to-[#102A43]"
      pageContext="preparedness"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Interactive Checklist + Download Bar */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[#102A43] inline-flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-[#32B768]" />
                ব্যক্তিগত বন্যার প্রস্তুতি চেকলিস্ট
              </h2>
              <span className="text-xs font-bold text-[#087EBD]">
                সম্পন্ন: {toBnDigits(checkedItems.length)} /{' '}
                {toBnDigits(PREPAREDNESS_CHECKLIST.length)} ({toBnDigits(progressPct)}%)
              </span>
            </div>

            <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#087EBD] to-[#32B768] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="space-y-2">
              {PREPAREDNESS_CHECKLIST.map((item, idx) => {
                const done = checkedItems.includes(idx);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => toggleItem(idx)}
                    className={`w-full text-left p-3 rounded-xl border flex items-start gap-2.5 text-xs sm:text-sm transition-colors ${
                      done
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                        : 'bg-[#F4F8FC] border-slate-200 text-[#102A43] hover:bg-slate-100'
                    }`}
                  >
                    {done ? (
                      <CheckSquare className="w-4.5 h-4.5 text-[#32B768] shrink-0 mt-0.5" />
                    ) : (
                      <Square className="w-4.5 h-4.5 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <span className={done ? 'line-through opacity-80' : 'font-medium'}>
                      {item}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 bg-gradient-to-br from-[#102A43] to-[#087EBD] text-white rounded-2xl p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-[#FFC857]">
                <BookOpen className="w-4 h-4" />
                <span>অফলাইন প্রস্তুতি গাইড</span>
              </div>
              <h3 className="text-xl font-bold">
                সম্পূর্ণ বাংলা গাইড সংরক্ষণ বা প্রিন্ট করুন
              </h3>
              <p className="text-xs text-sky-100 leading-relaxed">
                বিদ্যুৎ বা ইন্টারনেট না থাকলেও যেন পরিবারের সবাই করণীয় দেখতে পারেন, সেজন্য গাইডটি ডাউনলোড করে মোবাইলে রাখুন অথবা প্রিন্ট করে নিন।
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleDownloadGuide}
                className="flex-1 py-2.5 px-4 rounded-xl bg-white text-[#102A43] text-xs font-bold hover:bg-sky-50 inline-flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4 text-[#087EBD]" />
                <span>গাইড ডাউনলোড (.txt)</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="py-2.5 px-4 rounded-xl bg-white/15 border border-white/25 text-white text-xs font-bold hover:bg-white/25 inline-flex items-center justify-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span>প্রিন্ট</span>
              </button>
            </div>
          </div>
        </section>

        {/* 7 Colourful Preparedness Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {PREPAREDNESS_GUIDES.map((guide, i) => (
            <article
              key={guide.id}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs flex flex-col"
            >
              <div
                className="px-5 py-4 text-white"
                style={{ backgroundColor: guide.color }}
              >
                <div className="text-[11px] font-bold text-white/85">
                  গাইড {toBnDigits(i + 1)}
                </div>
                <h3 className="text-lg font-bold mt-0.5">{guide.title}</h3>
              </div>
              <div className="p-5 space-y-3 flex-1">
                <p className="text-xs font-medium text-slate-600 leading-relaxed">
                  {guide.summary}
                </p>
                <ul className="space-y-2">
                  {guide.points.map((pt, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-xs text-[#102A43] leading-relaxed"
                    >
                      <CheckCircle2
                        className="w-4 h-4 shrink-0 mt-0.5"
                        style={{ color: guide.color }}
                      />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </div>
    </PortalShell>
  );
}
