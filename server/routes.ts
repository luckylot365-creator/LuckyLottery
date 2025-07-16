import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertBetSchema, insertDrawSchema, insertSystemSettingsSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Get current draw
  app.get('/api/draws/current', isAuthenticated, async (req, res) => {
    try {
      let currentDraw = await storage.getCurrentDraw();
      
      // If no active draw exists, create today's draw automatically
      if (!currentDraw) {
        const today = new Date();
        const drawTime = new Date();
        // Set to 12:00 PM GMT+5:30 (6:30 AM UTC)
        drawTime.setUTCHours(6, 30, 0, 0);
        
        // If it's already past today's draw time, set for tomorrow
        const now = new Date();
        if (now >= drawTime) {
          drawTime.setUTCDate(drawTime.getUTCDate() + 1);
        }
        
        const drawData = {
          drawDate: new Date(drawTime.toDateString()),
          drawTime: drawTime,
        };
        
        currentDraw = await storage.createDraw(drawData);
      }
      
      // Calculate timer states
      const now = new Date();
      const bettingDeadline = new Date(currentDraw.drawTime);
      const resultTime = new Date(bettingDeadline.getTime() + 30 * 60 * 1000); // 30 minutes after deadline
      
      const canPlaceBets = now < bettingDeadline;
      const isResultPeriod = now >= bettingDeadline && now < resultTime;
      const isResultReady = now >= resultTime && currentDraw.winningNumber;
      
      res.json({
        ...currentDraw,
        canPlaceBets,
        isResultPeriod,
        isResultReady,
        bettingDeadline: bettingDeadline.toISOString(),
        resultTime: resultTime.toISOString(),
        timeUntilDeadline: Math.max(0, bettingDeadline.getTime() - now.getTime()),
        timeUntilResult: Math.max(0, resultTime.getTime() - now.getTime()),
      });
    } catch (error) {
      console.error("Error fetching current draw:", error);
      res.status(500).json({ message: "Failed to fetch current draw" });
    }
  });

  // Place a bet
  app.post('/api/bets', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Check if betting is allowed (before 12 PM GMT+5:30)
      const currentDraw = await storage.getCurrentDraw();
      if (currentDraw) {
        const now = new Date();
        const bettingDeadline = new Date(currentDraw.drawTime);
        
        if (now >= bettingDeadline) {
          return res.status(400).json({ 
            message: "Betting is closed. Results will be announced soon." 
          });
        }
      }

      const betData = insertBetSchema.parse(req.body);
      const betAmount = parseFloat(betData.amount);
      
      // Check max bet limit
      if (betAmount > 2000) {
        return res.status(400).json({ message: "Maximum bet amount is ₹2000" });
      }
      
      // Check if user has sufficient balance
      if (parseFloat(user.balance || "0") < betAmount) {
        return res.status(400).json({ message: "Insufficient balance" });
      }

      // Calculate potential win based on bet type
      let multiplier = 1;
      switch (betData.betType) {
        case "exact":
          multiplier = 500;
          break;
        case "box":
          multiplier = 80;
          break;
        case "lastDigit":
          multiplier = 8;
          break;
      }
      
      const potentialWin = (betAmount * multiplier).toFixed(2);

      // Deduct bet amount from user balance
      const newBalance = (parseFloat(user.balance || "0") - betAmount).toFixed(2);
      await storage.updateUserBalance(userId, newBalance);

      // Create bet
      const bet = await storage.createBet(userId, {
        ...betData,
        potentialWin,
      });

      // Create transaction record
      await storage.createTransaction(userId, {
        type: "bet",
        amount: `-${betAmount.toFixed(2)}`,
        description: `Bet placed: ${betData.betType} ${betData.betNumber}`,
      });

      res.json(bet);
    } catch (error) {
      console.error("Error placing bet:", error);
      res.status(500).json({ message: "Failed to place bet" });
    }
  });

  // Get user's bets
  app.get('/api/bets', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const bets = await storage.getUserBets(userId);
      res.json(bets);
    } catch (error) {
      console.error("Error fetching bets:", error);
      res.status(500).json({ message: "Failed to fetch bets" });
    }
  });

  // Get user's active bets
  app.get('/api/bets/active', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const activeBets = await storage.getActiveBets(userId);
      res.json(activeBets);
    } catch (error) {
      console.error("Error fetching active bets:", error);
      res.status(500).json({ message: "Failed to fetch active bets" });
    }
  });

  // Get user's recent bets
  app.get('/api/bets/recent', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const recentBets = await storage.getUserBets(userId, 20);
      res.json(recentBets);
    } catch (error) {
      console.error("Error fetching recent bets:", error);
      res.status(500).json({ message: "Failed to fetch recent bets" });
    }
  });

  // Get user stats
  app.get('/api/stats', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const stats = await storage.getUserStats(userId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching stats:", error);
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  // User deposit request
  app.post('/api/deposit', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { amount, method } = req.body;
      
      if (!amount || !method) {
        return res.status(400).json({ message: "Amount and method are required" });
      }

      if (parseFloat(amount) <= 0) {
        return res.status(400).json({ message: "Amount must be greater than 0" });
      }

      // Create pending deposit transaction
      await storage.createTransaction(userId, {
        type: "deposit",
        amount: amount,
        status: "pending",
        description: `Deposit request via ${method}`,
        method: method
      });

      res.json({ message: "Deposit request submitted successfully. Please wait for admin approval." });
    } catch (error) {
      console.error("Error creating deposit:", error);
      res.status(500).json({ message: "Failed to create deposit request" });
    }
  });

  // User withdrawal request
  app.post('/api/withdraw', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { amount, method } = req.body;
      
      if (!amount || !method) {
        return res.status(400).json({ message: "Amount and method are required" });
      }

      if (parseFloat(amount) <= 0) {
        return res.status(400).json({ message: "Amount must be greater than 0" });
      }

      // Check user balance
      const user = await storage.getUser(userId);
      if (!user || parseFloat(user.balance || "0") < parseFloat(amount)) {
        return res.status(400).json({ message: "Insufficient balance" });
      }

      // Deduct balance immediately and create pending withdrawal
      await storage.updateUserBalance(userId, `-${amount}`);
      
      await storage.createTransaction(userId, {
        type: "withdrawal",
        amount: amount,
        status: "pending",
        description: `Withdrawal request via ${method}`,
        method: method
      });

      res.json({ message: "Withdrawal request submitted successfully. Please wait for admin approval." });
    } catch (error) {
      console.error("Error creating withdrawal:", error);
      res.status(500).json({ message: "Failed to create withdrawal request" });
    }
  });

  // Get user transactions
  app.get('/api/transactions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const transactions = await storage.getUserTransactions(userId, 20);
      res.json(transactions);
    } catch (error) {
      console.error("Error fetching transactions:", error);
      res.status(500).json({ message: "Failed to fetch transactions" });
    }
  });

  // Admin routes
  app.get('/api/admin/stats', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const stats = await storage.getAdminStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching admin stats:", error);
      res.status(500).json({ message: "Failed to fetch admin stats" });
    }
  });

  // Set winning number (admin only)
  app.post('/api/admin/draw/result', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { drawId, winningNumber } = req.body;
      
      if (!drawId || !winningNumber || !/^\d{3}$/.test(winningNumber)) {
        return res.status(400).json({ message: "Valid draw ID and 3-digit winning number required" });
      }

      await storage.updateDrawWinningNumber(drawId, winningNumber);
      await storage.updateBetResults(drawId, winningNumber);

      res.json({ message: "Results processed successfully" });
    } catch (error) {
      console.error("Error setting winning number:", error);
      res.status(500).json({ message: "Failed to set winning number" });
    }
  });

  // Create new draw (admin only)
  app.post('/api/admin/draws', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      // Convert string dates to Date objects before validation
      const { drawDate, drawTime, ...otherData } = req.body;
      const drawData = {
        ...otherData,
        drawDate: drawDate ? new Date(drawDate) : new Date(),
        drawTime: drawTime ? new Date(drawTime) : new Date(),
      };

      const validatedData = insertDrawSchema.parse(drawData);
      const draw = await storage.createDraw(validatedData);
      
      res.json(draw);
    } catch (error) {
      console.error("Error creating draw:", error);
      res.status(500).json({ message: "Failed to create draw" });
    }
  });

  // Get system settings (admin only)
  app.get('/api/admin/settings/:key', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { key } = req.params;
      const setting = await storage.getSystemSetting(key);
      
      if (!setting) {
        return res.status(404).json({ message: "Setting not found" });
      }
      
      res.json(setting);
    } catch (error) {
      console.error("Error fetching setting:", error);
      res.status(500).json({ message: "Failed to fetch setting" });
    }
  });

  // Set system settings (admin only)
  app.post('/api/admin/settings', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const settingData = insertSystemSettingsSchema.parse(req.body);
      await storage.setSystemSetting(settingData.key, settingData.value, settingData.description);
      
      res.json({ message: "Setting updated successfully" });
    } catch (error) {
      console.error("Error updating setting:", error);
      res.status(500).json({ message: "Failed to update setting" });
    }
  });

  // Get previous draws (admin only)
  app.get('/api/admin/draws/previous', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const draws = await storage.getPreviousDraws();
      res.json(draws);
    } catch (error) {
      console.error("Error fetching previous draws:", error);
      res.status(500).json({ message: "Failed to fetch previous draws" });
    }
  });

  // Admin - Get all users (members)
  app.get('/api/admin/users', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  // Admin - Get user bet history
  app.get('/api/admin/users/:userId/bets', isAuthenticated, async (req: any, res) => {
    try {
      const adminUserId = req.user.claims.sub;
      const adminUser = await storage.getUser(adminUserId);
      
      if (!adminUser?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { userId } = req.params;
      const bets = await storage.getUserBets(userId, 50); // Get last 50 bets
      res.json(bets);
    } catch (error) {
      console.error("Error fetching user bets:", error);
      res.status(500).json({ message: "Failed to fetch user bets" });
    }
  });

  // Admin - Get user transaction history by type
  app.get('/api/admin/users/:userId/transactions/:type', isAuthenticated, async (req: any, res) => {
    try {
      const adminUserId = req.user.claims.sub;
      const adminUser = await storage.getUser(adminUserId);
      
      if (!adminUser?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { userId, type } = req.params;
      const allTransactions = await storage.getAllTransactions();
      const userTransactions = allTransactions
        .filter(t => t.userId === userId && t.type === type)
        .slice(0, 50); // Get last 50 transactions
      
      res.json(userTransactions);
    } catch (error) {
      console.error("Error fetching user transactions:", error);
      res.status(500).json({ message: "Failed to fetch user transactions" });
    }
  });

  // Admin - Get all transactions (deposits and withdrawals)
  app.get('/api/admin/transactions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const transactions = await storage.getAllTransactions();
      res.json(transactions);
    } catch (error) {
      console.error("Error fetching transactions:", error);
      res.status(500).json({ message: "Failed to fetch transactions" });
    }
  });

  // Admin - Update user balance
  app.post('/api/admin/users/:userId/balance', isAuthenticated, async (req: any, res) => {
    try {
      const adminUserId = req.user.claims.sub;
      const adminUser = await storage.getUser(adminUserId);
      
      if (!adminUser?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { userId } = req.params;
      const { amount, type, description } = req.body;
      
      if (!amount || !type || !description) {
        return res.status(400).json({ message: "Amount, type, and description are required" });
      }

      // Update user balance
      await storage.updateUserBalance(userId, amount);
      
      // Create transaction record
      await storage.createTransaction(userId, {
        type: type as "deposit" | "withdrawal",
        amount: amount,
        status: "completed",
        description: description,
        method: "admin_adjustment"
      });

      res.json({ message: "Balance updated successfully" });
    } catch (error) {
      console.error("Error updating user balance:", error);
      res.status(500).json({ message: "Failed to update balance" });
    }
  });

  // Admin - Update transaction status (approve/reject deposits and withdrawals)
  app.post('/api/admin/transactions/status', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { transactionId, status, userId: targetUserId, amount, type } = req.body;
      
      if (!transactionId || !status) {
        return res.status(400).json({ message: "Transaction ID and status are required" });
      }

      // Update transaction status
      await storage.updateTransactionStatus(transactionId, status);

      // If approving a deposit, add balance to user
      if (status === 'completed' && type === 'deposit' && targetUserId && amount) {
        await storage.updateUserBalance(targetUserId, amount);
      }
      
      // If rejecting a withdrawal, refund the balance
      if (status === 'rejected' && type === 'withdrawal' && targetUserId && amount) {
        await storage.updateUserBalance(targetUserId, amount);
      }

      res.json({ message: "Transaction status updated successfully" });
    } catch (error) {
      console.error("Error updating transaction status:", error);
      res.status(500).json({ message: "Failed to update transaction status" });
    }
  });

  // Admin - Approve/Reject transactions (legacy route)
  app.post('/api/admin/transactions/:transactionId/status', isAuthenticated, async (req: any, res) => {
    try {
      const adminUserId = req.user.claims.sub;
      const adminUser = await storage.getUser(adminUserId);
      
      if (!adminUser?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { transactionId } = req.params;
      const { status } = req.body;
      
      if (!status || !['completed', 'rejected'].includes(status)) {
        return res.status(400).json({ message: "Valid status required (completed or rejected)" });
      }

      // Get the transaction details first
      const allTransactions = await storage.getAllTransactions();
      const transaction = allTransactions.find(t => t.id === parseInt(transactionId));
      
      if (!transaction) {
        return res.status(404).json({ message: "Transaction not found" });
      }

      if (transaction.status !== 'pending') {
        return res.status(400).json({ message: "Transaction is not pending" });
      }

      // Handle different transaction types
      if (status === 'completed') {
        if (transaction.type === 'deposit') {
          // Add money to user balance for approved deposits
          await storage.updateUserBalance(transaction.userId, transaction.amount);
        }
        // For withdrawals, money was already deducted when request was made
      } else if (status === 'rejected') {
        if (transaction.type === 'withdrawal') {
          // Return money to user balance for rejected withdrawals
          await storage.updateUserBalance(transaction.userId, transaction.amount);
        }
        // For deposits, no money to return since it wasn't added yet
      }

      await storage.updateTransactionStatus(parseInt(transactionId), status);
      res.json({ message: "Transaction status updated successfully" });
    } catch (error) {
      console.error("Error updating transaction status:", error);
      res.status(500).json({ message: "Failed to update transaction status" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
