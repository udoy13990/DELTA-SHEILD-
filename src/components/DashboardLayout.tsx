import React, { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bell,
  Bot,
  ChevronLeft,
  ChevronRight,
  Database,
  FileCheck2,
  FileText,
  History,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  Map as MapIcon,
  Menu,
  PackageCheck,
  Search,
  Shield,
  Sliders,
  Sprout,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useSystem } from '../context/SystemContext';

interface DashboardLayoutProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export function DashboardLayout({ title, subtitle, children }: DashboardLayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { language, toggleLanguage, t, districtName } = useLanguage();
  const {
    districts,
    selectedDistrictId,
    setSelectedDistrictId,
    systemStatus,
    notifications,
    markAllNotificationsRead,
  } = useSystem();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);

  const selectedDistrict = useMemo(
    () => districts.find((d) => d.id === selectedDistrictId),
    [districts, selectedDistrictId]
  );

  const searchResults = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return [];
    return districts
      .filter((d) => d.nameEn.toLowerCase().includes(q) || d.nameBn.includes(q))
      .slice(0, 6);
  }, [districts, searchText]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const navItems = [
    {
      to: '/',
      label: language === 'bn' ? 'হোম (আর্থ ভিউ)' : 'Earth Home',
      icon: Home,
    },
    {
      to: '/dashboard/flood-intelligence',
      label: t('navFloodIntel'),
      icon: LayoutDashboard,
    },
    {
      to: '/dashboard/historical-events',
      label: t('navHistorical'),
      icon: History,
    },
    {
      to: '/dashboard/ai-intelligence',
      label: t('navAi'),
      icon: Bot,
    },
    {
      to: '/farmer',
      label: t('navFarmers'),
      icon: Sprout,
    },
    {
      to: '/dashboard/claims',
      label: t('navClaims'),
      icon: FileCheck2,
    },
    {
      to: '/dashboard/relief-transparency',
      label: t('navRelief'),
      icon: PackageCheck,
    },
    {
      to: '/dashboard/reports',
      label: t('navReports'),
      icon: FileText,
    },
    {
      to: '/admin',
      label: t('navAdmin'),
      icon: Sliders,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F5F8FB] text-[#182536] flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col bg-[#101D2C] text-slate-200 border-r border-[#142A40] transition-all duration-200 shrink-0 ${
          collapsed ? 'w-[72px]' : 'w-[252px]'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/10">
          <Link to="/" className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-8 h-8 rounded-lg bg-[#1677C8] flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4 text-white" />
            </div>
            {!collapsed && (
              <span className="font-display font-bold text-base tracking-tight text-white whitespace-nowrap">
                {t('brand')}
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label="Toggle sidebar"
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 py-4 px-2.5 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                title={collapsed ? item.label : undefined}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#1677C8] text-white'
                    : 'text-slate-300 hover:bg-[#142A40] hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10">
          <Link
            to="/"
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-slate-300 hover:bg-[#142A40] hover:text-white transition-colors whitespace-nowrap"
          >
            <MapIcon className="w-4 h-4 shrink-0" />
            {!collapsed && <span>{language === 'bn' ? 'পাবলিক হোমপেজ' : 'Public Portal'}</span>}
          </Link>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[1000] lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#101D2C]/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[82vw] bg-[#101D2C] text-white h-full flex flex-col z-10">
            <div className="h-14 px-4 flex items-center justify-between border-b border-white/10">
              <span className="font-display font-bold text-base">{t('brand')}</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-slate-300 hover:text-white"
                aria-label="Close navigation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                      active ? 'bg-[#1677C8] text-white' : 'text-slate-300 hover:bg-[#142A40]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Workspace Top Bar */}
        <header className="sticky top-0 z-[500] h-16 bg-white border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#182536] hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="relative hidden md:block w-64">
              <Search className="w-4 h-4 text-[#728196] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder={
                  language === 'bn' ? 'জেলা নির্বাচন করুন...' : 'Jump to district...'
                }
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#F5F8FB] border border-slate-200 rounded-lg text-[#182536] placeholder-[#728196] focus:outline-none focus:ring-2 focus:ring-[#1677C8]"
              />
              {searchResults.length > 0 && (
                <div className="absolute left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden z-50">
                  {searchResults.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        setSelectedDistrictId(d.id);
                        setSearchText('');
                      }}
                      className="w-full text-left px-3 py-2 text-xs hover:bg-[#F5F8FB] flex items-center justify-between border-b border-slate-100 last:border-b-0"
                    >
                      <span className="font-medium">{districtName(d)}</span>
                      <span className="text-[#728196]">{d.divisionEn}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {selectedDistrict && (
              <div className="hidden xl:flex items-center gap-2 text-xs text-[#728196] border-l border-slate-200 pl-3 whitespace-nowrap">
                <span>{language === 'bn' ? 'নির্বাচিত জেলা:' : 'Selected:'}</span>
                <span className="font-semibold text-[#101D2C]">
                  {districtName(selectedDistrict)}
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Honest Data Mode & Free Open-Feed Diagnostics */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setStatusOpen((s) => !s);
                  setNotifOpen(false);
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  systemStatus?.openFloodConnected
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                <Database className="w-3.5 h-3.5" />
                <span>
                  {systemStatus?.openFloodConnected ? 'LIVE OPEN FEED' : 'DEMO MODE'}
                </span>
              </button>

              {statusOpen && systemStatus && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-lg p-3.5 text-xs z-50">
                  <div className="font-semibold text-[#101D2C] mb-2">
                    {language === 'bn' ? 'সার্ভিস ও ফ্রি লাইভ ফিড অবস্থা' : 'Free Live Stack & Integrations'}
                  </div>
                  <div className="space-y-1.5 text-[#182536]">
                    <div className="flex justify-between">
                      <span>Open-Meteo GloFAS Rivers</span>
                      <span className={systemStatus.openFloodConnected ? 'text-emerald-700 font-medium' : 'text-amber-700'}>
                        {systemStatus.openFloodConnected ? 'Live (No Key)' : 'Checking...'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Sentinel-1/2 STAC Catalog</span>
                      <span className={systemStatus.openStacConnected ? 'text-emerald-700 font-medium' : 'text-amber-700'}>
                        {systemStatus.openStacConnected ? 'Live (No Key)' : 'Checking...'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Gemini AI Proxy</span>
                      <span className={systemStatus.geminiConfigured ? 'text-emerald-700 font-medium' : 'text-amber-700'}>
                        {systemStatus.geminiConfigured ? 'Connected' : 'Key Missing'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Local Store & Auto-Session</span>
                      <span className="text-emerald-700 font-medium">Active (Zero Setup)</span>
                    </div>
                    <div className="flex justify-between pt-1 border-t border-slate-100">
                      <span className="text-[#728196]">Google Earth Engine SAR</span>
                      <span className={systemStatus.earthEngineConfigured ? 'text-emerald-700 font-medium' : 'text-[#728196]'}>
                        {systemStatus.earthEngineConfigured ? 'Connected' : 'Optional (Ref Polygons)'}
                      </span>
                    </div>
                  </div>
                  <p className="mt-2.5 pt-2 border-t border-slate-100 text-[11px] text-[#728196]">
                    River discharge, upstream rainfall & Sentinel STAC metadata are live from free public APIs. SAR flood extent polygons use verified reference profiles unless GEE is added.
                  </p>
                </div>
              )}
            </div>

            {/* Language Switcher */}
            <button
              type="button"
              onClick={toggleLanguage}
              className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-[#F5F8FB] text-[#101D2C] whitespace-nowrap shrink-0"
            >
              {language === 'en' ? 'বাংলা' : 'EN'}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((n) => !n);
                  setStatusOpen(false);
                }}
                aria-label="Notifications"
                className="relative p-2 rounded-lg border border-slate-200 bg-white hover:bg-[#F5F8FB] text-[#182536]"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#DC5555] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-lg p-3.5 text-xs z-50">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-[#101D2C]">
                      {language === 'bn' ? 'বিজ্ঞপ্তি' : 'Notifications'}
                    </span>
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-[#1677C8] hover:underline text-[11px]"
                    >
                      {language === 'bn' ? 'সব পঠিত' : 'Mark all read'}
                    </button>
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`p-2.5 rounded-lg border ${
                          n.read
                            ? 'bg-white border-slate-100'
                            : 'bg-[#F5F8FB] border-slate-200'
                        }`}
                      >
                        <div className="font-medium text-[#101D2C]">
                          {language === 'bn' ? n.titleBn : n.titleEn}
                        </div>
                        <div className="text-[#728196] mt-0.5">
                          {language === 'bn' ? n.detailBn : n.detailEn}
                        </div>
                        <div className="font-mono text-[10px] text-[#728196] mt-1">
                          {n.timestamp}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile / Sign In */}
            {user ? (
              <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
                <div className="hidden sm:block text-right">
                  <div className="text-xs font-semibold text-[#101D2C] leading-tight">
                    {user.name}
                  </div>
                  <div className="text-[11px] text-[#728196] capitalize">{user.role}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate('/login');
                  }}
                  title={t('signOut')}
                  className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-[#728196] hover:text-[#DC5555]"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#101D2C] text-white text-xs font-medium hover:bg-[#142A40] whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{t('signIn')}</span>
              </Link>
            )}
          </div>
        </header>

        {/* Page Title Header */}
        <div className="bg-white border-b border-slate-200 px-4 lg:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-[#101D2C] tracking-tight">{title}</h1>
            {subtitle && <p className="text-xs text-[#728196] mt-0.5">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-2 text-xs text-[#728196]">
            <Activity className="w-3.5 h-3.5 text-[#16A6A0]" />
            <span>
              {systemStatus?.activeMode === 'LIVE'
                ? t('liveModeLabel')
                : systemStatus?.openFloodConnected
                  ? language === 'bn'
                    ? 'লাইভ ওপেন ফিড (নদী ও স্যাটেলাইট STAC) + ২০২৪ রেফারেন্স পলিগন'
                    : 'LIVE OPEN FEED (GloFAS Rivers + Sentinel STAC) · 2024 SAR Reference Polygons'
                  : t('demoModeLabel')}
            </span>
          </div>
        </div>

        {/* Main Workspace Body */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1480px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
