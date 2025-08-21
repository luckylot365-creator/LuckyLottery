import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated, hashPassword, comparePassword } from "./auth";
import { insertUserSchema, loginSchema, type User, forgotPasswordSchema, resetPasswordSchema } from "@shared/schema";
import crypto from "crypto";
import { ZodError } from "zod";
import { insertBetSchema, insertDrawSchema, insertSystemSettingsSchema, draws, users, transactions } from "@shared/schema";
import { uploadPaymentScreenshot, cloudinary } from './cloudinary';
import multer from 'multer';
import { db } from "./db";
import { sql, desc, and, eq, or } from "drizzle-orm";

// Permission helper functions
function requireFullAdmin(user: any) {
  if (!user?.isAdmin) {
    throw new Error("Admin access required");
  }
  if (user.role === 'view_admin') {
    throw new Error("Full admin privileges required for this action");
  }
}

function requireAnyAdmin(user: any) {
  if (!user?.isAdmin || (user.role !== 'admin' && user.role !== 'view_admin')) {
    throw new Error("Admin access required");
  }
}

// Helper function to get next day
function getNextDay(dateStr: string): string {
  const date = new Date(dateStr);
  date.setDate(date.getDate() + 1);
  return date.toISOString().split('T')[0];
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  setupAuth(app);

  // Register new user
  app.post('/api/auth/register', async (req, res) => {
    try {
      // Extract referral code from request body
      const { referralCode: inputReferralCode, ...userData } = req.body;
      // Parse user data  
      const parsedUserData = insertUserSchema.parse({
        ...userData,
        referredBy: inputReferralCode // Map referralCode to referredBy field
      });
      
      // Check if username already exists
      const existingUserByUsername = await storage.getUserByUsername(parsedUserData.username);
      if (existingUserByUsername) {
        return res.status(400).json({ message: "Username already exists" });
      }

      // Validate referral code if provided
      let referrerUser = null;
      if (inputReferralCode) {
        referrerUser = await storage.getUserByReferralCode(inputReferralCode as string);
        if (!referrerUser) {
          return res.status(400).json({ message: "Invalid referral code" });
        }
      }

      // Validate age (18+)
      const birthDate = new Date(parsedUserData.dateOfBirth);
      const today = new Date();
      const age = today.getFullYear() - birthDate.getFullYear();
      if (age < 18) {
        return res.status(400).json({ message: "You must be at least 18 years old" });
      }

      // Hash password
      const hashedPassword = await hashPassword(parsedUserData.password);
      
      // Create user with referral data
      const newUser = await storage.createUser({
        ...parsedUserData,
        password: hashedPassword,
        referredBy: referrerUser?.id, // Set the referrer's ID if valid
      });

      // Update referrer's stats and create welcome bonus if applicable
      if (referrerUser) {
        // Properly update referrer's total referrals count
        await storage.incrementReferrerStats(referrerUser.id);
        
        // Welcome bonus disabled - new users start with ₹0 balance
      }

      // Set session
      (req.session as any).userId = newUser.id;
      
      // Return user without password
      const { password, ...userWithoutPassword } = newUser;
      res.status(201).json(userWithoutPassword);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ 
          message: error.errors[0]?.message || "Please check your input"
        });
      }
      console.error("Registration error:", error);
      res.status(500).json({ message: "Registration failed. Please try again." });
    }
  });

  // Login user
  app.post('/api/auth/login', async (req, res) => {
    try {
      const { username, password } = loginSchema.parse(req.body);
      
      // Find user by username
      const user = await storage.getUserByUsername(username);
      if (!user) {
        return res.status(400).json({ message: "Invalid username or password" });
      }
      
      // Verify password
      const isValidPassword = await comparePassword(password, user.password);
      if (!isValidPassword) {
        return res.status(400).json({ message: "Invalid username or password" });
      }
      
      // Set session
      (req.session as any).userId = user.id;
      
      // Return user without password
      const { password: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ 
          message: error.errors[0]?.message || "Please check your input" 
        });
      }
      console.error("Login error:", error);
      res.status(500).json({ message: "Server error occurred. Please try again." });
    }
  });

  // Get current user
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      console.log(`[AUTH_DEBUG] /api/auth/user - userId from session: ${userId}`);
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Return user without password
      const { password, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Logout user
  app.post('/api/auth/logout', (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: "Logout failed" });
      }
      res.clearCookie('connect.sid');
      res.json({ message: "Logged out successfully" });
    });
  });

  // Logout user (GET route for direct browser access)
  app.get('/api/logout', (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: "Logout failed" });
      }
      res.clearCookie('connect.sid');
      res.redirect('/');
    });
  });

  // Forgot password - Generate reset token (disabled - no email system)
  app.post('/api/auth/forgot-password', async (req, res) => {
    try {
      const { username } = req.body;
      
      if (!username) {
        return res.status(400).json({ message: "Username is required" });
      }

      // Find user by username
      const user = await storage.getUserByUsername(username);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Generate 6-digit reset code
      const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

      // Save reset token to database
      await storage.updateUserResetToken(user.id, resetCode, expiresAt);

      console.log(`User ${username} (${user.id}) requested password reset. Code: ${resetCode}`);

      return res.json({
        message: "Reset code generated successfully",
        username: user.username,
        resetCode: resetCode, // In production, this would not be returned
        expiresAt: expiresAt.toISOString()
      });
    } catch (error) {
      console.error("Forgot password error:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  });

  // Reset password with username and reset code
  app.post('/api/auth/reset-password', async (req, res) => {
    try {
      const { username, resetCode, password } = req.body;
      
      if (!username || !resetCode || !password) {
        return res.status(400).json({ message: "Username, reset code, and password are required" });
      }

      if (password.length < 6) {
        return res.status(400).json({ message: "Password must be at least 6 characters" });
      }
      
      // Find user by username
      const user = await storage.getUserByUsername(username);
      if (!user) {
        return res.status(400).json({ message: "Invalid username or reset code" });
      }

      // Check if user has a valid reset token that matches the code
      if (!user.resetToken || !user.resetTokenExpiry) {
        return res.status(400).json({ message: "No active reset code found for this user" });
      }

      if (user.resetToken !== resetCode) {
        return res.status(400).json({ message: "Invalid reset code" });
      }
      
      // Check if token has expired
      if (new Date() > user.resetTokenExpiry) {
        return res.status(400).json({ message: "Reset code has expired" });
      }
      
      // Hash new password and update user
      const hashedPassword = await hashPassword(password);
      await storage.updateUserPassword(user.id, hashedPassword);

      console.log(`User ${username} (${user.id}) successfully reset their password using code: ${resetCode}`);
      
      res.json({ message: "Password reset successful" });
    } catch (error) {
      console.error("Reset password error:", error);
      res.status(500).json({ message: "Password reset failed" });
    }
  });

  // Admin: Generate password reset code for user
  app.post('/api/admin/generate-reset-code', isAuthenticated, async (req, res) => {
    try {
      const adminUserId = (req.session as any).userId;
      const adminUser = await storage.getUser(adminUserId);
      
      if (!adminUser?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { userId } = req.body;
      
      if (!userId) {
        return res.status(400).json({ message: "User ID is required" });
      }

      // Check if target user exists
      const targetUser = await storage.getUser(userId);
      if (!targetUser) {
        return res.status(404).json({ message: "User not found" });
      }

      // Generate a 6-digit reset code
      const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes from now

      // Store the reset code in database (using existing forgot password infrastructure)
      await storage.updateUserResetToken(userId, resetCode, expiresAt);
      
      console.log(`Admin ${adminUser.username} generated reset code for user ${targetUser.username} (${userId}): ${resetCode}`);
      res.json({ 
        message: "Reset code generated successfully",
        username: targetUser.username,
        resetCode: resetCode,
        expiresAt: expiresAt.toISOString()
      });
    } catch (error) {
      console.error("Admin generate reset code error:", error);
      res.status(500).json({ message: "Failed to generate reset code" });
    }
  });

  // Get current draws - SMART rotation based on region and time
  app.get('/api/draws/current', async (req, res) => {
    try {
      const now = new Date();
      const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
      const indiaTime = new Date(utcTime + (5.5 * 60 * 60 * 1000));
      const today = indiaTime.toISOString().split('T')[0];
      const currentHour = indiaTime.getHours();
      
      // Get all active draws for today and tomorrow
      const currentDraws = await db
        .select()
        .from(draws)
        .where(and(
          eq(draws.isActive, true),
          or(eq(draws.drawDate, today), eq(draws.drawDate, getNextDay(today)))
        ))
        .orderBy(draws.drawDate, draws.id);
      
      if (currentDraws.length === 0) {
        // Auto-create draws if none exist
        const keralaDraw = await storage.createDraw({
          drawDate: today,
          isActive: true,
          isCompleted: false,
        });
        res.json(keralaDraw);
        return;
      }
      
      // SMART PRIORITY: Return the most relevant draw based on current time
      let primaryDraw;
      
      // Always prioritize today's draw first - show tomorrow only if today is completed
      primaryDraw = currentDraws.find(d => d.drawDate === today);
      
      // If today's draw doesn't exist or is completed, show tomorrow's draw
      if (!primaryDraw || primaryDraw.isCompleted) {
        primaryDraw = currentDraws.find(d => d.drawDate === getNextDay(today));
      }
      
      // Fallback to any available draw
      if (!primaryDraw) {
        primaryDraw = currentDraws[0];
      }
      
      // Add rotation info for debugging
      console.log(`[DRAW_ROTATION] Time: ${currentHour}:00, Returning Draw #${primaryDraw.id} (${primaryDraw.drawDate})`);
      
      res.json(primaryDraw);
    } catch (error) {
      console.error("Error fetching current draws:", error);
      res.status(500).json({ message: "Failed to fetch current draws" });
    }
  });

  // Test endpoint for draw rotation at different times (for admin testing)
  app.get('/api/draws/test-rotation/:hour', isAuthenticated, async (req, res) => {
    try {
      const testHour = parseInt(req.params.hour);
      const today = new Date().toISOString().split('T')[0];
      
      const currentDraws = await db
        .select()
        .from(draws)
        .where(and(
          eq(draws.isActive, true),
          or(eq(draws.drawDate, today), eq(draws.drawDate, getNextDay(today)))
        ))
        .orderBy(draws.drawDate, draws.id);
      
      let primaryDraw;
      if (testHour < 12) {
        primaryDraw = currentDraws.find(d => d.drawDate === getNextDay(today));
      } else if (testHour < 18) {
        primaryDraw = currentDraws.find(d => d.drawDate === today);
      } else {
        primaryDraw = currentDraws.find(d => d.drawDate === getNextDay(today));
      }
      
      if (!primaryDraw) primaryDraw = currentDraws[0];
      
      res.json({
        testHour,
        logic: testHour < 12 ? "Morning: Kerala Tomorrow" : testHour < 18 ? "Afternoon: Nagaland Today" : "Evening: Kerala Tomorrow",
        selectedDraw: primaryDraw,
        availableDraws: currentDraws
      });
    } catch (error) {
      res.status(500).json({ message: "Test failed" });
    }
  });

  // Get all recent draws (for finding Kerala results)
  app.get("/api/draws/by-date", async (req, res) => {
    try {
      // Get all draws from the last 7 days to find Kerala results
      const recentDraws = await storage.getHistoricalDraws();
      
      // Sort draws by date DESC, then by ID DESC within same dates to ensure most recent results appear first
      const sortedDraws = recentDraws.sort((a, b) => {
        if (a.drawDate !== b.drawDate) {
          return new Date(b.drawDate).getTime() - new Date(a.drawDate).getTime();
        }
        return b.id - a.id;
      });
      
      console.log(`[HISTORICAL_DRAWS] Returning ${sortedDraws.length} draws sorted by date DESC, ID DESC`);
      res.json(sortedDraws);
    } catch (error) {
      console.error("Error fetching recent draws:", error);
      res.status(500).json({ message: "Failed to fetch recent draws" });
    }
  });

  // Get draw by date
  app.get("/api/draws/by-date/:date", async (req, res) => {
    try {
      const { date } = req.params;
      const draw = await storage.getDrawByDateString(date);
      res.json(draw);
    } catch (error) {
      console.error("Error fetching draw by date:", error);
      res.status(500).json({ message: "Failed to fetch draw by date" });
    }
  });

  // Public endpoint for historical draw results (available to all users)
  app.get("/api/draws/history", async (req, res) => {
    try {
      const historicalDraws = await storage.getHistoricalDraws();
      
      // Only return completed draws with basic public info (no admin stats)
      const publicDraws = historicalDraws
        .filter(draw => draw.isCompleted)
        .map(draw => ({
          id: draw.id,
          drawDate: draw.drawDate,
          drawTime: draw.drawTime,
          isCompleted: draw.isCompleted,
          keralaNumber: draw.keralaNumber,
          nagaland1PM: draw.nagaland1PM,
          nagaland6PM: draw.nagaland6PM,
          nagaland8PM: draw.nagaland8PM,
        }));
      
      res.json(publicDraws);
    } catch (error) {
      console.error("Error fetching historical draws:", error);
      res.status(500).json({ message: "Failed to fetch historical draws" });
    }
  });

  // Place a draw
  app.post('/api/draws/place', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Extract betting data without drawId (we'll auto-determine it)
      const { betNumber, betType, betRegion, betTimeSlot, amount } = req.body;
      
      // Get the correct draw for new entries based on draw cycle and region-specific timing
      const targetDraw = await storage.getDrawForNewBets(betRegion, betTimeSlot);
      if (!targetDraw) {
        return res.status(400).json({ 
          message: "No draw available for placing entries. Please contact admin." 
        });
      }
      
      console.log(`[BETTING DEBUG] Target draw: ID=${targetDraw.id}, Date=${targetDraw.drawDate}, Completed=${targetDraw.isCompleted}`);
      
      // Check if this specific draw type already has results (granular completion check)
      const hasResultsForDrawType = (() => {
        if (betRegion === "Kerala") {
          return !!targetDraw.keralaNumber;
        } else if (betRegion === "Nagaland") {
          switch (betTimeSlot) {
            case "13:00":
              return !!targetDraw.nagaland1PM;
            case "18:00":
              return !!targetDraw.nagaland6PM;
            case "20:00":
              return !!targetDraw.nagaland8PM;
            default:
              return false;
          }
        }
        return false;
      })();
      
      if (hasResultsForDrawType) {
        const drawTypeLabel = betRegion === "Kerala" ? "Kerala" : `Nagaland ${betTimeSlot}`;
        return res.status(400).json({ 
          message: `Cannot place bets on ${drawTypeLabel}. Results have already been announced for this draw type.` 
        });
      }
      
      // Additional time-based validation to prevent betting after cutoff
      const now = new Date();
      const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
      const indiaTime = new Date(utcTime + (5.5 * 60 * 60 * 1000));
      const currentHour = indiaTime.getHours();
      const currentMinute = indiaTime.getMinutes();
      const currentTimeInMinutes = currentHour * 60 + currentMinute;
      
      // Check if betting cutoff has passed for today's draws (not tomorrow's)
      const today = indiaTime.toISOString().split('T')[0];
      const isTodaysDraw = targetDraw.drawDate === today;
      
      if (isTodaysDraw) {
        let cutoffPassed = false;
        let cutoffTime = "";
        
        if (betRegion === "Kerala") {
          cutoffPassed = currentTimeInMinutes >= (14 * 60 + 50); // 2:50 PM
          cutoffTime = "2:50 PM";
        } else if (betRegion === "Nagaland") {
          switch (betTimeSlot) {
            case "13:00":
              cutoffPassed = currentTimeInMinutes >= (12 * 60 + 50); // 12:50 PM
              cutoffTime = "12:50 PM";
              break;
            case "18:00":
              cutoffPassed = currentTimeInMinutes >= (17 * 60 + 50); // 5:50 PM  
              cutoffTime = "5:50 PM";
              break;
            case "20:00":
              cutoffPassed = currentTimeInMinutes >= (19 * 60 + 50); // 7:50 PM
              cutoffTime = "7:50 PM";
              break;
          }
        }
        
        if (cutoffPassed) {
          const drawTypeLabel = betRegion === "Kerala" ? "Kerala" : `Nagaland ${betTimeSlot}`;
          return res.status(400).json({ 
            message: `Betting closed for today's ${drawTypeLabel} draw. Cutoff was at ${cutoffTime}. You can place bets for tomorrow's draw.` 
          });
        }
      }
      
      // Validate the extracted data
      if (!betNumber || !betType || !betRegion || !amount) {
        return res.status(400).json({ message: "Missing required fields" });
      }
      
      // Validate bet number format
      if (!/^\d{3}$/.test(betNumber) && !/^x\d{2}$|^\dx\d$|^\d{2}x$/.test(betNumber)) {
        return res.status(400).json({ message: "Must be a 3-digit number or valid wildcard pattern (x23, 1x3, 12x)" });
      }
      
      // Validate bet type
      if (!["exact", "box", "lastDigit", "sequence"].includes(betType)) {
        return res.status(400).json({ message: "Invalid bet type" });
      }
      
      // Validate bet region
      if (!["Kerala", "Nagaland"].includes(betRegion)) {
        return res.status(400).json({ message: "Invalid bet region" });
      }
      
      const drawAmount = parseFloat(amount);
      
      // Validate Nagaland time slot requirement
      if (betRegion === "Nagaland" && !betTimeSlot) {
        return res.status(400).json({ message: "Time slot is required for Nagaland draws" });
      }
      
      // Validate time slot format for Nagaland
      if (betRegion === "Nagaland" && betTimeSlot && 
          !["13:00", "18:00", "20:00"].includes(betTimeSlot)) {
        return res.status(400).json({ message: "Invalid time slot. Must be 13:00, 18:00, or 20:00" });
      }
      
      // Check min draw limit
      if (drawAmount < 10) {
        return res.status(400).json({ message: "Minimum draw amount is ₹10" });
      }
      
      // Check max draw limit
      if (drawAmount > 2000) {
        return res.status(400).json({ message: "Maximum draw amount is ₹2000" });
      }
      
      // Get current balance from database (avoid recalculation during betting)
      const userAccount = await storage.getUser(userId);
      const currentBalance = parseFloat(userAccount?.balance || "0");
      
      if (currentBalance < drawAmount) {
        return res.status(400).json({ message: "Insufficient balance" });
      }

      // Calculate potential win based on bet type
      let multiplier = 1;
      switch (betType) {
        case "exact":
          multiplier = 600;
          break;
        case "box":
          multiplier = 100;
          break;
        case "lastDigit":
          multiplier = 8;
          break;
        case "sequence":
          multiplier = 80;
          break;
      }
      
      const potentialWin = (drawAmount * multiplier).toFixed(2);

      // No manual balance deduction - balance will be calculated from transactions

      // Create bet entry with correct drawId based on draw cycle
      const drawEntry = await storage.createBet(userId, {
        drawId: targetDraw.id,
        betNumber: betNumber,
        betType: betType,
        betRegion: betRegion,
        betTimeSlot: betTimeSlot || null,
        amount: drawAmount.toString(),
        potentialWin,
      });

      // Create transaction record - immediately mark as completed
      await storage.createTransaction(userId, {
        type: "bet",
        amount: `-${drawAmount.toFixed(2)}`,
        status: "completed",
        description: `Bet placed: ${betType} ${betNumber}`,
      });

      // Update user balance by deducting the bet amount
      const updatedBalance = (currentBalance - drawAmount).toFixed(2);
      await storage.updateUserBalance(userId, updatedBalance);

      // Create referral commission if user was referred by someone
      if (user.referredBy) {
        const commissionRate = 0.20; // 20% commission on losses
        const commissionAmount = (drawAmount * commissionRate).toFixed(2);
        
        await storage.createReferralCommission({
          referrerId: user.referredBy,
          referredUserId: userId,
          betId: drawEntry.id,
          betAmount: drawAmount.toFixed(2),
          commissionAmount,
          commissionRate: commissionRate.toString(),
          status: 'pending'
        });
      }

      res.json(drawEntry);
    } catch (error) {
      console.error("Error placing draw:", error);
      res.status(500).json({ message: "Failed to place draw" });
    }
  });

  // Create bet (simplified route for frontend compatibility)
  app.post('/api/bets', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      console.log(`[BET_CREATE] Starting bet creation for user ${userId}`);
      console.log(`[BET_CREATE] Session data:`, { 
        hasSession: !!req.session, 
        sessionUserId: (req.session as any)?.userId,
        isAuthenticated: req.isAuthenticated ? req.isAuthenticated() : 'no passport'
      });
      
      if (!userId) {
        return res.status(401).json({ message: "User not authenticated" });
      }
      
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // First validate the basic bet data without userId and drawId
      const betData = {
        ...req.body,
        userId,
      };
      
      console.log(`[BET_CREATE] Raw bet data:`, betData);

      // Get the correct draw for new bets FIRST
      console.log(`[BET_CREATE] Getting draw for region: ${betData.betRegion}, timeSlot: ${betData.betTimeSlot}`);
      const draw = await storage.getDrawForNewBets(betData.betRegion, betData.betTimeSlot);
      console.log(`[BET_CREATE] Got draw: ${draw.id} for date ${draw.drawDate}`);
      
      // Now add the correct drawId and validate everything
      betData.drawId = draw.id;
      const validatedData = insertBetSchema.parse(betData);
      
      console.log(`[BET_CREATE] Final validated data:`, { 
        drawId: validatedData.drawId,
        betNumber: validatedData.betNumber, 
        betRegion: validatedData.betRegion, 
        betTimeSlot: validatedData.betTimeSlot,
        amount: validatedData.amount 
      });

      // Check if user has sufficient balance
      const user_balance = parseFloat(user.balance);
      const bet_amount = parseFloat(validatedData.amount);
      
      if (user_balance < bet_amount) {
        return res.status(400).json({ message: "Insufficient balance" });
      }

      console.log(`[BET_CREATE] Creating bet with draw_id: ${validatedData.drawId}`);
      
      // Calculate potential win
      let multiplier = 1;
      switch (validatedData.betType) {
        case "exact": multiplier = 600; break;
        case "box": multiplier = 100; break;
        case "lastDigit": multiplier = 8; break;
        case "sequence": multiplier = 100; break;
      }
      const potentialWin = (parseFloat(validatedData.amount) * multiplier).toFixed(2);
      
      const bet = await storage.createBet(userId, {
        ...validatedData,
        potentialWin,
      });
      console.log(`[BET_CREATE] Created bet: ${bet.id}`);
      
      // Deduct bet amount from user's balance
      const newBalance = user_balance - bet_amount;
      await storage.updateUserBalance(userId, newBalance.toFixed(2));
      console.log(`[BET_CREATE] Updated user balance`);
      
      res.json(bet);
    } catch (error) {
      console.error("Error creating bet:", error);
      res.status(400).json({ message: "Failed to create bet" });
    }
  });

  // Get user's bets
  app.get('/api/bets', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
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
      const userId = (req.session as any).userId;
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
      const userId = (req.session as any).userId;
      const recentBets = await storage.getUserBets(userId, 50);
      res.json(recentBets);
    } catch (error) {
      console.error("Error fetching recent bets:", error);
      res.status(500).json({ message: "Failed to fetch recent bets" });
    }
  });

  // Get user stats
  app.get('/api/stats', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const stats = await storage.getUserStats(userId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching stats:", error);
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  // User deposit request with payment screenshot
  app.post('/api/deposit', isAuthenticated, uploadPaymentScreenshot.single('paymentScreenshot'), async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const { amount, method } = req.body;
      
      if (!amount || !method) {
        return res.status(400).json({ message: "Amount and method are required" });
      }

      if (parseFloat(amount) < 100) {
        return res.status(400).json({ message: "Minimum deposit amount is ₹100" });
      }

      if (!req.file) {
        return res.status(400).json({ message: "Payment screenshot is required" });
      }

      // Check for existing pending deposits - user can only have 1 pending deposit at a time
      const userTransactions = await storage.getUserTransactions(userId, 50);
      const pendingDeposits = userTransactions.filter(t => t.type === 'deposit' && t.status === 'pending');
      
      if (pendingDeposits.length > 0) {
        return res.status(400).json({ 
          message: "You already have a pending deposit request. Please wait for it to be processed before submitting another." 
        });
      }

      // Create pending deposit transaction with payment screenshot
      await storage.createTransaction(userId, {
        type: "deposit",
        amount: amount,
        status: "pending",
        description: `Deposit request via ${method}`,
        method: method,
        paymentScreenshot: req.file.path, // Cloudinary URL
        paymentScreenshotPublicId: req.file.filename // Cloudinary public ID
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
      const userId = (req.session as any).userId;
      const { amount, method } = req.body;
      
      if (!amount || !method) {
        return res.status(400).json({ message: "Amount and method are required" });
      }

      if (parseFloat(amount) <= 0) {
        return res.status(400).json({ message: "Amount must be greater than 0" });
      }

      // Check for existing pending withdrawals - user can only have 1 pending withdrawal at a time
      const userTransactions = await storage.getUserTransactions(userId, 50);
      const pendingWithdrawals = userTransactions.filter(t => t.type === 'withdrawal' && t.status === 'pending');
      
      if (pendingWithdrawals.length > 0) {
        return res.status(400).json({ 
          message: "You already have a pending withdrawal request. Please wait for it to be processed before submitting another." 
        });
      }

      // Get current balance from database (DON'T recalculate during withdrawal!)
      const user = await storage.getUser(userId);
      const currentBalance = parseFloat(user?.balance || "0");
      
      if (currentBalance < parseFloat(amount)) {
        return res.status(400).json({ message: "Insufficient balance" });
      }

      // CORRECT WITHDRAWAL LOGIC: Immediately deduct from balance and create negative transaction
      const newBalance = (currentBalance - parseFloat(amount)).toFixed(2);
      await storage.updateUserBalance(userId, newBalance);
      
      // Store withdrawal as NEGATIVE amount (money leaving account)
      await storage.createTransaction(userId, {
        type: "withdrawal",
        amount: (-parseFloat(amount)).toString(), // Store as negative!
        status: "pending", // Will be approved/rejected by admin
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
      const userId = (req.session as any).userId;
      const transactions = await storage.getUserTransactions(userId, 50); // Increased limit to show more history
      res.json(transactions);
    } catch (error) {
      console.error("Error fetching transactions:", error);
      res.status(500).json({ message: "Failed to fetch transactions" });
    }
  });

  // Get user deposits specifically (for deposit page)
  app.get('/api/deposits', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const deposits = await storage.getUserDeposits(userId, 15); // Get recent deposits only
      res.json(deposits);
    } catch (error) {
      console.error("Error fetching deposits:", error);
      res.status(500).json({ message: "Failed to fetch deposits" });
    }
  });

  // Get payment methods for users
  app.get('/api/payment-methods', isAuthenticated, async (req, res) => {
    try {
      const paymentMethods = await storage.getActivePaymentMethods();
      res.json(paymentMethods);
    } catch (error) {
      console.error("Error fetching payment methods:", error);
      res.status(500).json({ message: "Failed to fetch payment methods" });
    }
  });

  // Admin: Create/Update payment method with QR code upload  
  app.post('/api/admin/payment-methods', isAuthenticated, multer({ storage: multer.memoryStorage() }).single('qrCode'), async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { type, name, bankName, accountName, accountNumber, ifscCode, upiQrCode, upiLink } = req.body;
      
      if (!type || !name) {
        return res.status(400).json({ message: "Type and name are required" });
      }

      let qrCodeUrl = null;
      let qrCodePublicId = null;

      if (req.file) {
        try {
          console.log("📤 Uploading to Cloudinary:", req.file.originalname, req.file.size, "bytes");
          
          // Upload directly to Cloudinary using the v2 API with minimal params
          const uploadResult = await cloudinary.uploader.upload(
            `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`,
            {
              folder: 'luckylottery365/qr-codes'
            }
          );
          
          qrCodeUrl = uploadResult.secure_url;
          qrCodePublicId = uploadResult.public_id;
          console.log("✅ Cloudinary upload successful:", { url: qrCodeUrl, publicId: qrCodePublicId });
          
        } catch (cloudinaryError) {
          console.error("❌ Cloudinary upload failed:", cloudinaryError);
          // Fallback to base64 
          qrCodeUrl = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
          qrCodePublicId = `local_${Date.now()}`;
          console.log("⚠️ Using base64 fallback due to Cloudinary error");
        }
      } else if (upiQrCode) {
        // URL case
        qrCodeUrl = upiQrCode;
        console.log("Using URL:", qrCodeUrl);
      }

      const paymentMethod = await storage.createPaymentMethod({
        type,
        name,
        upiQrCode: qrCodeUrl,
        upiLink,
        qrCodePublicId,
        bankName,
        accountName,
        accountNumber,
        ifscCode,
        isActive: true
      });

      console.log("Payment method created:", paymentMethod);
      res.json(paymentMethod);
    } catch (error) {
      console.error("Error creating payment method:", error);
      res.status(500).json({ message: "Failed to create payment method" });
    }
  });

  // Admin - Get draws history for admin panel
  app.get('/api/admin/draws/history', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const historicalDraws = await storage.getHistoricalDraws();
      res.json(historicalDraws);
    } catch (error) {
      console.error("Error fetching historical draws:", error);
      res.status(500).json({ message: "Failed to fetch historical draws" });
    }
  });

  // Admin - Get stats
  app.get('/api/admin/stats', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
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

  // Admin - Update user balance
  app.post('/api/admin/update-balance', isAuthenticated, async (req: any, res) => {
    try {
      const adminUserId = (req.session as any).userId;
      const adminUser = await storage.getUser(adminUserId);
      
      if (!adminUser?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { userId, amount, operation, description } = req.body;
      
      if (!userId || !amount || !operation) {
        return res.status(400).json({ message: "User ID, amount, and operation are required" });
      }

      // Get current user balance
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const currentBalance = parseFloat(user.balance);
      const changeAmount = parseFloat(amount);
      let newBalance;

      if (operation === 'add') {
        newBalance = currentBalance + changeAmount;
      } else if (operation === 'subtract') {
        newBalance = currentBalance - changeAmount;
        if (newBalance < 0) {
          return res.status(400).json({ message: "Insufficient balance for this operation" });
        }
      } else {
        return res.status(400).json({ message: "Invalid operation. Use 'add' or 'subtract'" });
      }

      console.log(`[BALANCE_UPDATE] User ${userId}: ${operation === 'add' ? 'Adding' : 'Subtracting'} ${changeAmount}`);
      console.log(`[BALANCE_UPDATE] User ${userId}: Previous balance ${currentBalance} -> New balance ${newBalance}`);

      // Update user balance
      await storage.updateUserBalance(userId, newBalance.toString());

      // Create transaction record for audit trail
      await storage.createTransaction(userId, {
        type: operation === 'add' ? 'admin_credit' : 'admin_debit',
        amount: changeAmount.toString(),
        status: 'completed',
        description: description || `Admin ${operation === 'add' ? 'credit' : 'debit'}: ₹${changeAmount}`,
        method: 'admin'
      });
      
      res.json({ 
        message: "Balance updated successfully",
        previousBalance: currentBalance,
        newBalance: newBalance,
        operation: operation,
        amount: changeAmount
      });
    } catch (error) {
      console.error("Error updating balance:", error);
      res.status(500).json({ message: "Failed to update balance" });
    }
  });

  // Admin - Update transaction status
  app.post('/api/admin/transactions/status', isAuthenticated, async (req: any, res) => {
    try {
      const adminUserId = (req.session as any).userId;
      const adminUser = await storage.getUser(adminUserId);
      
      if (!adminUser?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { transactionId, status, userId, amount, type } = req.body;
      
      if (!transactionId || !status) {
        return res.status(400).json({ message: "Transaction ID and status are required" });
      }

      // Update transaction status
      await storage.updateTransactionStatus(transactionId, status);
      
      // If transaction is approved/completed, recalculate balance from all transactions
      if ((status === 'approved' || status === 'completed') && userId) {
        console.log(`[BALANCE_UPDATE] User ${userId}: Transaction ${status} - recalculating balance`);
        
        // Recalculate balance from all transactions instead of manual addition/subtraction
        const correctBalance = await storage.calculateUserBalanceFromTransactions(userId);
        await storage.updateUserBalance(userId, correctBalance);
        
        console.log(`[BALANCE_UPDATE] User ${userId}: Balance updated to ${correctBalance}`);
      }
      
      res.json({ message: "Transaction status updated successfully" });
    } catch (error) {
      console.error("Error updating transaction status:", error);
      res.status(500).json({ message: "Failed to update transaction status" });
    }
  });

  // Admin routes
  app.get('/api/admin/draws/history', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const historicalDraws = await storage.getHistoricalDraws();
      res.json(historicalDraws);
    } catch (error) {
      console.error("Error fetching historical draws:", error);
      res.status(500).json({ message: "Failed to fetch historical draws" });
    }
  });

  app.get('/api/admin/stats', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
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

  // Set Kerala and Nagaland numbers (admin only)
  app.post('/api/admin/draw/result', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { drawDate, drawTime, keralaNumber, nagaland1PM, nagaland4PM, nagaland8PM, betTimeSlot } = req.body;
      
      if (!drawDate || !drawTime) {
        return res.status(400).json({ message: "Draw date and time are required" });
      }

      // Check if this is a partial update (single draw) or full update (all draws)
      const isPartialUpdate = betTimeSlot && betTimeSlot !== 'all';
      
      if (isPartialUpdate) {
        // For partial updates, validate only the specific number being set
        let numberToValidate = '';
        let numberName = '';
        
        switch (betTimeSlot) {
          case 'kerala':
            if (!keralaNumber) {
              return res.status(400).json({ message: "Kerala number is required" });
            }
            numberToValidate = keralaNumber;
            numberName = 'Kerala';
            break;
          case 'nagaland1pm':
            if (!nagaland1PM) {
              return res.status(400).json({ message: "Nagaland 1PM number is required" });
            }
            numberToValidate = nagaland1PM;
            numberName = 'Nagaland 1PM';
            break;
          case 'nagaland4pm':
            if (!nagaland4PM) {
              return res.status(400).json({ message: "Nagaland 4PM number is required" });
            }
            numberToValidate = nagaland4PM;
            numberName = 'Nagaland 4PM';
            break;
          case 'nagaland8pm':
            if (!nagaland8PM) {
              return res.status(400).json({ message: "Nagaland 8PM number is required" });
            }
            numberToValidate = nagaland8PM;
            numberName = 'Nagaland 8PM';
            break;
          default:
            return res.status(400).json({ message: "Invalid betTimeSlot specified" });
        }
        
        if (!/^\d{3}$/.test(numberToValidate)) {
          return res.status(400).json({ message: `${numberName} number must be 3 digits` });
        }
      } else {
        // For full updates, require all numbers
        if (!keralaNumber || !nagaland1PM || !nagaland4PM || !nagaland8PM) {
          return res.status(400).json({ message: "Kerala number and all 3 Nagaland numbers are required for full update" });
        }
        
        if (!/^\d{3}$/.test(keralaNumber) || !/^\d{3}$/.test(nagaland1PM) || !/^\d{3}$/.test(nagaland4PM) || !/^\d{3}$/.test(nagaland8PM)) {
          return res.status(400).json({ message: "All numbers must be 3 digits" });
        }
      }

      // Find or create draw for the specified date
      let draw = await storage.getDrawByDateString(drawDate);
      
      if (!draw) {
        // Create draw for the specified date and time
        const combinedDateTime = new Date(`${drawDate}T${drawTime}:00.000Z`);
        draw = await storage.createDraw({
          drawDate: drawDate,
          drawTime: combinedDateTime,
          isActive: true,
          isCompleted: false
        });
      } else {
        // Update existing draw with new time
        const combinedDateTime = new Date(`${drawDate}T${drawTime}:00.000Z`);
        await storage.updateDrawTime(draw.id, combinedDateTime);
      }
      
      if (isPartialUpdate) {
        // Update only the specific number
        console.log(`Setting ${betTimeSlot} number for draw ${draw.id} (${drawDate})`);
        
        switch (betTimeSlot) {
          case 'kerala':
            const keralaNum = keralaNumber.toString().padStart(3, '0');
            await storage.updateDrawNumber(draw.id, 'kerala', keralaNum);
            await storage.updateBetResultsSingle(draw.id, 'kerala', keralaNum);
            break;
          case 'nagaland1pm':
            const nagaland1PMNum = nagaland1PM.toString().padStart(3, '0');
            await storage.updateDrawNumber(draw.id, 'nagaland1pm', nagaland1PMNum);
            await storage.updateBetResultsSingle(draw.id, 'nagaland1pm', nagaland1PMNum);
            break;
          case 'nagaland4pm':
            const nagaland4PMNum = nagaland4PM.toString().padStart(3, '0');
            await storage.updateDrawNumber(draw.id, 'nagaland4pm', nagaland4PMNum);
            await storage.updateBetResultsSingle(draw.id, 'nagaland4pm', nagaland4PMNum);
            break;
          case 'nagaland8pm':
            const nagaland8PMNum = nagaland8PM.toString().padStart(3, '0');
            await storage.updateDrawNumber(draw.id, 'nagaland8pm', nagaland8PMNum);
            await storage.updateBetResultsSingle(draw.id, 'nagaland8pm', nagaland8PMNum);
            break;
        }
        
        res.json({ message: `${betTimeSlot} number updated successfully and results processed` });
      } else {
        // Update all numbers at once
        const keralaNum = keralaNumber.toString().padStart(3, '0');
        const nagaland1PMNum = nagaland1PM.toString().padStart(3, '0');
        const nagaland4PMNum = nagaland4PM.toString().padStart(3, '0');
        const nagaland8PMNum = nagaland8PM.toString().padStart(3, '0');
        
        console.log(`Setting all numbers for draw ${draw.id} (${drawDate}): Kerala=${keralaNum}, Nagaland1PM=${nagaland1PMNum}, Nagaland4PM=${nagaland4PMNum}, Nagaland8PM=${nagaland8PMNum}`);
        
        await storage.updateDrawNumbersMulti(draw.id, keralaNum, nagaland1PMNum, nagaland4PMNum, nagaland8PMNum);
        await storage.updateBetResultsMulti(draw.id, keralaNum, nagaland1PMNum, nagaland4PMNum, nagaland8PMNum);
        
        res.json({ message: "All numbers updated successfully and results processed" });
      }
    } catch (error) {
      console.error("Error setting draw numbers:", error);
      res.status(500).json({ message: "Failed to set draw numbers" });
    }
  });

  // Edit historical draw result (admin only)
  app.post('/api/admin/draw/edit-result', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { drawId, drawType, number } = req.body;
      
      if (!drawId || !drawType || !number) {
        return res.status(400).json({ message: "Draw ID, draw type, and number are required" });
      }

      if (!/^\d{3}$/.test(number)) {
        return res.status(400).json({ message: "Number must be 3 digits" });
      }

      // Validate draw type
      const validDrawTypes = ['kerala', 'nagaland1pm', 'nagaland6pm', 'nagaland8pm'];
      if (!validDrawTypes.includes(drawType)) {
        return res.status(400).json({ message: "Invalid draw type" });
      }

      // Update the specific draw number AND process bets automatically
      const paddedNumber = number.toString().padStart(3, '0');
      await storage.updateDrawNumber(drawId, drawType, paddedNumber);
      await storage.updateBetResultsSingle(drawId, drawType, paddedNumber);
      
      console.log(`[AUTO_PROCESS] Historical draw ${drawId} - ${drawType} updated to ${paddedNumber} and bets processed`);
      
      res.json({ message: `${drawType} result updated successfully and all related bets processed` });
    } catch (error) {
      console.error("Error editing historical draw result:", error);
      res.status(500).json({ message: "Failed to edit draw result" });
    }
  });

  // Clear draw result (admin only)  
  app.post('/api/admin/draw/clear-result', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { drawId, drawType } = req.body;
      
      if (!drawId || !drawType) {
        return res.status(400).json({ message: "Draw ID and draw type are required" });
      }

      // Validate draw type
      const validDrawTypes = ['kerala', 'nagaland1pm', 'nagaland6pm', 'nagaland8pm'];
      if (!validDrawTypes.includes(drawType)) {
        return res.status(400).json({ message: "Invalid draw type" });
      }

      // Clear the specific draw number (set to null)
      await storage.updateDrawNumber(drawId, drawType, null);
      
      // Reset related bets to unprocessed state (is_winner = null, actual_win = '0.00')
      await storage.resetBetResults(drawId, drawType);
      
      console.log(`[CLEAR_RESULT] Draw ${drawId} - ${drawType} cleared and related bets reset to pending`);
      
      res.json({ message: `${drawType} result cleared successfully and related bets reset to pending` });
    } catch (error) {
      console.error("Error clearing draw result:", error);
      res.status(500).json({ message: "Failed to clear draw result" });
    }
  });

  // Create new draw (admin only)
  app.post('/api/admin/draws', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      // Convert string dates to Date objects before validation
      const { drawDate, drawTime, ...otherData } = req.body;
      const targetDate = drawDate ? new Date(drawDate) : new Date();
      const drawData = {
        ...otherData,
        drawDate: targetDate,
        drawTime: drawTime ? new Date(drawTime) : new Date(),
      };

      // Check if a draw already exists for this date
      const existingDraw = await storage.getDrawByDate(targetDate);
      if (existingDraw) {
        const dateStr = targetDate.toLocaleDateString('en-IN');
        return res.status(400).json({ 
          message: `A draw already exists for ${dateStr}. Only one draw per day is allowed.` 
        });
      }

      const validatedData = insertDrawSchema.parse(drawData);
      const draw = await storage.createDraw(validatedData);
      
      res.json(draw);
    } catch (error) {
      console.error("Error creating draw:", error);
      res.status(500).json({ message: "Failed to create draw" });
    }
  });

  // Update draw results (admin only) - FIXED: Auto-process bets immediately after setting results
  app.put('/api/admin/draws/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const drawId = parseInt(req.params.id);
      const { keralaNumber, nagaland1PM, nagaland6PM, nagaland8PM } = req.body;
      
      console.log(`[DRAW_UPDATE] Admin updating draw ${drawId} with:`, { keralaNumber, nagaland1PM, nagaland6PM, nagaland8PM });

      // Update individual numbers if provided
      if (keralaNumber) {
        await storage.updateDrawNumber(drawId, 'kerala', keralaNumber);
        await storage.updateBetResultsSingle(drawId, 'kerala', keralaNumber);
        console.log(`[AUTO_PROCESS] Processed Kerala bets for number ${keralaNumber}`);
      }
      
      if (nagaland1PM) {
        await storage.updateDrawNumber(drawId, 'nagaland1pm', nagaland1PM);
        await storage.updateBetResultsSingle(drawId, 'nagaland1pm', nagaland1PM);
        console.log(`[AUTO_PROCESS] Processed Nagaland 1PM bets for number ${nagaland1PM}`);
      }
      
      if (nagaland6PM) {
        await storage.updateDrawNumber(drawId, 'nagaland6pm', nagaland6PM);
        await storage.updateBetResultsSingle(drawId, 'nagaland6pm', nagaland6PM);
        console.log(`[AUTO_PROCESS] Processed Nagaland 6PM bets for number ${nagaland6PM}`);
      }
      
      if (nagaland8PM) {
        await storage.updateDrawNumber(drawId, 'nagaland8pm', nagaland8PM);
        await storage.updateBetResultsSingle(drawId, 'nagaland8pm', nagaland8PM);
        console.log(`[AUTO_PROCESS] Processed Nagaland 8PM bets for number ${nagaland8PM}`);
      }

      res.json({ message: "Draw results updated and bets processed automatically" });
    } catch (error) {
      console.error("Error updating draw results:", error);
      res.status(500).json({ message: "Failed to update draw results" });
    }
  });

  // DUPLICATE ROUTE REMOVED - Using the fixed version above at line 894

  // Get system settings (admin only)
  app.get('/api/admin/settings/:key', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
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

  // Set system settings (admin only) - Individual setting by key
  app.post('/api/admin/settings/:key', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { key } = req.params;
      const { value, description } = req.body;
      await storage.setSystemSetting(key, value, description || `System setting: ${key}`);
      
      res.json({ message: "Setting updated successfully" });
    } catch (error) {
      console.error("Error updating setting:", error);
      res.status(500).json({ message: "Failed to update setting" });
    }
  });

  // Get previous draws (admin only)
  app.get('/api/admin/draws/previous', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUser(userId);
      
      requireAnyAdmin(user);

      const draws = await storage.getPreviousDraws();
      res.json(draws);
    } catch (error) {
      console.error("Error fetching previous draws:", error);
      res.status(500).json({ message: "Failed to fetch previous draws" });
    }
  });

  // Admin - Get all users (members) with calculated running balances
  app.get('/api/admin/users', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const users = await storage.getAllUsers();
      
      // Calculate running balance for each user (replace database balance)
      const usersWithRunningBalance = await Promise.all(
        users.map(async (user) => {
          return {
            ...user,
            balance: user.balance // Use database balance (already corrected)
          };
        })
      );
      
      res.json(usersWithRunningBalance);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  // Admin - Get user bet history
  app.get('/api/admin/users/:userId/bets', isAuthenticated, async (req: any, res) => {
    try {
      const adminUserId = (req.session as any).userId;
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
      const adminUserId = (req.session as any).userId;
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

  // Admin - Get user bets (for user history modal)
  app.get('/api/admin/user-bets', isAuthenticated, async (req: any, res) => {
    try {
      const adminUserId = (req.session as any).userId;
      const adminUser = await storage.getUser(adminUserId);
      
      if (!adminUser?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const userId = req.query.userId as string;
      if (!userId) {
        return res.status(400).json({ message: "User ID is required" });
      }

      const bets = await storage.getUserBets(userId, 50); // Get last 50 bets
      
      // Enhance bets with draw date information
      const betsWithDrawInfo = await Promise.all(
        bets.map(async (bet) => {
          const draw = await storage.getDrawById(bet.drawId);
          return {
            ...bet,
            drawDate: draw?.drawDate || bet.createdAt, // Use draw date if available, fallback to bet creation date
            drawTime: draw?.drawTime || "N/A"
          };
        })
      );
      
      res.json(betsWithDrawInfo);
    } catch (error) {
      console.error("Error fetching user bets:", error);
      res.status(500).json({ message: "Failed to fetch user bets" });
    }
  });

  // Admin - Get user transactions (for user history modal)
  app.get('/api/admin/user-transactions', isAuthenticated, async (req: any, res) => {
    try {
      const adminUserId = (req.session as any).userId;
      const adminUser = await storage.getUser(adminUserId);
      
      if (!adminUser?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const userId = req.query.userId as string;
      const type = req.query.type as string;
      
      if (!userId || !type) {
        return res.status(400).json({ message: "User ID and type are required" });
      }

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

  // Admin - Get user balance summary (simplified version)
  app.get('/api/admin/user-balance-summary', isAuthenticated, async (req: any, res) => {
    try {
      console.log('[BALANCE_SUMMARY] API called');
      
      const adminUserId = (req.session as any).userId;
      const adminUser = await storage.getUser(adminUserId);
      
      if (!adminUser?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const userId = req.query.userId as string;
      if (!userId) {
        return res.status(400).json({ message: "User ID is required" });
      }

      // Disable caching to ensure fresh balance calculations
      res.set({
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      });

      // Get user
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Get transactions for this specific user (optimized)
      console.log('[BALANCE_SUMMARY] Getting user transactions...');
      const userTransactions = await storage.getUserTransactions(userId, 500); // Limit to recent 500
      
      // Get bets for this user (optimized)
      console.log('[BALANCE_SUMMARY] Getting user bets...');
      const userBets = await storage.getUserBets(userId, 200); // Limit to recent 200

      // Calculate totals
      let totalDeposits = 0;
      let totalWithdrawalsCompleted = 0;
      let totalWithdrawalsPending = 0;
      let totalAdjustments = 0;
      let totalBetWins = 0;
      let totalRefunds = 0;
      let totalBetLossesCompleted = 0;
      let totalPendingBets = 0;

      // Process transactions - MATCH EXACT DATABASE CALCULATION LOGIC
      userTransactions.forEach(transaction => {
        const amount = parseFloat(transaction.amount || '0');
        
        if (transaction.type === 'deposit' && (transaction.status === 'approved' || transaction.status === 'completed')) {
          totalDeposits += amount;
        } else if (transaction.type === 'withdrawal' && transaction.status === 'approved') {
          totalWithdrawalsCompleted += amount; // Already negative
        } else if (transaction.type === 'withdrawal' && transaction.status === 'pending') {
          totalWithdrawalsPending += amount; // Already negative
        } else if (transaction.type === 'withdrawal' && transaction.status === 'rejected') {
          // Rejected withdrawals: ignore for balance calculation since they were refunded
        } else if (['admin_credit', 'admin_debit', 'admin_adjustment', 'wallet_adjustment'].includes(transaction.type) && transaction.status === 'completed') {
          totalAdjustments += amount;
        } else if (transaction.type === 'bet' && transaction.status === 'completed') {
          totalBetLossesCompleted += amount; // Already negative
        } else if (transaction.type === 'refund' && transaction.status === 'completed') {
          totalRefunds += amount;
        } else if (transaction.type === 'win' && transaction.status === 'completed') {
          totalBetWins += amount;
        }
      });

      // Process bets for pending only (wins are already counted from win transactions to avoid double-counting)
      userBets.forEach((bet: any) => {
        const betAmount = parseFloat(bet.amount || '0');
        
        // Don't double-count wins here - they're already counted from win transactions above
        // Also exclude refunded bets (where actualWin equals bet amount)
        if (bet.isWinner === null) {
          const actualWin = parseFloat(bet.actualWin || '0');
          const isRefunded = actualWin === betAmount; // Refunded bets have actualWin = bet amount
          
          if (!isRefunded) {
            totalPendingBets += betAmount;
          }
        }
      });

      // Create transaction timeline
      const allActivityItems: any[] = [];

      // Add transactions
      userTransactions.forEach(transaction => {
        const amount = parseFloat(transaction.amount || '0');
        let type = transaction.type;
        let description = transaction.description || 'No description';
        
        if (transaction.type === 'deposit' && (transaction.status === 'approved' || transaction.status === 'completed')) {
          type = 'deposit';
          description = `Deposit: ${description}`;
        } else if (transaction.type === 'withdrawal' && (transaction.status === 'completed' || transaction.status === 'approved')) {
          // Only show completed/approved withdrawals in chronological timeline
          type = 'withdrawal';
          description = `Withdrawal (Completed): ${description}`;
        } else if (['admin_credit', 'admin_debit', 'admin_adjustment', 'wallet_adjustment'].includes(transaction.type) && transaction.status === 'completed') {
          type = 'adjustment';
          description = transaction.type === 'admin_credit' ? `Admin credit: ${description}` : 
                       transaction.type === 'admin_debit' ? `Admin debit: ${description}` : 
                       `Admin adjustment: ${description}`;
        } else if (transaction.type === 'bet' && transaction.status === 'completed') {
          // Find the corresponding bet to determine if it was won, lost, or is still pending
          const betId = description.match(/bet #(\d+)/)?.[1];
          const correspondingBet = betId ? userBets.find(bet => bet.id.toString() === betId) : null;
          
          if (correspondingBet) {
            if (correspondingBet.isWinner === false) {
              // Only show as bet_loss if the bet actually lost
              type = 'bet_loss';
              description = `Bet placed (Lost): ${description}`;
            } else if (correspondingBet.isWinner === null) {
              // Skip pending bets from chronological display
              return;
            } else {
              // For wins, skip here as they're already shown as 'win' transactions
              return;
            }
          } else {
            // If we can't find the bet, assume it's a loss for backwards compatibility
            type = 'bet_loss';
            description = `Bet placed: ${description}`;
          }
        } else if (transaction.type === 'refund' && transaction.status === 'completed') {
          // Skip automatic refunds for rejected withdrawals since we also skip the rejected withdrawals
          if (description && description.includes('Automated refund for rejected withdrawal')) {
            return; // Skip automatic refunds for rejected withdrawals
          }
          type = 'refund';
          description = `Refund: ${description}`;
        } else if (transaction.type === 'win' && transaction.status === 'completed') {
          type = 'bet_win';
          description = `Bet win: ${description}`;
        } else {
          return; // Skip other transaction types (including pending/rejected withdrawals)
        }

        // Calculate display amount - admin_debit should show as negative
        let displayAmount = amount;
        let balanceImpact = amount;
        
        if (transaction.type === 'admin_debit') {
          displayAmount = -Math.abs(amount); // Ensure admin debits show as negative
          balanceImpact = -Math.abs(amount); // Admin debits should also reduce the running balance
        }

        allActivityItems.push({
          date: transaction.createdAt,
          type,
          description,
          amount: displayAmount, // Show correct sign for display
          balanceImpact: balanceImpact, // Use correct amount for balance calculation
          originalAmount: amount // Keep original amount for display purposes
        });
      });

      // Don't add bet wins here - they're already included as 'win' transactions above
      // This prevents double-counting wins in the transaction timeline

      // Sort by date and calculate running balance
      allActivityItems.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      
      let runningBalance = 0;
      allActivityItems.forEach((item, index) => {
        runningBalance += item.balanceImpact;
        item.runningBalance = Math.round(runningBalance * 100) / 100;
      });

      // Calculate what balance should be
      const calculatedBalance = totalDeposits + totalBetWins + totalRefunds + totalAdjustments + totalWithdrawalsCompleted + totalWithdrawalsPending + totalBetLossesCompleted;
      
      // Use database balance as the source of truth (it's already been corrected)
      console.log('[BALANCE_SUMMARY] Sending response with transaction data');
      res.json({
        currentBalance: parseFloat(user.balance || '0'), // Use database balance (already corrected)
        calculatedBalance: parseFloat(user.balance || '0'), // Same as current balance
        totalDeposits: Math.round(totalDeposits * 100) / 100,
        totalWithdrawalsCompleted: Math.round(totalWithdrawalsCompleted * 100) / 100,
        totalWithdrawalsPending: Math.round(totalWithdrawalsPending * 100) / 100,
        totalBetWins: Math.round(totalBetWins * 100) / 100,
        totalRefunds: Math.round(totalRefunds * 100) / 100,
        totalBetLossesCompleted: Math.round(totalBetLossesCompleted * 100) / 100,
        totalAdjustments: Math.round(totalAdjustments * 100) / 100,
        totalPendingBets: Math.round(totalPendingBets * 100) / 100,
        allTransactions: allActivityItems.reverse() // Show newest first
      });
    } catch (error) {
      console.error('[BALANCE_SUMMARY] Error:', error);
      res.status(500).json({ message: "Failed to fetch balance summary" });
    }
  });



  // Admin - Get user wallet adjustments (for user history modal)
  app.get('/api/admin/user-wallet-adjustments', isAuthenticated, async (req: any, res) => {
    try {
      const adminUserId = (req.session as any).userId;
      const adminUser = await storage.getUser(adminUserId);
      
      if (!adminUser?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const userId = req.query.userId as string;
      
      if (!userId) {
        return res.status(400).json({ message: "User ID is required" });
      }

      const allTransactions = await storage.getAllTransactions();
      const walletAdjustments = allTransactions
        .filter(t => t.userId === userId && ['admin_credit', 'admin_debit', 'admin_adjustment', 'wallet_adjustment'].includes(t.type))
        .slice(0, 50) // Get last 50 adjustments
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      
      res.json(walletAdjustments);
    } catch (error) {
      console.error("Error fetching wallet adjustments:", error);
      res.status(500).json({ message: "Failed to fetch wallet adjustments" });
    }
  });

  // Admin - Get all transactions (deposits and withdrawals)
  app.get('/api/admin/transactions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { date, type, search, showAll } = req.query;
      let transactions = await storage.getAllTransactions();
      
      // Filter by date (default to today if not specified and showAll is not true)
      if (!showAll) {
        const filterDate = date || new Date().toISOString().split('T')[0];
        transactions = transactions.filter(transaction => {
          const transactionDate = new Date(transaction.createdAt).toISOString().split('T')[0];
          return transactionDate === filterDate;
        });
      }
      
      // Filter by type (deposit, withdrawal, etc.)
      if (type && type !== 'all') {
        transactions = transactions.filter(transaction => transaction.type === type);
      }
      
      // Add user information to each transaction
      const transactionsWithUsers = await Promise.all(
        transactions.map(async (transaction) => {
          const transactionUser = await storage.getUser(transaction.userId);
          return {
            ...transaction,
            userEmail: transactionUser?.email || 'Unknown',
            username: transactionUser?.username || 'Unknown',
            fullName: transactionUser?.fullName || 'Unknown'
          };
        })
      );
      
      // Filter by search term (username, fullName, or userId)
      let filteredTransactions = transactionsWithUsers;
      if (search) {
        const searchTerm = search.toLowerCase();
        filteredTransactions = transactionsWithUsers.filter(transaction => 
          transaction.username.toLowerCase().includes(searchTerm) ||
          transaction.fullName.toLowerCase().includes(searchTerm) ||
          transaction.userId.includes(searchTerm)
        );
      }
      
      res.json(filteredTransactions);
    } catch (error) {
      console.error("Error fetching transactions:", error);
      res.status(500).json({ message: "Failed to fetch transactions" });
    }
  });

  // Admin - Update user balance
  app.post('/api/admin/users/:userId/balance', isAuthenticated, async (req: any, res) => {
    try {
      const adminUserId = (req.session as any).userId;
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

  // Admin - Fix ALL user balances using running balance calculation
  app.post('/api/admin/fix-all-balances', isAuthenticated, async (req: any, res) => {
    try {
      const adminUserId = (req.session as any).userId;
      const adminUser = await storage.getUser(adminUserId);
      
      if (!adminUser?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      console.log('🔧 COMPREHENSIVE BALANCE REPAIR - Starting running balance fix for ALL users');
      
      // Get all non-admin users  
      const allUsers = await storage.getAllUsers();
      
      console.log(`📊 Found ${allUsers.length} users to process`);
      
      let fixedCount = 0;
      let totalDiscrepancies = 0;
      const results = [];
      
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
            
            results.push({
              username: user.username,
              id: user.id,
              previousBalance: currentBalance,
              newBalance: correctBalance,
              discrepancy: discrepancy.toFixed(2),
              status: 'FIXED'
            });
          } else {
            console.log(`   ✅ CORRECT: ${user.username} balance is accurate (₹${correctBalance})`);
            results.push({
              username: user.username,
              id: user.id,
              previousBalance: currentBalance,
              newBalance: correctBalance,
              discrepancy: '0.00',
              status: 'CORRECT'
            });
          }
          
        } catch (error) {
          console.error(`   ❌ ERROR processing user ${user.username}:`, error);
          results.push({
            username: user.username,
            id: user.id,
            previousBalance: user.balance,
            newBalance: 'ERROR',
            discrepancy: '0.00',
            status: 'ERROR',
            error: error.message
          });
        }
      }
      
      console.log('\n🎉 BALANCE REPAIR COMPLETE');
      console.log(`   Users processed: ${allUsers.length}`);
      console.log(`   Users fixed: ${fixedCount}`);
      console.log(`   Total discrepancies resolved: ₹${totalDiscrepancies.toFixed(2)}`);
      console.log(`   Users already correct: ${allUsers.length - fixedCount}`);
      
      res.json({
        success: true,
        message: 'Balance repair completed successfully',
        summary: {
          usersProcessed: allUsers.length,
          usersFixed: fixedCount,
          usersAlreadyCorrect: allUsers.length - fixedCount,
          totalDiscrepanciesResolved: totalDiscrepancies.toFixed(2)
        },
        results: results
      });
      
    } catch (error) {
      console.error('💥 CRITICAL ERROR in balance repair:', error);
      res.status(500).json({ 
        success: false,
        message: 'Failed to repair balances', 
        error: error.message 
      });
    }
  });

  // Admin - Verify and fix user balance 
  app.post('/api/admin/verify-balance/:userId', isAuthenticated, async (req: any, res) => {
    try {
      const adminUserId = (req.session as any).userId;
      const adminUser = await storage.getUser(adminUserId);
      
      if (!adminUser?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { userId } = req.params;
      const balanceCheck = await storage.verifyAndFixUserBalance(userId);
      
      res.json({
        message: balanceCheck.wasFixed ? "Balance was corrected" : "Balance is accurate",
        ...balanceCheck
      });
    } catch (error) {
      console.error("Error verifying balance:", error);
      res.status(500).json({ message: "Failed to verify balance" });
    }
  });

  // Admin - Get calculated balance for user
  app.get('/api/admin/calculate-balance/:userId', isAuthenticated, async (req: any, res) => {
    try {
      const adminUserId = (req.session as any).userId;
      const adminUser = await storage.getUser(adminUserId);
      
      if (!adminUser?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { userId } = req.params;
      const user = await storage.getUser(userId);
      const calculatedBalance = await storage.calculateUserBalanceFromTransactions(userId);
      
      res.json({
        userId,
        currentBalance: user?.balance || "0.00",
        calculatedBalance,
        needsCorrection: user?.balance !== calculatedBalance
      });
    } catch (error) {
      console.error("Error calculating balance:", error);
      res.status(500).json({ message: "Failed to calculate balance" });
    }
  });

  // Admin - Update transaction status (approve/reject deposits and withdrawals)
  app.post('/api/admin/transactions/status', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUser(userId);
      
      requireFullAdmin(user);

      const { transactionId, status, userId: targetUserId, amount, type } = req.body;
      
      console.log(`[WITHDRAWAL_DEBUG] Received transaction status update:`, {
        transactionId, status, targetUserId, amount, type
      });
      
      if (!transactionId || !status) {
        return res.status(400).json({ message: "Transaction ID and status are required" });
      }

      // Update transaction status
      await storage.updateTransactionStatus(transactionId, status);
      
      // GUARANTEED REFUND SYSTEM: Process refund after status update
      if (status === 'rejected' && type === 'withdrawal') {
        console.log(`[GUARANTEED_REFUND] Processing automatic refund for rejected withdrawal #${transactionId}`);
        const { refundService } = await import('./refund-service');
        const refunded = await refundService.processWithdrawalRefund(transactionId);
        console.log(`[GUARANTEED_REFUND] Refund ${refunded ? 'SUCCESS' : 'SKIPPED'} for transaction #${transactionId}`);
      }

      // CRITICAL: Handle withdrawal rejections - MUST refund the money immediately
      console.log(`[WITHDRAWAL_DEBUG] Checking refund conditions: status=${status}, type=${type}, targetUserId=${targetUserId}, amount=${amount}`);
      console.log(`[WITHDRAWAL_DEBUG] Checking if status === 'rejected': ${status === 'rejected'}`);
      console.log(`[WITHDRAWAL_DEBUG] Checking if type === 'withdrawal': ${type === 'withdrawal'}`);
      
      if (status === 'rejected' && type === 'withdrawal') {
        console.log(`[WITHDRAWAL_DEBUG] ✅ REFUND CONDITIONS MET - Processing automated refund for transaction ${transactionId}`);
        
        // Get the original transaction to ensure we have the correct user and amount
        const originalTransaction = await storage.getTransactionById(transactionId);
        console.log(`[WITHDRAWAL_DEBUG] Original transaction:`, originalTransaction);
        
        if (originalTransaction && originalTransaction.type === 'withdrawal') {
          const refundAmount = Math.abs(parseFloat(originalTransaction.amount));
          console.log(`[WITHDRAWAL_REFUND] ✅ CREATING ₹${refundAmount} AUTOMATED REFUND for rejected withdrawal ${transactionId}`);
        
          try {
            // Create refund transaction to return the money
            await storage.createTransaction(originalTransaction.userId, {
              type: 'refund',
              amount: refundAmount.toString(),
              status: 'completed',
              description: `Automated refund for rejected withdrawal #${transactionId}`
            });
            
            // Immediately restore the user's balance
            const user = await storage.getUser(originalTransaction.userId);
            const currentBalance = parseFloat(user?.balance || "0");
            const newBalance = (currentBalance + refundAmount).toFixed(2);
            
            await storage.updateUserBalance(originalTransaction.userId, newBalance);
            console.log(`[WITHDRAWAL_REFUND] ✅ AUTOMATED REFUND COMPLETE - User ${originalTransaction.userId} refunded ₹${refundAmount}, balance: ${currentBalance} + ${refundAmount} = ${newBalance}`);
          } catch (refundError) {
            console.error(`[WITHDRAWAL_REFUND] ❌ AUTOMATED REFUND FAILED:`, refundError);
          }
        } else {
          console.log(`[WITHDRAWAL_DEBUG] ❌ Transaction not found or not a withdrawal: ${originalTransaction?.type}`);
        }
      } else {
        console.log(`[WITHDRAWAL_DEBUG] ❌ Refund conditions NOT met - no automated refund will be created`);
      }

      // Update balance for deposit approvals only (withdrawals handle their own balance)
      if (status === 'completed' && type === 'deposit' && targetUserId && amount) {
        console.log(`[ADMIN_APPROVAL] Admin ${userId} approved deposit ${transactionId} for user ${targetUserId}`);
        
        // Add the deposit amount to user balance
        const user = await storage.getUser(targetUserId);
        const currentBalance = parseFloat(user?.balance || "0");
        const depositAmount = parseFloat(amount.toString());
        const newBalance = (currentBalance + depositAmount).toFixed(2);
        
        await storage.updateUserBalance(targetUserId, newBalance);
        console.log(`[AUDIT] Admin ${userId} approved deposit ${transactionId} - User ${targetUserId} balance: ${currentBalance} + ${depositAmount} = ${newBalance}`);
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
      const adminUserId = (req.session as any).userId;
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

      // CRITICAL SAFETY: Handle different transaction types - recalculate balance from transactions
      if (status === 'completed' || status === 'rejected') {
        console.log(`[LEGACY_APPROVAL] Admin ${adminUserId} ${status} transaction ${transactionId} for user ${transaction.userId}`);
        
        // Always recalculate balance from all transactions instead of adding/subtracting
        const correctBalance = await storage.calculateUserBalanceFromTransactions(transaction.userId);
        await storage.updateUserBalance(transaction.userId, correctBalance);
        
        console.log(`[LEGACY_APPROVAL] Balance recalculated for user ${transaction.userId}: ${correctBalance}`);
      }

      await storage.updateTransactionStatus(parseInt(transactionId), status);
      res.json({ message: "Transaction status updated successfully" });
    } catch (error) {
      console.error("Error updating transaction status:", error);
      res.status(500).json({ message: "Failed to update transaction status" });
    }
  });

  // Payment methods endpoints
  app.get("/api/payment-methods", async (req, res) => {
    try {
      const paymentMethods = await storage.getPaymentMethods();
      res.json(paymentMethods);
    } catch (error) {
      console.error("Error fetching payment methods:", error);
      res.status(500).json({ message: "Failed to fetch payment methods" });
    }
  });

  app.post("/api/payment-methods", isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser((req.session as any).userId);
      requireFullAdmin(user);

      const paymentMethod = await storage.createPaymentMethod(req.body);
      res.json(paymentMethod);
    } catch (error) {
      console.error("Error creating payment method:", error);
      res.status(500).json({ message: "Failed to create payment method" });
    }
  });

  app.put("/api/payment-methods/:id", isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser((req.session as any).userId);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const id = parseInt(req.params.id);
      await storage.updatePaymentMethod(id, req.body);
      res.json({ message: "Payment method updated successfully" });
    } catch (error) {
      console.error("Error updating payment method:", error);
      res.status(500).json({ message: "Failed to update payment method" });
    }
  });

  app.delete("/api/payment-methods/:id", isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser((req.session as any).userId);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const id = parseInt(req.params.id);
      await storage.deletePaymentMethod(id);
      res.json({ message: "Payment method deleted successfully" });
    } catch (error) {
      console.error("Error deleting payment method:", error);
      res.status(500).json({ message: "Failed to delete payment method" });
    }
  });

  // Admin - Get referral overview
  app.get('/api/admin/referral-overview', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUser(userId);
      
      requireAnyAdmin(user);

      // Disable caching for this endpoint since commission data changes frequently
      res.set({
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      });

      // Get all users who were referred by others
      const referredUsers = await storage.getAllUsersWithReferrers();
      
      // Get detailed referral information
      const referralDetails = [];
      for (const referredUser of referredUsers) {
        if (referredUser.referredBy) {
          // Get referrer information
          const referrer = await storage.getUser(referredUser.referredBy);
          
          // Get referred user's deposits
          const deposits = await storage.getUserDeposits(referredUser.id);
          const totalDeposits = deposits.reduce((sum, deposit) => 
            deposit.status === 'completed' ? sum + parseFloat(deposit.amount) : sum, 0
          );
          
          // Get referred user's bets
          const userBets = await storage.getUserBets(referredUser.id);
          const processedBets = userBets.filter(bet => bet.isWinner !== null);
          const wonBets = processedBets.filter(bet => bet.isWinner === true);
          const lostBets = processedBets.filter(bet => bet.isWinner === false);
          
          const totalBetAmount = processedBets.reduce((sum, bet) => sum + parseFloat(bet.amount), 0);
          const totalWinAmount = wonBets.reduce((sum, bet) => sum + parseFloat(bet.amount), 0);
          const totalLossAmount = lostBets.reduce((sum, bet) => sum + parseFloat(bet.amount), 0);
          
          // Get commissions earned from this referral
          const commissions = await storage.getReferralCommissionsByUser(referrer?.id || '', referredUser.id);
          const totalCommissions = commissions
            .filter(commission => commission.status === 'completed')
            .reduce((sum, commission) => sum + parseFloat(commission.commissionAmount), 0);
          
          referralDetails.push({
            referrer: {
              id: referrer?.id,
              username: referrer?.username,
              fullName: referrer?.fullName,
              referralCode: referrer?.referralCode,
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
              totalCount: processedBets.length,
              wins: {
                total: totalWinAmount.toFixed(2),
                count: wonBets.length
              },
              losses: {
                total: totalLossAmount.toFixed(2),
                count: lostBets.length
              }
            },
            deposits: {
              total: totalDeposits.toFixed(2),
              count: deposits.filter(d => d.status === 'completed').length,
              transactions: deposits
            },
            commissions: {
              total: totalCommissions.toFixed(2),
              count: commissions.length,
              details: commissions
            }
          });
        }
      }

      res.json(referralDetails);
    } catch (error) {
      console.error("Error fetching referral overview:", error);
      res.status(500).json({ message: "Failed to fetch referral overview" });
    }
  });

  // Admin - Get detailed bets for a specific draw
  app.get('/api/admin/draws/:drawId/bets', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const drawId = parseInt(req.params.drawId);
      const bets = await storage.getBetsByDrawId(drawId);
      
      // Get user details for each bet
      const betDetails = [];
      for (const bet of bets) {
        const betUser = await storage.getUser(bet.userId);
        betDetails.push({
          ...bet,
          user: {
            id: betUser?.id,
            username: betUser?.username,
            fullName: betUser?.fullName,
            mobileNumber: betUser?.mobileNumber
          }
        });
      }

      res.json(betDetails);
    } catch (error) {
      console.error("Error fetching draw bets:", error);
      res.status(500).json({ message: "Failed to fetch draw bets" });
    }
  });

  // SAFETY: Balance audit endpoints to prevent future balance calculation bugs
  // PRODUCTION: Balance monitoring system for hundreds of users (admin only)
  app.get('/api/admin/balance-audit', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      console.log('[PRODUCTION_AUDIT] Starting comprehensive balance audit for all users');
      const allUsers = await storage.getAllUsers();
      const auditResults = [];
      let criticalErrors = 0;
      let autoFixedCount = 0;

      for (const userToCheck of allUsers) {
        try {
          const calculatedBalance = await storage.calculateUserBalanceFromTransactions(userToCheck.id);
          const discrepancy = userToCheck.balance !== calculatedBalance;
          
          if (discrepancy) {
            criticalErrors++;
            const difference = (parseFloat(userToCheck.balance) - parseFloat(calculatedBalance)).toFixed(2);
            
            // CRITICAL: Auto-fix balance discrepancies for production stability
            console.log(`[CRITICAL] User ${userToCheck.id} balance ERROR: ${userToCheck.balance} -> ${calculatedBalance} (diff: ${difference})`);
            await storage.updateUserBalance(userToCheck.id, calculatedBalance);
            autoFixedCount++;
            console.log(`[AUTO_FIX] User ${userToCheck.id} balance corrected automatically`);
          }
          
          auditResults.push({
            userId: userToCheck.id,
            username: userToCheck.username,
            email: userToCheck.email,
            previousBalance: userToCheck.balance,
            calculatedBalance,
            discrepancy,
            autoFixed: discrepancy,
            difference: discrepancy ? (parseFloat(userToCheck.balance) - parseFloat(calculatedBalance)).toFixed(2) : '0.00'
          });
        } catch (error) {
          console.error(`[AUDIT_ERROR] Failed to process user ${userToCheck.id}:`, error);
          auditResults.push({
            userId: userToCheck.id,
            username: userToCheck.username,
            email: userToCheck.email,
            error: error instanceof Error ? error.message : 'Processing failed',
            discrepancy: true,
            autoFixed: false
          });
        }
      }

      console.log(`[PRODUCTION_AUDIT] COMPLETE: ${autoFixedCount}/${allUsers.length} users auto-corrected, ${criticalErrors} critical errors found`);

      res.json({
        totalUsers: allUsers.length,
        criticalErrors,
        autoFixedUsers: autoFixedCount,
        auditResults,
        timestamp: new Date().toISOString(),
        status: criticalErrors > 0 ? 'ERRORS_FOUND_AND_FIXED' : 'ALL_BALANCES_CORRECT'
      });
    } catch (error) {
      console.error("Error performing balance audit:", error);
      res.status(500).json({ message: "Failed to perform balance audit" });
    }
  });

  // SAFETY: Fix all balance discrepancies 
  app.post('/api/admin/fix-all-balances', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      console.log(`[BALANCE_FIX] Admin ${userId} initiated system-wide balance fix`);
      const allUsers = await storage.getAllUsers();
      const fixResults = [];

      for (const userToFix of allUsers) {
        const result = await storage.verifyAndFixUserBalance(userToFix.id);
        if (result.wasFixed) {
          fixResults.push({
            userId: userToFix.id,
            email: userToFix.email,
            previousBalance: result.previousBalance,
            correctedBalance: result.calculatedBalance
          });
        }
      }

      console.log(`[BALANCE_FIX] Fixed ${fixResults.length} balance discrepancies`);

      res.json({
        message: `Fixed ${fixResults.length} balance discrepancies`,
        fixedUsers: fixResults,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error("Error fixing balances:", error);
      res.status(500).json({ message: "Failed to fix balances" });
    }
  });

  // Update payment method (freeze/unfreeze)
  app.put('/api/payment-methods/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { id } = req.params;
      const { isFrozen, ...otherUpdates } = req.body;

      const updatedPaymentMethod = await storage.updatePaymentMethod(parseInt(id), {
        isFrozen: isFrozen !== undefined ? isFrozen : undefined,
        ...otherUpdates
      });

      res.json({
        message: "Payment method updated successfully",
        paymentMethod: updatedPaymentMethod
      });
    } catch (error) {
      console.error("Error updating payment method:", error);
      res.status(500).json({ message: "Failed to update payment method" });
    }
  });

  // Track deposit amount on payment method
  app.post('/api/payment-methods/:id/deposit', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { id } = req.params;
      const { amount } = req.body;

      if (!amount || parseFloat(amount) <= 0) {
        return res.status(400).json({ message: "Valid amount is required" });
      }

      await storage.updatePaymentMethodDailyDeposit(parseInt(id), amount);

      res.json({
        message: "Payment method deposit updated successfully"
      });
    } catch (error) {
      console.error("Error updating payment method deposit:", error);
      res.status(500).json({ message: "Failed to update payment method deposit" });
    }
  });

  // Get active payment method for deposits
  app.get('/api/payment-methods/active/:type', async (req: any, res) => {
    try {
      const { type } = req.params;
      
      if (type !== 'bank' && type !== 'upi') {
        return res.status(400).json({ message: "Invalid payment method type" });
      }

      const activeMethod = await storage.getActivePaymentMethod(type);
      
      if (!activeMethod) {
        return res.status(404).json({ message: "No active payment method available" });
      }

      res.json(activeMethod);
    } catch (error) {
      console.error("Error getting active payment method:", error);
      res.status(500).json({ message: "Failed to get active payment method" });
    }
  });

  // System settings routes
  app.get('/api/admin/settings', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const showBankTransfer = await storage.getSystemSetting('show_bank_transfer') || 'true';
      res.json({ showBankTransfer: showBankTransfer === 'true' });
    } catch (error) {
      console.error("Error fetching settings:", error);
      res.status(500).json({ message: "Failed to fetch settings" });
    }
  });

  app.post('/api/admin/settings', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { showBankTransfer } = req.body;
      await storage.setSystemSetting('show_bank_transfer', showBankTransfer.toString(), 'Show/hide bank transfer option for users');
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error updating settings:", error);
      res.status(500).json({ message: "Failed to update settings" });
    }
  });

  // Wallet management routes
  app.post('/api/admin/wallet/update', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { userId: targetUserId, amount, type, description } = req.body;
      
      if (!targetUserId || !amount || !type) {
        return res.status(400).json({ message: "User ID, amount, and type are required" });
      }

      await storage.updateUserBalanceAdmin(targetUserId, amount, type, description || `Admin ${type}: ₹${amount}`);
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error updating wallet:", error);
      res.status(500).json({ message: error.message || "Failed to update wallet" });
    }
  });

  // Admin - Update UTR number for a transaction
  app.put('/api/admin/transactions/:id/utr', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const transactionId = parseInt(req.params.id);
      const { utrNumber } = req.body;

      if (!transactionId) {
        return res.status(400).json({ error: 'Transaction ID is required' });
      }

      await storage.updateTransactionUtr(transactionId, utrNumber || '');
      
      res.json({ message: 'UTR number updated successfully' });
    } catch (error) {
      console.error('Error updating UTR number:', error);
      res.status(500).json({ error: 'Failed to update UTR number' });
    }
  });

  app.put('/api/admin/transactions/:id/description', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const transactionId = parseInt(req.params.id);
      const { description } = req.body;

      if (!transactionId) {
        return res.status(400).json({ error: 'Transaction ID is required' });
      }

      await storage.updateTransactionDescription(transactionId, description || '');
      
      res.json({ message: 'Transaction description updated successfully' });
    } catch (error) {
      console.error('Error updating transaction description:', error);
      res.status(500).json({ error: 'Failed to update transaction description' });
    }
  });

  // WhatsApp settings routes
  app.get('/api/admin/whatsapp', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const setting = await storage.getSystemSetting('whatsapp_number');
      res.json({ phoneNumber: setting || '' });
    } catch (error) {
      console.error("Error fetching WhatsApp number:", error);
      res.status(500).json({ message: "Failed to fetch WhatsApp number" });
    }
  });

  app.post('/api/admin/whatsapp', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { phoneNumber } = req.body;
      
      if (!phoneNumber) {
        return res.status(400).json({ message: "Phone number is required" });
      }

      await storage.setSystemSetting('whatsapp_number', phoneNumber, 'WhatsApp number for chat support');
      res.json({ message: "WhatsApp number updated successfully" });
    } catch (error) {
      console.error("Error updating WhatsApp number:", error);
      res.status(500).json({ message: "Failed to update WhatsApp number" });
    }
  });

  // Referral system routes
  // Get user referral stats
  app.get('/api/referrals/stats', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const stats = await storage.getUserReferralStats(userId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching referral stats:", error);
      res.status(500).json({ message: "Failed to fetch referral stats" });
    }
  });

  // Generate referral code
  app.post('/api/referrals/generate-code', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const referralCode = await storage.generateReferralCode(userId);
      res.json({ referralCode });
    } catch (error) {
      console.error("Error generating referral code:", error);
      res.status(500).json({ message: "Failed to generate referral code" });
    }
  });

  // Apply referral code
  app.post('/api/referrals/apply-code', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const { referralCode } = req.body;
      
      if (!referralCode) {
        return res.status(400).json({ message: "Referral code is required" });
      }

      const success = await storage.applyReferralCode(userId, referralCode);
      
      if (success) {
        res.json({ message: "Referral code applied successfully!" });
      } else {
        res.status(400).json({ message: "Invalid referral code or already applied" });
      }
    } catch (error) {
      console.error("Error applying referral code:", error);
      res.status(500).json({ message: "Failed to apply referral code" });
    }
  });

  // Get referral commissions history (including withdrawals)
  app.get('/api/referrals/commissions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
      
      // Get regular commissions
      const commissions = await storage.getReferralCommissions(userId, limit);
      
      // Get commission withdrawals
      const withdrawals = await storage.getCommissionWithdrawals(userId);
      
      // Combine and sort by date (most recent first)
      const allTransactions = [...commissions, ...withdrawals].sort((a, b) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      
      res.json(allTransactions.slice(0, limit));
    } catch (error) {
      console.error("Error fetching referral commissions:", error);
      res.status(500).json({ message: "Failed to fetch referral commissions" });
    }
  });

  // Get detailed referral overview for current user
  app.get('/api/referrals/overview', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const referralOverview = await storage.getUserReferralOverview(userId);
      res.json(referralOverview);
    } catch (error) {
      console.error("Error fetching user referral overview:", error);
      res.status(500).json({ message: "Failed to fetch referral overview" });
    }
  });

  // Admin: Process referral commission
  app.post('/api/admin/referrals/process-commission/:commissionId', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const commissionId = parseInt(req.params.commissionId);
      await storage.processReferralCommission(commissionId);
      
      res.json({ message: "Referral commission processed successfully" });
    } catch (error) {
      console.error("Error processing referral commission:", error);
      res.status(500).json({ message: "Failed to process referral commission" });
    }
  });

  // Admin: Process all missing commissions retroactively
  app.post('/api/admin/referrals/process-missing', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      await storage.processAllMissingCommissions();
      
      res.json({ message: "All missing referral commissions processed successfully" });
    } catch (error) {
      console.error("Error processing missing referral commissions:", error);
      res.status(500).json({ message: "Failed to process missing referral commissions" });
    }
  });

  // Admin: Fix commission balance separation (one-time fix)
  app.post('/api/admin/referrals/fix-balance-separation', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      await storage.fixCommissionBalanceSeparation();
      
      res.json({ message: "Commission balance separation fixed successfully" });
    } catch (error) {
      console.error("Error fixing commission balance separation:", error);
      res.status(500).json({ message: "Failed to fix commission balance separation" });
    }
  });

  // User: Withdraw commission
  app.post('/api/referrals/withdraw', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const { amount } = req.body;

      if (!amount || isNaN(amount) || amount <= 0) {
        return res.status(400).json({ message: "Valid withdrawal amount is required" });
      }

      await storage.withdrawCommission(userId, parseFloat(amount));
      
      res.json({ message: "Commission withdrawal request submitted successfully" });
    } catch (error) {
      console.error("Error processing commission withdrawal:", error);
      res.status(400).json({ message: error.message || "Failed to process commission withdrawal" });
    }
  });

  // === DUPLICATE DETECTION SYSTEM ===
  
  // Store device fingerprint when user logs in or registers
  app.post('/api/fingerprint', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const fingerprintData = req.body;

      // Add IP address from request
      fingerprintData.ipAddress = req.ip || req.connection.remoteAddress || 'unknown';

      console.log(`[FINGERPRINT] Storing fingerprint for user ${userId}:`, {
        ipAddress: fingerprintData.ipAddress,
        userAgent: fingerprintData.userAgent?.substring(0, 50) + '...',
        canvasFingerprint: fingerprintData.canvasFingerprint?.substring(0, 20) + '...'
      });

      await storage.createUserFingerprint(userId, fingerprintData);
      
      res.json({ message: "Fingerprint stored successfully" });
    } catch (error) {
      console.error("Error storing fingerprint:", error);
      res.status(500).json({ message: "Failed to store fingerprint" });
    }
  });

  // Test endpoint to manually trigger fingerprint collection for current user
  app.post('/api/test-fingerprint', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      
      // Create a test fingerprint entry to simulate fingerprint collection
      const testFingerprint = {
        ipAddress: req.ip || req.connection.remoteAddress || 'test-ip',
        userAgent: req.get('User-Agent') || 'test-agent',
        acceptLanguage: req.get('Accept-Language') || 'en-US',
        timezone: 'Asia/Kolkata',
        screenResolution: '1920x1080',
        colorDepth: 24,
        pixelRatio: 1.0,
        platform: 'test-platform',
        cookiesEnabled: true,
        doNotTrack: false,
        canvasFingerprint: 'test-canvas-' + Math.random().toString(36).substring(7),
        webglFingerprint: 'test-webgl-' + Math.random().toString(36).substring(7),
        audioFingerprint: 'test-audio-' + Math.random().toString(36).substring(7),
        fontsAvailable: ['Arial', 'Helvetica', 'Times New Roman'],
        pluginsInstalled: ['PDF Viewer', 'Chrome PDF Viewer'],
        connectionType: 'wifi',
        downlink: 10,
        effectiveType: '4g'
      };

      await storage.createUserFingerprint(userId, testFingerprint);
      
      console.log(`[TEST_FINGERPRINT] Created test fingerprint for user ${userId}`);
      
      res.json({ message: "Test fingerprint created successfully", userId });
    } catch (error) {
      console.error("Error creating test fingerprint:", error);
      res.status(500).json({ message: "Failed to create test fingerprint" });
    }
  });

  // Get user fingerprints (admin only)
  app.get('/api/admin/fingerprints/:userId', isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user;
      requireAnyAdmin(user);

      const { userId } = req.params;
      const fingerprints = await storage.getUserFingerprints(userId);
      
      res.json(fingerprints);
    } catch (error) {
      console.error("Error getting fingerprints:", error);
      res.status(500).json({ message: "Failed to get fingerprints" });
    }
  });

  // Get duplicate analysis for a user (admin only)
  app.get('/api/admin/duplicates/:userId', isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user;
      requireAnyAdmin(user);

      const { userId } = req.params;
      const analysis = await storage.getDuplicateAnalysis(userId);
      
      res.json(analysis);
    } catch (error) {
      console.error("Error getting duplicate analysis:", error);
      res.status(500).json({ message: "Failed to get duplicate analysis" });
    }
  });

  // Analyze user for duplicates (admin only)
  app.post('/api/admin/analyze-duplicates/:userId', isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user;
      requireFullAdmin(user);

      const { userId } = req.params;
      
      // Get user's fingerprints
      const userFingerprints = await storage.getUserFingerprints(userId);
      if (!userFingerprints.length) {
        return res.status(400).json({ message: "No fingerprints found for this user" });
      }

      const latestFingerprint = userFingerprints[0]; // Most recent fingerprint
      
      // Find similar fingerprints
      const similarFingerprints = await storage.findSimilarFingerprints(latestFingerprint);
      
      // Create analysis records for high similarity matches
      const analyses = [];
      for (const similar of similarFingerprints) {
        if (similar.userId !== userId && similar.similarity > 50) {
          // Get the detailed fingerprint data for comparison
          const similarUserFingerprints = await storage.getUserFingerprints(similar.userId);
          const similarFingerprint = similarUserFingerprints[0]; // Most recent

          const analysisData = {
            ipSimilarity: latestFingerprint.ipAddress === (similarFingerprint?.ipAddress) ? 100 : 0,
            deviceSimilarity: similar.similarity,
            behaviorSimilarity: 0, // Can be enhanced later
            passwordSimilarity: 0, // Can be enhanced later
            overallScore: similar.similarity,
            matchedFields: {
              ipAddress: latestFingerprint.ipAddress === (similarFingerprint?.ipAddress),
              userAgent: latestFingerprint.userAgent === (similarFingerprint?.userAgent),
              canvasFingerprint: latestFingerprint.canvasFingerprint === (similarFingerprint?.canvasFingerprint),
              webglFingerprint: latestFingerprint.webglFingerprint === (similarFingerprint?.webglFingerprint),
              screenResolution: latestFingerprint.screenResolution === (similarFingerprint?.screenResolution)
            }
          };

          await storage.createDuplicateAnalysis(userId, similar.userId, analysisData);
          analyses.push({
            suspectedUserId: similar.userId,
            similarity: similar.similarity,
            analysisData
          });
        }
      }
      
      res.json({ 
        message: `Analysis complete. Found ${analyses.length} potential duplicates.`,
        analyses: analyses
      });
    } catch (error) {
      console.error("Error analyzing duplicates:", error);
      res.status(500).json({ message: "Failed to analyze duplicates" });
    }
  });

  // Analyze user for duplicates - alternative endpoint for frontend
  app.get('/api/duplicates/analyze/:userId', isAuthenticated, async (req: any, res) => {
    try {
      const sessionUserId = (req.session as any).userId;
      const user = await storage.getUser(sessionUserId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const userId = req.params.userId;
      const targetUser = await storage.getUser(userId);
      
      if (!targetUser) {
        return res.status(404).json({ message: "User not found" });
      }

      // Get device fingerprints for the target user
      const targetFingerprints = await storage.getUserDeviceFingerprints(userId);
      
      if (!targetFingerprints || targetFingerprints.length === 0) {
        return res.json([]);
      }

      // Get the most recent fingerprint
      const latestFingerprint = targetFingerprints[0];
      
      // Find similar users
      const similarUsers = await storage.findSimilarUsers(userId, 0.7); // 70% similarity threshold
      
      const analyses = [];
      
      for (const similar of similarUsers) {
        const similarUser = await storage.getUser(similar.userId);
        if (similarUser && similarUser.id !== userId) {
          const similarFingerprint = await storage.getUserDeviceFingerprints(similar.userId);
          const mostRecentSimilar = similarFingerprint?.[0];
          
          const analysisData = {
            ipSimilarity: latestFingerprint.ipAddress === (mostRecentSimilar?.ipAddress) ? 100 : 0,
            deviceSimilarity: similar.similarity,
            behaviorSimilarity: 0,
            passwordSimilarity: 0,
            overallScore: similar.similarity,
            matchedFields: {
              ipAddress: latestFingerprint.ipAddress === (mostRecentSimilar?.ipAddress),
              userAgent: latestFingerprint.userAgent === (mostRecentSimilar?.userAgent),
              canvasFingerprint: latestFingerprint.canvasFingerprint === (mostRecentSimilar?.canvasFingerprint),
              webglFingerprint: latestFingerprint.webglFingerprint === (mostRecentSimilar?.webglFingerprint),
              screenResolution: latestFingerprint.screenResolution === (mostRecentSimilar?.screenResolution)
            }
          };

          analyses.push({
            suspiciousUser: similarUser,
            analysis: analysisData
          });
        }
      }
      
      res.json(analyses);
    } catch (error) {
      console.error("Error analyzing duplicates:", error);
      res.status(500).json({ message: "Failed to analyze duplicates" });
    }
  });

  // Update duplicate analysis review (admin only)
  app.post('/api/admin/duplicates/:analysisId/review', isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user;
      requireFullAdmin(user);

      const { analysisId } = req.params;
      const { actionTaken, notes } = req.body;

      await storage.updateDuplicateAnalysisReview(
        parseInt(analysisId),
        user.username,
        actionTaken,
        notes
      );
      
      res.json({ message: "Review updated successfully" });
    } catch (error) {
      console.error("Error updating duplicate analysis review:", error);
      res.status(500).json({ message: "Failed to update review" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
