import type { CommunityProblemCategory, CommunityReportStatus } from '../types';

export const COMMUNITY_REPORT_CATEGORIES: readonly CommunityProblemCategory[] = [
  'পানি বৃদ্ধি',
  'রাস্তা ডুবে গেছে',
  'ঘরবাড়িতে পানি',
  'ফসলের ক্ষতি',
  'বাঁধ ভেঙে গেছে',
  'বিশুদ্ধ পানির সংকট',
  'আশ্রয়ের প্রয়োজন',
  'অন্যান্য',
];

export const COMMUNITY_REPORT_STATUSES: readonly CommunityReportStatus[] = [
  'Pending verification',
  'Under review',
  'Verified',
  'Resolved',
];

export const COMMUNITY_REPORT_STATUS_LABELS: Record<CommunityReportStatus, string> = {
  'Pending verification': 'যাচাইয়ের অপেক্ষায়',
  'Under review': 'পর্যালোচনাধীন',
  Verified: 'যাচাইকৃত',
  Resolved: 'সমাধান হয়েছে',
};

export const COMMUNITY_REPORT_TRANSITIONS: Record<CommunityReportStatus, readonly CommunityReportStatus[]> = {
  'Pending verification': ['Under review'],
  'Under review': ['Verified', 'Pending verification'],
  Verified: ['Resolved', 'Under review'],
  Resolved: ['Under review'],
};

export const COMMUNITY_REPORT_LIMITS = {
  descriptionMin: 4,
  descriptionMax: 2000,
  locationMax: 160,
  upazilaMax: 100,
  reporterNameMax: 80,
  reviewNoteMin: 5,
  reviewNoteMax: 500,
  searchMax: 120,
} as const;

// Older demo fixtures contain Bengali digits in their ISO timestamps.
export function communityReportTimestamp(value: string): number {
  const normalized = value.replace(/[০-৯]/g, digit => String('০১২৩৪৫৬৭৮৯'.indexOf(digit)));
  const timestamp = Date.parse(normalized);
  return Number.isFinite(timestamp) ? timestamp : 0;
}

export function formatCommunityReportDate(value: string): string {
  const timestamp = communityReportTimestamp(value);
  if (!timestamp) return 'তারিখ পাওয়া যায়নি';
  return new Intl.DateTimeFormat('bn-BD', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Dhaka',
  }).format(timestamp);
}
