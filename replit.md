# Royal Casino - Satta Matka Application

## Overview
Royal Casino is a premium Satta Matka (number betting) web application designed to provide users with a modern, elegant, and secure platform for placing bets on daily number draws. The project's vision is to create a leading online lottery experience, offering various betting types (exact match, box match, last digit) through a sophisticated, casino-themed interface. This application aims to capture a significant share of the online betting market by combining robust backend functionality with a highly intuitive and visually appealing user experience.

## User Preferences
Preferred communication style: Simple, everyday language.
CRITICAL: Referral commissions go to SEPARATE referral wallet (totalCommission field), NEVER to main balance. Main balance and referral commission balance must remain completely separate at all times. Transaction limits: users can only request 1 pending deposit and 1 pending withdrawal at a time.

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
- **Balance and Transaction Management**: Critical fixes implemented to ensure balance accuracy across all user accounts by correctly including `referral_commission` and `wallet_adjustment` transaction types in balance calculations. Withdrawal processing logic deducts funds immediately and refunds upon rejection. Bet transactions are marked as "completed" immediately upon placement. Deposit statuses are simplified to "approved". Major performance optimization resolved admin panel balance summary timeouts by limiting transaction queries to recent records (500 transactions, 200 bets) and removing expensive database operations. Fixed chronological transaction timeline to include rejected withdrawals with proper ₹0 impact calculation, ensuring running balance accuracy matches database balance. CRITICAL FIX (August 2025): Completely resolved automated refund system bug that was creating incorrect refunds for all rejected withdrawals. The refund service now intelligently checks if money was actually deducted before creating refunds, preventing false refunds when users had insufficient balance. Transaction history display now correctly shows ₹0 for rejected withdrawals in both amount and running balance calculations. NEW FEATURE (August 2025): Implemented transaction limits - users can only have 1 pending deposit and 1 pending withdrawal at a time to prevent duplicate requests and improve financial control. MAJOR FIX (August 17, 2025): Systematically corrected ALL user balances across the entire system - fixed 50 user accounts to ensure database balances perfectly match calculated running balances. Updated balance calculation endpoints to properly handle both 'approved' and 'completed' deposit statuses. All balance discrepancies have been resolved permanently.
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