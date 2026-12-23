import 'dotenv/config';
import express, { type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { requireAuth, requireRoles, type AuthRequest } from './src/middleware/auth.ts';
import {
  AppError,
  createAccreditationDocument,
  createCriterionRecord,
  createInstrumentRecord,
  createRequirementRecord,
  createStaffMember,
  getWorkspaceSnapshot,
  performDocumentResubmit,
  performFinalValidation,
  performInitialReview,
  seedInitialWorkspace,
  updateAccreditationDocumentMetadata,
  updateInstrumentRecord,
  updateRequirementRecord,
  updateStaffMember,
} from './src/db/queries.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env['PORT'] ?? 3000);
const isProduction = process.env['NODE_ENV'] === 'production';

function sendError(res: Response, error: unknown, fallbackMessage: string): void {
  if (error instanceof AppError) {
    res.status(error.statusCode).json({ error: error.message });
    return;
  }
  console.error(fallbackMessage, error);
  const message = error instanceof Error ? error.message : fallbackMessage;
  res.status(500).json({ error: message });
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // ---------------------------------------------------------------------------
  // Protected API Routes (/api/*) — Firebase Auth + PostgreSQL + Server RBAC
  // ---------------------------------------------------------------------------
  app.get('/api/me', requireAuth, (req: AuthRequest, res) => {
    res.json({ user: req.appUser });
  });

  app.get('/api/workspace', requireAuth, async (req: AuthRequest, res) => {
    try {
      const snapshot = await getWorkspaceSnapshot(req.appUser!);
      res.json(snapshot);
    } catch (error) {
      sendError(res, error, 'Gagal memuat ruang kerja akreditasi.');
    }
  });

  app.post(
    '/api/workspace/seed',
    requireAuth,
    requireRoles(['Super Admin', 'Admin Prodi']),
    async (req: AuthRequest, res) => {
      try {
        const result = await seedInitialWorkspace(req.appUser!);
        res.status(201).json(result);
      } catch (error) {
        sendError(res, error, 'Gagal menginisialisasi data contoh.');
      }
    },
  );

  // Staff Directory (Admin Only — PII Protected)
  app.post(
    '/api/staff',
    requireAuth,
    requireRoles(['Super Admin', 'Admin Prodi']),
    async (req: AuthRequest, res) => {
      try {
        const record = await createStaffMember(req.appUser!, req.body ?? {});
        res.status(201).json({ data: record });
      } catch (error) {
        sendError(res, error, 'Gagal menambahkan pengguna.');
      }
    },
  );

  app.put(
    '/api/staff/:id',
    requireAuth,
    requireRoles(['Super Admin', 'Admin Prodi']),
    async (req: AuthRequest, res) => {
      try {
        const record = await updateStaffMember(
          req.appUser!,
          String(req.params['id'] ?? ''),
          req.body ?? {},
        );
        res.json({ data: record });
      } catch (error) {
        sendError(res, error, 'Gagal memperbarui pengguna.');
      }
    },
  );

  // Instruments
  app.post(
    '/api/instruments',
    requireAuth,
    requireRoles(['Super Admin', 'Admin Prodi']),
    async (req: AuthRequest, res) => {
      try {
        const record = await createInstrumentRecord(req.appUser!, req.body ?? {});
        res.status(201).json({ data: record });
      } catch (error) {
        sendError(res, error, 'Gagal membuat instrumen akreditasi.');
      }
    },
  );

  app.put(
    '/api/instruments/:id',
    requireAuth,
    requireRoles(['Super Admin', 'Admin Prodi']),
    async (req: AuthRequest, res) => {
      try {
        const record = await updateInstrumentRecord(
          req.appUser!,
          String(req.params['id'] ?? ''),
          req.body ?? {},
        );
        res.json({ data: record });
      } catch (error) {
        sendError(res, error, 'Gagal memperbarui instrumen akreditasi.');
      }
    },
  );

  // Criteria & Requirements
  app.post(
    '/api/criteria',
    requireAuth,
    requireRoles(['Super Admin', 'Admin Prodi']),
    async (req: AuthRequest, res) => {
      try {
        const record = await createCriterionRecord(req.appUser!, req.body ?? {});
        res.status(201).json({ data: record });
      } catch (error) {
        sendError(res, error, 'Gagal menambahkan kriteria.');
      }
    },
  );

  app.post(
    '/api/requirements',
    requireAuth,
    requireRoles(['Super Admin', 'Admin Prodi']),
    async (req: AuthRequest, res) => {
      try {
        const record = await createRequirementRecord(req.appUser!, req.body ?? {});
        res.status(201).json({ data: record });
      } catch (error) {
        sendError(res, error, 'Gagal menambahkan kebutuhan dokumen.');
      }
    },
  );

  app.put(
    '/api/requirements/:id',
    requireAuth,
    requireRoles(['Super Admin', 'Admin Prodi']),
    async (req: AuthRequest, res) => {
      try {
        const record = await updateRequirementRecord(
          req.appUser!,
          String(req.params['id'] ?? ''),
          req.body ?? {},
        );
        res.json({ data: record });
      } catch (error) {
        sendError(res, error, 'Gagal memperbarui kebutuhan dokumen.');
      }
    },
  );

  // Accreditation Documents & Two-Stage Workflow
  app.post(
    '/api/documents',
    requireAuth,
    requireRoles(['Super Admin', 'Admin Prodi', 'Tim Akreditasi', 'Dosen/Staff']),
    async (req: AuthRequest, res) => {
      try {
        const record = await createAccreditationDocument(req.appUser!, req.body ?? {});
        res.status(201).json({ data: record });
      } catch (error) {
        sendError(res, error, 'Gagal mengunggah dokumen.');
      }
    },
  );

  app.put(
    '/api/documents/:id',
    requireAuth,
    requireRoles(['Super Admin', 'Admin Prodi', 'Tim Akreditasi', 'Dosen/Staff']),
    async (req: AuthRequest, res) => {
      try {
        const record = await updateAccreditationDocumentMetadata(
          req.appUser!,
          String(req.params['id'] ?? ''),
          req.body ?? {},
        );
        res.json({ data: record });
      } catch (error) {
        sendError(res, error, 'Gagal memperbarui metadata dokumen.');
      }
    },
  );

  app.post(
    '/api/documents/:id/initial-review',
    requireAuth,
    requireRoles(['Super Admin', 'Admin Prodi', 'Tim Akreditasi']),
    async (req: AuthRequest, res) => {
      try {
        const record = await performInitialReview(
          req.appUser!,
          String(req.params['id'] ?? ''),
          req.body ?? {},
        );
        res.json({ data: record });
      } catch (error) {
        sendError(res, error, 'Gagal menyimpan pemeriksaan awal.');
      }
    },
  );

  app.post(
    '/api/documents/:id/final-validation',
    requireAuth,
    requireRoles(['Super Admin', 'Admin Prodi']),
    async (req: AuthRequest, res) => {
      try {
        const record = await performFinalValidation(
          req.appUser!,
          String(req.params['id'] ?? ''),
          req.body ?? {},
        );
        res.json({ data: record });
      } catch (error) {
        sendError(res, error, 'Gagal menyimpan validasi akhir.');
      }
    },
  );

  app.post(
    '/api/documents/:id/resubmit',
    requireAuth,
    requireRoles(['Super Admin', 'Admin Prodi', 'Tim Akreditasi', 'Dosen/Staff']),
    async (req: AuthRequest, res) => {
      try {
        const record = await performDocumentResubmit(
          req.appUser!,
          String(req.params['id'] ?? ''),
          req.body ?? {},
        );
        res.json({ data: record });
      } catch (error) {
        sendError(res, error, 'Gagal mengajukan ulang dokumen revisi.');
      }
    },
  );

  // Unknown API route fallback
  app.all('/api/{*splat}', (_req, res) => {
    res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
  });

  // ---------------------------------------------------------------------------
  // Frontend Serving (Vite Middleware in Dev / Static dist in Prod)
  // ---------------------------------------------------------------------------
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SIM Akreditasi server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
