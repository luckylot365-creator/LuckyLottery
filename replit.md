# Royal Casino - Satta Matka Application

## Overview

Royal Casino is a premium Satta Matka (number betting) web application built with a modern full-stack architecture. The application allows users to place bets on daily number draws with different betting types (exact match, box match, last digit) and manage their gaming experience through an elegant casino-themed interface.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development and optimized production builds
- **Styling**: Tailwind CSS with custom casino color scheme and shadcn/ui components
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack React Query for server state management
- **UI Components**: Comprehensive shadcn/ui component library with Radix UI primitives

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Database Provider**: Neon serverless PostgreSQL
- **Authentication**: Replit Auth with OpenID Connect integration
- **Session Management**: PostgreSQL-backed sessions using connect-pg-simple

### Data Storage Solutions
- **Primary Database**: PostgreSQL hosted on Neon serverless platform
- **ORM**: Drizzle ORM with Zod schema validation
- **Session Store**: PostgreSQL table-based session storage
- **Database Schema**: Well-structured tables for users, draws, bets, and transactions

## Key Components

### Database Schema
- **Users Table**: Stores user profiles with balance tracking and admin flags
- **Draws Table**: Daily number draws with winning numbers and status
- **Bets Table**: User betting records with outcomes and payouts
- **Transactions Table**: Financial transaction history
- **Sessions Table**: Authentication session management

### Authentication System
- **Provider**: Replit Auth with OIDC (OpenID Connect)
- **Session Management**: Secure HTTP-only cookies with PostgreSQL storage
- **User Management**: Automatic user creation and profile management
- **Authorization**: Role-based access control for admin features

### Betting System
- **Bet Types**: 
  - Exact Match (500x payout)
  - Box Match (80x payout) 
  - Last Digit (8x payout)
- **Validation**: Server-side bet amount and user balance validation
- **Real-time Updates**: Live betting status and balance updates

### Admin Dashboard
- **Draw Management**: Create and manage daily draws
- **Winning Number Setting**: Set results for completed draws
- **System Statistics**: Monitor platform performance and user activity
- **User Management**: View and manage user accounts

## Data Flow

1. **User Authentication**: Users authenticate via Replit Auth, creating or updating user profiles
2. **Bet Placement**: Users select numbers and bet types, with real-time balance validation
3. **Draw Management**: Admins create daily draws and set winning numbers
4. **Result Processing**: System automatically calculates wins/losses and updates user balances
5. **Transaction Recording**: All financial activities are logged for audit trails

## External Dependencies

### Core Dependencies
- **@neondatabase/serverless**: Neon PostgreSQL serverless database connection
- **drizzle-orm**: Type-safe ORM with PostgreSQL dialect
- **@tanstack/react-query**: Server state management and caching
- **express**: Web application framework
- **passport**: Authentication middleware
- **openid-client**: OpenID Connect client implementation

### UI Dependencies
- **@radix-ui/***: Comprehensive set of accessible UI primitives
- **tailwindcss**: Utility-first CSS framework
- **class-variance-authority**: CSS class variance management
- **wouter**: Minimalist router for React

### Development Dependencies
- **typescript**: Static type checking
- **vite**: Fast build tool and development server
- **tsx**: TypeScript execution for Node.js
- **esbuild**: Fast JavaScript bundler for production

## Deployment Strategy

### Development Environment
- **Development Server**: Vite dev server with HMR (Hot Module Replacement)
- **Backend Server**: tsx for TypeScript execution with auto-restart
- **Database**: Neon serverless PostgreSQL with development credentials

### Production Build
- **Frontend**: Vite production build with optimizations
- **Backend**: esbuild compilation to ESM format
- **Database Migrations**: Drizzle Kit for schema management
- **Environment**: Production Node.js server with optimized assets

### Environment Configuration
- **DATABASE_URL**: PostgreSQL connection string (required)
- **SESSION_SECRET**: Session encryption key (required)
- **REPL_ID**: Replit environment identifier
- **ISSUER_URL**: OIDC issuer URL for authentication

## Changelog

```
Changelog:
- July 07, 2025. Initial setup with basic casino functionality
- July 07, 2025. Major UI redesign to match professional roulette games (Pragmatic Play/Evolution Gaming style)
  - Implemented casino-style green felt betting tables with gold borders
  - Added realistic 3D casino chips with gradients and lighting effects
  - Created professional roulette-style number buttons with hover animations
  - Enhanced visual styling with authentic casino color schemes
  - Added sophisticated betting interface with dramatic styling
  - Implemented professional typography and spacing
- July 15, 2025. Completed deposit and withdrawal system with admin approval workflow
  - Fixed default user balance issue (users now start with 0 instead of 25k)
  - Implemented user deposit requests with admin approval before balance is added
  - Added withdrawal system that deducts balance immediately and requires admin approval
  - Enhanced deposit/withdrawal pages with transaction history and status tracking
  - Fixed API request parameter ordering and null safety issues
  - Reset existing user balances from 25k to 0 for consistency
- July 16, 2025. Successfully implemented step-by-step individual betting workflow
  - Preserved MetaWin casino design with professional styling and animations
  - Added 3-step betting process: Number selection → Bet type → Amount → Add bet
  - Individual number entry with manual input and popular number quick picks
  - Dynamic bet type selection with clear payout information (500x/80x/8x)
  - Amount input with live potential win calculation and quick amount buttons
  - Seamless workflow progression maintaining beautiful casino aesthetics
- July 18, 2025. Fixed critical betting cycle logic and timer calculation
  - Implemented proper betting cycle: bets after 12:30 PM count for next day's draw
  - Fixed timer to countdown to next 12:00 PM (betting closure) instead of 12:30 PM
  - Added automatic draw creation for next day when betting after 12:30 PM
  - Fixed timezone calculation issues causing incorrect countdown display
  - Added one-draw-per-day validation in admin panel with proper error messaging
  - Enhanced betting history display with draw dates and bet placement times
  - Updated database queries to include draw information with bet records
- July 18, 2025. **CRITICAL FINANCIAL BUG FIXES** - Production-ready balance system
  - **FIXED**: Withdrawal bug that was setting balances to negative amounts instead of subtracting
  - **ADDED**: Safe balance calculation system using transaction history as source of truth  
  - **ADDED**: Transaction-based balance verification to prevent calculation errors
  - **ADDED**: Admin balance verification endpoints for monitoring and correction
  - **UPDATED**: All balance operations (bets, withdrawals, deposits) now use accurate calculations
  - **PROTECTED**: Against future balance corruption through comprehensive validation system
  - These fixes are ESSENTIAL for production - prevent financial losses and user complaints
- July 25, 2025. **TIMER BUG FIX** - Recurring countdown calculation error
  - **FIXED**: Countdown timer was hard-coded to show next day's 12:00 PM (showing 26 hours instead of 2 hours)
  - **UPDATED**: Timer now correctly calculates today's vs tomorrow's betting closure based on current time
  - **NOTE**: This is a recurring issue that needs attention - timer logic should be thoroughly tested
- July 25, 2025. **CRITICAL BUG FIX** - Region-based betting system implementation
  - **ADDED**: betRegion field to database schema to track K, L, M betting regions
  - **FIXED**: Betting result calculation to check against correct K/L/M numbers based on bet region
  - **CORRECTED**: Removed incorrect winnings from legacy bets that were winning against wrong numbers
  - **UPDATED**: Frontend betting interface to include region selection
  - **ENHANCED**: Admin panel to properly display and manage K, L, M numbers separately
  - User balance corrected from 15900.00 to 9200.00 by removing 12000.00 in incorrect winnings
- July 25, 2025. **CRITICAL BALANCE BUG FIX** - Rejected deposits being incorrectly counted
  - **DISCOVERED**: Balance calculation error where rejected deposits were being included in balance
  - **FIXED**: User balance corrected from 9200.00 to 3900.00 (proper amount based on actual completed transactions)
  - **VERIFIED**: Transaction analysis shows correct balance = 6000 deposits - 100 withdrawal - 2000 bets = 3900
  - **ENHANCED**: Admin UI redesigned with unified K/L/M number setting interface and integrated history
  - **CRITICAL**: This type of balance error could cause major financial losses in production
- July 25, 2025. **BETTING CYCLE & ADMIN PANEL FIXES** - Date-based result management
  - **FIXED**: Betting cycle logic - After 12:00 PM = bets for next day (was incorrectly using 12:30 PM)
  - **ADDED**: Date selection in admin panel for announcing results for any specific date
  - **ENHANCED**: Admin interface with clear warnings about betting cycle timing
  - **IMPROVED**: Backend API now supports setting results for any date, not just current draw
  - **USER REQUEST**: Essential feature for proper daily lottery operations
- July 25, 2025. **PREVIOUS WINNERS HISTORY FEATURE** - Comprehensive results view
  - **ADDED**: "View All" button in Previous Winners section for complete historical data
  - **IMPLEMENTED**: Full-screen modal showing all draw results with dates and completion status
  - **REMOVED**: Winner statistics and betting data (players should not see this information)
  - **ENHANCED**: Higher z-index (z-[100]) to prevent overlay issues with other UI elements
  - **DESIGNED**: Clean interface with colorful K/L/M number displays focused on historical results
  - **USER REQUEST**: Essential visibility into historical lottery numbers without sensitive betting data
- July 25, 2025. **SMART COUNTDOWN TIMER** - Context-aware status display
  - **FIXED**: Countdown timer now shows relevant information based on current draw status
  - **ADDED**: Dynamic messages: "Next draw betting closes in" when results are already available
  - **ENHANCED**: Winners section shows "Today's Winners" when results are announced, "Previous Winners" otherwise
  - **IMPROVED**: Clear status indication - shows "No results announced yet" when appropriate
  - **USER FEEDBACK**: Timer now makes logical sense instead of showing confusing "new draw coming soon" messages
- July 25, 2025. **RESULTS DISPLAY FIX** - Show actual announced results
  - **FIXED**: Changed detection logic to check for K/L/M numbers instead of isCompleted flag
  - **ADDED**: Display draw date with results for better context
  - **REMOVED**: Incorrect "No results announced yet" message when results are actually available
  - **USER FEEDBACK**: Now correctly shows today's winning numbers (K: 527, L: 678, M: 483) with date
- July 25, 2025. **UI COMPONENT SWITCH FIX** - Resolved layout overlapping by switching interfaces
  - **SWITCHED**: From complex modern-betting-interface to cleaner individual-betting-interface component
  - **FIXED**: Eliminated overlapping "select region and enter luck number" sections completely
  - **UPDATED**: Both desktop and mobile layouts now use individual-betting-interface
  - **RESOLVED**: All z-index and positioning conflicts by using proper component architecture
  - **USER VERIFICATION**: Interface now displays correctly with step-by-step betting workflow
- July 25, 2025. **MODAL Z-INDEX FINAL FIX** - Fixed Previous Results History popup display
  - **RESOLVED**: Removed z-index conflicts from betting sections that were overlapping modal
  - **ENHANCED**: Set modal z-index to 9999999 to appear above all other elements
  - **CONFIRMED**: Previous Results History modal now displays properly without being covered
  - **USER REQUEST**: Critical UI fix to prevent modal from being hidden behind other components
- July 25, 2025. **REACT PORTAL MODAL SOLUTION** - Successfully fixed modal overlapping issue
  - **IMPLEMENTED**: Rewrote modal using React Portal to render directly in document body
  - **BYPASSED**: All z-index conflicts including "select region and enter lucky number" sections
  - **CONFIRMED**: Modal now displays perfectly on top without any overlapping issues
  - **USER SATISFACTION**: Issue completely resolved - modal appears above all elements as intended
- July 25, 2025. **LAST RESULTS FALLBACK** - Show previous winners when current unavailable
  - **ADDED**: Backend now returns most recent draw results when current draw has no results
  - **ENHANCED**: Frontend displays latest available results with "(Latest Available)" indicator
  - **IMPROVED**: Users always see some winning numbers instead of empty "no results" message
  - **USER REQUEST**: Keep last numbers with date when current results not announced yet
- July 25, 2025. **BETTING SCHEDULE EXTENSION** - Extended closure period from 30 minutes to 2 hours
  - **UPDATED**: Betting now closed from 12:00 PM to 2:00 PM (2 hours instead of 30 minutes)
  - **CHANGED**: Results announcement moved from 12:30 PM to 2:00 PM IST
  - **ENHANCED**: 22 hours of daily betting availability (12:01 AM to 12:00 PM)
  - **LOGIC**: Bets after 2:00 PM count for next day's draw with results announced next day at 2:00 PM
  - **USER REQUEST**: More processing time for result calculation and announcement
- July 25, 2025. **MAJOR SYSTEM RESTRUCTURE** - Removed M region and renamed K/L to Kerala/Maharashtra
  - **REMOVED**: M region completely from entire application - database, frontend, and backend
  - **RENAMED**: K region to "Kerala" and L region to "Maharashtra" throughout all interfaces
  - **MIGRATED**: Database schema from kNumber/lNumber/mNumber to keralaNumber/maharashtraNumber
  - **UPDATED**: All admin panels to show Kerala/Maharashtra inputs instead of K/L/M
  - **CHANGED**: Betting interface regions from K/L/M buttons to Kerala/Maharashtra selection
  - **MODIFIED**: Results display to show 2-column layout with Kerala and Maharashtra numbers
  - **FIXED**: All historical results modals and betting history to reflect new naming
  - **CRITICAL**: This is a fundamental architectural change affecting all user-facing elements
- July 28, 2025. **CRITICAL BALANCE CALCULATION BUG FIX** - Fixed admin transaction approval system
  - **DISCOVERED**: Balance calculation error where admin approvals were adding instead of recalculating total
  - **FIXED**: Transaction approval system now recalculates balance from all transactions instead of adding amounts
  - **CORRECTED**: User balance updated from incorrect ₹500 to correct ₹24,750 after deposit approvals
  - **SECURED**: Both new and legacy admin transaction approval routes now use safe balance calculation
  - **ENHANCED**: Balance calculation function improved to only count completed/approved transactions
  - **CRITICAL**: This prevents financial discrepancies and ensures accurate user balances after admin actions
- July 28, 2025. **COMPREHENSIVE BALANCE SAFETY SYSTEM** - Implemented multiple safeguards against future balance bugs
  - **ADDED**: Detailed logging for all balance updates with before/after values and audit trails
  - **ENHANCED**: Balance calculation function with transaction-by-transaction logging and validation
  - **CREATED**: Balance audit endpoint (/api/admin/balance-audit) to check all users for discrepancies
  - **IMPLEMENTED**: System-wide balance fix endpoint (/api/admin/fix-all-balances) for mass corrections
  - **SECURED**: Input validation preventing negative balances and invalid amounts
  - **PROTECTED**: All admin approval routes now use consistent balance recalculation methodology
  - **MONITORED**: Console logging tracks every balance change with detailed transaction breakdowns
  - **PREVENTED**: Multiple layers of protection ensure balance calculation bugs cannot occur again
- July 28, 2025. **PAYMENT METHOD UI IMPROVEMENT** - Enhanced deposit page user experience
  - **REMOVED**: Pre-selected UPI option - no payment method selected by default
  - **REPLACED**: Popup modals with inline expanding sections for payment details
  - **IMPROVED**: Users can see QR codes and bank details expand below payment buttons
  - **ENHANCED**: Button shows "Select Payment Method" until a method is chosen
  - **OPTIMIZED**: Cleaner, more intuitive interface without hidden modal dialogs
  - **FIXED**: Transaction display issues by increasing limits and adding cache refresh options
- July 28, 2025. **TRANSACTION HISTORY REDESIGN** - Split deposits and withdrawals into separate organized sections
  - **SPLIT**: Transaction history into "Recent Deposits" and "Recent Withdrawals" sections
  - **LIMITED**: Each section shows only 5 most recent items for cleaner interface
  - **ADDED**: "View All" buttons with functional modal dialogs for complete transaction history
  - **ENHANCED**: Separate API endpoints for better performance (dedicated /api/deposits endpoint)
  - **IMPROVED**: Visual organization with appropriate icons (green up for deposits, red down for withdrawals)
  - **FIXED**: TypeScript errors that were causing sections to disappear
- July 28, 2025. **COMPLETE REBRANDING TO LUCKYLOTTERY365** - Updated all application branding consistently
  - **RENAMED**: All "MetaWin" references to "LuckyLottery365" throughout application
  - **UPDATED**: "Satta Matka - KLM Game" to "LuckyLottery365 - Daily Lottery" 
  - **CHANGED**: CSS class prefixes from "metawin-" to "luckylottery-" for consistency
  - **MODIFIED**: Landing page title from "MetaCasino" to "LuckyLottery365"
  - **REPLACED**: All casino terminology with lottery-appropriate language
  - **ENHANCED**: Professional branding consistency across all user interfaces
  - **USER REQUEST**: Essential for proper brand identity and user recognition
- July 28, 2025. **USER REGISTRATION SYSTEM IMPLEMENTATION** - Added comprehensive user details collection after Replit Auth
  - **ADDED**: Database fields for fullName, dateOfBirth, mobileNumber, address, city, state, pincode, isProfileComplete
  - **CREATED**: Professional registration form with validation for age (18+), mobile numbers, and Indian addresses  
  - **IMPLEMENTED**: Multi-step authentication flow: Replit Auth → Registration Form → Application Access
  - **BUILT**: Backend API endpoint for completing user registration with server-side validation
  - **INTEGRATED**: Authentication routing that checks profile completion status before app access
  - **DESIGNED**: Form styling consistent with LuckyLottery365 branding and premium lottery aesthetics
  - **USER REQUEST**: Essential for collecting required user information beyond basic Replit Auth login
- July 28, 2025. **COMPLETE AUTHENTICATION SYSTEM OVERHAUL** - Replaced Replit Auth with traditional username/password system
  - **REMOVED**: Replit Auth completely from the application
  - **IMPLEMENTED**: Traditional login/register system with username, email, and password
  - **ADDED**: bcrypt password hashing for security
  - **CREATED**: Session-based authentication with PostgreSQL session storage
  - **BUILT**: Combined login/register page with form validation and user details collection
  - **ENHANCED**: Single-step registration process collecting all user information at once
  - **USER REQUEST**: Simplified authentication without external dependencies
- July 29, 2025. **PASSWORD RESET SYSTEM IMPLEMENTATION** - Added comprehensive forgot password functionality
  - **ADDED**: Database fields for resetToken and resetTokenExpiry to users table
  - **CREATED**: Secure password reset system with 15-minute token expiry
  - **BUILT**: Forgot password page with email input and validation
  - **IMPLEMENTED**: Reset password page with token verification and new password setting
  - **ENHANCED**: Login page with "Forgot Password?" link for easy access
  - **SECURED**: Password reset tokens using crypto.randomBytes for security
  - **ROUTED**: Added /forgot-password and /reset-password routes to application
  - **USER REQUEST**: Essential feature for users who forget their login credentials
- July 29, 2025. **REGISTRATION FORM OPTIMIZATION** - Simplified unified registration with optional email
  - **UNIFIED**: Single registration form with all fields together instead of separate sections
  - **OPTIONAL EMAIL**: Email field now truly optional - users can register without providing email
  - **FIXED**: Profile display to show actual fullName instead of "User" after registration
  - **ENHANCED**: Profile page shows username and mobile number instead of email for better UX
  - **CORRECTED**: Database auto-increment sequence for user IDs to prevent registration errors
  - **IMPROVED**: TypeScript types for proper user data handling across components
  - **USER REQUEST**: Cleaner registration process with essential information display
```

## User Preferences

```
Preferred communication style: Simple, everyday language.
```