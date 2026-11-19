import React, { useMemo, useState } from 'react';
import { Calendar, Plus, Radar, Scale, X } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardLayout } from '../components/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useSystem } from '../context/SystemContext';
import { apiRequest } from '../lib/api';

export function HistoricalEventsPage() {
  const { language, districtName } = useLanguage();
  const { user } = useAuth();
  const { events, observations, districts, refreshAll } = useSystem();

  const [eventAId, setEventAId] = useState(events[0]?.id ?? 'evt-2024-sylhet-monsoon');
  const [eventBId, setEventBId] = useState(events[1]?.id ?? 'evt-2022-sylhet-historic');
  const [modalOpen, setModalOpen] = useState(false);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [newEvent, setNewEvent] = useState({
    nameEn: '',
    nameBn: '',
    startDate: '',
    endDate: '',
    peakDate: '',
    affectedDistrictIds: ['sylhet', 'sunamganj'],
    estimatedExtentKm2: '',
    satelliteSensor: 'Sentinel-1A GRD (IW)',
    sourceReference: '',
    summaryEn: '',
  });

  const eventA = useMemo(
    () => events.find((e) => e.id === eventAId) ?? events[0],
    [events, eventAId]
  );
  const eventB = useMemo(
    () => events.find((e) => e.id === eventBId) ?? events[1] ?? events[0],
    [events, eventBId]
  );

  const comparisonChartData = useMemo(() => {
    if (!eventA || !eventB) return [];
    return [
      {
        name: language === 'bn' ? 'শনাক্তকৃত এলাকা (km²)' : 'Estimated Extent (km²)',
        eventA: eventA.estimatedExtentKm2,
        eventB: eventB.estimatedExtentKm2,
      },
      {
        name: language === 'bn' ? 'আওতাভুক্ত জেলা' : 'Affected Districts',
        eventA: eventA.affectedDistrictIds.length * 100,
        eventB: eventB.affectedDistrictIds.length * 100,
      },
    ];
  }, [eventA, eventB, language]);

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      await apiRequest('/api/flood/events', {
        method: 'POST',
        body: JSON.stringify({
          ...newEvent,
          estimatedExtentKm2: Number(newEvent.estimatedExtentKm2),
        }),
      });
      await refreshAll();
      setModalOpen(false);
      setNewEvent({
        nameEn: '',
        nameBn: '',
        startDate: '',
        endDate: '',
        peakDate: '',
        affectedDistrictIds: ['sylhet', 'sunamganj'],
        estimatedExtentKm2: '',
        satelliteSensor: 'Sentinel-1A GRD (IW)',
        sourceReference: '',
        summaryEn: '',
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to create historical event.');
    } finally {
      setSaving(false);
    }
  };

  const getDistrictLabel = (id: string) => {
    const found = districts.find((d) => d.id === id);
    return found ? districtName(found) : id;
  };

  return (
    <DashboardLayout
      title={
        language === 'bn'
          ? 'ঐতিহাসিক বন্যা গোয়েন্দা তথ্য ও তুলনা'
          : 'Historical Flood Intelligence & Comparison'
      }
      subtitle={
        language === 'bn'
          ? 'সিলেট, সুনামগঞ্জ ও যমুনা অববাহিকার ঐতিহাসিক প্লাবন রেকর্ড এবং স্যাটেলাইট পর্যবেক্ষণ।'
          : 'Explore historical flood periods, satellite observation logs, and side-by-side inundation extent comparisons.'
      }
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="text-xs text-[#728196]">
          {language === 'bn'
            ? `মোট ${events.length}টি ঐতিহাসিক বন্যা রেকর্ড · ${observations.length}টি স্যাটেলাইট দৃশ্য`
            : `${events.length} cataloged historical flood events · ${observations.length} reference satellite scenes`}
        </div>
        {user?.role === 'admin' && (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#101D2C] text-white text-xs font-semibold rounded-lg hover:bg-[#142A40]"
          >
            <Plus className="w-4 h-4" />
            <span>{language === 'bn' ? 'নতুন ঐতিহাসিক ঘটনা যোগ করুন' : 'Add Historical Event'}</span>
          </button>
        )}
      </div>

      {/* Dual-Period Comparison Interface */}
      {eventA && eventB && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 mb-6">
          <div className="flex items-center gap-2 mb-4">
            <Scale className="w-5 h-5 text-[#1677C8]" />
            <h2 className="text-base font-semibold text-[#101D2C]">
              {language === 'bn'
                ? 'দুটি ঐতিহাসিক সময়ের তুলনামূলক বিশ্লেষণ'
                : 'Dual-Period Historical Comparison'}
            </h2>
          </div>

          <div className="grid md:grid-cols-2 gap-4 mb-5">
            <div className="bg-[#F5F8FB] border border-slate-200 rounded-lg p-3.5">
              <label className="block text-[11px] font-semibold text-[#1677C8] mb-1.5">
                {language === 'bn' ? 'সময়কাল ক (Period A)' : 'Period A'}
              </label>
              <select
                value={eventAId}
                onChange={(e) => setEventAId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {language === 'bn' ? ev.nameBn : ev.nameEn}
                  </option>
                ))}
              </select>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-[#728196]">Peak Date:</span>{' '}
                  <span className="font-mono font-semibold">{eventA.peakDate}</span>
                </div>
                <div>
                  <span className="text-[#728196]">Extent:</span>{' '}
                  <span className="font-mono font-bold text-[#1677C8] tabular-nums">
                    {eventA.estimatedExtentKm2.toLocaleString()} km²
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-[#F5F8FB] border border-slate-200 rounded-lg p-3.5">
              <label className="block text-[11px] font-semibold text-[#E7A23B] mb-1.5">
                {language === 'bn' ? 'সময়কাল খ (Period B)' : 'Period B'}
              </label>
              <select
                value={eventBId}
                onChange={(e) => setEventBId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {language === 'bn' ? ev.nameBn : ev.nameEn}
                  </option>
                ))}
              </select>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-[#728196]">Peak Date:</span>{' '}
                  <span className="font-mono font-semibold">{eventB.peakDate}</span>
                </div>
                <div>
                  <span className="text-[#728196]">Extent:</span>{' '}
                  <span className="font-mono font-bold text-[#E7A23B] tabular-nums">
                    {eventB.estimatedExtentKm2.toLocaleString()} km²
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-7 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparisonChartData.slice(0, 1)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#728196' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#728196' }} />
                  <Tooltip />
                  <Bar
                    dataKey="eventA"
                    name={language === 'bn' ? eventA.nameBn : eventA.nameEn}
                    fill="#1677C8"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="eventB"
                    name={language === 'bn' ? eventB.nameBn : eventB.nameEn}
                    fill="#E7A23B"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="lg:col-span-5 text-xs space-y-2.5 bg-[#F5F8FB] p-4 rounded-xl border border-slate-200">
              <div className="font-semibold text-[#101D2C]">
                {language === 'bn' ? 'তুলনামূলক সারসংক্ষেপ' : 'Comparative Delta'}
              </div>
              <div className="flex justify-between">
                <span className="text-[#728196]">Extent Difference</span>
                <span className="font-mono font-bold tabular-nums">
                  {(eventA.estimatedExtentKm2 - eventB.estimatedExtentKm2).toFixed(1)} km²
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#728196]">Period A Districts</span>
                <span className="font-mono tabular-nums">{eventA.affectedDistrictIds.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#728196]">Period B Districts</span>
                <span className="font-mono tabular-nums">{eventB.affectedDistrictIds.length}</span>
              </div>
              <p className="text-[11px] text-[#728196] pt-2 border-t border-slate-200">
                {language === 'bn'
                  ? 'বিঃদ্রঃ: বিভিন্ন স্যাটেলাইট অরবিট ও পর্যবেক্ষণ সময়ের কারণে সরাসরি তুলনায় সেন্সর কভারেজ বিবেচনা করা উচিত।'
                  : 'Note: Multi-year comparisons reflect demo reference archives and differing Sentinel-1 acquisition footprints.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Timeline Interface */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-base font-semibold text-[#101D2C]">
            {language === 'bn' ? 'ঘটনাক্রম টাইমলাইন' : 'Historical Flood Event Timeline'}
          </h2>
          {events.map((evt) => (
            <div
              key={evt.id}
              className="bg-white border border-slate-200 rounded-xl p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#728196] mb-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[#101D2C] font-medium tabular-nums">
                  <Calendar className="w-3.5 h-3.5 text-[#1677C8]" />
                  {evt.startDate} → {evt.endDate} (Peak: {evt.peakDate})
                </span>
                <span>{evt.satelliteSensor}</span>
              </div>

              <h3 className="text-base font-bold text-[#101D2C]">
                {language === 'bn' ? evt.nameBn : evt.nameEn}
              </h3>

              <p className="text-xs text-[#728196] mt-2 leading-relaxed">
                {language === 'bn' ? evt.summaryBn : evt.summaryEn}
              </p>

              <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="text-[#182536]">
                  <span className="text-[#728196]">
                    {language === 'bn' ? 'প্রভাবিত জেলা: ' : 'Districts: '}
                  </span>
                  {evt.affectedDistrictIds.map(getDistrictLabel).join(', ')}
                </div>
                <div className="font-mono font-bold text-[#1677C8] tabular-nums">
                  {evt.estimatedExtentKm2.toLocaleString()} km²
                </div>
              </div>
              <div className="mt-2 text-[11px] text-[#728196]">
                Source: {evt.sourceReference}
              </div>
            </div>
          ))}
        </div>

        {/* Satellite Observation Records */}
        <div className="lg:col-span-5">
          <h2 className="text-base font-semibold text-[#101D2C] mb-4">
            {language === 'bn'
              ? 'উপলব্ধ স্যাটেলাইট পর্যবেক্ষণ তালিকা'
              : 'Cataloged Satellite Acquisitions'}
          </h2>
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="divide-y divide-slate-100">
              {observations.map((obs) => (
                <div key={obs.id} className="p-4 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#101D2C]">
                      <Radar className="w-3.5 h-3.5 text-[#16A6A0]" />
                      {obs.mission} · {obs.productType}
                    </span>
                    <span className="font-mono font-semibold text-[#1677C8] tabular-nums">
                      {obs.acquisitionDate}
                    </span>
                  </div>
                  <div className="mt-1.5 text-[#728196] flex flex-wrap gap-x-3 gap-y-1">
                    <span>Pol: {obs.polarization}</span>
                    <span>Orbit: {obs.orbitDirection}</span>
                    <span>Cloud: {obs.cloudCoverPercent}%</span>
                  </div>
                  <div className="mt-1.5 font-mono text-[10px] text-[#728196] truncate">
                    {obs.sceneId}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Add Historical Event Modal (Admin) */}
      {modalOpen && (
        <div className="fixed inset-0 z-[1000] bg-[#101D2C]/60 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-[#101D2C]">
                Add Historical Flood Event
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-[#728196] hover:text-[#101D2C]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateEvent} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Event Name (English)</label>
                <input
                  type="text"
                  required
                  value={newEvent.nameEn}
                  onChange={(e) => setNewEvent({ ...newEvent, nameEn: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Event Name (Bangla)</label>
                <input
                  type="text"
                  value={newEvent.nameBn}
                  onChange={(e) => setNewEvent({ ...newEvent, nameBn: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-medium mb-1">Start Date</label>
                  <input
                    type="date"
                    required
                    value={newEvent.startDate}
                    onChange={(e) => setNewEvent({ ...newEvent, startDate: e.target.value })}
                    className="w-full px-2 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Peak Date</label>
                  <input
                    type="date"
                    required
                    value={newEvent.peakDate}
                    onChange={(e) => setNewEvent({ ...newEvent, peakDate: e.target.value })}
                    className="w-full px-2 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">End Date</label>
                  <input
                    type="date"
                    required
                    value={newEvent.endDate}
                    onChange={(e) => setNewEvent({ ...newEvent, endDate: e.target.value })}
                    className="w-full px-2 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-medium mb-1">Estimated Extent (km²)</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={newEvent.estimatedExtentKm2}
                    onChange={(e) =>
                      setNewEvent({ ...newEvent, estimatedExtentKm2: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Source Reference</label>
                  <input
                    type="text"
                    required
                    value={newEvent.sourceReference}
                    onChange={(e) =>
                      setNewEvent({ ...newEvent, sourceReference: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium mb-1">Summary</label>
                <textarea
                  rows={3}
                  value={newEvent.summaryEn}
                  onChange={(e) => setNewEvent({ ...newEvent, summaryEn: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              {formError && <p className="text-[#DC5555] font-medium">{formError}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-[#101D2C] text-white rounded-lg font-semibold disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
