// Quick script to recalculate user balance using corrected logic
import { drizzle } from 'drizzle-orm/neon-serverless';
import { Pool } from '@neondatabase/serverless';

const connectionString = process.env.DATABASE_URL || 'postgresql://neondb_owner:9hOVf0xNGCuO@ep-quiet-hall-a1xkn2jz.ap-southeast-1.aws.neon.tech/neondb?sslmode=require';

async function recalculateBalance() {
  const pool = new Pool({ connectionString });
  const db = drizzle(pool);
  
  const userId = '100000012';
  
  // Get all transactions for the user
  const result = await pool.query(`
    SELECT id, user_id, type, amount, status, description, created_at 
    FROM transactions 
    WHERE user_id = $1 
    ORDER BY created_at ASC
  `, [userId]);
  
  const transactions = result.rows;
  console.log(`Found ${transactions.length} transactions for user ${userId}`);
  
  let runningBalance = 0;
  let stepCount = 0;
  
  for (const transaction of transactions) {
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
            description = `Refund: ${transaction.description || 'No description'} (excluded - corresponds to excluded rejected withdrawal)`;
            console.log(`Skipping: ${description} (amount: ${amount})`);
          } else {
            shouldInclude = true;
            description = `Refund: ${transaction.description || 'No description'}`;
          }
        }
        break;
      case 'referral_commission':
        // NEVER include in main balance - goes to separate referral wallet
        shouldInclude = false;
        description = `Referral commission (separate wallet): ${transaction.description || 'No description'}`;
        console.log(`Skipping: ${description} (amount: ${amount})`);
        break;
    }
    
    if (shouldInclude) {
      stepCount++;
      runningBalance += amount;
      const rounded = Math.round(runningBalance * 100) / 100;
      console.log(`Step ${stepCount}: ${description} (${amount}) → Running balance: ${rounded}`);
    }
  }
  
  const finalBalance = Math.round(runningBalance * 100) / 100;
  console.log(`Final calculated balance: ${finalBalance}`);
  
  // Update the database balance
  await pool.query(`
    UPDATE users SET balance = $1 WHERE id = $2
  `, [finalBalance.toFixed(2), userId]);
  
  console.log(`Database balance updated to ${finalBalance.toFixed(2)} for user ${userId}`);
  
  await pool.end();
}

recalculateBalance().catch(console.error);