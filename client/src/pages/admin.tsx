import { useState, useEffect, useRef, useMemo } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from "@/components/ui/command";
import { ImageUpload } from "@/components/ImageUpload";
import { 
  Users, 
  DollarSign, 
  TrendingUp, 
  TrendingDown, 
  CheckCircle,
  BarChart3,
  CalendarDays,
  CreditCard,
  ArrowUpDown,
  Search,
  X,
  Settings,
  Crown,
  Eye,
  ChevronDown,
  Check
} from "lucide-react";
import { isUnauthorizedError } from "@/lib/authUtils";
import PageWrapper from "@/components/page-wrapper";
import { cn } from "@/lib/utils";

// Permission helpers
const isFullAdmin = (user: any) => user?.role === 'admin';
const isViewAdmin = (user: any) => user?.role === 'view_admin';
const hasAnyAdminAccess = (user: any) => user?.isAdmin && (user?.role === 'admin' || user?.role === 'view_admin');

// Date filter options
const DATE_FILTER_OPTIONS = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "this_week", label: "This Week" },
  { value: "last_week", label: "Last Week" },
  { value: "this_month", label: "This Month" },
  { value: "last_month", label: "Last Month" },
  { value: "this_year", label: "This Year" },
  { value: "last_year", label: "Last Year" },
  { value: "maximum", label: "All Time" },
  { value: "custom", label: "Custom Date" },
];

// Date filter utility functions
const getDateRangeForFilter = (filterOption: string): { startDate?: string; endDate?: string; showAll?: boolean } => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  
  switch (filterOption) {
    case "today":
      return { 
        startDate: today.toISOString().split('T')[0],
        endDate: today.toISOString().split('T')[0] 
      };
      
    case "yesterday":
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      return { 
        startDate: yesterday.toISOString().split('T')[0],
        endDate: yesterday.toISOString().split('T')[0] 
      };
      
    case "this_week":
      const startOfWeek = new Date(today);
      startOfWeek.setDate(today.getDate() - today.getDay());
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      return { 
        startDate: startOfWeek.toISOString().split('T')[0],
        endDate: endOfWeek.toISOString().split('T')[0] 
      };
      
    case "last_week":
      const lastWeekStart = new Date(today);
      lastWeekStart.setDate(today.getDate() - today.getDay() - 7);
      const lastWeekEnd = new Date(lastWeekStart);
      lastWeekEnd.setDate(lastWeekStart.getDate() + 6);
      return { 
        startDate: lastWeekStart.toISOString().split('T')[0],
        endDate: lastWeekEnd.toISOString().split('T')[0] 
      };
      
    case "this_month":
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      return { 
        startDate: startOfMonth.toISOString().split('T')[0],
        endDate: endOfMonth.toISOString().split('T')[0] 
      };
      
    case "last_month":
      const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
      return { 
        startDate: lastMonthStart.toISOString().split('T')[0],
        endDate: lastMonthEnd.toISOString().split('T')[0] 
      };
      
    case "this_year":
      const startOfYear = new Date(now.getFullYear(), 0, 1);
      const endOfYear = new Date(now.getFullYear(), 11, 31);
      return { 
        startDate: startOfYear.toISOString().split('T')[0],
        endDate: endOfYear.toISOString().split('T')[0] 
      };
      
    case "last_year":
      const lastYearStart = new Date(now.getFullYear() - 1, 0, 1);
      const lastYearEnd = new Date(now.getFullYear() - 1, 11, 31);
      return { 
        startDate: lastYearStart.toISOString().split('T')[0],
        endDate: lastYearEnd.toISOString().split('T')[0] 
      };
      
    case "maximum":
      return { showAll: true };
      
    default: // custom
      return {};
  }
};

// User History Components
function UserBalanceSummaryComponent({ userId }: { userId: string }) {
  const { data: balanceSummary, isLoading, error } = useQuery({
    queryKey: ["/api/admin/user-balance-summary", userId],
    queryFn: async () => {
      const response = await fetch(`/api/admin/user-balance-summary?userId=${userId}`);
      if (!response.ok) throw new Error('Failed to fetch balance summary');
      return response.json();
    },
    enabled: !!userId,
    retry: 1,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-white">Loading balance summary...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-red-400">Error loading balance summary</div>
      </div>
    );
  }

  if (!balanceSummary) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-gray-400">No balance data found</div>
      </div>
    );
  }

  const { 
    currentBalance, 
    calculatedBalance, 
    totalDeposits, 
    totalWithdrawalsCompleted = 0, 
    totalWithdrawalsPending = 0, 
    totalBetWins, 
    totalRefunds = 0, 
    totalBetLossesCompleted = 0, 
    totalAdjustments, 
    totalPendingBets, 
    allTransactions 
  } = balanceSummary;

  return (
    <div className="space-y-6">
      {/* Balance Overview Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className={`rounded-xl p-4 border ${currentBalance >= 0 ? 'bg-green-900/20 border-green-500/30' : 'bg-red-900/20 border-red-500/30'}`}>
          <div className={`text-2xl font-bold ${currentBalance >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            ₹{currentBalance}
          </div>
          <div className="text-slate-400 text-sm">Current Balance</div>
        </div>
        <div className="bg-blue-900/20 border border-blue-500/30 rounded-xl p-4">
          <div className="text-blue-400 text-2xl font-bold">₹{totalDeposits}</div>
          <div className="text-slate-400 text-sm">Total Deposits</div>
        </div>
        <div className="bg-orange-900/20 border border-orange-500/30 rounded-xl p-4">
          <div className="text-orange-400 text-2xl font-bold">₹{Math.abs(totalWithdrawalsCompleted)}</div>
          <div className="text-slate-400 text-sm">Total Withdrawals (Approved)</div>
        </div>
        <div className="bg-green-900/20 border border-green-500/30 rounded-xl p-4">
          <div className="text-green-400 text-2xl font-bold">₹{totalBetWins}</div>
          <div className="text-slate-400 text-sm">Bet Winnings</div>
        </div>
        <div className="bg-red-900/20 border border-red-500/30 rounded-xl p-4">
          <div className="text-red-400 text-2xl font-bold">₹{Math.abs(totalBetLossesCompleted)}</div>
          <div className="text-slate-400 text-sm">Bet Losses</div>
        </div>
        <div className="bg-yellow-900/20 border border-yellow-500/30 rounded-xl p-4">
          <div className="text-yellow-400 text-2xl font-bold">₹{totalPendingBets || 0}</div>
          <div className="text-slate-400 text-sm">Pending Bets</div>
        </div>
        <div className="bg-purple-900/20 border border-purple-500/30 rounded-xl p-4">
          <div className={`text-2xl font-bold ${totalAdjustments >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {totalAdjustments >= 0 ? '+' : ''}₹{totalAdjustments}
          </div>
          <div className="text-slate-400 text-sm">Adjustments</div>
        </div>
      </div>

      {/* Balance Calculation */}
      <div className="bg-gray-900/50 rounded-xl p-4 border border-gray-600">
        <h4 className="text-white font-semibold mb-3">Balance Calculation</h4>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between text-blue-400">
            <span>+ Deposits:</span>
            <span>₹{totalDeposits}</span>
          </div>
          <div className="flex justify-between text-green-400">
            <span>+ Bet Winnings:</span>
            <span>₹{totalBetWins}</span>
          </div>
          <div className="flex justify-between text-green-400">
            <span>+ Refunds:</span>
            <span>₹{totalRefunds}</span>
          </div>
          <div className={`flex justify-between ${totalAdjustments >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            <span>{totalAdjustments >= 0 ? '+' : ''} Adjustments:</span>
            <span>{totalAdjustments >= 0 ? '+' : ''}₹{totalAdjustments}</span>
          </div>
          <hr className="border-gray-600" />
          <div className="flex justify-between text-orange-400">
            <span>- Withdrawals (completed):</span>
            <span>₹{Math.abs(totalWithdrawalsCompleted)}</span>
          </div>
          <div className="flex justify-between text-orange-400">
            <span>- Withdrawals (pending):</span>
            <span>₹{Math.abs(totalWithdrawalsPending)}</span>
          </div>
          <div className="flex justify-between text-red-400">
            <span>- Bet Losses (completed):</span>
            <span>₹{Math.abs(totalBetLossesCompleted)}</span>
          </div>
          <hr className="border-gray-600" />
          <div className="flex justify-between text-yellow-400">
            <span>⚠ Pending Bets (not counted):</span>
            <span>₹{totalPendingBets || 0}</span>
          </div>
          <hr className="border-gray-600" />
          <div className={`flex justify-between font-bold text-lg ${currentBalance >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            <span>= Current DB Balance:</span>
            <span>₹{currentBalance}</span>
          </div>

        </div>
      </div>

      {/* Complete Transaction Timeline */}
      <div className="bg-black/30 rounded-xl p-4">
        <h4 className="text-white font-semibold mb-4 flex items-center">
          <BarChart3 className="w-4 h-4 mr-2" />
          Complete Transaction History (Chronological)
        </h4>
        
        {allTransactions && allTransactions.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-white">
              <thead>
                <tr className="border-b border-gray-600">
                  <th className="text-left py-3 px-4">Date</th>
                  <th className="text-left py-3 px-4">Type</th>
                  <th className="text-left py-3 px-4">Description</th>
                  <th className="text-right py-3 px-4">Amount</th>
                  <th className="text-right py-3 px-4">Running Balance</th>
                </tr>
              </thead>
              <tbody>
                {allTransactions.map((transaction: any, index: number) => (
                  <tr key={index} className="border-b border-gray-700/50">
                    <td className="py-3 px-4 text-gray-400">
                      {new Date(transaction.date).toLocaleDateString()} {new Date(transaction.date).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="py-3 px-4">
                      <Badge className={
                        transaction.type === 'deposit' ? 'bg-blue-500' :
                        transaction.type === 'withdrawal' ? 'bg-orange-500' :
                        transaction.type === 'bet_win' ? 'bg-green-500' :
                        transaction.type === 'bet_loss' ? 'bg-red-500' :
                        transaction.type === 'adjustment' ? 'bg-purple-500' :
                        transaction.type === 'refund' ? 'bg-cyan-500' :
                        'bg-gray-500'
                      }>
                        {transaction.type === 'deposit' ? 'Deposit' :
                         transaction.type === 'withdrawal' ? 'Withdrawal' :
                         transaction.type === 'bet_win' ? 'Bet Win' :
                         transaction.type === 'bet_loss' ? 'Bet Loss' :
                         transaction.type === 'adjustment' ? 'Adjustment' :
                         transaction.type === 'refund' ? 'Refund' :
                         transaction.type}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-gray-300">{transaction.description}</td>
                    <td className={`py-3 px-4 text-right font-semibold ${
                      transaction.amount >= 0 ? 'text-green-400' : 'text-red-400'
                    }`}>
                      {transaction.amount >= 0 ? `+₹${transaction.amount}` : `₹${transaction.amount}`}
                    </td>
                    <td className={`py-3 px-4 text-right font-bold ${
                      transaction.runningBalance >= 0 ? 'text-green-400' : 'text-red-400'
                    }`}>
                      ₹{transaction.runningBalance}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8 text-gray-400">
            No transactions found
          </div>
        )}
      </div>
    </div>
  );
}

function UserBetHistoryComponent({ userId }: { userId: string }) {
  const { data: userBets, isLoading, error } = useQuery({
    queryKey: ["/api/admin/user-bets", userId],
    queryFn: async () => {
      const response = await fetch(`/api/admin/user-bets?userId=${userId}`);
      if (!response.ok) throw new Error('Failed to fetch user bets');
      return response.json();
    },
    enabled: !!userId, // Only fetch when userId is provided
    retry: 1, // Limit retries to avoid excessive API calls
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-white">Loading bet history...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-red-400">Error loading bet history</div>
      </div>
    );
  }

  if (!userBets || userBets.length === 0) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-gray-400">No betting history found</div>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-white">
        <thead>
          <tr className="border-b border-gray-600">
            <th className="text-left py-3 px-4">Draw Date</th>
            <th className="text-left py-3 px-4">Placed On</th>
            <th className="text-left py-3 px-4">Region</th>
            <th className="text-left py-3 px-4">Time</th>
            <th className="text-left py-3 px-4">Number</th>
            <th className="text-left py-3 px-4">Type</th>
            <th className="text-left py-3 px-4">Amount</th>
            <th className="text-left py-3 px-4">Status</th>
          </tr>
        </thead>
        <tbody>
          {userBets.map((bet: any) => (
            <tr key={bet.id} className="border-b border-gray-700/50">
              <td className="py-3 px-4 text-gray-400">
                {new Date(bet.drawDate || bet.createdAt).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}
              </td>
              <td className="py-3 px-4 text-yellow-400 text-sm">
                {(() => {
                  const date = new Date(bet.createdAt);
                  // Parse the UTC date and keep it as UTC (no timezone conversion)
                  const year = date.getUTCFullYear();
                  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
                  const day = String(date.getUTCDate()).padStart(2, '0');
                  const hour = date.getUTCHours();
                  const minute = String(date.getUTCMinutes()).padStart(2, '0');
                  const ampm = hour >= 12 ? 'PM' : 'AM';
                  const hour12 = hour % 12 || 12;
                  
                  return (
                    <>
                      {day}/{month}/{year}<br/>
                      <span className="text-gray-500 text-xs">
                        {hour12}:{minute} {ampm}
                      </span>
                    </>
                  );
                })()}
              </td>
              <td className="py-3 px-4 text-blue-400">{bet.betRegion || 'N/A'}</td>
              <td className="py-3 px-4 text-purple-400">
                {bet.betRegion === 'Kerala' ? '03:00 PM' : 
                 bet.betTimeSlot ? (
                  bet.betTimeSlot.includes(':') ? 
                    new Date(`1970-01-01T${bet.betTimeSlot}`).toLocaleTimeString('en-US', { 
                      hour: '2-digit', 
                      minute: '2-digit',
                      hour12: true 
                    }) :
                    bet.betTimeSlot 
                ) : 'N/A'}
              </td>
              <td className="py-3 px-4 font-mono">{bet.betNumber}</td>
              <td className="py-3 px-4">{bet.betType}</td>
              <td className="py-3 px-4 text-red-400">₹{bet.amount}</td>
              <td className="py-3 px-4">
                <Badge className={
                  bet.isWinner === true ? 'bg-green-500' : 
                  bet.isWinner === false ? 'bg-red-500' : 
                  (bet.isWinner === null && bet.actualWin && parseFloat(bet.actualWin) === parseFloat(bet.amount)) ? 'bg-blue-500' :
                  'bg-yellow-500'
                }>
                  {bet.isWinner === true ? 'Won' : 
                   bet.isWinner === false ? 'Lost' : 
                   (bet.isWinner === null && bet.actualWin && parseFloat(bet.actualWin) === parseFloat(bet.amount)) ? 'Refunded' :
                   'Pending'}
                </Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function UserWalletAdjustmentHistoryComponent({ userId }: { userId: string }) {
  const { data: adjustments, isLoading, error } = useQuery({
    queryKey: ["/api/admin/user-wallet-adjustments", userId],
    queryFn: async () => {
      const response = await fetch(`/api/admin/user-wallet-adjustments?userId=${userId}`);
      if (!response.ok) throw new Error('Failed to fetch wallet adjustments');
      return response.json();
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-white">Loading wallet adjustments...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-red-400">Error loading wallet adjustments</div>
      </div>
    );
  }

  if (!adjustments || adjustments.length === 0) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-gray-400">No wallet adjustments found</div>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-white">
        <thead>
          <tr className="border-b border-gray-600">
            <th className="text-left py-3 px-4">Date</th>
            <th className="text-left py-3 px-4">Operation</th>
            <th className="text-left py-3 px-4">Amount</th>
            <th className="text-left py-3 px-4">Description</th>
            <th className="text-left py-3 px-4">Balance After</th>
          </tr>
        </thead>
        <tbody>
          {adjustments.map((adjustment: any) => (
            <tr key={adjustment.id} className="border-b border-gray-700/50">
              <td className="py-3 px-4 text-gray-400">
                {new Date(adjustment.createdAt).toLocaleDateString()} {new Date(adjustment.createdAt).toLocaleTimeString()}
              </td>
              <td className="py-3 px-4">
                <Badge className={adjustment.type === 'admin_debit' ? 'bg-red-500' : 'bg-green-500'}>
                  {adjustment.type === 'admin_debit' ? 'Deducted Funds' : 'Added Funds'}
                </Badge>
              </td>
              <td className="py-3 px-4 font-mono">
                <span className={adjustment.type === 'admin_debit' ? 'text-red-400' : 'text-green-400'}>
                  {adjustment.type === 'admin_debit' ? '-' : '+'}₹{Math.abs(adjustment.amount)}
                </span>
              </td>
              <td className="py-3 px-4 text-gray-300">
                {adjustment.description || 'No description'}
              </td>
              <td className="py-3 px-4 text-blue-400 font-mono">
                ₹{adjustment.balanceAfter || 'N/A'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function UserTransactionHistoryComponent({ userId, type }: { userId: string; type: string }) {
  const { data: transactions, isLoading, error } = useQuery({
    queryKey: ["/api/admin/user-transactions", userId, type],
    queryFn: async () => {
      const response = await fetch(`/api/admin/user-transactions?userId=${userId}&type=${type}`);
      if (!response.ok) throw new Error('Failed to fetch user transactions');
      return response.json();
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-white">Loading {type} history...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-red-400">Error loading {type} history</div>
      </div>
    );
  }

  if (!transactions || transactions.length === 0) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-gray-400">No {type} history found</div>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-white">
        <thead>
          <tr className="border-b border-gray-600">
            <th className="text-left py-3 px-4">Date</th>
            <th className="text-left py-3 px-4">Amount</th>
            <th className="text-left py-3 px-4">Method</th>
            <th className="text-left py-3 px-4">Status</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((transaction: any) => (
            <tr key={transaction.id} className="border-b border-gray-700/50">
              <td className="py-3 px-4 text-gray-400">
                {new Date(transaction.createdAt).toLocaleDateString()}
              </td>
              <td className="py-3 px-4 text-green-400">₹{transaction.amount}</td>
              <td className="py-3 px-4">
                {(() => {
                  const method = transaction.method;
                  if (method?.startsWith('Bank (')) {
                    // Parse bank details from "Bank (Name - Account - IFSC)" format
                    const bankDetails = method.match(/Bank \((.+) - (.+) - (.+)\)/);
                    if (bankDetails) {
                      return (
                        <div className="text-sm">
                          <div className="text-blue-400 font-semibold">Bank Transfer</div>
                          <div className="text-white">Name: {bankDetails[1]}</div>
                          <div className="text-white">A/c: {bankDetails[2]}</div>
                          <div className="text-gray-400">IFSC: {bankDetails[3]}</div>
                        </div>
                      );
                    }
                  }
                  return method; // UPI or other methods
                })()}
              </td>
              <td className="py-3 px-4">
                <Badge className={
                  transaction.status === 'completed' ? 'bg-green-500' :
                  transaction.status === 'pending' ? 'bg-yellow-500' :
                  'bg-red-500'
                }>
                  {transaction.status}
                </Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Admin() {
  const { toast } = useToast();
  const { user, isAuthenticated, isLoading } = useAuth();
  const queryClient = useQueryClient();
  
  // Kerala and Nagaland number states
  const [keralaNumber, setKeralaNumber] = useState("");
  const [nagalandNumber, setNagalandNumber] = useState(""); // Kept for backward compatibility
  const [nagaland1PM, setNagaland1PM] = useState("");
  const [nagaland6PM, setNagaland6PM] = useState("");
  const [nagaland8PM, setNagaland8PM] = useState("");
  
  // Edit results states - removed unused variables


  
  // Date and time selection for results
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedTime, setSelectedTime] = useState("14:00"); // Default 2:00 PM
  
  // Payment methods states
  const [upiQrCode, setUpiQrCode] = useState("");
  const [upiLink, setUpiLink] = useState("");
  const [qrCodeFile, setQrCodeFile] = useState<File | null>(null);
  const [qrCodePreview, setQrCodePreview] = useState<string | null>(null);
  const [bankName, setBankName] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [ifscCode, setIfscCode] = useState("");
  const [editingPaymentMethod, setEditingPaymentMethod] = useState<any>(null);

  // User management states
  const [selectedUserId, setSelectedUserId] = useState("");
  const [balanceAmount, setBalanceAmount] = useState("");
  const [balanceType, setBalanceType] = useState("add");
  const [walletDescription, setWalletDescription] = useState("");
  const [selectedUserForHistory, setSelectedUserForHistory] = useState<string | null>(null);
  const [userSelectOpen, setUserSelectOpen] = useState(false);
  
  // Image viewing and UTR states
  const [viewingDepositImage, setViewingDepositImage] = useState<any>(null);
  const [utrInput, setUtrInput] = useState<string>('');
  const [editingDescription, setEditingDescription] = useState<any>(null);
  const [descriptionInput, setDescriptionInput] = useState<string>('');
  
  // Real-time notification states
  const [lastTransactionCount, setLastTransactionCount] = useState(0);
  const [showNotification, setShowNotification] = useState(false);
  
  // System settings states
  const [showBankTransfer, setShowBankTransfer] = useState(true);
  const [whatsappNumber, setWhatsappNumber] = useState('');
  
  // Transaction filtering states
  const [transactionDate, setTransactionDate] = useState(new Date().toISOString().split('T')[0]);
  const [transactionSearch, setTransactionSearch] = useState("");
  const [showAllTransactions, setShowAllTransactions] = useState(false);
  const [dateFilterOption, setDateFilterOption] = useState("custom");
  const [dateFilterOpen, setDateFilterOpen] = useState(false);
  
  // Member filtering states
  const [memberSearch, setMemberSearch] = useState("");
  const [memberRoleFilter, setMemberRoleFilter] = useState("all");
  const [memberBalanceFilter, setMemberBalanceFilter] = useState("all");
  const [memberDateFilter, setMemberDateFilter] = useState("");
  const [memberDateFilterOption, setMemberDateFilterOption] = useState("custom");
  const [memberDateFilterOpen, setMemberDateFilterOpen] = useState(false);
  
  // Bet details popup states
  const [selectedDrawForBets, setSelectedDrawForBets] = useState<number | null>(null);
  const [showBetDetailsDialog, setShowBetDetailsDialog] = useState(false);

  // Password reset states
  const [showPasswordResetDialog, setShowPasswordResetDialog] = useState(false);

  // Duplicate detection states
  const [duplicateSearchTerm, setDuplicateSearchTerm] = useState("");
  const [selectedUserForDuplicates, setSelectedUserForDuplicates] = useState<any>(null);
  const [duplicateAnalysisResults, setDuplicateAnalysisResults] = useState<any>(null);
  const [duplicateAnalysisLoading, setDuplicateAnalysisLoading] = useState(false);
  const [selectedUserForPasswordReset, setSelectedUserForPasswordReset] = useState<any>(null);
  const [resetCode, setResetCode] = useState("");
  const [codeExpiration, setCodeExpiration] = useState<string>("");

  // Focus preservation refs
  const keralaInputRef = useRef<HTMLInputElement>(null);
  const nagaland1PMInputRef = useRef<HTMLInputElement>(null);
  const nagaland6PMInputRef = useRef<HTMLInputElement>(null);
  const nagaland8PMInputRef = useRef<HTMLInputElement>(null);

  // Fetch current draw
  const { data: currentDraw, isLoading: drawLoading } = useQuery({
    queryKey: ["/api/draws/current"],
    enabled: !!user?.isAdmin,
  });

  // Fetch draw for selected date
  const { data: selectedDrawData } = useQuery({
    queryKey: ["/api/draws/by-date", selectedDate],
    enabled: !!user?.isAdmin && !!selectedDate,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    refetchOnReconnect: false,
    staleTime: 30000, // 30 seconds
  });

  // Fetch admin stats
  const { data: adminStats } = useQuery({
    queryKey: ["/api/admin/stats"],
    enabled: !!user?.isAdmin,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    refetchOnReconnect: false,
    staleTime: 30000, // 30 seconds
  });

  // Fetch all users
  const { data: allUsers } = useQuery({
    queryKey: ["/api/admin/users"],
    enabled: !!user?.isAdmin,
  });

  // Filter users based on search and filter criteria
  const filteredUsers = useMemo(() => {
    if (!allUsers) return [];
    
    return allUsers.filter((user: any) => {
      // Search filter
      const searchTerm = memberSearch.toLowerCase();
      const matchesSearch = !memberSearch || 
        (user.fullName || '').toLowerCase().includes(searchTerm) ||
        (user.username || '').toLowerCase().includes(searchTerm) ||
        (user.email || '').toLowerCase().includes(searchTerm) ||
        (user.mobileNumber || '').includes(searchTerm) ||
        (user.id || '').toString().includes(searchTerm);
      
      // Role filter
      const matchesRole = memberRoleFilter === 'all' ||
        (memberRoleFilter === 'admin' && user.isAdmin) ||
        (memberRoleFilter === 'user' && !user.isAdmin);
      
      // Balance filter
      const balance = parseFloat(user.balance || 0);
      const matchesBalance = memberBalanceFilter === 'all' ||
        (memberBalanceFilter === 'positive' && balance > 0) ||
        (memberBalanceFilter === 'zero' && balance === 0) ||
        (memberBalanceFilter === 'negative' && balance < 0);
      
      // Date filter
      const matchesDate = !memberDateFilter || 
        new Date(user.createdAt).toISOString().split('T')[0] === memberDateFilter;
      
      return matchesSearch && matchesRole && matchesBalance && matchesDate;
    });
  }, [allUsers, memberSearch, memberRoleFilter, memberBalanceFilter, memberDateFilter]);

  // Fetch all transactions with filtering support
  const { data: allTransactions, refetch: refetchTransactions } = useQuery({
    queryKey: ["/api/admin/transactions", transactionDate, transactionSearch, showAllTransactions],
    enabled: !!user?.isAdmin,
    refetchInterval: 5000, // Refetch every 5 seconds
    refetchIntervalInBackground: true,
    queryFn: async () => {
      const params = new URLSearchParams();
      if (!showAllTransactions) {
        params.append('date', transactionDate);
      } else {
        params.append('showAll', 'true');
      }
      if (transactionSearch) {
        params.append('search', transactionSearch);
      }
      
      const response = await fetch(`/api/admin/transactions?${params.toString()}`);
      if (!response.ok) throw new Error('Failed to fetch transactions');
      return response.json();
    },
  });

  // Fetch payment methods
  const { data: paymentMethods } = useQuery({
    queryKey: ["/api/payment-methods"],
    enabled: !!user?.isAdmin,
  });

  // Fetch system settings
  const { data: systemSettings } = useQuery({
    queryKey: ["/api/admin/settings"],
    enabled: !!user?.isAdmin,
  });

  // Update local state when system settings are fetched
  useEffect(() => {
    if (systemSettings) {
      setShowBankTransfer(systemSettings.showBankTransfer ?? true);
    }
  }, [systemSettings]);

  // Fetch WhatsApp number
  const { data: whatsappData } = useQuery({
    queryKey: ["/api/admin/whatsapp"],
  });

  // Fetch referral overview (disable caching for real-time commission data)
  const { data: referralOverview } = useQuery({
    queryKey: ["/api/admin/referral-overview"],
    enabled: !!user?.isAdmin,
    staleTime: 0, // Always fetch fresh data
    cacheTime: 0, // Don't cache results
    refetchOnWindowFocus: true, // Refetch when window gains focus
  });

  useEffect(() => {
    if (whatsappData) {
      setWhatsappNumber(whatsappData.phoneNumber || '917219839318');
    }
  }, [whatsappData]);

  // Handle date filter changes
  const handleDateFilterChange = (filterOption: string) => {
    setDateFilterOption(filterOption);
    setDateFilterOpen(false);
    
    const dateRange = getDateRangeForFilter(filterOption);
    
    if (dateRange.showAll) {
      setShowAllTransactions(true);
    } else if (dateRange.startDate) {
      setShowAllTransactions(false);
      setTransactionDate(dateRange.startDate);
    }
  };

  // Handle member date filter changes
  const handleMemberDateFilterChange = (filterOption: string) => {
    setMemberDateFilterOption(filterOption);
    setMemberDateFilterOpen(false);
    
    const dateRange = getDateRangeForFilter(filterOption);
    
    if (dateRange.showAll) {
      setMemberDateFilter("");
    } else if (dateRange.startDate) {
      setMemberDateFilter(dateRange.startDate);
    }
  };

  // Fetch bet details for selected draw
  const { data: betDetails, isLoading: betDetailsLoading } = useQuery({
    queryKey: [`/api/admin/draws/${selectedDrawForBets}/bets`],
    enabled: !!user?.isAdmin && selectedDrawForBets !== null,
    staleTime: 30000,
  });

  // Function to open bet details popup
  const openBetDetails = (drawId: number) => {
    setSelectedDrawForBets(drawId);
    setShowBetDetailsDialog(true);
  };

  // Individual draw result mutations
  const setKeralaNumberMutation = useMutation({
    mutationFn: async () => {
      if (!selectedDate || !keralaNumber) {
        throw new Error("Date and Kerala number are required");
      }
      
      await apiRequest("POST", "/api/admin/draw/result", {
        drawDate: selectedDate,
        drawTime: "13:00", // Kerala draws at 1 PM
        keralaNumber,
        betTimeSlot: "kerala", // Specify which draw we're setting
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Kerala 1:00 PM result set successfully!",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/draws/current"] });
      queryClient.invalidateQueries({ queryKey: ["/api/draws/by-date", selectedDate] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const setNagaland1PMMutation = useMutation({
    mutationFn: async () => {
      if (!selectedDate || !nagaland1PM) {
        throw new Error("Date and Nagaland 1PM number are required");
      }
      
      await apiRequest("POST", "/api/admin/draw/result", {
        drawDate: selectedDate,
        drawTime: "13:00", // Nagaland 1PM draws at 1 PM
        nagaland1PM,
        betTimeSlot: "nagaland1pm", // Specify which draw we're setting
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Nagaland 1:00 PM result set successfully!",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/draws/current"] });
      queryClient.invalidateQueries({ queryKey: ["/api/draws/by-date", selectedDate] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const setNagaland6PMMutation = useMutation({
    mutationFn: async () => {
      if (!selectedDate || !nagaland6PM) {
        throw new Error("Date and Nagaland 6PM number are required");
      }
      
      await apiRequest("POST", "/api/admin/draw/result", {
        drawDate: selectedDate,
        drawTime: "18:00", // Nagaland 6PM draws at 6 PM
        nagaland6PM,
        betTimeSlot: "nagaland6pm", // Specify which draw we're setting
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Nagaland 6:00 PM result set successfully!",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/draws/current"] });
      queryClient.invalidateQueries({ queryKey: ["/api/draws/by-date", selectedDate] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const setNagaland8PMMutation = useMutation({
    mutationFn: async () => {
      if (!selectedDate || !nagaland8PM) {
        throw new Error("Date and Nagaland 8PM number are required");
      }
      
      await apiRequest("POST", "/api/admin/draw/result", {
        drawDate: selectedDate,
        drawTime: "20:00", // Nagaland 8PM draws at 8 PM
        nagaland8PM,
        betTimeSlot: "nagaland8pm", // Specify which draw we're setting
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Nagaland 8:00 PM result set successfully!",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/draws/current"] });
      queryClient.invalidateQueries({ queryKey: ["/api/draws/by-date", selectedDate] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Edit result mutation for historical draws
  const editResultMutation = useMutation({
    mutationFn: async ({ drawId, drawType, number }: { drawId: number, drawType: string, number: string }) => {
      await apiRequest("POST", "/api/admin/draw/edit-result", {
        drawId,
        drawType,
        number,
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Draw result updated successfully! All related bets have been processed.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/draws/history"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Handler for editing individual draw results
  const handleEditResult = (drawId: number, drawType: string, number: string) => {
    editResultMutation.mutate({ drawId, drawType, number });
  };

  // Clear result mutation for clearing mistakenly set numbers
  const clearResultMutation = useMutation({
    mutationFn: async ({ drawId, drawType }: { drawId: number, drawType: string }) => {
      await apiRequest("POST", "/api/admin/draw/clear-result", {
        drawId,
        drawType,
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Draw result cleared successfully! Related bets have been reset to pending.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/draws/history"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Handler for clearing individual draw results
  const handleClearResult = (drawId: number, drawType: string) => {
    clearResultMutation.mutate({ drawId, drawType });
  };

  // Set all numbers at once mutation (for convenience)
  const setAllNumbersMutation = useMutation({
    mutationFn: async () => {
      if (!selectedDate || !keralaNumber || !nagaland1PM || !nagaland4PM || !nagaland8PM) {
        throw new Error("Date and all 4 numbers are required");
      }
      
      await apiRequest("POST", "/api/admin/draw/result", {
        drawDate: selectedDate,
        drawTime: "13:00", // Use 1 PM as default time for all results
        keralaNumber,
        nagaland1PM,
        nagaland4PM,
        nagaland8PM,
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "All 4 draw results set successfully!",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/draws/current"] });
      queryClient.invalidateQueries({ queryKey: ["/api/draws/by-date", selectedDate] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      
      // Clear form after success
      setTimeout(() => {
        setKeralaNumber("");
        setNagaland1PM("");
        setNagaland4PM("");
        setNagaland8PM("");
      }, 2000);
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: error.message || "Failed to set Kerala and Nagaland numbers",
        variant: "destructive",
      });
    },
  });

  // Update user balance mutation
  const updateBalanceMutation = useMutation({
    mutationFn: async () => {
      if (!selectedUserId || !balanceAmount) {
        throw new Error("User ID and amount are required");
      }
      
      const amount = balanceType === "add" ? balanceAmount : `-${balanceAmount}`;
      await apiRequest("POST", "/api/admin/update-balance", {
        userId: selectedUserId,
        amount: amount,
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "User balance updated successfully!",
      });
      setSelectedUserId("");
      setBalanceAmount("");
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: error.message || "Failed to update balance",
        variant: "destructive",
      });
    },
  });

  // Update transaction status mutation
  const updateTransactionStatusMutation = useMutation({
    mutationFn: async ({ transactionId, status, userId, amount, type }: {
      transactionId: number;
      status: string;
      userId: string;
      amount: string;
      type: string;
    }) => {
      await apiRequest("POST", "/api/admin/transactions/status", {
        transactionId,
        status,
        userId,
        amount,
        type,
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Transaction status updated successfully!",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: error.message || "Failed to update transaction status",
        variant: "destructive",
      });
    },
  });

  // Generate reset code mutation
  const resetPasswordMutation = useMutation({
    mutationFn: async () => {
      if (!selectedUserForPasswordReset) {
        throw new Error("User is required");
      }
      
      const response = await apiRequest("POST", "/api/admin/generate-reset-code", {
        userId: selectedUserForPasswordReset.id,
      });
      return response.json();
    },
    onSuccess: (data: any) => {
      console.log("Reset code response:", data);
      if (data && data.resetCode) {
        setResetCode(data.resetCode);
        setCodeExpiration(data.expiresAt);
        toast({
          title: "Reset Code Generated",
          description: `Reset code generated for ${selectedUserForPasswordReset?.username}. Code expires in 15 minutes.`,
        });
      } else {
        console.error("Invalid response structure:", data);
        toast({
          title: "Error",
          description: "Invalid response from server",
          variant: "destructive",
        });
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to generate reset code",
        variant: "destructive",
      });
    },
  });

  // UPI QR Code mutation with file upload
  const updateUpiMutation = useMutation({
    mutationFn: async () => {
      if (!qrCodeFile && !upiQrCode) {
        throw new Error("Please select a QR code image file or provide a URL");
      }
      
      const formData = new FormData();
      formData.append("type", "upi");
      formData.append("name", "Main UPI");
      formData.append("isActive", "true");
      
      if (qrCodeFile) {
        formData.append("qrCode", qrCodeFile);
      } else if (upiQrCode) {
        formData.append("upiQrCode", upiQrCode);
      }
      
      if (upiLink) {
        formData.append("upiLink", upiLink);
      }
      
      const response = await fetch("/api/admin/payment-methods", {
        method: "POST",
        body: formData,
        credentials: "include"
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        try {
          const errorJson = JSON.parse(errorText);
          throw new Error(errorJson.message || "Failed to upload QR code");
        } catch {
          throw new Error(`Upload failed: ${response.status} ${response.statusText}`);
        }
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success", 
        description: "UPI QR Code updated successfully!",
      });
      setUpiQrCode("");
      setUpiLink("");
      setQrCodeFile(null);
      setQrCodePreview(null);
      queryClient.invalidateQueries({ queryKey: ["/api/payment-methods"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Bank account mutation
  const addBankMutation = useMutation({
    mutationFn: async () => {
      if (!bankName || !accountName || !accountNumber || !ifscCode) {
        throw new Error("All bank details are required");
      }
      
      await apiRequest("POST", "/api/admin/payment-methods", {
        type: "bank",
        name: bankName,
        bankName: bankName,
        accountName: accountName,
        accountNumber: accountNumber,
        ifscCode: ifscCode,
        isActive: true
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Bank account added successfully!",
      });
      setBankName("");
      setAccountName("");
      setAccountNumber("");
      setIfscCode("");
      queryClient.invalidateQueries({ queryKey: ["/api/payment-methods"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Toggle freeze mutation
  const toggleFreezeMutation = useMutation({
    mutationFn: async ({ id, isFrozen }: { id: number; isFrozen: boolean }) => {
      await apiRequest("PUT", `/api/payment-methods/${id}`, {
        isFrozen: isFrozen
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Payment method status updated successfully!",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/payment-methods"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // System settings mutation
  const updateSettingsMutation = useMutation({
    mutationFn: async (settings: { showBankTransfer: boolean }) => {
      await apiRequest("POST", "/api/admin/settings", settings);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Settings updated successfully!",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/settings"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // WhatsApp number mutation
  const updateWhatsappMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/admin/whatsapp", { phoneNumber: whatsappNumber });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "WhatsApp number updated successfully!",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/whatsapp"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Wallet management mutation
  const walletUpdateMutation = useMutation({
    mutationFn: async ({ userId, amount, operation, description }: { 
      userId: string; 
      amount: string; 
      operation: 'add' | 'subtract'; 
      description: string; 
    }) => {
      await apiRequest("POST", "/api/admin/update-balance", { userId, amount, operation, description });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Wallet updated successfully!",
      });
      setSelectedUserId("");
      setBalanceAmount("");
      setWalletDescription("");
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // UTR update mutation
  const updateUtrMutation = useMutation({
    mutationFn: async ({ transactionId, utrNumber }: { transactionId: number; utrNumber: string }) => {
      const response = await fetch(`/api/admin/transactions/${transactionId}/utr`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ utrNumber }),
      });
      if (!response.ok) {
        throw new Error('Failed to update UTR number');
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "UTR Updated",
        description: "UTR number updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/transactions"] });
      setViewingDepositImage(null);
      setUtrInput('');
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update UTR",
        variant: "destructive",
      });
    },
  });

  const updateDescriptionMutation = useMutation({
    mutationFn: async ({ transactionId, description }: { transactionId: number; description: string }) => {
      const response = await fetch(`/api/admin/transactions/${transactionId}/description`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ description }),
      });
      if (!response.ok) {
        throw new Error('Failed to update description');
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Description Updated",
        description: "Transaction description updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/transactions"] });
      setEditingDescription(null);
      setDescriptionInput('');
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update description",
        variant: "destructive",
      });
    },
  });

  // Create notification sound function with multiple beeps
  const playNotificationSound = () => {
    console.log('🔊 TRIGGERING AUDIO NOTIFICATION...');
    try {
      // Multiple audio methods for better compatibility
      
      // Method 1: Web Audio API
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      // Resume audio context if suspended (required by Chrome)
      if (audioContext.state === 'suspended') {
        audioContext.resume().then(() => {
          console.log('🔊 Audio context resumed');
        });
      }
      
      // Play 3 loud beeps to make it more noticeable
      for (let i = 0; i < 3; i++) {
        setTimeout(() => {
          try {
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            // Higher frequency for more attention-grabbing sound
            oscillator.frequency.setValueAtTime(1200, audioContext.currentTime);
            oscillator.frequency.setValueAtTime(900, audioContext.currentTime + 0.1);
            oscillator.frequency.setValueAtTime(1200, audioContext.currentTime + 0.2);
            
            // Maximum volume
            gainNode.gain.setValueAtTime(1.0, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.4);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.4);
            
            console.log(`🔊 Beep ${i + 1}/3 played successfully`);
          } catch (beepError) {
            console.log(`🔊 Beep ${i + 1} failed:`, beepError);
          }
        }, i * 400); // 400ms between beeps
      }
      
      // Method 2: HTML5 Audio fallback
      try {
        // Create audio from data URL (simple beep)
        const audioUrl = "data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmEbBSuBzvLZcSUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjWa2/LDciUFJHfH8N2QQAoUXrTp66hVFApGn+DyvmEbBSuR1/LNeSsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmEbBSuF1/LPeywFL4XJ8NuOPwkWXLPq5aVSEQtNn97wqV8YDjuR1/LNeSsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmEbBTGQ1/LMeSkFEzvE7tiMOQgXYbPm6qlbFw1EnOH1t2EbBSJ/yvLVeSMAJHfH8N2QQAoUXrTp66hVFApGn+DyvmEbBSuF1/LPeywFJGfE7tiNOQgXXrTp66hVFApGn+DyvmEbBSuR1/LNeSsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmEbBSuF1/LPeywFJHfH8N2QQAoUXrTp66hVFApGn+DyvmEbBSuR1/LNeSsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmEbBSuF1/LPeywFJHfH8N2QQAoUXrTp66hVFApGn+DyvmEbBSuR1/LNeSsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmEbBSuF1/LPeywFJHfH8N2QQAoUXrTp66hVFApGn+DyvmEbBSuR1/LNeSsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmEbBSuF1/LPeywFJHfH8N2QQAoUXrTp66hVFApGn+DyvmEbBSuR1/LNeSsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmEbBSuF1/LPeywFJHfH8N2QQAoUXrTp66hVFApGn+DyvmEbBSuR1/LNeSsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmEbBSuF1/LPeywFJHfH8N2QQAoUXrTp66hVFApGn+DyvmEbBSuR1/LNeSsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmEbBSuF1/LPeywFJHfH8N2QQAoUXrTp66hVFApGn+DyvmEbBSuR1/LNeSsFK4XJ8NuOPwkWXL";
        const audio = new Audio(audioUrl);
        audio.volume = 1.0;
        audio.play().then(() => {
          console.log('🔊 Fallback audio played successfully');
        }).catch(err => {
          console.log('🔊 Fallback audio failed:', err);
        });
      } catch (audioError) {
        console.log('🔊 HTML5 Audio fallback failed:', audioError);
      }
      
      // Change page title to alert admin
      const originalTitle = document.title;
      document.title = "🔔 NEW DEPOSIT! - " + originalTitle;
      
      // Flash page title for background tabs
      let flashCount = 0;
      const titleFlash = setInterval(() => {
        document.title = flashCount % 2 === 0 ? "🔔 NEW DEPOSIT!" : "💰 PENDING APPROVAL";
        flashCount++;
        if (flashCount > 20) { // Flash for 10 seconds
          clearInterval(titleFlash);
          document.title = originalTitle;
        }
      }, 500);
      
      console.log('🔊 Audio notification sequence initiated');
      
    } catch (error) {
      console.error('🔊 Sound notification failed:', error);
      
      // Last resort: try simple beep
      try {
        console.log('\u0007'); // ASCII bell character
      } catch (e) {
        console.log('🔊 All audio methods failed');
      }
    }
  };

  // Cross-tab notification system using multiple methods
  useEffect(() => {
    // Method 1: localStorage events  
    const handleStorageEvent = (e: StorageEvent) => {
      if (e.key === 'admin_deposit_notification' && e.newValue) {
        console.log('🔔 STORAGE EVENT DETECTED:', e.newValue);
        const notificationData = JSON.parse(e.newValue);
        if (Date.now() - notificationData.timestamp < 10000) { // Only trigger if within 10 seconds
          console.log('🔔 CROSS-TAB NOTIFICATION RECEIVED! Playing sound...');
          playNotificationSound();
          setShowNotification(true);
          setTimeout(() => setShowNotification(false), 8000);
        } else {
          console.log('🔔 Notification too old, ignoring');
        }
      }
    };

    // Method 2: BroadcastChannel API for better cross-tab communication
    let broadcastChannel: BroadcastChannel | null = null;
    try {
      broadcastChannel = new BroadcastChannel('admin_notifications');
      broadcastChannel.addEventListener('message', (event) => {
        console.log('🔔 BROADCAST CHANNEL MESSAGE:', event.data);
        if (event.data.type === 'new_deposit' && Date.now() - event.data.timestamp < 10000) {
          console.log('🔔 BROADCAST NOTIFICATION RECEIVED! Playing sound...');
          playNotificationSound();
          setShowNotification(true);
          setTimeout(() => setShowNotification(false), 8000);
        }
      });
      console.log('🔔 BroadcastChannel initialized');
    } catch (error) {
      console.log('🔔 BroadcastChannel not supported:', error);
    }

    // Global deposit count checker that works even when tab is not focused
    let lastGlobalDepositCount = 0;
    const checkDepositsAggressively = async () => {
      try {
        const response = await fetch('/api/admin/transactions');
        if (response.ok) {
          const transactions = await response.json();
          const pendingDeposits = transactions.filter((t: any) => t.type === 'deposit' && t.status === 'pending');
          const currentCount = pendingDeposits.length;
          
          console.log(`🔔 Background check: ${lastGlobalDepositCount} → ${currentCount} pending deposits`);
          
          if (lastGlobalDepositCount >= 0 && currentCount > lastGlobalDepositCount) {
            console.log(`🔔 BACKGROUND CHECK DETECTED NEW DEPOSIT! ${lastGlobalDepositCount} → ${currentCount}`);
            console.log('🔊 CALLING playNotificationSound() from background check...');
            
            // Trigger notifications immediately
            playNotificationSound();
            setShowNotification(true);
            setTimeout(() => setShowNotification(false), 8000);
            
            // Notify all other admin tabs using multiple methods
            const backgroundNotificationData = {
              timestamp: Date.now(),
              count: currentCount,
              message: 'New deposit detected by background check',
              tabId: Math.random().toString(36) // Unique tab identifier
            };
            console.log('🔔 Background check setting notifications:', backgroundNotificationData);
            
            // Method 1: localStorage 
            localStorage.removeItem('admin_deposit_notification');
            setTimeout(() => {
              localStorage.setItem('admin_deposit_notification', JSON.stringify(backgroundNotificationData));
            }, 100);

            // Method 2: BroadcastChannel
            try {
              const bc = new BroadcastChannel('admin_notifications');
              bc.postMessage({
                type: 'new_deposit',
                timestamp: Date.now(),
                count: currentCount,
                source: 'background_check'
              });
              console.log('🔔 BroadcastChannel message sent');
              bc.close();
            } catch (error) {
              console.log('🔔 BroadcastChannel send failed:', error);
            }
            
            setTimeout(() => {
              localStorage.removeItem('admin_deposit_notification');
            }, 15000);
          }
          
          // Update count for next check
          lastGlobalDepositCount = currentCount;
        }
      } catch (error) {
        console.log('Background deposit check failed:', error);
      }
    };

    // Initialize immediately and check every 2 seconds regardless of tab focus
    checkDepositsAggressively();
    const aggressiveInterval = setInterval(checkDepositsAggressively, 2000);

    window.addEventListener('storage', handleStorageEvent);
    
    return () => {
      window.removeEventListener('storage', handleStorageEvent);
      clearInterval(aggressiveInterval);
      if (broadcastChannel) {
        broadcastChannel.close();
      }
    };
  }, []);

  // Detect new deposits and trigger notifications across all admin tabs
  useEffect(() => {
    if (allTransactions && allTransactions.length > 0) {
      const pendingDeposits = allTransactions.filter((t: any) => t.type === 'deposit' && t.status === 'pending');
      const currentCount = pendingDeposits.length;
      
      if (lastTransactionCount >= 0 && currentCount > lastTransactionCount) {
        // New pending deposit detected - log and trigger all notifications
        console.log(`🔔 NEW DEPOSIT DETECTED! Count: ${lastTransactionCount} → ${currentCount}`);
        
        // Trigger notification in current tab
        playNotificationSound();
        setShowNotification(true);
        setTimeout(() => setShowNotification(false), 8000);
        
        // Trigger notification in all other admin tabs via localStorage
        const notificationData = {
          timestamp: Date.now(),
          count: currentCount,
          message: 'New deposit pending approval',
          tabId: Math.random().toString(36) // Unique tab identifier
        };
        console.log('🔔 Setting localStorage notification:', notificationData);
        
        // Notify other tabs using multiple methods
        localStorage.removeItem('admin_deposit_notification');
        setTimeout(() => {
          localStorage.setItem('admin_deposit_notification', JSON.stringify(notificationData));
          console.log('🔔 localStorage set after delay');
        }, 100);

        // Also use BroadcastChannel
        try {
          const bc = new BroadcastChannel('admin_notifications');
          bc.postMessage({
            type: 'new_deposit',
            timestamp: Date.now(),
            count: currentCount,
            source: 'transaction_detection'
          });
          console.log('🔔 BroadcastChannel message sent from transaction detection');
          bc.close();
        } catch (error) {
          console.log('🔔 BroadcastChannel send failed:', error);
        }
        
        // Clean up the localStorage event after a few seconds
        setTimeout(() => {
          localStorage.removeItem('admin_deposit_notification');
        }, 10000);
        
        // Skip browser notifications - focus on audio alerts and visual indicators
      }
      
      setLastTransactionCount(currentCount);
    }
  }, [allTransactions, lastTransactionCount]);

// Modal component for editing results
function EditModalContent({ draw, onEditResult, onClearResult, user }: { draw: any; onEditResult: (drawId: number, drawType: string, number: string) => void; onClearResult: (drawId: number, drawType: string) => void; user: any }) {
  const [editNumbers, setEditNumbers] = useState({
    kerala: draw.keralaNumber || '',
    nagaland1pm: draw.nagaland1PM || '',
    nagaland6pm: draw.nagaland6PM || '',
    nagaland8pm: draw.nagaland8PM || ''
  });

  return (
    <div className="grid grid-cols-2 gap-4">
      {/* Kerala Edit */}
      <div className="bg-black/30 rounded-lg p-4">
        <h5 className="text-yellow-400 text-sm font-medium mb-2">Kerala 1PM</h5>
        <input
          type="text"
          value={editNumbers.kerala}
          onChange={(e) => {
            if (!isFullAdmin(user)) return;
            const value = e.target.value.replace(/\D/g, '').slice(0, 3);
            setEditNumbers(prev => ({ ...prev, kerala: value }));
          }}
          disabled={!isFullAdmin(user)}
          className={`w-full border-0 text-black text-center text-lg font-bold rounded-lg h-10 px-3 outline-none ${
            isFullAdmin(user) 
              ? 'bg-gradient-to-r from-yellow-500 to-orange-500' 
              : 'bg-gray-400 cursor-not-allowed opacity-50'
          }`}
          placeholder="000"
          maxLength={3}
        />
        <div className="flex gap-1 mt-2">
          {isFullAdmin(user) ? (
            <>
              <Button
                onClick={() => onEditResult(draw.id, 'kerala', editNumbers.kerala)}
                disabled={editNumbers.kerala.length !== 3}
                className="flex-1 bg-yellow-600 hover:bg-yellow-700 text-white text-xs"
              >
                Set Kerala
              </Button>
              {draw.keralaNumber && (
                <Button
                  onClick={() => onClearResult(draw.id, 'kerala')}
                  variant="destructive"
                  size="sm"
                  className="px-2 text-xs"
                >
                  Clear
                </Button>
              )}
            </>
          ) : (
            <div className="flex-1 bg-blue-500/20 border border-blue-500/40 text-blue-300 text-center py-2 px-3 rounded text-xs">
              View Only - Contact Full Admin
            </div>
          )}
        </div>
      </div>

      {/* Nagaland 1PM Edit */}
      <div className="bg-black/30 rounded-lg p-4">
        <h5 className="text-green-400 text-sm font-medium mb-2">Nagaland 1PM</h5>
        <input
          type="text"
          value={editNumbers.nagaland1pm}
          onChange={(e) => {
            if (!isFullAdmin(user)) return;
            const value = e.target.value.replace(/\D/g, '').slice(0, 3);
            setEditNumbers(prev => ({ ...prev, nagaland1pm: value }));
          }}
          disabled={!isFullAdmin(user)}
          className={`w-full border-0 text-black text-center text-lg font-bold rounded-lg h-10 px-3 outline-none ${
            isFullAdmin(user) 
              ? 'bg-gradient-to-r from-green-500 to-teal-500' 
              : 'bg-gray-400 cursor-not-allowed opacity-50'
          }`}
          placeholder="000"
          maxLength={3}
        />
        <div className="flex gap-1 mt-2">
          {isFullAdmin(user) ? (
            <>
              <Button
                onClick={() => onEditResult(draw.id, 'nagaland1pm', editNumbers.nagaland1pm)}
                disabled={editNumbers.nagaland1pm.length !== 3}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white text-xs"
              >
                Set N1PM
              </Button>
              {draw.nagaland1PM && (
                <Button
                  onClick={() => onClearResult(draw.id, 'nagaland1pm')}
                  variant="destructive"
                  size="sm"
                  className="px-2 text-xs"
                >
                  Clear
                </Button>
              )}
            </>
          ) : (
            <div className="flex-1 bg-blue-500/20 border border-blue-500/40 text-blue-300 text-center py-2 px-3 rounded text-xs">
              View Only - Contact Full Admin
            </div>
          )}
        </div>
      </div>

      {/* Nagaland 6PM Edit */}
      <div className="bg-black/30 rounded-lg p-4">
        <h5 className="text-green-400 text-sm font-medium mb-2">Nagaland 6PM</h5>
        <input
          type="text"
          value={editNumbers.nagaland6pm}
          onChange={(e) => {
            if (!isFullAdmin(user)) return;
            const value = e.target.value.replace(/\D/g, '').slice(0, 3);
            setEditNumbers(prev => ({ ...prev, nagaland6pm: value }));
          }}
          disabled={!isFullAdmin(user)}
          className={`w-full border-0 text-black text-center text-lg font-bold rounded-lg h-10 px-3 outline-none ${
            isFullAdmin(user) 
              ? 'bg-gradient-to-r from-green-500 to-teal-500' 
              : 'bg-gray-400 cursor-not-allowed opacity-50'
          }`}
          placeholder="000"
          maxLength={3}
        />
        <div className="flex gap-1 mt-2">
          {isFullAdmin(user) ? (
            <>
              <Button
                onClick={() => onEditResult(draw.id, 'nagaland6pm', editNumbers.nagaland6pm)}
                disabled={editNumbers.nagaland6pm.length !== 3}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white text-xs"
              >
                Set N6PM
              </Button>
              {draw.nagaland6PM && (
                <Button
                  onClick={() => onClearResult(draw.id, 'nagaland6pm')}
                  variant="destructive"
                  size="sm"
                  className="px-2 text-xs"
                >
                  Clear
                </Button>
              )}
            </>
          ) : (
            <div className="flex-1 bg-blue-500/20 border border-blue-500/40 text-blue-300 text-center py-2 px-3 rounded text-xs">
              View Only - Contact Full Admin
            </div>
          )}
        </div>
      </div>

      {/* Nagaland 8PM Edit */}
      <div className="bg-black/30 rounded-lg p-4">
        <h5 className="text-green-400 text-sm font-medium mb-2">Nagaland 8PM</h5>
        <input
          type="text"
          value={editNumbers.nagaland8pm}
          onChange={(e) => {
            if (!isFullAdmin(user)) return;
            const value = e.target.value.replace(/\D/g, '').slice(0, 3);
            setEditNumbers(prev => ({ ...prev, nagaland8pm: value }));
          }}
          disabled={!isFullAdmin(user)}
          className={`w-full border-0 text-black text-center text-lg font-bold rounded-lg h-10 px-3 outline-none ${
            isFullAdmin(user) 
              ? 'bg-gradient-to-r from-green-500 to-teal-500' 
              : 'bg-gray-400 cursor-not-allowed opacity-50'
          }`}
          placeholder="000"
          maxLength={3}
        />
        <div className="flex gap-1 mt-2">
          {isFullAdmin(user) ? (
            <>
              <Button
                onClick={() => onEditResult(draw.id, 'nagaland8pm', editNumbers.nagaland8pm)}
                disabled={editNumbers.nagaland8pm.length !== 3}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white text-xs"
              >
                Set N8PM
              </Button>
              {draw.nagaland8PM && (
                <Button
                  onClick={() => onClearResult(draw.id, 'nagaland8pm')}
                  variant="destructive"
                  size="sm"
                  className="px-2 text-xs"
                >
                  Clear
                </Button>
              )}
            </>
          ) : (
            <div className="flex-1 bg-blue-500/20 border border-blue-500/40 text-blue-300 text-center py-2 px-3 rounded text-xs">
              View Only - Contact Full Admin
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function HistoryComponent({ onEditResult, onBetDetails, user }: { 
  onEditResult: (drawId: number, drawType: string, number: string) => void;
  onBetDetails: (drawId: number) => void;
  user: any;
}) {
  const { data: historicalDraws } = useQuery({
    queryKey: ["/api/admin/draws/history"],
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    refetchOnReconnect: false,
    staleTime: 30000, // 30 seconds
  });

  return (
    <div className="space-y-6">
      {historicalDraws?.map((draw: any) => (
        <div key={draw.id} className="bg-black/30 rounded-xl p-6 border border-gray-700">
          {/* Draw Header */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-4">
              <div className="text-white font-bold text-xl">
                {new Date(draw.drawDate).toLocaleDateString('en-IN', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </div>
              <Badge className={draw.isCompleted ? 'bg-green-500' : 'bg-yellow-500'}>
                {draw.isCompleted ? 'Completed' : 'Pending'}
              </Badge>
            </div>
            <div className="text-slate-400 text-sm">
              Draw #{draw.id}
            </div>
          </div>

          {/* Winning Numbers - All 4 Draws */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-gradient-to-r from-yellow-500 to-orange-500 p-4 rounded-xl text-center">
              <div className="text-black text-xs font-medium mb-1">Kerala</div>
              <div className="text-black text-xs font-medium mb-1">3:00 PM</div>
              <div className="text-black text-2xl font-bold">{draw.keralaNumber || "---"}</div>
            </div>
            <div className="bg-gradient-to-r from-green-500 to-teal-500 p-4 rounded-xl text-center">
              <div className="text-black text-xs font-medium mb-1">Nagaland</div>
              <div className="text-black text-xs font-medium mb-1">1:00 PM</div>
              <div className="text-black text-2xl font-bold">{draw.nagaland1PM || "---"}</div>
            </div>
            <div className="bg-gradient-to-r from-green-500 to-teal-500 p-4 rounded-xl text-center">
              <div className="text-black text-xs font-medium mb-1">Nagaland</div>
              <div className="text-black text-xs font-medium mb-1">6:00 PM</div>
              <div className="text-black text-2xl font-bold">{draw.nagaland6PM || "---"}</div>
            </div>
            <div className="bg-gradient-to-r from-green-500 to-teal-500 p-4 rounded-xl text-center">
              <div className="text-black text-xs font-medium mb-1">Nagaland</div>
              <div className="text-black text-xs font-medium mb-1">8:00 PM</div>
              <div className="text-black text-2xl font-bold">{draw.nagaland8PM || "---"}</div>
            </div>
          </div>

          {/* Edit Results Button - Role Protected */}
          <div className="text-center mb-4">
            {isFullAdmin(user) ? (
              <Dialog>
                <DialogTrigger asChild>
                  <Button className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 text-sm">
                    Edit Results
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-black border-gray-700 text-white max-w-2xl">
                  <DialogHeader>
                    <DialogTitle className="text-white">Edit Results for {new Date(draw.drawDate).toLocaleDateString()}</DialogTitle>
                    <DialogDescription className="text-slate-400">
                      Update the winning numbers for this draw
                    </DialogDescription>
                  </DialogHeader>
                  
                  <EditModalContent draw={draw} onEditResult={handleEditResult} onClearResult={handleClearResult} user={user} />
                </DialogContent>
              </Dialog>
            ) : (
              <div className="bg-blue-500/20 border border-blue-500/40 text-blue-300 text-center py-2 px-6 rounded text-sm">
                <Eye className="w-4 h-4 mx-auto mb-1" />
                View Only - Contact Full Admin to Edit Results
              </div>
            )}
          </div>



          {/* Statistics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div 
              className="bg-gray-800/50 p-4 rounded-lg text-center cursor-pointer hover:bg-gray-700/50 transition-colors"
              onClick={() => onBetDetails(draw.id)}
            >
              <div className="text-2xl font-bold text-white">{draw.totalBets || 0}</div>
              <div className="text-slate-400 text-sm">Total Bets</div>
              <div className="text-blue-400 text-xs mt-1">Click to view details</div>
            </div>
            <div className="bg-gray-800/50 p-4 rounded-lg text-center">
              <div className="text-2xl font-bold text-red-400">₹{draw.totalBetAmount || 0}</div>
              <div className="text-slate-400 text-sm">Total Bet Amount</div>
            </div>
            <div className="bg-gray-800/50 p-4 rounded-lg text-center">
              <div className="text-2xl font-bold text-green-400">{draw.totalWinners || 0}</div>
              <div className="text-slate-400 text-sm">Winners</div>
            </div>
            <div className="bg-gray-800/50 p-4 rounded-lg text-center">
              <div className="text-2xl font-bold text-green-400">₹{draw.totalPayout || 0}</div>
              <div className="text-slate-400 text-sm">Total Payout</div>
            </div>
          </div>

          {/* Detailed Breakdown */}
          <div className="mt-6 bg-black/20 rounded-lg p-4">
            <h4 className="text-white font-semibold mb-3">Bet Type Breakdown</h4>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center">
                <div className="text-yellow-400 text-lg font-bold">{draw.exactBets || 0}</div>
                <div className="text-slate-400 text-sm">Exact Bets</div>
                <div className="text-green-400 text-sm">₹{draw.exactPayout || 0} payout</div>
              </div>
              <div className="text-center">
                <div className="text-blue-400 text-lg font-bold">{draw.boxBets || 0}</div>
                <div className="text-slate-400 text-sm">Box Bets</div>
                <div className="text-green-400 text-sm">₹{draw.boxPayout || 0} payout</div>
              </div>
              <div className="text-center">
                <div className="text-purple-400 text-lg font-bold">{draw.digitBets || 0}</div>
                <div className="text-slate-400 text-sm">Last Digit Bets</div>
                <div className="text-green-400 text-sm">₹{draw.digitPayout || 0} payout</div>
              </div>
            </div>
          </div>
        </div>
      ))}

      {(!historicalDraws || historicalDraws.length === 0) && (
        <div className="text-center py-12">
          <div className="text-gray-400 text-lg">No historical draws found</div>
          <p className="text-slate-500 mt-2">Previous draws will appear here once they are completed</p>
        </div>
      )}
    </div>
  );
}

  return (
    <PageWrapper requireAuth={true}>
      <div className="min-h-screen bg-black text-white p-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-black text-white mb-2">Admin Panel</h1>
            <p className="text-slate-400">Manage the casino operations</p>
            
            {/* Admin Role Indicator */}
            <div className="mt-3 mb-2 flex items-center justify-center">
              <div className={`flex items-center gap-2 px-4 py-2 rounded-full border-2 ${
                isFullAdmin(user) 
                  ? 'bg-green-500/20 border-green-500 text-green-400' 
                  : 'bg-blue-500/20 border-blue-500 text-blue-400'
              }`}>
                {isFullAdmin(user) ? (
                  <>
                    <Crown className="w-4 h-4" />
                    <span className="font-semibold text-sm">Full Admin Access</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-4 h-4" />
                    <span className="font-semibold text-sm">View-Only Admin ({user?.username})</span>
                  </>
                )}
              </div>
            </div>
            
            {/* Notification Status Indicator */}
            <div className="mt-4 flex items-center justify-center gap-4">
              <div className="flex items-center gap-2 bg-gray-800/50 px-4 py-2 rounded-lg">
                {typeof Notification !== 'undefined' && Notification.permission === 'granted' ? (
                  <>
                    <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                    <span className="text-green-400 text-sm font-medium">🔔 Desktop notifications enabled</span>
                  </>
                ) : (
                  <>
                    <div className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse"></div>
                    <span className="text-yellow-400 text-sm font-medium">🔔 Audio notifications active</span>
                  </>
                )}
                <span className="text-slate-400 text-sm">- Alerts when deposits submitted</span>
              </div>
              
              {/* Test Notification Button (dev only) */}
              {import.meta.env.DEV && (
                <button
                  onClick={playNotificationSound}
                  className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded transition-colors"
                >
                  Test Alert
                </button>
              )}
            </div>
          </div>

          <Tabs defaultValue="draws" className="w-full">
            <TabsList className="grid w-full grid-cols-9 bg-black/40 rounded-xl p-1 mb-8">
              <TabsTrigger value="draws" className="text-slate-300 data-[state=active]:bg-yellow-500 data-[state=active]:text-black data-[state=active]:font-semibold hover:text-white font-medium">
                Results
              </TabsTrigger>
              <TabsTrigger value="stats" className="text-slate-300 data-[state=active]:bg-yellow-500 data-[state=active]:text-black data-[state=active]:font-semibold hover:text-white font-medium">
                Statistics
              </TabsTrigger>
              <TabsTrigger value="members" className="text-slate-300 data-[state=active]:bg-yellow-500 data-[state=active]:text-black data-[state=active]:font-semibold hover:text-white font-medium">
                Members
              </TabsTrigger>
              <TabsTrigger value="referrals" className="text-slate-300 data-[state=active]:bg-yellow-500 data-[state=active]:text-black data-[state=active]:font-semibold hover:text-white font-medium">
                Referrals
              </TabsTrigger>
              <TabsTrigger value="duplicates" className="text-slate-300 data-[state=active]:bg-yellow-500 data-[state=active]:text-black data-[state=active]:font-semibold hover:text-white font-medium">
                Duplicates
              </TabsTrigger>
              <TabsTrigger value="payments" className="text-slate-300 data-[state=active]:bg-yellow-500 data-[state=active]:text-black data-[state=active]:font-semibold hover:text-white font-medium">
                Payments
              </TabsTrigger>
              <TabsTrigger value="deposits" className="text-slate-300 data-[state=active]:bg-yellow-500 data-[state=active]:text-black data-[state=active]:font-semibold hover:text-white font-medium relative">
                Deposits
                {allTransactions && allTransactions.filter((t: any) => t.type === 'deposit' && t.status === 'pending').length > 0 && (
                  <Badge className="bg-red-600 hover:bg-red-600 text-white text-xs absolute -top-2 -right-2 px-1 py-0 h-5 w-5 rounded-full flex items-center justify-center animate-pulse">
                    {allTransactions.filter((t: any) => t.type === 'deposit' && t.status === 'pending').length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="withdrawals" className="text-slate-300 data-[state=active]:bg-yellow-500 data-[state=active]:text-black data-[state=active]:font-semibold hover:text-white font-medium">
                Withdrawals
              </TabsTrigger>
              <TabsTrigger value="settings" className="text-slate-300 data-[state=active]:bg-yellow-500 data-[state=active]:text-black data-[state=active]:font-semibold hover:text-white font-medium">
                Settings
              </TabsTrigger>
            </TabsList>

            {/* In-app notification banner */}
            {showNotification && (
              <div className="mb-6 bg-gradient-to-r from-green-600 to-blue-600 p-4 rounded-lg border border-green-400/50 animate-bounce">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-6 h-6 bg-white rounded-full flex items-center justify-center">
                      <span className="text-green-600 text-sm">💰</span>
                    </div>
                    <div>
                      <div className="text-white font-bold">🔔 NEW DEPOSIT SUBMITTED!</div>
                      <div className="text-green-100 text-sm">A user has submitted a new deposit - check the Deposits tab for approval</div>
                    </div>
                  </div>
                  <Button
                    onClick={() => setShowNotification(false)}
                    variant="ghost"
                    size="sm"
                    className="text-white hover:bg-white/20"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}

            <TabsContent value="draws">
              <div className="max-w-4xl mx-auto">
                {/* Set Kerala and Maharashtra Numbers */}
                <div className="luckylottery-card p-6 animate-slide-up">
                  <div className="mb-6">
                    <h2 className="text-white text-2xl font-bold flex items-center">
                      <div className="w-8 h-8 casino-chip rounded-lg flex items-center justify-center mr-3">
                        <CheckCircle className="w-4 h-4 text-white" />
                      </div>
                      Daily Results Management
                    </h2>
                    <p className="text-slate-400 text-sm mt-2">⚠️ After 12:00 PM = Results for next day | Before 12:00 PM = Results for today</p>
                  </div>

                  {/* Date Selection for Results */}
                  <div className="bg-black/30 rounded-xl p-4 mb-6">
                    <h3 className="text-white font-semibold mb-3 flex items-center">
                      <CalendarDays className="w-4 h-4 mr-2" />
                      Select Date for Results
                    </h3>
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <Label className="text-white text-sm">Result Date</Label>
                        <Input
                          type="date"
                          value={selectedDate}
                          onChange={(e) => setSelectedDate(e.target.value)}
                          className="bg-gray-800/80 border-gray-600 text-white"
                        />
                      </div>
                      <div className="flex items-end">
                        <Button
                          onClick={() => {
                            const today = new Date().toISOString().split('T')[0];
                            setSelectedDate(today);
                          }}
                          className="luckylottery-button-secondary w-full text-xs"
                        >
                          Today
                        </Button>
                      </div>
                      <div className="flex items-end">
                        <Button
                          onClick={() => {
                            const tomorrow = new Date();
                            tomorrow.setDate(tomorrow.getDate() + 1);
                            setSelectedDate(tomorrow.toISOString().split('T')[0]);
                          }}
                          className="luckylottery-button-primary w-full text-xs"
                        >
                          Tomorrow
                        </Button>
                      </div>
                    </div>
                  </div>

                  {drawLoading ? (
                    <div className="text-center py-8">
                      <div className="text-slate-400">Loading draw information...</div>
                    </div>
                  ) : currentDraw && currentDraw.id ? (
                    <div className="space-y-6">
                      <div className="bg-gray-800/60 border border-gray-600 p-4 rounded-xl">
                        <h3 className="text-lg font-semibold text-white mb-2">
                          {selectedDrawData ? `Draw #${selectedDrawData.id}` : 'No Draw Found'} ({selectedDate})
                        </h3>
                        <div className="text-xs text-slate-500 mb-2">
                          API Query: /api/draws/by-date/{selectedDate} | Data: {selectedDrawData ? 'Found' : 'Not Found'}
                        </div>
                        {selectedDrawData ? (
                          <>
                            <p className="text-slate-400 text-sm">
                              Date: {new Date(selectedDrawData.drawDate).toLocaleDateString()}
                            </p>
                            <p className="text-slate-400 text-xs mb-3">
                              Status: {selectedDrawData.isCompleted ? 'Completed' : 'Active'} | Draw ID: {selectedDrawData.id}
                            </p>
                            
                            {/* Multi-slot display for new draws */}
                            {(selectedDrawData.keralaNumber || selectedDrawData.nagaland1PM || selectedDrawData.nagaland6PM || selectedDrawData.nagaland8PM) ? (
                              <div className="space-y-3">
                                <div className="grid grid-cols-1 gap-2">
                                  <div className="text-center bg-yellow-500/10 rounded p-2">
                                    <div className="text-slate-400 text-sm">Kerala 3PM</div>
                                    <div className="text-yellow-400 text-xl font-bold">{selectedDrawData.keralaNumber || "---"}</div>
                                  </div>
                                </div>
                                <div className="grid grid-cols-3 gap-2">
                                  <div className="text-center bg-green-500/10 rounded p-2">
                                    <div className="text-slate-400 text-sm">Nagaland 1PM</div>
                                    <div className="text-green-400 text-lg font-bold">{selectedDrawData.nagaland1PM || "---"}</div>
                                  </div>
                                  <div className="text-center bg-blue-500/10 rounded p-2">
                                    <div className="text-slate-400 text-sm">Nagaland 6PM</div>
                                    <div className="text-blue-400 text-lg font-bold">{selectedDrawData.nagaland6PM || "---"}</div>
                                  </div>
                                  <div className="text-center bg-purple-500/10 rounded p-2">
                                    <div className="text-slate-400 text-sm">Nagaland 8PM</div>
                                    <div className="text-purple-400 text-lg font-bold">{selectedDrawData.nagaland8PM || "---"}</div>
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <div className="mt-3 text-center text-yellow-400 text-sm">
                                ⚠️ Numbers not set yet for {selectedDate}
                              </div>
                            )}
                          </>
                        ) : (
                          <div className="mt-3 text-center text-slate-500 text-sm">
                            No draw found for {selectedDate}
                          </div>
                        )}
                      </div>

                      <div className="space-y-6">
                        {/* Individual Draw Result Settings */}
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                          
                          {/* Kerala 3PM Draw */}
                          <div className="bg-black/20 rounded-lg p-4 border border-yellow-500/30">
                            <h3 className="text-white font-medium mb-3 flex items-center text-sm">
                              <div className="w-5 h-5 bg-gradient-to-r from-yellow-500 to-orange-500 rounded flex items-center justify-center mr-2">
                                <span className="text-black text-xs font-bold">K</span>
                              </div>
                              Kerala 3PM
                            </h3>
                            
                            <div className="space-y-3">
                              <div className="text-center">
                                <div className="text-slate-400 text-xs mb-2">{selectedDate} • 3:00 PM</div>
                                <input
                                  ref={keralaInputRef}
                                  type="text"
                                  value={keralaNumber}
                                  onChange={isFullAdmin(user) ? (e) => {
                                    const value = e.target.value.replace(/\D/g, '').slice(0, 3);
                                    setKeralaNumber(value);
                                  } : undefined}
                                  readOnly={!isFullAdmin(user)}
                                  className={`w-full border-0 text-black text-center text-lg font-bold h-10 rounded-lg px-3 outline-none ${
                                    isFullAdmin(user) 
                                      ? 'bg-gradient-to-r from-yellow-500 to-orange-500' 
                                      : 'bg-gray-400/70 cursor-not-allowed'
                                  }`}
                                  placeholder="000"
                                  maxLength={3}
                                />
                              </div>
                              
                              {isFullAdmin(user) && (
                                <Button
                                  onClick={() => setKeralaNumberMutation.mutate()}
                                  disabled={keralaNumber.length !== 3 || setKeralaNumberMutation.isPending}
                                  className="w-full bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600 text-black h-9 text-xs font-bold"
                                >
                                  {setKeralaNumberMutation.isPending ? "Setting..." : "Set Result"}
                                </Button>
                              )}
                              {!isFullAdmin(user) && (
                                <div className="w-full h-9 flex items-center justify-center text-gray-400 text-xs">
                                  <Eye className="w-3 h-3 mr-1" />
                                  View Only
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Nagaland 1PM Draw */}
                          <div className="bg-black/20 rounded-lg p-4 border border-green-500/30">
                            <h3 className="text-white font-medium mb-3 flex items-center text-sm">
                              <div className="w-5 h-5 bg-gradient-to-r from-green-500 to-teal-500 rounded flex items-center justify-center mr-2">
                                <span className="text-black text-xs font-bold">N1</span>
                              </div>
                              Nagaland 1PM
                            </h3>
                            
                            <div className="space-y-3">
                              <div className="text-center">
                                <div className="text-slate-400 text-xs mb-2">{selectedDate} • 1:00 PM</div>
                                <input
                                  ref={nagaland1PMInputRef}
                                  type="text"
                                  value={nagaland1PM}
                                  onChange={isFullAdmin(user) ? (e) => {
                                    const value = e.target.value.replace(/\D/g, '').slice(0, 3);
                                    setNagaland1PM(value);
                                  } : undefined}
                                  readOnly={!isFullAdmin(user)}
                                  className={`w-full border-0 text-black text-center text-lg font-bold h-10 rounded-lg px-3 outline-none ${
                                    isFullAdmin(user) 
                                      ? 'bg-gradient-to-r from-green-500 to-teal-500' 
                                      : 'bg-gray-400/70 cursor-not-allowed'
                                  }`}
                                  placeholder="000"
                                  maxLength={3}
                                />
                              </div>
                              
                              {isFullAdmin(user) ? (
                                <Button
                                  onClick={() => setNagaland1PMMutation.mutate()}
                                  disabled={nagaland1PM.length !== 3 || setNagaland1PMMutation.isPending}
                                  className="w-full bg-gradient-to-r from-green-500 to-teal-500 hover:from-green-600 hover:to-teal-600 text-black h-9 text-xs font-bold"
                                >
                                  {setNagaland1PMMutation.isPending ? "Setting..." : "Set Result"}
                                </Button>
                              ) : (
                                <div className="w-full h-9 flex items-center justify-center text-gray-400 text-xs">
                                  <Eye className="w-3 h-3 mr-1" />
                                  View Only
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Nagaland 6PM Draw */}
                          <div className="bg-black/20 rounded-lg p-4 border border-green-500/30">
                            <h3 className="text-white font-medium mb-3 flex items-center text-sm">
                              <div className="w-5 h-5 bg-gradient-to-r from-green-500 to-teal-500 rounded flex items-center justify-center mr-2">
                                <span className="text-black text-xs font-bold">N6</span>
                              </div>
                              Nagaland 6PM
                            </h3>
                            
                            <div className="space-y-3">
                              <div className="text-center">
                                <div className="text-slate-400 text-xs mb-2">{selectedDate} • 6:00 PM</div>
                                <input
                                  ref={nagaland6PMInputRef}
                                  type="text"
                                  value={nagaland6PM}
                                  onChange={isFullAdmin(user) ? (e) => {
                                    const value = e.target.value.replace(/\D/g, '').slice(0, 3);
                                    setNagaland6PM(value);
                                  } : undefined}
                                  readOnly={!isFullAdmin(user)}
                                  className={`w-full border-0 text-black text-center text-lg font-bold h-10 rounded-lg px-3 outline-none ${
                                    isFullAdmin(user) 
                                      ? 'bg-gradient-to-r from-green-500 to-teal-500' 
                                      : 'bg-gray-400/70 cursor-not-allowed'
                                  }`}
                                  placeholder="000"
                                  maxLength={3}
                                />
                              </div>
                              
                              {isFullAdmin(user) ? (
                                <Button
                                  onClick={() => setNagaland6PMMutation.mutate()}
                                  disabled={nagaland6PM.length !== 3 || setNagaland6PMMutation.isPending}
                                  className="w-full bg-gradient-to-r from-green-500 to-teal-500 hover:from-green-600 hover:to-teal-600 text-black h-9 text-xs font-bold"
                                >
                                  {setNagaland6PMMutation.isPending ? "Setting..." : "Set Result"}
                                </Button>
                              ) : (
                                <div className="w-full h-9 flex items-center justify-center text-gray-400 text-xs">
                                  <Eye className="w-3 h-3 mr-1" />
                                  View Only
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Nagaland 8PM Draw */}
                          <div className="bg-black/20 rounded-lg p-4 border border-green-500/30">
                            <h3 className="text-white font-medium mb-3 flex items-center text-sm">
                              <div className="w-5 h-5 bg-gradient-to-r from-green-500 to-teal-500 rounded flex items-center justify-center mr-2">
                                <span className="text-black text-xs font-bold">N8</span>
                              </div>
                              Nagaland 8PM
                            </h3>
                            
                            <div className="space-y-3">
                              <div className="text-center">
                                <div className="text-slate-400 text-xs mb-2">{selectedDate} • 8:00 PM</div>
                                <input
                                  ref={nagaland8PMInputRef}
                                  type="text"
                                  value={nagaland8PM}
                                  onChange={isFullAdmin(user) ? (e) => {
                                    const value = e.target.value.replace(/\D/g, '').slice(0, 3);
                                    setNagaland8PM(value);
                                  } : undefined}
                                  readOnly={!isFullAdmin(user)}
                                  className={`w-full border-0 text-black text-center text-lg font-bold h-10 rounded-lg px-3 outline-none ${
                                    isFullAdmin(user) 
                                      ? 'bg-gradient-to-r from-green-500 to-teal-500' 
                                      : 'bg-gray-400/70 cursor-not-allowed'
                                  }`}
                                  placeholder="000"
                                  maxLength={3}
                                />
                              </div>
                              
                              {isFullAdmin(user) ? (
                                <Button
                                  onClick={() => setNagaland8PMMutation.mutate()}
                                  disabled={nagaland8PM.length !== 3 || setNagaland8PMMutation.isPending}
                                  className="w-full bg-gradient-to-r from-green-500 to-teal-500 hover:from-green-600 hover:to-teal-600 text-black h-9 text-xs font-bold"
                                >
                                  {setNagaland8PMMutation.isPending ? "Setting..." : "Set Result"}
                                </Button>
                              ) : (
                                <div className="w-full h-9 flex items-center justify-center text-gray-400 text-xs">
                                  <Eye className="w-3 h-3 mr-1" />
                                  View Only
                                </div>
                              )}
                            </div>
                          </div>
                        </div>



                        {/* Draw History Below */}
                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            <h3 className="text-white text-xl font-bold flex items-center">
                              <div className="w-6 h-6 casino-chip rounded-lg flex items-center justify-center mr-2">
                                <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.414-1.415L11 9.586V6z" clipRule="evenodd" />
                                </svg>
                              </div>
                              Previous Results
                            </h3>
                          </div>
                          <HistoryComponent onEditResult={handleEditResult} onBetDetails={openBetDetails} user={user} />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <div className="text-red-400 text-lg mb-4">⚠️ No Active Draw Found</div>
                      <p className="text-slate-400 mb-6">Create today's draw to enable betting and number setting.</p>
                      <Button 
                        onClick={() => {
                          // Trigger a refresh to auto-create draw
                          queryClient.invalidateQueries({ queryKey: ["/api/draws/current"] });
                        }}
                        className="luckylottery-button-primary"
                      >
                        Create Today's Draw
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </TabsContent>



            <TabsContent value="stats">
              <div className="luckylottery-card p-6">
                <div className="mb-6">
                  <h2 className="text-white text-2xl font-bold flex items-center">
                    <div className="w-8 h-8 casino-chip rounded-lg flex items-center justify-center mr-3">
                      <BarChart3 className="w-4 h-4 text-white" />
                    </div>
                    Statistics Dashboard
                  </h2>
                </div>

                {/* Date Filter */}
                <div className="mb-6 bg-black/30 p-4 rounded-xl">
                  <h3 className="text-white font-semibold mb-4">Filter by Date & Search</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="text-white text-sm">Time Period</label>
                      <select className="w-full p-2 rounded-lg bg-black/40 text-white border border-gray-600">
                        <option value="today">Today</option>
                        <option value="week">This Week</option>
                        <option value="month">This Month</option>
                        <option value="custom">Custom Range</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-white text-sm">Search Player</label>
                      <input 
                        type="text" 
                        placeholder="Email, Name or User ID"
                        className="w-full p-2 rounded-lg bg-black/40 text-white border border-gray-600"
                      />
                    </div>
                    <div>
                      <label className="text-white text-sm">&nbsp;</label>
                      <button className="w-full luckylottery-button-primary">
                        Apply Filter
                      </button>
                    </div>
                  </div>
                </div>

                {/* Statistics Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                  <div className="stats-card p-4 rounded-xl">
                    <div className="text-slate-400 text-sm">Total Bets Today</div>
                    <div className="text-white font-bold text-2xl">
                      {adminStats?.totalBetsToday || 0}
                    </div>
                  </div>
                  <div className="stats-card p-4 rounded-xl">
                    <div className="text-slate-400 text-sm">Total Wagered Today</div>
                    <div className="text-blue-400 font-bold text-2xl">
                      ₹{adminStats?.totalAmountToday || "0.00"}
                    </div>
                  </div>
                  <div className="stats-card p-4 rounded-xl">
                    <div className="text-slate-400 text-sm">Potential Payout</div>
                    <div className="text-red-400 font-bold text-2xl">
                      ₹{adminStats?.potentialPayout || "0.00"}
                    </div>
                  </div>
                  <div className="stats-card p-4 rounded-xl">
                    <div className="text-slate-400 text-sm">Profit/Loss Today</div>
                    <div className="text-green-400 font-bold text-2xl">
                      +₹{((parseFloat(adminStats?.totalAmountToday || "0")) - (parseFloat(adminStats?.potentialPayout || "0"))).toFixed(2)}
                    </div>
                  </div>
                </div>

                {/* Weekly & Monthly Reports */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="stats-card p-4 rounded-xl">
                    <h3 className="text-white font-bold mb-3">Weekly Report</h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Total Bets:</span>
                        <span className="text-white">--</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Total Wagered:</span>
                        <span className="text-blue-400">₹--</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Profit/Loss:</span>
                        <span className="text-green-400">+₹--</span>
                      </div>
                    </div>
                  </div>
                  <div className="stats-card p-4 rounded-xl">
                    <h3 className="text-white font-bold mb-3">Monthly Report</h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Total Bets:</span>
                        <span className="text-white">--</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Total Wagered:</span>
                        <span className="text-blue-400">₹--</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Profit/Loss:</span>
                        <span className="text-green-400">+₹--</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="members">
              <div className="luckylottery-card p-6">
                <div className="mb-6">
                  <h2 className="text-white text-2xl font-bold flex items-center">
                    <div className="w-8 h-8 casino-chip rounded-lg flex items-center justify-center mr-3">
                      <Users className="w-4 h-4 text-white" />
                    </div>
                    Members Management
                  </h2>
                </div>
                
                <>
                {/* Balance Update Form */}
                {isFullAdmin(user) && (
                  <div className="mb-6 bg-black/30 p-4 rounded-xl">
                    <h3 className="text-white font-semibold mb-4">Update User Balance</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div>
                        <Label className="text-white text-sm">Select User</Label>
                        <Popover open={userSelectOpen} onOpenChange={setUserSelectOpen}>
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              role="combobox"
                              aria-expanded={userSelectOpen}
                              className="w-full justify-between bg-black/40 text-white border-gray-600 hover:bg-black/60"
                            >
                              {selectedUserId
                                ? (() => {
                                    const user = allUsers?.find(u => u.id === selectedUserId);
                                    return user ? `${user.fullName || user.username || 'No name'} - ₹${user.balance || '0.00'}` : "Select user...";
                                  })()
                                : "Select user..."}
                              <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-full p-0 bg-gray-900 border-gray-600">
                            <Command className="bg-gray-900">
                              <CommandInput 
                                placeholder="Search users..." 
                                className="h-9 bg-gray-800 text-white border-gray-600"
                              />
                              <CommandEmpty className="text-gray-400 py-6 text-center text-sm">
                                No users found.
                              </CommandEmpty>
                              <CommandGroup className="max-h-64 overflow-auto">
                                {allUsers?.map((user) => (
                                  <CommandItem
                                    key={user.id}
                                    value={`${user.fullName || user.username || 'No name'} ${user.username} ${user.id}`}
                                    onSelect={() => {
                                      setSelectedUserId(user.id === selectedUserId ? "" : user.id);
                                      setUserSelectOpen(false);
                                    }}
                                    className="text-white hover:bg-gray-700 cursor-pointer"
                                  >
                                    <div className="flex items-center justify-between w-full">
                                      <div className="flex flex-col">
                                        <span className="font-medium">
                                          {user.fullName || user.username || 'No name'}
                                        </span>
                                        <span className="text-xs text-gray-400">
                                          @{user.username} • #{user.id.slice(-6)}
                                        </span>
                                      </div>
                                      <div className="text-right">
                                        <span className="text-green-400 font-semibold">
                                          ₹{user.balance || '0.00'}
                                        </span>
                                      </div>
                                    </div>
                                    <Check
                                      className={cn(
                                        "ml-auto h-4 w-4",
                                        selectedUserId === user.id ? "opacity-100" : "opacity-0"
                                      )}
                                    />
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </Command>
                          </PopoverContent>
                        </Popover>
                      </div>
                      <div>
                        <Label className="text-white text-sm">Type</Label>
                        <select 
                          value={balanceType} 
                          onChange={(e) => setBalanceType(e.target.value)}
                          className="w-full p-2 rounded-lg bg-black/40 text-white border border-gray-600"
                        >
                          <option value="add">Add Money</option>
                          <option value="subtract">Subtract Money</option>
                        </select>
                      </div>
                      <div>
                        <Label className="text-white text-sm">Amount</Label>
                        <Input
                          type="number"
                          value={balanceAmount}
                          onChange={(e) => setBalanceAmount(e.target.value)}
                          placeholder="Enter amount"
                          className="bg-black/40 text-white border-gray-600"
                        />
                      </div>
                      <div>
                        <Label className="text-white text-sm">Description</Label>
                        <Input
                          value={walletDescription}
                          onChange={(e) => setWalletDescription(e.target.value)}
                          placeholder="Optional description"
                          className="bg-black/40 text-white border-gray-600"
                        />
                      </div>
                      <div>
                        <Label className="text-white text-sm">&nbsp;</Label>
                        <Button
                          onClick={() => walletUpdateMutation.mutate({
                            userId: selectedUserId,
                            amount: balanceAmount,
                            operation: balanceType as 'add' | 'subtract',
                            description: walletDescription
                          })}
                          disabled={!selectedUserId || !balanceAmount || walletUpdateMutation.isPending}
                          className="w-full luckylottery-button-primary"
                        >
                          {walletUpdateMutation.isPending ? "Updating..." : 
                           balanceType === 'add' ? "Add Funds" : "Subtract Funds"}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {/* View Only Message for View Admins */}
                {!isFullAdmin(user) && (
                  <div className="mb-6 bg-blue-500/10 border border-blue-500/30 p-4 rounded-xl">
                    <div className="flex items-center gap-2 text-blue-400">
                      <Eye className="w-4 h-4" />
                      <span className="font-semibold">Balance Management - View Only</span>
                    </div>
                    <p className="text-blue-300/80 text-sm mt-1">
                      You can view all user data but cannot modify balances. Contact a full admin for balance changes.
                    </p>
                  </div>
                )}
                </>

                {/* Search and Filter Controls */}
                <div className="mb-6 grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-black/20 rounded-lg border border-yellow-500/20">
                  <div>
                    <Label className="text-yellow-400 mb-2 block">Search Members</Label>
                    <div className="relative">
                      <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        placeholder="Search by name, username, mobile, email..."
                        value={memberSearch}
                        onChange={(e) => setMemberSearch(e.target.value)}
                        className="bg-gray-800 text-white border-gray-600 pl-10"
                      />
                    </div>
                  </div>
                  <div>
                    <Label className="text-yellow-400 mb-2 block">Filter by Role</Label>
                    <select 
                      value={memberRoleFilter}
                      onChange={(e) => setMemberRoleFilter(e.target.value)}
                      className="w-full p-2 rounded-lg bg-gray-800 text-white border border-gray-600"
                    >
                      <option value="all">All Roles</option>
                      <option value="user">Users Only</option>
                      <option value="admin">Admins Only</option>
                    </select>
                  </div>
                  <div>
                    <Label className="text-yellow-400 mb-2 block">Filter by Balance</Label>
                    <select 
                      value={memberBalanceFilter}
                      onChange={(e) => setMemberBalanceFilter(e.target.value)}
                      className="w-full p-2 rounded-lg bg-gray-800 text-white border border-gray-600"
                    >
                      <option value="all">All Balances</option>
                      <option value="positive">Positive Balance</option>
                      <option value="zero">Zero Balance</option>
                      <option value="negative">Negative Balance</option>
                    </select>
                  </div>
                  <div>
                    <Label className="text-yellow-400 mb-2 block">Join Date Filter</Label>
                    <div className="space-y-2">
                      <Popover open={memberDateFilterOpen} onOpenChange={setMemberDateFilterOpen}>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            role="combobox"
                            aria-expanded={memberDateFilterOpen}
                            className="w-full justify-between bg-gray-800 text-white border-gray-600 hover:bg-gray-700"
                          >
                            {DATE_FILTER_OPTIONS.find(option => option.value === memberDateFilterOption)?.label || "Select date range..."}
                            <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-full p-0 bg-gray-800 border-gray-600">
                          <Command className="bg-gray-800">
                            <CommandInput placeholder="Search date options..." className="text-white" />
                            <CommandEmpty className="text-gray-400">No date option found.</CommandEmpty>
                            <CommandGroup className="max-h-64 overflow-y-auto">
                              {DATE_FILTER_OPTIONS.map((option) => (
                                <CommandItem
                                  key={option.value}
                                  value={option.value}
                                  onSelect={() => handleMemberDateFilterChange(option.value)}
                                  className="text-white hover:bg-gray-700 cursor-pointer"
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      memberDateFilterOption === option.value ? "opacity-100" : "opacity-0"
                                    )}
                                  />
                                  {option.label}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </Command>
                        </PopoverContent>
                      </Popover>
                      {memberDateFilterOption === "custom" && (
                        <Input
                          type="date"
                          value={memberDateFilter}
                          onChange={(e) => setMemberDateFilter(e.target.value)}
                          className="bg-gray-800 text-white border-gray-600"
                          placeholder="Select custom date"
                        />
                      )}
                    </div>
                  </div>
                </div>

                {/* Results Summary */}
                <div className="mb-4 text-sm text-gray-400">
                  Showing {filteredUsers?.length || 0} of {allUsers?.length || 0} members
                  {memberSearch && ` matching "${memberSearch}"`}
                </div>

                {/* Users Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-white">
                    <thead>
                      <tr className="border-b border-gray-600">
                        <th className="text-left py-3 px-4">User ID</th>
                        <th className="text-left py-3 px-4">Name</th>
                        <th className="text-left py-3 px-4">Mobile</th>
                        <th className="text-left py-3 px-4">Date of Birth</th>
                        <th className="text-left py-3 px-4">Balance</th>
                        <th className="text-left py-3 px-4">Role</th>
                        <th className="text-left py-3 px-4">Joined</th>
                        <th className="text-left py-3 px-4">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers?.map(user => (
                        <tr key={user.id} className="border-b border-gray-700/50">
                          <td className="py-3 px-4 text-slate-300 font-mono text-sm">#{user.id.slice(-6)}</td>
                          <td className="py-3 px-4">
                            <div className="flex flex-col">
                              <span className="text-white font-semibold">{user.fullName || user.username || 'No Name'}</span>
                              <span className="text-gray-400 text-xs">@{user.username}</span>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex flex-col">
                              <span className="text-white font-semibold">{user.mobileNumber || 'Not provided'}</span>
                              <span className="text-gray-400 text-xs">{user.email}</span>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <span className="text-white">
                              {user.dateOfBirth ? new Date(user.dateOfBirth).toLocaleDateString() : 'Not provided'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-green-400 font-semibold">₹{user.balance || '0.00'}</td>
                          <td className="py-3 px-4">
                            {user.isAdmin ? (
                              <Badge className="bg-yellow-500 text-black">Admin</Badge>
                            ) : (
                              <Badge variant="outline" className="text-white border-gray-500">User</Badge>
                            )}
                          </td>
                          <td className="py-3 px-4 text-gray-400">
                            {new Date(user.createdAt).toLocaleDateString()}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  console.log('Opening history modal for user:', user.id);
                                  setSelectedUserForHistory(user.id);
                                }}
                                className="border-yellow-500 text-yellow-500 hover:bg-yellow-500 hover:text-black"
                              >
                                View History
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setSelectedUserForPasswordReset(user);
                                  setShowPasswordResetDialog(true);
                                }}
                                className="border-red-500 text-red-500 hover:bg-red-500 hover:text-white"
                              >
                                Reset Password
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>


              </div>
            </TabsContent>

            <TabsContent value="referrals">
              <div className="luckylottery-card p-6">
                <div className="mb-6">
                  <h2 className="text-white text-2xl font-bold flex items-center">
                    <div className="w-8 h-8 casino-chip rounded-lg flex items-center justify-center mr-3">
                      <Users className="w-4 h-4 text-white" />
                    </div>
                    Referral System Overview
                  </h2>
                  <p className="text-slate-400 text-sm mt-2">Track referrals, deposits, and commission payouts</p>
                </div>

                {referralOverview && referralOverview.length > 0 ? (
                  <div className="space-y-6">
                    
                    {/* Summary Statistics */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                      <div className="bg-green-900/20 border border-green-500/30 rounded-xl p-4">
                        <div className="text-green-400 text-2xl font-bold">
                          {referralOverview.length}
                        </div>
                        <div className="text-slate-400 text-sm">Total Referred Users</div>
                      </div>
                      <div className="bg-blue-900/20 border border-blue-500/30 rounded-xl p-4">
                        <div className="text-blue-400 text-2xl font-bold">
                          ₹{referralOverview.reduce((sum, item) => sum + parseFloat(item.losses?.total || item.deposits?.total || 0), 0).toFixed(2)}
                        </div>
                        <div className="text-slate-400 text-sm">Total Losses from Referrals</div>
                      </div>
                      <div className="bg-yellow-900/20 border border-yellow-500/30 rounded-xl p-4">
                        <div className="text-yellow-400 text-2xl font-bold">
                          ₹{referralOverview.reduce((sum, item) => sum + parseFloat(item.commissions.total), 0).toFixed(2)}
                        </div>
                        <div className="text-slate-400 text-sm">Total Commissions Paid</div>
                      </div>
                    </div>

                    {/* Main Referrers and Their Referred Users */}
                    <div className="bg-black/30 rounded-xl p-6">
                      <h3 className="text-white font-semibold mb-4 flex items-center">
                        <Users className="w-4 h-4 mr-2" />
                        Referrers & Their Network
                      </h3>
                      
                      <div className="space-y-6">
                        {(() => {
                          // Group referral data by referrer
                          const referrerGroups = referralOverview.reduce((groups, referralData) => {
                            const referrerId = referralData.referrer.id;
                            if (!groups[referrerId]) {
                              groups[referrerId] = {
                                referrer: referralData.referrer,
                                referredUsers: []
                              };
                            }
                            groups[referrerId].referredUsers.push(referralData);
                            return groups;
                          }, {} as Record<string, any>);

                          return Object.values(referrerGroups).map((group: any, groupIndex) => (
                            <div key={groupIndex} className="border border-gray-600 rounded-xl p-6 bg-gray-900/30">
                              
                              {/* Main Referrer Header */}
                              <div className="mb-4 pb-4 border-b border-gray-600">
                                <div className="flex items-center justify-between">
                                  <div>
                                    <h4 className="text-white text-lg font-bold flex items-center">
                                      <Crown className="w-5 h-5 text-yellow-400 mr-2" />
                                      Referrer: {group.referrer.fullName || group.referrer.username || 'Unknown'}
                                    </h4>
                                    <div className="text-slate-400 text-sm">
                                      @{group.referrer.username} • Code: {group.referrer.referralCode}
                                    </div>
                                  </div>
                                  <div className="text-right">
                                    <div className="text-yellow-400 font-bold text-lg">
                                      {group.referredUsers.length} Referrals
                                    </div>
                                    <div className="text-slate-400 text-sm">
                                      ₹{group.referredUsers.reduce((sum: number, user: any) => 
                                        sum + parseFloat(user.commissions.total), 0).toFixed(2)} Earned
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* Referred Users List */}
                              <div className="space-y-3">
                                {group.referredUsers
                                  .sort((a: any, b: any) => parseFloat(b.losses?.total || b.deposits?.total || 0) - parseFloat(a.losses?.total || a.deposits?.total || 0))
                                  .map((referralData: any, userIndex: number) => (
                                    <div key={userIndex} className="bg-black/40 border border-gray-700 rounded-lg p-4">
                                      <div className="flex items-center justify-between">
                                        
                                        {/* User Info */}
                                        <div className="flex items-center gap-4">
                                          <div className="bg-blue-600 rounded-full w-10 h-10 flex items-center justify-center">
                                            <span className="text-white font-bold text-sm">
                                              {referralData.referredUser.fullName.charAt(0).toUpperCase()}
                                            </span>
                                          </div>
                                          <div>
                                            <div className="text-white font-semibold">
                                              {referralData.referredUser.fullName}
                                            </div>
                                            <div className="text-slate-400 text-sm">
                                              @{referralData.referredUser.username} • #{referralData.referredUser.id}
                                            </div>
                                            <div className="text-slate-500 text-xs">
                                              Joined: {new Date(referralData.referredUser.joinDate).toLocaleDateString()}
                                            </div>
                                          </div>
                                        </div>

                                        {/* Stats & Actions */}
                                        <div className="flex items-center gap-4">
                                          <div className="grid grid-cols-2 gap-3 text-center">
                                            <div className="bg-red-900/30 border border-red-600/30 rounded p-3">
                                              <div className="text-red-400 font-bold text-lg">
                                                ₹{referralData.bets?.losses?.total || "0.00"}
                                              </div>
                                              <div className="text-slate-400 text-xs">Total Losses</div>
                                            </div>
                                            <div className="bg-yellow-900/30 border border-yellow-600/30 rounded p-3">
                                              <div className="text-yellow-400 font-bold text-lg">
                                                ₹{referralData.commissions.total}
                                              </div>
                                              <div className="text-slate-400 text-xs">Total Commission</div>
                                            </div>
                                          </div>
                                          
                                          <Button
                                            size="sm"
                                            onClick={() => {
                                              console.log('Referral History button clicked for user:', referralData.referredUser.id);
                                              setSelectedUserForHistory(referralData.referredUser.id);
                                            }}
                                            className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 text-xs flex items-center gap-1"
                                          >
                                            <Eye className="w-3 h-3" />
                                            History
                                          </Button>
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                              </div>
                            </div>
                          ));
                        })()}
                      </div>
                    </div>

                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Users className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                    <h3 className="text-white text-xl font-semibold mb-2">No Referrals Yet</h3>
                    <p className="text-slate-400 text-sm">
                      No users have been referred to the platform yet. Referral data will appear here when users start joining with referral codes.
                    </p>
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="duplicates">
              <div className="max-w-6xl mx-auto space-y-6">
                <div className="luckylottery-card p-6">
                  <div className="mb-6">
                    <h2 className="text-white text-2xl font-bold flex items-center">
                      <div className="w-8 h-8 casino-chip rounded-lg flex items-center justify-center mr-3">
                        <Users className="w-4 h-4 text-white" />
                      </div>
                      Duplicate User Detection System
                    </h2>
                    <p className="text-slate-400 text-sm mt-2">
                      Detect potential duplicate accounts using device fingerprinting and behavioral analysis
                    </p>
                  </div>

                  {/* User Analysis Section */}
                  <div className="bg-black/30 rounded-xl p-6 mb-6">
                    <h3 className="text-white font-semibold mb-4 flex items-center">
                      <Search className="w-4 h-4 mr-2" />
                      Analyze User for Duplicates
                    </h3>
                    
                    <div className="flex gap-4 items-end">
                      <div className="flex-1">
                        <Label className="text-yellow-400 mb-2 block">Select User to Analyze</Label>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              role="combobox"
                              className="w-full justify-between bg-gray-800 text-white border-gray-600 hover:bg-gray-700"
                            >
                              {selectedUserForDuplicates?.fullName || "Search and select user..."}
                              <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-full p-0 bg-gray-900 border-gray-700">
                            <Command className="bg-gray-900">
                              <CommandInput 
                                placeholder="Search users..." 
                                value={duplicateSearchTerm}
                                onValueChange={setDuplicateSearchTerm}
                                className="bg-gray-800 text-white border-gray-600"
                              />
                              <CommandEmpty>No users found.</CommandEmpty>
                              <CommandGroup className="max-h-48 overflow-y-auto">
                                {allUsers && allUsers
                                  .filter((user: any) => 
                                    (user.fullName || '').toLowerCase().includes(duplicateSearchTerm.toLowerCase()) ||
                                    (user.username || '').toLowerCase().includes(duplicateSearchTerm.toLowerCase())
                                  )
                                  .map((user: any) => (
                                    <CommandItem
                                      key={user.id}
                                      onSelect={() => {
                                        setSelectedUserForDuplicates(user);
                                        setDuplicateSearchTerm("");
                                        setDuplicateAnalysisResults(null);
                                      }}
                                      className="text-white hover:bg-gray-700 cursor-pointer"
                                    >
                                      <div className="flex items-center gap-2">
                                        <Check
                                          className={cn(
                                            "mr-2 h-4 w-4",
                                            selectedUserForDuplicates?.id === user.id ? "opacity-100" : "opacity-0"
                                          )}
                                        />
                                        <div>
                                          <div className="font-semibold">{user.fullName}</div>
                                          <div className="text-sm text-gray-400">@{user.username}</div>
                                        </div>
                                      </div>
                                    </CommandItem>
                                  ))}
                              </CommandGroup>
                            </Command>
                          </PopoverContent>
                        </Popover>
                      </div>
                      
                      <Button
                        className="bg-yellow-500 hover:bg-yellow-600 text-black font-semibold px-6"
                        onClick={async () => {
                          if (!selectedUserForDuplicates) {
                            toast({
                              title: "Select User",
                              description: "Please select a user to analyze for duplicates",
                              variant: "destructive",
                            });
                            return;
                          }
                          
                          setDuplicateAnalysisLoading(true);
                          try {
                            const response = await fetch(`/api/duplicates/analyze/${selectedUserForDuplicates.id}`, {
                              credentials: 'include',
                            });
                            
                            if (!response.ok) {
                              throw new Error('Failed to analyze user for duplicates');
                            }
                            
                            const results = await response.json();
                            setDuplicateAnalysisResults(results);
                            
                            toast({
                              title: "Analysis Complete",
                              description: `Found ${results.length} potential duplicate accounts`,
                              variant: "default",
                            });
                          } catch (error) {
                            console.error('Error analyzing user:', error);
                            toast({
                              title: "Analysis Failed",
                              description: "Failed to analyze user for duplicates. Please try again.",
                              variant: "destructive",
                            });
                          } finally {
                            setDuplicateAnalysisLoading(false);
                          }
                        }}
                        disabled={!selectedUserForDuplicates || duplicateAnalysisLoading}
                      >
                        {duplicateAnalysisLoading ? "Analyzing..." : "Analyze for Duplicates"}
                      </Button>
                    </div>
                  </div>

                  {/* Results Section */}
                  <div className="bg-black/30 rounded-xl p-6">
                    <h3 className="text-white font-semibold mb-4 flex items-center">
                      <BarChart3 className="w-4 h-4 mr-2" />
                      Analysis Results
                    </h3>
                    
                    {duplicateAnalysisLoading ? (
                      <div className="text-center py-8">
                        <div className="w-16 h-16 bg-yellow-500 rounded-full flex items-center justify-center mx-auto mb-4 animate-spin">
                          <Search className="w-8 h-8 text-black" />
                        </div>
                        <h4 className="text-white text-lg font-semibold mb-2">Analyzing User...</h4>
                        <p className="text-slate-400 text-sm">
                          Scanning device fingerprints and behavioral patterns for duplicate accounts
                        </p>
                      </div>
                    ) : duplicateAnalysisResults ? (
                      <div className="space-y-4">
                        {duplicateAnalysisResults.length === 0 ? (
                          <div className="text-center py-8">
                            <div className="w-16 h-16 bg-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                              <CheckCircle className="w-8 h-8 text-white" />
                            </div>
                            <h4 className="text-white text-lg font-semibold mb-2">No Duplicates Found</h4>
                            <p className="text-slate-400 text-sm">
                              {selectedUserForDuplicates?.fullName} appears to be a unique account with no suspicious duplicate patterns
                            </p>
                          </div>
                        ) : (
                          <div>
                            <div className="mb-4 p-4 bg-red-900/20 border border-red-500/30 rounded-lg">
                              <div className="text-red-400 font-bold text-lg mb-2">⚠️ {duplicateAnalysisResults.length} Potential Duplicate(s) Found</div>
                              <div className="text-red-300 text-sm">
                                Found suspicious similarities between {selectedUserForDuplicates?.fullName} and the following accounts:
                              </div>
                            </div>
                            
                            {duplicateAnalysisResults.map((match: any, index: number) => (
                              <div key={index} className="bg-gray-800/50 border border-red-500/20 rounded-lg p-4 mb-4">
                                <div className="flex items-center justify-between mb-3">
                                  <div className="flex items-center gap-3">
                                    <div className="text-white font-bold">{match.suspiciousUser.fullName}</div>
                                    <Badge className="bg-red-600 text-white">@{match.suspiciousUser.username}</Badge>
                                    <Badge className={`text-white ${
                                      match.analysis.overallScore > 80 ? 'bg-red-600' :
                                      match.analysis.overallScore > 60 ? 'bg-orange-500' : 'bg-yellow-500'
                                    }`}>
                                      {Math.round(match.analysis.overallScore)}% Match
                                    </Badge>
                                  </div>
                                </div>
                                
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                                  <div className="bg-black/30 p-3 rounded">
                                    <div className="text-yellow-400 text-sm font-semibold">Device Similarity</div>
                                    <div className="text-white text-lg">{Math.round(match.analysis.deviceSimilarity)}%</div>
                                  </div>
                                  <div className="bg-black/30 p-3 rounded">
                                    <div className="text-blue-400 text-sm font-semibold">IP Similarity</div>
                                    <div className="text-white text-lg">{Math.round(match.analysis.ipSimilarity)}%</div>
                                  </div>
                                  <div className="bg-black/30 p-3 rounded">
                                    <div className="text-green-400 text-sm font-semibold">Behavior Score</div>
                                    <div className="text-white text-lg">{Math.round(match.analysis.behaviorSimilarity)}%</div>
                                  </div>
                                  <div className="bg-black/30 p-3 rounded">
                                    <div className="text-purple-400 text-sm font-semibold">Overall Risk</div>
                                    <div className={`text-lg font-bold ${
                                      match.analysis.overallScore > 80 ? 'text-red-400' :
                                      match.analysis.overallScore > 60 ? 'text-orange-400' : 'text-yellow-400'
                                    }`}>
                                      {match.analysis.overallScore > 80 ? 'HIGH' :
                                       match.analysis.overallScore > 60 ? 'MEDIUM' : 'LOW'}
                                    </div>
                                  </div>
                                </div>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div>
                                    <div className="text-slate-400 text-sm mb-2">Matched Attributes:</div>
                                    <div className="space-y-1">
                                      {Object.entries(match.analysis.matchedFields).map(([field, isMatch]) => (
                                        <div key={field} className={`text-xs px-2 py-1 rounded ${
                                          isMatch ? 'bg-red-900/30 text-red-300' : 'bg-gray-700/30 text-gray-400'
                                        }`}>
                                          {field.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}: {isMatch ? '✓ Match' : '✗ Different'}
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                  
                                  <div>
                                    <div className="text-slate-400 text-sm mb-2">User Details:</div>
                                    <div className="text-xs space-y-1">
                                      <div className="text-gray-300">Balance: ₹{match.suspiciousUser.balance || '0'}</div>
                                      <div className="text-gray-300">Mobile: {match.suspiciousUser.mobileNumber}</div>
                                      <div className="text-gray-300">Joined: {new Date(match.suspiciousUser.createdAt).toLocaleDateString()}</div>
                                      <div className={`font-bold ${match.suspiciousUser.isAdmin ? 'text-red-400' : 'text-gray-300'}`}>
                                        {match.suspiciousUser.isAdmin ? '⚠️ Admin Account' : '👤 Regular User'}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <div className="w-16 h-16 bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                          <Search className="w-8 h-8 text-gray-400" />
                        </div>
                        <h4 className="text-white text-lg font-semibold mb-2">No Analysis Yet</h4>
                        <p className="text-slate-400 text-sm">
                          Select a user and click "Analyze for Duplicates" to detect potential duplicate accounts
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Detection Methods Info */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
                    <div className="bg-blue-900/20 border border-blue-500/30 rounded-xl p-4">
                      <div className="text-blue-400 font-bold text-lg mb-2">Device Fingerprinting</div>
                      <div className="text-slate-400 text-sm">
                        Tracks browser, screen resolution, timezone, and device characteristics
                      </div>
                    </div>
                    <div className="bg-green-900/20 border border-green-500/30 rounded-xl p-4">
                      <div className="text-green-400 font-bold text-lg mb-2">IP Address Tracking</div>
                      <div className="text-slate-400 text-sm">
                        Monitors registration and login IP addresses for patterns
                      </div>
                    </div>
                    <div className="bg-purple-900/20 border border-purple-500/30 rounded-xl p-4">
                      <div className="text-purple-400 font-bold text-lg mb-2">Behavioral Analysis</div>
                      <div className="text-slate-400 text-sm">
                        Analyzes betting patterns, timing, and user behavior
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="payments">
              <div className="max-w-4xl mx-auto space-y-6">
                {/* UPI QR Code Management */}
                <div className="luckylottery-card p-6">
                  <div className="mb-6">
                    <h2 className="text-white text-2xl font-bold flex items-center">
                      <div className="w-8 h-8 casino-chip rounded-lg flex items-center justify-center mr-3">
                        <CreditCard className="w-4 h-4 text-white" />
                      </div>
                      UPI QR Code Management
                    </h2>
                    <p className="text-slate-400 text-sm mt-2">Upload and manage UPI QR code for user payments</p>
                  </div>

                  <div className="bg-black/30 rounded-xl p-4 mb-4">
                    <h3 className="text-white font-semibold mb-3">Current UPI QR Code</h3>
                    {(() => {
                      const upiMethod = paymentMethods?.filter((method: any) => 
                        method.type === 'upi' && 
                        method.upiQrCode && 
                        method.upiQrCode !== 'https://via.placeholder.com/300x300/000000/FFFFFF?text=UPI+QR+CODE'
                      ).sort((a: any, b: any) => b.id - a.id)[0];
                      return upiMethod?.upiQrCode ? (
                        <div className="flex items-center gap-4">
                          <div className="bg-white p-2 rounded-lg">
                            <img 
                              src={upiMethod.upiQrCode} 
                              alt="Current UPI QR Code" 
                              className="w-24 h-24 object-cover"
                              onError={(e) => {
                                console.error("QR Code image failed to load:", upiMethod.upiQrCode);
                                e.currentTarget.style.display = 'none';
                              }}
                              onLoad={() => {
                                console.log("QR Code image loaded successfully");
                              }}
                            />
                          </div>
                          <div>
                            <div className="text-green-400 font-semibold">✓ UPI QR Code Active</div>
                            <div className="text-slate-400 text-sm">Users can scan this code for payments</div>
                            <div className="text-slate-500 text-xs mt-1">Method ID: {upiMethod.id}</div>
                          </div>
                        </div>
                      ) : (
                        <div className="text-red-400">No UPI QR Code configured</div>
                      );
                    })()}
                  </div>

                  <div className="space-y-6">
                    <div>
                      <Label className="text-white text-sm mb-2 block">Upload QR Code from Your PC</Label>
                      <ImageUpload
                        label="QR Code Image"
                        onImageSelect={(file) => {
                          setQrCodeFile(file);
                          setQrCodePreview(URL.createObjectURL(file));
                          setUpiQrCode(""); // Clear URL when file is selected
                        }}
                        onImageRemove={() => {
                          setQrCodeFile(null);
                          setQrCodePreview(null);
                        }}
                        selectedImage={qrCodeFile}
                        imagePreview={qrCodePreview}
                        accept="image/*"
                        maxSize={5}
                        className="w-full"
                      />
                      <p className="text-slate-400 text-xs mt-1">Drag and drop or click to select QR code image (max 5MB)</p>
                    </div>

                    <div className="relative">
                      <div className="flex items-center">
                        <div className="flex-1 border-t border-gray-600"></div>
                        <span className="px-3 text-slate-400 text-sm">OR</span>
                        <div className="flex-1 border-t border-gray-600"></div>
                      </div>
                    </div>

                    <div>
                      <Label className="text-white text-sm">QR Code Image URL</Label>
                      <Input
                        type="url"
                        placeholder="https://example.com/qr-code.png"
                        value={upiQrCode}
                        onChange={(e) => {
                          setUpiQrCode(e.target.value);
                          if (e.target.value) {
                            setQrCodeFile(null); // Clear file when URL is entered
                            setQrCodePreview(null);
                          }
                        }}
                        className="bg-gray-800/80 border-gray-600 text-white"
                        disabled={!!qrCodeFile}
                      />
                      <p className="text-slate-400 text-xs mt-1">Or paste a QR code image URL</p>
                    </div>

                    <div>
                      <Label className="text-white text-sm">UPI Payment Link</Label>
                      <Input
                        type="text"
                        placeholder="upi://pay?pa=username@paytm&pn=YourName&am=0&cu=INR"
                        value={upiLink}
                        onChange={(e) => setUpiLink(e.target.value)}
                        className="bg-gray-800/80 border-gray-600 text-white"
                      />
                      <p className="text-slate-400 text-xs mt-1">Enter UPI payment link (users can copy this link for direct payment)</p>
                    </div>
                    
                    <Button
                      onClick={() => updateUpiMutation.mutate()}
                      disabled={(!qrCodeFile && !upiQrCode && !upiLink) || updateUpiMutation.isPending}
                      className="luckylottery-button-primary"
                    >
                      {updateUpiMutation.isPending ? "Updating..." : "Update UPI Payment Method"}
                    </Button>
                  </div>
                </div>

                {/* Bank Account Management */}
                <div className="luckylottery-card p-6">
                  <div className="mb-6">
                    <h2 className="text-white text-2xl font-bold flex items-center">
                      <div className="w-8 h-8 casino-chip rounded-lg flex items-center justify-center mr-3">
                        <DollarSign className="w-4 h-4 text-white" />
                      </div>
                      Bank Account Management
                    </h2>
                    <p className="text-slate-400 text-sm mt-2">Add and manage bank accounts for user transfers</p>
                  </div>

                  {/* Current Bank Accounts */}
                  <div className="bg-black/30 rounded-xl p-4 mb-6">
                    <h3 className="text-white font-semibold mb-3">Active Bank Account (₹10,000 daily limit)</h3>
                    {paymentMethods && paymentMethods.filter((method: any) => method.type === 'bank').length > 0 ? (
                      <div className="space-y-3">
                        {paymentMethods
                          .filter((method: any) => method.type === 'bank')
                          .sort((a: any, b: any) => {
                            // Sort by active status first, then by daily deposit amount
                            if (a.isActive !== b.isActive) return b.isActive - a.isActive;
                            return parseFloat(a.dailyDepositAmount || '0') - parseFloat(b.dailyDepositAmount || '0');
                          })
                          .slice(0, 1) // Show only 1 bank at a time
                          .map((bank: any, index: number) => {
                            const todayDeposits = parseFloat(bank.dailyDepositAmount || '0');
                            const limit = parseFloat(bank.dailyLimit || '10000');
                            const isNearLimit = todayDeposits >= limit * 0.8;
                            const isAtLimit = todayDeposits >= limit;
                            
                            return (
                              <div key={index} className={`border rounded-lg p-4 ${
                                bank.isFrozen ? 'bg-red-900/20 border-red-500' :
                                isAtLimit ? 'bg-orange-900/20 border-orange-500' :
                                isNearLimit ? 'bg-yellow-900/20 border-yellow-500' :
                                'bg-gray-800/50 border-gray-600'
                              }`}>
                                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                                  <div>
                                    <div className="text-slate-400 text-sm">Bank Name</div>
                                    <div className="text-white font-semibold">{bank.bankName}</div>
                                  </div>
                                  <div>
                                    <div className="text-slate-400 text-sm">Account Name</div>
                                    <div className="text-white font-semibold">{bank.accountName}</div>
                                  </div>
                                  <div>
                                    <div className="text-slate-400 text-sm">Account Number</div>
                                    <div className="text-white font-mono">{bank.accountNumber}</div>
                                  </div>
                                  <div>
                                    <div className="text-slate-400 text-sm">Today's Deposits</div>
                                    <div className={`font-semibold ${
                                      isAtLimit ? 'text-red-400' : 
                                      isNearLimit ? 'text-yellow-400' : 
                                      'text-green-400'
                                    }`}>
                                      ₹{todayDeposits.toFixed(2)} / ₹{limit.toFixed(2)}
                                    </div>
                                    <div className="w-full bg-gray-700 rounded-full h-2 mt-1">
                                      <div 
                                        className={`h-2 rounded-full transition-all ${
                                          isAtLimit ? 'bg-red-500' :
                                          isNearLimit ? 'bg-yellow-500' :
                                          'bg-green-500'
                                        }`}
                                        style={{ width: `${Math.min((todayDeposits / limit) * 100, 100)}%` }}
                                      ></div>
                                    </div>
                                  </div>
                                  <div className="flex flex-col gap-2">
                                    <div className="text-slate-400 text-sm">Status</div>
                                    <div className="flex flex-col gap-1">
                                      <Badge className={
                                        bank.isFrozen ? 'bg-red-500' :
                                        isAtLimit ? 'bg-orange-500' :
                                        bank.isActive ? 'bg-green-500' : 'bg-gray-500'
                                      }>
                                        {bank.isFrozen ? 'Frozen' :
                                         isAtLimit ? 'Limit Reached' :
                                         bank.isActive ? 'Active' : 'Inactive'}
                                      </Badge>
                                      <div className="flex gap-1">
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          onClick={() => setEditingPaymentMethod(bank)}
                                          className="bg-blue-600 hover:bg-blue-700 text-white px-2 py-1 text-xs"
                                        >
                                          Edit
                                        </Button>
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          onClick={() => toggleFreezeMutation.mutate({ id: bank.id, isFrozen: !bank.isFrozen })}
                                          className={`px-2 py-1 text-xs ${
                                            bank.isFrozen 
                                              ? 'bg-green-600 hover:bg-green-700 text-white' 
                                              : 'bg-orange-600 hover:bg-orange-700 text-white'
                                          }`}
                                          disabled={toggleFreezeMutation.isPending}
                                        >
                                          {bank.isFrozen ? 'Unfreeze' : 'Freeze'}
                                        </Button>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    ) : (
                      <div className="text-red-400">No bank accounts configured</div>
                    )}
                    
                    {/* All Bank Accounts List */}
                    <div className="mt-4">
                      <h4 className="text-white font-medium mb-2">All Bank Accounts</h4>
                      <div className="space-y-2">
                        {paymentMethods
                          ?.filter((method: any) => method.type === 'bank')
                          .map((bank: any, index: number) => {
                            const todayDeposits = parseFloat(bank.dailyDepositAmount || '0');
                            const limit = parseFloat(bank.dailyLimit || '10000');
                            const isAtLimit = todayDeposits >= limit;
                            
                            return (
                              <div key={index} className="bg-gray-900/50 border border-gray-700 rounded p-3 flex justify-between items-center">
                                <div className="flex items-center gap-4">
                                  <div>
                                    <div className="text-white font-medium">{bank.bankName}</div>
                                    <div className="text-slate-400 text-sm">{bank.accountNumber}</div>
                                  </div>
                                  <Badge className={
                                    bank.isFrozen ? 'bg-red-500' :
                                    isAtLimit ? 'bg-orange-500' :
                                    bank.isActive ? 'bg-green-500' : 'bg-gray-500'
                                  }>
                                    {bank.isFrozen ? 'Frozen' :
                                     isAtLimit ? 'Limit Reached' :
                                     bank.isActive ? 'Active' : 'Inactive'}
                                  </Badge>
                                </div>
                                <div className="text-right">
                                  <div className="text-white text-sm">₹{todayDeposits.toFixed(2)} / ₹{limit.toFixed(2)}</div>
                                  <div className="text-slate-400 text-xs">Today's deposits</div>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  </div>

                  {/* Add New Bank Account */}
                  <div className="space-y-4">
                    <h3 className="text-white font-semibold">Add New Bank Account</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label className="text-white text-sm">Bank Name</Label>
                        <Input
                          placeholder="e.g. State Bank of India"
                          value={bankName}
                          onChange={(e) => setBankName(e.target.value)}
                          className="bg-gray-800/80 border-gray-600 text-white"
                        />
                      </div>
                      <div>
                        <Label className="text-white text-sm">Account Name</Label>
                        <Input
                          placeholder="e.g. Royal Casino Pvt Ltd"
                          value={accountName}
                          onChange={(e) => setAccountName(e.target.value)}
                          className="bg-gray-800/80 border-gray-600 text-white"
                        />
                      </div>
                      <div>
                        <Label className="text-white text-sm">Account Number</Label>
                        <Input
                          placeholder="e.g. 12345678901234"
                          value={accountNumber}
                          onChange={(e) => setAccountNumber(e.target.value)}
                          className="bg-gray-800/80 border-gray-600 text-white"
                        />
                      </div>
                      <div>
                        <Label className="text-white text-sm">IFSC Code</Label>
                        <Input
                          placeholder="e.g. SBIN0001234"
                          value={ifscCode}
                          onChange={(e) => setIfscCode(e.target.value)}
                          className="bg-gray-800/80 border-gray-600 text-white"
                        />
                      </div>
                    </div>
                    
                    <Button
                      onClick={() => addBankMutation.mutate()}
                      disabled={!bankName || !accountName || !accountNumber || !ifscCode || addBankMutation.isPending}
                      className="luckylottery-button-primary"
                    >
                      {addBankMutation.isPending ? "Adding..." : "Add Bank Account"}
                    </Button>
                  </div>
                </div>
              </div>

              {/* Edit Payment Method Dialog */}
              {editingPaymentMethod && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                  <div className="bg-gray-800 rounded-lg p-6 w-full max-w-md mx-4">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-white text-lg font-semibold">Edit Payment Method</h3>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingPaymentMethod(null)}
                        className="text-gray-400 hover:text-white"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                    
                    <div className="space-y-4">
                      {editingPaymentMethod.type === 'bank' && (
                        <>
                          <div>
                            <Label className="text-white text-sm">Bank Name</Label>
                            <Input
                              value={editingPaymentMethod.bankName || ''}
                              onChange={(e) => setEditingPaymentMethod({
                                ...editingPaymentMethod,
                                bankName: e.target.value
                              })}
                              className="bg-gray-700 border-gray-600 text-white"
                            />
                          </div>
                          <div>
                            <Label className="text-white text-sm">Account Name</Label>
                            <Input
                              value={editingPaymentMethod.accountName || ''}
                              onChange={(e) => setEditingPaymentMethod({
                                ...editingPaymentMethod,
                                accountName: e.target.value
                              })}
                              className="bg-gray-700 border-gray-600 text-white"
                            />
                          </div>
                          <div>
                            <Label className="text-white text-sm">Account Number</Label>
                            <Input
                              value={editingPaymentMethod.accountNumber || ''}
                              onChange={(e) => setEditingPaymentMethod({
                                ...editingPaymentMethod,
                                accountNumber: e.target.value
                              })}
                              className="bg-gray-700 border-gray-600 text-white"
                            />
                          </div>
                          <div>
                            <Label className="text-white text-sm">IFSC Code</Label>
                            <Input
                              value={editingPaymentMethod.ifscCode || ''}
                              onChange={(e) => setEditingPaymentMethod({
                                ...editingPaymentMethod,
                                ifscCode: e.target.value
                              })}
                              className="bg-gray-700 border-gray-600 text-white"
                            />
                          </div>
                        </>
                      )}
                      
                      <div>
                        <Label className="text-white text-sm">Daily Limit (₹)</Label>
                        <Input
                          type="number"
                          value={parseFloat(editingPaymentMethod.dailyLimit || '10000')}
                          onChange={(e) => setEditingPaymentMethod({
                            ...editingPaymentMethod,
                            dailyLimit: e.target.value
                          })}
                          className="bg-gray-700 border-gray-600 text-white"
                        />
                      </div>
                      
                      <div className="flex gap-2">
                        <Button
                          onClick={() => {
                            toggleFreezeMutation.mutate({
                              id: editingPaymentMethod.id,
                              isFrozen: false,
                              ...editingPaymentMethod
                            });
                            setEditingPaymentMethod(null);
                          }}
                          disabled={toggleFreezeMutation.isPending}
                          className="luckylottery-button-primary flex-1"
                        >
                          Save Changes
                        </Button>
                        <Button
                          onClick={() => setEditingPaymentMethod(null)}
                          variant="outline"
                          className="flex-1"
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </TabsContent>

            <TabsContent value="deposits">
              <div className="luckylottery-card p-6">
                <div className="mb-6">
                  <h2 className="text-white text-2xl font-bold flex items-center">
                    <div className="w-8 h-8 casino-chip rounded-lg flex items-center justify-center mr-3">
                      <TrendingUp className="w-4 h-4 text-white" />
                    </div>
                    Deposit Management
                  </h2>
                </div>
                
                {/* Filter Controls */}
                <div className="mb-6 grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-black/20 rounded-lg border border-yellow-500/20">
                  <div>
                    <Label className="text-yellow-400 mb-2 block">Date Filter</Label>
                    <div className="space-y-2">
                      <Popover open={dateFilterOpen} onOpenChange={setDateFilterOpen}>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            role="combobox"
                            aria-expanded={dateFilterOpen}
                            className="w-full justify-between bg-gray-800 text-white border-gray-600 hover:bg-gray-700"
                          >
                            {DATE_FILTER_OPTIONS.find(option => option.value === dateFilterOption)?.label || "Select date range..."}
                            <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-full p-0 bg-gray-800 border-gray-600">
                          <Command className="bg-gray-800">
                            <CommandInput placeholder="Search date options..." className="text-white" />
                            <CommandEmpty className="text-gray-400">No date option found.</CommandEmpty>
                            <CommandGroup className="max-h-64 overflow-y-auto">
                              {DATE_FILTER_OPTIONS.map((option) => (
                                <CommandItem
                                  key={option.value}
                                  value={option.value}
                                  onSelect={() => handleDateFilterChange(option.value)}
                                  className="text-white hover:bg-gray-700 cursor-pointer"
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      dateFilterOption === option.value ? "opacity-100" : "opacity-0"
                                    )}
                                  />
                                  {option.label}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </Command>
                        </PopoverContent>
                      </Popover>
                      {dateFilterOption === "custom" && (
                        <Input
                          type="date"
                          value={transactionDate}
                          onChange={(e) => setTransactionDate(e.target.value)}
                          className="bg-gray-800 text-white border-gray-600"
                          placeholder="Select custom date"
                        />
                      )}
                    </div>
                  </div>
                  <div>
                    <Label className="text-yellow-400 mb-2 block">Search User</Label>
                    <div className="relative">
                      <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        placeholder="Search by username or name..."
                        value={transactionSearch}
                        onChange={(e) => setTransactionSearch(e.target.value)}
                        className="bg-gray-800 text-white border-gray-600 pl-10"
                      />
                    </div>
                  </div>
                  <div className="flex flex-col justify-end">
                    <div className="flex items-center space-x-2 mb-2">
                      <Switch
                        checked={showAllTransactions}
                        onCheckedChange={setShowAllTransactions}
                        id="show-all-deposits"
                      />
                      <Label htmlFor="show-all-deposits" className="text-yellow-400">
                        Show All Transactions
                      </Label>
                    </div>
                    <div className="text-sm text-gray-400">
                      {showAllTransactions ? 'Showing all deposits' : `Showing deposits for ${transactionDate}`}
                    </div>
                  </div>
                </div>
                
                <div className="overflow-x-auto">
                  <table className="w-full text-white">
                    <thead>
                      <tr className="border-b border-gray-600">
                        <th className="text-left py-3 px-4">User</th>
                        <th className="text-left py-3 px-4">Amount</th>
                        <th className="text-left py-3 px-4">Method</th>
                        <th className="text-left py-3 px-4">Screenshot</th>
                        <th className="text-left py-3 px-4">Status</th>
                        <th className="text-left py-3 px-4">UTR</th>
                        <th className="text-left py-3 px-4">Date</th>
                        <th className="text-left py-3 px-4">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allTransactions?.filter(t => t.type === 'deposit' || t.type === 'wallet_adjustment' || t.type === 'admin_credit' || t.type === 'admin_adjustment').map(transaction => (
                        <tr key={transaction.id} className="border-b border-gray-700/50">
                          <td className="py-3 px-4">
                            <div className="flex flex-col">
                              <span className="text-white font-semibold">{transaction.fullName || transaction.username}</span>
                              <span className="text-gray-400 text-xs">@{transaction.username}</span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-green-400">₹{transaction.amount}</td>
                          <td className="py-3 px-4">
                            {(transaction.type === 'wallet_adjustment' || transaction.type === 'admin_credit' || transaction.type === 'admin_adjustment') ? (
                              <div className="flex items-center gap-2">
                                <span className="bg-purple-600 text-white px-2 py-1 rounded-md text-xs font-semibold">
                                  💰 WALLET ADJUSTMENT
                                </span>
                              </div>
                            ) : (
                              transaction.method
                            )}
                          </td>
                          <td className="py-3 px-4">
                            {(transaction.type === 'wallet_adjustment' || transaction.type === 'admin_credit' || transaction.type === 'admin_adjustment') ? (
                              <div className="flex items-center gap-2">
                                <span className="text-purple-400 text-xs bg-purple-900/20 border border-purple-500/30 rounded px-2 py-1">
                                  Admin Adjustment
                                </span>
                              </div>
                            ) : transaction.paymentScreenshot ? (
                              <div className="flex items-center gap-2">
                                <img 
                                  src={transaction.paymentScreenshot} 
                                  alt="Payment Screenshot" 
                                  className="w-12 h-12 object-cover rounded border cursor-pointer hover:scale-110 transition-transform"
                                  onClick={() => {
                                    setViewingDepositImage(transaction);
                                    setUtrInput(transaction.utrNumber || '');
                                  }}
                                />
                                <span className="text-green-400 text-xs">✓</span>
                              </div>
                            ) : (
                              <span className="text-gray-500 text-xs">No screenshot</span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <Badge className={
                              (transaction.type === 'wallet_adjustment' || transaction.type === 'admin_credit' || transaction.type === 'admin_adjustment') ? 'bg-purple-500' :
                              transaction.status === 'approved' || transaction.status === 'completed' ? 'bg-green-500' :
                              transaction.status === 'pending' ? 'bg-yellow-500' :
                              'bg-red-500'
                            }>
                              {(transaction.type === 'wallet_adjustment' || transaction.type === 'admin_credit' || transaction.type === 'admin_adjustment') ? 'completed' : 
                               transaction.status === 'completed' ? 'approved' : transaction.status}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 text-gray-400">
                            {(transaction.type === 'wallet_adjustment' || transaction.type === 'admin_credit' || transaction.type === 'admin_adjustment') ? (
                              <div className="flex flex-col">
                                <span className="text-purple-400 text-xs bg-purple-900/20 border border-purple-500/30 rounded px-2 py-1">
                                  {transaction.description || 'Manual Adjustment'}
                                </span>
                                <span className="text-purple-300 text-xs mt-1">✓ Admin</span>
                              </div>
                            ) : transaction.utrNumber ? (
                              <div className="flex flex-col">
                                <span className="text-green-400 font-mono text-sm bg-green-900/20 border border-green-500/30 rounded px-2 py-1">
                                  {transaction.utrNumber}
                                </span>
                                <span className="text-green-300 text-xs mt-1">✓ Verified</span>
                              </div>
                            ) : (
                              <div className="flex flex-col">
                                <span className="text-yellow-500 text-xs bg-yellow-900/20 border border-yellow-500/30 rounded px-2 py-1">
                                  No UTR
                                </span>
                                <span className="text-yellow-400 text-xs mt-1">⚠️ Pending</span>
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-gray-400">
                            {new Date(transaction.createdAt).toLocaleDateString()}
                          </td>
                          <td className="py-3 px-4">
                            {(transaction.type === 'wallet_adjustment' || transaction.type === 'admin_credit' || transaction.type === 'admin_adjustment') ? (
                              <div className="flex flex-col gap-2">
                                <Button
                                  size="sm"
                                  onClick={() => {
                                    setEditingDescription(transaction);
                                    setDescriptionInput(transaction.description || '');
                                  }}
                                  className="bg-purple-600 hover:bg-purple-700 text-white px-3 py-1 text-xs"
                                >
                                  {transaction.description ? '✏️ Edit Description' : '📝 Add Description'}
                                </Button>
                                <span className="text-purple-300 text-xs text-center">
                                  {transaction.description || 'Manual Adjustment'}
                                </span>
                              </div>
                            ) : (
                              <div className="flex flex-col gap-2">
                                {/* UTR Management Button - Role Protected */}
                                {isFullAdmin(user) ? (
                                  <Button
                                    size="sm"
                                    onClick={() => {
                                      setViewingDepositImage(transaction);
                                      setUtrInput(transaction.utrNumber || '');
                                    }}
                                    className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 text-xs"
                                  >
                                    {transaction.utrNumber ? '✏️ Edit UTR' : '📝 Add UTR'}
                                  </Button>
                                ) : (
                                  <div className="bg-blue-500/20 border border-blue-500/40 text-blue-300 text-center py-1 px-2 rounded text-xs">
                                    UTR: View Only
                                  </div>
                                )}
                                
                                {/* Approval Buttons - Only for Pending */}
                                {transaction.status === 'pending' && (
                                  <div className="flex gap-1">
                                    {isFullAdmin(user) ? (
                                      <>
                                        <Button
                                          size="sm"
                                          onClick={() => updateTransactionStatusMutation.mutate({
                                            transactionId: transaction.id,
                                            status: 'approved',
                                            userId: transaction.userId,
                                            amount: transaction.amount,
                                            type: transaction.type
                                          })}
                                          disabled={updateTransactionStatusMutation.isPending}
                                          className="bg-green-600 hover:bg-green-700 text-white px-2 py-1 text-xs flex-1"
                                        >
                                          ✓ Approve
                                        </Button>
                                        <Button
                                          size="sm"
                                          variant="destructive"
                                          onClick={() => updateTransactionStatusMutation.mutate({
                                            transactionId: transaction.id,
                                            status: 'rejected',
                                            userId: transaction.userId,
                                            amount: transaction.amount,
                                            type: transaction.type
                                          })}
                                          disabled={updateTransactionStatusMutation.isPending}
                                          className="bg-red-600 hover:bg-red-700 text-white px-2 py-1 text-xs flex-1"
                                        >
                                          ✗ Reject
                                        </Button>
                                      </>
                                    ) : (
                                      <div className="flex-1 bg-blue-500/20 border border-blue-500/40 text-blue-300 text-center py-1 px-2 rounded text-xs">
                                        View Only
                                      </div>
                                    )}
                                  </div>
                                )}
                                
                                {/* Status Display for Non-Pending */}
                                {transaction.status !== 'pending' && (
                                  <span className="text-gray-500 text-sm text-center">
                                    {transaction.status === 'approved' || transaction.status === 'completed' ? 'Approved' : 'Rejected'}
                                  </span>
                                )}
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="withdrawals">
              <div className="luckylottery-card p-6">
                <div className="mb-6">
                  <h2 className="text-white text-2xl font-bold flex items-center">
                    <div className="w-8 h-8 casino-chip rounded-lg flex items-center justify-center mr-3">
                      <TrendingDown className="w-4 h-4 text-white" />
                    </div>
                    Withdrawal Management
                  </h2>
                </div>
                
                {/* Filter Controls */}
                <div className="mb-6 grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-black/20 rounded-lg border border-yellow-500/20">
                  <div>
                    <Label className="text-yellow-400 mb-2 block">Date Filter</Label>
                    <div className="space-y-2">
                      <Popover open={dateFilterOpen} onOpenChange={setDateFilterOpen}>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            role="combobox"
                            aria-expanded={dateFilterOpen}
                            className="w-full justify-between bg-gray-800 text-white border-gray-600 hover:bg-gray-700"
                          >
                            {DATE_FILTER_OPTIONS.find(option => option.value === dateFilterOption)?.label || "Select date range..."}
                            <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-full p-0 bg-gray-800 border-gray-600">
                          <Command className="bg-gray-800">
                            <CommandInput placeholder="Search date options..." className="text-white" />
                            <CommandEmpty className="text-gray-400">No date option found.</CommandEmpty>
                            <CommandGroup className="max-h-64 overflow-y-auto">
                              {DATE_FILTER_OPTIONS.map((option) => (
                                <CommandItem
                                  key={option.value}
                                  value={option.value}
                                  onSelect={() => handleDateFilterChange(option.value)}
                                  className="text-white hover:bg-gray-700 cursor-pointer"
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      dateFilterOption === option.value ? "opacity-100" : "opacity-0"
                                    )}
                                  />
                                  {option.label}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </Command>
                        </PopoverContent>
                      </Popover>
                      {dateFilterOption === "custom" && (
                        <Input
                          type="date"
                          value={transactionDate}
                          onChange={(e) => setTransactionDate(e.target.value)}
                          className="bg-gray-800 text-white border-gray-600"
                          placeholder="Select custom date"
                        />
                      )}
                    </div>
                  </div>
                  <div>
                    <Label className="text-yellow-400 mb-2 block">Search User</Label>
                    <div className="relative">
                      <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        placeholder="Search by username or name..."
                        value={transactionSearch}
                        onChange={(e) => setTransactionSearch(e.target.value)}
                        className="bg-gray-800 text-white border-gray-600 pl-10"
                      />
                    </div>
                  </div>
                  <div className="flex flex-col justify-end">
                    <div className="flex items-center space-x-2 mb-2">
                      <Switch
                        checked={showAllTransactions}
                        onCheckedChange={setShowAllTransactions}
                        id="show-all-withdrawals"
                      />
                      <Label htmlFor="show-all-withdrawals" className="text-yellow-400">
                        Show All Transactions
                      </Label>
                    </div>
                    <div className="text-sm text-gray-400">
                      {showAllTransactions ? 'Showing all withdrawals' : `Showing withdrawals for ${transactionDate}`}
                    </div>
                  </div>
                </div>
                
                <div className="overflow-x-auto">
                  <table className="w-full text-white">
                    <thead>
                      <tr className="border-b border-gray-600">
                        <th className="text-left py-3 px-4">User</th>
                        <th className="text-left py-3 px-4">Amount</th>
                        <th className="text-left py-3 px-4">Method</th>
                        <th className="text-left py-3 px-4">Status</th>
                        <th className="text-left py-3 px-4">UTR</th>
                        <th className="text-left py-3 px-4">Date</th>
                        <th className="text-left py-3 px-4">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allTransactions?.filter(t => t.type === 'withdrawal').map(transaction => (
                        <tr key={transaction.id} className="border-b border-gray-700/50">
                          <td className="py-3 px-4">
                            <div className="flex flex-col">
                              <span className="text-white font-semibold">{transaction.fullName || transaction.username}</span>
                              <span className="text-gray-400 text-xs">@{transaction.username}</span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-red-400">₹{transaction.amount}</td>
                          <td className="py-3 px-4">
                            {(() => {
                              const method = transaction.method;
                              if (method?.startsWith('Bank (')) {
                                // Parse bank details from "Bank (Name - Account - IFSC)" format
                                const bankDetails = method.match(/Bank \((.+) - (.+) - (.+)\)/);
                                if (bankDetails) {
                                  return (
                                    <div className="text-sm">
                                      <div className="text-blue-400 font-semibold">Bank Transfer</div>
                                      <div className="text-white">Name: {bankDetails[1]}</div>
                                      <div className="text-white">A/c: {bankDetails[2]}</div>
                                      <div className="text-gray-400">IFSC: {bankDetails[3]}</div>
                                    </div>
                                  );
                                }
                              }
                              return method; // UPI or other methods
                            })()}
                          </td>
                          <td className="py-3 px-4">
                            <Badge className={
                              transaction.status === 'completed' || transaction.status === 'approved' ? 'bg-green-500' :
                              transaction.status === 'pending' ? 'bg-yellow-500' :
                              'bg-red-500'
                            }>
                              {transaction.status}
                            </Badge>
                          </td>
                          <td className="py-3 px-4">
                            {/* UTR Display matching deposits style */}
                            {transaction.method && (transaction.method.startsWith('Bank') || transaction.method.startsWith('UPI')) ? (
                              <div className="flex items-center gap-2">
                                {transaction.utrNumber ? (
                                  <span className="text-green-400 text-sm font-semibold">
                                    {transaction.utrNumber}
                                  </span>
                                ) : (
                                  <span className="text-gray-500 text-sm">
                                    No UTR
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-gray-500 text-sm">N/A</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-gray-400">
                            {new Date(transaction.createdAt).toLocaleDateString()}
                          </td>
                          <td className="py-3 px-4">
                            {/* UTR Management Button - Only for Full Admins */}
                            {isFullAdmin(user) && transaction.method && (transaction.method.startsWith('Bank') || transaction.method.startsWith('UPI')) && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setViewingDepositImage(transaction);
                                  setUtrInput(transaction.utrNumber || '');
                                }}
                                className="bg-blue-600 hover:bg-blue-700 border-blue-500 text-white px-2 py-1 text-xs w-fit"
                              >
                                {transaction.utrNumber ? '✏️ Edit UTR' : '📝 Add UTR'}
                              </Button>
                            )}
                            
                            {/* View Only - Show UTR for View Admins */}
                            {!isFullAdmin(user) && transaction.method && (transaction.method.startsWith('Bank') || transaction.method.startsWith('UPI')) && (
                              <div className="text-gray-400 text-xs flex items-center">
                                <Eye className="w-3 h-3 mr-1" />
                                View Only
                              </div>
                            )}
                            
                            {/* Regular Action Buttons - Only for Full Admins */}
                            {isFullAdmin(user) && transaction.status === 'pending' && (
                              <div className="flex gap-2 mt-2">
                                <Button
                                  size="sm"
                                  onClick={() => updateTransactionStatusMutation.mutate({
                                    transactionId: transaction.id,
                                    status: 'completed',
                                    userId: transaction.userId,
                                    amount: transaction.amount,
                                    type: transaction.type
                                  })}
                                  disabled={updateTransactionStatusMutation.isPending}
                                  className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 text-xs"
                                >
                                  ✓ Approve
                                </Button>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={() => updateTransactionStatusMutation.mutate({
                                    transactionId: transaction.id,
                                    status: 'rejected',
                                    userId: transaction.userId,
                                    amount: transaction.amount,
                                    type: transaction.type
                                  })}
                                  disabled={updateTransactionStatusMutation.isPending}
                                  className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 text-xs"
                                >
                                  ✗ Reject
                                </Button>
                              </div>
                            )}
                            
                            {/* Show View Only for View Admins with Pending Status */}
                            {!isFullAdmin(user) && transaction.status === 'pending' && (
                              <div className="text-yellow-400 text-xs flex items-center mt-2">
                                <Eye className="w-3 h-3 mr-1" />
                                Pending (View Only)
                              </div>
                            )}
                            {transaction.status !== 'pending' && (
                              <span className="text-gray-500 text-sm">
                                {transaction.status === 'completed' || transaction.status === 'approved' ? 'Approved' : 'Rejected'}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="settings">
              <div className="luckylottery-card p-6">
                <div className="mb-6">
                  <h2 className="text-white text-2xl font-bold flex items-center">
                    <div className="w-8 h-8 casino-chip rounded-lg flex items-center justify-center mr-3">
                      <Settings className="w-4 h-4 text-white" />
                    </div>
                    System Settings
                  </h2>
                  <p className="text-slate-400 text-sm mt-2">Configure system-wide options and preferences</p>
                </div>

                <div className="space-y-6">
                  {/* Settings placeholder */}
                  <div className="bg-black/30 rounded-xl p-6">
                    <h3 className="text-white font-semibold mb-4">Admin Settings</h3>
                    <p className="text-slate-400">Configure system settings and preferences</p>
                  </div>
                </div>
              </div>
            </TabsContent>

          </Tabs>
        </div>
      </div>

      {/* Enhanced UTR Modal for Bank/UPI deposits */}
      {viewingDepositImage && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50">
          <div className="bg-gray-900 rounded-xl p-6 w-full max-w-3xl mx-4 border border-blue-500/30">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-white text-2xl font-bold flex items-center">
                  🏦 Bank/UPI {viewingDepositImage.type === 'withdrawal' ? 'Withdrawal' : 'Deposit'} Details
                </h3>
                <p className="text-blue-400 text-sm mt-1">Manage UTR number for verification</p>
              </div>
              <Button
                onClick={() => {
                  setViewingDepositImage(null);
                  setUtrInput('');
                }}
                variant="outline"
                size="sm"
                className="text-gray-400 hover:text-white"
              >
                ✕
              </Button>
            </div>
            
            <div className="space-y-4">
              {/* Transaction Image (for deposits) */}
              {viewingDepositImage.paymentScreenshot && (
                <div className="text-center">
                  <img 
                    src={viewingDepositImage.paymentScreenshot} 
                    alt="Payment Screenshot" 
                    className="max-w-full max-h-96 mx-auto rounded-lg border border-gray-600"
                  />
                </div>
              )}
              
              {/* Transaction Details */}
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-400">User:</span>
                  <span className="text-white ml-2">{viewingDepositImage.username}</span>
                </div>
                <div>
                  <span className="text-gray-400">Amount:</span>
                  <span className="text-green-400 ml-2">₹{viewingDepositImage.amount}</span>
                </div>
                <div>
                  <span className="text-gray-400">Status:</span>
                  <span className={`ml-2 ${
                    viewingDepositImage.status === 'completed' ? 'text-green-400' :
                    viewingDepositImage.status === 'pending' ? 'text-yellow-400' :
                    'text-red-400'
                  }`}>
                    {viewingDepositImage.status}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400">Date:</span>
                  <span className="text-white ml-2">
                    {new Date(viewingDepositImage.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
              
              {/* UTR Input Section - Enhanced */}
              <div className="bg-blue-900/20 border border-blue-500/30 rounded-xl p-4">
                <label className="block text-white text-lg font-semibold mb-3 flex items-center">
                  🔢 UTR Number (Bank/UPI Reference)
                </label>
                <p className="text-blue-300 text-sm mb-3">
                  Enter the Unique Transaction Reference number from the bank statement or UPI app
                </p>
                <input
                  type="text"
                  value={utrInput}
                  onChange={(e) => setUtrInput(e.target.value)}
                  placeholder="e.g., 432112345678 or AXIS12345678"
                  className="w-full bg-gray-800 border border-blue-500 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:border-yellow-500 text-lg font-mono"
                />
                {utrInput && (
                  <p className="text-green-400 text-sm mt-2 flex items-center">
                    ✓ UTR entered: <span className="font-mono ml-1">{utrInput}</span>
                  </p>
                )}
              </div>
              
              {/* Action Buttons */}
              <div className="flex gap-3">
                <Button
                  onClick={() => updateUtrMutation.mutate({
                    transactionId: viewingDepositImage.id,
                    utrNumber: utrInput
                  })}
                  disabled={updateUtrMutation.isPending}
                  className="bg-yellow-600 hover:bg-yellow-700 text-white flex-1"
                >
                  {updateUtrMutation.isPending ? 'Updating...' : 'Update UTR'}
                </Button>
                <Button
                  onClick={() => {
                    setViewingDepositImage(null);
                    setUtrInput('');
                  }}
                  variant="outline"
                  className="flex-1"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Description Editing Modal */}
      {editingDescription && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50">
          <div className="bg-gray-900 rounded-xl p-6 w-full max-w-2xl mx-4 border border-purple-500/30">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-white text-2xl font-bold flex items-center">
                  ✏️ Edit Transaction Description
                </h3>
                <p className="text-purple-400 text-sm mt-1">Update the description for this manual balance adjustment</p>
              </div>
              <Button
                onClick={() => {
                  setEditingDescription(null);
                  setDescriptionInput('');
                }}
                variant="outline"
                size="sm"
                className="text-gray-400 hover:text-white"
              >
                ✕
              </Button>
            </div>
            
            <div className="space-y-4">
              {/* Transaction Details */}
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-400">User:</span>
                  <span className="text-white ml-2">{editingDescription.username}</span>
                </div>
                <div>
                  <span className="text-gray-400">Amount:</span>
                  <span className={`ml-2 ${editingDescription.amount >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    ₹{editingDescription.amount}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400">Type:</span>
                  <span className="text-purple-400 ml-2">Manual Adjustment</span>
                </div>
                <div>
                  <span className="text-gray-400">Date:</span>
                  <span className="text-white ml-2">
                    {new Date(editingDescription.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
              
              {/* Description Input Section */}
              <div className="bg-purple-900/20 border border-purple-500/30 rounded-xl p-4">
                <label className="block text-white text-lg font-semibold mb-3 flex items-center">
                  📝 Transaction Description
                </label>
                <p className="text-purple-300 text-sm mb-3">
                  Add a clear description explaining the reason for this balance adjustment
                </p>
                <input
                  type="text"
                  value={descriptionInput}
                  onChange={(e) => setDescriptionInput(e.target.value)}
                  placeholder="e.g., Compensation for technical issue, Bonus credit for user loyalty, etc."
                  className="w-full bg-gray-800 border border-purple-500 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:border-yellow-500 text-lg"
                />
                {descriptionInput && (
                  <p className="text-green-400 text-sm mt-2 flex items-center">
                    ✓ Description: <span className="ml-1">{descriptionInput}</span>
                  </p>
                )}
              </div>
              
              {/* Action Buttons */}
              <div className="flex gap-3">
                <Button
                  onClick={() => updateDescriptionMutation.mutate({
                    transactionId: editingDescription.id,
                    description: descriptionInput
                  })}
                  disabled={updateDescriptionMutation.isPending}
                  className="bg-purple-600 hover:bg-purple-700 text-white flex-1"
                >
                  {updateDescriptionMutation.isPending ? 'Updating...' : 'Update Description'}
                </Button>
                <Button
                  onClick={() => {
                    setEditingDescription(null);
                    setDescriptionInput('');
                  }}
                  variant="outline"
                  className="flex-1"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* New Deposit Notification */}
      {showNotification && (
        <div className="fixed top-4 right-4 bg-gradient-to-r from-green-600 to-green-500 text-white px-8 py-4 rounded-xl shadow-2xl z-50 flex items-center gap-3 animate-bounce border-2 border-green-400">
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
            <div className="w-2 h-2 bg-white rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
            <div className="w-2 h-2 bg-white rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
          </div>
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
            </svg>
            <span className="font-bold text-lg">New Deposit Received!</span>
          </div>
          <button 
            onClick={() => setShowNotification(false)}
            className="ml-2 text-white hover:text-gray-200 text-xl font-bold"
          >
            ×
          </button>
        </div>
      )}

      {/* Bet Details Dialog */}
      <Dialog open={showBetDetailsDialog} onOpenChange={setShowBetDetailsDialog}>
        <DialogContent className="bg-black border-gray-700 text-white max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-white text-xl">
              Bet Details - Draw #{selectedDrawForBets}
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              All users and their bets for this draw
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {betDetailsLoading ? (
              <div className="text-center py-8">
                <div className="text-slate-400">Loading bet details...</div>
              </div>
            ) : betDetails && betDetails.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-white">
                  <thead>
                    <tr className="border-b border-gray-600">
                      <th className="text-left py-3 px-4">User</th>
                      <th className="text-left py-3 px-4">Bet ID</th>
                      <th className="text-left py-3 px-4">Number</th>
                      <th className="text-left py-3 px-4">Type</th>
                      <th className="text-left py-3 px-4">Amount</th>
                      <th className="text-left py-3 px-4">Time Slot</th>
                      <th className="text-left py-3 px-4">Status</th>
                      <th className="text-left py-3 px-4">Payout</th>
                    </tr>
                  </thead>
                  <tbody>
                    {betDetails.map((bet: any) => (
                      <tr key={bet.id} className="border-b border-gray-700">
                        <td className="py-3 px-4">
                          <div>
                            <div className="font-medium">{bet.user?.fullName || 'Unknown'}</div>
                            <div className="text-slate-400 text-xs">@{bet.user?.username}</div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="bg-gray-500/20 text-gray-300 px-2 py-1 rounded text-sm font-mono">
                            #{bet.id}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="bg-yellow-500/20 text-yellow-400 px-2 py-1 rounded text-sm font-mono">
                            {bet.betNumber}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-1 rounded text-xs ${
                            bet.betType === 'exact' ? 'bg-red-500/20 text-red-400' :
                            bet.betType === 'box' ? 'bg-blue-500/20 text-blue-400' :
                            bet.betType === 'lastDigit' ? 'bg-purple-500/20 text-purple-400' :
                            bet.betType === 'sequence' ? 'bg-green-500/20 text-green-400' :
                            'bg-gray-500/20 text-gray-400'
                          }`}>
                            {bet.betType === 'exact' ? 'Exact' :
                             bet.betType === 'box' ? 'Box' :
                             bet.betType === 'lastDigit' ? 'Last Digit' :
                             bet.betType === 'sequence' ? 'OC Sequence' : bet.betType}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-green-400 font-medium">₹{bet.amount}</td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-1 rounded text-xs ${
                            bet.betRegion === 'Kerala' ? 'bg-yellow-500/20 text-yellow-400' :
                            bet.betTimeSlot === '13:00' ? 'bg-green-500/20 text-green-400' :
                            bet.betTimeSlot === '18:00' ? 'bg-blue-500/20 text-blue-400' :
                            bet.betTimeSlot === '20:00' ? 'bg-purple-500/20 text-purple-400' :
                            'bg-gray-500/20 text-gray-400'
                          }`}>
                            {bet.betRegion === 'Kerala' ? 'Kerala 3PM' :
                             bet.betTimeSlot === '13:00' ? 'Nagaland 1PM' :
                             bet.betTimeSlot === '18:00' ? 'Nagaland 6PM' :
                             bet.betTimeSlot === '20:00' ? 'Nagaland 8PM' :
                             `${bet.betRegion} ${bet.betTimeSlot || ''}`}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <Badge className={
                            bet.isWinner === true ? 'bg-green-500' :
                            bet.isWinner === false ? 'bg-red-500' :
                            'bg-gray-500'
                          }>
                            {bet.isWinner === true ? 'Won' :
                             bet.isWinner === false ? 'Lost' :
                             'Pending'}
                          </Badge>
                        </td>
                        <td className="py-3 px-4">
                          {bet.isWinner === true ? (
                            <span className="text-green-400 font-bold">₹{bet.actualWin || 0}</span>
                          ) : bet.isWinner === false ? (
                            <span className="text-red-400">₹0</span>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="text-gray-400">No bets found for this draw</div>
              </div>
            )}
            
            {betDetails && betDetails.length > 0 && (
              <div className="mt-4 p-4 bg-gray-800/50 rounded-lg">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                  <div>
                    <div className="text-2xl font-bold text-white">
                      {betDetails.length}
                    </div>
                    <div className="text-slate-400 text-sm">Total Bets</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-green-400">
                      ₹{betDetails.reduce((sum: number, bet: any) => sum + parseFloat(bet.amount), 0)}
                    </div>
                    <div className="text-slate-400 text-sm">Total Amount</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-yellow-400">
                      {betDetails.filter((bet: any) => bet.isWinner === true).length}
                    </div>
                    <div className="text-slate-400 text-sm">Winners</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-red-400">
                      ₹{betDetails.filter((bet: any) => bet.isWinner === true).reduce((sum: number, bet: any) => sum + parseFloat(bet.actualWin || 0), 0)}
                    </div>
                    <div className="text-slate-400 text-sm">Total Payout</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Global User History Modal Portal - Available from any tab */}
      {selectedUserForHistory && createPortal(
        <div 
          className="fixed inset-0 bg-black/80 z-[9999] flex items-center justify-center p-4"
          style={{ 
            position: 'fixed', 
            top: 0, 
            left: 0, 
            right: 0, 
            bottom: 0,
            margin: 0,
            padding: '1rem'
          }}
          onMouseDown={(e) => {
            // Use onMouseDown instead of onClick to prevent interference with Radix UI
            if (e.target === e.currentTarget) {
              console.log('Closing modal via backdrop click');
              setSelectedUserForHistory(null);
            }
          }}
        >
          <div 
            className="luckylottery-card p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto relative"
          >
              <div className="flex justify-between items-center mb-6">
              <h3 className="text-white text-xl font-bold">
                User History - {allUsers?.find(u => u.id === selectedUserForHistory)?.fullName || allUsers?.find(u => u.id === selectedUserForHistory)?.username}
              </h3>
              <Button
                variant="ghost"
                onClick={() => setSelectedUserForHistory(null)}
                className="text-white hover:bg-red-500"
              >
                ✕
              </Button>
            </div>

            <Tabs defaultValue="summary" className="w-full">
              <TabsList 
                className="grid w-full grid-cols-5 bg-black/40 rounded-xl p-1 mb-6"
                onMouseDown={(e) => {
                  // Prevent modal from closing when clicking on tabs
                  e.stopPropagation();
                }}
              >
                <TabsTrigger 
                  value="summary" 
                  className="text-slate-300 data-[state=active]:bg-green-500 data-[state=active]:text-black data-[state=active]:font-semibold hover:text-white"
                >
                  Balance Summary
                </TabsTrigger>
                <TabsTrigger 
                  value="bets" 
                  className="text-slate-300 data-[state=active]:bg-yellow-500 data-[state=active]:text-black data-[state=active]:font-semibold hover:text-white"
                >
                  Bet History
                </TabsTrigger>
                <TabsTrigger 
                  value="deposits" 
                  className="text-slate-300 data-[state=active]:bg-yellow-500 data-[state=active]:text-black data-[state=active]:font-semibold hover:text-white"
                >
                  Deposits
                </TabsTrigger>
                <TabsTrigger 
                  value="withdrawals" 
                  className="text-slate-300 data-[state=active]:bg-yellow-500 data-[state=active]:text-black data-[state=active]:font-semibold hover:text-white"
                >
                  Withdrawals
                </TabsTrigger>
                <TabsTrigger 
                  value="adjustments" 
                  className="text-slate-300 data-[state=active]:bg-yellow-500 data-[state=active]:text-black data-[state=active]:font-semibold hover:text-white"
                >
                  Wallet Adjustments
                </TabsTrigger>
              </TabsList>

              <TabsContent value="summary">
                <UserBalanceSummaryComponent userId={selectedUserForHistory} />
              </TabsContent>

              <TabsContent value="bets">
                <UserBetHistoryComponent userId={selectedUserForHistory} />
              </TabsContent>

              <TabsContent value="deposits">
                <UserTransactionHistoryComponent userId={selectedUserForHistory} type="deposit" />
              </TabsContent>

              <TabsContent value="withdrawals">
                <UserTransactionHistoryComponent userId={selectedUserForHistory} type="withdrawal" />
              </TabsContent>

              <TabsContent value="adjustments">
                <UserWalletAdjustmentHistoryComponent userId={selectedUserForHistory} />
              </TabsContent>
            </Tabs>
          </div>
        </div>,
        document.body
      )}

      {/* Password Reset Modal */}
      {showPasswordResetDialog && selectedUserForPasswordReset && createPortal(
        <div 
          className="fixed inset-0 bg-black/80 z-[9999] flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setShowPasswordResetDialog(false);
              setSelectedUserForPasswordReset(null);
              setResetCode("");
              setCodeExpiration("");
            }
          }}
        >
          <div className="luckylottery-card p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-white text-xl font-bold">
                Reset Password
              </h3>
              <Button
                variant="ghost"
                onClick={() => {
                  setShowPasswordResetDialog(false);
                  setSelectedUserForPasswordReset(null);
                  setResetCode("");
                  setCodeExpiration("");
                }}
                className="text-white hover:bg-red-500"
              >
                ✕
              </Button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-slate-300 text-sm block mb-2">
                  User: <span className="text-yellow-400 font-semibold">{selectedUserForPasswordReset.username}</span>
                </label>
                <label className="text-slate-300 text-sm block mb-2">
                  Full Name: <span className="text-green-400">{selectedUserForPasswordReset.fullName || 'N/A'}</span>
                </label>
              </div>

              {!resetCode ? (
                <div className="text-center py-4">
                  <div className="text-slate-300 mb-4">
                    Click "Generate Reset Code" to create a temporary code for this user.
                  </div>
                  <div className="text-sm text-yellow-400">
                    The user will need this code to reset their password on the reset password page.
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="bg-green-500/10 border border-green-500 rounded-lg p-4">
                    <div className="text-green-400 font-semibold text-sm mb-2">Reset Code Generated</div>
                    <div className="text-white text-2xl font-mono tracking-wider text-center py-2 bg-black/40 rounded">
                      {resetCode}
                    </div>
                    <div className="text-slate-300 text-sm mt-2 text-center">
                      Expires: {codeExpiration ? new Date(codeExpiration).toLocaleString() : 'Unknown'}
                    </div>
                  </div>
                  
                  <div className="bg-blue-500/10 border border-blue-500 rounded-lg p-4">
                    <div className="text-blue-400 font-semibold text-sm mb-2">Instructions for User</div>
                    <div className="text-slate-300 text-sm space-y-1">
                      <div>1. Go to the "Forgot Password" page</div>
                      <div>2. Enter their username: <span className="text-yellow-400 font-mono">{selectedUserForPasswordReset?.username}</span></div>
                      <div>3. Enter this reset code: <span className="text-green-400 font-mono">{resetCode}</span></div>
                      <div>4. Set their new password</div>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex gap-3 mt-6">
                <Button
                  onClick={() => {
                    setShowPasswordResetDialog(false);
                    setSelectedUserForPasswordReset(null);
                    setResetCode("");
                    setCodeExpiration("");
                  }}
                  variant="outline"
                  className="flex-1 border-gray-500 text-gray-300 hover:bg-gray-500"
                >
                  Close
                </Button>
                {!resetCode && (
                  <Button
                    onClick={() => resetPasswordMutation.mutate()}
                    disabled={resetPasswordMutation.isPending}
                    className="flex-1 bg-blue-500 hover:bg-blue-600 text-white"
                  >
                    {resetPasswordMutation.isPending ? "Generating..." : "Generate Reset Code"}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </PageWrapper>
  );
}