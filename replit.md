# Royal Casino - Satta Matka Application

## Overview
Royal Casino is a premium Satta Matka (number betting) web application designed to provide users with a modern, elegant, and secure platform for placing bets on daily number draws. The project's vision is to create a leading online lottery experience, offering various betting types (exact match, box match, last digit) through a sophisticated, casino-themed interface. This application aims to capture a significant share of the online betting market by combining robust backend functionality with a highly intuitive and visually appealing user experience.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### UI/UX Decisions
The application features an elegant casino-themed interface, drawing inspiration from professional roulette games. This includes a custom casino color scheme, green felt betting tables with gold borders, realistic 3D casino chips, professional roulette-style number buttons with hover animations, and sophisticated typography. The user interface is designed for a seamless, step-by-step betting workflow, maintaining a premium aesthetic. **Admin Panel Modal Fix (Aug 15, 2025)**: User history modals now use React Portal rendering to document.body with true overlay behavior. Modal appears centered in viewport, stays completely frozen during page scrolling, and only internal content scrolls when bet history is long. Click-outside-to-close functionality included. **Modal Tab Interaction Fix (Aug 15, 2025)**: Fixed critical issue where clicking on modal tabs (Deposits, Withdrawals, Wallet Adjustments) would close the entire modal for users with large datasets. Changed backdrop click handler to onMouseDown and added stopPropagation to TabsList to prevent Radix UI event interference. Branding has been consistently updated to "LuckyLottery365 - Daily Lottery" across all interfaces, with complete terminology changes from casino to lottery language for consistency.

### Technical Implementations
The frontend is built with React 18 and TypeScript, using Vite for fast development, Tailwind CSS for styling, Wouter for routing, and TanStack React Query for state management. shadcn/ui and Radix UI primitives provide comprehensive UI components. The backend runs on Node.js with Express.js and TypeScript, utilizing PostgreSQL with Drizzle ORM for type-safe database operations, hosted on Neon serverless. Authentication is handled via a traditional username/password system with bcrypt hashing and PostgreSQL-backed session management. A secure password reset system is also implemented. **Cloudinary integration is now fully functional** for QR code and payment screenshot uploads with direct API upload approach.

### Feature Specifications
- **Betting System**: Supports Exact Match (600x payout), Box Match (100x payout), OC Sequence (100x payout), and Last Digit (8x payout). Includes server-side validation for bet amounts and user balances, with real-time updates. Betting cycle logic ensures bets are correctly assigned to the current or next day's draw, with betting closed during draw processing times.
- **User Management**: Comprehensive user registration collecting full name, date of birth, mobile number, address, city, state, and pincode, with validation. User profiles track balance, and the system supports role-based access control for admin features.
- **Admin Dashboard**: Enables management of daily draws, setting winning numbers for specific dates, user management, and system statistics monitoring. **Enhanced Security**: Non-admin users attempting to access `/admin` now see a 404 page, completely hiding the admin panel's existence.
- **Financial System**: Robust deposit and withdrawal system with admin approval workflows. A comprehensive balance safety system ensures accurate user balances through transaction-based recalculations, detailed logging, and audit endpoints. Transactions are split into separate Recent Deposits and Recent Withdrawals sections. **QR code upload system** allows admins to upload UPI QR codes via PC file upload, stored on Cloudinary with automatic display of newest QR codes prioritizing actual uploads over placeholders.
- **Draw Management**: Supports two regions: "Kerala" and "Nagaland," with separate number tracking and results announcement. Kerala has one daily draw at 3 PM with 2:50 PM betting cutoff. Nagaland has three daily draws (1 PM, 6 PM, 8 PM) with specific betting cutoff times: 12:50 PM, 5:50 PM, and 7:50 PM respectively.
- **Historical Data**: Features a "Previous Winners" section allowing users to view all historical draw results.
- **Smart Countdown Timer**: Dynamically displays relevant information about the next draw based on its status. Kerala timer counts down to 2:50 PM betting cutoff, Nagaland timers count down to their respective betting cutoff times (12:50 PM for 1 PM draw, 5:50 PM for 6 PM draw, 7:50 PM for 8 PM draw). After draw times, shows "Coming Soon" until admin sets results.
- **Official Verification Links**: Displays government lottery website links (statelottery.kerala.gov.in and lotterysambadresult.in) so users can verify authentic results from official sources.

### System Design Choices
- **Database Schema**: Includes tables for Users, Draws, Bets, Transactions, and Sessions, designed for a clear separation of concerns.
- **Authentication**: Utilizes secure, session-based authentication with password hashing and robust session storage. **Admin Credentials**: Updated to `ll365_master` / `Master789$Smv` for enhanced security.
- **Data Flow**: User authentication leads to profile management, followed by bet placement with real-time validation. Admins manage draws, and the system processes results, calculates wins/losses, and updates balances, logging all financial activities.
- **Automatic Bet Processing**: **CRITICAL FIX IMPLEMENTED** - All bet processing is now fully automated. When draw results are set via `updateDrawNumber()` or admin panel, bets are immediately processed without requiring manual intervention. Server startup also auto-processes any missed pending bets, ensuring zero manual daily maintenance. **BETTING CUTOFF UPDATE (Aug 15, 2025)**: Betting cutoff times changed from 30 minutes to 10 minutes before draws - Kerala closes at 2:50 PM, Nagaland draws close at 12:50 PM (1 PM), 5:50 PM (6 PM), and 7:50 PM (8 PM). **UI FIX**: Recent Draws section now displays 10 bets instead of 5 to ensure processed bet results are visible to users. **VERIFIED WORKING**: Admin panel draw type mismatch fixed - Nagaland 6PM now correctly sends 'nagaland6pm' to API and processes all related bets automatically (tested with winning number 582 on August 11, 2025). **SECURITY FIX**: Betting on completed draws is now prevented - users cannot place bets after results are announced.
- **Automatic Commission System**: **MAJOR UPDATE (Aug 15, 2025)** - Commission system completely changed from deposit-based to loss-based rewards. The system now pays 20% referral commissions on **losing bets** instead of deposits, making it more aligned with gambling industry standards. When a user loses a bet, their referrer automatically receives 20% of the loss amount in a **separate referral wallet** (totalCommission field). Main user balance remains untouched - commissions are tracked separately for clear accounting. Commission processing is fully automated during bet result calculations in updateBetResults methods. **SEPARATE WALLET IMPLEMENTATION** - Commissions never mix with main balance, ensuring clean separation of betting funds and referral earnings. Commission records now include betId references for complete audit trails. **WELCOME BONUS DISABLED (Aug 15, 2025)** - Removed unauthorized ₹100 welcome bonus for new referral users. New users now start with ₹0 balance and must deposit funds to bet. **COMMISSION CLEANUP (Aug 16, 2025)** - Removed unauthorized ₹300 commission from gold123. System now strictly follows loss-based commission only (20% of referral losses), with no deposit bonuses or legacy earnings.
- **August 15, 2025 Refunds Processed**: All bets placed for August 15, 2025 were properly refunded on August 15th due to no winning numbers being declared. Total of ₹940 refunded to 8 users across 24 bets. The "insufficient balance" issue was caused by pending bet transactions not being marked as completed. Fixed by updating all August 15th bets to processed status and marking bet transactions as completed.
- **CRITICAL BALANCE FIX (Aug 16, 2025)**: Fixed system-wide balance inconsistencies affecting multiple users. User balances in the database weren't matching their actual transaction history, causing users with legitimate deposits to show ₹0 balances. Updated all affected user balances to match their calculated transaction totals, including Bronze123 (₹100), Blackgold (₹100), Gold123 (₹400→₹400), Silver123 (₹100), Yathish121 (₹1600→₹350), Vinod (₹700→₹740), Varu (₹1740→₹200), deekshith (₹370→₹190), pramod (₹1700→₹2200), and others. Major corruption discovered where some users had thousands of rupees excess/deficit in balances. All balances now accurately reflect actual deposit and betting transaction history.
- **WITHDRAWAL SYSTEM OVERHAUL (Aug 17, 2025)**: Completely fixed withdrawal processing logic to match industry standards. Withdrawals now immediately deduct from user balance when requested (stored as negative transactions), remain deducted during admin review, and are properly refunded only if rejected by admin. Fixed 6 historical withdrawal amount storage errors where positive amounts were stored instead of negative. Created system refund transactions for all previously rejected withdrawals totaling ₹1,200+ returned to users. Admin balance corrected from ₹523 to ₹1,723 after receiving proper refunds. Yathish121's -₹150 balance confirmed mathematically correct (withdrew more than deposits/winnings).
- **PENDING BET TRANSACTION FIX (Aug 17, 2025)**: Resolved critical issue where bet transactions were created as "pending" status instead of immediate "completed", causing balance calculation inconsistencies and "insufficient balance" errors. All 8 pending admin bets (₹6,210) converted to completed status. Future bet transactions now immediately marked as completed upon placement, ensuring real-time balance accuracy and preventing false insufficient balance errors.
- **DEPOSIT STATUS SIMPLIFICATION (Aug 17, 2025)**: Fixed confusion between "completed" and "approved" statuses for deposits. Admin panel now uses only "approved" status for deposit approvals, matching what the balance calculation system expects. Backend updated to handle "approved" status consistently. All existing deposits converted to "approved" status for consistency.
- **Deployment**: Vite for frontend builds, esbuild for backend compilation, Drizzle Kit for database migrations, and Neon for PostgreSQL. Environment configuration is managed via environment variables.

## External Dependencies

### Core Dependencies
- `@neondatabase/serverless`: For connecting to Neon PostgreSQL.
- `drizzle-orm`: Type-safe ORM for database interactions.
- `@tanstack/react-query`: For server state management.
- `express`: Web application framework.
- `bcrypt`: For password hashing.
- `connect-pg-simple`: For PostgreSQL-backed session storage.

### UI Dependencies
- `@radix-ui/*`: Accessible UI primitives.
- `tailwindcss`: Utility-first CSS framework.
- `class-variance-authority`: For CSS class variance management.
- `wouter`: Lightweight client-side router.

### Development Dependencies
- `typescript`: For static type checking.
- `vite`: Fast build tool and development server.
- `tsx`: For TypeScript execution in Node.js.
- `esbuild`: Fast JavaScript bundler.
```