import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Copy, Share2, Users, Wallet, Gift } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

export default function ReferralsPage() {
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
    if (referralStats && 'referralCode' in referralStats && referralStats.referralCode) {
      navigator.clipboard.writeText(referralStats.referralCode);
      toast({
        title: "Copied!",
        description: "Referral code copied to clipboard",
      });
    }
  };

  const shareReferralCode = () => {
    if (referralStats && 'referralCode' in referralStats && referralStats.referralCode) {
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
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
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
            <div className="text-2xl font-bold text-blue-300">{referralStats && 'totalReferrals' in referralStats ? referralStats.totalReferrals : 0}</div>
          </CardContent>
        </Card>

        <Card className="bg-white/10 border-white/20 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-white">Total Commission</CardTitle>
            <Wallet className="h-4 w-4 text-purple-200" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-300">₹{referralStats && 'totalCommission' in referralStats ? referralStats.totalCommission : "0.00"}</div>
          </CardContent>
        </Card>

        <Card className="bg-white/10 border-white/20 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-white">Pending Commission</CardTitle>
            <Gift className="h-4 w-4 text-purple-200" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-300">₹{referralStats && 'pendingCommission' in referralStats ? referralStats.pendingCommission : "0.00"}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Your Referral Code */}
        <Card>
          <CardHeader>
            <CardTitle>Your Referral Code</CardTitle>
            <CardDescription>
              Share this code with friends to earn 5% commission on their bets
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {referralStats && 'referralCode' in referralStats && referralStats.referralCode ? (
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <code className="bg-gray-100 px-3 py-2 rounded text-lg font-mono flex-1 text-center">
                    {referralStats.referralCode}
                  </code>
                  <Button onClick={copyReferralCode} size="sm" variant="outline">
                    <Copy className="h-4 w-4" />
                  </Button>
                  <Button onClick={shareReferralCode} size="sm" variant="outline">
                    <Share2 className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-sm text-gray-500">
                  Earn ₹5 for every ₹100 your friends bet!
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-gray-500">You don't have a referral code yet.</p>
                <Button 
                  onClick={() => generateCodeMutation.mutate()}
                  disabled={generateCodeMutation.isPending}
                  className="w-full"
                >
                  {generateCodeMutation.isPending ? "Generating..." : "Generate Referral Code"}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Apply Referral Code */}
        <Card>
          <CardHeader>
            <CardTitle>Have a Referral Code?</CardTitle>
            <CardDescription>
              Enter a friend's referral code to connect with your referrer
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="referralCode">Referral Code</Label>
              <Input
                id="referralCode"
                placeholder="Enter referral code"
                value={referralCodeInput}
                onChange={(e) => setReferralCodeInput(e.target.value)}
              />
            </div>
            <Button 
              onClick={() => applyCodeMutation.mutate(referralCodeInput)}
              disabled={!referralCodeInput || applyCodeMutation.isPending}
              className="w-full"
            >
              {applyCodeMutation.isPending ? "Applying..." : "Apply Code"}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Commission History */}
      <Card>
        <CardHeader>
          <CardTitle>Commission History</CardTitle>
          <CardDescription>Track your referral earnings</CardDescription>
        </CardHeader>
        <CardContent>
          {commissionsLoading ? (
            <p>Loading commissions...</p>
          ) : !commissions || !Array.isArray(commissions) || commissions.length === 0 ? (
            <p className="text-gray-500 text-center py-8">
              No commissions yet. Start referring friends to earn!
            </p>
          ) : (
            <div className="space-y-4">
              {commissions.map((commission: any) => (
                <div key={commission.id} className="flex justify-between items-center p-3 border rounded">
                  <div>
                    <p className="font-medium">₹{commission.commissionAmount}</p>
                    <p className="text-sm text-gray-500">
                      From bet of ₹{commission.betAmount} • {commission.commissionRate * 100}% rate
                    </p>
                    <p className="text-xs text-gray-400">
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
  );
}