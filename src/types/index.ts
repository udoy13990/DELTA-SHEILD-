export type Language = 'en' | 'bn';

export type UserRole = 'farmer' | 'contributor' | 'verifier' | 'admin' | 'auditor';

export type DataMode = 'DEMO' | 'LIVE';

export type RiskLevel = 'high' | 'moderate' | 'low' | 'unassessed';

export type JobStatus = 'queued' | 'processing' | 'completed' | 'failed';

export type ClaimStatus =
  | 'Submitted'
  | 'Under Review'
  | 'Evidence Required'
  | 'Verified'
  | 'Assistance Approved'
  | 'Rejected';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  district?: string;
  organization?: string;
  createdAt: string;
}

export interface DivisionInfo {
  id: string;
  nameEn: string;
  nameBn: string;
  center: [number, number];
}

export interface DistrictRecord {
  id: string;
  nameEn: string;
  nameBn: string;
  divisionId: string;
  divisionEn: string;
  divisionBn: string;
  lat: number;
  lng: number;
  areaKm2: number;
  populationRef: number; // BBS 2022 Census reference
  populationSource: string;
  monitored: boolean;
  latestObservationDate: string | null;
  detectedFloodExtentKm2: number | null;
  affectedPercent: number | null;
  potentiallyExposedPop: number | null;
  riskClassification: RiskLevel;
  dataConfidence: 'High' | 'Moderate' | 'Preliminary' | 'Unassessed';
  dataSourceLabel: string;
  isDemoData: boolean;
  historicalPeakKm2: number | null;
  historicalPeakYear: number | null;
  summaryNoteEn: string;
  summaryNoteBn: string;
}

export interface FloodEventRecord {
  id: string;
  nameEn: string;
  nameBn: string;
  startDate: string;
  endDate: string;
  peakDate: string;
  affectedDistrictIds: string[];
  estimatedExtentKm2: number;
  satelliteSensor: string;
  observationCount: number;
  sourceReference: string;
  summaryEn: string;
  summaryBn: string;
  isDemoData: boolean;
  createdBy?: string;
}

export interface SatelliteObservation {
  id: string;
  mission: 'Sentinel-1A' | 'Sentinel-1B' | 'Sentinel-2A' | 'Sentinel-2B';
  productType: 'S1_GRD' | 'S2_SR_HARMONIZED';
  acquisitionDate: string;
  polarization: 'VV+VH' | 'VV' | 'Multispectral';
  orbitDirection: 'ASCENDING' | 'DESCENDING';
  districtIds: string[];
  cloudCoverPercent: number;
  sceneId: string;
  status: 'Available' | 'Reference';
  isDemoData: boolean;
}

export interface FloodAnalysisJob {
  id: string;
  districtId: string;
  districtName: string;
  eventId?: string;
  preFloodStart: string;
  preFloodEnd: string;
  postFloodStart: string;
  postFloodEnd: string;
  polarization: 'VH' | 'VV' | 'VV+VH';
  orbitDirection: 'ASCENDING' | 'DESCENDING';
  status: JobStatus;
  progressPercent: number;
  currentStep: string;
  mode: DataMode;
  createdAt: string;
  completedAt?: string;
  errorMessage?: string;
  published: boolean;
  result?: {
    inundatedAreaKm2: number;
    districtAreaKm2: number;
    affectedPercent: number;
    permanentWaterMaskedKm2: number | null;
    confidenceScore: number | null;
    uncertaintyNotes: string[];
    preImageCount: number;
    postImageCount: number;
    methodologySummary: string;
    geojsonFeatureCount: number;
  };
}

export interface FarmLocation {
  id: string;
  farmerId: string;
  farmerName: string;
  divisionId?: string;
  districtId: string;
  upazila: string;
  unionName: string;
  villageName?: string;
  lat: number;
  lng: number;
  landAreaAcres: number;
  cropType: string;
  plantingPeriod: string;
  contactMasked: string;
  createdAt: string;
  assessment: {
    status: 'assessed' | 'unassessed';
    potentialExposure: 'High Exposure' | 'Moderate Exposure' | 'Low / Outside Detected Extent' | 'Not Yet Assessed';
    distanceToFloodKm: number | null;
    observationDate: string | null;
    confidence: string;
    recommendedActionEn: string;
    recommendedActionBn: string;
    isDemoData: boolean;
  };
}

export interface ClaimAuditEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: UserRole;
  fromStatus: ClaimStatus | 'New';
  toStatus: ClaimStatus;
  note: string;
}

export interface FarmerClaim {
  id: string;
  farmId: string;
  farmerId: string;
  farmerName: string;
  districtId: string;
  upazila: string;
  villageName?: string;
  lat: number;
  lng: number;
  cropType: string;
  landAreaAcres: number;
  damagedAreaAcres?: number;
  damageType?: string;
  reportedEventDate: string;
  description: string;
  evidenceFiles: {
    name: string;
    mimeType: string;
    sizeKb: number;
    uploadedAt: string;
  }[];
  satelliteContext: {
    nearestFloodDistanceKm: number | null;
    districtFloodPercent: number | null;
    observationDate: string | null;
    supportingNote: string;
  };
  fieldVerificationNotes?: string;
  decisionExplanation?: string;
  status: ClaimStatus;
  createdAt: string;
  updatedAt: string;
  auditTrail: ClaimAuditEntry[];
}

export interface ReliefCampaign {
  id: string;
  titleEn: string;
  titleBn: string;
  objectiveEn: string;
  objectiveBn: string;
  targetDistrictIds: string[];
  resourceCategory: string;
  resourceCategoryBn?: string;
  eligibilityEn?: string;
  eligibilityBn?: string;
  deadlineDate?: string;
  allocatedUnits: number;
  unitLabel: string;
  distributedUnits: number;
  status: 'Active' | 'Completed' | 'Planned';
  createdAt: string;
  createdBy: string;
  isDemoData: boolean;
}

export interface FarmerAssistanceApplication {
  id: string;
  campaignId: string;
  campaignTitleBn: string;
  farmerId: string;
  farmerName: string;
  districtId: string;
  upazila: string;
  mobileNumber: string;
  farmId?: string;
  note: string;
  status: ClaimStatus;
  createdAt: string;
}

export interface ResourceDistributionRecord {
  id: string;
  campaignId: string;
  timestamp: string;
  locationDistrict: string;
  locationUpazila: string;
  resourceCategory: string;
  quantity: number;
  unitLabel: string;
  responsibleAccount: string;
  verificationStatus: 'Pending Audit' | 'Verified' | 'Flagged';
  evidenceReference: string;
  verifiedBy?: string;
  verifiedAt?: string;
}

export interface AuditLogRecord {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
}

export interface GeneratedReportRecord {
  id: string;
  reportType:
    | 'District Flood Analysis'
    | 'Historical Comparison'
    | 'Satellite Detection Summary'
    | 'Claim Verification'
    | 'Relief Distribution';
  title: string;
  generatedAt: string;
  generatedBy: string;
  geographicArea: string;
  observationPeriod: string;
  dataSource: string;
  methodology: string;
  keyFindings: string[];
  limitations: string[];
  verificationStatus: string;
  isDemoData: boolean;
}

export interface AiStructuredAnalysis {
  observedEvidence: string[];
  calculatedStatistics: string[];
  aiInterpretation: string;
  humanVerificationRecommendations: string[];
  dataGapsAndLimitations: string[];
  disclaimer: string;
  modelUsed: string;
  generatedAt: string;
  language: Language;
}

export interface SystemIntegrationStatus {
  activeMode: DataMode;
  geminiConfigured: boolean;
  earthEngineConfigured: boolean;
  supabaseConfigured: boolean;
  fastApiConfigured: boolean;
  openFloodConnected: boolean;
  openStacConnected: boolean;
  localStoreActive: boolean;
  autoSessionSecret: boolean;
  lastCheckedAt: string;
}

export type DischargeSignal = 'Normal' | 'Elevated' | 'High Watch' | 'Unassessed';

export interface LiveRiverStation {
  id: string;
  districtId: string;
  riverName: string;
  riverNameBn: string;
  lat: number;
  lng: number;
  currentDischargeM3s: number | null;
  meanForecastM3s: number | null;
  maxForecastM3s: number | null;
  sevenDayPeakM3s: number | null;
  dischargeRatio: number | null;
  signalLevel: DischargeSignal;
  rain24hMm: number | null;
  rain72hMm: number | null;
  dailyDates: string[];
  dailyDischargeM3s: Array<number | null>;
}

export interface LiveSatelliteScene {
  id: string;
  collection: 'sentinel-1-rtc' | 'sentinel-2-l2a';
  mission: 'Sentinel-1 SAR' | 'Sentinel-2 Optical';
  datetime: string;
  orbitState?: string;
  cloudCoverPercent?: number | null;
  previewUrl?: string;
  bbox: number[];
  sourceProvider: 'Microsoft Planetary Computer STAC' | 'Element84 Earth Search STAC';
}

export interface LiveEonetEvent {
  id: string;
  title: string;
  category: string;
  date: string;
  lat?: number;
  lng?: number;
  link: string;
}

export interface LiveDistrictTelemetry {
  districtId: string;
  nameBn: string;
  nameEn: string;
  divisionBn: string;
  temperatureC: number | null;
  humidityPct: number | null;
  windSpeedKmh: number | null;
  weatherCode: number | null;
  weatherLabelBn: string;
  rain24hMm: number | null;
  rain72hMm: number | null;
  forecastRain3dMm: number | null;
  elevationM: number | null;
  currentDischargeM3s: number | null;
  meanBaselineM3s: number | null;
  sevenDayPeakM3s: number | null;
  dischargeRatio: number | null;
  signalLevel: DischargeSignal;
}

export interface LiveTelemetrySummary {
  sourceHealth?: Record<string, { connected: boolean; latencyMs: number | null; checkedAt: string; error: string | null }>;
  eonetAvailable?: boolean;
  fetchedAt: string;
  openFloodAvailable: boolean;
  openWeatherAvailable: boolean;
  openStacAvailable: boolean;
  upstreamMeghalayaRain24hMm: number | null;
  upstreamMeghalayaRain72hMm: number | null;
  stations: LiveRiverStation[];
  districtsLive: LiveDistrictTelemetry[];
  sentinel1Scenes: LiveSatelliteScene[];
  sentinel2Scenes: LiveSatelliteScene[];
  eonetFloodEvents: LiveEonetEvent[];
}

export interface DistrictLiveSnapshot {
  districtId: string;
  districtName: string;
  fetchedAt: string;
  currentDischargeM3s: number | null;
  sevenDayPeakM3s: number | null;
  meanBaselineM3s: number | null;
  dischargeRatio: number | null;
  signalLevel: DischargeSignal;
  rainTodayMm: number | null;
  rain72hMm: number | null;
  dailyDates: string[];
  dailyDischargeM3s: Array<number | null>;
  dailyRainMm: Array<number | null>;
  latestSentinel1: LiveSatelliteScene | null;
  latestSentinel2: LiveSatelliteScene | null;
}

export type CommunityReportStatus =
  | 'Pending verification'
  | 'Under review'
  | 'Verified'
  | 'Resolved';

export type CommunityProblemCategory =
  | 'পানি বৃদ্ধি'
  | 'রাস্তা ডুবে গেছে'
  | 'ঘরবাড়িতে পানি'
  | 'ফসলের ক্ষতি'
  | 'বাঁধ ভেঙে গেছে'
  | 'বিশুদ্ধ পানির সংকট'
  | 'আশ্রয়ের প্রয়োজন'
  | 'অন্যান্য';

export interface CommunityFloodReport {
  id: string;
  divisionId: string;
  districtId: string;
  upazila: string;
  villageArea: string;
  category: CommunityProblemCategory;
  description: string;
  photoName?: string;
  reportedAt: string;
  status: CommunityReportStatus;
  reporterName?: string;
  isDemoData: boolean;
  revision?: number;
  updatedAt?: string;
  history?: CommunityReportHistoryEntry[];
}

export interface CommunityReportHistoryEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: UserRole | 'citizen';
  fromStatus: CommunityReportStatus | 'New';
  toStatus: CommunityReportStatus;
  note: string;
}

export interface CommunityReportFeed {
  reports: CommunityFloodReport[];
  total: number;
  page: number;
  pageSize: number;
  statusCounts: Record<CommunityReportStatus, number>;
}

export type EmergencyHelpType =
  | 'চিকিৎসা সহায়তা'
  | 'আশ্রয়কেন্দ্র'
  | 'খাদ্য সহায়তা'
  | 'বিশুদ্ধ পানি'
  | 'উদ্ধার সহায়তা'
  | 'জরুরি যোগাযোগ';

export interface EmergencyHelpRequest {
  id: string;
  requesterName?: string;
  phone: string;
  districtId: string;
  upazila: string;
  locationDescription: string;
  emergencyType: EmergencyHelpType;
  peopleCount: number;
  description: string;
  status: 'Received (Demo)' | 'Coordinating (Demo)' | 'Resolved (Demo)';
  createdAt: string;
  isDemoData: boolean;
}

export interface DonationCampaignItem {
  id: string;
  titleBn: string;
  descriptionBn: string;
  imageUrl: string;
  accentColor: string;
  targetAmountBdt: number;
  collectedAmountBdt: number;
  supportersCount: number;
  categoryBn: string;
  allocatedSummaryBn: string;
  distributionPercent: number;
  isDemoData: boolean;
}

export interface DemoDonationReceipt {
  id: string;
  campaignId: string;
  campaignTitleBn: string;
  amountBdt: number;
  donorName: string;
  donorPhone?: string;
  paymentMethod: 'bKash' | 'Nagad' | 'Rocket' | 'Bank transfer';
  createdAt: string;
  isDemoData: boolean;
}

export interface VolunteerProfile {
  id: string;
  nameBn: string;
  phoneMasked: string;
  districtId: string;
  upazila: string;
  skills: string[];
  preferredCategory: string;
  availability: 'সক্রিয়' | 'প্রস্তুত' | 'ব্যস্ত';
  missionsCompleted: number;
  isDemoData: boolean;
}

export interface FloodAlertItem {
  id: string;
  severity: 'critical' | 'high' | 'moderate' | 'normal';
  severityLabelBn: 'অতি উচ্চ ঝুঁকি' | 'উচ্চ ঝুঁকি' | 'সতর্ক থাকুন' | 'পরিস্থিতি স্বাভাবিক';
  districtId: string;
  upazila: string;
  categoryBn: string;
  timestampBn: string;
  explanationBn: string;
  recommendedActionsBn: string[];
  sourceLabelBn: string;
  isDemoData: boolean;
}

export type DataIntegrityStatus =
  | 'REAL'
  | 'MODEL OUTPUT'
  | 'DEMO'
  | 'SIMULATION'
  | 'UNAVAILABLE';

export interface DataSourceHealth {
  id: string;
  name: string;
  nameBn: string;
  category: 'Weather' | 'Hydrology' | 'Reanalysis' | 'Forecast' | 'Satellite' | 'Disasters';
  status: DataIntegrityStatus;
  configured: boolean;
  connected: boolean;
  latencyMs: number | null;
  lastUpdated: string;
  details: string;
  optionalEnvVar?: string;
}

export interface ClimateHealthReport {
  checkedAt: string;
  activeMode: DataMode;
  totalSources: number;
  connectedCount: number;
  missingDataRatePct: number | null;
  sources: DataSourceHealth[];
  modelStatus: {
    version: string;
    architecture: string;
    splitSummary: string;
    lastEvaluatedAt: string | null;
  };
}

export type PredictRiskTier = 'GREEN' | 'YELLOW' | 'ORANGE' | 'RED';

export interface PredictionSource {
  id: string;
  name: string;
  kind: 'reanalysis' | 'forecast' | 'forecast-archive' | 'modeled-hydrology' | 'synthetic';
  status: 'REAL' | 'DEMO' | 'UNAVAILABLE';
  fetchedAt: string;
  latencyMs: number | null;
  coverageStart: string | null;
  coverageEnd: string | null;
  missingValues: number;
  error: string | null;
}
export interface HorizonEvaluation {
  horizon: '24h' | '48h' | '72h';
  samples: number;
  mae: number | null;
  rmse: number | null;
  persistenceMae: number | null;
  persistenceRmse: number | null;
  rmseSkill: number | null;
  positiveEvents: number;
  precision: number | null;
  recall: number | null;
  f1Score: number | null;
  accuracy: number | null;
  confusionMatrix: { tp: number; fp: number; fn: number; tn: number };
  calibrationSamples: number;
  holdoutBandCoverage: number | null;
}
export interface PredictHorizonItem {
  horizon: '24h' | '48h' | '72h';
  labelBn: string;
  predictedDischargeM3s: number;
  baselineDischargeM3s: number;
  forecastRainMm: number;
  riskScore0to100: number;
  riskTier: PredictRiskTier;
  riskLabelBn: string;
  validDate?: string;
  providerDischargeM3s?: number | null;
  confidenceInterval: [number, number] | null;
  noteBn: string;
}

export interface PredictAiForecastResult {
  districtId: string;
  districtNameBn: string;
  districtNameEn: string;
  generatedAt: string;
  dataStatus: 'MODEL OUTPUT' | 'SIMULATION';
  inputDataStatus: 'REAL' | 'DEMO' | 'UNAVAILABLE';
  operationalReady: false;
  forecastOriginDate: string;
  evaluationMode: string;
  sourceProvenance: PredictionSource[];
  horizonEvaluations: HorizonEvaluation[];
  evaluationWarnings: string[];
  selectedModel: 'ridge' | 'persistence';
  dataSources: string[];
  modelArchitecture: string;
  modelVersion: string;
  scoreDisclaimerBn: string;
  splitSummary: {
    totalDays: number;
    trainDays: number;
    valDays: number;
    testDays: number;
    trainRange: string;
    valRange: string;
    testRange: string;
    missingDaysFilled: number;
    missingDaysExcluded?: number;
    calibrationDays?: number;
  };
  horizons: PredictHorizonItem[];
  evaluationMetrics: {
    maeM3s: number;
    rmseM3s: number;
    precision: number | null;
    recall: number | null;
    f1Score: number | null;
    accuracy: number | null;
    thresholdM3s: number;
    confusionMatrix: {
      tp: number;
      fp: number;
      fn: number;
      tn: number;
    };
    testSamplesCount: number;
    labelNote: string;
  };
  validationSeries: Array<{
    date: string;
    actualDischargeM3s: number;
    predictedDischargeM3s: number;
    rainfallMm: number;
    split: 'val' | 'test';
  }>;
  featureImportances: Array<{
    featureBn: string;
    weightPct: number;
    descriptionBn: string;
  }>;
  explainabilityFactorsBn: string[];
  limitationsNoteBn: string;
}

export interface GeoIntelligenceReport {
  districtId: string;
  districtNameBn: string;
  districtNameEn: string;
  generatedAt: string;
  dataStatus: DataIntegrityStatus;
  satelliteDataStatus: 'REAL' | 'UNAVAILABLE';
  extentDataStatus: 'DEMO' | 'REAL';
  pipelineSteps: Array<{
    step: number;
    titleBn: string;
    detailBn: string;
    status: 'completed' | 'demo-reference';
  }>;
  districtAreaKm2: number;
  permanentRiverKm2: number;
  potentialFloodExtentKm2: number;
  affectedPercent: number;
  sentinel1Scene: LiveSatelliteScene | null;
  sentinel2Scene: LiveSatelliteScene | null;
  assetExposure: {
    potentiallyExposedPeople: number;
    exposedCroplandKm2: number;
    highPriorityZonesBn: string[];
    preparednessCoveragePct: number;
    responseReadinessLabelBn: string;
    protectionNoteBn: string;
  };
}

export interface ImpactNetNode {
  id: string;
  labelBn: string;
  category: 'river' | 'road' | 'bridge' | 'hospital' | 'shelter' | 'power' | 'water';
  x: number;
  y: number;
  status: 'operational' | 'strained' | 'disrupted';
  impactScorePct: number;
  reasonBn: string;
}

export interface ImpactNetEdge {
  from: string;
  to: string;
  relationBn: string;
  propagatedRiskPct: number;
}

export interface ImpactNetGraph {
  districtId: string;
  districtNameBn: string;
  generatedAt: string;
  dataStatus: 'SIMULATION';
  severityMode: 'moderate' | 'severe' | 'extreme';
  floodSeverityLabelBn: string;
  nodes: ImpactNetNode[];
  edges: ImpactNetEdge[];
  summaryMetrics: {
    disruptedNodesCount: number;
    hospitalsAtRisk: number;
    isolatedShelters: number;
    cascadeDepth: number;
    recommendationBn: string;
  };
}

export interface RescueOptimizerDistrictPlan {
  districtId: string;
  districtNameBn: string;
  riskScore0to100: number;
  exposedPopThousands: number;
  basicTeams: number;
  aiTeams: number;
  aiBoats: number;
  aiFoodKits: number;
  aiMedicalKits: number;
  estimatedCoverageGainPct: number;
}

export interface RescueOptimizerResult {
  generatedAt: string;
  dataStatus: 'SIMULATION';
  scenarioLabelBn: string;
  totalTeams: number;
  totalBoats: number;
  totalFoodKits: number;
  totalMedicalKits: number;
  basicAllocation: {
    estimatedPeopleReached: number;
    highRiskCoveragePct: number;
    avgResponseHours: number | null;
  };
  aiOptimizedAllocation: {
    estimatedPeopleReached: number;
    highRiskCoveragePct: number;
    avgResponseHours: number | null;
  };
  allocationsByDistrict: RescueOptimizerDistrictPlan[];
  keyInsightsBn: string[];
}

export interface ClimateLabSimulation {
  districtId: string;
  districtNameBn: string;
  generatedAt: string;
  dataStatus: 'SIMULATION';
  warningBanner: 'SYNTHETIC DATA — NOT REAL-WORLD OBSERVATIONS';
  scenarioType: 'extreme-monsoon' | 'flash-flood' | 'sensor-gap-fill';
  rainfallMultiplier: number;
  missingRatePct: number;
  imputationRmseMm: number;
  peakSyntheticRainMm: number;
  peakSyntheticDischargeM3s: number;
  series: Array<{
    dayLabel: string;
    historicalBaselineRainMm: number;
    syntheticRainMm: number;
    imputedRainMm: number;
    syntheticDischargeM3s: number;
    isGapSimulated: boolean;
  }>;
}


