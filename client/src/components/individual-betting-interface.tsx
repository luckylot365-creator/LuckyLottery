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
      {/* Casino-Style Header */}
      <div className="bg-gradient-to-r from-casino-dark via-casino-gray to-casino-dark border border-casino-gold rounded-xl p-6 text-center">
        <div className="flex items-center justify-center mb-2">
          <div className="w-8 h-8 bg-gradient-to-br from-casino-gold to-yellow-600 rounded-full flex items-center justify-center mr-3">
            <i className="fas fa-crown text-casino-dark text-lg"></i>
          </div>
          <h2 className="text-2xl font-bold text-casino-gold">Individual Number Betting</h2>
        </div>
        <p className="text-gray-300 text-sm">Select numbers → Choose bet type → Set amount for each number</p>
      </div>
      
      {/* Professional Casino Number Grid */}
      <div className="bg-gradient-to-br from-casino-gray/20 via-casino-dark/80 to-casino-gray/20 border border-casino-gold/30 rounded-xl p-6">
        <div className="bg-gradient-to-r from-green-800 via-green-700 to-green-800 rounded-lg p-4 border border-casino-gold/50">
          <h3 className="text-xl font-bold text-casino-gold mb-4 text-center flex items-center justify-center">
            <i className="fas fa-dice mr-2"></i>
            Royal Number Selection (000-099)
          </h3>
          <div className="grid grid-cols-10 gap-2 max-h-80 overflow-y-auto bg-green-900/30 p-4 rounded-lg border border-casino-gold/30">
            {generateNumbers().map((number) => (
              <button
                key={number}
                onClick={() => addBetSlip(number)}
                className="h-12 w-12 bg-gradient-to-b from-casino-gold via-yellow-500 to-casino-gold hover:from-yellow-300 hover:to-yellow-600 text-casino-dark font-bold text-sm border-2 border-yellow-800 rounded-lg shadow-lg hover:shadow-2xl transform hover:scale-110 transition-all duration-200 hover:z-10 relative"
                style={{
                  textShadow: '1px 1px 2px rgba(0,0,0,0.8)',
                  boxShadow: '0 4px 8px rgba(0,0,0,0.3), inset 0 1px 2px rgba(255,255,255,0.3)'
                }}
              >
                {number}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Professional Casino Bet Slips */}
      {betSlips.length > 0 && (
        <div className="bg-gradient-to-br from-casino-gray/20 via-casino-dark/80 to-casino-gray/20 border border-casino-gold/30 rounded-xl p-6">
          <h3 className="text-xl font-bold text-casino-gold mb-6 text-center flex items-center justify-center">
            <i className="fas fa-ticket-alt mr-2"></i>
            Your Betting Slips ({betSlips.length})
          </h3>
          <div className="space-y-4">
            {betSlips.map((slip) => (
              <div
                key={slip.id}
                className="bg-gradient-to-br from-green-800/80 via-green-700/60 to-green-800/80 border border-casino-gold/50 rounded-lg p-4 shadow-xl"
                style={{
                  background: 'linear-gradient(135deg, rgba(34,197,94,0.2) 0%, rgba(22,163,74,0.3) 50%, rgba(21,128,61,0.2) 100%)',
                  backdropFilter: 'blur(10px)'
                }}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="bg-gradient-to-br from-casino-gold via-yellow-500 to-casino-gold text-casino-dark font-bold text-lg px-4 py-2 rounded-lg border-2 border-yellow-800 shadow-lg">
                      {slip.number}
                    </div>
                    <button
                      onClick={() => removeBetSlip(slip.id)}
                      className="w-8 h-8 bg-gradient-to-br from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white rounded-lg flex items-center justify-center transition-all duration-200 hover:scale-110 shadow-lg"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Professional Bet Type Selection */}
                  <div className="bg-casino-dark/40 rounded-lg p-3 border border-casino-gold/30">
                    <label className="block text-casino-gold font-semibold mb-3 text-sm">
                      <i className="fas fa-cog mr-1"></i> Bet Type:
                    </label>
                    <div className="space-y-2">
                      {Object.entries(betTypeInfo).map(([type, info]) => (
                        <label key={type} className="flex items-center gap-2 cursor-pointer group">
                          <input
                            type="radio"
                            name={`betType-${slip.id}`}
                            value={type}
                            checked={slip.betType === type}
                            onChange={(e) => updateBetSlip(slip.id, 'betType', e.target.value)}
                            className="text-casino-gold"
                          />
                          <span className="text-white text-sm group-hover:text-casino-gold transition-colors">
                            <span className="font-semibold">{info.label}</span> <span className="text-casino-gold">({info.multiplier}x)</span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Professional Amount Input */}
                  <div className="bg-casino-dark/40 rounded-lg p-3 border border-casino-gold/30">
                    <label className="block text-casino-gold font-semibold mb-3 text-sm">
                      <i className="fas fa-coins mr-1"></i> Bet Amount:
                    </label>
                    <Input
                      type="number"
                      placeholder="Enter amount"
                      value={slip.amount}
                      onChange={(e) => updateBetSlip(slip.id, 'amount', e.target.value)}
                      max="2000"
                      min="1"
                      className="bg-casino-dark/60 border-casino-gold text-white placeholder-gray-400 focus:border-yellow-400 font-mono"
                    />
                    <p className="text-xs text-gray-400 mt-2">
                      <i className="fas fa-exclamation-triangle mr-1"></i>Max: ₹2,000
                    </p>
                  </div>

                  {/* Professional Potential Win Display */}
                  <div className="bg-casino-dark/40 rounded-lg p-3 border border-casino-gold/30">
                    <label className="block text-casino-gold font-semibold mb-3 text-sm">
                      <i className="fas fa-trophy mr-1"></i> Potential Win:
                    </label>
                    <div className="bg-gradient-to-r from-green-600/30 to-green-500/30 p-3 rounded-lg border border-green-400/50">
                      <span className="text-green-400 font-bold text-lg font-mono">
                        ₹{slip.potentialWin.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Professional Casino Summary */}
          <div className="mt-6 bg-gradient-to-r from-casino-dark via-casino-gray/50 to-casino-dark rounded-lg border border-casino-gold/50 p-6">
            <div className="flex flex-col lg:flex-row justify-between items-center gap-4">
              <div className="text-center lg:text-left">
                <h4 className="text-casino-gold font-semibold mb-2 flex items-center justify-center lg:justify-start">
                  <i className="fas fa-calculator mr-2"></i>Betting Summary
                </h4>
                <p className="text-white text-lg">Total Amount: <span className="text-casino-gold font-bold">₹{totalBetAmount.toLocaleString()}</span></p>
                <p className="text-white text-lg">Potential Win: <span className="text-green-400 font-bold">₹{totalPotentialWin.toLocaleString()}</span></p>
                <p className="text-gray-400 text-sm">Balance: ₹{user?.balance || '0'}</p>
              </div>
              <button
                onClick={() => placeBetsMutation.mutate()}
                disabled={placeBetsMutation.isPending || betSlips.length === 0 || totalBetAmount > parseFloat(user?.balance || '0')}
                className="bg-gradient-to-r from-casino-green to-green-600 hover:from-green-500 hover:to-casino-green text-white font-bold px-8 py-4 text-lg rounded-lg shadow-xl hover:shadow-2xl transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed border-2 border-green-700"
              >
                {placeBetsMutation.isPending ? (
                  <>
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Placing Bets...
                  </>
                ) : (
                  <>
                    <i className="fas fa-play mr-2"></i>
                    Place {betSlips.length} Bets
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {betSlips.length === 0 && (
        <div className="bg-gradient-to-br from-casino-gray/20 via-casino-dark/80 to-casino-gray/20 border border-casino-gold/30 rounded-xl p-8 text-center">
          <div className="text-casino-gold mb-4">
            <Plus className="h-16 w-16 mx-auto mb-4 opacity-50" />
            <h3 className="text-2xl font-bold mb-2">No Betting Slips</h3>
            <p className="text-gray-300 text-lg">Click on any number above to start your casino experience</p>
            <p className="text-gray-400 text-sm mt-2">Create individual bet slips with different amounts and bet types</p>
          </div>
        </div>
      )}
    </div>
  );
}