# Royal Casino - Satta Matka Application

## Overview
Royal Casino is a premium Satta Matka (number betting) web application designed to provide users with a modern, elegant, and secure platform for placing bets on daily number draws. The project's vision is to create a leading online lottery experience, offering various betting types (exact match, box match, last digit) through a sophisticated, casino-themed interface. This application aims to capture a significant share of the online betting market by combining robust backend functionality with a highly intuitive and visually appealing user experience.

## User Preferences
Preferred communication style: Simple, everyday language.
CRITICAL: Referral commissions go to SEPARATE referral wallet (totalCommission field), NEVER to main balance. Main balance and referral commission balance must remain completely separate at all times. Transaction limits: users can only request 1 pending deposit and 1 pending withdrawal at a time.
SECURITY PREFERENCE: Password reset should use temporary codes that users enter themselves, NOT direct admin password setting. Users must feel secure that admins cannot directly set their passwords.

## System Architecture

### UI/UX Decisions
The application features an elegant casino-themed interface inspired by professional roulette games, incorporating a custom casino color scheme, green felt betting tables, 3D casino chips, and professional roulette-style number buttons. The UI is designed for a seamless, step-by-step betting workflow. Branding has been consistently updated to "LuckyLottery365 - Daily Lottery" with corresponding terminology changes. Modals utilize React Portals for true overlay behavior, centered in the viewport with internal content scrolling.

### Technical Implementations
The frontend is built with React 18 and TypeScript, using Vite, Tailwind CSS, Wouter for routing, and TanStack React Query for state management. shadcn/ui and Radix UI provide UI components. The backend runs on Node.js with Express.js and TypeScript, using PostgreSQL with Drizzle ORM, hosted on Neon serverless. Authentication is handled via a traditional username/password system with bcrypt hashing and PostgreSQL-backed session management. Cloudinary is integrated for QR code and payment screenshot uploads.

### Feature Specifications
- **Betting System**: Supports Exact Match (600x payout), Box Match (100x payout), OC Sequence (100x payout), and Last Digit (8x payout) with server-side validation and real-time updates. Betting cycle logic ensures correct assignment to current/next day's draw and closes during draw processing.
- **User Management**: Comprehensive user registration with validation, profile tracking, and role-based access control.
- **Admin Dashboard**: Manages daily draws, winning numbers, user accounts, and system statistics. Non-admin users are redirected to a 404 page for security.
- **Financial System**: Robust deposit and withdrawal system with admin approval workflows, a comprehensive balance safety system, and detailed logging. Supports QR code uploads for UPI payments via Cloudinary. Transaction limits enforce users can only have 1 pending deposit and 1 pending withdrawal at a time.
- **Draw Management**: Supports "Kerala" (one daily draw) and "Nagaland" (three daily draws) regions with separate tracking and results. Includes specific betting cutoff times for each draw.
- **Historical Data**: "Previous Winners" section displays all historical draw results.
- **Smart Countdown Timer**: Dynamically displays draw status and countdowns to betting cutoffs, linking to official government lottery websites for result verification.

### System Design Choices
- **Database Schema**: Clear separation of concerns with tables for Users, Draws, Bets, Transactions, and Sessions.
- **Authentication**: Secure, session-based authentication with password hashing.
- **Data Flow**: User authentication, profile management, bet placement with real-time validation. Admins manage draws, and the system processes results, calculates wins/losses, and updates balances, logging all financial activities.
- **Automatic Bet Processing**: Fully automated bet processing upon result setting, with server startup auto-processing any missed bets. Betting cutoff times are 10 minutes before draws. Users are prevented from betting on completed draws.
- **Automatic Commission System**: Implements a loss-based referral commission system (20% of losing bets) paid to a separate referral wallet (`totalCommission` field), ensuring funds never mix with the main balance. Commission processing is automated during bet result calculations. Welcome bonuses have been disabled.
- **Balance and Transaction Management**: Critical fixes implemented to ensure balance accuracy across all user accounts. MAJOR FIX (August 17, 2025): Correctly separated referral commission transactions from main balance calculations - referral commissions now properly go ONLY to the separate `totalCommission` field and are completely excluded from main wallet balance calculations. This resolved critical discrepancies where users' database balances were inflated by including referral earnings in their main balance. Updated ALL 51 user accounts to ensure database balances match running balance calculations. Balance calculation logic now properly excludes: referral_commission transactions (separate wallet), pending bets (don't affect balance until completed), pending withdrawals, and rejected transactions. Withdrawal processing logic deducts funds immediately and refunds upon rejection. Bet transactions are marked as "completed" immediately upon placement. Major performance optimization resolved admin panel balance summary timeouts by limiting transaction queries to recent records (500 transactions, 200 bets). Fixed chronological transaction timeline to include rejected withdrawals with proper ₹0 impact calculation. CRITICAL FIX: Completely resolved automated refund system bug preventing false refunds when users had insufficient balance. NEW FEATURE: Implemented transaction limits - users can only have 1 pending deposit and 1 pending withdrawal at a time to prevent duplicate requests and improve financial control. FINAL FIX (August 17, 2025): Resolved double-counting bug in bet winnings calculation where wins were being counted twice (once from win transactions, once from bet records) causing incorrect balance summaries. Fixed withdrawal processing to include completed withdrawals in balance calculations. Corrected automated refund logic to prevent incorrect refunds for temporarily rejected withdrawals. CHRONOLOGICAL TIMELINE SIMPLIFICATION (August 17, 2025): Completely resolved chronological running balance confusion by excluding rejected withdrawals and their automatic refunds from the transaction timeline. The chronological view now only shows approved/completed transactions that actually affect balance, eliminating the confusing display where rejected withdrawals and refunds appeared to make balances increase. This provides a clean, accurate view of actual balance-affecting transactions for all users. BALANCE SYNCHRONIZATION COMPLETE (August 17, 2025): Successfully resolved ALL balance discrepancy issues. Fixed both admin panel display logic and database balance calculation logic to exclude automatic refunds for rejected withdrawals consistently. Database balances now perfectly match chronological running balance calculations. Both deposit and withdrawal functionalities tested and confirmed working correctly with accurate balance synchronization across all user accounts. DEPOSIT RETRY BUG FIX (August 21, 2025): Fixed critical deposit flow issue where users experienced "Failed to fetch" errors when canceling and retrying deposits after selecting screenshots. Implemented comprehensive file state validation, fresh file reference creation, and enhanced error handling to prevent stale File objects from causing API failures.
- **Deployment**: Utilizes Vite for frontend builds, esbuild for backend compilation, Drizzle Kit for database migrations, and Neon for PostgreSQL. Environment configuration is managed via environment variables.

## External Dependencies

### Core Dependencies
- `@neondatabase/serverless`: Neon PostgreSQL connection.
- `drizzle-orm`: Type-safe ORM.
- `@tanstack/react-query`: Server state management.
- `express`: Web application framework.
- `bcrypt`: Password hashing.
- `connect-pg-simple`: PostgreSQL-backed session storage.

### UI Dependencies
- `@radix-ui/*`: Accessible UI primitives.
- `tailwindcss`: Utility-first CSS framework.
- `class-variance-authority`: CSS class variance management.
- `wouter`: Client-side router.

### Development Dependencies
- `typescript`: Static type checking.
- `vite`: Fast build tool and development server.
- `tsx`: TypeScript execution in Node.js.
- `esbuild`: Fast JavaScript bundler.
```