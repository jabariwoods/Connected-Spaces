import {
  pgTable,
  text,
  timestamp,
  integer,
  decimal,
  uuid,
  boolean,
  jsonb,
} from 'drizzle-orm/pg-core'

// ── Venues ─────────────────────────────────────────────
export const venues = pgTable('venues', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  location: text('location'),
  routerIp: text('router_ip'),
  routerUsername: text('router_username'),
  routerPassword: text('router_password'),
  routerModel: text('router_model'),
  // JSON with branding config: { logo_url, primary_color, secondary_color, welcome_message }
  branding: jsonb('branding').default({}).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  infoRequired: boolean('info_required').default(false).notNull(),
  freeEventMode: boolean('free_event_mode').default(false).notNull(),
  freeEventHours: integer('free_event_hours').default(24).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

// ── Packages (per venue) ───────────────────────────────
export const packages = pgTable('packages', {
  id: uuid('id').defaultRandom().primaryKey(),
  venueId: uuid('venue_id')
    .notNull()
    .references(() => venues.id, { onDelete: 'cascade' }),
  name: text('name').notNull(), // e.g. "1 Hour", "Daily", "Weekly"
  durationHours: integer('duration_hours').notNull(),
  price: decimal('price', { precision: 10, scale: 2 }).notNull(), // in Lesotho Loti (LSL)
  speedLimit: text('speed_limit'), // e.g. "10Mbps"
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

// ── Users ──────────────────────────────────────────────
export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  phone: text('phone').notNull().unique(), // e.g. "+266****3456"
  name: text('name'),
  email: text('email'),
  otpCode: text('otp_code'),           // current OTP
  otpExpiresAt: timestamp('otp_expires_at'), // OTP expiry
  isVerified: boolean('is_verified').default(false).notNull(),
  balance: decimal('balance', { precision: 10, scale: 2 }).default('0.00').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

// ── Sessions ───────────────────────────────────────────
export const sessions = pgTable('sessions', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  venueId: uuid('venue_id')
    .notNull()
    .references(() => venues.id, { onDelete: 'cascade' }),
  packageId: uuid('package_id')
    .notNull()
    .references(() => packages.id, { onDelete: 'cascade' }),
  deviceMac: text('device_mac'), // MAC address of user's device
  startedAt: timestamp('started_at').defaultNow().notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  status: text('status').default('active').notNull(), // active | expired | revoked
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

// ── Payments ───────────────────────────────────────────
export const payments = pgTable('payments', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  sessionId: uuid('session_id')
    .references(() => sessions.id, { onDelete: 'set null' }),
  amount: decimal('amount', { precision: 10, scale: 2 }).notNull(),
  currency: text('currency').default('LSL').notNull(),
  provider: text('provider').notNull(),  // mpesa | emola | flutterwave | card
  providerRef: text('provider_ref'),     // transaction ID from provider
  status: text('status').default('pending').notNull(), // pending | completed | failed | refunded
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

// ── Vouchers ────────────────────────────────────────────
// ponytail: simple code → value mapping. Add expiry, multiple-use,
// or batch generation when vouchers become a product.
export const vouchers = pgTable('vouchers', {
  id: uuid('id').defaultRandom().primaryKey(),
  code: text('code').notNull().unique(),
  value: decimal('value', { precision: 10, scale: 2 }).notNull(),
  isUsed: boolean('is_used').default(false).notNull(),
  usedAt: timestamp('used_at'),
  usedBy: uuid('used_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

// ── Kiosk Sales (Sunmi POS) ──────────────────────────
// ponytail: cash-only, shared kiosk. Add staff_id when multi-staff needed.
export const kioskSales = pgTable('kiosk_sales', {
  id: uuid('id').defaultRandom().primaryKey(),
  venueId: uuid('venue_id')
    .notNull()
    .references(() => venues.id),
  packageId: uuid('package_id')
    .notNull()
    .references(() => packages.id),
  voucherCode: text('voucher_code').notNull(),
  amount: decimal('amount', { precision: 10, scale: 2 }).notNull(),
  phone: text('phone'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

// ── Admin Users ────────────────────────────────────────
export const adminUsers = pgTable('admin_users', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  name: text('name').notNull(),
  role: text('role').default('venue_admin').notNull(), // super_admin | venue_admin
  venueId: uuid('venue_id').references(() => venues.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})
