import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Shield } from 'lucide-react';
import { PortalShell } from '../components/PortalShell';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types';

export function LoginPage() {
  const navigate = useNavigate();
  const { login, register, loginDemoRole } = useAuth();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('farmer');
  const [organization, setOrganization] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const redirectForRole = (r: UserRole) => {
    if (r === 'admin') navigate('/admin');
    else if (r === 'farmer') navigate('/farmer');
    else if (r === 'verifier') navigate('/dashboard/claims');
    else if (r === 'contributor' || r === 'auditor') navigate('/donate');
    else navigate('/dashboard/flood-intelligence');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const profile =
        mode === 'login'
          ? await login(email, password)
          : await register({ name, email, password, role, organization });
      redirectForRole(profile.role);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'লগইন সম্পন্ন করা যায়নি।');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoAccess = async (demoRole: UserRole) => {
    setError('');
    setSubmitting(true);
    try {
      const profile = await loginDemoRole(demoRole);
      redirectForRole(profile.role);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ডেমো অ্যাকাউন্টে প্রবেশ করা যায়নি।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PortalShell
      pageTitle="ডেল্টাশিল্ড অ্যাকাউন্ট ও লগইন"
      pageSubtitle="কৃষক, স্বেচ্ছাসেবক, যাচাইকারী ও অ্যাডমিনের জন্য ভূমিকা-ভিত্তিক প্রবেশাধিকার"
      pageContext="login"
    >
      <div className="max-w-md w-full mx-auto px-4 py-8">
        <div className="mb-4">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#087EBD] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>হোমপেজে ফিরে যান</span>
          </Link>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#087EBD] to-[#16B8A6] flex items-center justify-center">
              <Shield className="w-4.5 h-4.5 text-white" />
            </div>
            <div>
              <h2 className="font-bold text-lg text-[#102A43]">ডেল্টাশিল্ড প্রবেশাধিকার</h2>
              <p className="text-xs text-slate-500">
                সুরক্ষিত ও ভূমিকা-ভিত্তিক ডেমো সেশন
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 bg-[#F4F8FC] rounded-xl border border-slate-200 mb-5 text-xs">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`py-2 rounded-lg font-bold transition-colors ${
                mode === 'login' ? 'bg-white text-[#102A43] shadow-xs' : 'text-slate-500'
              }`}
            >
              লগইন করুন
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`py-2 rounded-lg font-bold transition-colors ${
                mode === 'register' ? 'bg-white text-[#102A43] shadow-xs' : 'text-slate-500'
              }`}
            >
              নতুন অ্যাকাউন্ট
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block font-semibold text-[#102A43] mb-1">পূর্ণ নাম</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="আপনার নাম লিখুন"
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-semibold text-[#102A43] mb-1">ভূমিকা</label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as UserRole)}
                      className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-[#F4F8FC]"
                    >
                      <option value="farmer">কৃষক</option>
                      <option value="contributor">সহায়তাকারী / দাতা</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#102A43] mb-1">সংস্থা (ঐচ্ছিক)</label>
                    <input
                      type="text"
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder="ঐচ্ছিক"
                      className="w-full px-3 py-2.5 border border-slate-200 rounded-xl"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block font-semibold text-[#102A43] mb-1">ইমেইল ঠিকানা</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@deltashield.bd"
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#102A43] mb-1">পাসওয়ার্ড</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl"
              />
            </div>

            {error && <p className="text-[#EF5350] font-semibold">{error}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 bg-[#087EBD] hover:bg-[#06699E] text-white font-bold rounded-xl transition-colors disabled:opacity-60"
            >
              {submitting
                ? 'প্রক্রিয়া চলছে...'
                : mode === 'login'
                  ? 'প্রবেশ করুন'
                  : 'অ্যাকাউন্ট তৈরি করুন'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-200">
            <div className="text-xs font-bold text-[#102A43] mb-1">
              এক ক্লিকে ডেমো অ্যাকাউন্ট নির্বাচন করুন
            </div>
            <p className="text-[11px] text-slate-500 mb-3">
              পরীক্ষার জন্য নিচের যেকোনো ভূমিকায় তাৎক্ষণিক প্রবেশ করুন:
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              {(
                [
                  { role: 'farmer', label: 'কৃষক (Farmer)' },
                  { role: 'verifier', label: 'মাঠ যাচাইকারী' },
                  { role: 'contributor', label: 'সহায়তাকারী' },
                  { role: 'auditor', label: 'নিরীক্ষক' },
                  { role: 'admin', label: 'অ্যাডমিন' },
                ] as const
              ).map((item) => (
                <button
                  key={item.role}
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDemoAccess(item.role)}
                  className="px-2.5 py-2 rounded-xl border border-slate-200 bg-[#F4F8FC] hover:border-[#087EBD] font-semibold text-[#102A43] transition-colors"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
