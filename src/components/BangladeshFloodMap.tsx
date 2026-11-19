import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Crosshair,
  Layers,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import {
  BANGLADESH_RIVERS_GEOJSON,
  DEMO_FLOOD_EXTENT_POLYGONS,
  HISTORICAL_2022_FLOOD_POLYGONS,
  getBangladeshDistrictsGeoJson,
} from '../data/bangladeshGeo';
import { useLanguage } from '../context/LanguageContext';
import type { DistrictRecord, RiskLevel } from '../types';

export type BasemapMode = 'google-satellite' | 'google-hybrid' | 'esri-satellite' | 'standard';

export interface BangladeshFloodMapProps {
  districts: DistrictRecord[];
  selectedDistrictId: string;
  onSelectDistrict: (districtId: string) => void;
  heightClass?: string;
  earthBackdropMode?: boolean;
  externalBasemap?: BasemapMode;
  onBasemapChange?: (mode: BasemapMode) => void;
  focusTrigger?: number;
  onCoordHover?: (coords: { lat: number; lng: number } | null) => void;
}

const BANGLADESH_CENTER: [number, number] = [23.82, 90.35];
const DEFAULT_ZOOM = 7;

function getRiskColor(risk: RiskLevel): string {
  switch (risk) {
    case 'high':
      return '#DC5555';
    case 'moderate':
      return '#E7A23B';
    case 'low':
      return '#1677C8';
    default:
      return '#94A3B8';
  }
}

export function BangladeshFloodMap({
  districts,
  selectedDistrictId,
  onSelectDistrict,
  heightClass = 'h-[560px]',
  earthBackdropMode = false,
  externalBasemap,
  onBasemapChange,
  focusTrigger,
  onCoordHover,
}: BangladeshFloodMapProps) {
  const { language, districtName, divisionName } = useLanguage();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  const basemapLayerRef = useRef<L.TileLayer | null>(null);
  const districtsLayerRef = useRef<L.GeoJSON | null>(null);
  const riversLayerRef = useRef<L.GeoJSON | null>(null);
  const floodLayerRef = useRef<L.GeoJSON | null>(null);
  const historicalLayerRef = useRef<L.GeoJSON | null>(null);
  const sylhetMarkerRef = useRef<L.CircleMarker | null>(null);
  const sylhetRingRef = useRef<L.CircleMarker | null>(null);

  const [internalBasemap, setInternalBasemap] = useState<BasemapMode>(
    earthBackdropMode ? 'google-hybrid' : 'google-satellite'
  );
  const basemap = externalBasemap ?? internalBasemap;
  const setBasemap = (mode: BasemapMode) => {
    setInternalBasemap(mode);
    onBasemapChange?.(mode);
  };

  const [showDistricts, setShowDistricts] = useState(true);
  const [showRiskFill, setShowRiskFill] = useState(!earthBackdropMode);
  const [showRivers, setShowRivers] = useState(true);
  const [showFloodExtent, setShowFloodExtent] = useState(true);
  const [showHistorical2022, setShowHistorical2022] = useState(false);
  const [overlayOpacity, setOverlayOpacity] = useState(earthBackdropMode ? 0.68 : 0.62);
  const [layersOpen, setLayersOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mouseCoords, setMouseCoords] = useState<{ lat: number; lng: number }>({
    lat: 24.8949,
    lng: 91.8687,
  });

  const districtMap = useMemo(
    () => new Map(districts.map((d) => [d.id, d])),
    [districts]
  );

  const filteredDistricts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return districts
      .filter(
        (d) =>
          d.nameEn.toLowerCase().includes(q) ||
          d.nameBn.includes(q) ||
          d.divisionEn.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [districts, searchQuery]);

  // Initialize Leaflet map instance + ResizeObserver for responsive container sizing
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: earthBackdropMode ? [23.85, 90.42] : BANGLADESH_CENTER,
      zoom: DEFAULT_ZOOM,
      minZoom: 6,
      maxZoom: 16,
      zoomControl: false,
      attributionControl: !earthBackdropMode,
      scrollWheelZoom: !earthBackdropMode,
    });

    map.on('mousemove', (e: L.LeafletMouseEvent) => {
      const coords = {
        lat: Number(e.latlng.lat.toFixed(4)),
        lng: Number(e.latlng.lng.toFixed(4)),
      };
      setMouseCoords(coords);
      onCoordHover?.(coords);
    });

    map.on('mouseout', () => {
      onCoordHover?.(null);
    });

    mapRef.current = map;

    const ro = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    ro.observe(containerRef.current);

    setTimeout(() => {
      map.invalidateSize({ animate: false });
    }, 150);

    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, [earthBackdropMode]);

  // Fly to selected district when triggered externally
  useEffect(() => {
    if (!focusTrigger || !mapRef.current) return;
    const rec = districtMap.get(selectedDistrictId);
    if (rec) {
      mapRef.current.flyTo([rec.lat, rec.lng], 9, { duration: 0.7 });
    }
  }, [focusTrigger, selectedDistrictId, districtMap]);

  // Sync Real Google Satellite / Hybrid / Esri / Standard Basemap tiles
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (basemapLayerRef.current) {
      map.removeLayer(basemapLayerRef.current);
    }

    let tileUrl = 'https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}';
    let attribution = 'Satellite Imagery © Google Earth / Maxar / CNES';

    if (basemap === 'google-hybrid') {
      tileUrl = 'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}';
      attribution = 'Satellite & Labels © Google Earth';
    } else if (basemap === 'esri-satellite') {
      tileUrl =
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
      attribution = 'Imagery © Esri & Earthstar Geographics';
    } else if (basemap === 'standard') {
      tileUrl = 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';
      attribution = '© OpenStreetMap contributors · CARTO';
    }

    const layer = L.tileLayer(tileUrl, { attribution, maxZoom: 18 });
    layer.addTo(map);
    layer.bringToBack();
    basemapLayerRef.current = layer;
  }, [basemap]);

  // Sync 64 District Polygons + Risk Choropleth
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (districtsLayerRef.current) {
      map.removeLayer(districtsLayerRef.current);
      districtsLayerRef.current = null;
    }

    if (!showDistricts) return;

    const isSat = basemap !== 'standard';
    const geojson = getBangladeshDistrictsGeoJson();

    const layer = L.geoJSON(geojson, {
      style: (feature) => {
        const id = String(feature?.properties?.id ?? '');
        const rec = districtMap.get(id);
        const isSelected = id === selectedDistrictId;
        const risk = rec?.riskClassification ?? 'unassessed';

        if (earthBackdropMode) {
          return {
            color: isSelected ? '#38BDF8' : 'rgba(226, 232, 240, 0.42)',
            weight: isSelected ? 2.4 : 0.85,
            opacity: 1,
            fillColor: isSelected ? '#1677C8' : '#0EA5E9',
            fillOpacity: isSelected ? 0.24 : rec?.monitored ? 0.09 : 0.02,
          };
        }

        const fillColor = showRiskFill ? getRiskColor(risk) : '#142A40';
        return {
          color: isSelected ? '#38BDF8' : isSat ? 'rgba(226, 232, 240, 0.55)' : '#64748B',
          weight: isSelected ? 2.5 : 1,
          opacity: isSelected ? 1 : 0.72,
          fillColor,
          fillOpacity: showRiskFill
            ? risk === 'unassessed'
              ? 0.06
              : Math.min(0.42, overlayOpacity * 0.52)
            : 0.03,
        };
      },
      onEachFeature: (feature, featureLayer) => {
        const id = String(feature?.properties?.id ?? '');
        const rec = districtMap.get(id);
        if (!rec) return;

        const labelName = districtName(rec);
        const divName = divisionName(rec);
        const extentText =
          rec.detectedFloodExtentKm2 !== null
            ? `${rec.detectedFloodExtentKm2} km² (${rec.affectedPercent}%)`
            : language === 'bn'
            ? 'বিশ্লেষণের অপেক্ষায়'
            : 'Awaiting Analysis';

        featureLayer.bindTooltip(
          `<div style="font-family:var(--font-sans);min-width:140px;">
            <div style="font-weight:600;color:#101D2C;font-size:12px;">${labelName}</div>
            <div style="color:#728196;font-size:11px;">${divName}</div>
            <div style="margin-top:4px;font-family:var(--font-mono);font-size:11px;color:#1677C8;">${extentText}</div>
          </div>`,
          { sticky: true, opacity: 0.96 }
        );

        featureLayer.on('click', () => {
          onSelectDistrict(id);
        });
      },
    });

    layer.addTo(map);
    districtsLayerRef.current = layer;
  }, [
    districts,
    districtMap,
    selectedDistrictId,
    showDistricts,
    showRiskFill,
    overlayOpacity,
    basemap,
    earthBackdropMode,
    language,
    districtName,
    divisionName,
    onSelectDistrict,
  ]);

  // Sync Major River Network
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (riversLayerRef.current) {
      map.removeLayer(riversLayerRef.current);
      riversLayerRef.current = null;
    }

    if (!showRivers) return;

    const layer = L.geoJSON(BANGLADESH_RIVERS_GEOJSON, {
      style: {
        color: earthBackdropMode ? '#2DD4BF' : '#16A6A0',
        weight: earthBackdropMode ? 2.2 : 2.6,
        opacity: 0.86,
      },
      onEachFeature: (feature, fLayer) => {
        const name =
          language === 'bn'
            ? feature?.properties?.nameBn
            : feature?.properties?.nameEn;
        if (name) {
          fLayer.bindTooltip(String(name), { sticky: true });
        }
      },
    });

    layer.addTo(map);
    riversLayerRef.current = layer;
  }, [showRivers, earthBackdropMode, language]);

  // Sync Active Flood Extent Overlay (Sentinel-1 Demo Reference)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (floodLayerRef.current) {
      map.removeLayer(floodLayerRef.current);
      floodLayerRef.current = null;
    }

    if (!showFloodExtent) return;

    const layer = L.geoJSON(DEMO_FLOOD_EXTENT_POLYGONS, {
      style: (feature) => {
        const severity = feature?.properties?.severity;
        return {
          color: severity === 'high' ? '#38BDF8' : '#0EA5E9',
          weight: 1.6,
          fillColor: '#1677C8',
          fillOpacity: overlayOpacity,
        };
      },
      onEachFeature: (feature, fLayer) => {
        const title =
          language === 'bn' ? feature?.properties?.nameBn : feature?.properties?.nameEn;
        const obsDate = feature?.properties?.observationDate ?? '';
        const sensor = feature?.properties?.sensor ?? '';
        fLayer.bindPopup(
          `<div style="font-family:var(--font-sans);max-width:220px;">
            <div style="font-weight:600;color:#101D2C;font-size:13px;">${title}</div>
            <div style="font-size:11px;color:#728196;margin-top:2px;">${sensor}</div>
            <div style="font-size:11px;color:#1677C8;margin-top:4px;font-family:var(--font-mono);">Observed: ${obsDate}</div>
            <div style="font-size:10px;color:#E7A23B;margin-top:4px;font-weight:600;">DEMO REFERENCE EXTENT</div>
          </div>`
        );
      },
    });

    layer.addTo(map);
    floodLayerRef.current = layer;
  }, [showFloodExtent, overlayOpacity, language]);

  // Sync Sylhet / Sunamganj priority focus marker in Earth mode
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (sylhetMarkerRef.current) {
      map.removeLayer(sylhetMarkerRef.current);
      sylhetMarkerRef.current = null;
    }
    if (sylhetRingRef.current) {
      map.removeLayer(sylhetRingRef.current);
      sylhetRingRef.current = null;
    }

    if (!earthBackdropMode) return;

    const outerRing = L.circleMarker([24.94, 91.72], {
      radius: 17,
      color: '#DC5555',
      weight: 1.5,
      opacity: 0.7,
      fillColor: '#DC5555',
      fillOpacity: 0.16,
    }).addTo(map);

    const marker = L.circleMarker([24.94, 91.72], {
      radius: 7,
      color: '#FFFFFF',
      weight: 2,
      fillColor: '#DC5555',
      fillOpacity: 0.95,
    }).addTo(map);

    marker.bindTooltip(
      `<div style="font-family:var(--font-sans);font-size:11px;line-height:1.25;">
        <div style="font-weight:700;color:#FFFFFF;">${
          language === 'bn' ? 'সিলেট · প্লাবন কেন্দ্র' : 'Sylhet · Flood Focus'
        }</div>
        <div style="color:#38BDF8;font-family:var(--font-mono);font-size:10px;">2,512.6 km² SAR Demo</div>
      </div>`,
      {
        permanent: true,
        direction: 'right',
        offset: [12, 0],
        className: 'earth-focus-tooltip',
      }
    );

    marker.on('click', () => {
      onSelectDistrict('sylhet');
      map.flyTo([24.92, 91.68], 9, { duration: 0.7 });
    });

    sylhetRingRef.current = outerRing;
    sylhetMarkerRef.current = marker;
  }, [earthBackdropMode, language, onSelectDistrict]);

  // Sync Historical 2022 Flood Extent Overlay
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (historicalLayerRef.current) {
      map.removeLayer(historicalLayerRef.current);
      historicalLayerRef.current = null;
    }

    if (!showHistorical2022) return;

    const layer = L.geoJSON(HISTORICAL_2022_FLOOD_POLYGONS, {
      style: {
        color: '#E7A23B',
        weight: 2,
        dashArray: '5,4',
        fillColor: '#E7A23B',
        fillOpacity: Math.min(0.42, overlayOpacity * 0.65),
      },
      onEachFeature: (feature, fLayer) => {
        const title =
          language === 'bn' ? feature?.properties?.nameBn : feature?.properties?.nameEn;
        fLayer.bindTooltip(String(title), { sticky: true });
      },
    });

    layer.addTo(map);
    historicalLayerRef.current = layer;
  }, [showHistorical2022, overlayOpacity, language]);

  const handleLocateSelected = () => {
    const map = mapRef.current;
    const rec = districtMap.get(selectedDistrictId);
    if (map && rec) {
      map.flyTo([rec.lat, rec.lng], 9, { duration: 0.7 });
    }
  };

  const handleResetMap = () => {
    const map = mapRef.current;
    if (map) {
      map.flyTo(BANGLADESH_CENTER, DEFAULT_ZOOM, { duration: 0.6 });
    }
  };

  const toggleFullscreen = () => {
    if (!wrapperRef.current) return;
    if (!document.fullscreenElement) {
      wrapperRef.current.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  return (
    <div
      ref={wrapperRef}
      className={`relative w-full overflow-hidden ${
        earthBackdropMode
          ? 'earth-map-container h-full bg-[#07111C]'
          : `rounded-xl border border-slate-200 bg-[#09131F] ${
              isFullscreen ? 'h-screen rounded-none' : heightClass
            }`
      }`}
    >
      {/* Leaflet Satellite Canvas */}
      <div ref={containerRef} className="h-full w-full z-0" />

      {/* Compact Earth Zoom / Reset Control in earthBackdropMode */}
      {earthBackdropMode && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-[400] hidden lg:flex items-center gap-1 bg-[#0B1623]/90 backdrop-blur-md border border-white/15 rounded-lg p-1 text-slate-200">
          <button
            type="button"
            onClick={() => mapRef.current?.zoomIn()}
            title="Zoom in"
            className="w-7 h-7 rounded-md hover:bg-white/10 flex items-center justify-center"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.zoomOut()}
            title="Zoom out"
            className="w-7 h-7 rounded-md hover:bg-white/10 flex items-center justify-center"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleResetMap}
            title="Reset Bangladesh view"
            className="px-2 h-7 rounded-md hover:bg-white/10 flex items-center gap-1 text-[11px] font-medium whitespace-nowrap"
          >
            <RotateCcw className="w-3 h-3 text-[#2DD4BF]" />
            <span>Reset</span>
          </button>
        </div>
      )}

      {/* Search District Control (Dashboard mode) */}
      {!earthBackdropMode && (
        <div className="absolute top-3 left-3 z-[400] w-64 max-w-[calc(100%-5rem)]">
          <div className="relative">
            <Search className="w-4 h-4 text-[#728196] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                language === 'bn' ? 'জেলা খুঁজুন (যেমন: সিলেট)' : 'Search district (e.g., Sylhet)...'
              }
              className="w-full pl-9 pr-3 py-2 text-xs bg-white/95 backdrop-blur-sm border border-slate-300 rounded-lg text-[#182536] placeholder-[#728196] focus:outline-none focus:ring-2 focus:ring-[#1677C8]"
            />
          </div>
          {filteredDistricts.length > 0 && (
            <div className="mt-1 bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden">
              {filteredDistricts.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => {
                    onSelectDistrict(d.id);
                    setSearchQuery('');
                    mapRef.current?.flyTo([d.lat, d.lng], 9, { duration: 0.6 });
                  }}
                  className="w-full text-left px-3 py-2 text-xs hover:bg-[#F5F8FB] flex items-center justify-between border-b border-slate-100 last:border-b-0"
                >
                  <span className="font-medium text-[#182536]">{districtName(d)}</span>
                  <span className="text-[#728196]">{divisionName(d)}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Right Map Action Toolbar (Dashboard mode) */}
      {!earthBackdropMode && (
        <div className="absolute top-3 right-3 z-[400] flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => mapRef.current?.zoomIn()}
            title="Zoom in"
            className="w-9 h-9 bg-white/95 border border-slate-300 rounded-lg flex items-center justify-center text-[#182536] hover:bg-slate-50 transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.zoomOut()}
            title="Zoom out"
            className="w-9 h-9 bg-white/95 border border-slate-300 rounded-lg flex items-center justify-center text-[#182536] hover:bg-slate-50 transition-colors"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleLocateSelected}
            title="Locate selected district"
            className="w-9 h-9 bg-white/95 border border-slate-300 rounded-lg flex items-center justify-center text-[#1677C8] hover:bg-slate-50 transition-colors"
          >
            <Crosshair className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleResetMap}
            title="Reset map extent"
            className="w-9 h-9 bg-white/95 border border-slate-300 rounded-lg flex items-center justify-center text-[#182536] hover:bg-slate-50 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            title="Toggle fullscreen"
            className="w-9 h-9 bg-white/95 border border-slate-300 rounded-lg flex items-center justify-center text-[#182536] hover:bg-slate-50 transition-colors"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setLayersOpen((o) => !o)}
            title="Map layers & opacity"
            className={`w-9 h-9 border rounded-lg flex items-center justify-center transition-colors ${
              layersOpen
                ? 'bg-[#101D2C] text-white border-[#101D2C]'
                : 'bg-white/95 text-[#182536] border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Layers className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Layers & Opacity Control Panel */}
      {!earthBackdropMode && layersOpen && (
        <div className="absolute top-3 right-14 z-[400] w-68 bg-white border border-slate-200 rounded-xl shadow-lg p-3.5 text-xs">
          <div className="font-semibold text-[#101D2C] mb-2.5">
            {language === 'bn' ? 'স্যাটেলাইট ও মানচিত্র স্তর' : 'Satellite & Map Layers'}
          </div>

          <div className="mb-3">
            <div className="text-[11px] font-medium text-[#728196] mb-1.5">
              {language === 'bn' ? 'বেসম্যাপ উৎস' : 'Imagery Basemap'}
            </div>
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#F5F8FB] rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() => setBasemap('google-satellite')}
                className={`py-1.5 px-2 rounded-md font-medium transition-colors text-[11px] ${
                  basemap === 'google-satellite'
                    ? 'bg-white text-[#101D2C] shadow-xs'
                    : 'text-[#728196] hover:text-[#182536]'
                }`}
              >
                Google Sat
              </button>
              <button
                type="button"
                onClick={() => setBasemap('google-hybrid')}
                className={`py-1.5 px-2 rounded-md font-medium transition-colors text-[11px] ${
                  basemap === 'google-hybrid'
                    ? 'bg-white text-[#101D2C] shadow-xs'
                    : 'text-[#728196] hover:text-[#182536]'
                }`}
              >
                Google Hybrid
              </button>
              <button
                type="button"
                onClick={() => setBasemap('esri-satellite')}
                className={`py-1.5 px-2 rounded-md font-medium transition-colors text-[11px] ${
                  basemap === 'esri-satellite'
                    ? 'bg-white text-[#101D2C] shadow-xs'
                    : 'text-[#728196] hover:text-[#182536]'
                }`}
              >
                Esri Imagery
              </button>
              <button
                type="button"
                onClick={() => setBasemap('standard')}
                className={`py-1.5 px-2 rounded-md font-medium transition-colors text-[11px] ${
                  basemap === 'standard'
                    ? 'bg-white text-[#101D2C] shadow-xs'
                    : 'text-[#728196] hover:text-[#182536]'
                }`}
              >
                Vector Map
              </button>
            </div>
          </div>

          <div className="space-y-2 mb-3">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-[#182536]">
                {language === 'bn' ? 'শনাক্তকৃত প্লাবন সীমা' : 'Flood Extent (SAR Demo)'}
              </span>
              <input
                type="checkbox"
                checked={showFloodExtent}
                onChange={(e) => setShowFloodExtent(e.target.checked)}
                className="accent-[#1677C8]"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-[#182536]">
                {language === 'bn' ? '২০২২ ঐতিহাসিক প্লাবন' : 'Historical 2022 Extent'}
              </span>
              <input
                type="checkbox"
                checked={showHistorical2022}
                onChange={(e) => setShowHistorical2022(e.target.checked)}
                className="accent-[#E7A23B]"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-[#182536]">
                {language === 'bn' ? 'ঝুঁকি শ্রেণিবিন্যাস' : 'Risk Classification'}
              </span>
              <input
                type="checkbox"
                checked={showRiskFill}
                onChange={(e) => setShowRiskFill(e.target.checked)}
                className="accent-[#DC5555]"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-[#182536]">
                {language === 'bn' ? '৬৪ জেলা সীমানা' : 'District Boundaries (64)'}
              </span>
              <input
                type="checkbox"
                checked={showDistricts}
                onChange={(e) => setShowDistricts(e.target.checked)}
                className="accent-[#101D2C]"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-[#182536]">
                {language === 'bn' ? 'প্রধান নদ-নদী' : 'Major River Network'}
              </span>
              <input
                type="checkbox"
                checked={showRivers}
                onChange={(e) => setShowRivers(e.target.checked)}
                className="accent-[#16A6A0]"
              />
            </label>
          </div>

          <div>
            <div className="flex items-center justify-between text-[11px] text-[#728196] mb-1">
              <span>{language === 'bn' ? 'স্তরের স্বচ্ছতা' : 'Overlay Opacity'}</span>
              <span className="font-mono tabular-nums">{Math.round(overlayOpacity * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.2}
              max={0.95}
              step={0.05}
              value={overlayOpacity}
              onChange={(e) => setOverlayOpacity(Number(e.target.value))}
              className="w-full accent-[#1677C8]"
            />
          </div>
        </div>
      )}

      {/* Bottom-Left Legend + Coordinate Readout (Dashboard mode) */}
      {!earthBackdropMode && (
        <div className="absolute bottom-3 left-3 z-[400] flex flex-wrap items-center gap-3 bg-white/95 backdrop-blur-sm border border-slate-200 rounded-lg px-3 py-2 text-[11px] text-[#182536]">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-[#1677C8] inline-block" aria-hidden="true" />
            <span>{language === 'bn' ? 'শনাক্তকৃত পানি' : 'Detected Water'}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-[#E7A23B] inline-block" aria-hidden="true" />
            <span>{language === 'bn' ? 'মাঝারি ঝুঁকি / ২০২২' : 'Moderate / Historical'}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-[#DC5555] inline-block" aria-hidden="true" />
            <span>{language === 'bn' ? 'উচ্চ ঝুঁকি' : 'High Exposure'}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-[#94A3B8] inline-block" aria-hidden="true" />
            <span>{language === 'bn' ? 'অমূল্যায়িত' : 'Unassessed'}</span>
          </div>
          <div className="hidden sm:flex items-center gap-1.5 pl-2 border-l border-slate-200 font-mono text-[11px] text-[#728196] tabular-nums">
            <span>
              {mouseCoords.lat.toFixed(4)}° N, {mouseCoords.lng.toFixed(4)}° E
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
