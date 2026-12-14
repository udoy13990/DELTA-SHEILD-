import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import * as turf from '@turf/turf';
import type { Feature, LineString } from 'geojson';
import type { CommunityReportState, CommunityReportSubmission } from './communityReports';
import {
  buildInitialDistrictRecords,
  DEMO_FLOOD_EXTENT_POLYGONS,
} from '../src/data/bangladeshGeo';
import {
  INITIAL_COMMUNITY_REPORTS,
  INITIAL_DONATION_CAMPAIGNS,
  INITIAL_EMERGENCY_REQUESTS,
  INITIAL_FLOOD_ALERTS,
  INITIAL_VOLUNTEERS,
} from '../src/data/demoFloodData';
import type {
  AuditLogRecord,
  CommunityFloodReport,
  DemoDonationReceipt,
  DistrictRecord,
  DonationCampaignItem,
  EmergencyHelpRequest,
  FarmLocation,
  FarmerAssistanceApplication,
  FarmerClaim,
  FloodAlertItem,
  FloodAnalysisJob,
  FloodEventRecord,
  GeneratedReportRecord,
  ReliefCampaign,
  ResourceDistributionRecord,
  SatelliteObservation,
  UserProfile,
  UserRole,
  VolunteerProfile,
} from '../src/types';

export interface DemoUserRecord extends UserProfile {
  passwordHash: string;
}

export interface StoreState {
  users: DemoUserRecord[];
  districts: DistrictRecord[];
  events: FloodEventRecord[];
  observations: SatelliteObservation[];
  analysisJobs: FloodAnalysisJob[];
  farms: FarmLocation[];
  claims: FarmerClaim[];
  campaigns: ReliefCampaign[];
  assistanceApplications: FarmerAssistanceApplication[];
  distributions: ResourceDistributionRecord[];
  auditLogs: AuditLogRecord[];
  reports: GeneratedReportRecord[];
  communityReports: CommunityFloodReport[];
  communityReportSubmissions: CommunityReportSubmission[];
  emergencyRequests: EmergencyHelpRequest[];
  donationCampaigns: DonationCampaignItem[];
  donationReceipts: DemoDonationReceipt[];
  volunteers: VolunteerProfile[];
  floodAlerts: FloodAlertItem[];
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STATE_FILE = path.join(DATA_DIR, 'deltashield-state.json');

export function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(`deltashield:${password}`).digest('hex');
}

export function assessFarmWithTurf(
  lat: number,
  lng: number,
  district: DistrictRecord | undefined
): FarmLocation['assessment'] {
  if (!district || !district.monitored || !district.latestObservationDate) {
    return {
      status: 'unassessed',
      potentialExposure: 'Not Yet Assessed',
      distanceToFloodKm: null,
      observationDate: null,
      confidence: 'Unassessed',
      recommendedActionEn:
        'Sentinel-1 SAR flood extent analysis has not yet been completed for this district. Monitor local BWDB advisories and check back after an analysis job runs.',
      recommendedActionBn:
        'এই জেলার জন্য এখনো সেন্টিনেল-১ সার প্লাবন বিশ্লেষণ সম্পন্ন হয়নি। স্থানীয় পানি উন্নয়ন বোর্ডের তথ্য অনুসরণ করুন।',
      isDemoData: true,
    };
  }

  const farmPoint = turf.point([lng, lat]);
  let minDistanceKm = Infinity;
  let insideFlood = false;

  for (const poly of DEMO_FLOOD_EXTENT_POLYGONS.features) {
    if (turf.booleanPointInPolygon(farmPoint, poly)) {
      insideFlood = true;
      minDistanceKm = 0;
      break;
    }
    const line = turf.polygonToLine(poly);
    const lineFeature = line.type === 'FeatureCollection' ? line.features[0] : line;
    if (lineFeature && lineFeature.geometry.type === 'LineString') {
      const dist = turf.pointToLineDistance(
        farmPoint,
        lineFeature as Feature<LineString>,
        { units: 'kilometers' }
      );
      if (dist < minDistanceKm) {
        minDistanceKm = dist;
      }
    }
  }

  const roundedDist = Number.isFinite(minDistanceKm) ? Number(minDistanceKm.toFixed(2)) : null;

  if (insideFlood || (roundedDist !== null && roundedDist <= 2.0)) {
    return {
      status: 'assessed',
      potentialExposure: 'High Exposure',
      distanceToFloodKm: roundedDist ?? 0,
      observationDate: district.latestObservationDate,
      confidence: `${district.dataConfidence} (Demo Reference)`,
      recommendedActionEn:
        'Plot lies inside or within 2 km of detected SAR water extent. Secure harvested grain on raised platforms and verify drainage channels; submit field evidence if crop loss occurred.',
      recommendedActionBn:
        'জমিটি শনাক্তকৃত প্লাবন সীমার ভেতরে বা ২ কিমি-এর মধ্যে অবস্থিত। ফসল উঁচু স্থানে সংরক্ষণ করুন এবং ক্ষতি হলে প্রমাণসহ দাবি জমা দিন।',
      isDemoData: true,
    };
  }

  if (roundedDist !== null && roundedDist <= 8.0) {
    return {
      status: 'assessed',
      potentialExposure: 'Moderate Exposure',
      distanceToFloodKm: roundedDist,
      observationDate: district.latestObservationDate,
      confidence: `${district.dataConfidence} (Demo Reference)`,
      recommendedActionEn:
        'Plot is within 8 km of detected surface water expansion. Monitor river stage trends and prepare early harvest contingency if monsoon discharge continues.',
      recommendedActionBn:
        'জমিটি শনাক্তকৃত জলাবদ্ধতা থেকে ৮ কিমি-এর মধ্যে রয়েছে। নদীর পানি বৃদ্ধির প্রবণতা পর্যবেক্ষণ করুন ও আগাম ফসল কাটার প্রস্তুতি রাখুন।',
      isDemoData: true,
    };
  }

  return {
    status: 'assessed',
    potentialExposure: 'Low / Outside Detected Extent',
    distanceToFloodKm: roundedDist,
    observationDate: district.latestObservationDate,
    confidence: `${district.dataConfidence} (Demo Reference)`,
    recommendedActionEn:
      'Location is currently outside detected Sentinel-1 water anomalies. Continue routine monitoring during peak monsoon.',
    recommendedActionBn:
      'বর্তমান সেন্টিনেল-১ পর্যবেক্ষণে জমিটি প্লাবন সীমার বাইরে রয়েছে। বর্ষা মৌসুমে নিয়মিত পর্যবেক্ষণ অব্যাহত রাখুন।',
    isDemoData: true,
  };
}

function createInitialState(): StoreState {
  const districts = buildInitialDistrictRecords();
  const distMap = new Map(districts.map((d) => [d.id, d]));

  const users: DemoUserRecord[] = [
    {
      id: 'usr-admin-1',
      name: 'Dr. Rafiqul Islam',
      email: 'admin@deltashield.bd',
      role: 'admin',
      district: 'dhaka',
      organization: 'DeltaShield Geospatial Operations',
      createdAt: '2026-01-15T09:00:00Z',
      passwordHash: hashPassword('deltashield-demo'),
    },
    {
      id: 'usr-farmer-1',
      name: 'Abdul Karim Mia',
      email: 'farmer@deltashield.bd',
      role: 'farmer',
      district: 'sunamganj',
      organization: 'Tahirpur Boro Farmers Cooperative',
      createdAt: '2026-02-10T11:30:00Z',
      passwordHash: hashPassword('deltashield-demo'),
    },
    {
      id: 'usr-verifier-1',
      name: 'Nusrat Jahan',
      email: 'verifier@deltashield.bd',
      role: 'verifier',
      district: 'sylhet',
      organization: 'Sylhet Regional Field Verification Unit',
      createdAt: '2026-02-14T08:15:00Z',
      passwordHash: hashPassword('deltashield-demo'),
    },
    {
      id: 'usr-contributor-1',
      name: 'Mahmudul Hasan',
      email: 'contributor@deltashield.bd',
      role: 'contributor',
      district: 'sylhet',
      organization: 'Haor Humanitarian Logistics Network',
      createdAt: '2026-02-18T10:00:00Z',
      passwordHash: hashPassword('deltashield-demo'),
    },
    {
      id: 'usr-auditor-1',
      name: 'Farhana Yasmin',
      email: 'auditor@deltashield.bd',
      role: 'auditor',
      district: 'dhaka',
      organization: 'Independent Relief Oversight Panel',
      createdAt: '2026-02-20T14:20:00Z',
      passwordHash: hashPassword('deltashield-demo'),
    },
  ];

  const events: FloodEventRecord[] = [
    {
      id: 'evt-2024-sylhet-monsoon',
      nameEn: 'June 2024 Sylhet & Sunamganj Monsoon Flash Flood',
      nameBn: 'জুন ২০২৪ সিলেট ও সুনামগঞ্জ আকস্মিক মৌসুমি বন্যা',
      startDate: '2024-06-15',
      endDate: '2024-06-28',
      peakDate: '2024-06-20',
      affectedDistrictIds: ['sunamganj', 'sylhet', 'netrokona', 'habiganj', 'moulvibazar'],
      estimatedExtentKm2: 3297.8,
      satelliteSensor: 'Sentinel-1A GRD (VV+VH, 10m)',
      observationCount: 6,
      sourceReference: 'Copernicus Sentinel-1 GRD & BWDB Seasonal Hydrological Bulletin (Demo Reference)',
      summaryEn:
        'Heavy upstream rainfall across Meghalaya and the Surma–Kushiyara catchment drove rapid haor inundation across Sunamganj and Sylhet in mid-June 2024.',
      summaryBn:
        'মেঘালয় ও সুরমা-কুশিয়ারা অববাহিকায় ভারী বর্ষণের ফলে ২০২৪ সালের জুনের মাঝামাঝি সুনামগঞ্জ ও সিলেটের হাওরাঞ্চলে দ্রুত প্লাবন দেখা দেয়।',
      isDemoData: true,
    },
    {
      id: 'evt-2022-sylhet-historic',
      nameEn: 'June 2022 Northeastern Haor Basin Catastrophic Flood',
      nameBn: 'জুন ২০২২ উত্তর-পূর্বাঞ্চলীয় হাওর অববাহিকার ভয়াবহ বন্যা',
      startDate: '2022-06-14',
      endDate: '2022-06-30',
      peakDate: '2022-06-19',
      affectedDistrictIds: ['sunamganj', 'sylhet', 'netrokona', 'kishoreganj', 'habiganj', 'moulvibazar'],
      estimatedExtentKm2: 6455.9,
      satelliteSensor: 'Sentinel-1A/1B GRD + Sentinel-2 Reference',
      observationCount: 9,
      sourceReference: 'UNOSAT / Copernicus EMSR580 & FFWC June 2022 Archive (Demo Reference)',
      summaryEn:
        'One of the most severe recorded floods in northeastern Bangladesh, inundating major portions of Sunamganj and Sylhet districts and isolating transport corridors.',
      summaryBn:
        'উত্তর-পূর্ব বাংলাদেশের অন্যতম ভয়াবহ ঐতিহাসিক বন্যা, যাতে সুনামগঞ্জ ও সিলেটের বিস্তীর্ণ এলাকা ও যোগাযোগ ব্যবস্থা প্লাবিত হয়েছিল।',
      isDemoData: true,
    },
    {
      id: 'evt-2020-jamuna-monsoon',
      nameEn: 'July 2020 Brahmaputra–Jamuna Prolonged Monsoon Flood',
      nameBn: 'জুলাই ২০২০ ব্রহ্মপুত্র-যমুনা দীর্ঘস্থায়ী মৌসুমি বন্যা',
      startDate: '2020-07-10',
      endDate: '2020-08-05',
      peakDate: '2020-07-24',
      affectedDistrictIds: ['kurigram', 'gaibandha', 'jamalpur', 'sirajganj', 'bogura'],
      estimatedExtentKm2: 3910.2,
      satelliteSensor: 'Sentinel-1 GRD (Ascending/Descending)',
      observationCount: 11,
      sourceReference: 'Copernicus Sentinel-1 Archive & FFWC Annual Flood Report 2020 (Demo Reference)',
      summaryEn:
        'Multi-wave monsoon rise along the Brahmaputra–Jamuna corridor causing prolonged charland inundation across Kurigram, Jamalpur, and Sirajganj.',
      summaryBn:
        'ব্রহ্মপুত্র-যমুনা অববাহিকায় একাধিক দফায় পানি বৃদ্ধির ফলে কুড়িগ্রাম, জামালপুর ও সিরাজগঞ্জের চরাঞ্চল দীর্ঘ সময় প্লাবিত ছিল।',
      isDemoData: true,
    },
    {
      id: 'evt-2017-haor-premonsoon',
      nameEn: 'April 2017 Pre-Monsoon Haor Flash Flood',
      nameBn: 'এপ্রিল ২০১৭ প্রাক-মৌসুমি হাওর আকস্মিক বন্যা',
      startDate: '2017-03-29',
      endDate: '2017-04-18',
      peakDate: '2017-04-06',
      affectedDistrictIds: ['sunamganj', 'sylhet', 'netrokona', 'kishoreganj', 'habiganj'],
      estimatedExtentKm2: 2480.0,
      satelliteSensor: 'Sentinel-1A GRD (10m)',
      observationCount: 5,
      sourceReference: 'Copernicus Sentinel-1 Archive & DDM Haor Assessment 2017 (Demo Reference)',
      summaryEn:
        'Early embankment overtopping in late March and April inundated Boro rice haor basins prior to harvest maturity.',
      summaryBn:
        'মার্চের শেষ ও এপ্রিলে আগাম বাঁধ উপচে বোরো ধান কাটার আগেই হাওর অববাহিকা প্লাবিত হয়েছিল।',
      isDemoData: true,
    },
  ];

  const observations: SatelliteObservation[] = [
    {
      id: 'obs-s1a-20240620-syl',
      mission: 'Sentinel-1A',
      productType: 'S1_GRD',
      acquisitionDate: '2024-06-20',
      polarization: 'VV+VH',
      orbitDirection: 'DESCENDING',
      districtIds: ['sunamganj', 'sylhet', 'habiganj', 'moulvibazar'],
      cloudCoverPercent: 94,
      sceneId: 'S1A_IW_GRDH_1SDV_20240620T000412_DEMO',
      status: 'Available',
      isDemoData: true,
    },
    {
      id: 'obs-s1a-20240512-syl',
      mission: 'Sentinel-1A',
      productType: 'S1_GRD',
      acquisitionDate: '2024-05-12',
      polarization: 'VV+VH',
      orbitDirection: 'DESCENDING',
      districtIds: ['sunamganj', 'sylhet', 'habiganj', 'moulvibazar'],
      cloudCoverPercent: 32,
      sceneId: 'S1A_IW_GRDH_1SDV_20240512T000410_DEMO',
      status: 'Reference',
      isDemoData: true,
    },
    {
      id: 'obs-s1a-20240618-jam',
      mission: 'Sentinel-1A',
      productType: 'S1_GRD',
      acquisitionDate: '2024-06-18',
      polarization: 'VV+VH',
      orbitDirection: 'ASCENDING',
      districtIds: ['kurigram', 'jamalpur', 'sirajganj'],
      cloudCoverPercent: 88,
      sceneId: 'S1A_IW_GRDH_1SDV_20240618T121104_DEMO',
      status: 'Available',
      isDemoData: true,
    },
    {
      id: 'obs-s1a-20220619-syl',
      mission: 'Sentinel-1A',
      productType: 'S1_GRD',
      acquisitionDate: '2022-06-19',
      polarization: 'VV+VH',
      orbitDirection: 'DESCENDING',
      districtIds: ['sunamganj', 'sylhet', 'netrokona', 'kishoreganj'],
      cloudCoverPercent: 98,
      sceneId: 'S1A_IW_GRDH_1SDV_20220619T000355_DEMO',
      status: 'Available',
      isDemoData: true,
    },
    {
      id: 'obs-s2a-20240508-syl',
      mission: 'Sentinel-2A',
      productType: 'S2_SR_HARMONIZED',
      acquisitionDate: '2024-05-08',
      polarization: 'Multispectral',
      orbitDirection: 'DESCENDING',
      districtIds: ['sunamganj', 'sylhet'],
      cloudCoverPercent: 14,
      sceneId: 'S2A_MSIL2A_20240508T043701_DEMO',
      status: 'Reference',
      isDemoData: true,
    },
  ];

  const analysisJobs: FloodAnalysisJob[] = [
    {
      id: 'job-s1-sunamganj-2024',
      districtId: 'sunamganj',
      districtName: 'Sunamganj',
      eventId: 'evt-2024-sylhet-monsoon',
      preFloodStart: '2024-05-01',
      preFloodEnd: '2024-05-20',
      postFloodStart: '2024-06-16',
      postFloodEnd: '2024-06-22',
      polarization: 'VH',
      orbitDirection: 'DESCENDING',
      status: 'completed',
      progressPercent: 100,
      currentStep: 'Completed & Verified (Demo Reference)',
      mode: 'DEMO',
      createdAt: '2024-06-20T06:15:00Z',
      completedAt: '2024-06-20T06:16:42Z',
      published: true,
      result: {
        inundatedAreaKm2: 1428.4,
        districtAreaKm2: 3747,
        affectedPercent: 38.1,
        permanentWaterMaskedKm2: 284.2,
        confidenceScore: 0.86,
        uncertaintyNotes: [
          'Seasonal haor wetland vegetation may elevate VH backscatter via double-bounce scattering.',
          'Urban settlements in Sunamganj Pourashava masked against corner-reflector false negatives.',
          'JRC Global Surface Water occurrence >80% excluded to isolate new inundation.',
        ],
        preImageCount: 3,
        postImageCount: 2,
        methodologySummary:
          'Sentinel-1 GRD IW VH descending-orbit log-ratio change detection (-1.8 dB threshold, Refined Lee 3x3 speckle filter) with JRC permanent water & SRTM slope (<5 deg) masking.',
        geojsonFeatureCount: 2,
      },
    },
    {
      id: 'job-s1-sylhet-2024',
      districtId: 'sylhet',
      districtName: 'Sylhet',
      eventId: 'evt-2024-sylhet-monsoon',
      preFloodStart: '2024-05-01',
      preFloodEnd: '2024-05-20',
      postFloodStart: '2024-06-16',
      postFloodEnd: '2024-06-22',
      polarization: 'VH',
      orbitDirection: 'DESCENDING',
      status: 'completed',
      progressPercent: 100,
      currentStep: 'Completed & Verified (Demo Reference)',
      mode: 'DEMO',
      createdAt: '2024-06-20T07:05:00Z',
      completedAt: '2024-06-20T07:06:51Z',
      published: true,
      result: {
        inundatedAreaKm2: 1084.2,
        districtAreaKm2: 3452,
        affectedPercent: 31.4,
        permanentWaterMaskedKm2: 192.6,
        confidenceScore: 0.84,
        uncertaintyNotes: [
          'Dense canopy along northern Jaintiapur foothills introduces radar shadow uncertainty.',
          'Irrigated paddy fields during pre-flood baseline can reduce apparent backscatter delta.',
        ],
        preImageCount: 3,
        postImageCount: 2,
        methodologySummary:
          'Sentinel-1 GRD IW VH descending-orbit change detection with permanent water removal and terrain slope masking.',
        geojsonFeatureCount: 2,
      },
    },
  ];

  const rawFarms: Array<Omit<FarmLocation, 'assessment'>> = [
    {
      id: 'farm-sunamganj-1',
      farmerId: 'usr-farmer-1',
      farmerName: 'Abdul Karim Mia',
      districtId: 'sunamganj',
      upazila: 'Tahirpur',
      unionName: 'Dakshin Sreepur',
      lat: 25.042,
      lng: 91.185,
      landAreaAcres: 2.4,
      cropType: 'Boro / Aman Rice',
      plantingPeriod: 'Jan–May / Jul–Nov',
      contactMasked: '+880 17XX-XXX412',
      createdAt: '2026-03-02T09:00:00Z',
    },
    {
      id: 'farm-sylhet-1',
      farmerId: 'usr-farmer-1',
      farmerName: 'Salma Begum',
      districtId: 'sylhet',
      upazila: 'Companiganj',
      unionName: 'Islampur Paschim',
      lat: 25.045,
      lng: 91.812,
      landAreaAcres: 1.6,
      cropType: 'Aman Rice & Winter Vegetables',
      plantingPeriod: 'Jun–Nov',
      contactMasked: '+880 18XX-XXX890',
      createdAt: '2026-03-05T14:15:00Z',
    },
    {
      id: 'farm-bogura-1',
      farmerId: 'usr-farmer-1',
      farmerName: 'Mizanur Rahman',
      districtId: 'bogura',
      upazila: 'Sariakandi',
      unionName: 'Chandanbaisha',
      lat: 24.885,
      lng: 89.575,
      landAreaAcres: 3.0,
      cropType: 'Jute & Maize',
      plantingPeriod: 'Mar–Jul',
      contactMasked: '+880 19XX-XXX205',
      createdAt: '2026-03-08T10:40:00Z',
    },
  ];

  const farms: FarmLocation[] = rawFarms.map((f) => ({
    ...f,
    assessment: assessFarmWithTurf(f.lat, f.lng, distMap.get(f.districtId)),
  }));

  const claims: FarmerClaim[] = [
    {
      id: 'clm-2024-001',
      farmId: 'farm-sunamganj-1',
      farmerId: 'usr-farmer-1',
      farmerName: 'Abdul Karim Mia',
      districtId: 'sunamganj',
      upazila: 'Tahirpur',
      lat: 25.042,
      lng: 91.185,
      cropType: 'Boro / Aman Rice',
      landAreaAcres: 2.4,
      reportedEventDate: '2024-06-19',
      description:
        'Submerged seedbed and early transplanted Aman plots near Tanguar Haor southern embankment following 4 days of continuous water rise.',
      evidenceFiles: [
        {
          name: 'tahirpur_plot_inundation_01.jpg',
          mimeType: 'image/jpeg',
          sizeKb: 420,
          uploadedAt: '2024-06-21T08:12:00Z',
        },
        {
          name: 'union_land_registry_extract.pdf',
          mimeType: 'application/pdf',
          sizeKb: 185,
          uploadedAt: '2024-06-21T08:13:00Z',
        },
      ],
      satelliteContext: {
        nearestFloodDistanceKm: 0,
        districtFloodPercent: 38.1,
        observationDate: '2024-06-20',
        supportingNote:
          'Plot coordinates intersect Sentinel-1A Demo Reference flood extent polygon (Tanguar & Tahirpur Haor Basin). Satellite presence supports exposure; physical loss verified by field team.',
      },
      fieldVerificationNotes:
        'Field Verifier inspected plot on 2024-06-24; confirmed ~70cm standing water across 2.1 acres.',
      status: 'Under Review',
      createdAt: '2024-06-21T08:15:00Z',
      updatedAt: '2024-06-24T15:30:00Z',
      auditTrail: [
        {
          id: 'aud-clm-1',
          timestamp: '2024-06-21T08:15:00Z',
          actorName: 'Abdul Karim Mia',
          actorRole: 'farmer',
          fromStatus: 'New',
          toStatus: 'Submitted',
          note: 'Farmer submitted claim with geotagged photo and land registry extract.',
        },
        {
          id: 'aud-clm-2',
          timestamp: '2024-06-24T15:30:00Z',
          actorName: 'Nusrat Jahan',
          actorRole: 'verifier',
          fromStatus: 'Submitted',
          toStatus: 'Under Review',
          note: 'Cross-referenced with 2024-06-20 Sentinel-1 extent and logged field visit measurement.',
        },
      ],
    },
    {
      id: 'clm-2024-002',
      farmId: 'farm-sylhet-1',
      farmerId: 'usr-farmer-1',
      farmerName: 'Salma Begum',
      districtId: 'sylhet',
      upazila: 'Companiganj',
      lat: 25.045,
      lng: 91.812,
      cropType: 'Aman Rice & Winter Vegetables',
      landAreaAcres: 1.6,
      reportedEventDate: '2024-06-20',
      description:
        'Floodwater from Surma tributaries entered vegetable nursery plots adjacent to Islampur Paschim road.',
      evidenceFiles: [
        {
          name: 'companiganj_nursery_flood.jpg',
          mimeType: 'image/jpeg',
          sizeKb: 380,
          uploadedAt: '2024-06-22T11:00:00Z',
        },
      ],
      satelliteContext: {
        nearestFloodDistanceKm: 0,
        districtFloodPercent: 31.4,
        observationDate: '2024-06-20',
        supportingNote:
          'Plot sits inside Companiganj–Gowainghat SAR flood zone. Awaiting physical verification checklist.',
      },
      fieldVerificationNotes: 'Verified by Sylhet Regional Unit in coordination with Upazila Agriculture Office.',
      decisionExplanation:
        'Verified after matching Sentinel-1 inundation overlap (2024-06-20), timestamped field photographs, and Upazila agriculture officer countersignature.',
      status: 'Verified',
      createdAt: '2024-06-22T11:05:00Z',
      updatedAt: '2024-06-27T16:45:00Z',
      auditTrail: [
        {
          id: 'aud-clm-3',
          timestamp: '2024-06-22T11:05:00Z',
          actorName: 'Salma Begum',
          actorRole: 'farmer',
          fromStatus: 'New',
          toStatus: 'Submitted',
          note: 'Initial claim submitted for Companiganj vegetable nursery.',
        },
        {
          id: 'aud-clm-4',
          timestamp: '2024-06-25T10:10:00Z',
          actorName: 'Nusrat Jahan',
          actorRole: 'verifier',
          fromStatus: 'Submitted',
          toStatus: 'Under Review',
          note: 'Assigned field inspection.',
        },
        {
          id: 'aud-clm-5',
          timestamp: '2024-06-27T16:45:00Z',
          actorName: 'Dr. Rafiqul Islam',
          actorRole: 'admin',
          fromStatus: 'Under Review',
          toStatus: 'Verified',
          note: 'Approved for seed recovery support based on field inspection and SAR exposure evidence.',
        },
      ],
    },
  ];

  const campaigns: ReliefCampaign[] = [
    {
      id: 'cmp-2024-haor-seed',
      titleEn: 'Sunamganj & Sylhet Monsoon Seed & Food Grain Relief',
      titleBn: 'সুনামগঞ্জ ও সিলেট হাওর বীজ ও খাদ্য সহায়তা',
      objectiveEn:
        'Deliver emergency dry food rations, water purification kits, and post-recession Aman seedlings to exposed haor unions.',
      objectiveBn:
        'ক্ষতিগ্রস্ত হাওর অঞ্চলের কৃষকদের জন্য জরুরি শুকনো খাবার, বিশুদ্ধ পানি ও আমন ধানের চারা সহায়তা।',
      targetDistrictIds: ['sunamganj', 'sylhet', 'netrokona', 'habiganj'],
      resourceCategory: 'Emergency Ration & Seed Kits',
      resourceCategoryBn: 'ধানের বীজ, সার ও জরুরি খাদ্য প্যাকেট',
      eligibilityEn: 'Registered flood-affected farmers in Sylhet & Sunamganj basin',
      eligibilityBn: 'বন্যায় ফসল ক্ষতিগ্রস্ত নিবন্ধিত কৃষক পরিবার (সুনামগঞ্জ ও সিলেট)',
      deadlineDate: '২০২৬-১২-১৫',
      allocatedUnits: 5000,
      unitLabel: 'Household Kits',
      distributedUnits: 3420,
      status: 'Active',
      createdAt: '2024-06-21T09:00:00Z',
      createdBy: 'Dr. Rafiqul Islam',
      isDemoData: true,
    },
    {
      id: 'cmp-2024-jamuna-shelter',
      titleEn: 'Jamuna Charland Solar & Hygiene Relief Package',
      titleBn: 'যমুনা চরাঞ্চল কৃষি পুনর্বাসন ও স্বাস্থ্য সহায়তা',
      objectiveEn:
        'Supply portable solar lanterns and oral rehydration packs for riverine char communities in Kurigram and Sirajganj.',
      objectiveBn:
        'কুড়িগ্রাম ও সিরাজগঞ্জের চরাঞ্চলের কৃষক পরিবারের জন্য সোলার বাতি, বিশুদ্ধ পানি ও সার-বীজ সহায়তা।',
      targetDistrictIds: ['kurigram', 'sirajganj', 'jamalpur', 'gaibandha'],
      resourceCategory: 'Hygiene & Solar Kits',
      resourceCategoryBn: 'সোলার লণ্ঠন, স্বাস্থ্য সুরক্ষা সামগ্রী ও সবজি বীজ',
      eligibilityEn: 'Riverine char farmers with submerged crop land',
      eligibilityBn: 'নদী তীরবর্তী ও চরাঞ্চলের ক্ষতিগ্রস্ত ক্ষুদ্র ও প্রান্তিক কৃষক',
      deadlineDate: '২০২৬-১২-২০',
      allocatedUnits: 2500,
      unitLabel: 'Packages',
      distributedUnits: 1450,
      status: 'Active',
      createdAt: '2024-06-23T12:00:00Z',
      createdBy: 'Dr. Rafiqul Islam',
      isDemoData: true,
    },
  ];

  const distributions: ResourceDistributionRecord[] = [
    {
      id: 'dist-rec-001',
      campaignId: 'cmp-2024-haor-seed',
      timestamp: '2024-06-22T14:20:00Z',
      locationDistrict: 'Sunamganj',
      locationUpazila: 'Tahirpur',
      resourceCategory: 'Emergency Ration & Seed Kits',
      quantity: 1200,
      unitLabel: 'Household Kits',
      responsibleAccount: 'Mahmudul Hasan (Logistics)',
      verificationStatus: 'Verified',
      evidenceReference: 'WAYBILL-SNG-2024-104.pdf',
      verifiedBy: 'Farhana Yasmin',
      verifiedAt: '2024-06-23T10:15:00Z',
    },
    {
      id: 'dist-rec-002',
      campaignId: 'cmp-2024-haor-seed',
      timestamp: '2024-06-24T11:45:00Z',
      locationDistrict: 'Sylhet',
      locationUpazila: 'Companiganj',
      resourceCategory: 'Emergency Ration & Seed Kits',
      quantity: 1320,
      unitLabel: 'Household Kits',
      responsibleAccount: 'Mahmudul Hasan (Logistics)',
      verificationStatus: 'Verified',
      evidenceReference: 'WAYBILL-SYL-2024-219.pdf',
      verifiedBy: 'Farhana Yasmin',
      verifiedAt: '2024-06-25T09:30:00Z',
    },
    {
      id: 'dist-rec-003',
      campaignId: 'cmp-2024-haor-seed',
      timestamp: '2024-06-26T16:10:00Z',
      locationDistrict: 'Sunamganj',
      locationUpazila: 'Jamalganj',
      resourceCategory: 'Emergency Ration & Seed Kits',
      quantity: 900,
      unitLabel: 'Household Kits',
      responsibleAccount: 'Mahmudul Hasan (Logistics)',
      verificationStatus: 'Pending Audit',
      evidenceReference: 'DISPATCH-SNG-2024-308.pdf',
    },
    {
      id: 'dist-rec-004',
      campaignId: 'cmp-2024-jamuna-shelter',
      timestamp: '2024-06-25T13:00:00Z',
      locationDistrict: 'Kurigram',
      locationUpazila: 'Chilmari',
      resourceCategory: 'Hygiene & Solar Kits',
      quantity: 1450,
      unitLabel: 'Packages',
      responsibleAccount: 'Mahmudul Hasan (Logistics)',
      verificationStatus: 'Verified',
      evidenceReference: 'WAYBILL-KRG-2024-088.pdf',
      verifiedBy: 'Farhana Yasmin',
      verifiedAt: '2024-06-26T11:20:00Z',
    },
  ];

  const auditLogs: AuditLogRecord[] = [
    {
      id: 'log-001',
      timestamp: '2024-06-20T07:10:00Z',
      actorName: 'Dr. Rafiqul Islam',
      actorRole: 'admin',
      action: 'PUBLISH_ANALYSIS',
      entityType: 'flood_analysis',
      entityId: 'job-s1-sunamganj-2024',
      details: 'Published Sentinel-1A Demo Reference flood extent for Sunamganj (1,428.4 km²).',
    },
    {
      id: 'log-002',
      timestamp: '2024-06-23T10:15:00Z',
      actorName: 'Farhana Yasmin',
      actorRole: 'auditor',
      action: 'VERIFY_DISTRIBUTION',
      entityType: 'resource_distribution',
      entityId: 'dist-rec-001',
      details: 'Audited waybill WAYBILL-SNG-2024-104.pdf for 1,200 Household Kits in Tahirpur.',
    },
    {
      id: 'log-003',
      timestamp: '2024-06-27T16:45:00Z',
      actorName: 'Dr. Rafiqul Islam',
      actorRole: 'admin',
      action: 'VERIFY_CLAIM',
      entityType: 'farmer_claim',
      entityId: 'clm-2024-002',
      details: 'Marked claim clm-2024-002 as Verified after field verification report and SAR overlap review.',
    },
  ];

  const reports: GeneratedReportRecord[] = [
    {
      id: 'rpt-2024-sunamganj',
      reportType: 'District Flood Analysis',
      title: 'Sunamganj District Sentinel-1 SAR Potential Flood Exposure Report',
      generatedAt: '2024-06-20T08:00:00Z',
      generatedBy: 'Dr. Rafiqul Islam',
      geographicArea: 'Sunamganj District, Sylhet Division (3,747 km²)',
      observationPeriod: 'Pre-flood: 2024-05-01 to 2024-05-20 | Post-flood: 2024-06-16 to 2024-06-22',
      dataSource: 'COPERNICUS/S1_GRD (Demo Reference Profile) & JRC Global Surface Water',
      methodology:
        'Descending-orbit VH backscatter change detection with 3x3 Refined Lee speckle reduction and JRC >80% permanent water masking.',
      keyFindings: [
        'Potential newly inundated area estimated at 1,428.4 km² (38.1% of district land area).',
        'Permanent water bodies (284.2 km²) were masked out to prevent double-counting rivers and haor cores.',
        'Highest concentration detected in Tahirpur, Jamalganj, and Chhatak sub-basins.',
      ],
      limitations: [
        'Demo Reference dataset — not an official government emergency alert.',
        'Emergent haor vegetation may alter radar double-bounce returns and require field verification.',
      ],
      verificationStatus: 'Verified (Demo Reference)',
      isDemoData: true,
    },
  ];

  return {
    users,
    districts,
    events,
    observations,
    analysisJobs,
    farms,
    claims,
    campaigns,
    assistanceApplications: [],
    distributions,
    auditLogs,
    reports,
    communityReports: INITIAL_COMMUNITY_REPORTS.map((r) => ({ ...r })),
    communityReportSubmissions: [],
    emergencyRequests: INITIAL_EMERGENCY_REQUESTS.map((r) => ({ ...r })),
    donationCampaigns: INITIAL_DONATION_CAMPAIGNS.map((c) => ({ ...c })),
    donationReceipts: [],
    volunteers: INITIAL_VOLUNTEERS.map((v) => ({ ...v, skills: [...v.skills] })),
    floodAlerts: INITIAL_FLOOD_ALERTS.map((a) => ({
      ...a,
      recommendedActionsBn: [...a.recommendedActionsBn],
    })),
  };
}

class DeltaShieldStore {
  private state: StoreState;

  constructor() {
    this.state = this.loadState();
  }

  private loadState(): StoreState {
    try {
      if (fs.existsSync(STATE_FILE)) {
        const raw = fs.readFileSync(STATE_FILE, 'utf-8');
        const parsed = JSON.parse(raw) as StoreState;
        if (parsed && Array.isArray(parsed.districts) && parsed.districts.length === 64) {
          const initial = createInitialState();
          const defaultCampMap = new Map(initial.campaigns.map((c) => [c.id, c]));
          parsed.assistanceApplications = Array.isArray(parsed.assistanceApplications)
            ? parsed.assistanceApplications
            : [];
          parsed.campaigns = (parsed.campaigns ?? []).map((c) => {
            const def = defaultCampMap.get(c.id);
            return def
              ? {
                  ...c,
                  titleBn: def.titleBn,
                  objectiveBn: def.objectiveBn,
                  resourceCategoryBn: c.resourceCategoryBn ?? def.resourceCategoryBn,
                  eligibilityEn: c.eligibilityEn ?? def.eligibilityEn,
                  eligibilityBn: c.eligibilityBn ?? def.eligibilityBn,
                  deadlineDate: c.deadlineDate ?? def.deadlineDate,
                }
              : c;
          });
          parsed.communityReports = Array.isArray(parsed.communityReports)
            ? parsed.communityReports
            : initial.communityReports;
          parsed.communityReportSubmissions = Array.isArray(parsed.communityReportSubmissions)
            ? parsed.communityReportSubmissions
            : [];
          parsed.emergencyRequests = Array.isArray(parsed.emergencyRequests)
            ? parsed.emergencyRequests
            : initial.emergencyRequests;
          parsed.donationCampaigns =
            Array.isArray(parsed.donationCampaigns) && parsed.donationCampaigns.length > 0
              ? parsed.donationCampaigns
              : initial.donationCampaigns;
          parsed.donationReceipts = Array.isArray(parsed.donationReceipts)
            ? parsed.donationReceipts
            : [];
          parsed.volunteers =
            Array.isArray(parsed.volunteers) && parsed.volunteers.length > 0
              ? parsed.volunteers
              : initial.volunteers;
          parsed.floodAlerts =
            Array.isArray(parsed.floodAlerts) && parsed.floodAlerts.length > 0
              ? parsed.floodAlerts
              : initial.floodAlerts;
          return parsed;
        }
      }
    } catch {
      // Fallback cleanly to initial seed
    }
    const initial = createInitialState();
    this.saveState(initial);
    return initial;
  }

  private saveState(stateToSave: StoreState = this.state, strict = false): void {
    const temporaryFile = `${STATE_FILE}.${crypto.randomUUID()}.tmp`;
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(temporaryFile, JSON.stringify(stateToSave, null, 2), {
        encoding: 'utf-8', mode: 0o600, flag: 'wx',
      });
      fs.renameSync(temporaryFile, STATE_FILE);
    } catch (error) {
      try { fs.rmSync(temporaryFile, { force: true }); } catch { /* Best-effort cleanup. */ }
      if (strict) throw error;
      // Older demo workflows still allow an in-memory fallback.
    }
  }

  getState(): StoreState {
    return this.state;
  }

  persist(): void {
    this.saveState();
  }

  updateCommunityReports<T>(update: (draft: CommunityReportState) => T): T {
    const draft: CommunityReportState = structuredClone({
      communityReports: this.state.communityReports,
      communityReportSubmissions: this.state.communityReportSubmissions,
      auditLogs: this.state.auditLogs,
    });
    const result = update(draft);
    // Commit the report, retry key and audit entry together. A failed write must
    // leave memory untouched and must not produce a successful API receipt.
    this.saveState({ ...this.state, ...draft }, true);
    Object.assign(this.state, draft);
    return result;
  }

  addAuditLog(entry: Omit<AuditLogRecord, 'id' | 'timestamp'>): AuditLogRecord {
    const record: AuditLogRecord = {
      id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString(),
      ...entry,
    };
    this.state.auditLogs.unshift(record);
    this.persist();
    return record;
  }

  sanitizeUser(user: DemoUserRecord): UserProfile {
    const { passwordHash: _ignored, ...safe } = user;
    return safe;
  }

  findUserByEmail(email: string): DemoUserRecord | undefined {
    return this.state.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  }

  findUserById(id: string): DemoUserRecord | undefined {
    return this.state.users.find((u) => u.id === id);
  }

  createUser(input: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    district?: string;
    organization?: string;
  }): UserProfile {
    const user: DemoUserRecord = {
      id: `usr-${Date.now()}`,
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      role: input.role,
      district: input.district,
      organization: input.organization,
      createdAt: new Date().toISOString(),
      passwordHash: hashPassword(input.password),
    };
    this.state.users.push(user);
    this.persist();
    return this.sanitizeUser(user);
  }
}

export const store = new DeltaShieldStore();
