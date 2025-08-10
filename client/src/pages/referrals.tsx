import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Copy, Share2, Users, Wallet, Gift } from "lucide-react";
import Navigation from "@/components/navigation";

export default function Referrals() {
  const [referralCodeInput, setReferralCodeInput] = useState("");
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

  // Generate referral code mutation
  const generateCodeMutation = useMutation({
    mutationFn: () => apiRequest('/api/referrals/generate-code', 'POST', {}),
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
      apiRequest('/api/referrals/apply-code', 'POST', { referralCode }),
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

  const copyReferralCode = () => {
    if (referralStats?.referralCode) {
      navigator.clipboard.writeText(referralStats.referralCode);
      toast({
        title: "Copied!",
        description: "Referral code copied to clipboard",
      });
    }
  };

  const shareReferralCode = () => {
    if (referralStats?.referralCode) {
      const message = `Join LuckyLottery365 with my referral code: ${referralStats.referralCode} and start winning daily lottery draws!`;
      if (navigator.share) {
        navigator.share({ text: message });
      } else {
        navigator.clipboard.writeText(message);
        toast({
          title: "Copied!",
          description: "Referral message copied to clipboard",
        });
      }
    }
  };

  if (statsLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-violet-900 to-purple-900">
        <Navigation />
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-white">Loading...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-violet-900 to-purple-900">
      <Navigation />
      
      <div className="container max-w-6xl mx-auto p-6 space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-white drop-shadow-lg">Refer & Earn</h1>
          <p className="text-purple-200">Invite friends and earn 5% commission on their bets</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Referral Stats */}
          <Card className="bg-white/10 border-white/20 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-white">Total Referrals</CardTitle>
              <Users className="h-4 w-4 text-purple-200" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-300">
                {referralStats?.totalReferrals || 0}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/10 border-white/20 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-white">Total Commission</CardTitle>
              <Wallet className="h-4 w-4 text-purple-200" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-300">
                ₹{referralStats?.totalCommission || "0.00"}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/10 border-white/20 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-white">Pending Commission</CardTitle>
              <Gift className="h-4 w-4 text-purple-200" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-300">
                ₹{referralStats?.pendingCommission || "0.00"}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Your Referral Code */}
          <Card className="bg-white/10 border-white/20 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-white">Your Referral Code</CardTitle>
              <CardDescription className="text-purple-200">
                Share this code with friends to earn 5% commission on their bets
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {referralStats?.referralCode ? (
                <div className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <code className="bg-white/20 px-3 py-2 rounded text-lg font-mono flex-1 text-center text-white">
                      {referralStats.referralCode}
                    </code>
                    <Button onClick={copyReferralCode} size="sm" variant="outline" className="border-white/20 text-white hover:bg-white/10">
                      <Copy className="h-4 w-4" />
                    </Button>
                    <Button onClick={shareReferralCode} size="sm" variant="outline" className="border-white/20 text-white hover:bg-white/10">
                      <Share2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="text-sm text-purple-200">
                    Earn ₹5 for every ₹100 your friends bet!
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-purple-200">You don't have a referral code yet.</p>
                  <Button 
                    onClick={() => generateCodeMutation.mutate()}
                    disabled={generateCodeMutation.isPending}
                    className="bg-green-600 hover:bg-green-700 text-white"
                  >
                    {generateCodeMutation.isPending ? "Generating..." : "Generate Referral Code"}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Apply Referral Code */}
          <Card className="bg-white/10 border-white/20 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-white">Have a Referral Code?</CardTitle>
              <CardDescription className="text-purple-200">
                Enter a friend's referral code to link your account
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex space-x-2">
                <Input
                  placeholder="Enter referral code"
                  value={referralCodeInput}
                  onChange={(e) => setReferralCodeInput(e.target.value)}
                  className="flex-1 bg-white/10 border-white/20 text-white placeholder:text-purple-300"
                />
                <Button 
                  onClick={() => applyCodeMutation.mutate(referralCodeInput)}
                  disabled={applyCodeMutation.isPending || !referralCodeInput}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {applyCodeMutation.isPending ? "Applying..." : "Apply"}
                </Button>
              </div>
              <p className="text-xs text-purple-300">
                Note: You can only apply a referral code once.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Commission History */}
        <Card className="bg-white/10 border-white/20 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-white">Commission History</CardTitle>
            <CardDescription className="text-purple-200">Track your referral earnings</CardDescription>
          </CardHeader>
          <CardContent>
            {commissionsLoading ? (
              <p className="text-white">Loading commissions...</p>
            ) : !commissions || !Array.isArray(commissions) || commissions.length === 0 ? (
              <p className="text-purple-200 text-center py-8">
                No commissions yet. Start referring friends to earn!
              </p>
            ) : (
              <div className="space-y-4">
                {commissions.map((commission: any) => (
                  <div key={commission.id} className="flex justify-between items-center p-3 border border-white/20 rounded bg-white/5">
                    <div>
                      <p className="font-medium text-white">₹{commission.commissionAmount}</p>
                      <p className="text-sm text-purple-200">
                        From bet of ₹{commission.betAmount} • {commission.commissionRate * 100}% rate
                      </p>
                      <p className="text-xs text-purple-300">
                        {new Date(commission.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <Badge variant={commission.status === 'paid' ? 'default' : 'secondary'}>
                      {commission.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}