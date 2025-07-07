import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isUnauthorizedError } from "@/lib/authUtils";

export default function BettingPanel() {
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  const [selectedNumber, setSelectedNumber] = useState("");
  const [betAmount, setBetAmount] = useState("100");
  const [betType, setBetType] = useState<"exact" | "box" | "lastDigit">("exact");
  const [selectedChip, setSelectedChip] = useState(100);

  // Fetch current draw
  const { data: currentDraw } = useQuery({
    queryKey: ["/api/draws/current"],
  });

  // Chip denominations
  const chipValues = [10, 50, 100, 500, 1000, 5000];

  // Number grid for professional betting interface
  const generateNumberGrid = () => {
    const numbers = [];
    for (let i = 0; i <= 999; i++) {
      numbers.push(i.toString().padStart(3, '0'));
    }
    return numbers;
  };

  // Popular/Hot numbers for quick selection
  const hotNumbers = ["123", "456", "789", "234", "567", "890", "345", "678"];
  const recentWinners = ["724", "156", "892", "347", "691", "285"];

  // Place bet mutation
  const placeBetMutation = useMutation({
    mutationFn: async () => {
      if (!currentDraw?.id) {
        throw new Error("No active draw available");
      }
      
      if (!selectedNumber || selectedNumber.length !== 3) {
        throw new Error("Please select a valid 3-digit number");
      }
      
      if (!betAmount || parseFloat(betAmount) < 10 || parseFloat(betAmount) > 10000) {
        throw new Error("Bet amount must be between ₹10 and ₹10,000");
      }

      const betData = {
        drawId: currentDraw.id,
        betNumber: betType === "lastDigit" ? selectedNumber.slice(-1) : selectedNumber,
        betType,
        amount: betAmount,
      };

      await apiRequest("POST", "/api/bets", betData);
    },
    onSuccess: () => {
      toast({
        title: "Bet Placed Successfully!",
        description: `₹${betAmount} on ${selectedNumber} (${getBetTypeName(betType)})`,
        variant: "default",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/bets"] });
      queryClient.invalidateQueries({ queryKey: ["/api/bets/active"] });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      setSelectedNumber("");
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

  const getBetTypeName = (type: string) => {
    switch (type) {
      case "exact": return "Exact Match";
      case "box": return "Box Match";
      case "lastDigit": return "Last Digit";
      default: return type;
    }
  };

  const getMultiplier = (type: string) => {
    switch (type) {
      case "exact": return "500x";
      case "box": return "80x";
      case "lastDigit": return "8x";
      default: return "1x";
    }
  };

  const calculatePotentialWin = () => {
    const amount = parseFloat(betAmount) || 0;
    switch (betType) {
      case "exact": return amount * 500;
      case "box": return amount * 80;
      case "lastDigit": return amount * 8;
      default: return 0;
    }
  };

  const handleNumberSelect = (number: string) => {
    setSelectedNumber(number);
    setBetAmount(selectedChip.toString());
  };

  return (
    <div className="space-y-6">
      {/* Casino Table Header - Mobile Responsive */}
      <div className="casino-table rounded-2xl p-4 lg:p-6 mb-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-green-900/20 via-transparent to-green-900/20"></div>
        <div className="relative z-10">
          <div className="flex flex-col space-y-4 lg:flex-row lg:items-center lg:justify-between lg:space-y-0">
            <div className="flex flex-col items-center lg:flex-row lg:items-center space-y-3 lg:space-y-0 lg:space-x-4">
              <div className="w-12 h-12 lg:w-16 lg:h-16 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-full flex items-center justify-center shadow-lg">
                <i className="fas fa-crown text-yellow-900 text-lg lg:text-2xl"></i>
              </div>
              <div className="text-center lg:text-left">
                <h2 className="text-2xl lg:text-3xl font-bold text-yellow-400 font-serif tracking-wide">ROYAL SATTA</h2>
                <p className="text-sm lg:text-base text-green-300 font-medium">Premium Gaming Table • Live Draw</p>
              </div>
            </div>
            <div className="text-center lg:text-right">
              <div className="text-xs lg:text-sm text-green-400 uppercase tracking-wider font-semibold">Balance</div>
              <div className="text-3xl lg:text-4xl font-bold text-yellow-400 font-mono">₹{user?.balance || '10,000'}</div>
              <div className="text-xs text-green-300">Available for betting</div>
            </div>
          </div>
          
          {/* Table Status Indicators */}
          <div className="flex flex-col sm:flex-row items-center justify-center space-y-2 sm:space-y-0 sm:space-x-4 lg:space-x-8 py-4 border-t border-yellow-400/30">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse shadow-lg shadow-green-400/50"></div>
              <span className="text-green-400 font-bold uppercase text-xs lg:text-sm tracking-wider">Betting Open</span>
            </div>
            <div className="text-yellow-400 font-mono text-sm lg:text-lg font-bold">
              Next Draw: 6h 23m
            </div>
            <div className="text-green-300 text-xs lg:text-sm">
              Min: ₹10 • Max: ₹10,000
            </div>
          </div>
        </div>
      </div>

      {/* Professional Chip Selection - Mobile Responsive */}
      <div className="betting-grid rounded-xl p-4 lg:p-6">
        <h3 className="text-base lg:text-lg font-bold text-yellow-400 mb-4 text-center uppercase tracking-widest">Chip Selection</h3>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 lg:flex lg:justify-center lg:space-x-4 lg:gap-0">
          {chipValues.map((value, index) => {
            const colors = [
              'from-red-500 to-red-700', 
              'from-blue-500 to-blue-700', 
              'from-green-500 to-green-700', 
              'from-purple-500 to-purple-700', 
              'from-orange-500 to-orange-700', 
              'from-pink-500 to-pink-700'
            ];
            return (
              <button
                key={value}
                onClick={() => {
                  setSelectedChip(value);
                  setBetAmount(value.toString());
                }}
                className={`casino-chip relative w-16 h-16 lg:w-20 lg:h-20 rounded-full font-bold text-xs lg:text-sm transition-all duration-300 hover:scale-110 hover:-translate-y-1 lg:hover:-translate-y-2 ${
                  selectedChip === value
                    ? 'ring-2 lg:ring-4 ring-yellow-400 ring-opacity-75 shadow-xl lg:shadow-2xl shadow-yellow-400/50 scale-105 lg:scale-110 -translate-y-1 lg:-translate-y-2'
                    : 'hover:shadow-lg lg:hover:shadow-xl'
                } bg-gradient-to-br ${colors[index]}`}
                style={{
                  background: selectedChip === value 
                    ? `radial-gradient(circle at 30% 30%, #fbbf24, #f59e0b, #d97706)`
                    : `linear-gradient(145deg, ${index === 0 ? '#ef4444, #dc2626' : index === 1 ? '#3b82f6, #2563eb' : index === 2 ? '#10b981, #059669' : index === 3 ? '#8b5cf6, #7c3aed' : index === 4 ? '#f97316, #ea580c' : '#ec4899, #db2777'})`
                }}
              >
                <span className="text-white font-bold drop-shadow-lg">₹{value}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Professional Bet Type Selection - Mobile Responsive */}
      <div className="betting-grid rounded-xl p-4 lg:p-6">
        <h3 className="text-base lg:text-lg font-bold text-yellow-400 mb-4 text-center uppercase tracking-widest">Betting Options</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 lg:gap-4">
          {[
            { type: "exact", name: "EXACT MATCH", payout: "500:1", desc: "Exact 3-digit match", color: "from-red-600 to-red-800" },
            { type: "box", name: "BOX MATCH", payout: "80:1", desc: "Any digit combination", color: "from-green-600 to-green-800" },
            { type: "lastDigit", name: "LAST DIGIT", payout: "8:1", desc: "Last digit only", color: "from-blue-600 to-blue-800" }
          ].map(({ type, name, payout, desc, color }) => (
            <button
              key={type}
              onClick={() => setBetType(type as any)}
              className={`roulette-number p-4 lg:p-6 rounded-xl border-2 transition-all duration-300 text-center relative overflow-hidden ${
                betType === type
                  ? 'ring-2 lg:ring-4 ring-yellow-400 ring-opacity-75 shadow-xl lg:shadow-2xl shadow-yellow-400/30 scale-102 lg:scale-105'
                  : 'border-white/30 hover:border-yellow-400/60 hover:scale-101 lg:hover:scale-102'
              }`}
              style={{
                background: betType === type 
                  ? 'linear-gradient(145deg, #fbbf24, #f59e0b)' 
                  : `linear-gradient(145deg, ${color.includes('red') ? '#dc2626, #991b1b' : color.includes('green') ? '#059669, #047857' : '#2563eb, #1d4ed8'})`
              }}
            >
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
              <div className="relative z-10">
                <div className="font-bold text-white text-xs lg:text-sm mb-2">{name}</div>
                <div className="text-xl lg:text-3xl font-bold text-white mb-1">{payout}</div>
                <div className="text-xs text-white/80">{desc}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Roulette-Style Number Selection - Mobile Responsive */}
      <div className="betting-grid rounded-xl p-4 lg:p-6">
        <h3 className="text-base lg:text-lg font-bold text-yellow-400 mb-4 text-center uppercase tracking-widest">Quick Pick Numbers</h3>
        <div className="space-y-6 lg:grid lg:grid-cols-2 lg:gap-6 lg:space-y-0">
          {/* Hot Numbers Section */}
          <div className="text-center">
            <div className="flex items-center justify-center mb-4">
              <div className="bg-red-600 rounded-full p-2 mr-2">
                <i className="fas fa-fire text-white text-sm lg:text-lg"></i>
              </div>
              <h4 className="text-red-400 font-bold uppercase tracking-wider text-sm lg:text-base">Hot Numbers</h4>
            </div>
            <div className="grid grid-cols-4 gap-2 lg:gap-3 justify-items-center">
              {hotNumbers.map((number) => (
                <button
                  key={number}
                  onClick={() => handleNumberSelect(number)}
                  className={`roulette-number w-12 h-12 lg:w-14 lg:h-14 rounded-lg font-mono font-bold text-sm lg:text-lg transition-all duration-300 ${
                    selectedNumber === number
                      ? 'ring-2 lg:ring-4 ring-yellow-400 shadow-xl lg:shadow-2xl shadow-yellow-400/50 scale-105 lg:scale-110'
                      : 'hover:scale-102 lg:hover:scale-105'
                  }`}
                  style={{
                    background: selectedNumber === number 
                      ? 'linear-gradient(145deg, #fbbf24, #f59e0b)'
                      : 'linear-gradient(145deg, #dc2626, #991b1b)'
                  }}
                >
                  <span className="text-white drop-shadow-lg">{number}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Recent Winners Section */}
          <div className="text-center">
            <div className="flex items-center justify-center mb-4">
              <div className="bg-purple-600 rounded-full p-2 mr-2">
                <i className="fas fa-trophy text-white text-sm lg:text-lg"></i>
              </div>
              <h4 className="text-purple-400 font-bold uppercase tracking-wider text-sm lg:text-base">Recent Winners</h4>
            </div>
            <div className="grid grid-cols-3 gap-2 lg:gap-3 justify-items-center">
              {recentWinners.map((number, idx) => (
                <button
                  key={number}
                  onClick={() => handleNumberSelect(number)}
                  className={`roulette-number w-14 h-14 lg:w-16 lg:h-16 rounded-lg font-mono font-bold text-sm lg:text-lg transition-all duration-300 ${
                    selectedNumber === number
                      ? 'ring-2 lg:ring-4 ring-yellow-400 shadow-xl lg:shadow-2xl shadow-yellow-400/50 scale-105 lg:scale-110'
                      : 'hover:scale-102 lg:hover:scale-105'
                  }`}
                  style={{
                    background: selectedNumber === number 
                      ? 'linear-gradient(145deg, #fbbf24, #f59e0b)'
                      : 'linear-gradient(145deg, #8b5cf6, #7c3aed)'
                  }}
                >
                  <span className="text-white drop-shadow-lg">{number}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Professional Number Input Section - Mobile Responsive */}
      <div className="betting-grid rounded-xl p-4 lg:p-6">
        <h3 className="text-base lg:text-lg font-bold text-yellow-400 mb-4 text-center uppercase tracking-widest">Manual Entry</h3>
        <div className="flex flex-col items-center space-y-4 sm:flex-row sm:justify-center sm:space-y-0 sm:space-x-6">
          <div className="text-center">
            <label className="block text-green-400 font-bold mb-2 uppercase text-xs lg:text-sm tracking-wider">Your Number</label>
            <Input
              type="text"
              placeholder="000-999"
              value={selectedNumber}
              onChange={(e) => {
                const value = e.target.value.replace(/\D/g, '').slice(0, 3);
                setSelectedNumber(value);
              }}
              className="w-32 h-14 lg:w-36 lg:h-16 font-mono text-2xl lg:text-3xl text-center bg-black/50 border-2 border-yellow-400 text-yellow-400 rounded-xl shadow-lg focus:ring-4 focus:ring-yellow-400/50 focus:border-yellow-400 mx-auto"
              maxLength={3}
            />
          </div>
          <div className="text-center">
            <label className="block text-green-400 font-bold mb-2 uppercase text-xs lg:text-sm tracking-wider">Bet Amount</label>
            <Input
              type="number"
              placeholder="₹100"
              value={betAmount}
              onChange={(e) => setBetAmount(e.target.value)}
              min="10"
              max="10000"
              className="w-32 h-14 lg:w-36 lg:h-16 text-xl lg:text-2xl text-center bg-black/50 border-2 border-yellow-400 text-yellow-400 rounded-xl shadow-lg focus:ring-4 focus:ring-yellow-400/50 focus:border-yellow-400 mx-auto"
            />
          </div>
        </div>
      </div>

      {/* Professional Bet Placement Section - Mobile Responsive */}
      <div className="casino-table rounded-2xl p-4 lg:p-8 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-green-900/30 via-transparent to-green-900/30"></div>
        <div className="relative z-10">
          {/* Bet Summary Display */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 lg:gap-8 mb-6">
            <div className="text-center">
              <div className="text-xs lg:text-sm text-green-400 uppercase tracking-wider font-bold mb-2">Selected Number</div>
              <div className="text-3xl lg:text-5xl font-mono font-bold text-yellow-400 bg-black/30 rounded-xl p-3 lg:p-4 border-2 border-yellow-400/50">
                {selectedNumber || "---"}
              </div>
            </div>
            <div className="text-center">
              <div className="text-xs lg:text-sm text-green-400 uppercase tracking-wider font-bold mb-2">Bet Type</div>
              <div className="text-lg lg:text-2xl font-bold text-white bg-black/30 rounded-xl p-3 lg:p-4 border-2 border-white/30">
                {getBetTypeName(betType)}
                <div className="text-sm lg:text-lg text-green-400">{getMultiplier(betType)}</div>
              </div>
            </div>
            <div className="text-center">
              <div className="text-xs lg:text-sm text-green-400 uppercase tracking-wider font-bold mb-2">Potential Win</div>
              <div className="text-2xl lg:text-4xl font-bold text-green-400 bg-black/30 rounded-xl p-3 lg:p-4 border-2 border-green-400/50">
                ₹{calculatePotentialWin().toLocaleString()}
              </div>
            </div>
          </div>
          
          {/* Betting Status Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-center space-y-2 sm:space-y-0 sm:space-x-4 lg:space-x-8 py-4 mb-6 border-y border-yellow-400/30">
            <div className="text-yellow-400 font-mono font-bold text-sm lg:text-base">
              Stake: ₹{betAmount || 0}
            </div>
            <div className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse"></div>
            <div className="text-green-400 font-bold text-sm lg:text-base">
              {selectedNumber ? 'Ready to Bet' : 'Select Number'}
            </div>
          </div>

          {/* Place Bet Button */}
          <Button
            onClick={() => placeBetMutation.mutate()}
            disabled={placeBetMutation.isPending || !selectedNumber || !betAmount}
            className="w-full h-16 lg:h-20 text-lg lg:text-2xl font-bold uppercase tracking-widest bg-gradient-to-r from-yellow-400 via-yellow-500 to-yellow-600 hover:from-yellow-300 hover:via-yellow-400 hover:to-yellow-500 text-black shadow-2xl hover:shadow-yellow-400/50 transition-all duration-300 rounded-xl border-4 border-yellow-300 hover:border-yellow-200 disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              background: placeBetMutation.isPending 
                ? 'linear-gradient(45deg, #fbbf24, #f59e0b)' 
                : 'linear-gradient(45deg, #fbbf24, #f59e0b, #d97706)'
            }}
          >
            {placeBetMutation.isPending ? (
              <div className="flex items-center space-x-3">
                <div className="w-5 h-5 lg:w-6 lg:h-6 border-3 border-black border-t-transparent rounded-full animate-spin"></div>
                <span>Placing Bet...</span>
              </div>
            ) : (
              <div className="flex items-center justify-center space-x-2 lg:space-x-3">
                <i className="fas fa-dice text-lg lg:text-2xl"></i>
                <span>Place Bet • ₹{betAmount || 0}</span>
                <i className="fas fa-dice text-lg lg:text-2xl"></i>
              </div>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}