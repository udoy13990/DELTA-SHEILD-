import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';
import type {
  DistrictRecord,
  FloodEventRecord,
  LiveTelemetrySummary,
  SatelliteObservation,
  SystemIntegrationStatus,
} from '../types';

export interface PlatformNotification {
  id: string;
  titleEn: string;
  titleBn: string;
  detailEn: string;
  detailBn: string;
  timestamp: string;
  read: boolean;
}

interface SystemContextValue {
  districts: DistrictRecord[];
  events: FloodEventRecord[];
  observations: SatelliteObservation[];
  systemStatus: SystemIntegrationStatus | null;
  liveTelemetry: LiveTelemetrySummary | null;
  selectedDistrictId: string;
  setSelectedDistrictId: (id: string) => void;
  loadingData: boolean;
  refreshAll: () => Promise<void>;
  refreshLiveTelemetry: (force?: boolean) => Promise<void>;
  notifications: PlatformNotification[];
  markAllNotificationsRead: () => void;
}

const SystemContext = createContext<SystemContextValue | null>(null);

const INITIAL_NOTIFICATIONS: PlatformNotification[] = [
  {
    id: 'notif-1',
    titleEn: 'Live GloFAS & Sentinel-1 STAC Connected',
    titleBn: 'লাইভ GloFAS ও সেন্টিনেল-১ STAC যুক্ত',
    detailEn: 'Real-time Bangladesh river discharge (Copernicus GloFAS) and Sentinel-1 scenes active with zero paid keys.',
    detailBn: 'কোনো পেইড কী ছাড়াই রিয়েল-টাইম নদ-নদীর প্রবাহ ও সেন্টিনেল-১ স্যাটেলাইট দৃশ্য সক্রিয়।',
    timestamp: 'Live Feed Active',
    read: false,
  },
  {
    id: 'notif-2',
    titleEn: 'Field Verification Pending',
    titleBn: 'মাঠ পর্যায়ের যাচাই অপেক্ষমাণ',
    detailEn: 'Claim clm-2024-001 (Tahirpur, Sunamganj) is under review with satellite overlap context.',
    detailBn: 'তাহিরপুর, সুনামগঞ্জের দাবি (clm-2024-001) পর্যালোচনাধীন রয়েছে।',
    timestamp: '2024-06-24 15:30 UTC',
    read: false,
  },
  {
    id: 'notif-3',
    titleEn: 'Relief Dispatch Pending Audit',
    titleBn: 'ত্রাণ বিতরণ নিরীক্ষা বাকি',
    detailEn: '900 Household Kits logged in Jamalganj awaiting independent auditor verification.',
    detailBn: 'জামালগঞ্জে ৯০০টি কিট বিতরণের তথ্য নিরীক্ষকের যাচাইয়ের অপেক্ষায় রয়েছে।',
    timestamp: '2024-06-26 16:10 UTC',
    read: false,
  },
];

export function SystemProvider({ children }: { children: React.ReactNode }) {
  const [districts, setDistricts] = useState<DistrictRecord[]>([]);
  const [events, setEvents] = useState<FloodEventRecord[]>([]);
  const [observations, setObservations] = useState<SatelliteObservation[]>([]);
  const [systemStatus, setSystemStatus] = useState<SystemIntegrationStatus | null>(null);
  const [liveTelemetry, setLiveTelemetry] = useState<LiveTelemetrySummary | null>(null);
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>('sunamganj');
  const [loadingData, setLoadingData] = useState(true);
  const [notifications, setNotifications] = useState<PlatformNotification[]>(INITIAL_NOTIFICATIONS);

  const refreshLiveTelemetry = useCallback(async (force = false) => {
    try {
      const liveRes = await apiRequest<LiveTelemetrySummary>(
        `/api/live/telemetry${force ? '?refresh=1' : ''}`
      );
      setLiveTelemetry(liveRes);
    } catch {
      // Keep previous telemetry on transient network error
    }
  }, []);

  const refreshAll = useCallback(async () => {
    try {
      // Populate each successful source immediately: an unavailable telemetry
      // provider must not prevent district selectors or report forms from loading.
      const results = await Promise.allSettled([
        apiRequest<{ districts: DistrictRecord[] }>('/api/flood/districts', { timeoutMs: 15000 })
          .then(res => setDistricts(res.districts)),
        apiRequest<{ events: FloodEventRecord[] }>('/api/flood/events', { timeoutMs: 15000 })
          .then(res => setEvents(res.events)),
        apiRequest<{ observations: SatelliteObservation[] }>('/api/satellite/observations', { timeoutMs: 15000 })
          .then(res => setObservations(res.observations)),
        apiRequest<SystemIntegrationStatus>('/api/system/status', { timeoutMs: 20000 })
          .then(setSystemStatus),
        apiRequest<LiveTelemetrySummary>('/api/live/telemetry', { timeoutMs: 30000 })
          .then(setLiveTelemetry),
      ]);
      for (const result of results) {
        if (result.status === 'rejected') console.error('DeltaShield data source unavailable:', result.reason);
      }
    } catch (err) {
      console.error('Failed to refresh DeltaShield data:', err);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  return (
    <SystemContext.Provider
      value={{
        districts,
        events,
        observations,
        systemStatus,
        liveTelemetry,
        selectedDistrictId,
        setSelectedDistrictId,
        loadingData,
        refreshAll,
        refreshLiveTelemetry,
        notifications,
        markAllNotificationsRead,
      }}
    >
      {children}
    </SystemContext.Provider>
  );
}

export function useSystem() {
  const ctx = useContext(SystemContext);
  if (!ctx) throw new Error('useSystem must be used within SystemProvider');
  return ctx;
}
