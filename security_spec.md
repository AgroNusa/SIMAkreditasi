# Security Specification — SIM Akreditasi (LAM INFOKOM)

## 1. Data Invariants

1. **Workspace Isolation & Verified Auth**: Every authenticated write requires `request.auth != null && request.auth.token.email_verified == true`. Every queryable collection enforces `resource.data.workspaceId == 'ti-lam-infokom'` on `allow list`.
2. **PII Isolation**:
   - `/users/{userId}` stores only non-PII public profile attributes (no `email`).
   - `/users/{userId}/private/info` stores private `email` and is readable/writable strictly by the owner (`request.auth.uid == userId`) or an Admin.
   - `/app_users/{staffId}` contains institutional emails and is strictly Admin-only for `get`, `list`, `create`, `update`, and `delete`.
3. **Self-Assigned Role Prevention**: Regular users creating `/users/{userId}` can only create with default role `'Dosen/Staff'` and status `'Aktif'`, and cannot escalate `role` or `status` on update. Only an Admin (`isAdmin()`) can assign elevated roles (`Super Admin`, `Admin Prodi`, `Tim Akreditasi`).
4. **Immutable Audit Trail**: `/audit_logs/{logId}` is strictly append-only (`allow update: if false; allow delete: if false;`), requires `actorUid == request.auth.uid`, and enforces server timestamp `createdAt == request.time`.
5. **Terminal State Locking**: Once an `AccreditationDocument` reaches `status == 'Tervalidasi'` and `isLocked == true`, non-admin updates and deletes are strictly denied. Only `isAdmin()` can override if necessary.
6. **Two-Stage Validation Integrity**:
   - Initial review (`Tim Akreditasi` or `Admin`) transitions `Menunggu Pemeriksaan` -> `Lulus Pemeriksaan Awal` or `Perlu Revisi`.
   - Final validation (`Admin Prodi` or `Super Admin`) transitions `Lulus Pemeriksaan Awal` -> `Tervalidasi` (`isLocked: true`) or `Perlu Revisi`.
   - Regular contributors (`Dosen/Staff`) cannot set `status` directly to `Tervalidasi` or `Lulus Pemeriksaan Awal` on creation or update.
7. **Temporal & Structural Integrity**: All `createdAt` on create and `updatedAt` on update must equal `request.time`. All string fields enforce explicit `.size()` bounds. All IDs enforce `isValidId()` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)

1. **Unverified Email Admin Spoof**: Authenticated user with `email: 'andydrtpm@gmail.com'` and `email_verified: false` attempts to read `/app_users`.
2. **Privilege Escalation on Signup**: Regular user creates `/users/{uid}` with `role: 'Super Admin'`.
3. **Role Self-Promotion on Update**: Regular user updates `/users/{uid}` changing `role` from `'Dosen/Staff'` to `'Admin Prodi'`.
4. **Cross-User PII Read**: Non-admin user `uid-b` attempts `get` on `/users/uid-a/private/info`.
5. **Staff Directory PII Scraping**: Non-admin user attempts `list` on `/app_users`.
6. **Shadow Field Injection**: Contributor creates `/documents/doc-1` with extra ghost field `isVerifiedBySystem: true`.
7. **Direct Terminal State Bypass**: Contributor creates `/documents/doc-2` with `status: 'Tervalidasi'` and `isLocked: true`.
8. **Locked Document Tampering**: Contributor attempts to update `title` or `notes` on an existing document where `status == 'Tervalidasi'` and `isLocked == true`.
9. **Audit Log Erasure / Mutation**: Any user (even Admin) attempts `update` or `delete` on `/audit_logs/log-1`.
10. **Audit Actor Spoofing**: User `uid-a` attempts to create `/audit_logs/log-2` with `actorUid: 'uid-b'`.
11. **ID Poisoning / Oversized Payload**: User attempts to create `/documents/{200-char-invalid-id$}` or set `notes` to a 2000-character string.
12. **Client Timestamp Forgery**: User attempts to create `/documents/doc-3` with a backdated client timestamp (`createdAt != request.time`).
