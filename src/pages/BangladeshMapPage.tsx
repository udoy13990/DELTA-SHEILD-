import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CloudRain,
  FileWarning,
  Filter,
  MapPin,
  Search,
  Waves,
} from 'lucide-react';
import { BangladeshFloodMap } from '../components/BangladeshFloodMap';
import { PortalShell } from '../components/PortalShell';
import { useSystem } from '../context/SystemContext';
import { DIVISIONS } from '../data/bangladeshGeo';
import {
  buildDemoRiskProfile,
  getUpazilasForDistrict,
  toBnDigits,
} from '../data/demoFloodData';
import { apiRequest } from '../lib/api';
import type { CommunityFloodReport } from '../types';

type MapFilterMode =
  | 'all'
  | 'high'
  | 'moderate'
  | 'low'
  | 'rivers'
  | 'rainfall'
  | 'community';

export function BangladeshMapPage() {
  const { districts, selectedDistrictId, setSelectedDistrictId } = useSystem();
  const [searchQuery, setSearchQuery] = useState('');
  const [divisionFilter, setDivisionFilter] = useState<string>('all');
  const [filterMode, setFilterMode] = useState<MapFilterMode>('all');
  const [focusTrigger, setFocusTrigger] = useState(0);
  const [communityReports, setCommunityReports] = useState<CommunityFloodReport[]>([]);

  useEffect(() => {
    apiRequest<{ reports: CommunityFloodReport[] }>('/api/community-reports')
      .then((res) => setCommunityReports(res.reports))
      .catch(() => {});
  }, []);

  const filteredDistricts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return districts.filter((d) => {
      if (divisionFilter !== 'all' && d.divisionId !== divisionFilter) return false;
      const profile = buildDemoRiskProfile(d);
      if (filterMode === 'high' && profile.tier !== 'critical' && profile.tier !== 'high') {
        return false;
      }
      if (filterMode === 'moderate' && profile.tier !== 'moderate') return false;
      if (filterMode === 'low' && profile.tier !== 'low') return false;
      if (
        filterMode === 'community' &&
        !communityReports.some((r) => r.districtId === d.id)
      ) {
        return false;
      }
      if (!q) return true;
      const upz = getUpazilasForDistrict(d.id, d.nameBn);
      return (
        d.nameBn.includes(q) ||
        d.nameEn.toLowerCase().includes(q) ||
        upz.some((u) => u.toLowerCase().includes(q))
      );
    });
  }, [districts, divisionFilter, filterMode, searchQuery, communityReports]);

  const selectedDistrict = useMemo(
    () =>
      districts.find((d) => d.id === selectedDistrictId) ??
      filteredDistricts[0] ??
      districts[0],
    [districts, selectedDistrictId, filteredDistricts]
  );

  const selectedProfile = useMemo(
    () => (selectedDistrict ? buildDemoRiskProfile(selectedDistrict) : null),
    [selectedDistrict]
  );

  const districtReports = useMemo(
    () =>
      selectedDistrict
        ? communityReports.filter((r) => r.districtId === selectedDistrict.id)
        : [],
    [communityReports, selectedDistrict]
  );

  const filterTabs: Array<{ id: MapFilterMode; label: string }> = [
    { id: 'all', label: 'সব এলাকা' },
    { id: 'high', label: 'উচ্চ ঝুঁকি' },
    { id: 'moderate', label: 'মাঝারি ঝুঁকি' },
    { id: 'low', label: 'কম ঝুঁকি' },
    { id: 'rivers', label: 'নদীর পানির অবস্থা' },
    { id: 'rainfall', label: 'বৃষ্টিপাত' },
    { id: 'community', label: 'কমিউনিটি রিপোর্ট' },
  ];

  return (
    <PortalShell
      pageTitle="বাংলাদেশের বন্যা পরিস্থিতির মানচিত্র"
      pageSubtitle="৮টি বিভাগ ও ৬৪টি জেলার বন্যা ঝুঁকি, নদী প্রবাহ, বৃষ্টিপাত এবং নাগরিক রিপোর্ট এক মানচিত্রে"
      accentGradient="from-[#102A43] via-[#16B8A6] to-[#32B768]"
      pageContext="flood-map"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Search & Filter Toolbar */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="জেলা বা উপজেলার নাম লিখুন (যেমন: সুনামগঞ্জ, তাহিরপুর)..."
                className="w-full pl-10 pr-3 py-2.5 text-xs sm:text-sm bg-[#F4F8FC] border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#087EBD]"
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={divisionFilter}
                onChange={(e) => setDivisionFilter(e.target.value)}
                aria-label="বিভাগ বাছাই করুন"
                className="w-full px-3 py-2.5 text-xs sm:text-sm bg-[#F4F8FC] border border-slate-200 rounded-xl font-medium text-[#102A43]"
              >
                <option value="all">সকল বিভাগ (৮টি · ৬৪ জেলা)</option>
                {DIVISIONS.map((div) => (
                  <option key={div.id} value={div.id}>
                    {div.nameBn} বিভাগ
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-4 flex items-center justify-between px-3.5 py-2 rounded-xl bg-[#E6F4FC] text-xs text-[#087EBD] font-semibold">
              <span className="inline-flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5" />
                তালিকায় প্রদর্শিত জেলা: {toBnDigits(filteredDistricts.length)}টি
              </span>
              <span>ডেমো ডেটা</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {filterTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  filterMode === tab.id
                    ? 'bg-[#087EBD] text-white shadow-xs'
                    : 'bg-[#F4F8FC] text-[#102A43] border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Map Canvas + Right Detail Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
            <BangladeshFloodMap
              districts={districts}
              selectedDistrictId={selectedDistrict?.id ?? 'sunamganj'}
              onSelectDistrict={(id) => {
                setSelectedDistrictId(id);
                setFocusTrigger((n) => n + 1);
              }}
              heightClass="h-[540px]"
              focusTrigger={focusTrigger}
            />

            {/* Colour Legend */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
              <div className="flex flex-wrap items-center gap-4 text-slate-700">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span className="w-3.5 h-3.5 rounded-xs bg-[#32B768]" /> কম ঝুঁকি
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span className="w-3.5 h-3.5 rounded-xs bg-[#FFC857]" /> মাঝারি ঝুঁকি
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span className="w-3.5 h-3.5 rounded-xs bg-[#FF914D]" /> উচ্চ ঝুঁকি
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span className="w-3.5 h-3.5 rounded-xs bg-[#EF5350]" /> অত্যন্ত উচ্চ ঝুঁকি
                </span>
              </div>
              <span className="text-[11px] text-slate-500">
                ডেমো ডেটা — বাস্তব সময়ের সরকারি তথ্য নয়
              </span>
            </div>
          </div>

          {/* Right District Detail + Filterable List */}
          <div className="lg:col-span-4 space-y-4">
            {selectedDistrict && selectedProfile && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
                  <div>
                    <div className="text-[11px] text-slate-500">
                      {selectedDistrict.divisionBn} বিভাগ · ডেমো পর্যবেক্ষণ
                    </div>
                    <h2 className="text-xl font-bold text-[#102A43]">
                      {selectedDistrict.nameBn} জেলা
                    </h2>
                  </div>
                  <span
                    className="px-3 py-1 rounded-xl text-white text-xs font-bold shrink-0"
                    style={{ backgroundColor: selectedProfile.colorHex }}
                  >
                    {selectedProfile.tierLabelBn}
                  </span>
                </div>

                {filterMode === 'rivers' ? (
                  <div className="p-3.5 rounded-xl bg-[#E6F4FC] border border-[#21A9E8]/30 text-xs space-y-1.5">
                    <div className="font-bold text-[#087EBD] inline-flex items-center gap-1.5">
                      <Waves className="w-4 h-4" /> নদীর পানির বিস্তারিত অবস্থা (ডেমো)
                    </div>
                    <div>নদী: {selectedProfile.riverNameBn}</div>
                    <div>
                      বর্তমান স্তর: <strong>{toBnDigits(selectedProfile.riverLevelM)} মি.</strong> (বিপৎসীমা {toBnDigits(selectedProfile.dangerLevelM)} মি.)
                    </div>
                    <div>প্রবণতা: {selectedProfile.riverTrendBn}</div>
                  </div>
                ) : filterMode === 'rainfall' ? (
                  <div className="p-3.5 rounded-xl bg-[#E6F4FC] border border-[#21A9E8]/30 text-xs space-y-1.5">
                    <div className="font-bold text-[#087EBD] inline-flex items-center gap-1.5">
                      <CloudRain className="w-4 h-4" /> বৃষ্টিপাত সূচক (ডেমো)
                    </div>
                    <div>আগামী ২৪ ঘণ্টায় সম্ভাব্য বৃষ্টি: <strong>{toBnDigits(selectedProfile.rainfallMm24h)} মি.মি.</strong></div>
                    <div>আগামী ৭২ ঘণ্টায় সম্ভাব্য বৃষ্টি: <strong>{toBnDigits(selectedProfile.rainfallMm72h)} মি.মি.</strong></div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="p-3 rounded-xl bg-[#F4F8FC]">
                      <div className="text-slate-500">২৪ ঘণ্টা বৃষ্টিপাত</div>
                      <div className="font-bold text-[#087EBD] text-base mt-0.5 tabular-nums">
                        {toBnDigits(selectedProfile.rainfallMm24h)} মি.মি.
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#F4F8FC]">
                      <div className="text-slate-500">নদীর প্রবণতা</div>
                      <div className="font-bold text-[#102A43] text-base mt-0.5">
                        {selectedProfile.riverTrendBn}
                      </div>
                    </div>
                  </div>
                )}

                <p className="text-xs text-slate-700 leading-relaxed">
                  {selectedProfile.explanationBn}
                </p>

                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200/70 text-xs text-amber-900">
                  <div className="font-bold inline-flex items-center gap-1.5 mb-1">
                    <AlertTriangle className="w-3.5 h-3.5 text-[#FF914D]" />
                    নিরাপত্তা পরামর্শ
                  </div>
                  <p>{selectedProfile.safetyActionsBn[0]}</p>
                </div>

                <div>
                  <div className="text-xs font-bold text-[#102A43] mb-1.5 inline-flex items-center gap-1.5">
                    <FileWarning className="w-3.5 h-3.5 text-[#087EBD]" />
                    এই জেলার কমিউনিটি রিপোর্ট ({toBnDigits(districtReports.length)}টি)
                  </div>
                  {districtReports.length > 0 ? (
                    <div className="space-y-1.5">
                      {districtReports.slice(0, 2).map((r) => (
                        <div
                          key={r.id}
                          className="p-2.5 rounded-xl bg-[#F4F8FC] text-xs border border-slate-200/70"
                        >
                          <div className="font-semibold text-[#102A43]">
                            {r.upazila} · {r.category}
                          </div>
                          <div className="text-slate-600 mt-0.5 line-clamp-2">
                            {r.description}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">
                      এই জেলায় এখনো কোনো কমিউনিটি রিপোর্ট জমা হয়নি।
                    </p>
                  )}
                </div>

                <div className="flex gap-2 pt-1">
                  <Link
                    to={`/dashboard/flood-intelligence?district=${selectedDistrict.id}`}
                    className="flex-1 text-center py-2.5 rounded-xl bg-[#087EBD] text-white text-xs font-bold hover:bg-[#06699E]"
                  >
                    AI বিশ্লেষণ দেখুন
                  </Link>
                  <Link
                    to="/community-reports"
                    className="flex-1 text-center py-2.5 rounded-xl bg-slate-100 text-[#102A43] text-xs font-bold hover:bg-slate-200"
                  >
                    রিপোর্ট পাঠান
                  </Link>
                </div>
              </div>
            )}

            {/* Quick Clickable District List */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <h3 className="text-xs font-bold text-[#102A43] mb-2.5">
                জেলা তালিকা ({toBnDigits(filteredDistricts.length)})
              </h3>
              <div className="max-h-56 overflow-y-auto divide-y divide-slate-100">
                {filteredDistricts.map((d) => {
                  const p = buildDemoRiskProfile(d);
                  const active = d.id === selectedDistrict?.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        setSelectedDistrictId(d.id);
                        setFocusTrigger((n) => n + 1);
                      }}
                      className={`w-full px-2.5 py-2 flex items-center justify-between text-xs text-left rounded-lg transition-colors ${
                        active ? 'bg-[#E6F4FC]' : 'hover:bg-slate-50'
                      }`}
                    >
                      <span className="font-semibold text-[#102A43] inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#087EBD]" />
                        {d.nameBn}
                        <span className="text-[11px] font-normal text-slate-500">
                          ({d.divisionBn})
                        </span>
                      </span>
                      <span
                        className="px-2 py-0.5 rounded-md text-white text-[10px] font-bold"
                        style={{ backgroundColor: p.colorHex }}
                      >
                        {p.tierLabelBn}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
