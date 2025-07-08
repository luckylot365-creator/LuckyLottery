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
  const [betAmount, setBetAmount] = useState("");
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
      setBetAmount("");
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

  const betAmounts = [10, 50, 100, 500, 1000];
  const popularNumbers = ["123", "456", "789", "000", "111", "222"];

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
    <div className="max-w-md mx-auto bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 rounded-2xl overflow-hidden shadow-2xl">
      {/* Header with Balance */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6 text-center text-white">
        <div className="flex items-center justify-center space-x-2 mb-2">
          <div className="w-8 h-8 bg-yellow-400 rounded-full flex items-center justify-center">
            <span className="text-gray-900 font-bold text-sm">₹</span>
          </div>
          <span className="text-2xl font-bold">
            {user?.balance ? parseFloat(user.balance).toLocaleString() : "10,000"}
          </span>
        </div>
        <div className="text-sm opacity-90">Available Balance</div>
      </div>

      {/* Betting Interface */}
      <div className="p-6 space-y-6">
        {/* Number Selection */}
        <div>
          <h3 className="text-white font-semibold mb-4 text-center">Choose Your Number</h3>
          <div className="grid grid-cols-3 gap-3 mb-4">
            {popularNumbers.map((number) => (
              <button
                key={number}
                onClick={() => setSelectedNumber(number)}
                className={`h-12 rounded-lg font-bold text-lg transition-all duration-200 ${
                  selectedNumber === number
                    ? 'bg-gradient-to-r from-yellow-400 to-orange-500 text-gray-900 shadow-lg scale-105'
                    : 'bg-gray-700 text-white hover:bg-gray-600'
                }`}
              >
                {number}
              </button>
            ))}
          </div>
          
          {/* Manual Input */}
          <Input
            type="text"
            placeholder="Enter number (000-999)"
            value={selectedNumber}
            onChange={(e) => {
              const value = e.target.value.replace(/\D/g, '').slice(0, 3);
              setSelectedNumber(value);
            }}
            className="w-full h-12 text-center text-lg font-mono bg-gray-700 border-gray-600 text-white placeholder-gray-400 rounded-lg"
            maxLength={3}
          />
        </div>

        {/* Bet Type Selection */}
        <div>
          <h3 className="text-white font-semibold mb-4 text-center">Bet Type</h3>
          <div className="grid grid-cols-3 gap-2">
            {[
              { type: "exact", name: "Exact", payout: "500x", color: "from-red-500 to-red-600" },
              { type: "box", name: "Box", payout: "80x", color: "from-green-500 to-green-600" },
              { type: "lastDigit", name: "Last", payout: "8x", color: "from-blue-500 to-blue-600" }
            ].map(({ type, name, payout, color }) => (
              <button
                key={type}
                onClick={() => setBetType(type as any)}
                className={`p-3 rounded-lg text-center transition-all duration-200 ${
                  betType === type
                    ? `bg-gradient-to-r ${color} text-white shadow-lg scale-105`
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                <div className="font-semibold text-sm">{name}</div>
                <div className="text-xs opacity-90">{payout}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Amount Selection */}
        <div>
          <h3 className="text-white font-semibold mb-4 text-center">Bet Amount</h3>
          <div className="grid grid-cols-3 gap-2 mb-3">
            {betAmounts.map((amount) => (
              <button
                key={amount}
                onClick={() => setBetAmount(amount.toString())}
                className={`h-10 rounded-lg font-semibold transition-all duration-200 ${
                  betAmount === amount.toString()
                    ? 'bg-gradient-to-r from-yellow-400 to-orange-500 text-gray-900 shadow-lg'
                    : 'bg-gray-700 text-white hover:bg-gray-600'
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
            className="w-full h-10 text-center bg-gray-700 border-gray-600 text-white placeholder-gray-400 rounded-lg"
            min="10"
            max="10000"
          />
        </div>

        {/* Potential Win Display */}
        {betAmount && selectedNumber && (
          <div className="bg-gradient-to-r from-green-600 to-blue-600 rounded-lg p-4 text-center text-white">
            <div className="text-sm opacity-90">Potential Win</div>
            <div className="text-2xl font-bold">₹{calculatePotentialWin().toLocaleString()}</div>
          </div>
        )}

        {/* Place Bet Button */}
        <Button
          onClick={() => placeBetMutation.mutate()}
          disabled={placeBetMutation.isPending || !selectedNumber || !betAmount}
          className="w-full h-14 text-lg font-bold bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white rounded-lg shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
        >
          {placeBetMutation.isPending ? (
            <div className="flex items-center space-x-2">
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              <span>Placing Bet...</span>
            </div>
          ) : (
            `Place Bet • ₹${betAmount || 0}`
          )}
        </Button>
      </div>
    </div>
  );
}