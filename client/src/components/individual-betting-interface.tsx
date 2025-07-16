import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trash2, Plus } from "lucide-react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";

interface BetSlip {
  id: string;
  number: string;
  betType: "exact" | "box" | "digit";
  amount: string;
  potentialWin: number;
}

export default function IndividualBettingInterface() {
  const [betSlips, setBetSlips] = useState<BetSlip[]>([]);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: user } = useQuery({ queryKey: ["/api/auth/user"] });
  const { data: currentDraw } = useQuery({ queryKey: ["/api/current-draw"] });

  const betTypeInfo = {
    exact: { label: "Exact Match", multiplier: 500, description: "Exact number match (500x)" },
    box: { label: "Box Match", multiplier: 80, description: "Any order match (80x)" },
    digit: { label: "Last Digit", multiplier: 8, description: "Last digit match (8x)" }
  };

  // Generate sample numbers for now (show first 100 for performance)
  const generateNumbers = () => {
    const numbers = [];
    for (let i = 0; i <= 99; i++) {
      numbers.push(i.toString().padStart(3, '0'));
    }
    return numbers;
  };

  const addBetSlip = (number: string) => {
    const newSlip: BetSlip = {
      id: Math.random().toString(36).substr(2, 9),
      number,
      betType: "exact",
      amount: "",
      potentialWin: 0
    };
    setBetSlips([...betSlips, newSlip]);
  };

  const updateBetSlip = (id: string, field: keyof BetSlip, value: string | number) => {
    setBetSlips(betSlips.map(slip => {
      if (slip.id === id) {
        const updated = { ...slip, [field]: value };
        if (field === 'amount' || field === 'betType') {
          const amount = parseFloat(field === 'amount' ? value as string : updated.amount) || 0;
          const multiplier = betTypeInfo[field === 'betType' ? value as keyof typeof betTypeInfo : updated.betType].multiplier;
          updated.potentialWin = amount * multiplier;
        }
        return updated;
      }
      return slip;
    }));
  };

  const removeBetSlip = (id: string) => {
    setBetSlips(betSlips.filter(slip => slip.id !== id));
  };

  const placeBetsMutation = useMutation({
    mutationFn: async () => {
      const validSlips = betSlips.filter(slip => 
        slip.amount && parseFloat(slip.amount) > 0 && parseFloat(slip.amount) <= 2000
      );
      
      if (validSlips.length === 0) {
        throw new Error("No valid bets to place");
      }

      const promises = validSlips.map(slip =>
        apiRequest("/api/bets", "POST", {
          number: slip.number,
          betType: slip.betType,
          amount: slip.amount
        })
      );

      await Promise.all(promises);
    },
    onSuccess: () => {
      toast({
        title: "Bets Placed!",
        description: `Successfully placed ${betSlips.length} bets`,
      });
      setBetSlips([]);
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      queryClient.invalidateQueries({ queryKey: ["/api/my-bets"] });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: error.message || "Failed to place bets",
        variant: "destructive",
      });
    },
  });

  const totalBetAmount = betSlips.reduce((sum, slip) => sum + (parseFloat(slip.amount) || 0), 0);
  const totalPotentialWin = betSlips.reduce((sum, slip) => sum + slip.potentialWin, 0);

  // Check if betting is closed (12:00-12:30 PM IST)
  const now = new Date();
  const istTime = new Date(now.getTime() + (5.5 * 60 * 60 * 1000));
  const hour = istTime.getUTCHours();
  const minute = istTime.getUTCMinutes();
  const isBettingClosed = hour === 12 && minute >= 0 && minute < 30;

  if (isBettingClosed) {
    return (
      <Card className="border-red-500 bg-red-50 dark:bg-red-950">
        <CardContent className="p-6 text-center">
          <h3 className="text-xl font-bold text-red-600 dark:text-red-400 mb-2">
            Betting Closed
          </h3>
          <p className="text-red-600 dark:text-red-400">
            Betting is closed during result announcement (12:00 PM - 12:30 PM IST)
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Clear Header */}
      <div className="text-center bg-purple-600 p-4 rounded-lg">
        <h2 className="text-2xl font-bold text-white">NEW INDIVIDUAL BETTING SYSTEM</h2>
        <p className="text-yellow-300">1. Click Number → 2. Choose Bet Type → 3. Set Amount</p>
      </div>
      
      {/* Number Selection Grid */}
      <Card className="bg-gradient-to-br from-green-800 to-green-900 border-2 border-yellow-400">
        <CardContent className="p-6">
          <h3 className="text-xl font-bold text-yellow-400 mb-4 text-center">
            Select Numbers (000-099) - Click Any Number to Start
          </h3>
          <div className="grid grid-cols-10 gap-2 max-h-96 overflow-y-auto">
            {generateNumbers().map((number) => (
              <Button
                key={number}
                onClick={() => addBetSlip(number)}
                className="h-10 bg-gradient-to-b from-yellow-400 to-yellow-600 hover:from-yellow-300 hover:to-yellow-500 text-black font-bold border-2 border-yellow-700 shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200"
              >
                {number}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Bet Slips */}
      {betSlips.length > 0 && (
        <Card className="bg-gradient-to-br from-purple-800 to-purple-900 border-2 border-yellow-400">
          <CardContent className="p-6">
            <h3 className="text-xl font-bold text-yellow-400 mb-4 text-center">
              Your Bet Slips
            </h3>
            <div className="space-y-4">
              {betSlips.map((slip) => (
                <div
                  key={slip.id}
                  className="bg-gradient-to-r from-green-700 to-green-800 p-4 rounded-lg border-2 border-yellow-400"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <Badge className="bg-yellow-400 text-black font-bold text-lg px-3 py-1">
                        {slip.number}
                      </Badge>
                      <Button
                        onClick={() => removeBetSlip(slip.id)}
                        size="sm"
                        variant="destructive"
                        className="h-8 w-8 p-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Bet Type Selection */}
                    <div>
                      <label className="block text-yellow-400 font-semibold mb-2">
                        Bet Type:
                      </label>
                      <div className="space-y-2">
                        {Object.entries(betTypeInfo).map(([type, info]) => (
                          <label key={type} className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="radio"
                              name={`betType-${slip.id}`}
                              value={type}
                              checked={slip.betType === type}
                              onChange={(e) => updateBetSlip(slip.id, 'betType', e.target.value)}
                              className="text-yellow-400"
                            />
                            <span className="text-white text-sm">
                              {info.label} ({info.multiplier}x)
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Amount Input */}
                    <div>
                      <label className="block text-yellow-400 font-semibold mb-2">
                        Bet Amount:
                      </label>
                      <Input
                        type="number"
                        placeholder="Enter amount"
                        value={slip.amount}
                        onChange={(e) => updateBetSlip(slip.id, 'amount', e.target.value)}
                        max="2000"
                        min="1"
                        className="bg-white/10 border-yellow-400 text-white placeholder-gray-300"
                      />
                      <p className="text-xs text-gray-300 mt-1">Max: ₹2000</p>
                    </div>

                    {/* Potential Win */}
                    <div>
                      <label className="block text-yellow-400 font-semibold mb-2">
                        Potential Win:
                      </label>
                      <div className="bg-black/30 p-3 rounded border border-yellow-400">
                        <span className="text-green-400 font-bold text-lg">
                          ₹{slip.potentialWin.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Summary */}
            <div className="mt-6 p-4 bg-black/30 rounded-lg border border-yellow-400">
              <div className="flex justify-between items-center text-white">
                <div>
                  <p className="text-lg">Total Bet Amount: <span className="text-yellow-400 font-bold">₹{totalBetAmount.toLocaleString()}</span></p>
                  <p className="text-lg">Total Potential Win: <span className="text-green-400 font-bold">₹{totalPotentialWin.toLocaleString()}</span></p>
                  <p className="text-sm text-gray-300">Your Balance: ₹{user?.balance || '0'}</p>
                </div>
                <Button
                  onClick={() => placeBetsMutation.mutate()}
                  disabled={placeBetsMutation.isPending || betSlips.length === 0 || totalBetAmount > parseFloat(user?.balance || '0')}
                  className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-400 hover:to-green-500 text-white font-bold px-8 py-3 text-lg shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200"
                >
                  {placeBetsMutation.isPending ? "Placing Bets..." : `Place ${betSlips.length} Bets`}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {betSlips.length === 0 && (
        <Card className="bg-gradient-to-br from-blue-800 to-blue-900 border-2 border-yellow-400">
          <CardContent className="p-6 text-center">
            <div className="text-yellow-400 mb-4">
              <Plus className="h-12 w-12 mx-auto mb-2" />
              <h3 className="text-xl font-bold">No Bet Slips</h3>
              <p className="text-white">Click on any number above to start betting</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}