import React, { useState } from 'react';
import {
  AlertCircle,
  Bot,
  CheckSquare,
  Database,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { useLanguage } from '../context/LanguageContext';
import { useSystem } from '../context/SystemContext';
import { apiRequest } from '../lib/api';
import type { AiStructuredAnalysis } from '../types';

const PRESET_QUESTIONS = [
  {
    en: 'Which areas of Sylhet and Sunamganj have the largest detected flood extent?',
    bn: 'সিলেট ও সুনামগঞ্জের কোন এলাকায় সবচেয়ে বেশি প্লাবন শনাক্ত হয়েছে?',
  },
  {
    en: 'Explain the latest available flood analysis in simple Bangla for local farmers.',
    bn: 'স্থানীয় কৃষকদের জন্য সর্বশেষ বন্যা বিশ্লেষণ সহজ বাংলায় ব্যাখ্যা করুন।',
  },
  {
    en: 'Compare the June 2024 event with the June 2022 historical flood.',
    bn: 'জুন ২০২৪-এর বন্যার সাথে জুন ২০২২-এর ঐতিহাসিক বন্যার তুলনা করুন।',
  },
  {
    en: 'What does a high flood-exposure classification mean, and which districts still need field verification?',
    bn: 'উচ্চ প্লাবন-ঝুঁকি শ্রেণিবিন্যাস বলতে কী বোঝায় এবং কোন জেলায় মাঠ পর্যায়ের যাচাই প্রয়োজন?',
  },
];

export function AiIntelligencePage() {
  const { language, t, districtName } = useLanguage();
  const { districts, selectedDistrictId, setSelectedDistrictId } = useSystem();

  const [question, setQuestion] = useState(PRESET_QUESTIONS[0].en);
  const [responseLang, setResponseLang] = useState<'en' | 'bn'>(language);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [analysis, setAnalysis] = useState<AiStructuredAnalysis | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ analysis: AiStructuredAnalysis }>('/api/ai/query', {
        method: 'POST',
        body: JSON.stringify({
          question: question.trim(),
          districtId: selectedDistrictId,
          language: responseLang,
        }),
      });
      setAnalysis(res.analysis);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate Gemini AI response.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout
      title={
        language === 'bn'
          ? 'এআই বন্যা গোয়েন্দা বিশ্লেষণ (জেমিনি)'
          : 'AI Flood Intelligence — Grounded Analysis'
      }
      subtitle={
        language === 'bn'
          ? 'স্যটেলাইট তথ্য ও জেলা পরিসংখ্যানের ওপর ভিত্তি করে প্রমাণ-নির্ভর ব্যাখ্যা ও কৃষক পরামর্শ।'
          : 'Natural-language geospatial query & interpretation grounded strictly in DeltaShield records.'
      }
    >
      {/* Important Scientific Notice */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6 flex items-start gap-3 text-xs text-amber-950">
        <ShieldAlert className="w-5 h-5 text-[#E7A23B] shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold">
            {language === 'bn' ? 'গুরুত্বপূর্ণ নির্দেশিকা:' : 'Scientific Grounding Policy:'}
          </span>{' '}
          {t('aiDisclaimer')}
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Query Form & Presets */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <Bot className="w-5 h-5 text-[#1677C8]" />
              <h2 className="text-base font-semibold text-[#101D2C]">
                {language === 'bn' ? 'প্রাকৃতিক ভাষায় প্রশ্ন করুন' : 'Query Flood Intelligence'}
              </h2>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[#182536] mb-1">
                    {language === 'bn' ? 'প্রসঙ্গ জেলা' : 'Focus District'}
                  </label>
                  <select
                    value={selectedDistrictId}
                    onChange={(e) => setSelectedDistrictId(e.target.value)}
                    className="w-full px-2.5 py-2 bg-[#F5F8FB] border border-slate-200 rounded-lg"
                  >
                    {districts.map((d) => (
                      <option key={d.id} value={d.id}>
                        {districtName(d)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-[#182536] mb-1">
                    {language === 'bn' ? 'উত্তরের ভাষা' : 'Output Language'}
                  </label>
                  <select
                    value={responseLang}
                    onChange={(e) => setResponseLang(e.target.value as 'en' | 'bn')}
                    className="w-full px-2.5 py-2 bg-[#F5F8FB] border border-slate-200 rounded-lg"
                  >
                    <option value="en">English</option>
                    <option value="bn">বাংলা (Bangla)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-[#182536] mb-1">
                  {language === 'bn' ? 'আপনার প্রশ্ন' : 'Intelligence Question'}
                </label>
                <textarea
                  rows={4}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Ask about flood extent, historical comparisons, or district readiness..."
                  className="w-full px-3 py-2.5 text-sm bg-[#F5F8FB] border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1677C8]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-[#101D2C] hover:bg-[#142A40] text-white font-semibold rounded-lg transition-colors disabled:opacity-60"
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {loading
                    ? language === 'bn'
                      ? 'জেমিনি বিশ্লেষণ চলছে...'
                      : 'Generating Grounded Analysis...'
                    : language === 'bn'
                    ? 'বিশ্লেষণ তৈরি করুন'
                    : 'Run Grounded AI Analysis'}
                </span>
              </button>
            </form>

            {/* Example Prompts */}
            <div className="mt-5 pt-4 border-t border-slate-100">
              <div className="text-[11px] font-semibold text-[#728196] mb-2">
                {language === 'bn' ? 'নমুনা প্রশ্নসমূহ' : 'Example Questions'}
              </div>
              <div className="space-y-1.5">
                {PRESET_QUESTIONS.map((pq, idx) => {
                  const label = language === 'bn' ? pq.bn : pq.en;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setQuestion(label);
                        if (idx === 1) setResponseLang('bn');
                      }}
                      className="w-full text-left px-3 py-2 text-xs rounded-lg border border-slate-200 bg-[#F5F8FB] hover:border-[#1677C8] text-[#182536] transition-colors"
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Structured Evidence Output */}
        <div className="lg:col-span-7">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-5 text-sm text-[#DC5555] flex items-start gap-3">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">Gemini Service Error</div>
                <p className="text-xs mt-1">{error}</p>
              </div>
            </div>
          )}

          {loading && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 animate-pulse">
              <div className="h-5 bg-slate-200 rounded w-1/3" />
              <div className="h-24 bg-slate-100 rounded" />
              <div className="h-20 bg-slate-100 rounded" />
              <div className="h-20 bg-slate-100 rounded" />
            </div>
          )}

          {!loading && !error && !analysis && (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
              <Bot className="w-10 h-10 text-[#1677C8] mx-auto mb-3" />
              <h3 className="text-base font-semibold text-[#101D2C]">
                {language === 'bn'
                  ? 'তথ্য-নির্ভর এআই বিশ্লেষণ প্রস্তুত'
                  : 'Ready for Grounded Flood Analysis'}
              </h3>
              <p className="text-xs text-[#728196] max-w-md mx-auto mt-1.5 leading-relaxed">
                {language === 'bn'
                  ? 'বাম দিক থেকে একটি জেলা নির্বাচন করে প্রশ্ন পাঠান। জেমিনি এআই কেবল প্রকৃত স্যাটেলাইট ও জেলা পরিসংখ্যান ব্যবহার করে উত্তর দেবে।'
                  : 'Select a focus district and submit a question. Gemini receives DeltaShield’s structured district, SAR observation, and event context and separates facts from interpretation.'}
              </p>
            </div>
          )}

          {!loading && analysis && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div className="text-xs font-semibold text-[#1677C8]">
                  AI-generated insight · Model: {analysis.modelUsed}
                </div>
                <div className="font-mono text-[11px] text-[#728196]">
                  {new Date(analysis.generatedAt).toLocaleString()}
                </div>
              </div>

              {/* AI Interpretation */}
              <div>
                <h3 className="text-sm font-bold text-[#101D2C] mb-1.5">
                  {language === 'bn' ? 'এআই-প্রস্তুত ব্যাখ্যা' : 'AI-Generated Interpretation'}
                </h3>
                <p className="text-sm text-[#182536] leading-relaxed whitespace-pre-line">
                  {analysis.aiInterpretation}
                </p>
              </div>

              {/* Observed Evidence & Calculated Stats */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="bg-[#F5F8FB] border border-slate-200 rounded-lg p-4">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#101D2C] mb-2">
                    <Database className="w-3.5 h-3.5 text-[#16A6A0]" />
                    <span>
                      {language === 'bn' ? 'পর্যবেক্ষিত স্যাটেলাইট তথ্য' : 'Observed Satellite Evidence'}
                    </span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-[#182536] list-disc pl-4">
                    {analysis.observedEvidence.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="bg-[#F5F8FB] border border-slate-200 rounded-lg p-4">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#101D2C] mb-2">
                    <CheckSquare className="w-3.5 h-3.5 text-[#1677C8]" />
                    <span>
                      {language === 'bn' ? 'গণনাকৃত পরিসংখ্যান' : 'Calculated Statistics'}
                    </span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-[#182536] list-disc pl-4 font-mono">
                    {analysis.calculatedStatistics.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Human Verification Recommendations */}
              <div className="border border-slate-200 rounded-lg p-4">
                <h4 className="text-xs font-bold text-[#101D2C] mb-2">
                  {language === 'bn'
                    ? 'মানব যাচাই ও পরবর্তী করণীয়'
                    : 'Recommendations Requiring Human Verification'}
                </h4>
                <ul className="space-y-1.5 text-xs text-[#182536] list-disc pl-4">
                  {analysis.humanVerificationRecommendations.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>

              {/* Data Gaps & Limitations */}
              <div className="bg-amber-50/60 border border-amber-200 rounded-lg p-4">
                <h4 className="text-xs font-bold text-amber-950 mb-1.5">
                  {language === 'bn' ? 'তথ্যের সীমাবদ্ধতা ও ঘাটতি' : 'Data Gaps & Limitations'}
                </h4>
                <ul className="space-y-1 text-xs text-amber-900 list-disc pl-4">
                  {analysis.dataGapsAndLimitations.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="text-[11px] text-[#728196] pt-2 border-t border-slate-100">
                {analysis.disclaimer}
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
