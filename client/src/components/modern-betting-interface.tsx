import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function ModernBettingInterface() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [selectedNumber, setSelectedNumber] = useState("");
  const [betAmount, setBetAmount] = useState("100");
  const [betType, setBetType] = useState<"exact" | "box" | "lastDigit">("exact");

  // Fetch current draw
  const { data: currentDraw } = useQuery({
    queryKey: ["/api/draws/current"],
  });

  // Place bet mutation
  const placeBetMutation = useMutation({
    mutationFn: async () => {
      if (!selectedNumber || !betAmount) {
        throw new Error("Please select a number and amount");
      }
      return await apiRequest("/api/bets", "POST", {
        betNumber: selectedNumber,
        betType,
        amount: betAmount,
        drawId: currentDraw?.id,
      });
    },
    onSuccess: () => {
      toast({
        title: "Bet Placed Successfully!",
        description: `₹${betAmount} on ${selectedNumber} (${betType})`,
      });
      setSelectedNumber("");
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      queryClient.invalidateQueries({ queryKey: ["/api/bets"] });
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
        title: "Bet Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const popularNumbers = ["123", "456", "789", "000", "111", "222", "333", "555", "777", "999"];

  const calculatePotentialWin = () => {
    const amount = parseFloat(betAmount) || 0;
    switch (betType) {
      case "exact": return amount * 500;
      case "box": return amount * 80;
      case "lastDigit": return amount * 8;
      default: return 0;
    }
  };

  return (
    <div className="w-full max-w-md mx-auto">
      {/* MetaWin Style Main Card */}
      <div className="bg-gradient-to-br from-purple-900/80 via-violet-900/80 to-purple-800/80 backdrop-blur-xl rounded-2xl border border-purple-500/20 shadow-2xl overflow-hidden relative">
        {/* Glass morphism overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-white/5 via-transparent to-black/10 pointer-events-none"></div>
        
        {/* Balance Header - MetaWin Style */}
        <div className="relative bg-gradient-to-r from-purple-600 via-violet-600 to-purple-700 p-6 text-center overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.15),transparent_70%)]"></div>
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/5 to-black/20"></div>
          <div className="relative z-10">
            <div className="flex items-center justify-center space-x-4 mb-3">
              <div className="w-14 h-14 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-xl flex items-center justify-center shadow-xl border border-white/20">
                <svg className="w-7 h-7 text-white drop-shadow-md" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.51-1.31c-.562-.649-1.413-1.076-2.353-1.253V5z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="text-left">
                <div className="text-4xl font-black text-white drop-shadow-lg">
                  ₹{user?.balance ? parseFloat(user.balance).toLocaleString() : "10,000"}
                </div>
                <div className="text-white/80 text-sm font-medium tracking-wider uppercase">Available Balance</div>
              </div>
            </div>
          </div>
        </div>

        {/* Number Selection - MetaWin Style */}
        <div className="relative p-6 space-y-6">
          <div>
            <h3 className="text-white font-bold mb-6 text-center text-xl">Choose Your Lucky Number</h3>
            <div className="grid grid-cols-5 gap-3 mb-6">
              {popularNumbers.map((number) => (
                <button
                  key={number}
                  onClick={() => setSelectedNumber(number)}
                  className={`h-16 rounded-xl font-bold text-base transition-all duration-300 shadow-xl border relative overflow-hidden ${
                    selectedNumber === number
                      ? 'bg-gradient-to-br from-yellow-400 via-orange-500 to-red-500 text-white shadow-orange-500/50 scale-105 border-orange-400/60'
                      : 'bg-gradient-to-br from-purple-700/60 via-violet-700/60 to-purple-600/60 text-white hover:from-purple-600/80 hover:via-violet-600/80 hover:to-purple-500/80 shadow-purple-900/30 border-purple-400/30 hover:border-purple-300/50 backdrop-blur-sm'
                  }`}
                >
                  <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent pointer-events-none"></div>
                  <span className="relative z-10">{number}</span>
                </button>
              ))}
            </div>
            
            {/* Custom Number Input - MetaWin Style */}
            <div className="relative">
              <Input
                type="text"
                placeholder="Enter 000-999"
                value={selectedNumber}
                onChange={(e) => {
                  const value = e.target.value.replace(/\D/g, '').slice(0, 3);
                  setSelectedNumber(value);
                }}
                className="w-full h-16 text-center text-2xl font-mono bg-purple-800/40 border-purple-400/40 text-white placeholder-purple-200/60 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 backdrop-blur-sm shadow-lg"
                maxLength={3}
              />
              <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent rounded-xl pointer-events-none"></div>
            </div>
          </div>

          {/* Bet Type Chips - MetaWin Style */}
          <div className="mb-6">
            <h3 className="text-white font-bold mb-6 text-center text-xl">Select Bet Type</h3>
            <div className="grid grid-cols-3 gap-4">
              {[
                { type: "exact", name: "Exact", payout: "500x", gradient: "from-red-500 via-pink-500 to-red-600", glowColor: "shadow-red-500/40" },
                { type: "box", name: "Box", payout: "80x", gradient: "from-emerald-500 via-green-500 to-emerald-600", glowColor: "shadow-emerald-500/40" },
                { type: "lastDigit", name: "Last", payout: "8x", gradient: "from-blue-500 via-cyan-500 to-blue-600", glowColor: "shadow-blue-500/40" }
              ].map(({ type, name, payout, gradient, glowColor }) => (
                <button
                  key={type}
                  onClick={() => setBetType(type as any)}
                  className={`p-4 rounded-xl text-center transition-all duration-300 relative overflow-hidden border ${
                    betType === type
                      ? `bg-gradient-to-br ${gradient} text-white shadow-xl ${glowColor} scale-105 border-white/30`
                      : 'bg-gradient-to-br from-purple-700/50 via-violet-700/50 to-purple-600/50 text-white hover:from-purple-600/70 hover:via-violet-600/70 hover:to-purple-500/70 shadow-lg border-purple-400/30 hover:border-purple-300/50 backdrop-blur-sm'
                  }`}
                >
                  <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent pointer-events-none"></div>
                  <div className="relative z-10">
                    <div className="font-bold text-base">{name}</div>
                    <div className="text-sm opacity-90 mt-1 font-semibold">{payout}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Amount Selection - MetaWin Style */}
          <div className="mb-6">
            <h3 className="text-white font-bold mb-6 text-center text-xl">Bet Amount</h3>
            <div className="grid grid-cols-2 gap-4 mb-6">
              {[100, 500, 1000, 5000].map((amount) => (
                <button
                  key={amount}
                  onClick={() => setBetAmount(amount.toString())}
                  className={`h-14 rounded-xl font-bold text-lg transition-all duration-300 shadow-xl border relative overflow-hidden ${
                    betAmount === amount.toString()
                      ? 'bg-gradient-to-br from-yellow-400 via-orange-500 to-red-500 text-white shadow-orange-500/50 scale-105 border-orange-400/60'
                      : 'bg-gradient-to-br from-purple-700/50 via-violet-700/50 to-purple-600/50 text-white hover:from-purple-600/70 hover:via-violet-600/70 hover:to-purple-500/70 shadow-lg border-purple-400/30 hover:border-purple-300/50 backdrop-blur-sm'
                  }`}
                >
                  <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent pointer-events-none"></div>
                  <span className="relative z-10">₹{amount}</span>
                </button>
              ))}
            </div>
            
            <Input
              type="number"
              placeholder="Custom amount"
              value={betAmount}
              onChange={(e) => setBetAmount(e.target.value)}
              className="w-full h-14 text-center text-lg bg-purple-800/40 border-purple-400/40 text-white placeholder-purple-200/60 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 backdrop-blur-sm shadow-lg"
              min="10"
              max="10000"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent rounded-xl pointer-events-none"></div>
          </div>

          {/* Potential Win - MetaWin Style */}
          {betAmount && selectedNumber && (
            <div className="mb-6 bg-gradient-to-r from-emerald-500 via-teal-500 to-green-500 rounded-xl p-5 text-center text-white shadow-xl shadow-emerald-500/30 border border-emerald-300/30 relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent pointer-events-none"></div>
              <div className="relative z-10">
                <div className="text-sm opacity-90 font-medium">Potential Win</div>
                <div className="text-3xl font-black mt-1">₹{calculatePotentialWin().toLocaleString()}</div>
              </div>
            </div>
          )}

          {/* Place Bet Button - MetaWin Style */}
          <Button
            onClick={() => placeBetMutation.mutate()}
            disabled={placeBetMutation.isPending || !selectedNumber || !betAmount}
            className="w-full h-16 text-xl font-black bg-gradient-to-r from-orange-500 via-red-500 to-pink-500 hover:from-orange-600 hover:via-red-600 hover:to-pink-600 text-white rounded-xl shadow-xl shadow-orange-500/40 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 hover:scale-[1.02] border border-white/20 relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent pointer-events-none"></div>
            <div className="relative z-10">
              {placeBetMutation.isPending ? (
                <div className="flex items-center space-x-3">
                  <div className="w-6 h-6 border-3 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Placing Bet...</span>
                </div>
              ) : (
                <div className="flex items-center justify-center space-x-3">
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                  </svg>
                  <span>PLACE BET • ₹{betAmount || 0}</span>
                </div>
              )}
            </div>
          </Button>
        </div>
      </div>
    </div>
  );
}