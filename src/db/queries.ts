import { desc, asc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  auditLogs,
  criteria,
  documents,
  instruments,
  requirements,
  staffUsers,
  workspaceMeta,
} from './schema.ts';
import type { AppUserRecord, ServerUserRole } from '../middleware/auth.ts';

export const VALID_ROLES: readonly ServerUserRole[] = [
  'Super Admin',
  'Admin Prodi',
  'Tim Akreditasi',
  'Dosen/Staff',
  'Viewer/Pimpinan',
];

export const VALID_FILE_TYPES = ['PDF', 'DOCX', 'XLSX'] as const;
export const VALID_MANDATORY = ['Wajib', 'Opsional'] as const;
export const VALID_ACCOUNT_STATUS = ['Aktif', 'Nonaktif'] as const;
export const VALID_INSTRUMENT_STATUS = ['Aktif', 'Arsip'] as const;

export class AppError extends Error {
  statusCode: number;
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`;
}

function clip(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, max);
}

function getTodayDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatWibNow(): string {
  const now = new Date();
  const datePart = now.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timePart = now.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `${datePart} · ${timePart} WIB`;
}

function assertFourDigitYear(year: string, label: string): string {
  const cleaned = clip(year, 4);
  if (!/^[0-9]{4}$/.test(cleaned)) {
    throw new AppError(400, `${label} harus berupa 4 digit tahun (contoh: 2026).`);
  }
  return cleaned;
}

export async function getWorkspaceSnapshot(appUser: AppUserRecord) {
  try {
    const canReadStaff =
      appUser.role === 'Super Admin' || appUser.role === 'Admin Prodi';

    const [
      metaRows,
      instRows,
      critRows,
      reqRows,
      docRows,
      auditRows,
      staffRows,
    ] = await Promise.all([
      db.select().from(workspaceMeta).where(eq(workspaceMeta.key, 'seed_status')).limit(1),
      db.select().from(instruments).orderBy(desc(instruments.year), desc(instruments.createdAt)).limit(100),
      db.select().from(criteria).orderBy(asc(criteria.orderNum), asc(criteria.code)).limit(200),
      db.select().from(requirements).orderBy(asc(requirements.criterionCode), asc(requirements.indicatorCode)).limit(500),
      db.select().from(documents).orderBy(desc(documents.updatedAt)).limit(500),
      db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(300),
      canReadStaff
        ? db.select().from(staffUsers).orderBy(asc(staffUsers.fullName)).limit(200)
        : Promise.resolve([]),
    ]);

    return {
      isSeeded: metaRows.length > 0 && metaRows[0].seeded === true,
      instruments: instRows,
      criteria: critRows.map((c) => ({ ...c, order: c.orderNum })),
      requirements: reqRows,
      documents: docRows,
      auditLogs: auditRows,
      staffUsers: staffRows,
    };
  } catch (error) {
    console.error('Database query failed (getWorkspaceSnapshot):', error);
    throw new Error('Gagal memuat data ruang kerja dari database.', { cause: error });
  }
}

export async function seedInitialWorkspace(actor: AppUserRecord) {
  try {
    return await db.transaction(async (tx) => {
      const existing = await tx
        .select()
        .from(workspaceMeta)
        .where(eq(workspaceMeta.key, 'seed_status'))
        .limit(1);

      if (existing.length > 0 && existing[0].seeded) {
        return { alreadySeeded: true };
      }

      const today = getTodayDateStr();
      const instId = 'inst-iaps-2025';
      const critC1Id = 'crit-c1-vmts';
      const critC2Id = 'crit-c2-pendidikan';
      const critDId = 'crit-d-suplemen-ti';
      const req1Id = 'req-obe-2025';
      const req2Id = 'req-tracer-2025';
      const req3Id = 'req-capstone-ti';
      const req4Id = 'req-vmts-renstra';

      await tx
        .insert(instruments)
        .values({
          id: instId,
          code: 'VER-2025-01',
          name: 'IAPS 2.1 — Program Sarjana TI',
          year: '2026',
          status: 'Aktif',
          description:
            'Instrumen akreditasi LAM INFOKOM Program Sarjana Teknik Informatika (Kriteria Utama & Suplemen TI).',
          ownerUid: actor.uid,
        })
        .onConflictDoNothing();

      await tx
        .insert(criteria)
        .values([
          {
            id: critC1Id,
            instrumentId: instId,
            code: 'C.1',
            name: 'Visi, Misi, Tujuan, dan Strategi (VMTS)',
            orderNum: 1,
            ownerUid: actor.uid,
          },
          {
            id: critC2Id,
            instrumentId: instId,
            code: 'C.2',
            name: 'Relevansi Pendidikan',
            orderNum: 2,
            ownerUid: actor.uid,
          },
          {
            id: critDId,
            instrumentId: instId,
            code: 'D',
            name: 'Suplemen Teknik Informatika',
            orderNum: 3,
            ownerUid: actor.uid,
          },
        ])
        .onConflictDoNothing();

      await tx
        .insert(requirements)
        .values([
          {
            id: req4Id,
            instrumentId: instId,
            criterionId: critC1Id,
            criterionCode: 'C.1',
            indicatorCode: 'IND-1.A.1',
            indicatorTitle: 'Kesesuaian VMTS Program Studi dengan Fakultas & Universitas',
            title: 'Dokumen Renstra & Sosialisasi VMTS 2026',
            mandatory: 'Wajib',
            period: '2026',
            picName: 'Dr. Budi Santoso, M.Kom.',
            status: 'Belum Tersedia',
            ownerUid: actor.uid,
          },
          {
            id: req1Id,
            instrumentId: instId,
            criterionId: critC2Id,
            criterionCode: 'C.2',
            indicatorCode: 'IND-2.B.1',
            indicatorTitle: 'Kurikulum Berbasis Outcome (OBE) & KKNI Level 6',
            title: 'SK Penetapan Kurikulum OBE 2025',
            mandatory: 'Wajib',
            period: '2026',
            picName: 'Hendra Wijaya, M.Cs.',
            status: 'Tervalidasi',
            ownerUid: actor.uid,
          },
          {
            id: req2Id,
            instrumentId: instId,
            criterionId: critC2Id,
            criterionCode: 'C.2',
            indicatorCode: 'IND-2.D.1',
            indicatorTitle: 'Pelacakan Lulusan (Tracer Study) & Masa Tunggu Kerja',
            title: 'Laporan Tracer Study Alumni 2025',
            mandatory: 'Wajib',
            period: '2026',
            picName: 'Dewi Lestari, M.Kom.',
            status: 'Lulus Pemeriksaan Awal',
            ownerUid: actor.uid,
          },
          {
            id: req3Id,
            instrumentId: instId,
            criterionId: critDId,
            criterionCode: 'D',
            indicatorCode: 'D.1',
            indicatorTitle: 'Kurikulum Inti Computing & Capstone Project',
            title: 'RPS Mata Kuliah Inti & Capstone',
            mandatory: 'Wajib',
            period: '2026',
            picName: 'Siti Rahmawati, M.T.',
            status: 'Menunggu Pemeriksaan',
            ownerUid: actor.uid,
          },
        ])
        .onConflictDoNothing();

      await tx
        .insert(documents)
        .values([
          {
            id: 'doc-sk-obe-2025',
            title: 'SK Penetapan Kurikulum OBE 2025',
            fileName: 'SK_Penetapan_Kurikulum_OBE_2025.pdf',
            fileType: 'PDF',
            fileSizeKb: 1420,
            instrumentId: instId,
            criterionId: critC2Id,
            criterionCode: 'C.2',
            indicatorCode: 'IND-2.B.1',
            requirementId: req1Id,
            period: '2026',
            picName: 'Hendra Wijaya, M.Cs.',
            keywords: 'kurikulum, obe, sk dekan, kkni',
            notes: 'Dokumen resmi kurikulum OBE yang telah disahkan Senat Fakultas.',
            status: 'Tervalidasi',
            isLocked: true,
            initialReviewerName: 'Siti Rahmawati, M.T.',
            initialReviewNote:
              'Struktur dokumen lengkap, nomor SK dan tanda tangan pengesahan valid.',
            initialReviewedAt: '21 Des 2026 · 10:15 WIB',
            finalValidatorName: 'Dr. Budi Santoso, M.Kom.',
            finalValidationNote: 'Disahkan sebagai bukti resmi akreditasi periode 2026.',
            finalValidatedAt: '22 Des 2026 · 14:30 WIB',
            uploadedByUid: actor.uid,
            uploadedByName: actor.displayName,
          },
          {
            id: 'doc-tracer-study-2025',
            title: 'Laporan Tracer Study Alumni 2025',
            fileName: 'Laporan_Tracer_Study_Alumni_2025.pdf',
            fileType: 'PDF',
            fileSizeKb: 2350,
            instrumentId: instId,
            criterionId: critC2Id,
            criterionCode: 'C.2',
            indicatorCode: 'IND-2.D.1',
            requirementId: req2Id,
            period: '2026',
            picName: 'Dewi Lestari, M.Kom.',
            keywords: 'tracer study, lulusan, masa tunggu',
            notes: 'Laporan survei masa tunggu dan kesesuaian bidang kerja lulusan.',
            status: 'Lulus Pemeriksaan Awal',
            isLocked: false,
            initialReviewerName: 'Siti Rahmawati, M.T.',
            initialReviewNote:
              'Format PDF terbaca jelas, tabel respon alumni lengkap, dan lampiran kuesioner sesuai instrumen.',
            initialReviewedAt: '21 Des 2026 · 14:22 WIB',
            finalValidatorName: '',
            finalValidationNote: '',
            finalValidatedAt: '',
            uploadedByUid: actor.uid,
            uploadedByName: actor.displayName,
          },
          {
            id: 'doc-rps-capstone-2026',
            title: 'RPS Mata Kuliah Inti & Capstone',
            fileName: 'RPS_Mata_Kuliah_Inti_Capstone_2026.pdf',
            fileType: 'PDF',
            fileSizeKb: 1840,
            instrumentId: instId,
            criterionId: critDId,
            criterionCode: 'D',
            indicatorCode: 'D.1',
            requirementId: req3Id,
            period: '2026',
            picName: 'Siti Rahmawati, M.T.',
            keywords: 'rps, capstone, acm, ieee-cs',
            notes: 'Kompilasi RPS mata kuliah inti pemrograman, rekayasa perangkat lunak, dan capstone.',
            status: 'Menunggu Pemeriksaan',
            isLocked: false,
            initialReviewerName: '',
            initialReviewNote: '',
            initialReviewedAt: '',
            finalValidatorName: '',
            finalValidationNote: '',
            finalValidatedAt: '',
            uploadedByUid: actor.uid,
            uploadedByName: actor.displayName,
          },
        ])
        .onConflictDoNothing();

      await tx
        .insert(staffUsers)
        .values([
          {
            id: 'staff-budi-santoso',
            fullName: 'Dr. Budi Santoso, M.Kom.',
            email: 'budi.santoso@informatika.ac.id',
            unit: 'Kaprodi Teknik Informatika',
            role: 'Admin Prodi',
            status: 'Aktif',
            ownerUid: actor.uid,
          },
          {
            id: 'staff-siti-rahmawati',
            fullName: 'Siti Rahmawati, M.T.',
            email: 'siti.rahmawati@informatika.ac.id',
            unit: 'Gugus Kendali Mutu Prodi TI',
            role: 'Tim Akreditasi',
            status: 'Aktif',
            ownerUid: actor.uid,
          },
          {
            id: 'staff-hendra-wijaya',
            fullName: 'Hendra Wijaya, M.Cs.',
            email: 'hendra.wijaya@informatika.ac.id',
            unit: 'Dosen Bidang Rekayasa Perangkat Lunak',
            role: 'Dosen/Staff',
            status: 'Aktif',
            ownerUid: actor.uid,
          },
          {
            id: 'staff-dewi-lestari',
            fullName: 'Dewi Lestari, M.Kom.',
            email: 'dewi.lestari@informatika.ac.id',
            unit: 'Dosen & Koordinator Kemahasiswaan',
            role: 'Dosen/Staff',
            status: 'Aktif',
            ownerUid: actor.uid,
          },
          {
            id: 'staff-pimpinan-fakultas',
            fullName: 'Prof. Ir. Ahmad Fauzi, Ph.D.',
            email: 'dekan.ftik@informatika.ac.id',
            unit: 'Pimpinan Fakultas Teknologi Informasi',
            role: 'Viewer/Pimpinan',
            status: 'Aktif',
            ownerUid: actor.uid,
          },
        ])
        .onConflictDoNothing();

      await tx
        .insert(auditLogs)
        .values({
          id: 'log-init-workspace',
          actorUid: actor.uid,
          actorName: actor.displayName,
          actorRole: actor.role,
          actionType: 'Kelola Instrumen',
          targetName: 'IAPS 2.1 — Program Sarjana TI',
          description:
            'Menginisialisasi data contoh akreditasi IAPS 2.1, kriteria inti, daftar staf prodi, dan 3 dokumen bukti awal di PostgreSQL.',
          dateStr: today,
        })
        .onConflictDoNothing();

      await tx
        .insert(workspaceMeta)
        .values({
          key: 'seed_status',
          seeded: true,
          seededBy: actor.uid,
        })
        .onConflictDoNothing();

      return { alreadySeeded: false };
    });
  } catch (error) {
    console.error('Database seed failed:', error);
    throw new Error('Gagal menginisialisasi data contoh akreditasi.', { cause: error });
  }
}

export async function createStaffMember(
  actor: AppUserRecord,
  payload: { fullName?: string; email?: string; unit?: string; role?: string },
) {
  const fullName = clip(payload.fullName, 120);
  const email = clip(payload.email, 160).toLowerCase();
  const unit = clip(payload.unit, 120);
  const role = clip(payload.role, 40) as ServerUserRole;

  if (fullName.length < 2) throw new AppError(400, 'Nama lengkap minimal 2 karakter.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AppError(400, 'Format email institusi tidak valid.');
  if (unit.length < 2) throw new AppError(400, 'Unit kerja minimal 2 karakter.');
  if (!VALID_ROLES.includes(role)) throw new AppError(400, 'Peran pengguna tidak valid.');

  try {
    const id = makeId('staff');
    return await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(staffUsers)
        .values({
          id,
          fullName,
          email,
          unit,
          role,
          status: 'Aktif',
          ownerUid: actor.uid,
        })
        .returning();

      await tx.insert(auditLogs).values({
        id: makeId('log'),
        actorUid: actor.uid,
        actorName: actor.displayName,
        actorRole: actor.role,
        actionType: 'Kelola Pengguna',
        targetName: fullName,
        description: `Menambahkan akun pengguna ${fullName} dengan peran ${role}.`,
        dateStr: getTodayDateStr(),
      });

      return inserted;
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error('createStaffMember failed:', error);
    throw new Error('Gagal menambahkan pengguna baru.', { cause: error });
  }
}

export async function updateStaffMember(
  actor: AppUserRecord,
  staffId: string,
  payload: { fullName?: string; email?: string; unit?: string; role?: string; status?: string },
) {
  const fullName = clip(payload.fullName, 120);
  const email = clip(payload.email, 160).toLowerCase();
  const unit = clip(payload.unit, 120);
  const role = clip(payload.role, 40) as ServerUserRole;
  const status = clip(payload.status, 20);

  if (fullName.length < 2) throw new AppError(400, 'Nama lengkap minimal 2 karakter.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AppError(400, 'Format email institusi tidak valid.');
  if (unit.length < 2) throw new AppError(400, 'Unit kerja minimal 2 karakter.');
  if (!VALID_ROLES.includes(role)) throw new AppError(400, 'Peran pengguna tidak valid.');
  if (!(VALID_ACCOUNT_STATUS as readonly string[]).includes(status)) {
    throw new AppError(400, 'Status akun harus Aktif atau Nonaktif.');
  }

  try {
    return await db.transaction(async (tx) => {
      const [updated] = await tx
        .update(staffUsers)
        .set({ fullName, email, unit, role, status, updatedAt: new Date() })
        .where(eq(staffUsers.id, staffId))
        .returning();

      if (!updated) throw new AppError(404, 'Data pengguna tidak ditemukan.');

      await tx.insert(auditLogs).values({
        id: makeId('log'),
        actorUid: actor.uid,
        actorName: actor.displayName,
        actorRole: actor.role,
        actionType: 'Kelola Pengguna',
        targetName: fullName,
        description: `Memperbarui akun ${fullName} (Peran: ${role}, Status: ${status}).`,
        dateStr: getTodayDateStr(),
      });

      return updated;
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error('updateStaffMember failed:', error);
    throw new Error('Gagal memperbarui data pengguna.', { cause: error });
  }
}

export async function createInstrumentRecord(
  actor: AppUserRecord,
  payload: { code?: string; name?: string; year?: string; description?: string },
) {
  const rawCode = clip(payload.code, 40).replace(/[^a-zA-Z0-9_.-]/g, '-');
  const name = clip(payload.name, 160);
  const year = assertFourDigitYear(payload.year ?? '', 'Tahun instrumen');
  const description = clip(payload.description, 500);
  const code = rawCode.length >= 2 ? rawCode : `VER-${year}`;

  if (name.length < 2) throw new AppError(400, 'Nama instrumen minimal 2 karakter.');
  if (description.length < 2) throw new AppError(400, 'Deskripsi instrumen wajib diisi.');

  try {
    const id = makeId('inst');
    return await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(instruments)
        .values({
          id,
          code,
          name,
          year,
          status: 'Aktif',
          description,
          ownerUid: actor.uid,
        })
        .returning();

      await tx.insert(auditLogs).values({
        id: makeId('log'),
        actorUid: actor.uid,
        actorName: actor.displayName,
        actorRole: actor.role,
        actionType: 'Kelola Instrumen',
        targetName: name,
        description: `Membuat versi instrumen baru ${name} (${year}).`,
        dateStr: getTodayDateStr(),
      });

      return inserted;
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error('createInstrumentRecord failed:', error);
    throw new Error('Gagal membuat instrumen baru. Pastikan kode versi belum digunakan.', {
      cause: error,
    });
  }
}

export async function updateInstrumentRecord(
  actor: AppUserRecord,
  instrumentId: string,
  payload: { code?: string; name?: string; year?: string; status?: string; description?: string },
) {
  const code = clip(payload.code, 40).replace(/[^a-zA-Z0-9_.-]/g, '-');
  const name = clip(payload.name, 160);
  const year = assertFourDigitYear(payload.year ?? '', 'Tahun instrumen');
  const status = clip(payload.status, 20);
  const description = clip(payload.description, 500);

  if (code.length < 2) throw new AppError(400, 'Kode instrumen minimal 2 karakter.');
  if (name.length < 2) throw new AppError(400, 'Nama instrumen minimal 2 karakter.');
  if (!(VALID_INSTRUMENT_STATUS as readonly string[]).includes(status)) {
    throw new AppError(400, 'Status instrumen harus Aktif atau Arsip.');
  }
  if (description.length < 2) throw new AppError(400, 'Deskripsi instrumen wajib diisi.');

  try {
    return await db.transaction(async (tx) => {
      const [updated] = await tx
        .update(instruments)
        .set({ code, name, year, status, description, updatedAt: new Date() })
        .where(eq(instruments.id, instrumentId))
        .returning();

      if (!updated) throw new AppError(404, 'Instrumen tidak ditemukan.');

      await tx.insert(auditLogs).values({
        id: makeId('log'),
        actorUid: actor.uid,
        actorName: actor.displayName,
        actorRole: actor.role,
        actionType: 'Kelola Instrumen',
        targetName: name,
        description: `Memperbarui instrumen ${name} (Status: ${status}).`,
        dateStr: getTodayDateStr(),
      });

      return updated;
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error('updateInstrumentRecord failed:', error);
    throw new Error('Gagal memperbarui instrumen akreditasi.', { cause: error });
  }
}

export async function createCriterionRecord(
  actor: AppUserRecord,
  payload: { instrumentId?: string; code?: string; name?: string; order?: number },
) {
  const instrumentId = clip(payload.instrumentId, 128);
  const code = clip(payload.code, 24);
  const name = clip(payload.name, 160);
  const orderNum = Math.min(100, Math.max(1, Number(payload.order) || 1));

  if (!instrumentId) throw new AppError(400, 'Instrumen induk wajib dipilih.');
  if (code.length < 1) throw new AppError(400, 'Kode kriteria wajib diisi.');
  if (name.length < 2) throw new AppError(400, 'Nama kriteria minimal 2 karakter.');

  try {
    return await db.transaction(async (tx) => {
      const inst = await tx
        .select({ id: instruments.id })
        .from(instruments)
        .where(eq(instruments.id, instrumentId))
        .limit(1);
      if (inst.length === 0) throw new AppError(404, 'Instrumen induk tidak ditemukan.');

      const [inserted] = await tx
        .insert(criteria)
        .values({
          id: makeId('crit'),
          instrumentId,
          code,
          name,
          orderNum,
          ownerUid: actor.uid,
        })
        .returning();

      await tx.insert(auditLogs).values({
        id: makeId('log'),
        actorUid: actor.uid,
        actorName: actor.displayName,
        actorRole: actor.role,
        actionType: 'Kelola Instrumen',
        targetName: `${code} — ${name}`,
        description: `Menambahkan kriteria ${code} — ${name}.`,
        dateStr: getTodayDateStr(),
      });

      return { ...inserted, order: inserted.orderNum };
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error('createCriterionRecord failed:', error);
    throw new Error('Gagal menambahkan kriteria akreditasi.', { cause: error });
  }
}

export async function createRequirementRecord(
  actor: AppUserRecord,
  payload: {
    instrumentId?: string;
    criterionId?: string;
    criterionCode?: string;
    indicatorCode?: string;
    indicatorTitle?: string;
    title?: string;
    mandatory?: string;
    period?: string;
    picName?: string;
  },
) {
  const criterionId = clip(payload.criterionId, 128);
  const indicatorCode = clip(payload.indicatorCode, 32);
  const indicatorTitle = clip(payload.indicatorTitle, 180);
  const title = clip(payload.title, 180);
  const mandatory = clip(payload.mandatory, 16);
  const period = assertFourDigitYear(payload.period ?? '', 'Periode kebutuhan dokumen');
  const picName = clip(payload.picName, 120);

  if (!criterionId) throw new AppError(400, 'Kriteria induk wajib dipilih.');
  if (indicatorCode.length < 1) throw new AppError(400, 'Kode indikator wajib diisi.');
  if (indicatorTitle.length < 2) throw new AppError(400, 'Judul indikator minimal 2 karakter.');
  if (title.length < 2) throw new AppError(400, 'Nama kebutuhan dokumen minimal 2 karakter.');
  if (!(VALID_MANDATORY as readonly string[]).includes(mandatory)) {
    throw new AppError(400, 'Sifat dokumen harus Wajib atau Opsional.');
  }
  if (picName.length < 2) throw new AppError(400, 'Penanggung jawab (PIC) wajib diisi.');

  try {
    return await db.transaction(async (tx) => {
      const critRows = await tx
        .select()
        .from(criteria)
        .where(eq(criteria.id, criterionId))
        .limit(1);
      if (critRows.length === 0) throw new AppError(404, 'Kriteria induk tidak ditemukan.');

      const crit = critRows[0];
      const [inserted] = await tx
        .insert(requirements)
        .values({
          id: makeId('req'),
          instrumentId: crit.instrumentId,
          criterionId: crit.id,
          criterionCode: crit.code,
          indicatorCode,
          indicatorTitle,
          title,
          mandatory,
          period,
          picName,
          status: 'Belum Tersedia',
          ownerUid: actor.uid,
        })
        .returning();

      await tx.insert(auditLogs).values({
        id: makeId('log'),
        actorUid: actor.uid,
        actorName: actor.displayName,
        actorRole: actor.role,
        actionType: 'Kelola Instrumen',
        targetName: title,
        description: `Menambahkan kebutuhan dokumen "${title}" pada ${indicatorCode} (PIC: ${picName}).`,
        dateStr: getTodayDateStr(),
      });

      return inserted;
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error('createRequirementRecord failed:', error);
    throw new Error('Gagal menambahkan kebutuhan dokumen.', { cause: error });
  }
}

export async function updateRequirementRecord(
  actor: AppUserRecord,
  requirementId: string,
  payload: {
    title?: string;
    mandatory?: string;
    period?: string;
    picName?: string;
    indicatorCode?: string;
    indicatorTitle?: string;
  },
) {
  const title = clip(payload.title, 180);
  const mandatory = clip(payload.mandatory, 16);
  const period = assertFourDigitYear(payload.period ?? '', 'Periode kebutuhan dokumen');
  const picName = clip(payload.picName, 120);
  const indicatorCode = clip(payload.indicatorCode, 32);
  const indicatorTitle = clip(payload.indicatorTitle, 180);

  if (title.length < 2) throw new AppError(400, 'Nama kebutuhan dokumen minimal 2 karakter.');
  if (!(VALID_MANDATORY as readonly string[]).includes(mandatory)) {
    throw new AppError(400, 'Sifat dokumen harus Wajib atau Opsional.');
  }
  if (picName.length < 2) throw new AppError(400, 'Penanggung jawab (PIC) wajib diisi.');
  if (indicatorCode.length < 1) throw new AppError(400, 'Kode indikator wajib diisi.');
  if (indicatorTitle.length < 2) throw new AppError(400, 'Judul indikator minimal 2 karakter.');

  try {
    return await db.transaction(async (tx) => {
      const [updated] = await tx
        .update(requirements)
        .set({
          title,
          mandatory,
          period,
          picName,
          indicatorCode,
          indicatorTitle,
          updatedAt: new Date(),
        })
        .where(eq(requirements.id, requirementId))
        .returning();

      if (!updated) throw new AppError(404, 'Kebutuhan dokumen tidak ditemukan.');

      await tx.insert(auditLogs).values({
        id: makeId('log'),
        actorUid: actor.uid,
        actorName: actor.displayName,
        actorRole: actor.role,
        actionType: 'Pembaruan Metadata',
        targetName: title,
        description: `Memperbarui kebutuhan dokumen "${title}" (PIC: ${picName}, Sifat: ${mandatory}).`,
        dateStr: getTodayDateStr(),
      });

      return updated;
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error('updateRequirementRecord failed:', error);
    throw new Error('Gagal memperbarui kebutuhan dokumen.', { cause: error });
  }
}

export async function createAccreditationDocument(
  actor: AppUserRecord,
  payload: {
    title?: string;
    fileName?: string;
    fileType?: string;
    fileSizeKb?: number;
    requirementId?: string;
    period?: string;
    picName?: string;
    keywords?: string;
    notes?: string;
  },
) {
  // Business Rules #1 & #2: Mandatory metadata & MUST link to a valid requirement!
  const title = clip(payload.title, 180);
  const fileName = clip(payload.fileName, 180);
  const fileType = clip(payload.fileType, 10).toUpperCase();
  const fileSizeKb = Math.min(10240, Math.max(1, Math.round(Number(payload.fileSizeKb) || 100)));
  const requirementId = clip(payload.requirementId, 128);
  const period = assertFourDigitYear(payload.period ?? '', 'Periode dokumen');
  const picName = clip(payload.picName, 120);
  const keywords = clip(payload.keywords, 240);
  const notes = clip(payload.notes, 600);

  if (title.length < 2) throw new AppError(400, 'Judul dokumen wajib diisi (minimal 2 karakter).');
  if (fileName.length < 3) throw new AppError(400, 'Nama berkas dokumen wajib diisi.');
  if (!(VALID_FILE_TYPES as readonly string[]).includes(fileType)) {
    throw new AppError(400, 'Format berkas harus PDF, DOCX, atau XLSX.');
  }
  if (!requirementId) {
    throw new AppError(400, 'Dokumen wajib dikaitkan dengan kebutuhan dokumen indikator yang valid.');
  }
  if (picName.length < 2) throw new AppError(400, 'Nama penanggung jawab (PIC) wajib diisi.');

  try {
    return await db.transaction(async (tx) => {
      const reqRows = await tx
        .select()
        .from(requirements)
        .where(eq(requirements.id, requirementId))
        .limit(1);

      if (reqRows.length === 0) {
        throw new AppError(
          400,
          'Kebutuhan dokumen yang dipilih tidak valid atau belum terdaftar pada instrumen.',
        );
      }

      const reqRow = reqRows[0];
      const docId = makeId('doc');

      const [inserted] = await tx
        .insert(documents)
        .values({
          id: docId,
          title,
          fileName,
          fileType,
          fileSizeKb,
          instrumentId: reqRow.instrumentId,
          criterionId: reqRow.criterionId,
          criterionCode: reqRow.criterionCode,
          indicatorCode: reqRow.indicatorCode,
          requirementId: reqRow.id,
          period,
          picName,
          keywords,
          notes,
          status: 'Menunggu Pemeriksaan',
          isLocked: false,
          uploadedByUid: actor.uid,
          uploadedByName: actor.displayName,
        })
        .returning();

      await tx
        .update(requirements)
        .set({ status: 'Menunggu Pemeriksaan', updatedAt: new Date() })
        .where(eq(requirements.id, reqRow.id));

      await tx.insert(auditLogs).values({
        id: makeId('log'),
        actorUid: actor.uid,
        actorName: actor.displayName,
        actorRole: actor.role,
        actionType: 'Unggah Dokumen',
        targetName: fileName,
        description: `Mengunggah dokumen "${fileName}" untuk ${reqRow.criterionCode} (${reqRow.indicatorCode}) dengan status Menunggu Pemeriksaan.`,
        dateStr: getTodayDateStr(),
      });

      return inserted;
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error('createAccreditationDocument failed:', error);
    throw new Error('Gagal menyimpan dokumen akreditasi.', { cause: error });
  }
}

function assertDosenOwnership(actor: AppUserRecord, existingDoc: typeof documents.$inferSelect) {
  if (actor.role !== 'Dosen/Staff') return;
  const isUploader = existingDoc.uploadedByUid === actor.uid;
  const isAssignedPic =
    existingDoc.picName.trim().toLowerCase() === actor.displayName.trim().toLowerCase();
  if (!isUploader && !isAssignedPic) {
    throw new AppError(
      403,
      'Dosen/Staff hanya dapat mengubah dokumen yang menjadi tanggung jawabnya sendiri.',
    );
  }
}

export async function updateAccreditationDocumentMetadata(
  actor: AppUserRecord,
  docId: string,
  payload: { title?: string; period?: string; keywords?: string; notes?: string },
) {
  const title = clip(payload.title, 180);
  const period = assertFourDigitYear(payload.period ?? '', 'Periode dokumen');
  const keywords = clip(payload.keywords, 240);
  const notes = clip(payload.notes, 600);

  if (title.length < 2) throw new AppError(400, 'Judul dokumen minimal 2 karakter.');

  try {
    return await db.transaction(async (tx) => {
      const existingRows = await tx
        .select()
        .from(documents)
        .where(eq(documents.id, docId))
        .limit(1);
      if (existingRows.length === 0) throw new AppError(404, 'Dokumen tidak ditemukan.');
      const existingDoc = existingRows[0];

      // Business Rule #9: Validated/locked documents cannot be modified arbitrarily
      if (existingDoc.isLocked || existingDoc.status === 'Tervalidasi') {
        throw new AppError(
          403,
          'Dokumen berstatus Tervalidasi sudah dikunci dan tidak dapat diubah sembarangan.',
        );
      }

      // Business Rule #3: Dosen/Staff ownership enforcement
      assertDosenOwnership(actor, existingDoc);

      const [updated] = await tx
        .update(documents)
        .set({ title, period, keywords, notes, updatedAt: new Date() })
        .where(eq(documents.id, docId))
        .returning();

      await tx.insert(auditLogs).values({
        id: makeId('log'),
        actorUid: actor.uid,
        actorName: actor.displayName,
        actorRole: actor.role,
        actionType: 'Pembaruan Metadata',
        targetName: title,
        description: `Memperbarui metadata dokumen "${title}" (Periode ${period}).`,
        dateStr: getTodayDateStr(),
      });

      return updated;
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error('updateAccreditationDocumentMetadata failed:', error);
    throw new Error('Gagal memperbarui metadata dokumen.', { cause: error });
  }
}

export async function performInitialReview(
  actor: AppUserRecord,
  docId: string,
  payload: { decision?: string; reviewNote?: string },
) {
  const decision = clip(payload.decision, 40);
  const reviewNote = clip(payload.reviewNote, 600);

  if (decision !== 'Lulus Pemeriksaan Awal' && decision !== 'Perlu Revisi') {
    throw new AppError(
      400,
      'Keputusan pemeriksaan awal harus Lulus Pemeriksaan Awal atau Perlu Revisi.',
    );
  }
  if (decision === 'Perlu Revisi' && reviewNote.length < 5) {
    throw new AppError(400, 'Catatan revisi minimal 5 karakter wajib diisi saat meminta revisi.');
  }

  try {
    return await db.transaction(async (tx) => {
      const existingRows = await tx
        .select()
        .from(documents)
        .where(eq(documents.id, docId))
        .limit(1);
      if (existingRows.length === 0) throw new AppError(404, 'Dokumen tidak ditemukan.');
      const existingDoc = existingRows[0];

      if (existingDoc.isLocked || existingDoc.status === 'Tervalidasi') {
        throw new AppError(403, 'Dokumen yang sudah Tervalidasi tidak dapat diperiksa ulang.');
      }
      if (
        existingDoc.status !== 'Menunggu Pemeriksaan' &&
        existingDoc.status !== 'Perlu Revisi'
      ) {
        throw new AppError(
          400,
          'Pemeriksaan awal hanya berlaku untuk dokumen berstatus Menunggu Pemeriksaan atau Perlu Revisi.',
        );
      }

      const reviewedAt = formatWibNow();
      const finalNote =
        reviewNote || 'Dokumen telah diperiksa dan dinyatakan lengkap pada tahap awal.';

      const [updated] = await tx
        .update(documents)
        .set({
          status: decision,
          initialReviewerName: actor.displayName,
          initialReviewNote: finalNote,
          initialReviewedAt: reviewedAt,
          updatedAt: new Date(),
        })
        .where(eq(documents.id, docId))
        .returning();

      await tx
        .update(requirements)
        .set({ status: decision, updatedAt: new Date() })
        .where(eq(requirements.id, existingDoc.requirementId));

      const actionType =
        decision === 'Lulus Pemeriksaan Awal' ? 'Pemeriksaan Awal' : 'Minta Revisi';
      const desc =
        decision === 'Lulus Pemeriksaan Awal'
          ? `Meluluskan pemeriksaan awal dokumen "${existingDoc.fileName}" untuk validasi akhir Admin Prodi.`
          : `Meminta revisi pada "${existingDoc.fileName}" — Catatan: ${finalNote}`;

      await tx.insert(auditLogs).values({
        id: makeId('log'),
        actorUid: actor.uid,
        actorName: actor.displayName,
        actorRole: actor.role,
        actionType,
        targetName: existingDoc.fileName,
        description: desc.slice(0, 500),
        dateStr: getTodayDateStr(),
      });

      return updated;
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error('performInitialReview failed:', error);
    throw new Error('Gagal menyimpan hasil pemeriksaan awal.', { cause: error });
  }
}

export async function performFinalValidation(
  actor: AppUserRecord,
  docId: string,
  payload: { decision?: string; validationNote?: string },
) {
  const decision = clip(payload.decision, 40);
  const validationNote = clip(payload.validationNote, 600);

  if (decision !== 'Tervalidasi' && decision !== 'Perlu Revisi') {
    throw new AppError(400, 'Keputusan validasi akhir harus Tervalidasi atau Perlu Revisi.');
  }
  if (decision === 'Perlu Revisi' && validationNote.length < 5) {
    throw new AppError(400, 'Catatan revisi minimal 5 karakter wajib diisi saat mengembalikan dokumen.');
  }

  try {
    return await db.transaction(async (tx) => {
      const existingRows = await tx
        .select()
        .from(documents)
        .where(eq(documents.id, docId))
        .limit(1);
      if (existingRows.length === 0) throw new AppError(404, 'Dokumen tidak ditemukan.');
      const existingDoc = existingRows[0];

      // Business Rule #6: Cannot jump directly from Menunggu Pemeriksaan to Tervalidasi!
      if (existingDoc.status !== 'Lulus Pemeriksaan Awal') {
        throw new AppError(
          400,
          'Validasi akhir hanya dapat dilakukan pada dokumen yang sudah Lulus Pemeriksaan Awal (aturan dua tahap).',
        );
      }

      const validatedAt = formatWibNow();
      const isLocked = decision === 'Tervalidasi';
      const finalNote =
        validationNote || 'Disahkan oleh Admin Prodi dan dikunci sebagai bukti resmi.';

      const [updated] = await tx
        .update(documents)
        .set({
          status: decision,
          isLocked,
          finalValidatorName: actor.displayName,
          finalValidationNote: finalNote,
          finalValidatedAt: validatedAt,
          updatedAt: new Date(),
        })
        .where(eq(documents.id, docId))
        .returning();

      await tx
        .update(requirements)
        .set({ status: decision, updatedAt: new Date() })
        .where(eq(requirements.id, existingDoc.requirementId));

      const actionType = decision === 'Tervalidasi' ? 'Validasi Akhir' : 'Minta Revisi';
      const desc =
        decision === 'Tervalidasi'
          ? `Mengesahkan dokumen "${existingDoc.fileName}" (Status: Tervalidasi & Dikunci).`
          : `Mengembalikan "${existingDoc.fileName}" pada tahap validasi akhir untuk revisi — Catatan: ${finalNote}`;

      await tx.insert(auditLogs).values({
        id: makeId('log'),
        actorUid: actor.uid,
        actorName: actor.displayName,
        actorRole: actor.role,
        actionType,
        targetName: existingDoc.fileName,
        description: desc.slice(0, 500),
        dateStr: getTodayDateStr(),
      });

      return updated;
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error('performFinalValidation failed:', error);
    throw new Error('Gagal menyimpan keputusan validasi akhir.', { cause: error });
  }
}

export async function performDocumentResubmit(
  actor: AppUserRecord,
  docId: string,
  payload: { notes?: string },
) {
  const notes = clip(payload.notes, 600);

  try {
    return await db.transaction(async (tx) => {
      const existingRows = await tx
        .select()
        .from(documents)
        .where(eq(documents.id, docId))
        .limit(1);
      if (existingRows.length === 0) throw new AppError(404, 'Dokumen tidak ditemukan.');
      const existingDoc = existingRows[0];

      if (existingDoc.isLocked || existingDoc.status === 'Tervalidasi') {
        throw new AppError(403, 'Dokumen berstatus Tervalidasi sudah dikunci.');
      }
      if (existingDoc.status !== 'Perlu Revisi') {
        throw new AppError(400, 'Hanya dokumen berstatus Perlu Revisi yang dapat diajukan ulang.');
      }

      assertDosenOwnership(actor, existingDoc);

      const [updated] = await tx
        .update(documents)
        .set({
          status: 'Menunggu Pemeriksaan',
          notes: notes || existingDoc.notes,
          updatedAt: new Date(),
        })
        .where(eq(documents.id, docId))
        .returning();

      await tx
        .update(requirements)
        .set({ status: 'Menunggu Pemeriksaan', updatedAt: new Date() })
        .where(eq(requirements.id, existingDoc.requirementId));

      await tx.insert(auditLogs).values({
        id: makeId('log'),
        actorUid: actor.uid,
        actorName: actor.displayName,
        actorRole: actor.role,
        actionType: 'Unggah Dokumen',
        targetName: existingDoc.fileName,
        description: `Mengajukan ulang dokumen revisi "${existingDoc.fileName}" ke antrean Menunggu Pemeriksaan.`,
        dateStr: getTodayDateStr(),
      });

      return updated;
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error('performDocumentResubmit failed:', error);
    throw new Error('Gagal mengajukan ulang dokumen revisi.', { cause: error });
  }
}
