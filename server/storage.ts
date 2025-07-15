import {
  users,
  draws,
  bets,
  transactions,
  systemSettings,
  type User,
  type UpsertUser,
  type Draw,
  type InsertDraw,
  type Bet,
  type InsertBet,
  type Transaction,
  type InsertTransaction,
  type SystemSettings,
  type InsertSystemSettings,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, or, sql } from "drizzle-orm";

export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserBalance(userId: string, amount: string): Promise<void>;
  
  // Draw operations
  getCurrentDraw(): Promise<Draw | undefined>;
  createDraw(draw: InsertDraw): Promise<Draw>;
  updateDrawWinningNumber(drawId: number, winningNumber: string): Promise<void>;
  getDrawById(id: number): Promise<Draw | undefined>;
  
  // Bet operations
  createBet(userId: string, bet: InsertBet & { potentialWin: string }): Promise<Bet>;
  getUserBets(userId: string, limit?: number): Promise<Bet[]>;
  getActiveBets(userId: string): Promise<Bet[]>;
  updateBetResults(drawId: number, winningNumber: string): Promise<void>;
  getBetsByDraw(drawId: number): Promise<Bet[]>;
  
  // Transaction operations
  createTransaction(userId: string, transaction: InsertTransaction): Promise<Transaction>;
  getUserTransactions(userId: string, limit?: number): Promise<Transaction[]>;
  
  // Stats operations
  getUserStats(userId: string): Promise<{
    totalBets: number;
    wins: number;
    totalWinnings: string;
    winRate: number;
  }>;
  
  // Admin operations
  getAdminStats(): Promise<{
    totalBetsToday: number;
    totalAmountToday: string;
    potentialPayout: string;
  }>;
  
  // System settings operations
  getSystemSetting(key: string): Promise<SystemSettings | undefined>;
  setSystemSetting(key: string, value: string, description?: string): Promise<void>;
  getPreviousDraws(limit?: number): Promise<Draw[]>;
  
  // Admin operations
  getAllUsers(): Promise<User[]>;
  getAllTransactions(): Promise<Transaction[]>;
  updateTransactionStatus(transactionId: number, status: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async updateUserBalance(userId: string, amount: string): Promise<void> {
    await db
      .update(users)
      .set({ balance: amount, updatedAt: new Date() })
      .where(eq(users.id, userId));
  }

  // Draw operations
  async getCurrentDraw(): Promise<Draw | undefined> {
    const [draw] = await db
      .select()
      .from(draws)
      .where(and(eq(draws.isActive, true), eq(draws.isCompleted, false)))
      .orderBy(desc(draws.drawDate))
      .limit(1);
    return draw;
  }

  async createDraw(drawData: InsertDraw): Promise<Draw> {
    // Set previous draws to inactive
    await db.update(draws).set({ isActive: false }).where(eq(draws.isActive, true));
    
    const [draw] = await db.insert(draws).values(drawData).returning();
    return draw;
  }

  async updateDrawWinningNumber(drawId: number, winningNumber: string): Promise<void> {
    await db
      .update(draws)
      .set({ winningNumber, isCompleted: true })
      .where(eq(draws.id, drawId));
  }

  async getDrawById(id: number): Promise<Draw | undefined> {
    const [draw] = await db.select().from(draws).where(eq(draws.id, id));
    return draw;
  }

  // Bet operations
  async createBet(userId: string, betData: InsertBet & { potentialWin: string }): Promise<Bet> {
    const [bet] = await db.insert(bets).values({
      ...betData,
      userId,
    }).returning();
    return bet;
  }

  async getUserBets(userId: string, limit = 10): Promise<Bet[]> {
    return await db
      .select()
      .from(bets)
      .where(eq(bets.userId, userId))
      .orderBy(desc(bets.createdAt))
      .limit(limit);
  }

  async getActiveBets(userId: string): Promise<Bet[]> {
    return await db
      .select({
        id: bets.id,
        userId: bets.userId,
        drawId: bets.drawId,
        betNumber: bets.betNumber,
        betType: bets.betType,
        amount: bets.amount,
        potentialWin: bets.potentialWin,
        isWinner: bets.isWinner,
        actualWin: bets.actualWin,
        createdAt: bets.createdAt,
      })
      .from(bets)
      .innerJoin(draws, eq(bets.drawId, draws.id))
      .where(
        and(
          eq(bets.userId, userId),
          eq(draws.isCompleted, false)
        )
      )
      .orderBy(desc(bets.createdAt));
  }

  async updateBetResults(drawId: number, winningNumber: string): Promise<void> {
    // Get all bets for this draw
    const drawBets = await db.select().from(bets).where(eq(bets.drawId, drawId));
    
    for (const bet of drawBets) {
      let isWinner = false;
      let actualWin = "0.00";
      
      if (bet.betType === "exact" && bet.betNumber === winningNumber) {
        isWinner = true;
        actualWin = bet.potentialWin;
      } else if (bet.betType === "box") {
        const betDigits = bet.betNumber.split("").sort().join("");
        const winDigits = winningNumber.split("").sort().join("");
        if (betDigits === winDigits) {
          isWinner = true;
          actualWin = bet.potentialWin;
        }
      } else if (bet.betType === "lastDigit") {
        if (bet.betNumber === winningNumber.slice(-1)) {
          isWinner = true;
          actualWin = bet.potentialWin;
        }
      }
      
      // Update bet result
      await db
        .update(bets)
        .set({ isWinner, actualWin })
        .where(eq(bets.id, bet.id));
      
      // If winner, update user balance and create transaction
      if (isWinner) {
        const user = await this.getUser(bet.userId);
        if (user) {
          const newBalance = (parseFloat(user.balance || "0") + parseFloat(actualWin)).toFixed(2);
          await this.updateUserBalance(bet.userId, newBalance);
          
          await this.createTransaction(bet.userId, {
            type: "win",
            amount: actualWin,
            description: `Win from bet #${bet.id} - ${bet.betType} ${bet.betNumber}`,
          });
        }
      }
    }
  }

  async getBetsByDraw(drawId: number): Promise<Bet[]> {
    return await db.select().from(bets).where(eq(bets.drawId, drawId));
  }

  // Transaction operations
  async createTransaction(userId: string, transactionData: InsertTransaction): Promise<Transaction> {
    const [transaction] = await db.insert(transactions).values({
      ...transactionData,
      userId,
    }).returning();
    return transaction;
  }

  async getUserTransactions(userId: string, limit = 10): Promise<Transaction[]> {
    return await db
      .select()
      .from(transactions)
      .where(eq(transactions.userId, userId))
      .orderBy(desc(transactions.createdAt))
      .limit(limit);
  }

  // Stats operations
  async getUserStats(userId: string): Promise<{
    totalBets: number;
    wins: number;
    totalWinnings: string;
    winRate: number;
  }> {
    const totalBetsResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(bets)
      .where(eq(bets.userId, userId));
    
    const winsResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(bets)
      .where(and(eq(bets.userId, userId), eq(bets.isWinner, true)));
    
    const winningsResult = await db
      .select({ total: sql<string>`COALESCE(SUM(actual_win), 0)` })
      .from(bets)
      .where(and(eq(bets.userId, userId), eq(bets.isWinner, true)));
    
    const totalBets = totalBetsResult[0]?.count || 0;
    const wins = winsResult[0]?.count || 0;
    const totalWinnings = winningsResult[0]?.total || "0.00";
    const winRate = totalBets > 0 ? Math.round((wins / totalBets) * 100) : 0;
    
    return { totalBets, wins, totalWinnings, winRate };
  }

  // Admin operations
  async getAdminStats(): Promise<{
    totalBetsToday: number;
    totalAmountToday: string;
    potentialPayout: string;
  }> {
    const today = new Date().toISOString().split('T')[0];
    
    const todayBetsResult = await db
      .select({ 
        count: sql<number>`count(*)`,
        totalAmount: sql<string>`COALESCE(SUM(amount), 0)`,
        potentialPayout: sql<string>`COALESCE(SUM(potential_win), 0)`
      })
      .from(bets)
      .where(sql`DATE(created_at) = ${today}`);
    
    const result = todayBetsResult[0] || { count: 0, totalAmount: "0.00", potentialPayout: "0.00" };
    
    return {
      totalBetsToday: result.count,
      totalAmountToday: result.totalAmount,
      potentialPayout: result.potentialPayout,
    };
  }
  
  async getSystemSetting(key: string): Promise<SystemSettings | undefined> {
    const [setting] = await db.select().from(systemSettings).where(eq(systemSettings.key, key));
    return setting;
  }
  
  async setSystemSetting(key: string, value: string, description?: string): Promise<void> {
    await db
      .insert(systemSettings)
      .values({ key, value, description })
      .onConflictDoUpdate({
        target: systemSettings.key,
        set: { value, description }
      });
  }

  async getPreviousDraws(limit = 3): Promise<Draw[]> {
    const previousDraws = await db
      .select()
      .from(draws)
      .where(and(
        isNotNull(draws.winningNumber),
        ne(draws.status, "active")
      ))
      .orderBy(desc(draws.createdAt))
      .limit(limit);
    
    return previousDraws;
  }

  async getAllUsers(): Promise<User[]> {
    const allUsers = await db
      .select()
      .from(users)
      .orderBy(desc(users.createdAt));
    
    return allUsers;
  }

  async getAllTransactions(): Promise<Transaction[]> {
    const allTransactions = await db
      .select({
        id: transactions.id,
        userId: transactions.userId,
        type: transactions.type,
        amount: transactions.amount,
        status: transactions.status,
        description: transactions.description,
        method: transactions.method,
        createdAt: transactions.createdAt,
        userEmail: users.email,
        userFirstName: users.firstName,
        userLastName: users.lastName
      })
      .from(transactions)
      .leftJoin(users, eq(transactions.userId, users.id))
      .orderBy(desc(transactions.createdAt));
    
    return allTransactions;
  }

  async updateTransactionStatus(transactionId: number, status: string): Promise<void> {
    await db
      .update(transactions)
      .set({ status })
      .where(eq(transactions.id, transactionId));
  }
}

export const storage = new DatabaseStorage();
