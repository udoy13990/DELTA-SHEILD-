import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronRight,
  MessageCircle,
  Send,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useSystem } from '../context/SystemContext';
import { apiRequest } from '../lib/api';

interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  note?: string;
  followUps?: string[];
}

const SUGGESTED_QUESTIONS_BN = [
  'আমার এলাকায় বন্যার ঝুঁকি কেমন?',
  'বন্যার পানি বাড়লে কী করব?',
  'নিকটস্থ আশ্রয়কেন্দ্র কোথায়?',
  'ফসল রক্ষা করার উপায় কী?',
  'কীভাবে জরুরি সাহায্য চাইব?',
  'অনুদান কীভাবে কাজ করে?',
];

function DeltaMascotAvatar({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const dim =
    size === 'lg' ? 'w-16 h-16' : size === 'sm' ? 'w-7 h-7' : 'w-10 h-10';
  return (
    <svg
      viewBox="0 0 84 84"
      className={`${dim} drop-shadow-md shrink-0`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="mascotBodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#21A9E8" />
          <stop offset="55%" stopColor="#087EBD" />
          <stop offset="100%" stopColor="#16B8A6" />
        </linearGradient>
        <linearGradient id="mascotVisorGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#0B2239" />
          <stop offset="100%" stopColor="#102A43" />
        </linearGradient>
      </defs>

      {/* Soft Aura Circle */}
      <circle cx="42" cy="44" r="37" fill="rgba(33,169,232,0.18)" />

      {/* Satellite Antenna Crown */}
      <line
        x1="42"
        y1="8"
        x2="42"
        y2="17"
        stroke="#FFC857"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <circle cx="42" cy="7" r="4.5" fill="#FFC857" />
      <path
        d="M33 9 Q42 2 51 9"
        fill="none"
        stroke="#38BDF8"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Waving Friendly Hand */}
      <g className="animate-mascot-wave">
        <path
          d="M64 49 C71 44 76 38 74 33 C72 29 66 32 63 39"
          fill="#FFC857"
          stroke="#102A43"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="72" cy="34" r="4" fill="#FFC857" />
      </g>

      {/* Water-Shield Character Head / Body */}
      <path
        d="M42 15 C59 15 67 28 67 45 C67 61 57 73 42 75 C27 73 17 61 17 45 C17 28 25 15 42 15 Z"
        fill="url(#mascotBodyGrad)"
        stroke="#FFFFFF"
        strokeWidth="3"
      />

      {/* Friendly Face Visor */}
      <rect
        x="23"
        y="30"
        width="38"
        height="24"
        rx="11"
        fill="url(#mascotVisorGrad)"
        stroke="#7DD3FC"
        strokeWidth="1.5"
      />

      {/* Expressive Eyes & Cheek Blushes */}
      <circle cx="34" cy="40" r="3.6" fill="#38BDF8" />
      <circle cx="35" cy="39" r="1.3" fill="#FFFFFF" />
      <circle cx="50" cy="40" r="3.6" fill="#38BDF8" />
      <circle cx="51" cy="39" r="1.3" fill="#FFFFFF" />
      <circle cx="28" cy="45" r="2.2" fill="#FF914D" opacity="0.65" />
      <circle cx="56" cy="45" r="2.2" fill="#FF914D" opacity="0.65" />

      {/* Warm Cheerful Smile */}
      <path
        d="M36 47 Q42 52 48 47"
        fill="none"
        stroke="#FFC857"
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      {/* Cute Water Crest on Chest */}
      <path
        d="M29 62 Q35 58 42 62 T55 62"
        fill="none"
        stroke="#E0F2FE"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function DeltaAiAssistant({ pageContext = 'general' }: { pageContext?: string }) {
  const navigate = useNavigate();
  const { selectedDistrictId, districts } = useSystem();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      sender: 'ai',
      text: 'আসসালামু আলাইকুম! আমি Delta AI। বন্যা পরিস্থিতি, নিরাপত্তা, কৃষি ও জরুরি সহায়তা সম্পর্কে আপনাকে সাহায্য করতে পারি।',
      note: 'সহায়ক AI তথ্য — বাস্তব জরুরি নির্দেশনার জন্য সরকারি ৯৯৯ বা ১০৯০ ব্যবহার করুন।',
      followUps: ['আমার এলাকায় বন্যার ঝুঁকি কেমন?', 'বন্যার পানি বাড়লে কী করব?'],
    },
  ]);

  const currentDistrict = districts.find((d) => d.id === selectedDistrictId);

  const sendMessage = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean || loading) return;

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: clean,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await apiRequest<{
        answerBn: string;
        followUpSuggestionsBn: string[];
        dataModeNoteBn: string;
      }>('/api/ai/assistant', {
        method: 'POST',
        body: JSON.stringify({
          message: clean,
          districtId: selectedDistrictId,
          pageContext,
        }),
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: res.answerBn,
          note: res.dataModeNoteBn,
          followUps: res.followUpSuggestionsBn,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-err-${Date.now()}`,
          sender: 'ai',
          text: 'দুঃখিত, এই মুহূর্তে Delta AI সংযোগে সাময়িক সমস্যা হচ্ছে। জরুরি পরিস্থিতিতে ৯৯৯ বা ১০৯০-এ কল করুন অথবা জরুরি সহায়তা পাতাটি দেখুন।',
          note: 'ডেমো ফলব্যাক বার্তা',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleFollowUpClick = (label: string) => {
    if (
      label.includes('আশ্রয়কেন্দ্র দেখুন') ||
      label.includes('জরুরি সহায়তা অনুরোধ') ||
      label.includes('জরুরি সহায়তা কেন্দ্রে')
    ) {
      setOpen(false);
      navigate('/emergency');
      return;
    }
    if (label.includes('কৃষি শিল্ড')) {
      setOpen(false);
      navigate('/farmer');
      return;
    }
    if (label.includes('কমিউনিটি রিপোর্ট')) {
      setOpen(false);
      navigate('/community-reports');
      return;
    }
    if (label.includes('অনুদান')) {
      setOpen(false);
      navigate('/donate');
      return;
    }
    if (label.includes('প্রস্তুতি গাইড')) {
      setOpen(false);
      navigate('/preparedness');
      return;
    }
    sendMessage(label);
  };

  return (
    <>
      {/* Animated Friendly Character Avatar Launcher */}
      <div className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-[900] flex items-end gap-2.5">
        {!open && (
          <motion.button
            type="button"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            onClick={() => setOpen(true)}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl rounded-br-sm bg-white border border-sky-200 shadow-lg text-xs font-bold text-[#102A43] hover:border-[#087EBD] cursor-pointer mb-2"
          >
            <span>👋 প্রশ্ন আছে? Delta AI</span>
          </motion.button>
        )}

        <motion.button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Delta AI সহায়তা খুলুন"
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.94 }}
          className="relative w-18 h-18 rounded-full bg-gradient-to-br from-[#E0F4FF] via-[#FFFFFF] to-[#D6FAF3] border-3 border-[#21A9E8] shadow-2xl shadow-[#087EBD]/35 flex items-center justify-center cursor-pointer animate-mascot-bob"
        >
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-2 border-[#21A9E8]/50 animate-radar-pulse pointer-events-none"
          />
          <DeltaMascotAvatar size="lg" />
          <span className="absolute -bottom-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-[#087EBD] to-[#16B8A6] text-white text-[10px] font-bold shadow-sm whitespace-nowrap">
            Delta AI
          </span>
        </motion.button>
      </div>

      {/* Delta AI Interactive Drawer */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.22 }}
            className="fixed bottom-24 lg:bottom-28 right-3 sm:right-6 z-[950] w-[calc(100vw-1.5rem)] sm:w-[400px] max-h-[72vh] bg-white rounded-3xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-[#102A43] via-[#087EBD] to-[#16B8A6] px-4 py-3 text-white flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-11 h-11 rounded-full bg-white/95 flex items-center justify-center shrink-0 shadow-xs">
                  <DeltaMascotAvatar size="md" />
                </div>
                <div className="min-w-0">
                  <div className="font-bold text-sm truncate">Delta AI বন্ধু 👋</div>
                  <div className="text-[11px] text-white/85 truncate">
                    {currentDistrict
                      ? `সক্রিয় এলাকা: ${currentDistrict.nameBn}`
                      : 'বাংলাদেশ বন্যা ও কৃষি সহায়তা'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Delta AI বন্ধ করুন"
                className="p-1.5 rounded-xl hover:bg-white/15 text-white/90 transition-colors shrink-0"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            {/* Quick Prompt Suggestions */}
            <div className="px-3.5 py-2.5 bg-[#F4F8FC] border-b border-slate-200 shrink-0">
              <div className="text-[11px] font-semibold text-[#102A43] mb-1.5 flex items-center gap-1.5">
                <MessageCircle className="w-3.5 h-3.5 text-[#087EBD]" />
                <span>দ্রুত জিজ্ঞাসা করুন</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED_QUESTIONS_BN.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendMessage(q)}
                    className="text-[11px] px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[#102A43] hover:border-[#087EBD] hover:text-[#087EBD] transition-colors text-left"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-white">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.sender === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`flex items-end gap-2 max-w-[92%] ${
                      msg.sender === 'user' ? 'flex-row-reverse' : 'flex-row'
                    }`}
                  >
                    {msg.sender === 'ai' && (
                      <div className="w-7 h-7 rounded-full bg-[#E6F4FC] flex items-center justify-center shrink-0 mb-0.5">
                        <DeltaMascotAvatar size="sm" />
                      </div>
                    )}
                    <div
                      className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                        msg.sender === 'user'
                          ? 'bg-[#087EBD] text-white rounded-br-sm'
                          : 'bg-[#F1F6FA] text-[#102A43] border border-slate-200/80 rounded-bl-sm'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                  {msg.note && (
                    <div className="mt-1 text-[10px] text-slate-500 flex items-center gap-1 pl-9">
                      <ShieldAlert className="w-3 h-3 text-[#FF914D] shrink-0" />
                      <span>{msg.note}</span>
                    </div>
                  )}
                  {msg.followUps && msg.followUps.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5 pl-9">
                      {msg.followUps.map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => handleFollowUpClick(f)}
                          className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg bg-[#E6F4FC] text-[#087EBD] font-medium hover:bg-[#D2ECF9] transition-colors"
                        >
                          <span>{f}</span>
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {loading && (
                <div className="text-xs text-[#087EBD] font-medium pl-9 py-1">
                  Delta AI উত্তর প্রস্তুত করছে...
                </div>
              )}
            </div>

            {/* Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="p-3 bg-slate-50 border-t border-slate-200 flex items-center gap-2 shrink-0"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="বাংলায় আপনার প্রশ্ন লিখুন..."
                className="flex-1 px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl text-[#102A43] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#087EBD]"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="পাঠান"
                className="px-3.5 py-2 rounded-xl bg-[#087EBD] text-white text-xs font-semibold hover:bg-[#06699E] disabled:opacity-50 inline-flex items-center gap-1 shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>পাঠান</span>
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
