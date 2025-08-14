import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Copy, Share2, Users, Wallet, Gift, Download } from "lucide-react";
import Navigation from "@/components/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

export default function Referrals() {
  const [referralCodeInput, setReferralCodeInput] = useState("");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawDialogOpen, setWithdrawDialogOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch user referral stats
  const { data: referralStats, isLoading: statsLoading } = useQuery({
    queryKey: ['/api/referrals/stats'],
  });

  // Fetch referral commissions history
  const { data: commissions, isLoading: commissionsLoading } = useQuery({
    queryKey: ['/api/referrals/commissions'],
  });

  // Fetch detailed referral overview
  const { data: referralOverview, isLoading: overviewLoading } = useQuery({
    queryKey: ['/api/referrals/overview'],
  });

  // Generate referral code mutation
  const generateCodeMutation = useMutation({
    mutationFn: () => apiRequest('POST', '/api/referrals/generate-code', {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/referrals/stats'] });
      toast({
        title: "Success",
        description: "Referral code generated successfully!",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to generate referral code",
        variant: "destructive",
      });
    },
  });

  // Apply referral code mutation
  const applyCodeMutation = useMutation({
    mutationFn: (referralCode: string) => 
      apiRequest('POST', '/api/referrals/apply-code', { referralCode }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/referrals/stats'] });
      setReferralCodeInput("");
      toast({
        title: "Success",
        description: "Referral code applied successfully!",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to apply referral code",
        variant: "destructive",
      });
    },
  });

  // Commission withdrawal mutation
  const withdrawMutation = useMutation({
    mutationFn: (amount: number) => 
      apiRequest('POST', '/api/referrals/withdraw', { amount }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/referrals/stats'] });
      setWithdrawAmount("");
      setWithdrawDialogOpen(false);
      toast({
        title: "Success",
        description: "Withdrawal request submitted successfully!",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to process withdrawal",
        variant: "destructive",
      });
    },
  });

  const copyReferralCode = () => {
    if (referralStats && typeof referralStats === 'object' && 'referralCode' in referralStats && referralStats.referralCode) {
      const referralLink = `${window.location.origin}/?ref=${referralStats.referralCode}`;
      navigator.clipboard.writeText(referralLink);
      toast({
        title: "Copied!",
        description: "Referral link copied to clipboard",
      });
    }
  };

  const shareReferralCode = () => {
    if (referralStats && typeof referralStats === 'object' && 'referralCode' in referralStats && referralStats.referralCode) {
      const referralLink = `${window.location.origin}/?ref=${referralStats.referralCode}`;
      const message = `🎰 Join LuckyLottery365 and start winning daily lottery draws!\n\nUse my referral link: ${referralLink}\n\nGet started with premium lottery gaming!`;
      if (navigator.share) {
        navigator.share({ 
          title: "Join LuckyLottery365", 
          text: message 
        });
      } else {
        navigator.clipboard.writeText(message);
        toast({
          title: "Copied!",
          description: "Referral message with link copied to clipboard",
        });
      }
    }
  };

  if (statsLoading || overviewLoading) {
    return (
      <div className="min-h-screen luckylottery-bg">
        <Navigation />
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-white">Loading...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen luckylottery-bg">
      <Navigation />
      
      <div className="container max-w-6xl mx-auto p-6 space-y-8">
        <div className="text-center space-y-4">
          <div>
            <h1 className="text-3xl font-bold text-white drop-shadow-lg">Refer & Earn</h1>
            <p className="text-slate-300">Invite friends and earn 20% commission on their betting losses</p>
          </div>
          
          {/* How it Works */}
          <div className="bg-blue-900/20 border border-blue-600/30 rounded-lg p-4 max-w-2xl mx-auto">
            <h3 className="text-white font-semibold mb-2">💡 How It Works</h3>
            <div className="text-sm text-slate-300 space-y-1">
              <p>• New users join with ₹0 balance (no welcome bonus)</p>
              <p>• You earn 20% commission when your referrals lose bets</p>
              <p>• Commission goes to your separate referral wallet</p>
              <p>• Example: If your referral loses ₹100, you earn ₹20</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Referral Stats */}
          <div className="luckylottery-card p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium text-white">Total Referrals</h3>
              <Users className="h-5 w-5 text-yellow-400" />
            </div>
            <div className="text-3xl font-bold gold-text">
              {(referralStats && typeof referralStats === 'object' && 'totalReferrals' in referralStats) ? referralStats.totalReferrals : 0}
            </div>
          </div>

          <div className="luckylottery-card p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium text-white">Total Commission</h3>
              <div className="flex items-center space-x-2">
                <Wallet className="h-5 w-5 text-yellow-400" />
                {(referralStats && typeof referralStats === 'object' && 'totalCommission' in referralStats && parseFloat(referralStats.totalCommission) > 0) && (
                  <Dialog open={withdrawDialogOpen} onOpenChange={setWithdrawDialogOpen}>
                    <DialogTrigger asChild>
                      <Button size="sm" variant="outline" className="text-xs border-green-400 text-green-400 hover:bg-green-400/10">
                        <Download className="h-3 w-3 mr-1" />
                        Withdraw
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-md bg-gray-900 border-gray-700">
                      <DialogHeader>
                        <DialogTitle className="text-white">Withdraw Commission</DialogTitle>
                        <DialogDescription className="text-slate-300">
                          Withdraw your commission earnings to your account.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="amount" className="text-white">Amount (₹)</Label>
                          <Input
                            id="amount"
                            type="number"
                            placeholder="Enter amount"
                            value={withdrawAmount}
                            onChange={(e) => setWithdrawAmount(e.target.value)}
                            className="bg-gray-800 border-gray-600 text-white"
                            max={referralStats?.totalCommission || "0"}
                          />
                          <p className="text-xs text-slate-400 mt-1">
                            Available: ₹{referralStats?.totalCommission || "0.00"}
                          </p>
                        </div>
                      </div>
                      <DialogFooter>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setWithdrawDialogOpen(false)}
                          className="border-gray-600 text-gray-300"
                        >
                          Cancel
                        </Button>
                        <Button
                          type="button"
                          onClick={() => withdrawMutation.mutate(parseFloat(withdrawAmount))}
                          disabled={withdrawMutation.isPending || !withdrawAmount || parseFloat(withdrawAmount) <= 0}
                          className="bg-green-600 hover:bg-green-700 text-white"
                        >
                          {withdrawMutation.isPending ? "Processing..." : "Withdraw"}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                )}
              </div>
            </div>
            <div className="text-3xl font-bold text-green-400">
              ₹{(referralStats && typeof referralStats === 'object' && 'totalCommission' in referralStats) ? referralStats.totalCommission : "0.00"}
            </div>
          </div>

          <div className="luckylottery-card p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium text-white">Pending Commission</h3>
              <Gift className="h-5 w-5 text-yellow-400" />
            </div>
            <div className="text-3xl font-bold text-orange-400">
              ₹{(referralStats && typeof referralStats === 'object' && 'pendingCommission' in referralStats) ? referralStats.pendingCommission : "0.00"}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Your Referral Code */}
          <div className="luckylottery-card p-6">
            <div className="mb-4">
              <h3 className="text-xl font-bold text-white mb-2">Your Referral Code</h3>
              <p className="text-slate-300 text-sm">
                Share this code with friends to earn 20% commission on their deposits
              </p>
            </div>
            <div className="space-y-4">
              {(referralStats && typeof referralStats === 'object' && 'referralCode' in referralStats && referralStats.referralCode) ? (
                <div className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <div 
                      onClick={copyReferralCode}
                      className="bg-yellow-500/20 border border-yellow-500/50 px-4 py-3 rounded-lg text-xl font-mono flex-1 text-center cursor-pointer hover:bg-yellow-500/30 transition-all duration-200 hover:scale-105"
                      title="Click to copy"
                    >
                      <span className="text-yellow-400 font-bold">{(referralStats && typeof referralStats === 'object' && 'referralCode' in referralStats) ? referralStats.referralCode : 'N/A'}</span>
                    </div>
                    <button 
                      onClick={copyReferralCode} 
                      className="luckylottery-button-secondary p-3 rounded-lg hover:scale-105 transition-all duration-200"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                    <button 
                      onClick={shareReferralCode} 
                      className="luckylottery-button-secondary p-3 rounded-lg hover:scale-105 transition-all duration-200"
                    >
                      <Share2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="bg-green-500/20 border border-green-500/50 p-3 rounded-lg text-center">
                    <p className="text-green-400 text-sm font-semibold">
                      💰 Earn 20% commission on every deposit your friends make!
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4 text-center">
                  <p className="text-slate-300">You don't have a referral code yet.</p>
                  <button 
                    onClick={() => generateCodeMutation.mutate()}
                    disabled={generateCodeMutation.isPending}
                    className="luckylottery-button-primary px-6 py-3 rounded-lg font-bold transition-all duration-300 hover:scale-105"
                  >
                    {generateCodeMutation.isPending ? "Generating..." : "Generate Referral Code"}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Apply Referral Code */}
          <div className="luckylottery-card p-6">
            <div className="mb-4">
              <h3 className="text-xl font-bold text-white mb-2">Have a Referral Code?</h3>
              <p className="text-slate-300 text-sm">
                Enter a friend's referral code to link your account
              </p>
            </div>
            <div className="space-y-4">
              <div className="flex space-x-2">
                <input
                  type="text"
                  placeholder="Enter referral code"
                  value={referralCodeInput}
                  onChange={(e) => setReferralCodeInput(e.target.value)}
                  className="luckylottery-input flex-1 px-4 py-3 rounded-lg text-center font-mono text-lg"
                />
                <button 
                  onClick={() => applyCodeMutation.mutate(referralCodeInput)}
                  disabled={applyCodeMutation.isPending || !referralCodeInput}
                  className="luckylottery-button-primary px-6 py-3 rounded-lg font-bold disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 hover:scale-105"
                >
                  {applyCodeMutation.isPending ? "Applying..." : "Apply"}
                </button>
              </div>
              <p className="text-xs text-slate-400 text-center">
                Note: You can only apply a referral code once.
              </p>
            </div>
          </div>
        </div>

        {/* Detailed Referral Overview */}
        {(referralOverview && Array.isArray(referralOverview) && referralOverview.length > 0) && (
          <div className="luckylottery-card p-6">
            <div className="mb-6">
              <h3 className="text-xl font-bold text-white mb-2">Your Referrals</h3>
              <p className="text-slate-300 text-sm">Track your referred users and earn 20% commission on their losses</p>
            </div>
            <div className="space-y-4">
              {(Array.isArray(referralOverview) ? referralOverview : [])
                .sort((a: any, b: any) => parseFloat(b.losses?.total || b.deposits?.total || 0) - parseFloat(a.losses?.total || a.deposits?.total || 0))
                .map((referralData: any, index: number) => (
                  <div key={index} className="bg-black/30 border border-gray-700 rounded-lg p-4">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      
                      {/* Left side - User Info */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="text-white font-semibold">
                              {referralData.referredUser.fullName}
                            </div>
                            <div className="text-slate-400 text-sm">
                              @{referralData.referredUser.username}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-yellow-400 text-sm font-medium">
                              Your Referral
                            </div>
                          </div>
                        </div>
                        
                        <div className="text-slate-400 text-xs">
                          Joined: {new Date(referralData.referredUser.joinDate).toLocaleDateString()}
                        </div>
                      </div>

                      {/* Right side - Financial Info */}
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="bg-red-900/20 border border-red-600/30 rounded p-3">
                            <div className="text-red-400 font-bold text-lg">
                              ₹{referralData.losses?.total || referralData.deposits?.total || "0.00"}
                            </div>
                            <div className="text-slate-400 text-xs">
                              {referralData.losses ? `Total Losses (${referralData.losses.count})` : `Total Deposits (${referralData.deposits?.count || 0})`}
                            </div>
                          </div>
                          <div className="bg-yellow-900/20 border border-yellow-600/30 rounded p-3">
                            <div className="text-yellow-400 font-bold text-lg">
                              ₹{referralData.commissions.total}
                            </div>
                            <div className="text-slate-400 text-xs">
                              Your Commission ({referralData.commissions.count})
                            </div>
                          </div>
                        </div>

                        {/* Commission Status */}
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400 text-sm">Status:</span>
                          {parseFloat(referralData.losses?.total || referralData.deposits?.total || "0") > 0 ? (
                            parseFloat(referralData.commissions.total) > 0 ? (
                              <div className="px-2 py-1 rounded text-xs bg-green-600 text-white">Commission Earned</div>
                            ) : (
                              <div className="px-2 py-1 rounded text-xs bg-orange-600 text-white">⚠️ No Losses Yet</div>
                            )
                          ) : (
                            <div className="px-2 py-1 rounded text-xs bg-gray-600 text-white">No Activity Yet</div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Detailed Transaction History */}
                    {(referralData.losses?.transactions?.length > 0 || referralData.deposits?.transactions?.length > 0) && (
                      <div className="mt-4 pt-4 border-t border-gray-600">
                        <div className="text-white text-sm font-medium mb-2">
                          {referralData.losses ? "Recent Losses:" : "Recent Deposits:"}
                        </div>
                        <div className="space-y-2">
                          {(referralData.losses?.transactions || referralData.deposits?.transactions || []).slice(0, 3).map((transaction: any, txIndex: number) => (
                            <div key={txIndex} className="flex items-center justify-between text-xs">
                              <span className="text-slate-400">
                                {new Date(transaction.createdAt).toLocaleDateString()}
                              </span>
                              <span className={`font-medium ${
                                referralData.losses ? 'text-red-400' : 
                                (transaction.status === 'completed' ? 'text-green-400' : 'text-yellow-400')
                              }`}>
                                ₹{transaction.amount} {referralData.losses ? `(${transaction.betType})` : `(${transaction.status})`}
                              </span>
                            </div>
                          ))}
                          {(referralData.losses?.transactions?.length || referralData.deposits?.transactions?.length || 0) > 3 && (
                            <div className="text-slate-500 text-xs">
                              +{(referralData.losses?.transactions?.length || referralData.deposits?.transactions?.length || 0) - 3} more {referralData.losses ? 'losses' : 'deposits'}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
              ))}
            </div>
          </div>
        )}

        {/* Commission History */}
        <div className="luckylottery-card p-6">
          <div className="mb-6">
            <h3 className="text-xl font-bold text-white mb-2">Commission History</h3>
            <p className="text-slate-300 text-sm">Track your referral earnings</p>
          </div>
          <div>
            {commissionsLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="w-6 h-6 border-2 border-yellow-400 border-t-transparent rounded-full animate-spin mr-3"></div>
                <span className="text-white">Loading commissions...</span>
              </div>
            ) : !commissions || !Array.isArray(commissions) || commissions.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">🎯</div>
                <p className="text-slate-400 text-lg">
                  No commissions yet. Start referring friends to earn!
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {commissions.map((transaction: any) => (
                  <div key={`${transaction.type}-${transaction.id}`} className="luckylottery-glass p-4 rounded-lg border border-yellow-500/20">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-3">
                        <div className={`rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold ${
                          transaction.type === 'withdrawal' 
                            ? 'bg-red-500 text-white' 
                            : 'bg-yellow-500 text-black'
                        }`}>
                          {transaction.type === 'withdrawal' ? '↓' : '₹'}
                        </div>
                        <div>
                          <p className={`font-bold text-lg ${
                            transaction.type === 'withdrawal' 
                              ? 'text-red-400' 
                              : 'text-green-400'
                          }`}>
                            {transaction.type === 'withdrawal' ? '-' : '+'}₹{transaction.commissionAmount}
                          </p>
                          <p className="text-sm text-slate-300">
                            {transaction.type === 'withdrawal' 
                              ? `Commission Withdrawal ${transaction.description ? `• ${transaction.description}` : ''}`
                              : `From bet of ₹${transaction.betAmount || '0'} • ${(transaction.commissionRate || 0) * 100}% rate`
                            }
                          </p>
                          <p className="text-xs text-slate-400">
                            {new Date(transaction.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className={`px-3 py-1 rounded-full text-xs font-bold ${
                        transaction.status === 'completed' 
                          ? 'bg-green-500/20 text-green-400 border border-green-500/50' 
                          : transaction.status === 'pending'
                          ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/50'
                          : 'bg-red-500/20 text-red-400 border border-red-500/50'
                      }`}>
                        {transaction.status}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}