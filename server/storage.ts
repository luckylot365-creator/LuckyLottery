import {
  users,
  draws,
  bets,
  transactions,
  systemSettings,
  referralCommissions,
  userFingerprints,
  duplicateAnalysis,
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
  type ReferralCommission,
  type InsertReferralCommission,
  paymentMethods,
  type PaymentMethod,
  type InsertPaymentMethod,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, or, sql, isNotNull, ne, count, sum, between, isNull, inArray, gte, lte } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: UpsertUser): Promise<User>;
  updateUserBalance(userId: string, amount: string): Promise<void>;
  calculateUserBalanceFromTransactions(userId: string): Promise<string>;
  verifyAndFixUserBalance(userId: string): Promise<{ previousBalance: string, calculatedBalance: string, wasFixed: boolean }>;
  
  // Draw operations
  getCurrentDraw(): Promise<Draw | undefined>;
  getDrawForNewBets(): Promise<Draw | undefined>;
  createDraw(draw: InsertDraw): Promise<Draw>;
  updateDrawNumbers(drawId: number, keralaNumber: string, nagalandNumber: string): Promise<void>;
  updateDrawNumbersMulti(drawId: number, keralaNumber: string, nagaland1PM: string, nagaland4PM: string, nagaland8PM: string): Promise<void>;
  updateDrawNumber(drawId: number, drawType: string, number: string): Promise<void>;
  updateDrawTime(drawId: number, drawTime: Date): Promise<void>;
  getDrawById(id: number): Promise<Draw | undefined>;
  getDrawByDate(date: Date): Promise<Draw | undefined>;
  getMostRecentDrawWithResults(): Promise<Draw | undefined>;
  
  // Bet operations
  createBet(userId: string, bet: InsertBet & { potentialWin: string }): Promise<Bet>;
  getUserBets(userId: string, limit?: number): Promise<Bet[]>;
  getActiveBets(userId: string): Promise<Bet[]>;
  updateBetResults(drawId: number, keralaNumber?: string, nagalandNumber?: string): Promise<void>;
  updateBetResultsMulti(drawId: number, keralaNumber?: string, nagaland1PM?: string, nagaland4PM?: string, nagaland8PM?: string): Promise<void>;
  updateBetResultsSingle(drawId: number, drawType: string, number: string): Promise<void>;
  getBetsByDraw(drawId: number): Promise<Bet[]>;
  getBetsByDrawId(drawId: number): Promise<Bet[]>;
  
  // Transaction operations
  createTransaction(userId: string, transaction: InsertTransaction): Promise<Transaction>;
  getTransactionById(transactionId: number): Promise<Transaction | undefined>;
  getUserTransactions(userId: string, limit?: number): Promise<Transaction[]>;
  getUserDeposits(userId: string, limit?: number): Promise<Transaction[]>;
  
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
  
  // Payment methods operations
  getActivePaymentMethods(): Promise<PaymentMethod[]>;
  createPaymentMethod(paymentMethod: InsertPaymentMethod): Promise<PaymentMethod>;
  updatePaymentMethod(id: number, paymentMethod: Partial<InsertPaymentMethod>): Promise<PaymentMethod>;
  deletePaymentMethod(id: number): Promise<void>;
  
  getAllUsers(): Promise<User[]>;
  getAllTransactions(): Promise<Transaction[]>;
  updateTransactionStatus(transactionId: number, status: string): Promise<void>;
  updateTransactionUtr(transactionId: number, utrNumber: string): Promise<void>;
  getHistoricalDraws(): Promise<any[]>;
  getDrawByDateString(dateString: string): Promise<Draw | undefined>;
  
  // Referral system operations
  generateReferralCode(userId: string): Promise<string>;
  getUserByReferralCode(referralCode: string): Promise<User | undefined>;
  applyReferralCode(userId: string, referralCode: string): Promise<boolean>;
  createReferralCommission(commission: InsertReferralCommission): Promise<ReferralCommission>;
  getUserReferralStats(userId: string): Promise<{
    referralCode: string | null;
    totalReferrals: number;
    totalCommission: string;
    pendingCommission: string;
  }>;
  getReferralCommissions(userId: string, limit?: number): Promise<ReferralCommission[]>;
  processReferralCommission(commissionId: number): Promise<void>;
  
  // Duplicate detection operations
  createUserFingerprint(userId: string, fingerprint: any): Promise<void>;
  getUserFingerprints(userId: string): Promise<any[]>;
  getUserDeviceFingerprints(userId: string): Promise<any[]>;
  findSimilarFingerprints(fingerprint: any): Promise<{userId: string, similarity: number}[]>;
  createDuplicateAnalysis(primaryUserId: string, suspectedUserId: string, analysisData: any): Promise<void>;
  getDuplicateAnalysis(userId: string): Promise<any[]>;
  updateDuplicateAnalysisReview(analysisId: number, reviewedBy: string, actionTaken: string, notes?: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async getUserByResetToken(token: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.resetToken, token));
    return user;
  }

  async updateUserResetToken(userId: string, token: string | null, expiry: Date | null): Promise<void> {
    await db.update(users)
      .set({ 
        resetToken: token, 
        resetTokenExpiry: expiry,
        updatedAt: new Date()
      })
      .where(eq(users.id, userId));
  }

  async updateUserPassword(userId: string, hashedPassword: string): Promise<void> {
    await db.update(users)
      .set({ 
        password: hashedPassword,
        resetToken: null,
        resetTokenExpiry: null,
        updatedAt: new Date()
      })
      .where(eq(users.id, userId));
  }

  async createUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .returning();
    return user;
  }

  async updateUserBalance(userId: string, newBalance: string): Promise<void> {
    // SAFETY: Log all balance updates for audit trail
    console.log(`[BALANCE_UPDATE] User ${userId}: Setting balance to ${newBalance}`);
    
    // SAFETY: Validate amount is a valid number
    const numericAmount = parseFloat(newBalance);
    if (isNaN(numericAmount) || numericAmount < 0) {
      throw new Error(`Invalid balance amount: ${newBalance}`);
    }
    
    // SAFETY: Get current balance for comparison
    const currentUser = await this.getUser(userId);
    if (currentUser) {
      console.log(`[BALANCE_UPDATE] User ${userId}: Previous balance ${currentUser.balance} -> New balance ${newBalance}`);
    }
    
    // Set the balance to the exact amount provided
    await db
      .update(users)
      .set({ balance: newBalance.toString(), updatedAt: new Date() })
      .where(eq(users.id, userId));
  }

  // RUNNING BALANCE CALCULATION (like admin panel) - sorts by date and calculates step by step
  async calculateUserBalanceFromTransactions(userId: string): Promise<string> {
    console.log(`[RUNNING_BALANCE] Starting CHRONOLOGICAL balance calculation for user ${userId}`);
    
    const userTransactions = await db
      .select()
      .from(transactions)
      .where(eq(transactions.userId, userId))
      .orderBy(sql`created_at ASC`); // Sort by date - oldest first

    console.log(`[RUNNING_BALANCE] Found ${userTransactions.length} transactions for user ${userId}`);

    // Create activity items like admin panel does
    const allActivityItems: any[] = [];
    
    for (const transaction of userTransactions) {
      const amount = parseFloat(transaction.amount);
      let shouldInclude = false;
      let description = '';
      
      switch (transaction.type) {
        case 'deposit':
          if (transaction.status === 'approved' || transaction.status === 'completed') {
            shouldInclude = true;
            description = `Deposit: ${transaction.description || 'No description'}`;
          }
          break;
        case 'withdrawal':
          if (transaction.status === 'approved' || transaction.status === 'completed') {
            shouldInclude = true;
            description = `Withdrawal: ${transaction.description || 'No description'}`;
          }
          // Note: rejected withdrawals and pending withdrawals are excluded since they don't affect balance
          break;
        case 'bet':
          if (transaction.status === 'completed') {
            shouldInclude = true;
            description = `Bet placed: ${transaction.description || 'No description'}`;
          }
          break;
        case 'win':
          if (transaction.status === 'completed') {
            shouldInclude = true;
            description = `Bet win: ${transaction.description || 'No description'}`;
          }
          break;
        case 'admin_credit':
        case 'admin_adjustment':
        case 'wallet_adjustment':
          if (transaction.status === 'completed') {
            shouldInclude = true;
            description = `Admin adjustment: ${transaction.description || 'No description'}`;
          }
          break;
        case 'credit':
          if (transaction.status === 'completed') {
            shouldInclude = true;
            description = `System credit: ${transaction.description || 'No description'}`;
          }
          break;
        case 'refund':
          if (transaction.status === 'completed') {
            // Skip automatic refunds for rejected withdrawals since we also skip the rejected withdrawals
            if (transaction.description && transaction.description.includes('Automated refund for rejected withdrawal')) {
              shouldInclude = false;
              description = `Refund: ${transaction.description || 'No description'} (excluded from balance - corresponds to excluded rejected withdrawal)`;
              console.log(`[RUNNING_BALANCE] Skipping: ${description} (amount: ${amount})`);
            } else {
              shouldInclude = true;
              description = `Refund: ${transaction.description || 'No description'}`;
            }
          }
          break;
        case 'referral_commission':
          // NEVER include in main balance - goes to separate referral wallet
          description = `Referral commission (separate wallet): ${transaction.description || 'No description'}`;
          console.log(`[RUNNING_BALANCE] Skipping: ${description} (amount: ${amount})`);
          break;
        case 'commission_withdrawal':
          // NEVER include in main balance - affects only referral wallet
          description = `Commission withdrawal (separate wallet): ${transaction.description || 'No description'}`;
          console.log(`[RUNNING_BALANCE] Skipping: ${description} (amount: ${amount})`);
          break;
        default:
          description = `Unhandled transaction type: ${transaction.type}`;
          console.log(`[RUNNING_BALANCE] WARNING: ${description} with amount ${amount}`);
          break;
      }
      
      if (shouldInclude) {
        allActivityItems.push({
          date: transaction.createdAt,
          type: transaction.type,
          description,
          amount
        });
      }
    }

    // Sort by date (oldest first) and calculate running balance - EXACT SAME AS ADMIN PANEL
    allActivityItems.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    let runningBalance = 0;
    allActivityItems.forEach((item, index) => {
      runningBalance += item.amount;
      const rounded = Math.round(runningBalance * 100) / 100; // Round to 2 decimal places
      console.log(`[RUNNING_BALANCE] Step ${index + 1}: ${item.description} (${item.amount}) → Running balance: ${rounded}`);
    });

    const finalBalance = Math.round(runningBalance * 100) / 100; // Round to 2 decimal places
    console.log(`[RUNNING_BALANCE] Final balance for user ${userId}: ${finalBalance}`);
    
    return finalBalance.toFixed(2);
  }

  // NEW: Verify and fix user balance if needed
  async verifyAndFixUserBalance(userId: string): Promise<{ 
    previousBalance: string, 
    calculatedBalance: string, 
    wasFixed: boolean 
  }> {
    console.log(`[BALANCE_VERIFY] Starting balance verification for user ${userId}`);
    
    const user = await this.getUser(userId);
    if (!user) {
      throw new Error('User not found');
    }
    
    const previousBalance = user.balance || "0.00";
    const calculatedBalance = await this.calculateUserBalanceFromTransactions(userId);
    
    const wasFixed = previousBalance !== calculatedBalance;
    
    console.log(`[BALANCE_VERIFY] User ${userId} - Current: ${previousBalance}, Calculated: ${calculatedBalance}, Needs fix: ${wasFixed}`);
    
    if (wasFixed) {
      console.log(`[BALANCE_VERIFY] CRITICAL: Fixing balance discrepancy for user ${userId} from ${previousBalance} to ${calculatedBalance}`);
      await this.updateUserBalance(userId, calculatedBalance);
    }
    
    return {
      previousBalance,
      calculatedBalance,
      wasFixed
    };
  }

  // NEW: Safe transaction approval with balance recalculation and logging
  async safeApproveTransaction(transactionId: number, adminUserId: string): Promise<void> {
    console.log(`[SAFE_APPROVAL] Admin ${adminUserId} approving transaction ${transactionId}`);
    
    // Get transaction details
    const allTransactions = await this.getAllTransactions();
    const transaction = allTransactions.find(t => t.id === transactionId);
    
    if (!transaction) {
      throw new Error("Transaction not found");
    }
    
    if (transaction.status !== 'pending') {
      throw new Error("Transaction is not pending");
    }
    
    console.log(`[SAFE_APPROVAL] Approving ${transaction.type} of ${transaction.amount} for user ${transaction.userId}`);
    
    // Update transaction status first
    await this.updateTransactionStatus(transactionId, 'completed');
    
    // AUTO-COMMISSION: Removed deposit-based commission - now based on losses only
    
    // CRITICAL: Always recalculate balance from scratch - NEVER add/subtract to existing balance
    const correctBalance = await this.calculateUserBalanceFromTransactions(transaction.userId);
    await this.updateUserBalance(transaction.userId, correctBalance);
    
    console.log(`[SAFE_APPROVAL] SUCCESS: Transaction ${transactionId} approved, user ${transaction.userId} balance updated to ${correctBalance}`);
  }

  // Draw operations
  async getCurrentDraw(): Promise<Draw | undefined> {
    const today = new Date().toISOString().split('T')[0];
    
    // First try to find today's draw (completed or not)
    const [todayDraw] = await db
      .select()
      .from(draws)
      .where(and(eq(draws.isActive, true), eq(draws.drawDate, today)))
      .orderBy(desc(draws.drawDate))
      .limit(1);
    
    return todayDraw;
  }

  // FIXED: Get unique draw for each region/time slot combination
  async getDrawForNewBets(betRegion?: string, betTimeSlot?: string): Promise<Draw | undefined> {
    const now = new Date();
    const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
    const indiaTime = new Date(utcTime + (5.5 * 60 * 60 * 1000));
    
    const currentHour = indiaTime.getHours();
    const currentMinute = indiaTime.getMinutes();
    const currentTimeInMinutes = currentHour * 60 + currentMinute;
    
    let targetDate = new Date(indiaTime);
    let cutoffPassed = false;
    
    if (betRegion === "Nagaland" && betTimeSlot) {
      // Nagaland-specific cutoff times - after cutoff = bet for next day's same time slot
      switch (betTimeSlot) {
        case "13:00": // 1 PM draw - after 12:50 PM = bet for tomorrow's 1 PM
          cutoffPassed = currentTimeInMinutes >= (12 * 60 + 50); // 12:50 PM
          break;
        case "18:00": // 6 PM draw - after 5:50 PM = bet for tomorrow's 6 PM  
          cutoffPassed = currentTimeInMinutes >= (17 * 60 + 50); // 5:50 PM
          break;
        case "20:00": // 8 PM draw - after 7:50 PM = bet for tomorrow's 8 PM
          cutoffPassed = currentTimeInMinutes >= (19 * 60 + 50); // 7:50 PM
          break;
        default:
          cutoffPassed = currentTimeInMinutes >= (12 * 60 + 50); // Default to 12:50 PM
      }
    } else {
      // Kerala: After 2:50 PM today = bets for tomorrow's draw
      cutoffPassed = currentTimeInMinutes >= (14 * 60 + 50); // 2:50 PM
    }
    
    if (cutoffPassed) {
      targetDate.setDate(targetDate.getDate() + 1);
    }
    
    const targetDateStr = targetDate.toISOString().split('T')[0];
    
    // CRITICAL FIX: Create unique identifier for each region/time slot combination
    const drawIdentifier = `${targetDateStr}-${betRegion || 'Kerala'}-${betTimeSlot || 'default'}`;
    
    console.log(`[BETTING DEBUG] Looking for unique draw: ${drawIdentifier}`);
    
    // Look for existing draws for this specific date
    const existingDraws = await db
      .select()
      .from(draws)
      .where(eq(draws.drawDate, targetDateStr));
    
    console.log(`[BETTING DEBUG] Found ${existingDraws.length} existing draws for ${targetDateStr}`);
    
    // CRITICAL FIX: Find the ACTIVE draw for the target date
    let targetDraw: Draw | undefined;
    
    if (existingDraws.length === 0) {
      // No draws exist for this date - create the first one
      console.log(`[BETTING DEBUG] Creating first draw for ${targetDateStr}`);
      targetDraw = await this.createDraw({
        drawDate: targetDateStr,
        drawTime: new Date(targetDate.setHours(15, 0, 0, 0)),
        isActive: true,
        isCompleted: false
      });
    } else {
      // FIXED: Find the ACTIVE draw for this date (there should only be one active draw at a time)
      targetDraw = existingDraws.find(draw => draw.isActive);
      
      if (!targetDraw) {
        // No active draw found - use the first one or create new
        console.log(`[BETTING DEBUG] No active draw found for ${targetDateStr}, using first available`);
        targetDraw = existingDraws[0];
        
        // Make sure this draw is active
        await db.update(draws).set({ isActive: true }).where(eq(draws.id, targetDraw.id));
        targetDraw.isActive = true;
      }
      
      console.log(`[BETTING DEBUG] Using draw ${targetDraw.id} (active: ${targetDraw.isActive}) for ${drawIdentifier}`);
    }
    
    return targetDraw;
  }

  async createDraw(drawData: InsertDraw): Promise<Draw> {
    // Set previous draws to inactive
    await db.update(draws).set({ isActive: false }).where(eq(draws.isActive, true));
    
    const [draw] = await db.insert(draws).values(drawData).returning();
    return draw;
  }

  async updateDrawNumbers(drawId: number, keralaNumber: string, nagalandNumber: string): Promise<void> {
    await db
      .update(draws)
      .set({ keralaNumber, nagalandNumber, isCompleted: true })
      .where(eq(draws.id, drawId));
  }

  async updateDrawNumbersMulti(drawId: number, keralaNumber: string, nagaland1PM: string, nagaland4PM: string, nagaland8PM: string): Promise<void> {
    await db
      .update(draws)
      .set({ 
        keralaNumber, 
        nagaland1PM, 
        nagaland4PM, 
        nagaland8PM,
        isCompleted: true 
      })
      .where(eq(draws.id, drawId));
    
    // Automatically process all bets for this draw
    console.log(`Auto-processing all bets for draw ${drawId} with numbers: Kerala=${keralaNumber}, Nagaland1PM=${nagaland1PM}, Nagaland4PM=${nagaland4PM}, Nagaland8PM=${nagaland8PM}`);
    await this.updateBetResultsMulti(drawId, keralaNumber, nagaland1PM, nagaland4PM, nagaland8PM);
  }

  async updateDrawNumber(drawId: number, drawType: string, number: string | null): Promise<void> {
    const updateData: any = {};
    
    switch (drawType) {
      case 'kerala':
        updateData.keralaNumber = number;
        break;
      case 'nagaland1pm':
        updateData.nagaland1PM = number;
        break;
      case 'nagaland6pm':
        updateData.nagaland6PM = number;
        break;
      case 'nagaland8pm':
        updateData.nagaland8PM = number;
        break;
      default:
        throw new Error(`Invalid draw type: ${drawType}`);
    }
    
    // Update the draw with the new number
    await db
      .update(draws)
      .set(updateData)
      .where(eq(draws.id, drawId));
    
    // Check if draw should be marked as completed after this update
    await this.checkAndMarkDrawCompleted(drawId);
    
    // Only process bets if setting a number (not clearing)
    if (number) {
      console.log(`Auto-processing bets for ${drawType} draw ${drawId} with winning number ${number}`);
      await this.updateBetResultsSingle(drawId, drawType, number);
    }
  }

  // Check if draw should be marked as completed
  async checkAndMarkDrawCompleted(drawId: number): Promise<void> {
    const [draw] = await db.select().from(draws).where(eq(draws.id, drawId));
    if (!draw) return;

    // Check if any required numbers are set - mark as completed if admin has set at least one result
    const hasAnyResult = draw.keralaNumber || 
                        draw.nagaland1PM || 
                        draw.nagaland6PM || 
                        draw.nagaland8PM;

    // More flexible completion logic - mark as completed if results are being set
    if (hasAnyResult && !draw.isCompleted) {
      // Only mark as completed if it looks like admin is done setting results
      // (has results for multiple regions or time slots)
      const resultCount = [draw.keralaNumber, draw.nagaland1PM, draw.nagaland6PM, draw.nagaland8PM]
        .filter(n => n && n !== "---" && n.trim() !== "").length;
      
      if (resultCount >= 2) {
        console.log(`Multiple results set for draw ${drawId} (${resultCount} results), marking as completed`);
        await db
          .update(draws)
          .set({ isCompleted: true })
          .where(eq(draws.id, drawId));
      }
    }
  }

  // Reset bet results to unprocessed state (admin feature for clearing results)
  async resetBetResults(drawId: number, drawType: string) {
    const timeSlotMap = {
      kerala: '15:00',
      nagaland1pm: '13:00',
      nagaland6pm: '18:00', 
      nagaland8pm: '20:00'
    };

    const timeSlot = timeSlotMap[drawType as keyof typeof timeSlotMap];
    if (!timeSlot) {
      throw new Error(`Invalid draw type: ${drawType}`);
    }

    // Reset bets for this specific draw and time slot to unprocessed state
    await db.update(bets)
      .set({
        isWinner: null,
        actualWin: '0.00'
      })
      .where(and(
        eq(bets.drawId, drawId),
        eq(bets.betTimeSlot, timeSlot)
      ));

    console.log(`Reset bet results for draw ${drawId}, time slot ${timeSlot}`);
  }

  async updateDrawTime(drawId: number, drawTime: Date): Promise<void> {
    await db
      .update(draws)
      .set({ drawTime })
      .where(eq(draws.id, drawId));
  }

  async getDrawById(id: number): Promise<Draw | undefined> {
    const [draw] = await db.select().from(draws).where(eq(draws.id, id));
    return draw;
  }

  async getDrawByDate(date: Date): Promise<Draw | undefined> {
    const dateStr = date.toISOString().split('T')[0];
    const [draw] = await db
      .select()
      .from(draws)
      .where(eq(draws.drawDate, dateStr))
      .limit(1);
    return draw;
  }
  
  async getDrawByDateString(dateStr: string): Promise<Draw | undefined> {
    const [draw] = await db
      .select()
      .from(draws)
      .where(eq(draws.drawDate, dateStr))
      .limit(1);
    return draw;
  }

  // Bet operations
  async createBet(userId: string, betData: InsertBet & { potentialWin: string }): Promise<Bet> {
    console.log(`[STORAGE] createBet called with userId: ${userId}, betData:`, betData);
    
    const insertData = {
      ...betData,
      userId,
    };
    
    console.log(`[STORAGE] Final insert data:`, insertData);
    
    const [bet] = await db.insert(bets).values(insertData).returning();
    return bet;
  }

  async getUserBets(userId: string, limit?: number): Promise<any[]> {
    const query = db
      .select({
        id: bets.id,
        userId: bets.userId,
        drawId: bets.drawId,
        betNumber: bets.betNumber,
        betType: bets.betType,
        betRegion: bets.betRegion,
        betTimeSlot: bets.betTimeSlot,
        amount: bets.amount,
        potentialWin: bets.potentialWin,
        isWinner: bets.isWinner, // Keep as isWinner for frontend compatibility
        actualWin: bets.actualWin,
        createdAt: bets.createdAt,
        drawDate: draws.drawDate,
        drawCompleted: draws.isCompleted,
      })
      .from(bets)
      .innerJoin(draws, eq(bets.drawId, draws.id))
      .where(eq(bets.userId, userId))
      .orderBy(desc(bets.createdAt));

    // Only apply limit if specified
    if (limit) {
      return await query.limit(limit);
    }
    
    return await query;
  }

  async getActiveBets(userId: string): Promise<any[]> {
    const today = new Date().toISOString().split('T')[0];
    
    return await db
      .select({
        id: bets.id,
        userId: bets.userId,
        drawId: bets.drawId,
        betNumber: bets.betNumber,
        betType: bets.betType,
        betRegion: bets.betRegion,
        betTimeSlot: bets.betTimeSlot,
        amount: bets.amount,
        potentialWin: bets.potentialWin,
        isWon: bets.isWinner, // Map isWinner to isWon for frontend compatibility
        actualWin: bets.actualWin,
        createdAt: bets.createdAt,
        drawDate: draws.drawDate,
        drawCompleted: draws.isCompleted,
      })
      .from(bets)
      .innerJoin(draws, eq(bets.drawId, draws.id))
      .where(
        and(
          eq(bets.userId, userId),
          eq(draws.isActive, true),
          or(
            // Future draws that haven't started
            eq(draws.isCompleted, false),
            // Today's bets that haven't been processed yet (isWinner is still null)
            // BUT exclude refunded bets (where actualWin equals original amount)
            and(
              sql`DATE(${draws.drawDate}) = ${today}`,
              isNull(bets.isWinner),
              sql`${bets.actualWin} != ${bets.amount}` // Exclude refunded bets
            )
          )
        )
      )
      .orderBy(desc(bets.createdAt));
  }

  // Helper function to check sequence match
  private isSequenceMatch(betNumber: string, winningNumber: string): boolean {
    // OC Sequence with serial positional matching using wildcards (x)
    // Examples: bet=1x3, winning=153 -> positions 1,3 match exactly (1=1, 3=3) = true
    //          bet=x23, winning=523 -> positions 2,3 match exactly (2=2, 3=3) = true
    //          bet=x23, winning=153 -> positions 2,3 don't match (2≠5, 3=3) = false
    //          bet=12x, winning=123 -> positions 1,2 match exactly (1=1, 2=2) = true
    
    if (!betNumber || !winningNumber || betNumber.length !== 3 || winningNumber.length !== 3) {
      return false;
    }
    
    // Full exact match always wins
    if (betNumber === winningNumber) {
      return true;
    }
    
    // Check if bet number contains wildcards (x) - this is the new position-specific betting
    if (betNumber.includes('x')) {
      // Serial positional matching: each non-x digit must match exactly in its position
      for (let i = 0; i < 3; i++) {
        if (betNumber[i] !== 'x' && betNumber[i] !== winningNumber[i]) {
          return false; // Position doesn't match exactly
        }
      }
      return true; // All non-wildcard positions match exactly in sequence
    }
    
    // For regular numbers without wildcards (legacy behavior), check if at least 2 digits match in position
    let positionMatches = 0;
    for (let i = 0; i < 3; i++) {
      if (betNumber[i] === winningNumber[i]) {
        positionMatches++;
      }
    }
    
    // Win if at least 2 digits match in their exact positions
    return positionMatches >= 2;
  }

  async updateBetResults(drawId: number, keralaNumber?: string, nagalandNumber?: string): Promise<void> {
    // Get all bets for this draw that haven't been processed yet (isWinner is NULL)
    const drawBets = await db.select().from(bets).where(
      and(eq(bets.drawId, drawId), isNull(bets.isWinner))
    );
    
    console.log(`Processing ${drawBets.length} unprocessed bets for draw ${drawId}`);
    
    for (const bet of drawBets) {
      let isWinner = false;
      let actualWin = "0.00";
      
      // Determine which winning number to compare against based on bet region
      let winningNumber = "";
      if (bet.betRegion === "Kerala") {
        winningNumber = keralaNumber || "";
      } else if (bet.betRegion === "Nagaland") {
        winningNumber = nagalandNumber || "";
      } else {
        // For legacy bets without region, default to Kerala
        winningNumber = keralaNumber || "";
      }
      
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
        if (bet.betNumber.slice(-1) === winningNumber.slice(-1)) {
          isWinner = true;
          actualWin = bet.potentialWin;
        }
      } else if (bet.betType === "sequence") {
        // Check if at least 2 consecutive digits from bet match winning number in same order
        if (this.isSequenceMatch(bet.betNumber, winningNumber)) {
          isWinner = true;
          actualWin = bet.potentialWin;
        }
      }
      
      // Update bet result - this will prevent duplicate processing
      await db
        .update(bets)
        .set({ isWinner, actualWin })
        .where(eq(bets.id, bet.id));
      
      // If winner, update user balance and create transaction
      if (isWinner) {
        console.log(`Processing win for bet #${bet.id}: ${bet.betType} ${bet.betNumber} won ₹${actualWin}`);
        const user = await this.getUser(bet.userId);
        if (user) {
          const newBalance = (parseFloat(user.balance || "0") + parseFloat(actualWin)).toFixed(2);
          await this.updateUserBalance(bet.userId, newBalance);
          
          await this.createTransaction(bet.userId, {
            type: "win",
            amount: actualWin,
            status: "completed",
            description: `Win from bet #${bet.id} - ${bet.betType} ${bet.betNumber}`,
          });
        }
      } else {
        // Process referral commission for losing bet (20% of bet amount)
        const lossAmount = parseFloat(bet.amount);
        await this.autoProcessLossReferralCommission(bet.userId, lossAmount, bet.id);
      }
    }
  }

  async updateBetResultsMulti(drawId: number, keralaNumber?: string, nagaland1PM?: string, nagaland4PM?: string, nagaland8PM?: string): Promise<void> {
    // Get all bets for this draw that haven't been processed yet (isWinner is NULL)
    const drawBets = await db.select().from(bets).where(
      and(eq(bets.drawId, drawId), isNull(bets.isWinner))
    );
    
    console.log(`Processing ${drawBets.length} unprocessed bets for draw ${drawId}`);
    
    for (const bet of drawBets) {
      let isWinner = false;
      let actualWin = "0.00";
      
      // Determine which winning number to compare against based on bet region and time slot
      let winningNumber = "";
      if (bet.betRegion === "Kerala") {
        winningNumber = keralaNumber || "";
      } else if (bet.betRegion === "Nagaland") {
        // For Nagaland, check the time slot
        if (bet.betTimeSlot === "13:00") {
          winningNumber = nagaland1PM || "";
        } else if (bet.betTimeSlot === "18:00") {
          winningNumber = nagaland6PM || "";
        } else if (bet.betTimeSlot === "20:00") {
          winningNumber = nagaland8PM || "";
        } else {
          // For legacy bets without time slots, use 1PM draw by default
          winningNumber = nagaland1PM || "";
        }
      } else {
        // For legacy bets without region, default to Kerala
        winningNumber = keralaNumber || "";
      }
      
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
        if (bet.betNumber.slice(-1) === winningNumber.slice(-1)) {
          isWinner = true;
          actualWin = bet.potentialWin;
        }
      } else if (bet.betType === "sequence") {
        // Check if at least 2 consecutive digits from bet match winning number in same order
        if (this.isSequenceMatch(bet.betNumber, winningNumber)) {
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
        console.log(`Processing win for bet #${bet.id}: ${bet.betType} ${bet.betNumber} won ₹${actualWin} (${bet.betRegion} ${bet.betTimeSlot || ''})`);
        const user = await this.getUser(bet.userId);
        if (user) {
          const newBalance = (parseFloat(user.balance || "0") + parseFloat(actualWin)).toFixed(2);
          await this.updateUserBalance(bet.userId, newBalance);
          
          await this.createTransaction(bet.userId, {
            type: "win",
            amount: actualWin,
            status: "completed",
            description: `Win from bet #${bet.id} - ${bet.betType} ${bet.betNumber} (${bet.betRegion} ${bet.betTimeSlot || ''})`,
          });
        }
      } else {
        // Process referral commission for losing bet (20% of bet amount)
        const lossAmount = parseFloat(bet.amount);
        await this.autoProcessLossReferralCommission(bet.userId, lossAmount, bet.id);
      }
    }
  }

  async updateBetResultsSingle(drawId: number, drawType: string, number: string): Promise<void> {
    // Get the draw information to check the date and validate timing
    const [draw] = await db.select().from(draws).where(eq(draws.id, drawId));
    if (!draw) {
      throw new Error(`Draw with ID ${drawId} not found`);
    }

    // Check if the draw time has actually passed before processing results
    const now = new Date();
    const drawDate = new Date(draw.drawDate);
    
    // Determine the draw time based on drawType
    let drawHour = 13; // Default to 1 PM
    if (drawType === 'kerala') {
      drawHour = 15; // 3 PM for Kerala
    } else if (drawType === 'nagaland1pm') {
      drawHour = 13; // 1 PM
    } else if (drawType === 'nagaland6pm') {
      drawHour = 18; // 6 PM
    } else if (drawType === 'nagaland8pm') {
      drawHour = 20; // 8 PM
    }
    
    // Set the exact draw datetime (draw date + specific hour in India timezone)
    const drawDateTime = new Date(drawDate);
    drawDateTime.setHours(drawHour, 0, 0, 0);
    
    // Convert to India time (UTC+5:30) for comparison
    const indiaTime = new Date(now.getTime() + (5.5 * 60 * 60 * 1000));
    const drawDateTimeIndia = new Date(drawDateTime.getTime() + (5.5 * 60 * 60 * 1000));
    
    // **SIMPLIFIED PROCESSING LOGIC** - When admin sets a result, process it immediately
    // This ensures ALL users see results instantly when admin sets winning numbers
    const hasManualResult = number && number !== "---" && number.trim() !== "";
    
    if (!hasManualResult) {
      console.log(`Skipping bet processing for ${drawType} on ${draw.drawDate} - no winning number set yet`);
      return; // Only process when admin actually sets a winning number
    }

    const processingReason = hasManualResult ? "manual result set" : 
                         isHistoricalDraw ? "historical draw" : 
                         "draw time has passed";
    console.log(`Processing bet results for ${drawType} on ${draw.drawDate} - ${processingReason}`);

    // Get all unprocessed bets for this draw that match the specific draw type
    let drawBets = [];
    
    if (drawType === 'kerala') {
      drawBets = await db.select().from(bets).where(
        and(
          eq(bets.drawId, drawId),
          eq(bets.betRegion, 'Kerala'),
          isNull(bets.isWinner)
        )
      );
    } else if (drawType === 'nagaland1pm') {
      drawBets = await db.select().from(bets).where(
        and(
          eq(bets.drawId, drawId),
          eq(bets.betRegion, 'Nagaland'),
          eq(bets.betTimeSlot, '13:00'),
          isNull(bets.isWinner)
        )
      );
    } else if (drawType === 'nagaland6pm') {
      drawBets = await db.select().from(bets).where(
        and(
          eq(bets.drawId, drawId),
          eq(bets.betRegion, 'Nagaland'),
          eq(bets.betTimeSlot, '18:00'),
          isNull(bets.isWinner)
        )
      );
    } else if (drawType === 'nagaland8pm') {
      drawBets = await db.select().from(bets).where(
        and(
          eq(bets.drawId, drawId),
          eq(bets.betRegion, 'Nagaland'),
          eq(bets.betTimeSlot, '20:00'),
          isNull(bets.isWinner)
        )
      );
    }
    
    console.log(`Processing ${drawBets.length} unprocessed ${drawType} bets for draw ${drawId}`);
    
    for (const bet of drawBets) {
      let isWinner = false;
      let actualWin = "0.00";
      
      if (bet.betType === "exact" && bet.betNumber === number) {
        isWinner = true;
        actualWin = bet.potentialWin;
      } else if (bet.betType === "box") {
        const betDigits = bet.betNumber.split("").sort().join("");
        const winDigits = number.split("").sort().join("");
        if (betDigits === winDigits) {
          isWinner = true;
          actualWin = bet.potentialWin;
        }
      } else if (bet.betType === "lastDigit") {
        if (bet.betNumber.slice(-1) === number.slice(-1)) {
          isWinner = true;
          actualWin = bet.potentialWin;
        }
      } else if (bet.betType === "sequence") {
        // Check if at least 2 consecutive digits from bet match winning number in same order
        if (this.isSequenceMatch(bet.betNumber, number)) {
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
        console.log(`Processing win for bet #${bet.id}: ${bet.betType} ${bet.betNumber} won ₹${actualWin} (${drawType})`);
        const user = await this.getUser(bet.userId);
        if (user) {
          const newBalance = (parseFloat(user.balance || "0") + parseFloat(actualWin)).toFixed(2);
          await this.updateUserBalance(bet.userId, newBalance);
          
          await this.createTransaction(bet.userId, {
            type: "win",
            amount: actualWin,
            status: "completed",
            description: `Win from bet #${bet.id} - ${bet.betType} ${bet.betNumber} (${drawType})`,
          });
        }
      } else {
        // Process referral commission for losing bet (20% of bet amount)
        const lossAmount = parseFloat(bet.amount);
        await this.autoProcessLossReferralCommission(bet.userId, lossAmount, bet.id);
      }
    }
  }

  // Auto-process all pending bets on completed draws (cleanup function)
  async processAllPendingBets(): Promise<void> {
    console.log("Starting auto-processing of all pending bets on completed draws...");
    
    // Get all completed draws that have pending bets - FIXED: Use proper column names
    const completedDrawsWithPendingBets = await db
      .select({
        drawId: draws.id,
        drawDate: draws.drawDate,
        keralaNumber: draws.keralaNumber,
        nagaland1PM: draws.nagaland1PM,
        nagaland6PM: draws.nagaland6PM,
        nagaland8PM: draws.nagaland8PM,
      })
      .from(draws)
      .innerJoin(bets, eq(draws.id, bets.drawId))
      .where(
        and(
          eq(draws.isCompleted, true),
          sql`${bets.isWinner} IS NULL`
        )
      )
      .groupBy(draws.id, draws.drawDate, draws.keralaNumber, draws.nagaland1PM, draws.nagaland6PM, draws.nagaland8PM);

    console.log(`Found ${completedDrawsWithPendingBets.length} completed draws with pending bets`);

    for (const draw of completedDrawsWithPendingBets) {
      console.log(`Processing pending bets for draw ${draw.drawId} (${draw.drawDate})`);
      
      // Process each draw type that has a winning number
      if (draw.keralaNumber) {
        console.log(`  - Processing Kerala bets with winning number ${draw.keralaNumber}`);
        await this.updateBetResultsSingle(draw.drawId, 'kerala', draw.keralaNumber);
      }
      
      if (draw.nagaland1PM) {
        console.log(`  - Processing Nagaland 1PM bets with winning number ${draw.nagaland1PM}`);
        await this.updateBetResultsSingle(draw.drawId, 'nagaland1pm', draw.nagaland1PM);
      }
      
      if (draw.nagaland6PM) {
        console.log(`  - Processing Nagaland 6PM bets with winning number ${draw.nagaland6PM}`);
        await this.updateBetResultsSingle(draw.drawId, 'nagaland6pm', draw.nagaland6PM);
      }
      
      if (draw.nagaland8PM) {
        console.log(`  - Processing Nagaland 8PM bets with winning number ${draw.nagaland8PM}`);
        await this.updateBetResultsSingle(draw.drawId, 'nagaland8pm', draw.nagaland8PM);
      }
    }
    
    console.log("Completed auto-processing of all pending bets");
  }

  async getBetsByDraw(drawId: number): Promise<Bet[]> {
    return await db.select().from(bets).where(eq(bets.drawId, drawId));
  }

  async getBetsByDrawId(drawId: number): Promise<Bet[]> {
    return await db.select().from(bets).where(eq(bets.drawId, drawId));
  }

  async getMostRecentDrawWithResults(): Promise<Draw | undefined> {
    const [draw] = await db
      .select()
      .from(draws)
      .where(and(
        isNotNull(draws.keralaNumber),
        isNotNull(draws.nagalandNumber)
      ))
      .orderBy(desc(draws.drawDate))
      .limit(1);
    return draw;
  }

  // Transaction operations
  async createTransaction(userId: string, transactionData: InsertTransaction): Promise<Transaction> {
    const [transaction] = await db.insert(transactions).values({
      ...transactionData,
      userId,
    }).returning();
    return transaction;
  }

  async getTransactionById(transactionId: number): Promise<Transaction | undefined> {
    const [transaction] = await db
      .select()
      .from(transactions)
      .where(eq(transactions.id, transactionId));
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

  async getUserDeposits(userId: string, limit = 15): Promise<Transaction[]> {
    return await db
      .select()
      .from(transactions)
      .where(and(
        eq(transactions.userId, userId),
        eq(transactions.type, 'deposit')
      ))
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
        or(isNotNull(draws.keralaNumber), isNotNull(draws.maharashtraNumber)),
        eq(draws.isCompleted, true)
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

  async getDrawByDateString(dateString: string): Promise<Draw | undefined> {
    // Get all draws with actual results for this date
    const drawsWithResults = await db
      .select()
      .from(draws)
      .where(
        and(
          eq(draws.drawDate, dateString),
          or(
            isNotNull(draws.keralaNumber),
            isNotNull(draws.nagaland1PM),
            isNotNull(draws.nagaland6PM),
            isNotNull(draws.nagaland8PM)
          )
        )
      );
    
    if (drawsWithResults.length > 0) {
      // If multiple draws with results, prioritize the one with the MOST complete data
      const sortedDraws = drawsWithResults.sort((a, b) => {
        const aCount = [a.keralaNumber, a.nagaland1PM, a.nagaland6PM, a.nagaland8PM].filter(Boolean).length;
        const bCount = [b.keralaNumber, b.nagaland1PM, b.nagaland6PM, b.nagaland8PM].filter(Boolean).length;
        return bCount - aCount; // Most complete first
      });
      console.log(`[DRAW_SEARCH] Found ${drawsWithResults.length} draws for ${dateString}, selected Draw #${sortedDraws[0].id} with ${[sortedDraws[0].keralaNumber, sortedDraws[0].nagaland1PM, sortedDraws[0].nagaland6PM, sortedDraws[0].nagaland8PM].filter(Boolean).length} results`);
      return sortedDraws[0];
    }
    
    // Fallback to any draw for that date
    const [draw] = await db
      .select()
      .from(draws)
      .where(eq(draws.drawDate, dateString))
      .limit(1);
    return draw;
  }

  // Payment methods operations
  async getActivePaymentMethods(): Promise<PaymentMethod[]> {
    const activePaymentMethods = await db
      .select()
      .from(paymentMethods)
      .where(eq(paymentMethods.isActive, true))
      .orderBy(paymentMethods.type, paymentMethods.name);
    
    return activePaymentMethods;
  }

  async createPaymentMethod(paymentMethod: InsertPaymentMethod): Promise<PaymentMethod> {
    const [newPaymentMethod] = await db
      .insert(paymentMethods)
      .values(paymentMethod)
      .returning();
    
    return newPaymentMethod;
  }

  async updatePaymentMethod(id: number, paymentMethod: Partial<InsertPaymentMethod>): Promise<PaymentMethod> {
    const [updatedPaymentMethod] = await db
      .update(paymentMethods)
      .set({ ...paymentMethod, updatedAt: new Date() })
      .where(eq(paymentMethods.id, id))
      .returning();
    
    return updatedPaymentMethod;
  }

  async deletePaymentMethod(id: number): Promise<void> {
    await db
      .update(paymentMethods)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(paymentMethods.id, id));
  }

  async getAllTransactions(): Promise<Transaction[]> {
    return await db
      .select()
      .from(transactions)
      .orderBy(desc(transactions.createdAt));
  }



  async updateTransactionStatus(transactionId: number, status: string): Promise<void> {
    console.log(`[STORAGE_DEBUG] updateTransactionStatus called with ID: ${transactionId}, status: ${status}`);
    
    // CRITICAL: Get the original transaction before updating status
    const originalTransaction = await this.getTransactionById(transactionId);
    console.log(`[STORAGE_DEBUG] Original transaction:`, originalTransaction);
    
    // Update the transaction status
    await db
      .update(transactions)
      .set({ status })
      .where(eq(transactions.id, transactionId));
    console.log(`[STORAGE_DEBUG] Transaction ${transactionId} status updated to: ${status}`);
    
    // AUTOMATED REFUND SYSTEM: Handle withdrawal rejections
    console.log(`[STORAGE_DEBUG] Checking refund conditions: status=${status}, type=${originalTransaction?.type}`);
    if (status === 'rejected' && originalTransaction && originalTransaction.type === 'withdrawal') {
      const refundAmount = Math.abs(parseFloat(originalTransaction.amount));
      console.log(`[AUTOMATED_REFUND] ✅ PROCESSING AUTOMATIC REFUND for rejected withdrawal #${transactionId} - ₹${refundAmount}`);
      
      try {
        // Create refund transaction
        const refund = await this.createTransaction(originalTransaction.userId, {
          type: 'refund',
          amount: refundAmount.toString(),
          status: 'completed',
          description: `Automated refund for rejected withdrawal #${transactionId}`
        });
        console.log(`[AUTOMATED_REFUND] Refund transaction created:`, refund);
        
        // Restore user balance
        const user = await this.getUser(originalTransaction.userId);
        const currentBalance = parseFloat(user?.balance || "0");
        const newBalance = (currentBalance + refundAmount).toFixed(2);
        
        await this.updateUserBalance(originalTransaction.userId, newBalance);
        console.log(`[AUTOMATED_REFUND] ✅ SUCCESS - User ${originalTransaction.userId} refunded ₹${refundAmount}, balance: ${currentBalance} + ${refundAmount} = ${newBalance}`);
      } catch (refundError) {
        console.error(`[AUTOMATED_REFUND] ❌ FAILED:`, refundError);
      }
    } else {
      console.log(`[STORAGE_DEBUG] No refund needed - conditions not met`);
    }
  }

  async updateTransactionUtr(transactionId: number, utrNumber: string): Promise<void> {
    await db
      .update(transactions)
      .set({ 
        utrNumber: utrNumber,
        updatedAt: new Date()
      })
      .where(eq(transactions.id, transactionId));
  }

  async updateTransactionDescription(transactionId: number, description: string): Promise<void> {
    await db
      .update(transactions)
      .set({ 
        description: description,
        updatedAt: new Date()
      })
      .where(eq(transactions.id, transactionId));
  }

  async getHistoricalDraws(): Promise<any[]> {
    // Get all unique draws (latest draw per date) regardless of completion status
    // This ensures we show all dates, even those without results
    const historicalDraws = await db
      .select()
      .from(draws)
      .where(
        sql`id IN (
          SELECT MAX(id) 
          FROM draws 
          GROUP BY draw_date
        )`
      )
      .orderBy(desc(draws.drawDate))
      .limit(30); // Show last 30 days

    // For each draw, calculate statistics
    const drawsWithStats = await Promise.all(
      historicalDraws.map(async (draw) => {
        // Get all bets for this draw
        const drawBets = await db
          .select()
          .from(bets)
          .where(eq(bets.drawId, draw.id));

        // Calculate statistics
        const totalBets = drawBets.length;
        const totalBetAmount = drawBets.reduce((sum, bet) => sum + parseFloat(bet.amount), 0);
        const winners = drawBets.filter(bet => bet.isWinner);
        const totalWinners = winners.length;
        const totalPayout = winners.reduce((sum, bet) => sum + parseFloat(bet.actualWin || "0"), 0);

        // Calculate bet type breakdowns
        const exactBets = drawBets.filter(bet => bet.betType === 'exact');
        const boxBets = drawBets.filter(bet => bet.betType === 'box');
        const digitBets = drawBets.filter(bet => bet.betType === 'digit');

        const exactPayout = exactBets.filter(bet => bet.isWinner).reduce((sum, bet) => sum + parseFloat(bet.actualWin || "0"), 0);
        const boxPayout = boxBets.filter(bet => bet.isWinner).reduce((sum, bet) => sum + parseFloat(bet.actualWin || "0"), 0);
        const digitPayout = digitBets.filter(bet => bet.isWinner).reduce((sum, bet) => sum + parseFloat(bet.actualWin || "0"), 0);

        // Debug logging removed - issue was field name casing mismatch

        return {
          ...draw,
          totalBets,
          totalBetAmount: totalBetAmount.toFixed(2),
          totalWinners,
          totalPayout: totalPayout.toFixed(2),
          exactBets: exactBets.length,
          boxBets: boxBets.length,
          digitBets: digitBets.length,
          exactPayout: exactPayout.toFixed(2),
          boxPayout: boxPayout.toFixed(2),
          digitPayout: digitPayout.toFixed(2),
        };
      })
    );

    return drawsWithStats;
  }

  // Payment Methods operations
  async getPaymentMethods(): Promise<PaymentMethod[]> {
    // First reset daily deposits if new day
    await this.resetDailyDepositsIfNewDay();
    
    const methods = await db.select().from(paymentMethods).where(eq(paymentMethods.isActive, true));
    return methods;
  }

  async createPaymentMethod(paymentMethodData: InsertPaymentMethod): Promise<PaymentMethod> {
    const [paymentMethod] = await db
      .insert(paymentMethods)
      .values(paymentMethodData)
      .returning();
    return paymentMethod;
  }

  async updatePaymentMethod(id: number, paymentMethodData: Partial<InsertPaymentMethod>): Promise<PaymentMethod> {
    const [updatedMethod] = await db
      .update(paymentMethods)
      .set({ ...paymentMethodData, updatedAt: new Date() })
      .where(eq(paymentMethods.id, id))
      .returning();
    return updatedMethod;
  }

  async deletePaymentMethod(id: number): Promise<void> {
    await db
      .update(paymentMethods)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(paymentMethods.id, id));
  }

  // Update daily deposit amount for payment methods
  async updatePaymentMethodDailyDeposit(id: number, amount: string): Promise<void> {
    const today = new Date().toISOString().split('T')[0];
    
    // Get current payment method
    const [currentMethod] = await db
      .select()
      .from(paymentMethods)
      .where(eq(paymentMethods.id, id));
    
    if (!currentMethod) {
      throw new Error('Payment method not found');
    }
    
    // Check if it's a new day - reset if needed
    const isNewDay = currentMethod.dailyDepositDate !== today;
    const newDailyAmount = isNewDay ? 
      parseFloat(amount) : 
      parseFloat(currentMethod.dailyDepositAmount || '0') + parseFloat(amount);
    
    await db
      .update(paymentMethods)
      .set({
        dailyDepositAmount: newDailyAmount.toFixed(2),
        dailyDepositDate: today,
        updatedAt: new Date()
      })
      .where(eq(paymentMethods.id, id));
  }

  // Get active payment method (for rotation logic)
  async getActivePaymentMethod(type: 'bank' | 'upi'): Promise<PaymentMethod | null> {
    // First, reset daily amounts for new day
    await this.resetDailyDepositsIfNewDay();
    
    // Get all active methods of this type, sorted by daily deposit amount
    const methods = await db
      .select()
      .from(paymentMethods)
      .where(
        and(
          eq(paymentMethods.type, type),
          eq(paymentMethods.isActive, true),
          or(eq(paymentMethods.isFrozen, false), eq(paymentMethods.isFrozen, sql`NULL`))
        )
      )
      .orderBy(paymentMethods.dailyDepositAmount);
    
    // Find first method under daily limit
    const dailyLimit = 10000;
    for (const method of methods) {
      const todayDeposits = parseFloat(method.dailyDepositAmount || '0');
      if (todayDeposits < dailyLimit) {
        return method;
      }
    }
    
    return null; // All methods at limit
  }

  // Reset daily deposits if new day
  private async resetDailyDepositsIfNewDay(): Promise<void> {
    const today = new Date().toISOString().split('T')[0];
    
    await db
      .update(paymentMethods)
      .set({
        dailyDepositAmount: '0.00',
        dailyDepositDate: today,
        updatedAt: new Date()
      })
      .where(
        or(
          eq(paymentMethods.dailyDepositDate, sql`NULL`),
          ne(paymentMethods.dailyDepositDate, today)
        )
      );
  }

  // System Settings operations
  async getSystemSetting(key: string): Promise<string | null> {
    const [setting] = await db
      .select()
      .from(systemSettings)
      .where(eq(systemSettings.key, key));
    return setting?.value || null;
  }

  async setSystemSetting(key: string, value: string, description?: string): Promise<void> {
    await db
      .insert(systemSettings)
      .values({ key, value, description })
      .onConflictDoUpdate({
        target: systemSettings.key,
        set: { value, description, updatedAt: new Date() }
      });
  }

  // Admin wallet management with proper string user ID
  async updateUserBalanceAdmin(userId: string, amount: string, type: 'add' | 'subtract', description: string): Promise<void> {
    await db.transaction(async (tx) => {
      // Get current balance
      const [user] = await tx.select().from(users).where(eq(users.id, userId));
      if (!user) {
        throw new Error('User not found');
      }

      const currentBalance = parseFloat(user.balance || '0');
      const changeAmount = parseFloat(amount);
      const newBalance = type === 'add' ? 
        currentBalance + changeAmount : 
        currentBalance - changeAmount;

      if (newBalance < 0) {
        throw new Error('Insufficient balance for subtraction');
      }

      // Update user balance
      await tx
        .update(users)
        .set({ balance: newBalance.toFixed(2), updatedAt: new Date() })
        .where(eq(users.id, userId));

      // Create transaction record
      await tx.insert(transactions).values({
        userId,
        type: type === 'add' ? 'admin_credit' : 'admin_debit',
        amount: changeAmount.toFixed(2),
        status: 'completed',
        description: description || `Admin ${type === 'add' ? 'credit' : 'debit'}: ₹${amount}`,
        method: 'admin_adjustment'
      });
    });
  }

  // Referral system implementations
  async generateReferralCode(userId: string): Promise<string> {
    // Generate unique 8-character code
    const generateCode = (): string => {
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      let code = '';
      for (let i = 0; i < 8; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      return code;
    };

    let attempts = 0;
    while (attempts < 10) {
      const code = generateCode();
      
      // Check if code already exists
      const existingUser = await this.getUserByReferralCode(code);
      if (!existingUser) {
        // Update user with referral code
        await db
          .update(users)
          .set({ referralCode: code, updatedAt: new Date() })
          .where(eq(users.id, userId));
        return code;
      }
      attempts++;
    }
    
    throw new Error('Failed to generate unique referral code');
  }

  async getUserByReferralCode(referralCode: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.referralCode, referralCode));
    return user;
  }

  async applyReferralCode(userId: string, referralCode: string): Promise<boolean> {
    // Check if user already has a referrer
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    if (!user || user.referredBy) {
      return false; // User doesn't exist or already has a referrer
    }

    // Find the referrer
    const referrer = await this.getUserByReferralCode(referralCode);
    if (!referrer || referrer.id === userId) {
      return false; // Referral code not found or user trying to refer themselves
    }

    await db.transaction(async (tx) => {
      // Update the referred user
      await tx
        .update(users)
        .set({ referredBy: referrer.id, updatedAt: new Date() })
        .where(eq(users.id, userId));

      // Update referrer's total referrals
      await tx
        .update(users)
        .set({ 
          totalReferrals: sql`total_referrals + 1`,
          updatedAt: new Date()
        })
        .where(eq(users.id, referrer.id));
    });

    return true;
  }

  async incrementReferrerStats(referrerId: string): Promise<void> {
    // Safely increment referrer's total referrals count
    await db
      .update(users)
      .set({ 
        totalReferrals: sql`total_referrals + 1`,
        updatedAt: new Date()
      })
      .where(eq(users.id, referrerId));
  }

  async getAllUsersWithReferrers(): Promise<User[]> {
    const usersWithReferrers = await db
      .select()
      .from(users)
      .where(sql`referred_by IS NOT NULL`);
    return usersWithReferrers;
  }

  async getUserDeposits(userId: string): Promise<Transaction[]> {
    const deposits = await db
      .select()
      .from(transactions)
      .where(and(
        eq(transactions.userId, userId),
        eq(transactions.type, 'deposit')
      ))
      .orderBy(desc(transactions.createdAt));
    return deposits;
  }

  async getReferralCommissionsByUser(referrerId: string, referredUserId: string): Promise<ReferralCommission[]> {
    const commissions = await db
      .select()
      .from(referralCommissions)
      .where(and(
        eq(referralCommissions.referrerId, referrerId),
        eq(referralCommissions.referredUserId, referredUserId)
      ))
      .orderBy(desc(referralCommissions.createdAt));
    return commissions;
  }

  async createReferralCommission(commission: InsertReferralCommission): Promise<ReferralCommission> {
    const [newCommission] = await db
      .insert(referralCommissions)
      .values(commission)
      .returning();
    return newCommission;
  }

  async getUserReferralStats(userId: string): Promise<{
    referralCode: string | null;
    totalReferrals: number;
    totalCommission: string;
    pendingCommission: string;
    totalLosses: string;
  }> {
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    
    // Count actual referred users (more accurate than stored totalReferrals)
    const [actualReferralCount] = await db
      .select({
        count: count()
      })
      .from(users)
      .where(eq(users.referredBy, userId));
    
    // Get pending commission amount
    const [pendingResult] = await db
      .select({ 
        pending: sql<string>`COALESCE(SUM(commission_amount), 0)` 
      })
      .from(referralCommissions)
      .where(
        and(
          eq(referralCommissions.referrerId, userId),
          eq(referralCommissions.status, 'pending')
        )
      );

    // Calculate total losses from referred users (for commission calculation)
    const [totalLossesResult] = await db
      .select({
        totalLosses: sql<string>`COALESCE(SUM(${bets.amount}), 0)`
      })
      .from(bets)
      .innerJoin(users, eq(users.id, bets.userId))
      .where(
        and(
          eq(users.referredBy, userId),
          eq(bets.isWinner, false)
        )
      );

    return {
      referralCode: user?.referralCode || null,
      totalReferrals: actualReferralCount?.count || 0,
      totalCommission: user?.totalCommission || "0.00",
      pendingCommission: pendingResult?.pending || "0.00",
      totalLosses: totalLossesResult?.totalLosses || "0.00",
    };
  }

  async getReferralCommissions(userId: string, limit = 50): Promise<any[]> {
    // Get regular commissions
    const commissions = await db
      .select()
      .from(referralCommissions)
      .where(eq(referralCommissions.referrerId, userId))
      .orderBy(desc(referralCommissions.createdAt))
      .limit(limit);
    
    // Add type field and format for display
    const formattedCommissions = commissions.map(c => ({
      ...c,
      type: 'commission',
      betAmount: c.betId ? `From bet #${c.betId}` : 'From deposits' // Show bet reference
    }));
    
    return formattedCommissions;
  }

  // Get commission withdrawals for a user
  async getCommissionWithdrawals(userId: string): Promise<any[]> {
    const withdrawals = await db
      .select()
      .from(transactions)
      .where(
        and(
          eq(transactions.userId, userId),
          eq(transactions.type, 'commission_withdrawal')
        )
      )
      .orderBy(desc(transactions.createdAt));
    
    // Format for display consistency
    const formattedWithdrawals = withdrawals.map(w => ({
      ...w,
      commissionAmount: w.amount, // Map amount to commissionAmount for consistency
      type: 'withdrawal'
    }));
    
    return formattedWithdrawals;
  }

  // AUTO-PROCESS REFERRAL COMMISSION (called when user loses a bet)
  async autoProcessLossReferralCommission(betUserId: string, lossAmount: number, betId?: number): Promise<void> {
    console.log(`[LOSS_COMMISSION] Processing commission for user ${betUserId} loss of ₹${lossAmount}`);
    
    // Get user who lost the bet
    const [user] = await db.select().from(users).where(eq(users.id, betUserId));
    
    if (!user || !user.referredBy) {
      console.log(`[LOSS_COMMISSION] User ${betUserId} has no referrer, skipping commission`);
      return;
    }
    
    console.log(`[LOSS_COMMISSION] User ${betUserId} was referred by ${user.referredBy}`);
    
    // Calculate 20% commission on loss
    const commissionRate = 0.20; // 20%
    const commissionAmount = lossAmount * commissionRate;
    
    console.log(`[LOSS_COMMISSION] Calculated commission: ₹${commissionAmount.toFixed(2)} (${commissionRate * 100}% of loss)`);
    
    // Create commission record as COMPLETED (not pending)
    const newCommission = await db
      .insert(referralCommissions)
      .values({
        referrerId: user.referredBy,
        referredUserId: betUserId,
        commissionAmount: commissionAmount.toFixed(2),
        commissionRate: commissionRate.toString(),
        status: 'completed', // IMMEDIATELY COMPLETED
        betId: betId || null // Reference the specific bet
      })
      .returning();
    
    console.log(`[LOSS_COMMISSION] Created commission record #${newCommission[0]?.id}`);
    
    // Add commission to referrer's SEPARATE referral balance (not main wallet)
    const [referrer] = await db.select().from(users).where(eq(users.id, user.referredBy));
    if (referrer) {
      // Update referrer's totalCommission field only - this is the separate referral wallet
      await db
        .update(users)
        .set({ 
          totalCommission: sql`COALESCE(total_commission, 0) + ${commissionAmount.toFixed(2)}`,
          updatedAt: new Date()
        })
        .where(eq(users.id, user.referredBy));
      
      // Create transaction record for the commission (separate from main wallet)
      await db.insert(transactions).values({
        userId: user.referredBy,
        type: 'referral_commission',
        amount: commissionAmount.toFixed(2),
        status: 'completed',
        description: `Referral commission from ${user.username || user.fullName}'s ₹${lossAmount} betting loss`,
        method: 'referral_system'
      });
      
      const newReferralBalance = parseFloat(referrer.totalCommission || '0') + commissionAmount;
      console.log(`[LOSS_COMMISSION] SUCCESS: Added ₹${commissionAmount.toFixed(2)} to referrer ${user.referredBy}'s referral wallet (referral balance: ₹${newReferralBalance.toFixed(2)})`);
    }
  }

  // RETROACTIVE COMMISSION PROCESSING for existing completed deposits
  async processAllMissingCommissions(): Promise<void> {
    console.log(`[RETROACTIVE_COMMISSION] Starting to process all missing commissions...`);
    
    // Get all completed deposits
    const completedDeposits = await db
      .select({
        id: transactions.id,
        userId: transactions.userId,
        amount: transactions.amount,
        createdAt: transactions.createdAt
      })
      .from(transactions)
      .where(
        and(
          eq(transactions.type, 'deposit'),
          eq(transactions.status, 'completed')
        )
      )
      .orderBy(transactions.createdAt);
    
    console.log(`[RETROACTIVE_COMMISSION] Found ${completedDeposits.length} completed deposits to check`);
    
    let processedCount = 0;
    
    for (const deposit of completedDeposits) {
      // Check if commission already exists for this deposit
      const [user] = await db.select().from(users).where(eq(users.id, deposit.userId));
      
      if (!user || !user.referredBy) {
        continue; // Skip if user has no referrer
      }
      
      // Check if commission already processed
      const existingCommissions = await db
        .select()
        .from(referralCommissions)
        .where(
          and(
            eq(referralCommissions.referrerId, user.referredBy),
            eq(referralCommissions.referredUserId, deposit.userId)
          )
        );
      
      // Calculate expected commission amount
      const depositAmount = parseFloat(deposit.amount);
      const expectedCommission = depositAmount * 0.20; // 20%
      
      // Check if this specific deposit amount has been processed
      const hasMatchingCommission = existingCommissions.some(comm => 
        Math.abs(parseFloat(comm.commissionAmount) - expectedCommission) < 0.01
      );
      
      if (!hasMatchingCommission) {
        console.log(`[RETROACTIVE_COMMISSION] Processing missing commission for deposit #${deposit.id} (₹${depositAmount}) from user ${deposit.userId}`);
        
        // Process this missing commission
        await this.autoProcessReferralCommission(deposit.userId, depositAmount);
        processedCount++;
      }
    }
    
    console.log(`[RETROACTIVE_COMMISSION] COMPLETED: Processed ${processedCount} missing commissions`);
  }

  // FIX: Separate referral commissions from main wallet balance (one-time fix)
  async fixCommissionBalanceSeparation(): Promise<void> {
    console.log(`[BALANCE_SEPARATION_FIX] Starting to fix commission balance separation...`);
    
    // Get all commission transactions that were incorrectly added to main balance
    const commissionTransactions = await db
      .select()
      .from(transactions)
      .where(
        and(
          eq(transactions.type, 'commission'),
          eq(transactions.status, 'completed')
        )
      );
    
    console.log(`[BALANCE_SEPARATION_FIX] Found ${commissionTransactions.length} commission transactions to process`);
    
    for (const transaction of commissionTransactions) {
      const commissionAmount = parseFloat(transaction.amount);
      
      // Remove the commission amount from the user's main balance
      const [user] = await db.select().from(users).where(eq(users.id, transaction.userId));
      
      if (user) {
        const currentMainBalance = parseFloat(user.balance || '0');
        const correctedMainBalance = currentMainBalance - commissionAmount;
        
        console.log(`[BALANCE_SEPARATION_FIX] User ${transaction.userId}: Removing ₹${commissionAmount} from main balance (₹${currentMainBalance} → ₹${correctedMainBalance})`);
        
        // Update user balance - remove commission from main balance
        await db
          .update(users)
          .set({ 
            balance: correctedMainBalance.toFixed(2),
            updatedAt: new Date()
          })
          .where(eq(users.id, transaction.userId));
        
        // Update transaction type to indicate it's in referral wallet
        await db
          .update(transactions)
          .set({
            type: 'referral_commission',
            description: `${transaction.description || ''} (Moved to referral wallet)`,
            updatedAt: new Date()
          })
          .where(eq(transactions.id, transaction.id));
      }
    }
    
    console.log(`[BALANCE_SEPARATION_FIX] COMPLETED: Fixed balance separation for ${commissionTransactions.length} transactions`);
  }

  async getUserReferralOverview(userId: string): Promise<any[]> {
    // Get all users referred by this user
    const referredUsers = await db
      .select({
        id: users.id,
        username: users.username,
        fullName: users.fullName,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.referredBy, userId));

    // Get referrer info
    const [referrer] = await db
      .select({
        id: users.id,
        username: users.username,
        referralCode: users.referralCode,
        totalReferrals: users.totalReferrals
      })
      .from(users)
      .where(eq(users.id, userId));

    const result = [];

    for (const referredUser of referredUsers) {
      // Get all processed bets for this referred user
      const allBets = await db
        .select()
        .from(bets)
        .where(
          and(
            eq(bets.userId, referredUser.id),
            isNotNull(bets.isWinner) // Only include processed bets
          )
        )
        .orderBy(desc(bets.createdAt));

      // Get losses (failed bets) for this referred user
      const losses = allBets.filter(bet => bet.isWinner === false);
      
      // Get wins (successful bets) for this referred user
      const wins = allBets.filter(bet => bet.isWinner === true);

      // Get commissions for this referred user
      const commissions = await db
        .select()
        .from(referralCommissions)
        .where(
          and(
            eq(referralCommissions.referrerId, userId),
            eq(referralCommissions.referredUserId, referredUser.id)
          )
        );

      // Calculate totals
      const totalBetAmount = allBets
        .reduce((sum, bet) => sum + parseFloat(bet.amount), 0);
      
      const totalLosses = losses
        .reduce((sum, bet) => sum + parseFloat(bet.amount), 0);
      
      const totalWins = wins
        .reduce((sum, bet) => sum + parseFloat(bet.amount), 0);
      
      const totalCommissions = commissions
        .reduce((sum, c) => sum + parseFloat(c.commissionAmount), 0);

      result.push({
        referrer: {
          id: referrer?.id || userId,
          username: referrer?.username || 'Unknown',
          referralCode: referrer?.referralCode || 'N/A',
          totalReferrals: referrer?.totalReferrals || 0
        },
        referredUser: {
          id: referredUser.id,
          username: referredUser.username,
          fullName: referredUser.fullName,
          joinDate: referredUser.createdAt
        },
        bets: {
          totalAmount: totalBetAmount.toFixed(2),
          totalCount: allBets.length,
          wins: {
            total: totalWins.toFixed(2),
            count: wins.length
          },
          losses: {
            total: totalLosses.toFixed(2),
            count: losses.length
          }
        },
        losses: {
          total: totalLosses.toFixed(2),
          count: losses.length,
          transactions: losses
        },
        commissions: {
          total: totalCommissions.toFixed(2),
          count: commissions.length,
          details: commissions
        }
      });
    }

    return result;
  }

  async processReferralCommission(commissionId: number): Promise<void> {
    await db.transaction(async (tx) => {
      // Get the commission
      const [commission] = await tx
        .select()
        .from(referralCommissions)
        .where(eq(referralCommissions.id, commissionId));
      
      if (!commission || commission.status !== 'pending') {
        throw new Error('Commission not found or already processed');
      }

      // Update commission status
      await tx
        .update(referralCommissions)
        .set({ status: 'paid', paidAt: new Date() })
        .where(eq(referralCommissions.id, commissionId));

      // Add commission to referrer's balance
      await tx
        .update(users)
        .set({ 
          balance: sql`balance + ${commission.commissionAmount}`,
          totalCommission: sql`total_commission + ${commission.commissionAmount}`,
          updatedAt: new Date()
        })
        .where(eq(users.id, commission.referrerId));

      // Create transaction record
      await tx.insert(transactions).values({
        userId: commission.referrerId,
        type: 'referral_commission',
        amount: commission.commissionAmount,
        status: 'completed',
        description: `Referral commission from user betting`,
        method: 'referral_system'
      });
    });
  }

  // Commission withdrawal functionality
  async withdrawCommission(userId: string, amount: number): Promise<void> {
    const user = await this.getUser(userId);
    if (!user) {
      throw new Error('User not found');
    }

    const currentCommission = parseFloat(user.totalCommission || '0');
    if (currentCommission < amount) {
      throw new Error('Insufficient commission balance');
    }

    if (amount <= 0) {
      throw new Error('Invalid withdrawal amount');
    }

    await db.transaction(async (tx) => {
      // Deduct from commission balance
      const newCommissionBalance = currentCommission - amount;
      
      await tx
        .update(users)
        .set({ 
          totalCommission: newCommissionBalance.toFixed(2),
          updatedAt: new Date()
        })
        .where(eq(users.id, userId));

      // Create withdrawal transaction
      await tx.insert(transactions).values({
        userId: userId,
        type: 'commission_withdrawal',
        amount: amount.toFixed(2),
        status: 'pending',
        description: `Commission withdrawal request - ₹${amount}`,
        method: 'commission_wallet'
      });
    });
  }

  // Duplicate detection operations
  async createUserFingerprint(userId: string, fingerprintData: any): Promise<void> {
    const fingerprint = {
      userId,
      ipAddress: fingerprintData.ipAddress || 'unknown',
      userAgent: fingerprintData.userAgent,
      acceptLanguage: fingerprintData.acceptLanguage,
      timezone: fingerprintData.timezone,
      screenResolution: fingerprintData.screenResolution,
      colorDepth: fingerprintData.colorDepth,
      pixelRatio: fingerprintData.pixelRatio?.toString(),
      platform: fingerprintData.platform,
      cookiesEnabled: fingerprintData.cookiesEnabled,
      doNotTrack: fingerprintData.doNotTrack,
      canvasFingerprint: fingerprintData.canvasFingerprint,
      webglFingerprint: fingerprintData.webglFingerprint,
      audioFingerprint: fingerprintData.audioFingerprint,
      fontsAvailable: fingerprintData.fontsAvailable ? fingerprintData.fontsAvailable.join(',') : null,
      pluginsInstalled: fingerprintData.pluginsInstalled ? fingerprintData.pluginsInstalled.join(',') : null,
      connectionType: fingerprintData.connectionType,
      downlink: fingerprintData.downlink?.toString(),
      effectiveType: fingerprintData.effectiveType,
      typingPattern: fingerprintData.typingPattern,
      mouseMovement: fingerprintData.mouseMovement,
      sessionDuration: fingerprintData.sessionDuration,
      registrationHour: fingerprintData.registrationHour,
      referrerSource: fingerprintData.referrerSource || 'direct'
    };

    await db.insert(userFingerprints).values(fingerprint);
  }

  async getUserFingerprints(userId: string): Promise<any[]> {
    return await db.select().from(userFingerprints).where(eq(userFingerprints.userId, userId));
  }

  async getUserDeviceFingerprints(userId: string): Promise<any[]> {
    return await db.select().from(userFingerprints).where(eq(userFingerprints.userId, userId)).orderBy(desc(userFingerprints.createdAt));
  }

  async findSimilarFingerprints(fingerprintData: any): Promise<{userId: string, similarity: number}[]> {
    // Get all fingerprints from database
    const allFingerprints = await db.select().from(userFingerprints);
    const similarities: {userId: string, similarity: number}[] = [];

    for (const existingFingerprint of allFingerprints) {
      const similarity = this.calculateFingerprintSimilarity(fingerprintData, existingFingerprint);
      if (similarity > 30) { // Only include significant similarities
        similarities.push({
          userId: existingFingerprint.userId,
          similarity: Math.round(similarity)
        });
      }
    }

    return similarities.sort((a, b) => b.similarity - a.similarity);
  }

  private calculateFingerprintSimilarity(fp1: any, fp2: any): number {
    let totalScore = 0;
    let factors = 0;

    // IP Address (high weight)
    if (fp1.ipAddress === fp2.ipAddress) {
      totalScore += 25;
    }
    factors++;

    // User Agent (medium-high weight)
    if (fp1.userAgent === fp2.userAgent) {
      totalScore += 20;
    }
    factors++;

    // Canvas fingerprint (high weight - very unique)
    if (fp1.canvasFingerprint === fp2.canvasFingerprint) {
      totalScore += 30;
    }
    factors++;

    // Screen resolution (medium weight)
    if (fp1.screenResolution === fp2.screenResolution) {
      totalScore += 15;
    }
    factors++;

    // WebGL fingerprint (high weight)
    if (fp1.webglFingerprint === fp2.webglFingerprint) {
      totalScore += 25;
    }
    factors++;

    // Platform (medium weight)
    if (fp1.platform === fp2.platform) {
      totalScore += 10;
    }
    factors++;

    // Timezone (medium weight)
    if (fp1.timezone === fp2.timezone) {
      totalScore += 10;
    }
    factors++;

    // Audio fingerprint (medium-high weight)
    if (fp1.audioFingerprint === fp2.audioFingerprint) {
      totalScore += 20;
    }
    factors++;

    return totalScore;
  }

  async createDuplicateAnalysis(primaryUserId: string, suspectedUserId: string, analysisData: any): Promise<void> {
    const analysis = {
      primaryUserId,
      suspectedUserId,
      ipSimilarity: analysisData.ipSimilarity || 0,
      deviceSimilarity: analysisData.deviceSimilarity || 0,
      behaviorSimilarity: analysisData.behaviorSimilarity || 0,
      passwordSimilarity: analysisData.passwordSimilarity || 0,
      overallScore: analysisData.overallScore || 0,
      matchedFields: analysisData.matchedFields || {},
      riskLevel: this.calculateRiskLevel(analysisData.overallScore || 0),
      autoDetected: true
    };

    await db.insert(duplicateAnalysis).values(analysis);
  }

  private calculateRiskLevel(score: number): string {
    if (score >= 80) return 'critical';
    if (score >= 60) return 'high';
    if (score >= 40) return 'medium';
    return 'low';
  }

  async getDuplicateAnalysis(userId: string): Promise<any[]> {
    return await db.select().from(duplicateAnalysis).where(
      or(
        eq(duplicateAnalysis.primaryUserId, userId),
        eq(duplicateAnalysis.suspectedUserId, userId)
      )
    );
  }

  async updateDuplicateAnalysisReview(analysisId: number, reviewedBy: string, actionTaken: string, notes?: string): Promise<void> {
    await db
      .update(duplicateAnalysis)
      .set({
        reviewed: true,
        reviewedBy,
        actionTaken,
        notes,
        updatedAt: new Date()
      })
      .where(eq(duplicateAnalysis.id, analysisId));
  }

  async findSimilarUsers(userId: string, threshold: number = 0.7): Promise<{ userId: string; similarity: number }[]> {
    const userFingerprintsData = await this.getUserDeviceFingerprints(userId);
    if (!userFingerprintsData || userFingerprintsData.length === 0) {
      return [];
    }

    const targetFingerprint = userFingerprintsData[0];
    const allFingerprints = await db.select().from(userFingerprints);
    
    const similarities: { userId: string; similarity: number }[] = [];
    
    for (const fp of allFingerprints) {
      if (fp.userId === userId) continue;
      
      const similarity = this.calculateFingerprintSimilarity(targetFingerprint, fp);
      
      if (similarity >= threshold * 100) {
        similarities.push({
          userId: fp.userId,
          similarity: similarity
        });
      }
    }
    
    return similarities.sort((a, b) => b.similarity - a.similarity);
  }
}

export const storage = new DatabaseStorage();
