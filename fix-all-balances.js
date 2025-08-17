// COMPREHENSIVE BALANCE REPAIR - Use running balance calculation for all users
// This script uses the same chronological approach as the admin panel

import { storage } from './server/storage.js';
import { db } from './server/db.js';
import { users } from './shared/schema.js';
import { eq } from 'drizzle-orm';

async function fixAllUserBalances() {
  console.log('🔧 COMPREHENSIVE BALANCE REPAIR - Starting running balance fix for ALL users');
  
  try {
    // Get all non-admin users
    const allUsers = await db
      .select()
      .from(users)
      .where(eq(users.id !== '99999999')); // Exclude admin
    
    console.log(`📊 Found ${allUsers.length} users to process`);
    
    let fixedCount = 0;
    let totalDiscrepancies = 0;
    
    for (const user of allUsers) {
      try {
        console.log(`\n👤 Processing user: ${user.username} (ID: ${user.id})`);
        console.log(`   Current balance: ₹${user.balance}`);
        
        // Calculate correct balance using NEW running balance method
        const correctBalance = await storage.calculateUserBalanceFromTransactions(user.id);
        const currentBalance = user.balance || '0.00';
        
        const discrepancy = Math.abs(parseFloat(correctBalance) - parseFloat(currentBalance));
        
        if (currentBalance !== correctBalance) {
          console.log(`   🔴 DISCREPANCY FOUND: Current ₹${currentBalance} → Correct ₹${correctBalance}`);
          console.log(`   💰 Discrepancy amount: ₹${discrepancy.toFixed(2)}`);
          
          // Update the user's balance to the correct amount
          await storage.updateUserBalance(user.id, correctBalance);
          
          console.log(`   ✅ FIXED: ${user.username} balance updated to ₹${correctBalance}`);
          fixedCount++;
          totalDiscrepancies += discrepancy;
        } else {
          console.log(`   ✅ CORRECT: ${user.username} balance is accurate (₹${correctBalance})`);
        }
        
      } catch (error) {
        console.error(`   ❌ ERROR processing user ${user.username}:`, error);
      }
    }
    
    console.log('\n🎉 BALANCE REPAIR COMPLETE');
    console.log(`   Users processed: ${allUsers.length}`);
    console.log(`   Users fixed: ${fixedCount}`);
    console.log(`   Total discrepancies resolved: ₹${totalDiscrepancies.toFixed(2)}`);
    console.log(`   Users already correct: ${allUsers.length - fixedCount}`);
    
    if (fixedCount > 0) {
      console.log('\n🔍 VERIFICATION: Re-checking a few users...');
      
      // Verify first 3 fixed users
      const usersToVerify = allUsers.slice(0, 3);
      for (const user of usersToVerify) {
        const updatedUser = await db.select().from(users).where(eq(users.id, user.id)).get();
        const verifyBalance = await storage.calculateUserBalanceFromTransactions(user.id);
        
        if (updatedUser?.balance === verifyBalance) {
          console.log(`   ✅ VERIFIED: ${user.username} balance ₹${updatedUser.balance} matches calculation`);
        } else {
          console.log(`   ❌ VERIFICATION FAILED: ${user.username} - DB: ₹${updatedUser?.balance}, Calc: ₹${verifyBalance}`);
        }
      }
    }
    
  } catch (error) {
    console.error('💥 CRITICAL ERROR in balance repair:', error);
  }
}

// Run the repair
fixAllUserBalances().catch(console.error);