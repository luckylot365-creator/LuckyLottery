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
    <div className="w-full max-w-sm mx-auto">
      {/* Main Card - Professional casino design */}
      <div className="bg-gradient-to-b from-slate-800 to-slate-900 rounded-3xl shadow-2xl overflow-hidden border border-slate-700/50 casino-card-shadow backdrop-blur-sm">
        
        {/* Balance Header - Premium Design */}
        <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 p-6 text-center relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-black/20"></div>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.1),transparent_50%)]"></div>
          <div className="relative">
            <div className="flex items-center justify-center space-x-3 mb-2">
              <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm border border-white/30 shadow-lg">
                <svg className="w-6 h-6 text-white drop-shadow-sm" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.51-1.31c-.562-.649-1.413-1.076-2.353-1.253V5z" clipRule="evenodd" />
                </svg>
              </div>
              <span className="text-3xl font-bold text-white drop-shadow-md">
                ₹{user?.balance ? parseFloat(user.balance).toLocaleString() : "10,000"}
              </span>
            </div>
            <div className="text-white/90 text-sm font-medium tracking-wider uppercase">Game Balance</div>
          </div>
        </div>

        {/* Number Selection */}
        <div className="p-6 space-y-6">
          <div>
            <h3 className="text-slate-100 font-semibold mb-4 text-center text-lg">Choose Number</h3>
            <div className="grid grid-cols-5 gap-2 mb-4">
              {popularNumbers.map((number) => (
                <button
                  key={number}
                  onClick={() => setSelectedNumber(number)}
                  className={`h-14 rounded-xl font-bold text-sm transition-all duration-300 shadow-lg border ${
                    selectedNumber === number
                      ? 'bg-gradient-to-b from-amber-400 to-orange-500 text-slate-900 shadow-amber-500/40 scale-105 border-amber-300/50 shadow-lg'
                      : 'bg-gradient-to-b from-slate-600 to-slate-700 text-slate-200 hover:from-slate-500 hover:to-slate-600 shadow-slate-900/50 border-slate-500/30 hover:border-slate-400/50'
                  }`}
                >
                  {number}
                </button>
              ))}
            </div>
            
            {/* Custom Number Input */}
            <div className="relative">
              <Input
                type="text"
                placeholder="000-999"
                value={selectedNumber}
                onChange={(e) => {
                  const value = e.target.value.replace(/\D/g, '').slice(0, 3);
                  setSelectedNumber(value);
                }}
                className="w-full h-14 text-center text-xl font-mono bg-slate-700/50 border-slate-600 text-slate-100 placeholder-slate-400 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                maxLength={3}
              />
            </div>
          </div>

          {/* Bet Type Chips */}
          <div className="mb-6">
            <h3 className="text-slate-200 font-semibold mb-4 text-center">Bet Type</h3>
            <div className="grid grid-cols-3 gap-3">
              {[
                { type: "exact", name: "Exact", payout: "500x", gradient: "from-red-500 to-red-600", shadowColor: "shadow-red-500/30" },
                { type: "box", name: "Box", payout: "80x", gradient: "from-emerald-500 to-emerald-600", shadowColor: "shadow-emerald-500/30" },
                { type: "lastDigit", name: "Last", payout: "8x", gradient: "from-blue-500 to-blue-600", shadowColor: "shadow-blue-500/30" }
              ].map(({ type, name, payout, gradient, shadowColor }) => (
                <button
                  key={type}
                  onClick={() => setBetType(type as any)}
                  className={`p-4 rounded-xl text-center transition-all duration-300 ${
                    betType === type
                      ? `bg-gradient-to-b ${gradient} text-white shadow-lg ${shadowColor} scale-105`
                      : 'bg-gradient-to-b from-slate-600 to-slate-700 text-slate-300 hover:from-slate-500 hover:to-slate-600 shadow-slate-900/50'
                  }`}
                >
                  <div className="font-bold text-sm">{name}</div>
                  <div className="text-xs opacity-90 mt-1">{payout}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Amount Selection */}
          <div className="mb-6">
            <h3 className="text-slate-200 font-semibold mb-4 text-center">Bet Amount</h3>
            <div className="grid grid-cols-2 gap-3 mb-4">
              {[100, 500, 1000, 5000].map((amount) => (
                <button
                  key={amount}
                  onClick={() => setBetAmount(amount.toString())}
                  className={`h-12 rounded-xl font-bold transition-all duration-300 shadow-lg ${
                    betAmount === amount.toString()
                      ? 'bg-gradient-to-b from-amber-400 to-orange-500 text-slate-900 shadow-amber-500/30 scale-105'
                      : 'bg-gradient-to-b from-slate-600 to-slate-700 text-slate-200 hover:from-slate-500 hover:to-slate-600 shadow-slate-900/50'
                  }`}
                >
                  ₹{amount}
                </button>
              ))}
            </div>
            
            <Input
              type="number"
              placeholder="Custom amount"
              value={betAmount}
              onChange={(e) => setBetAmount(e.target.value)}
              className="w-full h-12 text-center text-lg bg-slate-700/50 border-slate-600 text-slate-100 placeholder-slate-400 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
              min="10"
              max="10000"
            />
          </div>

          {/* Potential Win */}
          {betAmount && selectedNumber && (
            <div className="mb-6 bg-gradient-to-r from-emerald-600 to-teal-600 rounded-xl p-4 text-center text-white shadow-lg shadow-emerald-600/30">
              <div className="text-sm opacity-90">Potential Win</div>
              <div className="text-2xl font-bold">₹{calculatePotentialWin().toLocaleString()}</div>
            </div>
          )}

          {/* Place Bet Button */}
          <Button
            onClick={() => placeBetMutation.mutate()}
            disabled={placeBetMutation.isPending || !selectedNumber || !betAmount}
            className="w-full h-16 text-lg font-bold bg-gradient-to-b from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-white rounded-xl shadow-lg shadow-orange-500/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 hover:scale-[1.02]"
          >
            {placeBetMutation.isPending ? (
              <div className="flex items-center space-x-3">
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>Placing Bet...</span>
              </div>
            ) : (
              <div className="flex items-center justify-center space-x-2">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                </svg>
                <span>Place Bet • ₹{betAmount || 0}</span>
              </div>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}