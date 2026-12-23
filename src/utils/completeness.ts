import type {
  AccreditationDocument,
  Criterion,
  DocumentRequirement,
  DocumentStatus,
} from '../types';

export interface CriterionCompleteness {
  criterionId: string;
  criterionCode: string;
  criterionName: string;
  totalRequirements: number;
  validatedCount: number;
  stage1PassedCount: number;
  waitingReviewCount: number;
  revisionCount: number;
  missingCount: number;
  percentage: number;
}

export interface CompletenessSummary {
  selectedPeriod: string;
  totalRequirements: number;
  validatedCount: number;
  stage1PassedCount: number;
  waitingReviewCount: number;
  revisionCount: number;
  missingCount: number;
  overallPercentage: number;
  byCriterion: CriterionCompleteness[];
  requirementStatusMap: Record<string, DocumentStatus>;
}

/**
 * Single source of truth for completeness calculations shared by
 * SCR-02 Dashboard, SCR-10 Monitoring Kelengkapan, and SCR-11 Laporan.
 *
 * Enforces Business Rules #7, #8, and #12:
 * - Rule #7: 'Perlu Revisi' documents are NEVER counted as validated.
 * - Rule #8: Only documents matching the selected period count as valid evidence
 *   for that period.
 * - Rule #12: Identical definition across Dashboard, Monitoring, and Reports.
 */
export function calculateCompletenessMetrics(
  criteria: Criterion[],
  requirements: DocumentRequirement[],
  documents: AccreditationDocument[],
  selectedPeriod: string,
): CompletenessSummary {
  const periodRequirements =
    selectedPeriod === 'ALL'
      ? requirements
      : requirements.filter((r) => r.period === selectedPeriod);

  const periodDocuments =
    selectedPeriod === 'ALL'
      ? documents
      : documents.filter((d) => d.period === selectedPeriod);

  const docsByReqId = new Map<string, AccreditationDocument[]>();
  for (const d of periodDocuments) {
    const list = docsByReqId.get(d.requirementId) ?? [];
    list.push(d);
    docsByReqId.set(d.requirementId, list);
  }

  const requirementStatusMap: Record<string, DocumentStatus> = {};
  let validatedCount = 0;
  let stage1PassedCount = 0;
  let waitingReviewCount = 0;
  let revisionCount = 0;
  let missingCount = 0;

  for (const req of periodRequirements) {
    const linkedDocs = docsByReqId.get(req.id) ?? [];
    let effectiveStatus: DocumentStatus = 'Belum Tersedia';

    if (linkedDocs.some((d) => d.status === 'Tervalidasi')) {
      effectiveStatus = 'Tervalidasi';
      validatedCount += 1;
    } else if (linkedDocs.some((d) => d.status === 'Lulus Pemeriksaan Awal')) {
      effectiveStatus = 'Lulus Pemeriksaan Awal';
      stage1PassedCount += 1;
    } else if (linkedDocs.some((d) => d.status === 'Menunggu Pemeriksaan')) {
      effectiveStatus = 'Menunggu Pemeriksaan';
      waitingReviewCount += 1;
    } else if (linkedDocs.some((d) => d.status === 'Perlu Revisi')) {
      effectiveStatus = 'Perlu Revisi';
      revisionCount += 1;
    } else {
      effectiveStatus = 'Belum Tersedia';
      missingCount += 1;
    }

    requirementStatusMap[req.id] = effectiveStatus;
  }

  const totalRequirements = periodRequirements.length;
  const overallPercentage =
    totalRequirements > 0 ? Math.round((validatedCount / totalRequirements) * 100) : 0;

  const byCriterion: CriterionCompleteness[] = criteria.map((crit) => {
    const critReqs = periodRequirements.filter((r) => r.criterionId === crit.id);
    let cValidated = 0;
    let cStage1 = 0;
    let cWaiting = 0;
    let cRevision = 0;
    let cMissing = 0;

    for (const r of critReqs) {
      const st = requirementStatusMap[r.id] ?? 'Belum Tersedia';
      if (st === 'Tervalidasi') cValidated += 1;
      else if (st === 'Lulus Pemeriksaan Awal') cStage1 += 1;
      else if (st === 'Menunggu Pemeriksaan') cWaiting += 1;
      else if (st === 'Perlu Revisi') cRevision += 1;
      else cMissing += 1;
    }

    const total = critReqs.length;
    return {
      criterionId: crit.id,
      criterionCode: crit.code,
      criterionName: crit.name,
      totalRequirements: total,
      validatedCount: cValidated,
      stage1PassedCount: cStage1,
      waitingReviewCount: cWaiting,
      revisionCount: cRevision,
      missingCount: cMissing,
      percentage: total > 0 ? Math.round((cValidated / total) * 100) : 0,
    };
  });

  return {
    selectedPeriod,
    totalRequirements,
    validatedCount,
    stage1PassedCount,
    waitingReviewCount,
    revisionCount,
    missingCount,
    overallPercentage,
    byCriterion,
    requirementStatusMap,
  };
}

export function formatFileSize(kb: number): string {
  if (kb >= 1024) {
    return `${(kb / 1024).toFixed(2)} MB`;
  }
  return `${kb} KB`;
}

export function formatDateTimeID(value: unknown): string {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function downloadCsvFile(filename: string, headers: string[], rows: string[][]): void {
  const escapeCell = (val: string) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ].join('\n');

  const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
