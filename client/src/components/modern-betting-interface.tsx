import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";

export default function ModernBettingInterface() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [selectedNumbers, setSelectedNumbers] = useState<string[]>([]);
  const [betType, setBetType] = useState("exact");
  const [betAmount, setBetAmount] = useState("");
  const [betRegion, setBetRegion] = useState("K");
  const [manualInput, setManualInput] = useState("");
  
  const numbers = Array.from({ length: 10 }, (_, i) => i.toString());

  // Current draw query
  const { data: currentDraw } = useQuery({
    queryKey: ["/api/draws/current"],
  });

  // Add/remove number from selection
  const toggleNumber = (number: string) => {
    if (selectedNumbers.includes(number)) {
      setSelectedNumbers(selectedNumbers.filter(n => n !== number));
    } else if (selectedNumbers.length < 1000) {
      setSelectedNumbers([...selectedNumbers, number]);
    }
  };

  // Place bet mutation
  const placeBetMutation = useMutation({
    mutationFn: async () => {
      if (!selectedNumbers.length || !betAmount) return;
      
      // Place bet for each selected number
      for (const number of selectedNumbers) {
        await apiRequest("/api/bets", {
          method: "POST",
          body: JSON.stringify({
            drawId: currentDraw?.id,
            number: number.padStart(3, '0'),
            type: betType,
            amount: parseFloat(betAmount)
          })
        });
      }
    },
    onSuccess: () => {
      toast({
        title: "Bets Placed Successfully!",
        description: `${selectedNumbers.length} bets placed successfully.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      queryClient.invalidateQueries({ queryKey: ["/api/bets/active"] });
      setSelectedNumbers([]);
      setBetAmount("");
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
        title: "Error Placing Bet",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const calculatePotentialWin = () => {
    const amount = parseFloat(betAmount) || 0;
    const multiplier = selectedNumbers.length;
    switch (betType) {
      case "exact": return amount * 500 * multiplier;
      case "box": return amount * 80 * multiplier;
      case "lastDigit": return amount * 8 * multiplier;
      default: return 0;
    }
  };

  const getBetCondition = (type: string) => {
    switch (type) {
      case "exact": return "Number must match exactly";
      case "box": return "Digits can be in any order";
      case "lastDigit": return "Last digit must match";
      default: return "";
    }
  };

  return (
    <div className="w-full max-w-md mx-auto space-y-6">
      {/* Header Section - Logo, Wallet, Menu */}
      <div className="flex items-center justify-between bg-gradient-to-r from-purple-600 via-violet-600 to-purple-700 p-4 rounded-xl shadow-xl border border-purple-400/30">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-lg flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
            </svg>
          </div>
          <span className="text-white font-bold text-lg">Casino</span>
        </div>
        
        <div className="flex items-center space-x-4">
          <div className="bg-white/10 px-3 py-1 rounded-lg">
            <span className="text-white font-bold text-sm">₹{user?.balance ? parseFloat(user.balance).toLocaleString() : "10,000"}</span>
          </div>
          <button className="text-white">
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M3 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 15a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
      </div>

      {/* Next Lucky Number Countdown */}
      <div className="bg-gradient-to-br from-purple-800/60 to-violet-800/60 backdrop-blur-sm rounded-xl p-4 border border-purple-400/30">
        <div className="text-center">
          <h3 className="text-white font-bold text-lg mb-2">Next Lucky Number in:</h3>
          <div className="text-orange-400 font-black text-3xl">2:45:30</div>
        </div>
      </div>

      {/* Previous Lucky Number */}
      <div className="bg-gradient-to-br from-purple-800/60 to-violet-800/60 backdrop-blur-sm rounded-xl p-4 border border-purple-400/30">
        <h3 className="text-white font-bold text-lg mb-3 text-center">Previous Lucky Number</h3>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-purple-200 text-sm">K</div>
            <div className="text-white font-bold text-xl">123</div>
          </div>
          <div>
            <div className="text-purple-200 text-sm">L</div>
            <div className="text-white font-bold text-xl">456</div>
          </div>
          <div>
            <div className="text-purple-200 text-sm">M</div>
            <div className="text-white font-bold text-xl">789</div>
          </div>
        </div>
      </div>

      {/* Bet Region */}
      <div className="bg-gradient-to-br from-purple-800/60 to-violet-800/60 backdrop-blur-sm rounded-xl p-4 border border-purple-400/30">
        <h3 className="text-white font-bold text-lg mb-4 text-center">Bet Region</h3>
        <div className="grid grid-cols-3 gap-3">
          {["K", "L", "M"].map((region) => (
            <button
              key={region}
              onClick={() => setBetRegion(region)}
              className={`p-3 rounded-lg font-bold transition-all duration-300 ${
                betRegion === region
                  ? 'bg-gradient-to-br from-orange-500 to-red-500 text-white shadow-lg'
                  : 'bg-purple-700/50 text-white hover:bg-purple-600/50'
              }`}
            >
              {region}
            </button>
          ))}
        </div>
      </div>

      {/* Choose Lucky Number */}
      <div className="bg-gradient-to-br from-purple-800/60 to-violet-800/60 backdrop-blur-sm rounded-xl p-4 border border-purple-400/30">
        <h3 className="text-white font-bold text-lg mb-4 text-center">Choose Your Lucky Number</h3>
        
        {/* Manual Input */}
        <div className="mb-4">
          <div className="flex gap-2">
            <Input
              type="text"
              placeholder="Enter number (000-999)"
              value={manualInput}
              onChange={(e) => {
                const value = e.target.value.replace(/\D/g, '').slice(0, 3);
                setManualInput(value);
              }}
              className="flex-1 h-12 text-center bg-purple-700/50 border-purple-400/40 text-white placeholder-purple-200/60 rounded-lg focus:ring-2 focus:ring-orange-500"
              maxLength={3}
              onKeyPress={(e) => {
                if (e.key === 'Enter' && manualInput) {
                  const paddedNumber = manualInput.padStart(3, '0');
                  if (!selectedNumbers.includes(paddedNumber) && selectedNumbers.length < 1000) {
                    setSelectedNumbers([...selectedNumbers, paddedNumber]);
                  }
                  setManualInput('');
                }
              }}
            />
            <button
              onClick={() => {
                if (manualInput) {
                  const paddedNumber = manualInput.padStart(3, '0');
                  if (!selectedNumbers.includes(paddedNumber) && selectedNumbers.length < 1000) {
                    setSelectedNumbers([...selectedNumbers, paddedNumber]);
                  }
                  setManualInput('');
                }
              }}
              disabled={!manualInput}
              className="px-4 h-12 bg-gradient-to-br from-orange-500 to-red-500 text-white font-bold rounded-lg hover:from-orange-600 hover:to-red-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300"
            >
              Add
            </button>
          </div>
        </div>
        
        {/* Scrollable Number Grid */}
        <div className="mb-4">
          <div className="text-white text-sm mb-2">Quick Select (0-999):</div>
          <div className="max-h-32 overflow-y-auto border border-purple-400/20 rounded-lg p-2">
            <div className="grid grid-cols-10 gap-1">
              {Array.from({ length: 1000 }, (_, i) => i.toString().padStart(3, '0')).map((number) => (
                <button
                  key={number}
                  onClick={() => toggleNumber(number)}
                  className={`h-8 w-8 text-xs rounded font-bold transition-all duration-200 ${
                    selectedNumbers.includes(number)
                      ? 'bg-gradient-to-br from-orange-500 to-red-500 text-white shadow-lg scale-105'
                      : 'bg-purple-700/50 text-white hover:bg-purple-600/50'
                  }`}
                >
                  {number}
                </button>
              ))}
            </div>
          </div>
        </div>
        
        {/* Selected Numbers Display */}
        {selectedNumbers.length > 0 && (
          <div className="mb-4">
            <div className="text-white text-sm mb-2">Selected Numbers:</div>
            <div className="flex flex-wrap gap-2 max-h-20 overflow-y-auto">
              {selectedNumbers.map((number) => (
                <span
                  key={number}
                  className="bg-orange-500 text-white px-2 py-1 rounded text-xs cursor-pointer hover:bg-red-500 transition-colors"
                  onClick={() => toggleNumber(number)}
                >
                  {number} ×
                </span>
              ))}
            </div>
          </div>
        )}
        
        <div className="text-center text-purple-200 text-sm">
          Selected: {selectedNumbers.length}/1000
        </div>
      </div>

      {/* Select Bet Type */}
      <div className="bg-gradient-to-br from-purple-800/60 to-violet-800/60 backdrop-blur-sm rounded-xl p-4 border border-purple-400/30">
        <h3 className="text-white font-bold text-lg mb-4 text-center">Select Bet Type</h3>
        <div className="grid grid-cols-3 gap-3">
          {[
            { type: "exact", name: "Exact", payout: "500x" },
            { type: "box", name: "Box", payout: "80x" },
            { type: "lastDigit", name: "Last", payout: "8x" }
          ].map(({ type, name, payout }) => (
            <button
              key={type}
              onClick={() => setBetType(type)}
              className={`p-3 rounded-lg text-center transition-all duration-300 ${
                betType === type
                  ? 'bg-gradient-to-br from-orange-500 to-red-500 text-white shadow-lg'
                  : 'bg-purple-700/50 text-white hover:bg-purple-600/50'
              }`}
            >
              <div className="font-bold text-sm">{name}</div>
              <div className="text-xs opacity-90">{payout}</div>
            </button>
          ))}
        </div>
        <div className="mt-3 text-center text-purple-200 text-sm">
          {getBetCondition(betType)}
        </div>
      </div>

      {/* Bet Amount */}
      <div className="bg-gradient-to-br from-purple-800/60 to-violet-800/60 backdrop-blur-sm rounded-xl p-4 border border-purple-400/30">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-white font-bold text-lg">Bet Amount</h3>
          <div className="text-purple-200 text-sm">
            Available: ₹{user?.balance ? parseFloat(user.balance).toLocaleString() : "10,000"}
          </div>
        </div>
        
        <div className="grid grid-cols-4 gap-2 mb-4">
          {[100, 500, 1000, 2000].map((amount) => (
            <button
              key={amount}
              onClick={() => setBetAmount(amount.toString())}
              className={`h-10 rounded-lg font-bold text-sm transition-all duration-300 ${
                betAmount === amount.toString()
                  ? 'bg-gradient-to-br from-orange-500 to-red-500 text-white shadow-lg'
                  : 'bg-purple-700/50 text-white hover:bg-purple-600/50'
              }`}
            >
              ₹{amount}
            </button>
          ))}
        </div>
        
        <Input
          type="number"
          placeholder="Enter amount (Max: ₹2000)"
          value={betAmount}
          onChange={(e) => setBetAmount(e.target.value)}
          className="w-full h-12 text-center bg-purple-700/50 border-purple-400/40 text-white placeholder-purple-200/60 rounded-lg focus:ring-2 focus:ring-orange-500"
          min="10"
          max="2000"
        />
        
        {/* Potential Outcome */}
        {betAmount && selectedNumbers.length > 0 && (
          <div className="mt-4 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-lg p-3 text-center text-white">
            <div className="text-sm">Potential Win</div>
            <div className="text-2xl font-bold">₹{calculatePotentialWin().toLocaleString()}</div>
          </div>
        )}
      </div>

      {/* Place Bet Button */}
      <Button
        onClick={() => placeBetMutation.mutate()}
        disabled={placeBetMutation.isPending || !selectedNumbers.length || !betAmount}
        className="w-full h-14 text-lg font-bold bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white rounded-xl shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300"
      >
        {placeBetMutation.isPending ? (
          <div className="flex items-center space-x-2">
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            <span>Placing Bets...</span>
          </div>
        ) : (
          <span>PLACE {selectedNumbers.length} BET{selectedNumbers.length !== 1 ? 'S' : ''} • ₹{betAmount || 0}</span>
        )}
      </Button>
    </div>
  );
}