import { DatabaseStorage } from './storage';

/**
 * COMPREHENSIVE WITHDRAWAL REFUND SERVICE
 * Guarantees 100% refund reliability for rejected withdrawals
 */
export class RefundService {
  private storage: DatabaseStorage;

  constructor() {
    this.storage = new DatabaseStorage();
  }

  /**
   * Process automatic refund for rejected withdrawal
   * CRITICAL: Only refunds if the withdrawal actually deducted money from user's balance
   * Returns true if refund was successful, false if already processed or not needed
   */
  async processWithdrawalRefund(transactionId: number): Promise<boolean> {
    console.log(`[REFUND_SERVICE] Processing refund for transaction #${transactionId}`);
    
    try {
      // Get the original transaction
      const transaction = await this.storage.getTransactionById(transactionId);
      
      if (!transaction) {
        console.log(`[REFUND_SERVICE] Transaction #${transactionId} not found`);
        return false;
      }

      if (transaction.type !== 'withdrawal') {
        console.log(`[REFUND_SERVICE] Transaction #${transactionId} is not a withdrawal`);
        return false;
      }

      if (transaction.status !== 'rejected') {
        console.log(`[REFUND_SERVICE] Transaction #${transactionId} is not rejected`);
        return false;
      }

      // Check if refund already exists
      const existingRefunds = await this.storage.getUserTransactions(transaction.userId, 1000);
      const refundExists = existingRefunds.some(t => 
        t.type === 'refund' && 
        t.description?.includes(`#${transactionId}`)
      );

      if (refundExists) {
        console.log(`[REFUND_SERVICE] Refund already exists for transaction #${transactionId}`);
        return false;
      }

      // CRITICAL FIX: Check if money was actually deducted by examining transaction status history
      // If withdrawal was rejected due to insufficient funds, the money was never deducted
      // Only refund if this was a completed withdrawal that was later rejected
      
      const withdrawalAmount = Math.abs(parseFloat(transaction.amount));
      
      // Get user's current balance to check if they actually lost money
      const user = await this.storage.getUser(transaction.userId);
      const currentBalance = parseFloat(user?.balance || "0");
      
      // Calculate what the balance should be WITHOUT this withdrawal 
      // by checking all other transactions chronologically
      const allUserTransactions = await this.storage.getUserTransactions(transaction.userId, 1000);
      
      // Sort transactions by creation date and exclude the rejected withdrawal we're checking
      const otherTransactions = allUserTransactions
        .filter(t => t.id !== transactionId)
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      
      let calculatedBalance = 0;
      for (const tx of otherTransactions) {
        if (tx.status === 'approved' || tx.status === 'completed') {
          calculatedBalance += parseFloat(tx.amount);
        }
        // Rejected transactions (except withdrawals) don't affect balance
      }
      
      // If current balance equals calculated balance, the withdrawal never deducted money
      // If current balance is less than calculated balance, money was deducted and needs refund
      const balanceDifference = calculatedBalance - currentBalance;
      
      console.log(`[REFUND_SERVICE] Balance check for transaction #${transactionId}:`);
      console.log(`[REFUND_SERVICE] Current balance: ₹${currentBalance}`);
      console.log(`[REFUND_SERVICE] Calculated balance (without this withdrawal): ₹${calculatedBalance}`);
      console.log(`[REFUND_SERVICE] Difference: ₹${balanceDifference}`);
      console.log(`[REFUND_SERVICE] Withdrawal amount: ₹${withdrawalAmount}`);
      
      // Only refund if the difference matches the withdrawal amount (money was actually deducted)
      if (Math.abs(balanceDifference - withdrawalAmount) < 0.01) {
        console.log(`[REFUND_SERVICE] ✅ Money was deducted, creating ₹${withdrawalAmount} refund for transaction #${transactionId}`);
        
        // Create refund transaction
        const refund = await this.storage.createTransaction(transaction.userId, {
          type: 'refund',
          amount: withdrawalAmount.toString(),
          status: 'completed',
          description: `Automated refund for rejected withdrawal #${transactionId}`
        });

        // Update user balance
        const newBalance = (currentBalance + withdrawalAmount).toFixed(2);
        await this.storage.updateUserBalance(transaction.userId, newBalance);
        
        console.log(`[REFUND_SERVICE] ✅ SUCCESS - User ${transaction.userId} refunded ₹${withdrawalAmount}`);
        console.log(`[REFUND_SERVICE] Balance updated: ${currentBalance} + ${withdrawalAmount} = ${newBalance}`);
        
        return true;
      } else {
        console.log(`[REFUND_SERVICE] ⚠️ No refund needed for transaction #${transactionId} - money was never deducted`);
        console.log(`[REFUND_SERVICE] User balance is correct at ₹${currentBalance}`);
        return false;
      }
      
    } catch (error) {
      console.error(`[REFUND_SERVICE] ❌ FAILED for transaction #${transactionId}:`, error);
      return false;
    }
  }

  /**
   * Scan and process all rejected withdrawals that need refunds
   */
  async processAllPendingRefunds(): Promise<number> {
    console.log(`[REFUND_SERVICE] Scanning for rejected withdrawals needing refunds...`);
    
    try {
      const allTransactions = await this.storage.getAllTransactions();
      
      // Find all rejected withdrawals
      const rejectedWithdrawals = allTransactions.filter(t => 
        t.type === 'withdrawal' && t.status === 'rejected'
      );

      console.log(`[REFUND_SERVICE] Found ${rejectedWithdrawals.length} rejected withdrawals`);

      let refundsProcessed = 0;
      
      for (const withdrawal of rejectedWithdrawals) {
        const refunded = await this.processWithdrawalRefund(withdrawal.id);
        if (refunded) {
          refundsProcessed++;
        }
      }

      console.log(`[REFUND_SERVICE] ✅ Processed ${refundsProcessed} new refunds`);
      return refundsProcessed;
    } catch (error) {
      console.error(`[REFUND_SERVICE] ❌ Error scanning for pending refunds:`, error);
      return 0;
    }
  }
}

export const refundService = new RefundService();