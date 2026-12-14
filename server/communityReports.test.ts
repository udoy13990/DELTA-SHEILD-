import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CommunityReportError,
  listCommunityReports,
  reviewCommunityReport,
  submitCommunityReport,
} from './communityReports';
import type { CommunityReportState } from './communityReports';
import type { CommunityFloodReport, DistrictRecord, UserProfile, UserRole } from '../src/types';

const districts = [
  { id: 'sunamganj', nameBn: 'সুনামগঞ্জ', nameEn: 'Sunamganj', divisionId: 'sylhet' },
  { id: 'kurigram', nameBn: 'কুড়িগ্রাম', nameEn: 'Kurigram', divisionId: 'rangpur' },
] as DistrictRecord[];

const firstKey = '20d7763f-14d8-4fc3-8318-08cc4f63ee30';
const secondKey = '28cb9f2c-6d49-46ac-bbe3-e18415ed8f4e';

function state(): CommunityReportState {
  return { communityReports: [], communityReportSubmissions: [], auditLogs: [] };
}

function actor(role: UserRole = 'verifier'): UserProfile {
  return { id: 'reviewer-1', name: 'Field reviewer', email: 'reviewer@example.test', role, createdAt: '2026-12-01T00:00:00Z' };
}

function submission(overrides: Record<string, unknown> = {}) {
  return {
    districtId: 'sunamganj', upazila: 'তাহিরপুর', villageArea: 'পূর্বপাড়া',
    category: 'পানি বৃদ্ধি', description: 'এলাকার সংযোগ সড়কে পানি জমেছে।', submissionId: firstKey,
    ...overrides,
  };
}

function errorIs(status: number, code?: string) {
  return (error: unknown) => error instanceof CommunityReportError && error.status === status && (!code || error.code === code);
}

function fixture(id: string, overrides: Partial<CommunityFloodReport> = {}): CommunityFloodReport {
  return {
    id, districtId: 'sunamganj', divisionId: 'sylhet', upazila: 'তাহিরপুর', villageArea: 'পূর্বপাড়া',
    category: 'পানি বৃদ্ধি', description: 'এলাকার সংযোগ সড়কে পানি জমেছে।',
    reportedAt: '2026-12-01T12:00:00Z', status: 'Pending verification', isDemoData: true,
    ...overrides,
  };
}

describe('community report submission', () => {
  it('records a receipt and initial unverified history without exposing retry metadata', () => {
    const current = state();
    const result = submitCommunityReport(current, districts, submission());
    assert.equal(result.replayed, false);
    assert.equal(result.report.status, 'Pending verification');
    assert.equal(result.report.history?.[0].actorRole, 'citizen');
    assert.equal(result.report.revision, 0);
    assert.equal(result.report.isDemoData, true);
    assert.equal('submissionId' in result.report, false);
    assert.equal('fingerprint' in result.report, false);
    assert.equal(current.communityReportSubmissions[0].reportId, result.report.id);
  });

  it('returns the original receipt on a normalized retry without duplicating history', () => {
    const current = state();
    const first = submitCommunityReport(current, districts, submission());
    const retry = submitCommunityReport(current, districts, submission({ description: '  এলাকার সংযোগ সড়কে পানি জমেছে।  ' }));
    assert.equal(retry.replayed, true);
    assert.equal(retry.report.id, first.report.id);
    assert.equal(current.communityReports.length, 1);
    assert.equal(current.communityReportSubmissions.length, 1);
    assert.equal(retry.report.history?.length, 1);
  });

  it('rejects reusing a retry key for a changed payload without modifying state', () => {
    const current = state();
    submitCommunityReport(current, districts, submission());
    const before = structuredClone(current);
    assert.throws(() => submitCommunityReport(current, districts, submission({ villageArea: 'অন্য এলাকা' })), errorIs(409, 'SUBMISSION_CONFLICT'));
    assert.deepEqual(current, before);
  });

  it('assigns distinct receipts to distinct submissions', () => {
    const current = state();
    const first = submitCommunityReport(current, districts, submission());
    const second = submitCommunityReport(current, districts, submission({ submissionId: secondKey }));
    assert.notEqual(first.report.id, second.report.id);
    assert.equal(current.communityReports.length, 2);
  });

  it('continues to accept valid submissions from older clients without a retry key', () => {
    const current = state();
    const result = submitCommunityReport(current, districts, submission({ submissionId: undefined }));
    assert.equal(result.replayed, false);
    assert.equal(current.communityReportSubmissions.length, 0);
  });

  it('does not publish a signed-in account name when the optional public name is omitted', () => {
    const result = submitCommunityReport(state(), districts, submission(), actor());
    assert.equal(result.report.reporterName, 'নাগরিক প্রতিবেদক (ডেমো)');
    assert.notEqual(result.report.history?.[0].actorName, actor().name);
  });

  it('rejects malformed, oversized and geographically inconsistent input before mutation', () => {
    const invalidInputs: unknown[] = [
      null, [], 'bad body', submission({ districtId: 'unknown' }),
      submission({ divisionId: 'rangpur' }), submission({ upazila: '   ' }),
      submission({ description: {} }), submission({ description: 'abc' }),
      submission({ description: 'x'.repeat(2001) }), submission({ villageArea: 'x'.repeat(161) }),
      submission({ reporterName: 'x'.repeat(81) }), submission({ category: 'unknown' }),
      submission({ submissionId: 'not-a-uuid' }),
    ];
    for (const input of invalidInputs) {
      const current = state();
      assert.throws(() => submitCommunityReport(current, districts, input), errorIs(400));
      assert.deepEqual(current, state());
    }
  });
});

describe('community report review', () => {
  it('requires an authorized reviewer even when called outside the HTTP middleware', () => {
    const current = state();
    const { report } = submitCommunityReport(current, districts, submission());
    for (const role of ['farmer', 'contributor', 'auditor'] as UserRole[]) {
      assert.throws(() => reviewCommunityReport(current, report.id,
        { status: 'Under review', note: 'A sufficient review note', expectedRevision: 0 }, actor(role)), errorIs(403));
    }
    assert.equal(current.auditLogs.length, 0);
    assert.equal(report.revision, 0);
  });

  it('supports a reviewed resolution and reopening, with a matching audit entry for each decision', () => {
    const current = state();
    const { report } = submitCommunityReport(current, districts, submission());
    for (const [revision, status] of ['Under review', 'Verified', 'Resolved', 'Under review'].entries()) {
      reviewCommunityReport(current, report.id, { status, note: 'Field evidence reviewed', expectedRevision: revision }, actor());
      assert.equal(report.revision, revision + 1);
      assert.equal(report.history?.at(-1)?.toStatus, status);
      assert.equal(current.auditLogs[0].entityId, report.id);
      assert.equal(current.auditLogs[0].timestamp, report.history?.at(-1)?.timestamp);
    }
    assert.equal(current.auditLogs.length, 4);
    assert.equal(report.history?.length, 5);
  });

  it('rejects skipped review stages and missing reasons without changing the report or audit log', () => {
    const current = state();
    const { report } = submitCommunityReport(current, districts, submission());
    const before = structuredClone(current);
    assert.throws(() => reviewCommunityReport(current, report.id,
      { status: 'Resolved', note: 'Trying to skip review', expectedRevision: 0 }, actor()), errorIs(409, 'INVALID_TRANSITION'));
    for (const note of ['', '    ', {}, 'x'.repeat(501)]) {
      assert.throws(() => reviewCommunityReport(current, report.id,
        { status: 'Under review', note, expectedRevision: 0 }, actor()), errorIs(400));
    }
    assert.deepEqual(current, before);
  });

  it('rejects stale concurrent decisions and preserves the first reviewer’s work', () => {
    const current = state();
    const { report } = submitCommunityReport(current, districts, submission());
    reviewCommunityReport(current, report.id, { status: 'Under review', note: 'First reviewer started', expectedRevision: 0 }, actor());
    const before = structuredClone(current);
    assert.throws(() => reviewCommunityReport(current, report.id,
      { status: 'Verified', note: 'Second reviewer decision', expectedRevision: 0 }, actor('admin')), errorIs(409, 'STALE_REPORT'));
    assert.deepEqual(current, before);
    const retry = submitCommunityReport(current, districts, submission());
    assert.equal(retry.report.revision, 1);
    assert.equal(current.communityReports.length, 1);
  });

  it('requires an integer revision and returns a missing-report error', () => {
    const current = state();
    const { report } = submitCommunityReport(current, districts, submission());
    for (const expectedRevision of [undefined, '0', -1, 0.5]) {
      assert.throws(() => reviewCommunityReport(current, report.id,
        { status: 'Under review', note: 'Review note', expectedRevision }, actor()), errorIs(400));
    }
    assert.throws(() => reviewCommunityReport(current, 'missing', {}, actor()), errorIs(404));
  });

  it('reviews older saved reports without fabricating prior review history', () => {
    const current = state();
    current.communityReports.push(fixture('legacy', { status: 'Verified' }));
    const updated = reviewCommunityReport(current, 'legacy', {
      status: 'Resolved', note: 'Resolution checked in field', expectedRevision: 0,
    }, actor('admin'));
    assert.equal(updated.history?.length, 1);
    assert.equal(updated.history?.[0].fromStatus, 'Verified');
    assert.equal(updated.revision, 1);
  });
});

describe('community report feed', () => {
  const reports = [
    fixture('new', { reportedAt: '2026-12-02T12:00:00Z', status: 'Verified' }),
    fixture('older-bn', { reportedAt: '২০২৬-১২-০১T১২:০০:০০Z' }),
    fixture('other-district', { districtId: 'kurigram', upazila: 'চিলমারী', reportedAt: '2026-12-03T12:00:00Z' }),
    fixture('same-time', { reportedAt: '2026-12-02T12:00:00Z' }),
  ];

  it('combines district and text filters and counts statuses before the status filter', () => {
    const result = listCommunityReports(reports, districts, { districtId: 'sunamganj', search: 'SUNAMGANJ', status: 'Verified' });
    assert.deepEqual(result.reports.map(report => report.id), ['new']);
    assert.equal(result.total, 1);
    assert.equal(result.statusCounts.Verified, 1);
    assert.equal(result.statusCounts['Pending verification'], 2);
    assert.equal(listCommunityReports(reports, districts, { search: 'চিলমারী' }).total, 1);
    assert.equal(listCommunityReports(reports, districts, { search: 'older-bn' }).total, 1);
  });

  it('orders Bengali timestamps correctly and paginates without mutating the source', () => {
    const before = structuredClone(reports);
    const first = listCommunityReports(reports, districts, { page: '1', pageSize: '2' });
    const second = listCommunityReports(reports, districts, { page: '2', pageSize: '2' });
    assert.equal(first.reports[0].id, 'other-district');
    assert.equal(second.reports.at(-1)?.id, 'older-bn');
    assert.equal(new Set([...first.reports, ...second.reports].map(report => report.id)).size, 4);
    assert.deepEqual(reports, before);
  });

  it('clamps pages after results shrink and represents an empty search accurately', () => {
    assert.equal(listCommunityReports(reports, districts, { page: '999', pageSize: '2' }).page, 2);
    const result = listCommunityReports(reports, districts, { search: 'no-match', page: '3' });
    assert.equal(result.page, 1);
    assert.equal(result.total, 0);
    assert.deepEqual(result.reports, []);
    assert.equal(Object.values(result.statusCounts).reduce((sum, count) => sum + count, 0), 0);
  });

  it('rejects unbounded pagination, malformed query values and invalid filters', () => {
    for (const query of [
      { page: '-1' }, { page: '1.5' }, { pageSize: '51' }, { pageSize: '0' },
      { search: ['text'] }, { search: 'x'.repeat(121) }, { districtId: 'unknown' }, { status: 'anything' },
    ]) assert.throws(() => listCommunityReports(reports, districts, query), errorIs(400));
  });
});
