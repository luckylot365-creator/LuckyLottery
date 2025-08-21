import { sql } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  serial,
  text,
  decimal,
  boolean,
  date,
  integer,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Session storage table
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Users table with proper VARCHAR ID
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: varchar("username", { length: 50 }).notNull().unique(),
  password: varchar("password").notNull(),
  fullName: varchar("full_name").notNull(),
  dateOfBirth: date("date_of_birth").notNull(),
  mobileNumber: varchar("mobile_number", { length: 10 }).notNull(),
  balance: decimal("balance", { precision: 10, scale: 2 }).default("0.00"),
  isAdmin: boolean("is_admin").default(false),
  role: varchar("role", { length: 20 }).default("user"), // user, admin, view_admin
  resetToken: varchar("reset_token"),
  resetTokenExpiry: timestamp("reset_token_expiry"),
  // Referral system fields
  referralCode: varchar("referral_code", { length: 10 }).unique(),
  referredBy: varchar("referred_by").references(() => users.id),
  totalReferrals: integer("total_referrals").default(0),
  totalCommission: decimal("total_commission", { precision: 10, scale: 2 }).default("0.00"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// User fingerprints for duplicate detection
export const userFingerprints = pgTable("user_fingerprints", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  
  // Network & Location data
  ipAddress: varchar("ip_address").notNull(),
  userAgent: text("user_agent"),
  acceptLanguage: varchar("accept_language"),
  timezone: varchar("timezone"),
  
  // Device fingerprinting
  screenResolution: varchar("screen_resolution"),
  colorDepth: integer("color_depth"),
  pixelRatio: decimal("pixel_ratio", { precision: 3, scale: 2 }),
  platform: varchar("platform"),
  cookiesEnabled: boolean("cookies_enabled"),
  doNotTrack: boolean("do_not_track"),
  
  // Browser fingerprinting
  canvasFingerprint: text("canvas_fingerprint"),
  webglFingerprint: text("webgl_fingerprint"),
  audioFingerprint: text("audio_fingerprint"),
  fontsAvailable: text("fonts_available"),
  pluginsInstalled: text("plugins_installed"),
  
  // Network & Connection
  connectionType: varchar("connection_type"),
  downlink: decimal("downlink", { precision: 5, scale: 2 }),
  effectiveType: varchar("effective_type"),
  
  // Behavioral patterns
  typingPattern: jsonb("typing_pattern"), // Keystroke dynamics
  mouseMovement: jsonb("mouse_movement"), // Mouse behavior patterns
  sessionDuration: integer("session_duration"), // Time spent on site
  
  // Registration context
  registrationHour: integer("registration_hour"), // Hour of day registered
  referrerSource: varchar("referrer_source"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_fingerprints_ip").on(table.ipAddress),
  index("idx_fingerprints_user_agent").on(table.userAgent),
  index("idx_fingerprints_canvas").on(table.canvasFingerprint),
]);

// Duplicate user analysis results
export const duplicateAnalysis = pgTable("duplicate_analysis", {
  id: serial("id").primaryKey(),
  primaryUserId: varchar("primary_user_id").notNull().references(() => users.id),
  suspectedUserId: varchar("suspected_user_id").notNull().references(() => users.id),
  
  // Similarity scores (0-100)
  ipSimilarity: integer("ip_similarity").default(0),
  deviceSimilarity: integer("device_similarity").default(0),
  behaviorSimilarity: integer("behavior_similarity").default(0),
  passwordSimilarity: integer("password_similarity").default(0),
  overallScore: integer("overall_score").default(0),
  
  // Specific matches found
  matchedFields: jsonb("matched_fields"),
  riskLevel: varchar("risk_level", { length: 10 }).default("low"), // low, medium, high, critical
  
  // Analysis metadata
  autoDetected: boolean("auto_detected").default(true),
  reviewed: boolean("reviewed").default(false),
  reviewedBy: varchar("reviewed_by").references(() => users.id),
  actionTaken: varchar("action_taken"),
  notes: text("notes"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_duplicate_primary").on(table.primaryUserId),
  index("idx_duplicate_suspected").on(table.suspectedUserId),
  index("idx_duplicate_score").on(table.overallScore),
  index("idx_duplicate_risk").on(table.riskLevel),
]);

// System settings table
export const systemSettings = pgTable("system_settings", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 100 }).notNull().unique(),
  value: text("value").notNull(),
  description: text("description"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Payment methods table
export const paymentMethods = pgTable("payment_methods", {
  id: serial("id").primaryKey(),
  type: varchar("type", { length: 20 }).notNull(),
  name: varchar("name", { length: 100 }).notNull(),
  upiQrCode: text("upi_qr_code"),
  upiLink: text("upi_link"),
  qrCodePublicId: varchar("qr_code_public_id"),
  bankName: varchar("bank_name", { length: 100 }),
  accountName: varchar("account_name", { length: 100 }),
  accountNumber: varchar("account_number", { length: 50 }),
  ifscCode: varchar("ifsc_code", { length: 20 }),
  isActive: boolean("is_active").default(true),
  isFrozen: boolean("is_frozen").default(false),
  dailyDepositAmount: decimal("daily_deposit_amount", { precision: 10, scale: 2 }).default("0.00"),
  dailyDepositDate: date("daily_deposit_date"),
  dailyLimit: decimal("daily_limit", { precision: 10, scale: 2 }).default("10000.00"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Daily draws table
export const draws = pgTable("draws", {
  id: serial("id").primaryKey(),
  drawDate: date("draw_date").notNull(),
  drawTime: timestamp("draw_time"),
  kNumber: varchar("k_number", { length: 3 }),
  lNumber: varchar("l_number", { length: 3 }),
  mNumber: varchar("m_number", { length: 3 }),
  keralaNumber: varchar("kerala_number", { length: 3 }),
  nagalandNumber: varchar("nagaland_number", { length: 3 }), // Kept for backward compatibility
  // Nagaland multi-draw support (3 draws per day)
  nagaland1PM: varchar("nagaland_1pm", { length: 3 }), // 13:00
  nagaland6PM: varchar("nagaland_6pm", { length: 3 }), // 18:00
  nagaland8PM: varchar("nagaland_8pm", { length: 3 }), // 20:00
  isActive: boolean("is_active").default(true),
  isCompleted: boolean("is_completed").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Bets table
export const bets = pgTable("bets", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  drawId: integer("draw_id").notNull().references(() => draws.id),
  betNumber: varchar("bet_number", { length: 3 }).notNull(),
  betType: varchar("bet_type").notNull(),
  betRegion: varchar("bet_region", { length: 12 }),
  betTimeSlot: varchar("bet_time_slot", { length: 10 }), // For Nagaland time slots (13:00, 16:00, 20:00)
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  potentialWin: decimal("potential_win", { precision: 10, scale: 2 }).notNull(),
  isWinner: boolean("is_winner"),
  actualWin: decimal("actual_win", { precision: 10, scale: 2 }).default("0.00"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Transactions table
export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  type: varchar("type").notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  status: varchar("status").default("pending"),
  description: text("description"),
  method: varchar("method"),
  paymentScreenshot: text("payment_screenshot"),
  paymentScreenshotPublicId: varchar("payment_screenshot_public_id"),
  adminNotes: text("admin_notes"),
  utrNumber: varchar("utr_number", { length: 50 }), // UTR number for deposits
  // Referral system fields
  referralBonusFor: varchar("referral_bonus_for").references(() => users.id), // For tracking referral bonuses
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Referral commissions table
export const referralCommissions = pgTable("referral_commissions", {
  id: serial("id").primaryKey(),
  referrerId: varchar("referrer_id").notNull().references(() => users.id),
  referredUserId: varchar("referred_user_id").notNull().references(() => users.id),
  betId: integer("bet_id").references(() => bets.id),
  commissionAmount: decimal("commission_amount", { precision: 10, scale: 2 }).notNull(),
  commissionRate: decimal("commission_rate", { precision: 5, scale: 2 }).notNull(), // e.g., 5.00 for 5%
  status: varchar("status").default("pending"), // pending, paid, cancelled
  createdAt: timestamp("created_at").defaultNow(),
  paidAt: timestamp("paid_at"),
});

// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  bets: many(bets),
  transactions: many(transactions),
  referrer: one(users, { fields: [users.referredBy], references: [users.id] }),
  referredUsers: many(users, { relationName: "referredUsers" }),
  referralCommissionsEarned: many(referralCommissions, { relationName: "referrerCommissions" }),
  referralCommissionsGenerated: many(referralCommissions, { relationName: "referredUserCommissions" }),
}));

export const drawsRelations = relations(draws, ({ many }) => ({
  bets: many(bets),
}));

export const betsRelations = relations(bets, ({ one }) => ({
  user: one(users, { fields: [bets.userId], references: [users.id] }),
  draw: one(draws, { fields: [bets.drawId], references: [draws.id] }),
}));

export const transactionsRelations = relations(transactions, ({ one }) => ({
  user: one(users, { fields: [transactions.userId], references: [users.id] }),
  referralBonusRecipient: one(users, { fields: [transactions.referralBonusFor], references: [users.id] }),
}));

export const referralCommissionsRelations = relations(referralCommissions, ({ one }) => ({
  referrer: one(users, { fields: [referralCommissions.referrerId], references: [users.id], relationName: "referrerCommissions" }),
  referredUser: one(users, { fields: [referralCommissions.referredUserId], references: [users.id], relationName: "referredUserCommissions" }),
  bet: one(bets, { fields: [referralCommissions.betId], references: [bets.id] }),
}));

// Schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  balance: true,
  isAdmin: true,
  resetToken: true,
  resetTokenExpiry: true,
  createdAt: true,
  updatedAt: true,
  referralCode: true, // Generated automatically
  totalReferrals: true,
  totalCommission: true,
}).extend({
  username: z.string().min(3, "Username must be at least 3 characters").max(50, "Username too long"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  fullName: z.string().min(2, "Full name is required"),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format"),
  mobileNumber: z.string().regex(/^[6-9]\d{9}$/, "Invalid mobile number"),
  referredBy: z.string().optional(), // Optional referral code from another user
});

export const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  username: z.string().min(1, "Username is required"),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, "Reset token is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const insertDrawSchema = createInsertSchema(draws).pick({
  drawDate: true,
  drawTime: true,
});

export const insertSystemSettingsSchema = createInsertSchema(systemSettings).pick({
  key: true,
  value: true,
  description: true,
});

export const insertBetSchema = createInsertSchema(bets).pick({
  drawId: true,
  betNumber: true,
  betType: true,
  betRegion: true,
  betTimeSlot: true,
  amount: true,
}).extend({
  betNumber: z.string().refine((val) => {
    // For regular bets: allow 3-digit numbers
    if (/^\d{3}$/.test(val)) return true;
    // For OC Sequence bets: allow wildcard patterns (x23, 1x3, 12x)
    if (/^x\d{2}$|^\dx\d$|^\d{2}x$/.test(val)) return true;
    return false;
  }, "Must be a 3-digit number or valid wildcard pattern (x23, 1x3, 12x)"),
  betType: z.enum(["exact", "box", "lastDigit", "sequence"]),
  betRegion: z.enum(["Kerala", "Nagaland"]),
  betTimeSlot: z.string().optional(), // Optional for Kerala, required for Nagaland (handled in validation)
  amount: z.string().refine((val) => {
    const num = parseFloat(val);
    return !isNaN(num) && num >= 10 && num <= 2000;
  }, "Amount must be between ₹10 and ₹2,000"),
});

export const insertPaymentMethodSchema = createInsertSchema(paymentMethods).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTransactionSchema = createInsertSchema(transactions).pick({
  type: true,
  amount: true,
  status: true,
  description: true,
  method: true,
});

// Fingerprint and duplicate detection schemas
export const insertUserFingerprintSchema = createInsertSchema(userFingerprints).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertDuplicateAnalysisSchema = createInsertSchema(duplicateAnalysis).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertReferralCommissionSchema = createInsertSchema(referralCommissions).omit({
  id: true,
  createdAt: true,
  paidAt: true,
});

export const referralClaimSchema = z.object({
  referralCode: z.string().min(6, "Invalid referral code").max(10, "Invalid referral code"),
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type SystemSettings = typeof systemSettings.$inferSelect;
export type InsertSystemSettings = z.infer<typeof insertSystemSettingsSchema>;
export type Draw = typeof draws.$inferSelect;
export type InsertDraw = z.infer<typeof insertDrawSchema>;
export type Bet = typeof bets.$inferSelect;
export type InsertBet = z.infer<typeof insertBetSchema>;
export type PaymentMethod = typeof paymentMethods.$inferSelect;
export type InsertPaymentMethod = z.infer<typeof insertPaymentMethodSchema>;
export type Transaction = typeof transactions.$inferSelect;
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type ReferralCommission = typeof referralCommissions.$inferSelect;
export type InsertReferralCommission = z.infer<typeof insertReferralCommissionSchema>;
export type ReferralClaimData = z.infer<typeof referralClaimSchema>;