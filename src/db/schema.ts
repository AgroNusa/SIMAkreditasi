import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull(),
  initials: text('initials').notNull(),
  unit: text('unit').notNull(),
  role: text('role').notNull(),
  status: text('status').notNull().default('Aktif'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const staffUsers = pgTable('app_users', {
  id: text('id').primaryKey(),
  fullName: text('full_name').notNull(),
  email: text('email').notNull(),
  unit: text('unit').notNull(),
  role: text('role').notNull(),
  status: text('status').notNull().default('Aktif'),
  ownerUid: text('owner_uid').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const instruments = pgTable('instruments', {
  id: text('id').primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  year: text('year').notNull(),
  status: text('status').notNull().default('Aktif'),
  description: text('description').notNull(),
  ownerUid: text('owner_uid').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const criteria = pgTable('criteria', {
  id: text('id').primaryKey(),
  instrumentId: text('instrument_id')
    .notNull()
    .references(() => instruments.id, { onDelete: 'cascade' }),
  code: text('code').notNull(),
  name: text('name').notNull(),
  orderNum: integer('order_num').notNull().default(1),
  ownerUid: text('owner_uid').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const requirements = pgTable('requirements', {
  id: text('id').primaryKey(),
  instrumentId: text('instrument_id')
    .notNull()
    .references(() => instruments.id, { onDelete: 'cascade' }),
  criterionId: text('criterion_id')
    .notNull()
    .references(() => criteria.id, { onDelete: 'cascade' }),
  criterionCode: text('criterion_code').notNull(),
  indicatorCode: text('indicator_code').notNull(),
  indicatorTitle: text('indicator_title').notNull(),
  title: text('title').notNull(),
  mandatory: text('mandatory').notNull().default('Wajib'),
  period: text('period').notNull(),
  picName: text('pic_name').notNull(),
  status: text('status').notNull().default('Belum Tersedia'),
  ownerUid: text('owner_uid').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const documents = pgTable('documents', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  fileName: text('file_name').notNull(),
  fileType: text('file_type').notNull(),
  fileSizeKb: integer('file_size_kb').notNull().default(100),
  instrumentId: text('instrument_id')
    .notNull()
    .references(() => instruments.id, { onDelete: 'cascade' }),
  criterionId: text('criterion_id')
    .notNull()
    .references(() => criteria.id, { onDelete: 'cascade' }),
  criterionCode: text('criterion_code').notNull(),
  indicatorCode: text('indicator_code').notNull(),
  requirementId: text('requirement_id')
    .notNull()
    .references(() => requirements.id, { onDelete: 'restrict' }),
  period: text('period').notNull(),
  picName: text('pic_name').notNull(),
  keywords: text('keywords').notNull().default(''),
  notes: text('notes').notNull().default(''),
  status: text('status').notNull().default('Menunggu Pemeriksaan'),
  isLocked: boolean('is_locked').notNull().default(false),
  initialReviewerName: text('initial_reviewer_name').notNull().default(''),
  initialReviewNote: text('initial_review_note').notNull().default(''),
  initialReviewedAt: text('initial_reviewed_at').notNull().default(''),
  finalValidatorName: text('final_validator_name').notNull().default(''),
  finalValidationNote: text('final_validation_note').notNull().default(''),
  finalValidatedAt: text('final_validated_at').notNull().default(''),
  uploadedByUid: text('uploaded_by_uid').notNull(),
  uploadedByName: text('uploaded_by_name').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const auditLogs = pgTable('audit_logs', {
  id: text('id').primaryKey(),
  actorUid: text('actor_uid').notNull(),
  actorName: text('actor_name').notNull(),
  actorRole: text('actor_role').notNull(),
  actionType: text('action_type').notNull(),
  targetName: text('target_name').notNull(),
  description: text('description').notNull(),
  dateStr: text('date_str').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const workspaceMeta = pgTable('workspace_meta', {
  key: text('key').primaryKey(),
  seeded: boolean('seeded').notNull().default(false),
  seededBy: text('seeded_by').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
