import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { 
  Users, 
  DollarSign, 
  TrendingUp, 
  TrendingDown, 
  Clock, 
  CheckCircle, 
  XCircle,
  Calendar,
  Target
} from "lucide-react";

// User Bet History Component
function UserBetHistoryComponent({ userId }: { userId: string }) {
  const { data: userBets, isLoading } = useQuery({
    queryKey: [`/api/admin/users/${userId}/bets`],
  });

  if (isLoading) {
    return <div className="text-white">Loading bet history...</div>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-white">
        <thead>
          <tr className="border-b border-gray-600">
            <th className="text-left py-3 px-4">Date</th>
            <th className="text-left py-3 px-4">Number</th>
            <th className="text-left py-3 px-4">Type</th>
            <th className="text-left py-3 px-4">Amount</th>
            <th className="text-left py-3 px-4">Status</th>
            <th className="text-left py-3 px-4">Payout</th>
          </tr>
        </thead>
        <tbody>
          {userBets?.map((bet: any) => (
            <tr key={bet.id} className="border-b border-gray-700/50">
              <td className="py-3 px-4 text-gray-400">
                {new Date(bet.createdAt).toLocaleDateString()}
              </td>
              <td className="py-3 px-4 gold-text font-bold">{bet.number}</td>
              <td className="py-3 px-4">{bet.betType}</td>
              <td className="py-3 px-4 text-red-400">₹{bet.amount}</td>
              <td className="py-3 px-4">
                <Badge className={bet.isWin ? 'bg-green-500' : 'bg-red-500'}>
                  {bet.isWin ? 'Won' : 'Lost'}
                </Badge>
              </td>
              <td className="py-3 px-4 text-green-400">
                {bet.isWin ? `₹${bet.payout}` : '-'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!userBets?.length && (
        <div className="text-center py-8 text-gray-400">
          No bet history found for this user.
        </div>
      )}
    </div>
  );
}

// User Transaction History Component
function UserTransactionHistoryComponent({ userId, type }: { userId: string; type: string }) {
  const { data: userTransactions, isLoading } = useQuery({
    queryKey: [`/api/admin/users/${userId}/transactions/${type}`],
  });

  if (isLoading) {
    return <div className="text-white">Loading transaction history...</div>;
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
            <th className="text-left py-3 px-4">Description</th>
          </tr>
        </thead>
        <tbody>
          {userTransactions?.map((transaction: any) => (
            <tr key={transaction.id} className="border-b border-gray-700/50">
              <td className="py-3 px-4 text-gray-400">
                {new Date(transaction.createdAt).toLocaleDateString()}
              </td>
              <td className="py-3 px-4 text-green-400">₹{transaction.amount}</td>
              <td className="py-3 px-4">{transaction.method}</td>
              <td className="py-3 px-4">
                <Badge className={
                  transaction.status === 'completed' ? 'bg-green-500' :
                  transaction.status === 'pending' ? 'bg-yellow-500' :
                  'bg-red-500'
                }>
                  {transaction.status}
                </Badge>
              </td>
              <td className="py-3 px-4 text-gray-400">{transaction.description}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!userTransactions?.length && (
        <div className="text-center py-8 text-gray-400">
          No {type} history found for this user.
        </div>
      )}
    </div>
  );
}

export default function Admin() {
  const { toast } = useToast();
  const { user, isAuthenticated, isLoading } = useAuth();
  const queryClient = useQueryClient();
  const [winningNumber, setWinningNumber] = useState("");
  const [drawDate, setDrawDate] = useState("");
  const [drawTime, setDrawTime] = useState("");
  const [countdownSettings, setCountdownSettings] = useState({
    nextDrawTime: "",
    description: "Next draw countdown timer"
  });
  const [selectedUserId, setSelectedUserId] = useState("");
  const [balanceAmount, setBalanceAmount] = useState("");
  const [balanceType, setBalanceType] = useState("deposit");
  const [balanceDescription, setBalanceDescription] = useState("");
  const [selectedUserForHistory, setSelectedUserForHistory] = useState<string | null>(null);

  // Check if user is admin
  useEffect(() => {
    if (!isLoading && (!isAuthenticated || !user?.isAdmin)) {
      toast({
        title: "Access Denied",
        description: "Admin access required",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/";
      }, 1000);
      return;
    }
  }, [isAuthenticated, isLoading, user, toast]);

  // Fetch admin stats
  const { data: adminStats } = useQuery({
    queryKey: ["/api/admin/stats"],
    enabled: !!user?.isAdmin,
  });

  // Fetch current draw
  const { data: currentDraw } = useQuery({
    queryKey: ["/api/draws/current"],
    enabled: !!user?.isAdmin,
  });

  // Fetch previous draws
  const { data: previousDraws } = useQuery({
    queryKey: ["/api/admin/draws/previous"],
    enabled: !!user?.isAdmin,
  });

  // Fetch current countdown settings
  const { data: currentCountdownSettings } = useQuery({
    queryKey: ["/api/admin/settings/nextDrawTime"],
    enabled: !!user?.isAdmin,
  });

  // Fetch users for members section
  const { data: allUsers } = useQuery({
    queryKey: ["/api/admin/users"],
    enabled: !!user?.isAdmin,
  });

  // Fetch transactions for deposits/withdrawals
  const { data: allTransactions } = useQuery({
    queryKey: ["/api/admin/transactions"],
    enabled: !!user?.isAdmin,
  });

  // Set current countdown settings when data is loaded
  useEffect(() => {
    if (currentCountdownSettings) {
      setCountdownSettings({
        nextDrawTime: currentCountdownSettings.value,
        description: currentCountdownSettings.description || "Next draw countdown timer",
      });
    }
  }, [currentCountdownSettings]);

  // Set winning number mutation
  const setWinningNumberMutation = useMutation({
    mutationFn: async () => {
      if (!currentDraw?.id || !winningNumber) {
        throw new Error("Draw ID and winning number are required");
      }
      
      await apiRequest("POST", "/api/admin/draw/result", {
        drawId: currentDraw.id,
        winningNumber,
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Winning number set and results processed!",
      });
      setWinningNumber("");
      queryClient.invalidateQueries({ queryKey: ["/api/draws/current"] });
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

  // Create new draw mutation
  const createDrawMutation = useMutation({
    mutationFn: async () => {
      if (!drawDate || !drawTime) {
        throw new Error("Draw date and time are required");
      }
      
      await apiRequest("POST", "/api/admin/draws", {
        drawDate,
        drawTime: new Date(drawTime).toISOString(),
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "New draw created successfully!",
      });
      setDrawDate("");
      setDrawTime("");
      queryClient.invalidateQueries({ queryKey: ["/api/draws/current"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Update countdown settings mutation
  const updateCountdownMutation = useMutation({
    mutationFn: async () => {
      if (!countdownSettings.nextDrawTime) {
        throw new Error("Next draw time is required");
      }
      
      await apiRequest("POST", "/api/admin/settings", {
        key: "nextDrawTime",
        value: countdownSettings.nextDrawTime,
        description: countdownSettings.description,
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Countdown settings updated successfully!",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Update user balance mutation
  const updateBalanceMutation = useMutation({
    mutationFn: async () => {
      if (!selectedUserId || !balanceAmount || !balanceDescription) {
        throw new Error("User, amount, and description are required");
      }
      
      await apiRequest('POST', `/api/admin/users/${selectedUserId}/balance`, {
        amount: balanceType === 'deposit' ? balanceAmount : `-${balanceAmount}`,
        type: balanceType,
        description: balanceDescription
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "User balance updated successfully",
      });
      setSelectedUserId("");
      setBalanceAmount("");
      setBalanceDescription("");
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/transactions"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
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
      await apiRequest('POST', '/api/admin/transactions/status', {
        transactionId,
        status,
        userId,
        amount,
        type
      });
    },
    onSuccess: () => {
      toast({
        title: "✅ Transaction Updated Successfully",
        description: "Transaction status has been updated and balance adjusted accordingly.",
        className: "bg-green-900/90 border-green-500 text-white shadow-xl",
        style: {
          backgroundColor: 'rgb(22, 101, 52)',
          borderColor: 'rgb(34, 197, 94)',
          color: 'white'
        }
      });
      // Invalidate all relevant caches for real-time updates
      queryClient.invalidateQueries({ queryKey: ['/api/admin/transactions'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/users'] });
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      queryClient.invalidateQueries({ queryKey: ['/api/transactions'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats'] });
      
      // Force refetch user data for immediate balance updates
      queryClient.refetchQueries({ queryKey: ['/api/auth/user'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Update Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen admin-panel-bg flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white text-lg">Loading admin panel...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen admin-panel-bg relative overflow-hidden">
      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="mb-8 text-center">
          <h1 className="gold-text text-5xl font-black mb-3">MetaWin Admin</h1>
          <p className="text-slate-400 text-lg">Advanced Casino Management System</p>
        </div>
        
        <Tabs defaultValue="dashboard" className="w-full">
          <TabsList className="grid w-full grid-cols-5 bg-black/40 rounded-xl p-1 mb-8">
            <TabsTrigger value="dashboard" className="text-white data-[state=active]:bg-gold-500 data-[state=active]:text-black">
              <Target className="w-4 h-4 mr-2" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="draws" className="text-white data-[state=active]:bg-gold-500 data-[state=active]:text-black">
              <Calendar className="w-4 h-4 mr-2" />
              Draws
            </TabsTrigger>
            <TabsTrigger value="members" className="text-white data-[state=active]:bg-gold-500 data-[state=active]:text-black">
              <Users className="w-4 h-4 mr-2" />
              Members
            </TabsTrigger>
            <TabsTrigger value="deposits" className="text-white data-[state=active]:bg-gold-500 data-[state=active]:text-black">
              <TrendingUp className="w-4 h-4 mr-2" />
              Deposits
            </TabsTrigger>
            <TabsTrigger value="withdrawals" className="text-white data-[state=active]:bg-gold-500 data-[state=active]:text-black">
              <TrendingDown className="w-4 h-4 mr-2" />
              Withdrawals
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Admin Stats */}
              <div className="metawin-card p-6 animate-slide-up">
                <div className="mb-6">
                  <h2 className="text-white text-2xl font-bold flex items-center">
                    <div className="w-8 h-8 casino-chip rounded-lg flex items-center justify-center mr-3">
                      <Target className="w-4 h-4 text-white" />
                    </div>
                    Today's Statistics
                  </h2>
                </div>
                
                {adminStats && (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="stats-card p-4 rounded-xl">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-white">{adminStats.totalBetsToday}</div>
                        <div className="text-sm text-slate-400">Total Bets</div>
                      </div>
                    </div>
                    <div className="stats-card p-4 rounded-xl">
                      <div className="text-center">
                        <div className="text-2xl font-bold gold-text">₹{adminStats.totalAmountToday}</div>
                        <div className="text-sm text-slate-400">Total Amount</div>
                      </div>
                    </div>
                    <div className="stats-card p-4 rounded-xl col-span-2">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-red-400">₹{adminStats.potentialPayout}</div>
                        <div className="text-sm text-slate-400">Potential Payout</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* System Settings */}
              <div className="metawin-card p-6 animate-slide-up">
                <div className="mb-6">
                  <h2 className="text-white text-2xl font-bold flex items-center">
                    <div className="w-8 h-8 casino-chip rounded-lg flex items-center justify-center mr-3">
                      <Clock className="w-4 h-4 text-white" />
                    </div>
                    System Settings
                  </h2>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="nextDrawTime" className="text-white text-sm font-medium mb-2 block">
                      Next Draw Time
                    </Label>
                    <Input
                      id="nextDrawTime"
                      type="datetime-local"
                      value={countdownSettings.nextDrawTime}
                      onChange={(e) => setCountdownSettings({...countdownSettings, nextDrawTime: e.target.value})}
                      className="bg-gray-800/80 border-gray-600 text-white placeholder-gray-400"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="description" className="text-white text-sm font-medium mb-2 block">
                      Description
                    </Label>
                    <Input
                      id="description"
                      value={countdownSettings.description}
                      onChange={(e) => setCountdownSettings({...countdownSettings, description: e.target.value})}
                      className="bg-gray-800/80 border-gray-600 text-white placeholder-gray-400"
                      placeholder="Next draw countdown timer"
                    />
                  </div>
                  
                  <Button
                    onClick={() => updateCountdownMutation.mutate()}
                    disabled={updateCountdownMutation.isPending}
                    className="w-full metawin-button-primary"
                  >
                    {updateCountdownMutation.isPending ? "Updating..." : "Update Settings"}
                  </Button>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="draws">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Current Draw Management */}
              <div className="metawin-card p-6 animate-slide-up">
            <div className="mb-6">
              <h2 className="text-white text-2xl font-bold flex items-center">
                <div className="w-8 h-8 casino-chip rounded-lg flex items-center justify-center mr-3">
                  <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                </div>
                Draw Management
              </h2>
            </div>

            {/* Current Draw Info */}
            {currentDraw && (
              <div className="bg-gray-800/60 border border-gray-600 p-4 rounded-xl mb-6">
                <h3 className="text-lg font-semibold text-white mb-3">Current Draw Status</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-300">Draw Date:</span>
                    <span className="ml-2 text-white font-semibold">{currentDraw.drawDate}</span>
                  </div>
                  <div>
                    <span className="text-gray-300">Status:</span>
                    <span className="ml-2 text-white">
                      {currentDraw.isCompleted ? (
                        <span className="text-green-400">✓ Completed</span>
                      ) : (
                        <span className="text-yellow-400">● Active</span>
                      )}
                    </span>
                  </div>
                  {currentDraw.winningNumber && (
                    <div className="col-span-2">
                      <span className="text-gray-300">Winning Number:</span>
                      <span className="ml-2 text-yellow-400 text-lg font-bold">
                        {currentDraw.winningNumber}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Set Winning Number */}
            <div className="space-y-4">
              <div>
                <Label className="text-white font-medium text-lg">Set Winning Number</Label>
                <input
                  type="text"
                  placeholder="Enter 3-digit number"
                  value={winningNumber}
                  onChange={(e) => setWinningNumber(e.target.value.replace(/\D/g, '').slice(0, 3))}
                  className="bg-gray-800/80 border border-gray-600 w-full h-14 text-center text-white font-mono text-2xl rounded-xl mt-2 placeholder-gray-400"
                  maxLength={3}
                />
                <p className="text-xs text-slate-400 mt-1">Must be between 000-999</p>
                <button
                  onClick={() => setWinningNumberMutation.mutate()}
                  disabled={!winningNumber || winningNumber.length !== 3 || setWinningNumberMutation.isPending}
                  className="w-full mt-4 h-12 metawin-button-primary rounded-xl font-bold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {setWinningNumberMutation.isPending ? (
                    <div className="flex items-center justify-center">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                      Processing...
                    </div>
                  ) : (
                    "Announce Winning Number"
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Draw Creation & Settings */}
          <div className="metawin-card p-6 animate-slide-up">
            <div className="mb-6">
              <h2 className="text-white text-2xl font-bold flex items-center">
                <div className="w-8 h-8 casino-chip rounded-lg flex items-center justify-center mr-3">
                  <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                  </svg>
                </div>
                Create Draw & Timer
              </h2>
            </div>

            {/* Create New Draw */}
            <div className="space-y-4 mb-8">
              <div>
                <Label className="text-white font-medium text-lg">Create New Draw</Label>
                <div className="grid grid-cols-2 gap-3 mt-3">
                  <div>
                    <Label className="text-slate-400 text-sm">Draw Date</Label>
                    <input
                      type="date"
                      value={drawDate}
                      onChange={(e) => setDrawDate(e.target.value)}
                      className="bg-gray-800/80 border border-gray-600 w-full h-12 text-white rounded-xl px-3"
                    />
                  </div>
                  <div>
                    <Label className="text-slate-400 text-sm">Draw Time</Label>
                    <input
                      type="datetime-local"
                      value={drawTime}
                      onChange={(e) => setDrawTime(e.target.value)}
                      className="bg-gray-800/80 border border-gray-600 w-full h-12 text-white rounded-xl px-3"
                    />
                  </div>
                </div>
                <button
                  onClick={() => createDrawMutation.mutate()}
                  disabled={!drawDate || !drawTime || createDrawMutation.isPending}
                  className="w-full mt-4 h-12 metawin-button-secondary rounded-xl font-bold disabled:opacity-50 disabled:cursor-not-allowed text-white"
                >
                  {createDrawMutation.isPending ? (
                    <div className="flex items-center justify-center">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                      Creating...
                    </div>
                  ) : (
                    "Create New Draw"
                  )}
                </button>
              </div>
            </div>

            {/* Countdown Timer Settings */}
            <div className="space-y-4">
              <div>
                <Label className="text-white font-medium text-lg">Countdown Timer Settings</Label>
                <div className="mt-3">
                  <Label className="text-slate-400 text-sm">Next Draw Time</Label>
                  <input
                    type="datetime-local"
                    value={countdownSettings.nextDrawTime}
                    onChange={(e) => setCountdownSettings({...countdownSettings, nextDrawTime: e.target.value})}
                    className="bg-gray-800/80 border border-gray-600 w-full h-12 text-white rounded-xl mt-1 px-3"
                  />
                </div>
                <div className="mt-3">
                  <Label className="text-slate-400 text-sm">Description</Label>
                  <textarea
                    value={countdownSettings.description}
                    onChange={(e) => setCountdownSettings({...countdownSettings, description: e.target.value})}
                    className="bg-gray-800/80 border border-gray-600 w-full h-20 text-white rounded-xl mt-1 resize-none px-3 py-2 placeholder-gray-400"
                    placeholder="Timer description..."
                  />
                </div>
                <button
                  onClick={() => updateCountdownMutation.mutate()}
                  disabled={!countdownSettings.nextDrawTime || updateCountdownMutation.isPending}
                  className="w-full mt-4 h-12 metawin-button-secondary rounded-xl font-bold disabled:opacity-50 disabled:cursor-not-allowed text-white"
                >
                  {updateCountdownMutation.isPending ? (
                    <div className="flex items-center justify-center">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                      Updating...
                    </div>
                  ) : (
                    "Update Timer Settings"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Previous Draws & Stats */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
          {/* Previous Draws */}
          <div className="metawin-card p-6 animate-slide-up">
            <div className="mb-6">
              <h2 className="text-white text-2xl font-bold flex items-center">
                <div className="w-8 h-8 casino-chip rounded-lg flex items-center justify-center mr-3">
                  <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M9 12a1 1 0 102 0V7a1 1 0 10-2 0v5zm0 4a1 1 0 102 0 1 1 0 00-2 0zm-7-1a8 8 0 1116 0 8 8 0 01-16 0z" clipRule="evenodd" />
                  </svg>
                </div>
                Previous Lucky Numbers
              </h2>
            </div>
            <div className="space-y-3">
              {previousDraws?.map((draw, index) => (
                <div key={draw.id} className="stats-card p-4 rounded-xl">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-slate-400 text-sm">Draw #{draw.id}</div>
                      <div className="text-white font-semibold">{draw.drawDate}</div>
                    </div>
                    <div className="text-right">
                      <div className="gold-text font-bold text-xl">
                        {draw.winningNumber || 'Pending'}
                      </div>
                      <div className="text-slate-400 text-sm">
                        {draw.isCompleted ? 'Completed' : 'Active'}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              {(!previousDraws || previousDraws.length === 0) && (
                <div className="text-center py-8 text-slate-400">
                  No previous draws found
                </div>
              )}
            </div>
          </div>

          {/* Admin Stats */}
          <div className="metawin-card p-6 animate-slide-up">
            <div className="mb-6">
              <h2 className="text-white text-2xl font-bold flex items-center">
                <div className="w-8 h-8 casino-chip rounded-lg flex items-center justify-center mr-3">
                  <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
                  </svg>
                </div>
                Today's Statistics
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-4">
              <div className="stats-card p-4 rounded-xl">
                <div className="text-slate-400 text-sm">Total Bets Today</div>
                <div className="text-white font-bold text-3xl">
                  {adminStats?.totalBetsToday || 0}
                </div>
              </div>
              <div className="stats-card p-4 rounded-xl">
                <div className="text-slate-400 text-sm">Total Amount Today</div>
                <div className="text-green-400 font-bold text-3xl">
                  ₹{adminStats?.totalAmountToday || "0.00"}
                </div>
              </div>
              <div className="stats-card p-4 rounded-xl">
                <div className="text-slate-400 text-sm">Potential Payout</div>
                <div className="text-red-400 font-bold text-3xl">
                  ₹{adminStats?.potentialPayout || "0.00"}
                </div>
              </div>
            </div>
          </div>
            </div>
          </TabsContent>

          <TabsContent value="members">
            <div className="metawin-card p-6">
              <div className="mb-6">
                <h2 className="text-white text-2xl font-bold flex items-center">
                  <div className="w-8 h-8 casino-chip rounded-lg flex items-center justify-center mr-3">
                    <Users className="w-4 h-4 text-white" />
                  </div>
                  Members Management
                </h2>
              </div>
              
              {/* Balance Update Form */}
              <div className="mb-6 bg-black/30 p-4 rounded-xl">
                <h3 className="text-white font-semibold mb-4">Update User Balance</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <Label className="text-white text-sm">Select User</Label>
                    <select 
                      value={selectedUserId} 
                      onChange={(e) => setSelectedUserId(e.target.value)}
                      className="w-full p-2 rounded-lg bg-black/40 text-white border border-gray-600"
                    >
                      <option value="">Select user...</option>
                      {allUsers?.map(user => (
                        <option key={user.id} value={user.id}>
                          {user.email} - ₹{user.balance || '0.00'}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label className="text-white text-sm">Type</Label>
                    <select 
                      value={balanceType} 
                      onChange={(e) => setBalanceType(e.target.value)}
                      className="w-full p-2 rounded-lg bg-black/40 text-white border border-gray-600"
                    >
                      <option value="deposit">Deposit</option>
                      <option value="withdrawal">Withdrawal</option>
                    </select>
                  </div>
                  <div>
                    <Label className="text-white text-sm">Amount</Label>
                    <Input
                      type="number"
                      value={balanceAmount}
                      onChange={(e) => setBalanceAmount(e.target.value)}
                      placeholder="Enter amount"
                      className="input-modern"
                    />
                  </div>
                  <div>
                    <Label className="text-white text-sm">Description</Label>
                    <Input
                      value={balanceDescription}
                      onChange={(e) => setBalanceDescription(e.target.value)}
                      placeholder="Reason for adjustment"
                      className="input-modern"
                    />
                  </div>
                </div>
                <Button
                  onClick={() => updateBalanceMutation.mutate()}
                  disabled={updateBalanceMutation.isPending}
                  className="mt-4 metawin-button-primary"
                >
                  {updateBalanceMutation.isPending ? "Updating..." : "Update Balance"}
                </Button>
              </div>

              {/* Users Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-white">
                  <thead>
                    <tr className="border-b border-gray-600">
                      <th className="text-left py-3 px-4">Email</th>
                      <th className="text-left py-3 px-4">Balance</th>
                      <th className="text-left py-3 px-4">Admin</th>
                      <th className="text-left py-3 px-4">Joined</th>
                      <th className="text-left py-3 px-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allUsers?.map(user => (
                      <tr key={user.id} className="border-b border-gray-700/50">
                        <td className="py-3 px-4">{user.email}</td>
                        <td className="py-3 px-4 text-green-400">₹{user.balance || '0.00'}</td>
                        <td className="py-3 px-4">
                          {user.isAdmin ? (
                            <Badge className="bg-gold-500 text-black">Admin</Badge>
                          ) : (
                            <Badge variant="outline">User</Badge>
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
                              onClick={() => setSelectedUserForHistory(user.id)}
                              className="border-gold-500 text-gold-500 hover:bg-gold-500 hover:text-black"
                            >
                              View History
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* User History Modal */}
              {selectedUserForHistory && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
                  <div className="metawin-card p-6 max-w-4xl w-full max-h-[80vh] overflow-y-auto">
                    <div className="flex justify-between items-center mb-6">
                      <h3 className="text-white text-xl font-bold">
                        User History - {allUsers?.find(u => u.id === selectedUserForHistory)?.email}
                      </h3>
                      <Button
                        variant="ghost"
                        onClick={() => setSelectedUserForHistory(null)}
                        className="text-white hover:bg-red-500"
                      >
                        ✕
                      </Button>
                    </div>

                    <Tabs defaultValue="bets" className="w-full">
                      <TabsList className="grid w-full grid-cols-3 bg-black/40 rounded-xl p-1 mb-6">
                        <TabsTrigger value="bets" className="text-white data-[state=active]:bg-gold-500 data-[state=active]:text-black">
                          Bet History
                        </TabsTrigger>
                        <TabsTrigger value="deposits" className="text-white data-[state=active]:bg-gold-500 data-[state=active]:text-black">
                          Deposits
                        </TabsTrigger>
                        <TabsTrigger value="withdrawals" className="text-white data-[state=active]:bg-gold-500 data-[state=active]:text-black">
                          Withdrawals
                        </TabsTrigger>
                      </TabsList>

                      <TabsContent value="bets">
                        <UserBetHistoryComponent userId={selectedUserForHistory} />
                      </TabsContent>

                      <TabsContent value="deposits">
                        <UserTransactionHistoryComponent userId={selectedUserForHistory} type="deposit" />
                      </TabsContent>

                      <TabsContent value="withdrawals">
                        <UserTransactionHistoryComponent userId={selectedUserForHistory} type="withdrawal" />
                      </TabsContent>
                    </Tabs>
                  </div>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="deposits">
            <div className="metawin-card p-6">
              <div className="mb-6">
                <h2 className="text-white text-2xl font-bold flex items-center">
                  <div className="w-8 h-8 casino-chip rounded-lg flex items-center justify-center mr-3">
                    <TrendingUp className="w-4 h-4 text-white" />
                  </div>
                  Deposit Management
                </h2>
              </div>
              
              <div className="overflow-x-auto">
                <table className="w-full text-white">
                  <thead>
                    <tr className="border-b border-gray-600">
                      <th className="text-left py-3 px-4">User</th>
                      <th className="text-left py-3 px-4">Amount</th>
                      <th className="text-left py-3 px-4">Method</th>
                      <th className="text-left py-3 px-4">Status</th>
                      <th className="text-left py-3 px-4">Date</th>
                      <th className="text-left py-3 px-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allTransactions?.filter(t => t.type === 'deposit').map(transaction => (
                      <tr key={transaction.id} className="border-b border-gray-700/50">
                        <td className="py-3 px-4">{transaction.userEmail}</td>
                        <td className="py-3 px-4 text-green-400">₹{transaction.amount}</td>
                        <td className="py-3 px-4">{transaction.method}</td>
                        <td className="py-3 px-4">
                          <Badge className={
                            transaction.status === 'completed' ? 'bg-green-500' :
                            transaction.status === 'pending' ? 'bg-yellow-500' :
                            'bg-red-500'
                          }>
                            {transaction.status}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-gray-400">
                          {new Date(transaction.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4">
                          {transaction.status === 'pending' && (
                            <div className="flex gap-2">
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
                          {transaction.status !== 'pending' && (
                            <span className="text-gray-500 text-sm">
                              {transaction.status === 'completed' ? 'Approved' : 'Rejected'}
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

          <TabsContent value="withdrawals">
            <div className="metawin-card p-6">
              <div className="mb-6">
                <h2 className="text-white text-2xl font-bold flex items-center">
                  <div className="w-8 h-8 casino-chip rounded-lg flex items-center justify-center mr-3">
                    <TrendingDown className="w-4 h-4 text-white" />
                  </div>
                  Withdrawal Management
                </h2>
              </div>
              
              <div className="overflow-x-auto">
                <table className="w-full text-white">
                  <thead>
                    <tr className="border-b border-gray-600">
                      <th className="text-left py-3 px-4">User</th>
                      <th className="text-left py-3 px-4">Amount</th>
                      <th className="text-left py-3 px-4">Method</th>
                      <th className="text-left py-3 px-4">Status</th>
                      <th className="text-left py-3 px-4">Date</th>
                      <th className="text-left py-3 px-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allTransactions?.filter(t => t.type === 'withdrawal').map(transaction => (
                      <tr key={transaction.id} className="border-b border-gray-700/50">
                        <td className="py-3 px-4">{transaction.userEmail}</td>
                        <td className="py-3 px-4 text-red-400">₹{transaction.amount}</td>
                        <td className="py-3 px-4">{transaction.method}</td>
                        <td className="py-3 px-4">
                          <Badge className={
                            transaction.status === 'completed' ? 'bg-green-500' :
                            transaction.status === 'pending' ? 'bg-yellow-500' :
                            'bg-red-500'
                          }>
                            {transaction.status}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-gray-400">
                          {new Date(transaction.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4">
                          {transaction.status === 'pending' && (
                            <div className="flex gap-2">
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
                          {transaction.status !== 'pending' && (
                            <span className="text-gray-500 text-sm">
                              {transaction.status === 'completed' ? 'Approved' : 'Rejected'}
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
        </Tabs>
      </div>
    </div>
  );
}