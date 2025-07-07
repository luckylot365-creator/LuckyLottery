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
      {/* Betting Table Header */}
      <div className="bg-gradient-to-r from-casino-gold/20 to-casino-gold/10 rounded-lg p-4 border border-casino-gold/30">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-casino-gold mb-1">Royal Matka Betting Table</h2>
            <p className="text-sm text-gray-300">Select your numbers and place your bets</p>
          </div>
          <div className="text-right">
            <div className="text-sm text-gray-400">Your Balance</div>
            <div className="text-2xl font-bold text-casino-green">₹{user?.balance || '10,000'}</div>
          </div>
        </div>
      </div>

      {/* Chip Selection */}
      <div className="bg-casino-gray/20 rounded-lg p-4 border border-casino-gold/20">
        <h3 className="text-sm font-semibold text-casino-gold mb-3 flex items-center">
          <i className="fas fa-coins mr-2"></i>
          Select Chip Value
        </h3>
        <div className="flex flex-wrap gap-3">
          {chipValues.map((value) => (
            <button
              key={value}
              onClick={() => {
                setSelectedChip(value);
                setBetAmount(value.toString());
              }}
              className={`relative w-16 h-16 rounded-full font-bold text-sm border-2 transition-all duration-300 hover:scale-105 ${
                selectedChip === value
                  ? 'border-casino-gold bg-gradient-to-br from-casino-gold to-yellow-600 text-casino-dark shadow-lg shadow-casino-gold/50'
                  : 'border-casino-gold/50 bg-gradient-to-br from-casino-gray to-casino-dark text-casino-gold hover:border-casino-gold'
              }`}
            >
              ₹{value}
            </button>
          ))}
        </div>
      </div>

      {/* Bet Type Selection */}
      <div className="bg-casino-gray/20 rounded-lg p-4 border border-casino-gold/20">
        <h3 className="text-sm font-semibold text-casino-gold mb-3 flex items-center">
          <i className="fas fa-dice mr-2"></i>
          Bet Type & Payouts
        </h3>
        <div className="grid grid-cols-3 gap-3">
          {[
            { type: "exact", name: "Exact Match", payout: "500x", desc: "Exact 3-digit match" },
            { type: "box", name: "Box Match", payout: "80x", desc: "Any digit combination" },
            { type: "lastDigit", name: "Last Digit", payout: "8x", desc: "Last digit only" }
          ].map(({ type, name, payout, desc }) => (
            <button
              key={type}
              onClick={() => setBetType(type as any)}
              className={`p-4 rounded-lg border-2 transition-all duration-300 text-left ${
                betType === type
                  ? 'border-casino-gold bg-casino-gold/20 shadow-lg'
                  : 'border-casino-gold/30 bg-casino-gray/10 hover:border-casino-gold/60'
              }`}
            >
              <div className="font-bold text-casino-gold">{name}</div>
              <div className="text-2xl font-bold text-casino-green">{payout}</div>
              <div className="text-xs text-gray-400">{desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Quick Number Selection */}
      <div className="grid grid-cols-2 gap-4">
        {/* Hot Numbers */}
        <div className="bg-casino-gray/20 rounded-lg p-4 border border-casino-red/30">
          <h3 className="text-sm font-semibold text-casino-red mb-3 flex items-center">
            <i className="fas fa-fire mr-2"></i>
            Hot Numbers
          </h3>
          <div className="grid grid-cols-4 gap-2">
            {hotNumbers.map((number) => (
              <button
                key={number}
                onClick={() => handleNumberSelect(number)}
                className={`p-3 rounded-lg font-mono font-bold transition-all duration-300 hover:scale-105 ${
                  selectedNumber === number
                    ? 'bg-casino-red text-white shadow-lg'
                    : 'bg-casino-red/20 text-casino-red hover:bg-casino-red/40'
                }`}
              >
                {number}
              </button>
            ))}
          </div>
        </div>

        {/* Recent Winners */}
        <div className="bg-casino-gray/20 rounded-lg p-4 border border-casino-purple/30">
          <h3 className="text-sm font-semibold text-casino-purple mb-3 flex items-center">
            <i className="fas fa-trophy mr-2"></i>
            Recent Winners
          </h3>
          <div className="grid grid-cols-3 gap-2">
            {recentWinners.map((number, idx) => (
              <button
                key={number}
                onClick={() => handleNumberSelect(number)}
                className={`p-3 rounded-lg font-mono font-bold transition-all duration-300 hover:scale-105 ${
                  selectedNumber === number
                    ? 'bg-casino-purple text-white shadow-lg'
                    : 'bg-casino-purple/20 text-casino-purple hover:bg-casino-purple/40'
                }`}
              >
                {number}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Manual Number Input */}
      <div className="bg-casino-gray/20 rounded-lg p-4 border border-casino-gold/20">
        <h3 className="text-sm font-semibold text-casino-gold mb-3 flex items-center">
          <i className="fas fa-keyboard mr-2"></i>
          Enter Your Number
        </h3>
        <div className="flex gap-4">
          <Input
            type="text"
            placeholder="000-999"
            value={selectedNumber}
            onChange={(e) => {
              const value = e.target.value.replace(/\D/g, '').slice(0, 3);
              setSelectedNumber(value);
            }}
            className="font-mono text-2xl text-center bg-casino-dark border-casino-gold/50 text-casino-gold"
            maxLength={3}
          />
          <Input
            type="number"
            placeholder="Bet Amount"
            value={betAmount}
            onChange={(e) => setBetAmount(e.target.value)}
            min="10"
            max="10000"
            className="bg-casino-dark border-casino-gold/50 text-casino-gold"
          />
        </div>
      </div>

      {/* Bet Summary & Place Bet */}
      <div className="bg-gradient-to-r from-casino-gold/10 to-casino-green/10 rounded-lg p-6 border border-casino-gold/30">
        <div className="grid grid-cols-2 gap-6 mb-4">
          <div>
            <div className="text-sm text-gray-400 mb-1">Selected Number</div>
            <div className="text-3xl font-mono font-bold text-casino-gold">
              {selectedNumber || "---"}
            </div>
          </div>
          <div>
            <div className="text-sm text-gray-400 mb-1">Potential Win</div>
            <div className="text-2xl font-bold text-casino-green">
              ₹{calculatePotentialWin().toLocaleString()}
            </div>
          </div>
        </div>
        
        <div className="flex items-center justify-between mb-4 text-sm">
          <span>Bet Type: <span className="text-casino-gold font-semibold">{getBetTypeName(betType)}</span></span>
          <span>Multiplier: <span className="text-casino-green font-semibold">{getMultiplier(betType)}</span></span>
          <span>Stake: <span className="text-casino-purple font-semibold">₹{betAmount || 0}</span></span>
        </div>

        <Button
          onClick={() => placeBetMutation.mutate()}
          disabled={placeBetMutation.isPending || !selectedNumber || !betAmount}
          className="w-full h-14 text-lg font-bold bg-gradient-to-r from-casino-gold to-yellow-600 hover:from-yellow-500 hover:to-casino-gold text-casino-dark shadow-lg hover:shadow-2xl transition-all duration-300"
        >
          {placeBetMutation.isPending ? (
            <div className="flex items-center space-x-2">
              <div className="w-5 h-5 border-2 border-casino-dark border-t-transparent rounded-full animate-spin"></div>
              <span>Placing Bet...</span>
            </div>
          ) : (
            <>
              <i className="fas fa-dice mr-2"></i>
              Place Bet - ₹{betAmount || 0}
            </>
          )}
        </Button>
      </div>
    </div>
  );
}