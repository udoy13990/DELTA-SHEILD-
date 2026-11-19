import React from 'react';
import type { DataIntegrityStatus } from '../types';

const STATUS_STYLES: Record<DataIntegrityStatus, { label: string; cls: string }> = {
  REAL: {
    label: 'REAL · প্রকৃত উৎস',
    cls: 'bg-emerald-50 text-emerald-800 border-emerald-300',
  },
  'MODEL OUTPUT': {
    label: 'MODEL OUTPUT · AI পূর্বাভাস',
    cls: 'bg-sky-50 text-sky-800 border-sky-300',
  },
  DEMO: {
    label: 'DEMO · নমুনা তথ্য',
    cls: 'bg-amber-50 text-amber-800 border-amber-300',
  },
  SIMULATION: {
    label: 'SIMULATION · সিমুলেশন',
    cls: 'bg-purple-50 text-purple-800 border-purple-300',
  },
  UNAVAILABLE: {
    label: 'UNAVAILABLE · অপ্রাপ্য',
    cls: 'bg-slate-100 text-slate-600 border-slate-300',
  },
};

export function DataIntegrityBadge({
  status,
  compact = false,
}: {
  status: DataIntegrityStatus;
  compact?: boolean;
}) {
  const cfg = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-bold tracking-wide uppercase whitespace-nowrap ${cfg.cls}`}
    >
      {compact ? status : cfg.label}
    </span>
  );
}
