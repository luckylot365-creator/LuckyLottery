import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { isUnauthorizedError } from "@/lib/authUtils";

export default function BettingPanel() {
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  const [selectedNumber, setSelectedNumber] = useState("");
  const [betAmount, setBetAmount] = useState("");
  const [betType, setBetType] = useState<"exact" | "box" | "lastDigit">("exact");

  // Fetch current draw
  const { data: currentDraw } = useQuery({
    queryKey: ["/api/draws/current"],
  });

  // Popular numbers for quick selection
  const popularNumbers = ["123", "456", "789", "000", "111", "222", "333", "555"];

  // Place bet mutation
  const placeBetMutation = useMutation({
    mutationFn: async () => {
      if (!currentDraw?.id) {
        throw new Error("No active draw available");
      }
      
      if (!selectedNumber || selectedNumber.length !== 3) {
        throw new Error("Please enter a valid 3-digit number");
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
        description: "Your bet has been recorded for the draw.",
      });
      setSelectedNumber("");
      setBetAmount("");
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      queryClient.invalidateQueries({ queryKey: ["/api/bets/active"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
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
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleNumberSelect = (number: string) => {
    setSelectedNumber(number);
  };

  const handleCustomNumberChange = (value: string) => {
    const numericValue = value.replace(/\D/g, '').slice(0, 3);
    setSelectedNumber(numericValue);
  };

  const calculatePotentialWin = () => {
    if (!betAmount) return 0;
    const amount = parseFloat(betAmount);
    let multiplier = 1;
    
    switch (betType) {
      case "exact":
        multiplier = 500;
        break;
      case "box":
        multiplier = 80;
        break;
      case "lastDigit":
        multiplier = 8;
        break;
    }
    
    return amount * multiplier;
  };

  return (
    <Card className="casino-card border-casino-gold/30">
      <CardHeader>
        <CardTitle className="text-xl font-playfair font-semibold text-casino-gold flex items-center">
          <i className="fas fa-dice text-casino-gold mr-2"></i>
          Place Your Bets
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        
        {/* Betting Types */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gradient-to-br from-casino-red/20 to-casino-red/10 border border-casino-red/30 rounded-lg p-4">
            <div className="text-center">
              <i className="fas fa-bullseye text-casino-red text-2xl mb-2"></i>
              <h4 className="font-semibold text-casino-red mb-1">Exact Number</h4>
              <p className="text-xs text-gray-400 mb-2">Match exact sequence</p>
              <div className="text-2xl font-bold text-casino-gold">500x</div>
              <div className="text-xs text-gray-300">Payout</div>
            </div>
          </div>
          
          <div className="bg-gradient-to-br from-casino-green/20 to-casino-green/10 border border-casino-green/30 rounded-lg p-4">
            <div className="text-center">
              <i className="fas fa-cubes text-casino-green text-2xl mb-2"></i>
              <h4 className="font-semibold text-casino-green mb-1">Box Match</h4>
              <p className="text-xs text-gray-400 mb-2">Any arrangement</p>
              <div className="text-2xl font-bold text-casino-gold">80x</div>
              <div className="text-xs text-gray-300">Payout</div>
            </div>
          </div>
          
          <div className="bg-gradient-to-br from-casino-purple/20 to-casino-purple/10 border border-casino-purple/30 rounded-lg p-4">
            <div className="text-center">
              <i className="fas fa-hashtag text-casino-purple text-2xl mb-2"></i>
              <h4 className="font-semibold text-casino-purple mb-1">Last Digit</h4>
              <p className="text-xs text-gray-400 mb-2">Match final digit</p>
              <div className="text-2xl font-bold text-casino-gold">8x</div>
              <div className="text-xs text-gray-300">Payout</div>
            </div>
          </div>
        </div>

        {/* Popular Numbers */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Quick Select Numbers
          </label>
          <div className="grid grid-cols-4 gap-2">
            {popularNumbers.map((number) => (
              <button
                key={number}
                onClick={() => handleNumberSelect(number)}
                className={`bet-number bg-casino-gray hover:bg-casino-gold/20 border border-casino-gold/30 rounded-lg p-3 text-center font-mono font-semibold transition-all ${
                  selectedNumber === number ? 'bg-casino-gold/30 border-casino-gold' : ''
                }`}
              >
                <div className="text-casino-gold">{number}</div>
                <div className="text-xs text-gray-400 mt-1">
                  {number === "000" ? "Triple" : number === "123" ? "Popular" : "Lucky"}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Custom Number Input */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Custom Number (000-999)
            </label>
            <Input
              type="text"
              placeholder="Enter 3-digit number"
              value={selectedNumber}
              onChange={(e) => handleCustomNumberChange(e.target.value)}
              className="bg-casino-gray border-casino-gold/30 text-white font-mono text-center text-lg"
              maxLength={3}
            />
          </div>
          <div className="sm:w-32">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Bet Amount
            </label>
            <Input
              type="number"
              placeholder="₹10-10,000"
              value={betAmount}
              onChange={(e) => setBetAmount(e.target.value)}
              className="bg-casino-gray border-casino-gold/30 text-white text-center"
              min={10}
              max={10000}
            />
          </div>
        </div>

        {/* Bet Type Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Bet Type
          </label>
          <div className="grid grid-cols-3 gap-2">
            <label className={`flex items-center space-x-2 bg-casino-gray/50 rounded-lg p-3 cursor-pointer transition-colors ${
              betType === "exact" ? "bg-casino-red/20 border border-casino-red/50" : "hover:bg-casino-red/20"
            }`}>
              <input
                type="radio"
                name="betType"
                value="exact"
                checked={betType === "exact"}
                onChange={(e) => setBetType(e.target.value as "exact")}
                className="text-casino-red focus:ring-casino-red"
              />
              <span className="text-sm">Exact (500x)</span>
            </label>
            <label className={`flex items-center space-x-2 bg-casino-gray/50 rounded-lg p-3 cursor-pointer transition-colors ${
              betType === "box" ? "bg-casino-green/20 border border-casino-green/50" : "hover:bg-casino-green/20"
            }`}>
              <input
                type="radio"
                name="betType"
                value="box"
                checked={betType === "box"}
                onChange={(e) => setBetType(e.target.value as "box")}
                className="text-casino-green focus:ring-casino-green"
              />
              <span className="text-sm">Box (80x)</span>
            </label>
            <label className={`flex items-center space-x-2 bg-casino-gray/50 rounded-lg p-3 cursor-pointer transition-colors ${
              betType === "lastDigit" ? "bg-casino-purple/20 border border-casino-purple/50" : "hover:bg-casino-purple/20"
            }`}>
              <input
                type="radio"
                name="betType"
                value="lastDigit"
                checked={betType === "lastDigit"}
                onChange={(e) => setBetType(e.target.value as "lastDigit")}
                className="text-casino-purple focus:ring-casino-purple"
              />
              <span className="text-sm">Last Digit (8x)</span>
            </label>
          </div>
        </div>

        {/* Potential Win Display */}
        {betAmount && selectedNumber && (
          <div className="bg-casino-gray/30 rounded-lg p-4 text-center">
            <div className="text-sm text-gray-400 mb-1">Potential Win</div>
            <div className="text-2xl font-bold text-casino-gold">
              ₹{calculatePotentialWin().toLocaleString()}
            </div>
          </div>
        )}

        {/* Place Bet Button */}
        <Button
          onClick={() => placeBetMutation.mutate()}
          disabled={
            !selectedNumber || 
            !betAmount || 
            placeBetMutation.isPending ||
            parseFloat(betAmount) > parseFloat(user?.balance || "0")
          }
          className="w-full bg-gradient-to-r from-casino-gold to-yellow-500 hover:from-yellow-500 hover:to-casino-gold text-casino-dark font-semibold py-4 rounded-lg transition-all transform hover:scale-105 shadow-lg"
        >
          {placeBetMutation.isPending ? (
            <i className="fas fa-spinner fa-spin mr-2"></i>
          ) : (
            <i className="fas fa-chips mr-2"></i>
          )}
          {placeBetMutation.isPending ? "Placing Bet..." : "Place Bet"}
        </Button>

        {parseFloat(betAmount || "0") > parseFloat(user?.balance || "0") && (
          <p className="text-casino-red text-sm text-center">
            Insufficient balance. Your current balance is ₹{parseFloat(user?.balance || "0").toLocaleString()}
          </p>
        )}
        
      </CardContent>
    </Card>
  );
}
