import {
  pgTable,
  text,
  varchar,
  timestamp,
  jsonb,
  index,
  serial,
  integer,
  decimal,
  boolean,
  date,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Session storage table (mandatory for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: varchar("username", { length: 50 }).notNull().unique(),
  email: varchar("email").notNull().unique(),
  password: varchar("password").notNull(), // hashed password
  fullName: varchar("full_name").notNull(),
  dateOfBirth: varchar("date_of_birth").notNull(), // stored as YYYY-MM-DD string
  mobileNumber: varchar("mobile_number").notNull(),
  address: varchar("address").notNull(),
  city: varchar("city").notNull(),
  state: varchar("state").notNull(),
  pincode: varchar("pincode").notNull(),
  balance: decimal("balance", { precision: 10, scale: 2 }).default("0.00"),
  isAdmin: boolean("is_admin").default(false),
  resetToken: varchar("reset_token"),
  resetTokenExpiry: timestamp("reset_token_expiry"),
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
  maharashtraNumber: varchar("maharashtra_number", { length: 3 }),
  isActive: boolean("is_active").default(true),
  isCompleted: boolean("is_completed").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// System settings table for admin configuration
export const systemSettings = pgTable("system_settings", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 100 }).notNull().unique(),
  value: text("value").notNull(),
  description: text("description"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Payment methods table for admin configuration
export const paymentMethods = pgTable("payment_methods", {
  id: serial("id").primaryKey(),
  type: varchar("type", { length: 20 }).notNull(), // 'upi' or 'bank'
  name: varchar("name", { length: 100 }).notNull(),
  upiQrCode: text("upi_qr_code"), // URL or base64 for UPI QR code
  bankName: varchar("bank_name", { length: 100 }),
  accountName: varchar("account_name", { length: 100 }),
  accountNumber: varchar("account_number", { length: 50 }),
  ifscCode: varchar("ifsc_code", { length: 20 }),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Bets table
export const bets = pgTable("bets", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  drawId: integer("draw_id").notNull().references(() => draws.id),
  betNumber: varchar("bet_number", { length: 3 }).notNull(),
  betType: varchar("bet_type").notNull(), // 'exact', 'box', 'lastDigit'
  betRegion: varchar("bet_region", { length: 12 }), // 'K', 'L', 'M', 'Kerala', 'Maharashtra'
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  potentialWin: decimal("potential_win", { precision: 10, scale: 2 }).notNull(),
  isWinner: boolean("is_winner"),
  actualWin: decimal("actual_win", { precision: 10, scale: 2 }).default("0.00"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Transactions table for balance management
export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  type: varchar("type").notNull(), // 'bet', 'win', 'deposit', 'withdrawal'
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  status: varchar("status").default("pending"), // 'pending', 'completed', 'rejected'
  description: text("description"),
  method: varchar("method"), // payment/withdrawal method
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  bets: many(bets),
  transactions: many(transactions),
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
}));

// Schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  balance: true,
  isAdmin: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  username: z.string().min(3, "Username must be at least 3 characters").max(50, "Username too long"),
  email: z.string().email("Invalid email format"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  fullName: z.string().min(2, "Full name is required"),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format"),
  mobileNumber: z.string().regex(/^[6-9]\d{9}$/, "Invalid mobile number"),
}).pick({
  username: true,
  email: true,
  password: true,
  fullName: true,
  dateOfBirth: true,
  mobileNumber: true,
});

export const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email("Valid email is required"),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, "Reset token is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const insertDrawSchema = createInsertSchema(draws).pick({
  drawDate: true,
  drawTime: true,
  winningNumber: true,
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
  amount: true,
}).extend({
  betNumber: z.string().regex(/^\d{3}$/, "Must be a 3-digit number"),
  betType: z.enum(["exact", "box", "lastDigit"]),
  betRegion: z.enum(["Kerala", "Maharashtra"]),
  amount: z.string().refine((val) => {
    const num = parseFloat(val);
    return !isNaN(num) && num >= 1 && num <= 2000;
  }, "Amount must be between ₹1 and ₹2,000"),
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
