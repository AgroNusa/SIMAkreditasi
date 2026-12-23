/**
 * Security TDD specification for SIM Akreditasi Firestore Security Rules.
 * Verifies the "Dirty Dozen" adversarial payloads are rejected (PERMISSION_DENIED)
 * when evaluated against firestore.rules.
 */

export interface AdversarialPayloadCase {
  id: number;
  name: string;
  pillar: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  actor: {
    uid: string;
    email: string;
    emailVerified: boolean;
    role?: string;
  };
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: AdversarialPayloadCase[] = [
  {
    id: 1,
    name: 'Unverified Email Admin Spoof',
    pillar: 'Tiered Identity Logic / Email Spoofing Guard',
    operation: 'list',
    path: '/app_users',
    actor: { uid: 'spoof-1', email: 'andydrtpm@gmail.com', emailVerified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Privilege Escalation on Profile Create',
    pillar: 'Prevent Self-Assigned Roles',
    operation: 'create',
    path: '/users/user-normal',
    actor: { uid: 'user-normal', email: 'dosen@informatika.ac.id', emailVerified: true },
    payload: {
      uid: 'user-normal',
      workspaceId: 'ti-lam-infokom',
      displayName: 'Dosen Biasa',
      initials: 'DB',
      unit: 'Prodi TI',
      role: 'Super Admin',
      status: 'Aktif',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Role Self-Promotion on Profile Update',
    pillar: 'Action-Based Update / affectedKeys Guard',
    operation: 'update',
    path: '/users/user-normal',
    actor: { uid: 'user-normal', email: 'dosen@informatika.ac.id', emailVerified: true },
    payload: { role: 'Admin Prodi' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Cross-User PII Read',
    pillar: 'PII Isolation',
    operation: 'get',
    path: '/users/user-a/private/info',
    actor: { uid: 'user-b', email: 'b@informatika.ac.id', emailVerified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Staff Directory PII Scraping by Non-Admin',
    pillar: 'PII Isolation & Secure List Queries',
    operation: 'list',
    path: '/app_users',
    actor: { uid: 'user-normal', email: 'dosen@informatika.ac.id', emailVerified: true, role: 'Dosen/Staff' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Shadow Field Injection on Document Create',
    pillar: 'Validation Blueprints (hasOnly)',
    operation: 'create',
    path: '/documents/doc-shadow-1',
    actor: { uid: 'user-normal', email: 'dosen@informatika.ac.id', emailVerified: true },
    payload: {
      workspaceId: 'ti-lam-infokom',
      title: 'Dokumen Uji',
      isVerifiedBySystem: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Direct Terminal State Bypass on Create',
    pillar: 'State Shortcutting Prevention',
    operation: 'create',
    path: '/documents/doc-bypass-1',
    actor: { uid: 'user-normal', email: 'dosen@informatika.ac.id', emailVerified: true },
    payload: {
      workspaceId: 'ti-lam-infokom',
      status: 'Tervalidasi',
      isLocked: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Locked Validated Document Tampering',
    pillar: 'Terminal State Locking',
    operation: 'update',
    path: '/documents/doc-locked-1',
    actor: { uid: 'user-normal', email: 'dosen@informatika.ac.id', emailVerified: true },
    payload: { title: 'Manipulated Title', notes: 'Tampered' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Audit Trail Deletion Attempt',
    pillar: 'Immutable Audit Log',
    operation: 'delete',
    path: '/audit_logs/log-1',
    actor: { uid: 'admin-1', email: 'andydrtpm@gmail.com', emailVerified: true, role: 'Super Admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Audit Actor UID Spoofing',
    pillar: 'Identity Integrity',
    operation: 'create',
    path: '/audit_logs/log-spoof',
    actor: { uid: 'user-a', email: 'a@informatika.ac.id', emailVerified: true },
    payload: {
      workspaceId: 'ti-lam-infokom',
      actorUid: 'user-b',
      actorName: 'Dr. Budi Santoso',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Path ID Poisoning & String Overflow',
    pillar: 'Path Variable Hardening / Size Enforcement',
    operation: 'create',
    path: '/documents/invalid$id..injection',
    actor: { uid: 'user-normal', email: 'dosen@informatika.ac.id', emailVerified: true },
    payload: {
      notes: 'x'.repeat(2000),
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Client Timestamp Forgery',
    pillar: 'Temporal Integrity (request.time)',
    operation: 'create',
    path: '/documents/doc-time-1',
    actor: { uid: 'user-normal', email: 'dosen@informatika.ac.id', emailVerified: true },
    payload: {
      createdAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
];
