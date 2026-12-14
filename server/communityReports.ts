import crypto from 'crypto';
import {
  COMMUNITY_REPORT_CATEGORIES,
  COMMUNITY_REPORT_LIMITS as LIMITS,
  COMMUNITY_REPORT_STATUSES,
  COMMUNITY_REPORT_TRANSITIONS,
  communityReportTimestamp,
} from '../src/data/communityReports';
import type {
  AuditLogRecord,
  CommunityFloodReport,
  CommunityProblemCategory,
  CommunityReportFeed,
  CommunityReportStatus,
  DistrictRecord,
  UserProfile,
} from '../src/types';

export interface CommunityReportSubmission {
  submissionId: string;
  fingerprint: string;
  reportId: string;
}

export interface CommunityReportState {
  communityReports: CommunityFloodReport[];
  communityReportSubmissions: CommunityReportSubmission[];
  auditLogs: AuditLogRecord[];
}

export class CommunityReportError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
    this.name = 'CommunityReportError';
  }
}

function invalid(message: string): never {
  throw new CommunityReportError(400, 'INVALID_INPUT', message);
}

function objectInput(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    invalid('অনুগ্রহ করে সঠিক ফর্মের তথ্য পাঠান।');
  }
  return input as Record<string, unknown>;
}

function text(value: unknown, label: string, min: number, max: number, fallback?: string): string {
  if (value === undefined || value === null || value === '') {
    if (fallback !== undefined) return fallback;
    invalid(`${label} লিখুন।`);
  }
  if (typeof value !== 'string') invalid(`${label} সঠিকভাবে লিখুন।`);
  const normalized = value.trim().normalize('NFC');
  if (normalized.length < min || normalized.length > max) {
    invalid(`${label}: ${min}–${max} অক্ষরের মধ্যে লিখুন।`);
  }
  return normalized;
}

export function submitCommunityReport(
  state: CommunityReportState,
  districts: readonly DistrictRecord[],
  input: unknown,
  actor?: UserProfile
): { report: CommunityFloodReport; replayed: boolean } {
  const body = objectInput(input);
  const districtId = text(body.districtId, 'জেলা', 1, 80);
  const district = districts.find(item => item.id === districtId);
  if (!district) invalid('তালিকা থেকে একটি সঠিক জেলা নির্বাচন করুন।');
  if (body.divisionId !== undefined && body.divisionId !== district.divisionId) {
    invalid('নির্বাচিত বিভাগ ও জেলা মিলছে না।');
  }
  if (!COMMUNITY_REPORT_CATEGORIES.includes(body.category as CommunityProblemCategory)) {
    invalid('তালিকা থেকে সমস্যার ধরন নির্বাচন করুন।');
  }

  const payload = {
    divisionId: district.divisionId,
    districtId,
    upazila: text(body.upazila, 'উপজেলা', 1, LIMITS.upazilaMax),
    villageArea: text(body.villageArea, 'গ্রাম বা এলাকা', 1, LIMITS.locationMax, 'এলাকা কেন্দ্র'),
    category: body.category as CommunityProblemCategory,
    description: text(body.description, 'পরিস্থিতির বিবরণ', LIMITS.descriptionMin, LIMITS.descriptionMax),
    reporterName: text(body.reporterName, 'প্রতিবেদকের নাম', 1, LIMITS.reporterNameMax,
      'নাগরিক প্রতিবেদক (ডেমো)'),
    // This is filename metadata for older clients, not an uploaded attachment.
    photoName: body.photoName === undefined || body.photoName === '' ? undefined
      : text(body.photoName, 'ছবির নাম', 1, LIMITS.locationMax).replace(/[^a-zA-Z0-9._-]/g, '_'),
  };

  let submissionId: string | undefined;
  if (body.submissionId !== undefined) {
    submissionId = text(body.submissionId, 'অনুরোধের পরিচয়', 36, 36);
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(submissionId)) {
      invalid('অনুরোধের পরিচয় সঠিক নয়। ফর্মটি আবার খুলুন।');
    }
    submissionId = submissionId.toLowerCase();
  }
  const fingerprint = crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex');
  const previous = submissionId && state.communityReportSubmissions.find(item => item.submissionId === submissionId);
  if (previous) {
    if (previous.fingerprint !== fingerprint) {
      throw new CommunityReportError(409, 'SUBMISSION_CONFLICT', 'একই অনুরোধের পরিচয় দিয়ে ভিন্ন তথ্য পাঠানো হয়েছে।');
    }
    const report = state.communityReports.find(item => item.id === previous.reportId);
    if (!report) throw new CommunityReportError(409, 'SUBMISSION_CONFLICT', 'আগের অনুরোধটি পাওয়া যায়নি।');
    return { report, replayed: true };
  }

  const timestamp = new Date().toISOString();
  const report: CommunityFloodReport = {
    ...payload,
    id: `REP-${crypto.randomUUID()}`,
    reportedAt: timestamp,
    updatedAt: timestamp,
    status: 'Pending verification',
    revision: 0,
    isDemoData: true,
    history: [{
      id: crypto.randomUUID(),
      timestamp,
      actorName: payload.reporterName,
      actorRole: actor?.role ?? 'citizen',
      fromStatus: 'New',
      toStatus: 'Pending verification',
      note: 'নতুন প্রতিবেদন জমা হয়েছে; তথ্য এখনো যাচাই করা হয়নি।',
    }],
  };
  state.communityReports.unshift(report);
  if (submissionId) state.communityReportSubmissions.push({ submissionId, fingerprint, reportId: report.id });
  return { report, replayed: false };
}

export function reviewCommunityReport(
  state: CommunityReportState,
  reportId: string,
  input: unknown,
  actor: UserProfile
): CommunityFloodReport {
  if (!['admin', 'verifier'].includes(actor.role)) {
    throw new CommunityReportError(403, 'FORBIDDEN', 'পর্যালোচনার জন্য অনুমোদিত অ্যাকাউন্ট প্রয়োজন।');
  }
  const body = objectInput(input);
  const report = state.communityReports.find(item => item.id === reportId);
  if (!report) throw new CommunityReportError(404, 'NOT_FOUND', 'প্রতিবেদনটি পাওয়া যায়নি।');
  if (!Number.isSafeInteger(body.expectedRevision) || Number(body.expectedRevision) < 0) {
    invalid('প্রতিবেদনের বর্তমান সংস্করণ প্রয়োজন। তালিকা আবার লোড করুন।');
  }
  if (body.expectedRevision !== (report.revision ?? 0)) {
    throw new CommunityReportError(409, 'STALE_REPORT', 'অন্য কেউ প্রতিবেদনটি আপডেট করেছেন। সর্বশেষ তথ্য দেখে আবার সিদ্ধান্ত নিন।');
  }
  const status = body.status as CommunityReportStatus;
  if (!COMMUNITY_REPORT_STATUSES.includes(status)) invalid('পর্যালোচনার সঠিক অবস্থা নির্বাচন করুন।');
  if (!COMMUNITY_REPORT_TRANSITIONS[report.status].includes(status)) {
    throw new CommunityReportError(409, 'INVALID_TRANSITION', 'বর্তমান অবস্থা থেকে এই পরিবর্তনটি করা যাবে না।');
  }
  const note = text(body.note, 'যাচাই বা সিদ্ধান্তের কারণ', LIMITS.reviewNoteMin, LIMITS.reviewNoteMax);
  const timestamp = new Date().toISOString();
  const previousStatus = report.status;
  const entry = {
    id: crypto.randomUUID(),
    timestamp,
    actorName: actor.name,
    actorRole: actor.role,
    fromStatus: previousStatus,
    toStatus: status,
    note,
  };
  report.status = status;
  report.revision = (report.revision ?? 0) + 1;
  report.updatedAt = timestamp;
  report.history = [...(report.history ?? []), entry];
  state.auditLogs.unshift({
    id: `log-${crypto.randomUUID()}`,
    timestamp,
    actorName: actor.name,
    actorRole: actor.role,
    action: 'UPDATE_COMMUNITY_REPORT',
    entityType: 'community_report',
    entityId: report.id,
    details: `${previousStatus} -> ${status}. ${note}`,
  });
  return report;
}

function queryText(value: unknown, label: string, max: number): string {
  return value === undefined || value === '' ? '' : text(value, label, 1, max);
}

function positiveInteger(value: unknown, fallback: number, max: number): number {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) invalid('পৃষ্ঠার নম্বর সঠিক নয়।');
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed > max) invalid('পৃষ্ঠার সীমা সঠিক নয়।');
  return parsed;
}

export function listCommunityReports(
  reports: readonly CommunityFloodReport[],
  districts: readonly DistrictRecord[],
  query: Record<string, unknown>
): CommunityReportFeed {
  const search = queryText(query.search, 'অনুসন্ধান', LIMITS.searchMax).normalize('NFKC').toLocaleLowerCase();
  const districtId = queryText(query.districtId, 'জেলা', 80);
  const status = queryText(query.status, 'অবস্থা', 40);
  if (districtId && !districts.some(district => district.id === districtId)) invalid('সঠিক জেলা নির্বাচন করুন।');
  if (status && !COMMUNITY_REPORT_STATUSES.includes(status as CommunityReportStatus)) invalid('সঠিক অবস্থা নির্বাচন করুন।');
  const requestedPage = positiveInteger(query.page, 1, 1000000);
  const pageSize = positiveInteger(query.pageSize, 8, 50);
  const districtNames = new Map(districts.map(district => [district.id, `${district.nameBn} ${district.nameEn}`]));
  const matching = reports.filter(report => {
    if (districtId && report.districtId !== districtId) return false;
    const searchable = [report.id, report.category, report.upazila, report.villageArea,
      report.description, districtNames.get(report.districtId)].join(' ').normalize('NFKC').toLocaleLowerCase();
    return !search || searchable.includes(search);
  });
  const statusCounts = Object.fromEntries(COMMUNITY_REPORT_STATUSES.map(value => [value, 0])) as CommunityReportFeed['statusCounts'];
  for (const report of matching) statusCounts[report.status]++;
  const filtered = matching.filter(report => !status || report.status === status).sort((a, b) =>
    communityReportTimestamp(b.reportedAt) - communityReportTimestamp(a.reportedAt) || a.id.localeCompare(b.id));
  const total = filtered.length;
  const page = Math.min(requestedPage, Math.max(1, Math.ceil(total / pageSize)));
  return { reports: filtered.slice((page - 1) * pageSize, page * pageSize), total, page, pageSize, statusCounts };
}
