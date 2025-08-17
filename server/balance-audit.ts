// Balance Audit System - Prevents Future Balance Corruption
// This system provides comprehensive balance monitoring and automatic correction

import { db } from "./db";
import { users, transactions } from "@shared/schema";
import { eq, ne } from "drizzle-orm";

export class BalanceAuditSystem {
  
  // Comprehensive balance calculation including ALL transaction types
  static async calculateCorrectBalance(userId: string): Promise<number> {
    const userTransactions = await db
      .select()
      .from(transactions)
      .where(eq(transactions.userId, userId));

    let balance = 0;
    const transactionSummary = {
      deposits: 0,
      withdrawals: 0,
      bets: 0,
      wins: 0,
      referralCommissions: 0,
      adminCredits: 0,
      refunds: 0,
      walletAdjustments: 0,
      unhandled: [] as string[]
    };

    for (const transaction of userTransactions) {
      const amount = parseFloat(transaction.amount);
      
      switch (transaction.type) {
        case 'deposit':
          if (transaction.status === 'approved') {
            balance += amount;
            transactionSummary.deposits += amount;
          }
          break;
        case 'withdrawal':
          if (transaction.status === 'approved' || transaction.status === 'completed') {
            balance += amount; // Already negative in DB
            transactionSummary.withdrawals += Math.abs(amount);
          }
          break;
        case 'bet':
          balance += amount; // Already negative in DB
          transactionSummary.bets += Math.abs(amount);
          break;
        case 'win':
          balance += amount;
          transactionSummary.wins += amount;
          break;
        case 'referral_commission':
          if (transaction.status === 'completed') {
            balance += amount;
            transactionSummary.referralCommissions += amount;
          }
          break;
        case 'admin_credit':
        case 'admin_adjustment':
        case 'wallet_adjustment':
          if (transaction.status === 'completed') {
            balance += amount;
            transactionSummary.adminCredits += amount;
          }
          break;
        case 'refund':
          if (transaction.status === 'completed') {
            balance += amount;
            transactionSummary.refunds += amount;
          }
          break;
        default:
          // Track unhandled transaction types for monitoring
          transactionSummary.unhandled.push(transaction.type);
          console.warn(`[BALANCE_AUDIT] Unhandled transaction type: ${transaction.type} for user ${userId}`);
          break;
      }
    }

    return Math.round(balance * 100) / 100; // Prevent floating point issues
  }

  // Audit single user balance
  static async auditUserBalance(userId: string): Promise<{
    userId: string;
    storedBalance: number;
    calculatedBalance: number;
    difference: number;
    needsCorrection: boolean;
  }> {
    const user = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user[0]) {
      throw new Error(`User ${userId} not found`);
    }

    const storedBalance = parseFloat(user[0].balance || '0');
    const calculatedBalance = await this.calculateCorrectBalance(userId);
    const difference = storedBalance - calculatedBalance;
    const needsCorrection = Math.abs(difference) >= 0.01;

    return {
      userId,
      storedBalance,
      calculatedBalance,
      difference,
      needsCorrection
    };
  }

  // Audit all user balances
  static async auditAllBalances(): Promise<{
    totalUsers: number;
    correctBalances: number;
    incorrectBalances: number;
    usersNeedingCorrection: Array<{
      userId: string;
      username: string;
      storedBalance: number;
      calculatedBalance: number;
      difference: number;
    }>;
  }> {
    const allUsers = await db
      .select()
      .from(users)
      .where(ne(users.id, '99999999')); // Exclude admin

    const results = {
      totalUsers: allUsers.length,
      correctBalances: 0,
      incorrectBalances: 0,
      usersNeedingCorrection: [] as any[]
    };

    for (const user of allUsers) {
      const audit = await this.auditUserBalance(user.id);
      
      if (audit.needsCorrection) {
        results.incorrectBalances++;
        results.usersNeedingCorrection.push({
          userId: user.id,
          username: user.username || 'Unknown',
          storedBalance: audit.storedBalance,
          calculatedBalance: audit.calculatedBalance,
          difference: audit.difference
        });
      } else {
        results.correctBalances++;
      }
    }

    return results;
  }

  // Fix user balance
  static async fixUserBalance(userId: string): Promise<boolean> {
    const audit = await this.auditUserBalance(userId);
    
    if (!audit.needsCorrection) {
      return false; // No fix needed
    }

    console.log(`[BALANCE_FIX] Correcting balance for user ${userId}: ${audit.storedBalance} -> ${audit.calculatedBalance}`);
    
    await db
      .update(users)
      .set({ 
        balance: audit.calculatedBalance.toFixed(2),
        updatedAt: new Date()
      })
      .where(eq(users.id, userId));

    return true;
  }

  // Run comprehensive system audit and fix all issues
  static async runSystemAudit(autoFix: boolean = false): Promise<void> {
    console.log('[BALANCE_AUDIT] Starting comprehensive system audit...');
    
    const results = await this.auditAllBalances();
    
    console.log(`[BALANCE_AUDIT] Audit Complete:`);
    console.log(`  Total Users: ${results.totalUsers}`);
    console.log(`  Correct Balances: ${results.correctBalances}`);
    console.log(`  Incorrect Balances: ${results.incorrectBalances}`);

    if (results.usersNeedingCorrection.length > 0) {
      console.log(`[BALANCE_AUDIT] Users needing correction:`);
      for (const user of results.usersNeedingCorrection) {
        console.log(`  - ${user.username}: ${user.storedBalance} -> ${user.calculatedBalance} (diff: ${user.difference})`);
        
        if (autoFix) {
          await this.fixUserBalance(user.userId);
          console.log(`  - Fixed balance for ${user.username}`);
        }
      }
    } else {
      console.log(`[BALANCE_AUDIT] ✅ All user balances are correct!`);
    }
  }
}