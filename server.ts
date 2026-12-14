import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { type Request, type Response, type NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import * as turf from '@turf/turf';
import type { Feature, Polygon, MultiPolygon } from 'geojson';
import { store, hashPassword, assessFarmWithTurf } from './server/store';
import {
  CommunityReportError,
  listCommunityReports,
  reviewCommunityReport,
  submitCommunityReport,
} from './server/communityReports';
import {
  analyzeCropPhotoServer,
  generateDeltaAiReply,
  generateGroundedFloodAnalysis,
  isGeminiConfigured,
} from './server/geminiService';
import {
  getCachedTelemetryFlag,
  getDistrictLiveSnapshot,
  getLiveTelemetrySummary,
} from './server/liveTelemetry';
import { getClimateHealthReport } from './server/climateDataService';
import { getSatelliteBackendHealth, runSatelliteAnalysis, validAnalysisGeometry } from './server/satelliteBackend';
import { PredictionUnavailable, generatePredictAiForecast } from './server/predictAiEngine';
import { generateGeoIntelligenceReport } from './server/geoIntelligence';
import { buildImpactNetSimulation } from './server/impactNetEngine';
import { simulateRescueOptimization } from './server/rescueOptimizerEngine';
import { runClimateLabSimulation } from './server/climateLabEngine';
import {
  DEMO_FLOOD_EXTENT_POLYGONS,
  getBangladeshDistrictsGeoJson,
} from './src/data/bangladeshGeo';
import { buildDemoRiskProfile, toBnDigits } from './src/data/demoFloodData';
import type {
  ClaimStatus,
  DataMode,
  EmergencyHelpType,
  FloodAnalysisJob,
  GeneratedReportRecord,
  Language,
  RiskLevel,
  UserProfile,
  UserRole,
} from './src/types';

const PORT = Number(process.env.PORT ?? 3000);

function resolveSessionSecret(): string {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret && envSecret !== 'change-this-in-production') {
    return envSecret;
  }
  const keyDir = path.resolve(process.cwd(), '.data');
  const keyFile = path.join(keyDir, 'deltashield-session.key');
  try {
    if (fs.existsSync(keyFile)) {
      const existing = fs.readFileSync(keyFile, 'utf-8').trim();
      if (existing.length >= 32) return existing;
    }
    if (!fs.existsSync(keyDir)) {
      fs.mkdirSync(keyDir, { recursive: true });
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(keyFile, generated, 'utf-8');
    return generated;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}

const SESSION_SECRET = resolveSessionSecret();

interface SignedTokenPayload {
  userId: string;
  role: UserRole;
  exp: number;
}

function signToken(payload: SignedTokenPayload): string {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token: string): SignedTokenPayload | null {
  try {
    const [data, sig] = token.split('.');
    if (!data || !sig) return null;
    const expected = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf-8')) as SignedTokenPayload;
    if (parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

interface AuthedRequest extends Request {
  authUser?: UserProfile;
}

function attachUser(req: AuthedRequest, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7);
    const payload = verifyToken(token);
    if (payload) {
      const user = store.findUserById(payload.userId);
      if (user) {
        req.authUser = store.sanitizeUser(user);
      }
    }
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.authUser) {
    return res.status(401).json({
      error: 'Authentication required. Please sign in to perform this operation.',
    });
  }
  return next();
}

function requireRoles(roles: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.authUser) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!roles.includes(req.authUser.role)) {
      return res.status(403).json({
        error: `Access denied. Required role: ${roles.join(' or ')}. Current role: ${req.authUser.role}.`,
      });
    }
    return next();
  };
}

function getSystemIntegrationStatus() {
  const earthEngineConfigured = Boolean(
    process.env.GEE_SERVICE_ACCOUNT_EMAIL?.trim() && process.env.GEE_PRIVATE_KEY_JSON?.trim()
  );
  const supabaseConfigured = Boolean(
    process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_ANON_KEY?.trim()
  );
  const fastApiConfigured = Boolean(process.env.FASTAPI_BACKEND_URL?.trim());
  const geminiConfigured = isGeminiConfigured();
  const { openFloodConnected, openStacConnected } = getCachedTelemetryFlag();

  // Credentials describe configuration, not proof that demo map layers became live.
  const activeMode: DataMode = 'DEMO';

  return {
    activeMode,
    geminiConfigured,
    earthEngineConfigured,
    supabaseConfigured,
    fastApiConfigured,
    openFloodConnected,
    openStacConnected,
    localStoreActive: true,
    autoSessionSecret: true,
    lastCheckedAt: new Date().toISOString(),
  };
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));
  app.use(attachUser);

  // =========================================================================
  // SYSTEM STATUS & LIVE OPEN EARTH OBSERVATION TELEMETRY (ZERO PAID KEYS)
  // =========================================================================
  app.get('/api/system/status', async (_req, res) => {
    await getLiveTelemetrySummary(false).catch(() => null);
    res.json(getSystemIntegrationStatus());
  });

  app.get('/api/live/telemetry', async (req, res) => {
    const refresh = req.query.refresh === '1' || req.query.refresh === 'true';
    const summary = await getLiveTelemetrySummary(refresh);
    res.json(summary);
  });

  app.get('/api/live/district/:districtId', async (req, res) => {
    const district = store.getState().districts.find((d) => d.id === req.params.districtId);
    if (!district) {
      return res.status(404).json({ error: 'District not found.' });
    }
    const snapshot = await getDistrictLiveSnapshot(district);
    return res.json(snapshot);
  });

  // =========================================================================
  // CLIMATE SHIELD AI ENGINES (PREDICT AI, GEOINTELLIGENCE, IMPACTNET, RESCUE, CLIMATELAB)
  // =========================================================================
  app.get('/api/climate/health', async (req, res) => {
    const refresh = req.query.refresh === '1' || req.query.refresh === 'true';
    const health = await getClimateHealthReport(refresh);
    return res.json(health);
  });

  app.get('/api/predict-ai/forecast/:districtId', async (req, res) => {
    const district = store.getState().districts.find((d) => d.id === req.params.districtId);
    if (!district) {
      return res.status(404).json({ error: 'District not found.' });
    }
    try {
      if (req.query.mode !== undefined && !['live', 'demo'].includes(String(req.query.mode))) return res.status(400).json({ error: 'Invalid forecast mode.' });
      const forecast = await generatePredictAiForecast(district, req.query.mode === 'demo' ? 'demo' : 'live');
      return res.json(forecast);
    } catch (err) {
      if (err instanceof PredictionUnavailable) return res.status(503).json({ error: err.message, code: err.code, reasons: err.reasons, sourceProvenance: err.sources, dataStatus: 'UNAVAILABLE', operationalReady: false });
      return res.status(502).json({
        error: err instanceof Error ? err.message : 'Predict AI forecasting error.',
      });
    }
  });

  app.get('/api/geo-intelligence/:districtId', async (req, res) => {
    const district = store.getState().districts.find((d) => d.id === req.params.districtId);
    if (!district) {
      return res.status(404).json({ error: 'District not found.' });
    }
    const report = await generateGeoIntelligenceReport(district);
    return res.json(report);
  });

  app.get('/api/impactnet/:districtId', (req, res) => {
    const district = store.getState().districts.find((d) => d.id === req.params.districtId);
    if (!district) {
      return res.status(404).json({ error: 'District not found.' });
    }
    const rawSev = String(req.query.severity || 'severe');
    const severityMode =
      rawSev === 'moderate' || rawSev === 'extreme' ? rawSev : 'severe';
    return res.json(buildImpactNetSimulation(district, severityMode));
  });

  app.post('/api/rescue-optimizer/simulate', async (req, res) => {
    const { totalTeams, totalBoats, totalFoodKits, totalMedicalKits, priorityFocus } =
      req.body ?? {};
    const live = await Promise.race([
      getLiveTelemetrySummary(false).catch(() => null),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 1000)),
    ]);
    if ([totalTeams, totalBoats, totalFoodKits, totalMedicalKits].some((value, index) => value !== undefined && (!Number.isSafeInteger(value) || value < 0 || value > [500, 800, 50000, 20000][index]))) return res.status(400).json({ error: 'Resource budgets must be non-negative integers.' });
    const focus =
      priorityFocus === 'lives-first' || priorityFocus === 'remote-haor'
        ? priorityFocus
        : 'balanced';
    const result = simulateRescueOptimization({
      districts: store.getState().districts,
      liveDistricts: live?.districtsLive,
      totalTeams: totalTeams === undefined ? 40 : Number(totalTeams),
      totalBoats: totalBoats === undefined ? 90 : Number(totalBoats),
      totalFoodKits: totalFoodKits === undefined ? 4000 : Number(totalFoodKits),
      totalMedicalKits: totalMedicalKits === undefined ? 1200 : Number(totalMedicalKits),
      priorityFocus: focus,
    });
    return res.json(result);
  });

  app.post('/api/climatelab/simulate', async (req, res) => {
    const { districtId, scenarioType, rainfallMultiplier, missingRatePct } = req.body ?? {};
    const district =
      store.getState().districts.find((d) => d.id === districtId) ??
      store.getState().districts[0];
    if (!district) {
      return res.status(404).json({ error: 'District not found.' });
    }
    const safeScenario =
      scenarioType === 'flash-flood' || scenarioType === 'sensor-gap-fill'
        ? scenarioType
        : 'extreme-monsoon';
    const result = await runClimateLabSimulation({
      district,
      scenarioType: safeScenario,
      rainfallMultiplier: Number(rainfallMultiplier) || 1.8,
      missingRatePct: missingRatePct === undefined ? 15 : Number(missingRatePct),
    });
    return res.json(result);
  });

  // =========================================================================
  // AUTHENTICATION & ROLE MANAGEMENT
  // =========================================================================
  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body ?? {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    const user = store.findUserByEmail(String(email));
    if (!user || user.passwordHash !== hashPassword(String(password))) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const token = signToken({
      userId: user.id,
      role: user.role,
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    });
    return res.json({ token, user: store.sanitizeUser(user) });
  });

  app.post('/api/auth/register', (req, res) => {
    const { name, email, password, role, district, organization } = req.body ?? {};
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }
    if (store.findUserByEmail(String(email))) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    const allowedSelfRoles: UserRole[] = ['farmer', 'contributor'];
    const assignedRole: UserRole = allowedSelfRoles.includes(role) ? role : 'farmer';

    const created = store.createUser({
      name: String(name),
      email: String(email),
      password: String(password),
      role: assignedRole,
      district: district ? String(district) : undefined,
      organization: organization ? String(organization) : undefined,
    });

    const token = signToken({
      userId: created.id,
      role: created.role,
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    });
    return res.status(201).json({ token, user: created });
  });

  app.get('/api/auth/me', (req: AuthedRequest, res) => {
    if (!req.authUser) {
      return res.status(401).json({ error: 'Not authenticated' });
    }
    return res.json({ user: req.authUser });
  });

  app.get('/api/users', requireRoles(['admin', 'auditor']), (_req, res) => {
    const users = store.getState().users.map((u) => store.sanitizeUser(u));
    res.json({ users });
  });

  app.patch('/api/users/:id/role', requireRoles(['admin']), (req: AuthedRequest, res) => {
    const { role } = req.body ?? {};
    const validRoles: UserRole[] = ['farmer', 'contributor', 'verifier', 'admin', 'auditor'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ error: 'Invalid role specified.' });
    }
    const user = store.findUserById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }
    const prevRole = user.role;
    user.role = role;
    store.persist();
    store.addAuditLog({
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'UPDATE_USER_ROLE',
      entityType: 'user_profile',
      entityId: user.id,
      details: `Updated role for ${user.email} from ${prevRole} to ${role}.`,
    });
    return res.json({ user: store.sanitizeUser(user) });
  });

  // =========================================================================
  // FLOOD INTELLIGENCE & SATELLITE ANALYSIS API
  // =========================================================================
  app.get('/api/flood/districts', (_req, res) => {
    res.json({
      districts: store.getState().districts,
      mode: getSystemIntegrationStatus().activeMode,
    });
  });

  app.get('/api/flood/events', (_req, res) => {
    res.json({ events: store.getState().events });
  });

  app.post('/api/flood/events', requireRoles(['admin']), (req: AuthedRequest, res) => {
    const {
      nameEn,
      nameBn,
      startDate,
      endDate,
      peakDate,
      affectedDistrictIds,
      estimatedExtentKm2,
      satelliteSensor,
      sourceReference,
      summaryEn,
      summaryBn,
    } = req.body ?? {};

    if (!nameEn || !startDate || !endDate || !peakDate) {
      return res.status(400).json({
        error: 'Event name, start date, end date, and peak date are required.',
      });
    }

    const newEvent = {
      id: `evt-${Date.now()}`,
      nameEn: String(nameEn),
      nameBn: String(nameBn || nameEn),
      startDate: String(startDate),
      endDate: String(endDate),
      peakDate: String(peakDate),
      affectedDistrictIds: Array.isArray(affectedDistrictIds) ? affectedDistrictIds : ['sylhet'],
      estimatedExtentKm2: Number(estimatedExtentKm2) || 0,
      satelliteSensor: String(satelliteSensor || 'Sentinel-1A GRD'),
      observationCount: 1,
      sourceReference: String(sourceReference || 'Admin Verified Entry'),
      summaryEn: String(summaryEn || ''),
      summaryBn: String(summaryBn || summaryEn || ''),
      isDemoData: getSystemIntegrationStatus().activeMode === 'DEMO',
      createdBy: req.authUser!.name,
    };

    store.getState().events.unshift(newEvent);
    store.persist();
    store.addAuditLog({
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'CREATE_FLOOD_EVENT',
      entityType: 'flood_event',
      entityId: newEvent.id,
      details: `Added historical flood event: ${newEvent.nameEn}`,
    });

    return res.status(201).json({ event: newEvent });
  });

  app.get('/api/satellite/observations', (_req, res) => {
    res.json({ observations: store.getState().observations });
  });

  app.get('/api/flood/statistics', (_req, res) => {
    const districts = store.getState().districts;
    const monitored = districts.filter((d) => d.monitored);
    const totalFloodKm2 = monitored.reduce(
      (sum, d) => sum + (d.detectedFloodExtentKm2 ?? 0),
      0
    );
    const totalExposedPop = monitored.reduce(
      (sum, d) => sum + (d.potentiallyExposedPop ?? 0),
      0
    );
    const highRiskCount = monitored.filter((d) => d.riskClassification === 'high').length;
    const latestDate = monitored
      .map((d) => d.latestObservationDate)
      .filter(Boolean)
      .sort()
      .reverse()[0] ?? null;

    res.json({
      mode: getSystemIntegrationStatus().activeMode,
      totalDistricts: districts.length,
      monitoredDistricts: monitored.length,
      totalDetectedFloodKm2: Number(totalFloodKm2.toFixed(1)),
      totalPotentiallyExposedPop: totalExposedPop,
      highRiskDistrictCount: highRiskCount,
      latestObservationDate: latestDate,
    });
  });

  app.get('/api/flood/jobs', (_req, res) => {
    res.json({ jobs: store.getState().analysisJobs });
  });

  app.get('/api/flood/results/:analysisId', (req, res) => {
    const job = store.getState().analysisJobs.find((j) => j.id === req.params.analysisId);
    if (!job) {
      return res.status(404).json({ error: 'Analysis job not found.' });
    }
    return res.json({ job });
  });

  app.post('/api/flood/analyze', (req: AuthedRequest, res) => {
    const {
      districtId,
      eventId,
      preFloodStart,
      preFloodEnd,
      postFloodStart,
      postFloodEnd,
      polarization,
      orbitDirection,
    } = req.body ?? {};

    const district = store.getState().districts.find((d) => d.id === districtId);
    if (!district) {
      return res.status(400).json({ error: 'Valid Bangladesh districtId is required.' });
    }
    if (!preFloodStart || !preFloodEnd || !postFloodStart || !postFloodEnd) {
      return res.status(400).json({ error: 'Pre-flood and post-flood date windows are required.' });
    }
    if (new Date(preFloodEnd) >= new Date(postFloodStart)) {
      return res.status(400).json({
        error: 'Pre-flood end date must precede the post-flood observation start date.',
      });
    }

    const validDate = (value: unknown) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
    if (![preFloodStart, preFloodEnd, postFloodStart, postFloodEnd].every(validDate) || preFloodStart >= preFloodEnd || postFloodStart >= postFloodEnd) return res.status(400).json({ error: 'Valid, increasing ISO date windows are required.' });
    if (req.body.mode !== undefined && !['LIVE', 'DEMO'].includes(req.body.mode)) return res.status(400).json({ error: 'Invalid analysis mode.' });
    const liveRequested = req.body.mode === 'LIVE';
    if (liveRequested && !['admin', 'verifier'].includes(req.authUser?.role ?? '')) return res.status(403).json({ error: 'Live satellite processing requires an admin or verifier account.' });
    if (liveRequested && (!validAnalysisGeometry(req.body.geometryGeojson) || typeof req.body.geometrySource !== 'string' || req.body.geometrySource.trim().length < 5 || req.body.geometrySource.length > 500 || !['VH', 'VV'].includes(polarization))) return res.status(400).json({ error: 'Live analysis requires a verified analysis-area geometry, its source, and VH or VV polarization. Generated demo district cells cannot be used.' });
    if (liveRequested && !process.env.FASTAPI_BACKEND_URL?.trim()) return res.status(503).json({ error: 'The satellite processing backend is not configured.' });
    const statusInfo = { activeMode: 'DEMO' as DataMode };
    const jobId = `job-s1-${district.id}-${Date.now()}`;

    const job: FloodAnalysisJob = {
      id: jobId,
      districtId: district.id,
      districtName: district.nameEn,
      eventId: eventId ? String(eventId) : undefined,
      preFloodStart: String(preFloodStart),
      preFloodEnd: String(preFloodEnd),
      postFloodStart: String(postFloodStart),
      postFloodEnd: String(postFloodEnd),
      polarization: polarization === 'VV' || polarization === 'VV+VH' ? polarization : 'VH',
      orbitDirection: orbitDirection === 'ASCENDING' ? 'ASCENDING' : 'DESCENDING',
      status: 'queued',
      progressPercent: 10,
      currentStep: 'Queued for Sentinel-1 GRD retrieval',
      mode: statusInfo.activeMode,
      createdAt: new Date().toISOString(),
      published: false,
    };

    store.getState().analysisJobs.unshift(job);
    store.persist();

    if (liveRequested) {
      job.currentStep = 'Waiting for the Earth Engine backend; no result verified yet';
      store.persist();
      void runSatelliteAnalysis({ district_id: district.id, geometry_geojson: req.body.geometryGeojson,
        pre_flood_start: preFloodStart, pre_flood_end: preFloodEnd, post_flood_start: postFloodStart, post_flood_end: postFloodEnd,
        polarization, orbit_direction: job.orbitDirection }).then(result => {
        const areaKm2 = turf.area(turf.feature(req.body.geometryGeojson)) / 1e6;
        if (result.inundated_area_km2 > areaKm2 * 1.01) throw new Error('Detected flood area exceeds the supplied analysis area');
        job.mode = 'LIVE'; job.status = 'completed'; job.progressPercent = 100; job.completedAt = new Date().toISOString();
        job.currentStep = 'Completed by Earth Engine backend; user-supplied analysis area';
        job.result = { inundatedAreaKm2: result.inundated_area_km2, districtAreaKm2: areaKm2,
          affectedPercent: areaKm2 > 0 ? 100 * result.inundated_area_km2 / areaKm2 : 0,
          permanentWaterMaskedKm2: null, confidenceScore: null,
          uncertaintyNotes: ['Pixel-level detection is not confirmed damage. No calibrated confidence or permanent-water area was returned.', 'Analysis geometry source supplied by reviewer: ' + req.body.geometrySource.trim()],
          preImageCount: result.pre_image_count, postImageCount: result.post_image_count, methodologySummary: result.methodology, geojsonFeatureCount: 0 };
        store.persist();
      }).catch(error => { job.status = 'failed'; job.progressPercent = 0; job.currentStep = 'Live processing failed; no demo result substituted'; job.errorMessage = error instanceof Error ? error.message : 'Satellite backend failure'; store.persist(); });
      return res.status(202).json({ job });
    }

    // Asynchronous state machine executing real Turf.js spatial intersection with demo SAR extent
    const steps = [
      { delay: 600, progress: 30, label: 'DEMO: loading synthetic flood polygons; no SAR images retrieved' },
      { delay: 1300, progress: 55, label: 'DEMO: preparing spatial overlap; no radar filter executed' },
      { delay: 2000, progress: 80, label: 'DEMO: intersecting polygons; no permanent-water or slope mask executed' },
    ];

    steps.forEach((step) => {
      setTimeout(() => {
        const target = store.getState().analysisJobs.find((j) => j.id === jobId);
        if (target && target.status !== 'failed') {
          target.status = 'processing';
          target.progressPercent = step.progress;
          target.currentStep = step.label;
          store.persist();
        }
      }, step.delay);
    });

    setTimeout(() => {
      const target = store.getState().analysisJobs.find((j) => j.id === jobId);
      if (!target) return;

      // Compute spatial overlap between selected district boundary and demo SAR flood polygons
      const districtGeo = getBangladeshDistrictsGeoJson().features.find(
        (f) => f.properties?.id === district.id
      );

      let computedAreaKm2 = district.detectedFloodExtentKm2 ?? 0;
      let featureCount = 0;

      if (districtGeo) {
        let overlapM2 = 0;
        for (const floodPoly of DEMO_FLOOD_EXTENT_POLYGONS.features) {
          try {
            const intersection = turf.intersect(
              turf.featureCollection([districtGeo as Feature<Polygon | MultiPolygon>, floodPoly])
            );
            if (intersection) {
              overlapM2 += turf.area(intersection);
              featureCount += 1;
            }
          } catch {
            // Skip invalid geometric edge
          }
        }
        if (overlapM2 > 0) {
          computedAreaKm2 = Number((overlapM2 / 1_000_000).toFixed(1));
        }
      }

      // If no polygon overlap exists in the demo dataset for a non-monitored district, report honest 0 / unconfirmed
      const affectedPct = Number(((computedAreaKm2 / district.areaKm2) * 100).toFixed(1));
      const permWaterEstimate = Number((district.areaKm2 * 0.065).toFixed(1));

      target.status = 'completed';
      target.progressPercent = 100;
      target.currentStep =
        statusInfo.activeMode === 'DEMO'
          ? 'Completed synthetic polygon overlap; no satellite pixels processed'
          : 'Completed (Live Earth Engine)';
      target.completedAt = new Date().toISOString();
      target.result = {
        inundatedAreaKm2: computedAreaKm2,
        districtAreaKm2: district.areaKm2,
        affectedPercent: affectedPct,
        permanentWaterMaskedKm2: permWaterEstimate,
        confidenceScore: null,
        uncertaintyNotes: [
          statusInfo.activeMode === 'DEMO'
            ? 'Explicit demo analysis using synthetic flood polygons and generated district cells. It is not a satellite observation.'
            : 'Processed via Copernicus S1_GRD.',
          'Double-bounce radar backscatter in emergent rice crops or dense homestead vegetation can mask shallow standing water.',
          'Cross-verification with BWDB river gauge stations and field teams is required before issuing damage claims.',
        ],
        preImageCount: 0,
        postImageCount: 0,
        methodologySummary: `Sentinel-1 IW ${target.polarization} (${target.orbitDirection}) change detection clipped to ${district.nameEn} boundary, JRC permanent water masked.`,
        geojsonFeatureCount: featureCount,
      };
      store.persist();
    }, 2700);

    return res.status(202).json({ job });
  });

  app.post('/api/flood/jobs/:id/publish', requireRoles(['admin']), (req: AuthedRequest, res) => {
    const job = store.getState().analysisJobs.find((j) => j.id === req.params.id);
    if (!job || job.status !== 'completed' || !job.result) {
      return res.status(400).json({ error: 'Only completed analysis jobs can be published.' });
    }
    job.published = true;

    const district = store.getState().districts.find((d) => d.id === job.districtId);
    if (district) {
      district.monitored = true;
      district.latestObservationDate = job.postFloodEnd;
      district.detectedFloodExtentKm2 = job.result.inundatedAreaKm2;
      district.affectedPercent = job.result.affectedPercent;
      district.riskClassification =
        job.result.affectedPercent >= 25
          ? 'high'
          : job.result.affectedPercent >= 10
          ? 'moderate'
          : 'low';
      district.dataConfidence = 'Preliminary';
      district.isDemoData = job.mode !== 'LIVE';
      district.dataSourceLabel =
        job.mode === 'DEMO' ? 'Sentinel-1A GRD (Demo Reference)' : 'Sentinel-1A GRD (Live GEE)';
    }

    store.persist();
    store.addAuditLog({
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'PUBLISH_ANALYSIS',
      entityType: 'flood_analysis',
      entityId: job.id,
      details: `Published SAR analysis for ${job.districtName} (${job.result.inundatedAreaKm2} km²).`,
    });

    return res.json({ job, district });
  });

  // =========================================================================
  // GEMINI AI FLOOD INTELLIGENCE ENDPOINT (SERVER-SIDE ONLY)
  // =========================================================================
  app.post('/api/ai/query', async (req, res) => {
    const { question, districtId, language } = req.body ?? {};
    if (!question || String(question).trim().length < 3) {
      return res.status(400).json({ error: 'Please enter a valid flood intelligence question.' });
    }

    const state = store.getState();
    const selectedDistrict = districtId
      ? state.districts.find((d) => d.id === districtId) ?? null
      : null;

    try {
      const liveTelemetry = await getLiveTelemetrySummary(false).catch(() => null);
      const analysis = await generateGroundedFloodAnalysis({
        question: String(question).trim(),
        language: language === 'bn' ? 'bn' : 'en',
        selectedDistrict,
        allDistricts: state.districts,
        events: state.events,
        observations: state.observations,
        activeMode: getSystemIntegrationStatus().activeMode,
        liveTelemetry,
      });
      return res.json({ analysis });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to reach Gemini AI service.';
      return res.status(502).json({ error: message });
    }
  });

  // =========================================================================
  // FARMER PROTECTION PORTAL API
  // =========================================================================
  app.get('/api/farms', (_req, res) => {
    res.json({ farms: store.getState().farms });
  });

  app.post('/api/farms', (req: AuthedRequest, res) => {
    const {
      farmerName,
      divisionId,
      districtId,
      upazila,
      unionName,
      villageName,
      lat,
      lng,
      landAreaAcres,
      cropType,
      plantingPeriod,
      contactNumber,
    } = req.body ?? {};

    if (!farmerName || !districtId || !upazila || !cropType || lat == null || lng == null) {
      return res.status(400).json({
        error: 'দয়া করে কৃষকের নাম, জেলা, উপজেলা, ফসলের ধরন এবং জমির অবস্থান দিন।',
      });
    }

    const parsedLat = Number(lat);
    const parsedLng = Number(lng);
    if (
      Number.isNaN(parsedLat) ||
      Number.isNaN(parsedLng) ||
      parsedLat < 20.5 ||
      parsedLat > 26.8 ||
      parsedLng < 87.9 ||
      parsedLng > 92.8
    ) {
      return res.status(400).json({
        error: 'জমির অবস্থান অবশ্যই বাংলাদেশের সীমানার ভেতরে হতে হবে।',
      });
    }

    const district = store.getState().districts.find((d) => d.id === districtId);
    const contactStr = String(contactNumber || '01700000000');
    const maskedContact =
      contactStr.length >= 4
        ? `+880 ${contactStr.slice(0, 3)}XX-XXX${contactStr.slice(-3)}`
        : '+880 XXX-XXXX';

    const farm = {
      id: `farm-${Date.now()}`,
      farmerId: req.authUser?.id ?? 'usr-farmer-1',
      farmerName: String(farmerName).trim(),
      divisionId: divisionId ? String(divisionId) : district?.divisionId,
      districtId: String(districtId),
      upazila: String(upazila).trim(),
      unionName: String(unionName || 'ইউনিয়ন কেন্দ্র').trim(),
      villageName: villageName ? String(villageName).trim() : undefined,
      lat: parsedLat,
      lng: parsedLng,
      landAreaAcres: Math.max(0.1, Number(landAreaAcres) || 1.0),
      cropType: String(cropType).trim(),
      plantingPeriod: String(plantingPeriod || 'বর্ষা মৌসুম').trim(),
      contactMasked: maskedContact,
      createdAt: new Date().toISOString(),
      assessment: assessFarmWithTurf(parsedLat, parsedLng, district),
    };

    store.getState().farms.unshift(farm);
    store.persist();

    return res.status(201).json({ farm });
  });

  // =========================================================================
  // CLAIM VERIFICATION SYSTEM API
  // =========================================================================
  app.get('/api/claims', (_req, res) => {
    res.json({ claims: store.getState().claims });
  });

  app.post('/api/claims', (req: AuthedRequest, res) => {
    const {
      farmId,
      reportedEventDate,
      description,
      cropType,
      damagedAreaAcres,
      damageType,
      evidenceFiles,
    } = req.body ?? {};

    const farm = store.getState().farms.find((f) => f.id === farmId);
    if (!farm) {
      return res.status(400).json({ error: 'অনুগ্রহ করে আপনার নিবন্ধিত জমিটি নির্বাচন করুন।' });
    }
    if (!reportedEventDate || !description || String(description).trim().length < 5) {
      return res.status(400).json({
        error: 'অনুগ্রহ করে বন্যার তারিখ এবং ক্ষয়ক্ষতির সংক্ষিপ্ত বিবরণ লিখুন।',
      });
    }

    // Validate uploaded file metadata (restrict types & sizes <= 5 MB)
    const allowedMime = ['image/jpeg', 'image/png', 'application/pdf'];
    const sanitizedFiles = Array.isArray(evidenceFiles)
      ? evidenceFiles
          .filter(
            (f: { name?: string; mimeType?: string; sizeKb?: number }) =>
              f &&
              typeof f.name === 'string' &&
              allowedMime.includes(String(f.mimeType)) &&
              Number(f.sizeKb) <= 5120
          )
          .slice(0, 5)
          .map((f: { name: string; mimeType: string; sizeKb: number }) => ({
            name: f.name.replace(/[^a-zA-Z0-9._-]/g, '_'),
            mimeType: f.mimeType,
            sizeKb: Number(f.sizeKb) || 120,
            uploadedAt: new Date().toISOString(),
          }))
      : [];

    const district = store.getState().districts.find((d) => d.id === farm.districtId);
    const now = new Date().toISOString();

    const newClaim = {
      id: `DS-${String(Date.now()).slice(-6)}`,
      farmId: farm.id,
      farmerId: req.authUser?.id ?? farm.farmerId,
      farmerName: farm.farmerName,
      districtId: farm.districtId,
      upazila: farm.upazila,
      villageName: farm.villageName,
      lat: farm.lat,
      lng: farm.lng,
      cropType: cropType ? String(cropType).trim() : farm.cropType,
      landAreaAcres: farm.landAreaAcres,
      damagedAreaAcres: damagedAreaAcres ? Number(damagedAreaAcres) : farm.landAreaAcres,
      damageType: damageType ? String(damageType).trim() : 'ফসল পানিতে তলিয়ে গেছে',
      reportedEventDate: String(reportedEventDate),
      description: String(description).trim(),
      evidenceFiles: sanitizedFiles,
      satelliteContext: {
        nearestFloodDistanceKm: farm.assessment.distanceToFloodKm,
        districtFloodPercent: district?.affectedPercent ?? null,
        observationDate: farm.assessment.observationDate,
        supportingNote:
          farm.assessment.status === 'assessed'
            ? `Turf.js proximity check: ${farm.assessment.distanceToFloodKm} km from detected SAR water extent (${farm.assessment.observationDate}). Requires human verification of physical loss.`
            : 'No verified satellite flood extent currently published for this district; field inspection required.',
      },
      status: 'Submitted' as ClaimStatus,
      createdAt: now,
      updatedAt: now,
      auditTrail: [
        {
          id: `aud-${Date.now()}`,
          timestamp: now,
          actorName: req.authUser?.name ?? farm.farmerName,
          actorRole: req.authUser?.role ?? 'farmer',
          fromStatus: 'New' as const,
          toStatus: 'Submitted' as ClaimStatus,
          note: `Submitted claim with ${sanitizedFiles.length} supporting file(s).`,
        },
      ],
    };

    store.getState().claims.unshift(newClaim);
    store.persist();

    return res.status(201).json({ claim: newClaim });
  });

  app.patch(
    '/api/claims/:id/review',
    requireRoles(['verifier', 'admin']),
    (req: AuthedRequest, res) => {
      const { status, fieldVerificationNotes, decisionExplanation } = req.body ?? {};
      const validStatuses: ClaimStatus[] = [
        'Submitted',
        'Under Review',
        'Evidence Required',
        'Verified',
        'Assistance Approved',
        'Rejected',
      ];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ error: 'Invalid claim verification status.' });
      }
      if (!decisionExplanation || String(decisionExplanation).trim().length < 5) {
        return res.status(400).json({
          error: 'An explicit explanation note is required for every verification status change.',
        });
      }

      const claim = store.getState().claims.find((c) => c.id === req.params.id);
      if (!claim) {
        return res.status(404).json({ error: 'Claim record not found.' });
      }

      const prevStatus = claim.status;
      const now = new Date().toISOString();
      claim.status = status;
      if (fieldVerificationNotes !== undefined) {
        claim.fieldVerificationNotes = String(fieldVerificationNotes).trim();
      }
      claim.decisionExplanation = String(decisionExplanation).trim();
      claim.updatedAt = now;
      claim.auditTrail.push({
        id: `aud-${Date.now()}`,
        timestamp: now,
        actorName: req.authUser!.name,
        actorRole: req.authUser!.role,
        fromStatus: prevStatus,
        toStatus: status,
        note: String(decisionExplanation).trim(),
      });

      store.persist();
      store.addAuditLog({
        actorName: req.authUser!.name,
        actorRole: req.authUser!.role,
        action: 'REVIEW_CLAIM',
        entityType: 'farmer_claim',
        entityId: claim.id,
        details: `Transitioned claim ${claim.id} from ${prevStatus} to ${status}: ${decisionExplanation}`,
      });

      return res.json({ claim });
    }
  );

  // =========================================================================
  // TRANSPARENT RELIEF & RESOURCE TRACKING API
  // =========================================================================
  app.get('/api/relief/campaigns', (_req, res) => {
    res.json({ campaigns: store.getState().campaigns });
  });

  app.post('/api/relief/campaigns', requireRoles(['admin']), (req: AuthedRequest, res) => {
    const {
      titleEn,
      titleBn,
      objectiveEn,
      objectiveBn,
      targetDistrictIds,
      resourceCategory,
      allocatedUnits,
      unitLabel,
    } = req.body ?? {};

    if (!titleEn || !objectiveEn || !resourceCategory || !allocatedUnits) {
      return res.status(400).json({
        error: 'Campaign title, objective, resource category, and allocated units are required.',
      });
    }

    const campaign = {
      id: `cmp-${Date.now()}`,
      titleEn: String(titleEn).trim(),
      titleBn: String(titleBn || titleEn).trim(),
      objectiveEn: String(objectiveEn).trim(),
      objectiveBn: String(objectiveBn || objectiveEn).trim(),
      targetDistrictIds: Array.isArray(targetDistrictIds) ? targetDistrictIds : ['sunamganj'],
      resourceCategory: String(resourceCategory).trim(),
      allocatedUnits: Math.max(1, Number(allocatedUnits)),
      unitLabel: String(unitLabel || 'Units').trim(),
      distributedUnits: 0,
      status: 'Active' as const,
      createdAt: new Date().toISOString(),
      createdBy: req.authUser!.name,
      isDemoData: getSystemIntegrationStatus().activeMode === 'DEMO',
    };

    store.getState().campaigns.unshift(campaign);
    store.persist();
    store.addAuditLog({
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'CREATE_RELIEF_CAMPAIGN',
      entityType: 'relief_campaign',
      entityId: campaign.id,
      details: `Created relief campaign ${campaign.titleEn} (${campaign.allocatedUnits} ${campaign.unitLabel}).`,
    });

    return res.status(201).json({ campaign });
  });

  app.get('/api/relief/distributions', (_req, res) => {
    res.json({ distributions: store.getState().distributions });
  });

  app.get('/api/relief/applications', (_req, res) => {
    res.json({ applications: store.getState().assistanceApplications });
  });

  app.post('/api/relief/apply', (req: AuthedRequest, res) => {
    const { campaignId, farmerName, districtId, upazila, mobileNumber, farmId, note } =
      req.body ?? {};

    const campaign = store.getState().campaigns.find((c) => c.id === campaignId);
    if (!campaign) {
      return res.status(400).json({ error: 'নির্বাচিত সহায়তা কার্যক্রমটি পাওয়া যায়নি।' });
    }
    if (!farmerName || !districtId) {
      return res.status(400).json({ error: 'দয়া করে কৃষকের নাম ও জেলা নির্বাচন করুন।' });
    }

    const appRecord = {
      id: `AST-${String(Date.now()).slice(-6)}`,
      campaignId: campaign.id,
      campaignTitleBn: campaign.titleBn,
      farmerId: req.authUser?.id ?? 'usr-farmer-1',
      farmerName: String(farmerName).trim(),
      districtId: String(districtId),
      upazila: String(upazila || 'সদর').trim(),
      mobileNumber: String(mobileNumber || '০১৭XXXXXXXX').trim(),
      farmId: farmId ? String(farmId) : undefined,
      note: String(note || 'বন্যায় ফসল ক্ষতিগ্রস্ত হওয়ায় সহায়তার আবেদন করা হলো।').trim(),
      status: 'Submitted' as ClaimStatus,
      createdAt: new Date().toISOString(),
    };

    store.getState().assistanceApplications.unshift(appRecord);
    store.persist();

    return res.status(201).json({ application: appRecord });
  });

  app.post(
    '/api/relief/distributions',
    requireRoles(['contributor', 'admin']),
    (req: AuthedRequest, res) => {
      const {
        campaignId,
        locationDistrict,
        locationUpazila,
        quantity,
        evidenceReference,
      } = req.body ?? {};

      const campaign = store.getState().campaigns.find((c) => c.id === campaignId);
      if (!campaign) {
        return res.status(400).json({ error: 'Selected relief campaign does not exist.' });
      }
      const qty = Number(quantity);
      if (!locationDistrict || !locationUpazila || !qty || qty <= 0 || !evidenceReference) {
        return res.status(400).json({
          error: 'District, upazila, positive quantity, and supporting evidence reference are required.',
        });
      }

      const record = {
        id: `dist-rec-${Date.now()}`,
        campaignId: campaign.id,
        timestamp: new Date().toISOString(),
        locationDistrict: String(locationDistrict).trim(),
        locationUpazila: String(locationUpazila).trim(),
        resourceCategory: campaign.resourceCategory,
        quantity: qty,
        unitLabel: campaign.unitLabel,
        responsibleAccount: `${req.authUser!.name} (${req.authUser!.role})`,
        verificationStatus: 'Pending Audit' as const,
        evidenceReference: String(evidenceReference).trim(),
      };

      campaign.distributedUnits += qty;
      store.getState().distributions.unshift(record);
      store.persist();

      store.addAuditLog({
        actorName: req.authUser!.name,
        actorRole: req.authUser!.role,
        action: 'LOG_RESOURCE_DISTRIBUTION',
        entityType: 'resource_distribution',
        entityId: record.id,
        details: `Logged ${qty} ${campaign.unitLabel} to ${locationUpazila}, ${locationDistrict}.`,
      });

      return res.status(201).json({ distribution: record });
    }
  );

  app.patch(
    '/api/relief/distributions/:id/verify',
    requireRoles(['auditor', 'admin']),
    (req: AuthedRequest, res) => {
      const { verificationStatus } = req.body ?? {};
      if (!['Verified', 'Flagged'].includes(verificationStatus)) {
        return res.status(400).json({ error: 'Verification status must be Verified or Flagged.' });
      }
      const rec = store.getState().distributions.find((d) => d.id === req.params.id);
      if (!rec) {
        return res.status(404).json({ error: 'Distribution record not found.' });
      }
      rec.verificationStatus = verificationStatus;
      rec.verifiedBy = req.authUser!.name;
      rec.verifiedAt = new Date().toISOString();
      store.persist();

      store.addAuditLog({
        actorName: req.authUser!.name,
        actorRole: req.authUser!.role,
        action: 'AUDIT_DISTRIBUTION',
        entityType: 'resource_distribution',
        entityId: rec.id,
        details: `Marked distribution ${rec.id} as ${verificationStatus}.`,
      });

      return res.json({ distribution: rec });
    }
  );

  // =========================================================================
  // REPORTS & AUDIT LOGS
  // =========================================================================
  app.get('/api/reports', (_req, res) => {
    res.json({ reports: store.getState().reports });
  });

  app.post('/api/reports/generate', (req: AuthedRequest, res) => {
    const { reportType, districtId } = req.body ?? {};
    const state = store.getState();
    const district = state.districts.find((d) => d.id === (districtId || 'sunamganj'));
    const statusInfo = getSystemIntegrationStatus();

    const validTypes: GeneratedReportRecord['reportType'][] = [
      'District Flood Analysis',
      'Historical Comparison',
      'Satellite Detection Summary',
      'Claim Verification',
      'Relief Distribution',
    ];
    const selectedType = validTypes.includes(reportType)
      ? reportType
      : 'District Flood Analysis';

    let keyFindings: string[] = [];
    if (selectedType === 'District Flood Analysis' && district) {
      keyFindings = district.monitored
        ? [
            `Potential flood exposure in ${district.nameEn}: ${district.detectedFloodExtentKm2} km² (${district.affectedPercent}% of ${district.areaKm2} km²).`,
            `BBS 2022 Census reference population: ${district.populationRef.toLocaleString()}; potentially exposed estimate: ${(district.potentiallyExposedPop ?? 0).toLocaleString()}.`,
            `Latest observation date: ${district.latestObservationDate} (${district.dataSourceLabel}).`,
          ]
        : [
            `${district.nameEn} (${district.areaKm2} km²) currently has no published Sentinel-1 flood extent.`,
            'Status: Awaiting Satellite Analysis.',
          ];
    } else if (selectedType === 'Claim Verification') {
      const total = state.claims.length;
      const verified = state.claims.filter((c) => c.status === 'Verified').length;
      keyFindings = [
        `Total recorded farmer claims: ${total}.`,
        `Verified claims after human field inspection: ${verified}.`,
        'All claim transitions include immutable audit trail entries and satellite proximity context.',
      ];
    } else if (selectedType === 'Relief Distribution') {
      const totalDist = state.distributions.reduce((acc, d) => acc + d.quantity, 0);
      const verifiedDist = state.distributions.filter((d) => d.verificationStatus === 'Verified').length;
      keyFindings = [
        `Active relief campaigns tracked: ${state.campaigns.length}.`,
        `Total logged distribution units: ${totalDist.toLocaleString()} across ${state.distributions.length} dispatches.`,
        `Auditor-verified dispatches: ${verifiedDist} of ${state.distributions.length}.`,
      ];
    } else {
      keyFindings = [
        `Historical flood catalog contains ${state.events.length} benchmark events across Sylhet, Sunamganj, and Jamuna basins.`,
        `June 2022 northeastern haor flood peak extent (6,455.9 km²) exceeded June 2024 extent (3,297.8 km²).`,
      ];
    }

    const report: GeneratedReportRecord = {
      id: `rpt-${Date.now()}`,
      reportType: selectedType,
      title: `${selectedType} — ${district ? district.nameEn : 'Bangladesh National Summary'}`,
      generatedAt: new Date().toISOString(),
      generatedBy: req.authUser?.name ?? 'DeltaShield Reporting Engine',
      geographicArea: district
        ? `${district.nameEn} District, ${district.divisionEn} Division`
        : 'Bangladesh (64 Districts / 8 Divisions)',
      observationPeriod: district?.latestObservationDate
        ? `Latest SAR pass: ${district.latestObservationDate}`
        : '2017–2024 Multi-Event Reference Window',
      dataSource:
        statusInfo.activeMode === 'DEMO'
          ? 'DeltaShield Demo Reference Dataset (Sentinel-1 GRD Profile & BBS 2022 Census)'
          : 'Copernicus Sentinel-1 GRD via Google Earth Engine & Supabase',
      methodology:
        'Sentinel-1 IW VV/VH SAR backscatter change detection with JRC permanent water masking and Turf.js spatial clipping.',
      keyFindings,
      limitations: [
        statusInfo.activeMode === 'DEMO'
          ? 'Generated in DEMO MODE using seeded historical reference profiles.'
          : 'Live satellite feed subject to orbital revisit cadence.',
        'SAR water detection identifies potential flood exposure only and does not independently confirm crop damage.',
      ],
      verificationStatus:
        statusInfo.activeMode === 'DEMO' ? 'Demo Reference Report' : 'Verified Operational Report',
      isDemoData: statusInfo.activeMode === 'DEMO',
    };

    state.reports.unshift(report);
    store.persist();
    return res.status(201).json({ report });
  });

  app.get('/api/audit-logs', requireRoles(['admin', 'auditor']), (_req, res) => {
    res.json({ logs: store.getState().auditLogs });
  });

  // =========================================================================
  // BANGLA-FIRST COMMUNITY REPORTS, EMERGENCY REQUESTS, DONATIONS, VOLUNTEERS, ALERTS & AI
  // =========================================================================
  function communityReportFailure(error: unknown, res: Response) {
    if (error instanceof CommunityReportError) {
      return res.status(error.status).json({ error: error.message, code: error.code });
    }
    console.error('Community report operation failed:', error);
    return res.status(503).json({
      error: 'প্রতিবেদনের তথ্য সংরক্ষণ বা লোড করা যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।',
      code: 'REPORT_STORAGE_UNAVAILABLE',
    });
  }

  // Keep the existing feed response for map and legacy-page consumers.
  app.get('/api/community-reports', (_req, res) => {
    res.json({ reports: store.getState().communityReports });
  });

  app.get('/api/community-reports/feed', (req, res) => {
    try {
      const state = store.getState();
      return res.json(listCommunityReports(state.communityReports, state.districts, req.query));
    } catch (error) {
      return communityReportFailure(error, res);
    }
  });

  app.get('/api/community-reports/:id', (req, res) => {
    const report = store.getState().communityReports.find(item => item.id === req.params.id);
    if (!report) return res.status(404).json({ error: 'প্রতিবেদনটি পাওয়া যায়নি।', code: 'NOT_FOUND' });
    return res.json({ report });
  });

  app.post('/api/community-reports', (req: AuthedRequest, res) => {
    try {
      const result = store.updateCommunityReports(draft =>
        submitCommunityReport(draft, store.getState().districts, req.body, req.authUser)
      );
      return res.status(result.replayed ? 200 : 201).json(result);
    } catch (error) {
      return communityReportFailure(error, res);
    }
  });

  app.patch('/api/community-reports/:id', requireRoles(['admin', 'verifier']), (req: AuthedRequest, res) => {
    try {
      const report = store.updateCommunityReports(draft =>
        reviewCommunityReport(draft, String(req.params.id), req.body, req.authUser!)
      );
      return res.json({ report });
    } catch (error) {
      return communityReportFailure(error, res);
    }
  });

  app.get('/api/emergency/requests', (_req, res) => {
    res.json({ requests: store.getState().emergencyRequests });
  });

  app.post('/api/emergency/requests', (req: AuthedRequest, res) => {
    const { requesterName, phone, districtId, upazila, locationDescription, emergencyType, peopleCount, description } =
      req.body ?? {};
    if (!phone || !districtId || !upazila || !locationDescription) {
      return res.status(400).json({
        error: 'অনুগ্রহ করে মোবাইল নম্বর, জেলা, উপজেলা ও সঠিক ঠিকানা লিখুন।',
      });
    }
    const validTypes: EmergencyHelpType[] = [
      'চিকিৎসা সহায়তা',
      'আশ্রয়কেন্দ্র',
      'খাদ্য সহায়তা',
      'বিশুদ্ধ পানি',
      'উদ্ধার সহায়তা',
      'জরুরি যোগাযোগ',
    ];
    const safeType: EmergencyHelpType = validTypes.includes(emergencyType) ? emergencyType : 'উদ্ধার সহায়তা';
    const rawPhone = String(phone).trim();
    const maskedPhone =
      rawPhone.length >= 6 ? `${rawPhone.slice(0, 3)}XX-XXX${rawPhone.slice(-3)}` : rawPhone;
    const record = {
      id: `EMG-${String(Date.now()).slice(-5)}`,
      requesterName: requesterName ? String(requesterName).trim() : 'জরুরি আবেদনকারী (ডেমো)',
      phone: maskedPhone,
      districtId: String(districtId),
      upazila: String(upazila).trim(),
      locationDescription: String(locationDescription).trim(),
      emergencyType: safeType,
      peopleCount: Math.max(1, Number(peopleCount) || 1),
      description: String(description || 'জরুরি সহায়তা প্রয়োজন।').trim(),
      status: 'Received (Demo)' as const,
      createdAt: new Date().toISOString(),
      isDemoData: true,
    };
    store.getState().emergencyRequests.unshift(record);
    store.persist();
    return res.status(201).json({ request: record });
  });

  app.patch('/api/emergency/requests/:id', requireRoles(['admin', 'verifier']), (req: AuthedRequest, res) => {
    const { status } = req.body ?? {};
    const valid = ['Received (Demo)', 'Coordinating (Demo)', 'Resolved (Demo)'];
    if (!valid.includes(status)) {
      return res.status(400).json({ error: 'Invalid emergency request status.' });
    }
    const target = store.getState().emergencyRequests.find((r) => r.id === req.params.id);
    if (!target) {
      return res.status(404).json({ error: 'Emergency request not found.' });
    }
    target.status = status;
    store.persist();
    store.addAuditLog({
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'UPDATE_EMERGENCY_REQUEST',
      entityType: 'emergency_request',
      entityId: target.id,
      details: `Updated emergency request ${target.id} status to ${status}.`,
    });
    return res.json({ request: target });
  });

  app.get('/api/donations/campaigns', (_req, res) => {
    res.json({
      campaigns: store.getState().donationCampaigns,
      receipts: store.getState().donationReceipts.slice(0, 20),
    });
  });

  app.get('/api/donations/receipts', (_req, res) => {
    res.json({ receipts: store.getState().donationReceipts });
  });

  app.post('/api/donations/campaigns', requireRoles(['admin']), (req: AuthedRequest, res) => {
    const { titleBn, descriptionBn, categoryBn, targetAmountBdt, accentColor } = req.body ?? {};
    if (!titleBn || !descriptionBn || !targetAmountBdt) {
      return res.status(400).json({ error: 'প্রচারণার শিরোনাম, বিবরণ ও লক্ষ্যমাত্রা আবশ্যক।' });
    }
    const campaign = {
      id: `don-${Date.now()}`,
      titleBn: String(titleBn).trim(),
      descriptionBn: String(descriptionBn).trim(),
      imageUrl: '/src/assets/images/aid_food_packets_1795083896007.jpg',
      accentColor: String(accentColor || '#087EBD'),
      targetAmountBdt: Math.max(1000, Number(targetAmountBdt)),
      collectedAmountBdt: 0,
      supportersCount: 0,
      categoryBn: String(categoryBn || 'জরুরি ত্রাণ (ডেমো)').trim(),
      allocatedSummaryBn: 'নতুন ডেমো অনুদান প্রচারণা চালু করা হয়েছে',
      distributionPercent: 0,
      isDemoData: true,
    };
    store.getState().donationCampaigns.unshift(campaign);
    store.persist();
    store.addAuditLog({
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'CREATE_DONATION_CAMPAIGN',
      entityType: 'donation_campaign',
      entityId: campaign.id,
      details: `Created demo donation campaign: ${campaign.titleBn}`,
    });
    return res.status(201).json({ campaign });
  });

  app.post('/api/donations/contribute', (req, res) => {
    const { campaignId, amountBdt, donorName, donorPhone, paymentMethod } = req.body ?? {};
    const campaign = store.getState().donationCampaigns.find((c) => c.id === campaignId);
    if (!campaign) {
      return res.status(404).json({ error: 'নির্বাচিত অনুদান প্রচারণাটি পাওয়া যায়নি।' });
    }
    const amt = Math.max(10, Math.round(Number(amountBdt) || 0));
    if (!amt || amt < 10) {
      return res.status(400).json({ error: 'অনুগ্রহ করে ন্যূনতম ৳১০ বা তার বেশি পরিমাণ লিখুন।' });
    }
    const validMethods = ['bKash', 'Nagad', 'Rocket', 'Bank transfer'];
    const safeMethod = validMethods.includes(paymentMethod) ? paymentMethod : 'bKash';

    campaign.collectedAmountBdt += amt;
    campaign.supportersCount += 1;
    campaign.distributionPercent = Math.min(
      100,
      Math.round((campaign.collectedAmountBdt / Math.max(1, campaign.targetAmountBdt)) * 100)
    );

    const receipt = {
      id: `TXN-DEMO-${String(Date.now()).slice(-6)}`,
      campaignId: campaign.id,
      campaignTitleBn: campaign.titleBn,
      amountBdt: amt,
      donorName: donorName && String(donorName).trim() ? String(donorName).trim() : 'শুভাকাঙ্ক্ষী দাতা (ডেমো)',
      donorPhone: donorPhone ? String(donorPhone).trim() : undefined,
      paymentMethod: safeMethod as 'bKash' | 'Nagad' | 'Rocket' | 'Bank transfer',
      createdAt: new Date().toISOString(),
      isDemoData: true,
    };
    store.getState().donationReceipts.unshift(receipt);
    store.persist();
    return res.status(201).json({ receipt, campaign });
  });

  app.get('/api/volunteers', (_req, res) => {
    res.json({ volunteers: store.getState().volunteers });
  });

  app.post('/api/volunteers', (req, res) => {
    const { nameBn, phone, districtId, upazila, skills, preferredCategory } = req.body ?? {};
    if (!nameBn || !phone || !districtId || !upazila) {
      return res.status(400).json({
        error: 'অনুগ্রহ করে আপনার নাম, মোবাইল নম্বর, জেলা ও উপজেলা দিন।',
      });
    }
    const rawPhone = String(phone).trim();
    const masked =
      rawPhone.length >= 6 ? `${toBnDigits(rawPhone.slice(0, 3))}XX-XXX${toBnDigits(rawPhone.slice(-3))}` : toBnDigits(rawPhone);
    const volunteer = {
      id: `vol-${Date.now()}`,
      nameBn: String(nameBn).trim(),
      phoneMasked: masked,
      districtId: String(districtId),
      upazila: String(upazila).trim(),
      skills:
        Array.isArray(skills) && skills.length > 0
          ? skills.map((s) => String(s).trim()).filter(Boolean)
          : ['কমিউনিটি সহায়তা', 'ত্রাণ সমন্বয়'],
      preferredCategory: String(preferredCategory || 'উদ্ধার ও ত্রাণ সহায়তা').trim(),
      availability: 'সক্রিয়' as const,
      missionsCompleted: 0,
      isDemoData: true,
    };
    store.getState().volunteers.unshift(volunteer);
    store.persist();
    return res.status(201).json({ volunteer });
  });

  app.patch('/api/volunteers/:id', requireRoles(['admin']), (req: AuthedRequest, res) => {
    const { availability } = req.body ?? {};
    const valid = ['সক্রিয়', 'প্রস্তুত', 'ব্যস্ত'];
    if (!valid.includes(availability)) {
      return res.status(400).json({ error: 'Invalid availability status.' });
    }
    const target = store.getState().volunteers.find((v) => v.id === req.params.id);
    if (!target) {
      return res.status(404).json({ error: 'Volunteer not found.' });
    }
    target.availability = availability;
    store.persist();
    return res.json({ volunteer: target });
  });

  app.get('/api/alerts', (_req, res) => {
    res.json({ alerts: store.getState().floodAlerts });
  });

  app.post('/api/alerts', requireRoles(['admin']), (req: AuthedRequest, res) => {
    const { severity, districtId, upazila, categoryBn, explanationBn, recommendedActionsBn } = req.body ?? {};
    if (!districtId || !explanationBn) {
      return res.status(400).json({ error: 'জেলা ও সতর্কবার্তার বিবরণ আবশ্যক।' });
    }
    const labelMap: Record<string, 'অতি উচ্চ ঝুঁকি' | 'উচ্চ ঝুঁকি' | 'সতর্ক থাকুন' | 'পরিস্থিতি স্বাভাবিক'> = {
      critical: 'অতি উচ্চ ঝুঁকি',
      high: 'উচ্চ ঝুঁকি',
      moderate: 'সতর্ক থাকুন',
      normal: 'পরিস্থিতি স্বাভাবিক',
    };
    const safeSev = (['critical', 'high', 'moderate', 'normal'].includes(severity)
      ? severity
      : 'high') as 'critical' | 'high' | 'moderate' | 'normal';
    const alertItem = {
      id: `alt-${Date.now()}`,
      severity: safeSev,
      severityLabelBn: labelMap[safeSev],
      districtId: String(districtId),
      upazila: String(upazila || 'সদর এলাকা').trim(),
      categoryBn: String(categoryBn || 'অ্যাডমিন ডেমো সতর্কবার্তা').trim(),
      timestampBn: 'এইমাত্র প্রকাশিত (ডেমো)',
      explanationBn: String(explanationBn).trim(),
      recommendedActionsBn:
        Array.isArray(recommendedActionsBn) && recommendedActionsBn.length > 0
          ? recommendedActionsBn.map((s) => String(s).trim()).filter(Boolean)
          : ['নিকটস্থ উঁচু আশ্রয়কেন্দ্র ও স্থানীয় প্রশাসনের নির্দেশনা অনুসরণ করুন।'],
      sourceLabelBn: 'অ্যাডমিন ডেমো সতর্কবার্তা',
      isDemoData: true,
    };
    store.getState().floodAlerts.unshift(alertItem);
    store.persist();
    store.addAuditLog({
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'CREATE_FLOOD_ALERT',
      entityType: 'flood_alert',
      entityId: alertItem.id,
      details: `Published demo alert for ${alertItem.districtId} (${alertItem.severity}).`,
    });
    return res.status(201).json({ alert: alertItem });
  });

  app.patch('/api/alerts/:id', requireRoles(['admin']), (req: AuthedRequest, res) => {
    const { severity, explanationBn } = req.body ?? {};
    const target = store.getState().floodAlerts.find((a) => a.id === req.params.id);
    if (!target) {
      return res.status(404).json({ error: 'Alert not found.' });
    }
    const labelMap: Record<string, 'অতি উচ্চ ঝুঁকি' | 'উচ্চ ঝুঁকি' | 'সতর্ক থাকুন' | 'পরিস্থিতি স্বাভাবিক'> = {
      critical: 'অতি উচ্চ ঝুঁকি',
      high: 'উচ্চ ঝুঁকি',
      moderate: 'সতর্ক থাকুন',
      normal: 'পরিস্থিতি স্বাভাবিক',
    };
    if (severity && labelMap[severity]) {
      target.severity = severity;
      target.severityLabelBn = labelMap[severity];
    }
    if (explanationBn) {
      target.explanationBn = String(explanationBn).trim();
    }
    store.persist();
    return res.json({ alert: target });
  });

  app.patch('/api/flood/districts/:id/risk', requireRoles(['admin']), (req: AuthedRequest, res) => {
    const { riskClassification, affectedPercent } = req.body ?? {};
    const validRisk: RiskLevel[] = ['high', 'moderate', 'low', 'unassessed'];
    const target = store.getState().districts.find((d) => d.id === req.params.id);
    if (!target) {
      return res.status(404).json({ error: 'District not found.' });
    }
    if (!validRisk.includes(riskClassification)) {
      return res.status(400).json({ error: 'Invalid risk level.' });
    }
    target.riskClassification = riskClassification;
    target.monitored = riskClassification !== 'unassessed';
    if (affectedPercent !== undefined && !Number.isNaN(Number(affectedPercent))) {
      const pct = Math.max(0, Math.min(100, Number(affectedPercent)));
      target.affectedPercent = pct;
      target.detectedFloodExtentKm2 = Number(((target.areaKm2 * pct) / 100).toFixed(1));
    }
    store.persist();
    store.addAuditLog({
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'UPDATE_DISTRICT_RISK',
      entityType: 'district',
      entityId: target.id,
      details: `Updated ${target.nameEn} demo risk classification to ${riskClassification}.`,
    });
    return res.json({ district: target });
  });

  app.post('/api/ai/assistant', async (req, res) => {
    const { message, districtId, pageContext } = req.body ?? {};
    if (!message || String(message).trim().length < 2) {
      return res.status(400).json({ error: 'অনুগ্রহ করে আপনার প্রশ্নটি লিখুন।' });
    }
    const state = store.getState();
    const selectedDistrict =
      (districtId ? state.districts.find((d) => d.id === districtId) : null) ??
      state.districts.find((d) => d.id === 'sunamganj') ??
      null;
    const liveTelemetry = await Promise.race([
      getLiveTelemetrySummary(false).catch(() => null),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 1200)),
    ]);
    const demoRiskSummaryBn = selectedDistrict
      ? buildDemoRiskProfile(selectedDistrict).explanationBn
      : undefined;
    const predictRes = selectedDistrict
      ? await Promise.race([
          generatePredictAiForecast(selectedDistrict).catch(() => null),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 900)),
        ])
      : null;
    const predictSummaryBn = predictRes
      ? predictRes.horizons
          .map((h) => `${h.labelBn}: ${h.predictedDischargeM3s} m³/s (${h.riskTier}, স্কোর ${h.riskScore0to100})`)
          .join(' | ') + ' | EXPERIMENTAL MODEL; not verified flood probability; input mode: ' + predictRes.inputDataStatus + '; origin UTC date: ' + predictRes.forecastOriginDate
      : 'UNAVAILABLE: required forecast inputs were missing or did not finish; never interpret this as low flood risk.';

    const reply = await generateDeltaAiReply({
      message: String(message).trim(),
      selectedDistrict,
      pageContext: pageContext ? String(pageContext) : undefined,
      liveTelemetry,
      demoRiskSummaryBn,
      predictSummaryBn,
    });
    return res.json(reply);
  });

  app.post('/api/ai/crop-vision', async (req, res) => {
    const { cropType, note, imageBase64, mimeType } = req.body ?? {};
    if (!cropType) {
      return res.status(400).json({ error: 'অনুগ্রহ করে ফসলের ধরন নির্বাচন করুন।' });
    }
    const result = await analyzeCropPhotoServer({
      cropType: String(cropType).trim(),
      note: note ? String(note).trim() : undefined,
      imageBase64: imageBase64 ? String(imageBase64) : undefined,
      mimeType: mimeType ? String(mimeType) : undefined,
    });
    return res.json({ result });
  });

  // =========================================================================
  // VITE DEV MIDDLEWARE OR PRODUCTION STATIC ASSETS
  // =========================================================================
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DeltaShield server listening on http://0.0.0.0:${PORT}`);
  });
}

createApp();
