import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";

interface BettingPanelProps {
  currentDraw?: any;
}

export default function BettingPanel({ currentDraw }: BettingPanelProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedNumber, setSelectedNumber] = useState("");
  const [betType, setBetType] = useState<"exact" | "box" | "lastDigit">("exact");
  const [betAmount, setBetAmount] = useState("");

  // Bet type information
  const betTypeInfo = {
    exact: { label: "Exact Match", multiplier: 500, description: "Number must match exactly" },
    box: { label: "Box Match", multiplier: 80, description: "Any permutation of digits" },
    lastDigit: { label: "Last Digit", multiplier: 8, description: "Last digit must match" }
  };

  // Chip values for quick selection
  const chipValues = [50, 100, 250, 500, 1000, 2000];

  // Hot numbers from recent results
  const hotNumbers = ["123", "456", "789", "234", "567", "890"];
  const recentWinning = ["724", "156", "892", "347", "691", "285"];

  const placeBetMutation = useMutation({
    mutationFn: async (betData: any) => {
      return await apiRequest("/api/bets", {
        method: "POST",
        body: JSON.stringify(betData),
      });
    },
    onSuccess: () => {
      toast({
        title: "Bet Placed Successfully!",
        description: `₹${betAmount} bet on ${selectedNumber} (${betTypeInfo[betType].label})`,
      });
      setSelectedNumber("");
      setBetAmount("");
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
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

  const calculatePotentialWin = () => {
    const amount = parseFloat(betAmount) || 0;
    return amount * betTypeInfo[betType].multiplier;
  };

  const handlePlaceBet = () => {
    if (!selectedNumber || !betAmount || !currentDraw) {
      toast({
        title: "Invalid Bet",
        description: "Please select a number and enter bet amount",
        variant: "destructive",
      });
      return;
    }

    const amount = parseFloat(betAmount);
    if (amount < 1 || amount > 2000) {
      toast({
        title: "Invalid Amount",
        description: "Bet amount must be between ₹1 and ₹2000",
        variant: "destructive",
      });
      return;
    }

    placeBetMutation.mutate({
      drawId: currentDraw.id,
      number: selectedNumber,
      betType,
      amount: betAmount,
    });
  };

  return (
    <div className="space-y-6">
      {/* Professional Casino Header */}
      <div className="text-center">
        <h2 className="text-2xl font-bold neon-glow mb-2">Royal Betting Table</h2>
        <p className="text-gray-300 text-sm">Place your bets • Max: ₹2,000 per bet</p>
      </div>

      {/* Professional Chip Selection */}
      <div className="metawin-card p-6">
        <h3 className="text-lg font-semibold gold-text mb-4 flex items-center">
          <i className="fas fa-poker-chip mr-2"></i>
          Select Chip Value
        </h3>
        <div className="grid grid-cols-3 gap-3">
          {chipValues.map((value) => (
            <button
              key={value}
              onClick={() => setBetAmount(value.toString())}
              className={`casino-chip h-16 w-16 mx-auto rounded-full flex items-center justify-center text-casino-dark font-bold text-sm transition-all duration-200 hover:scale-110 hover:shadow-2xl ${
                betAmount === value.toString() ? 'ring-4 ring-yellow-400' : ''
              }`}
              style={{
                background: value <= 250 ? 
                  'linear-gradient(135deg, #ef4444 0%, #dc2626 50%, #b91c1c 100%)' :
                  value <= 1000 ?
                  'linear-gradient(135deg, #3b82f6 0%, #2563eb 50%, #1d4ed8 100%)' :
                  'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 50%, #6d28d9 100%)'
              }}
            >
              ₹{value}
            </button>
          ))}
        </div>
      </div>

      {/* Professional Bet Type Selection */}
      <div className="metawin-card p-6">
        <h3 className="text-lg font-semibold gold-text mb-4 flex items-center">
          <i className="fas fa-cogs mr-2"></i>
          Bet Type
        </h3>
        <div className="grid grid-cols-1 gap-3">
          {Object.entries(betTypeInfo).map(([type, info]) => (
            <button
              key={type}
              onClick={() => setBetType(type as any)}
              className={`metawin-button-secondary p-4 rounded-lg text-left transition-all duration-200 ${
                betType === type ? 'ring-2 ring-casino-gold bg-casino-gold/10' : ''
              }`}
            >
              <div className="flex justify-between items-center">
                <div>
                  <div className="font-semibold text-white">{info.label}</div>
                  <div className="text-xs text-gray-400">{info.description}</div>
                </div>
                <div className="text-casino-gold font-bold text-lg">{info.multiplier}x</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Quick Pick Numbers */}
      <div className="metawin-card p-6">
        <h3 className="text-lg font-semibold gold-text mb-4 flex items-center">
          <i className="fas fa-fire mr-2"></i>
          Quick Pick
        </h3>
        
        <div className="space-y-4">
          <div>
            <h4 className="text-sm font-semibold text-casino-red mb-2">Hot Numbers</h4>
            <div className="grid grid-cols-6 gap-2">
              {hotNumbers.map((number) => (
                <button
                  key={number}
                  onClick={() => setSelectedNumber(number)}
                  className={`number-button h-12 rounded-lg font-mono font-bold transition-all duration-200 hover:scale-105 ${
                    selectedNumber === number ? 'ring-2 ring-casino-gold' : ''
                  }`}
                >
                  {number}
                </button>
              ))}
            </div>
          </div>
          
          <div>
            <h4 className="text-sm font-semibold text-casino-purple mb-2">Recent Winning</h4>
            <div className="grid grid-cols-6 gap-2">
              {recentWinning.map((number) => (
                <button
                  key={number}
                  onClick={() => setSelectedNumber(number)}
                  className={`number-button h-12 rounded-lg font-mono font-bold transition-all duration-200 hover:scale-105 ${
                    selectedNumber === number ? 'ring-2 ring-casino-gold' : ''
                  }`}
                >
                  {number}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Manual Number Entry */}
      <div className="metawin-card p-6">
        <h3 className="text-lg font-semibold gold-text mb-4 flex items-center">
          <i className="fas fa-keyboard mr-2"></i>
          Manual Entry
        </h3>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Choose Your Number (000-999)
            </label>
            <Input
              type="text"
              placeholder="Enter 3-digit number"
              value={selectedNumber}
              onChange={(e) => {
                const value = e.target.value.replace(/\D/g, '').slice(0, 3);
                setSelectedNumber(value);
              }}
              className="metawin-input text-center font-mono text-xl h-14"
              maxLength={3}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Bet Amount (₹1 - ₹2,000)
            </label>
            <Input
              type="number"
              placeholder="Enter amount"
              value={betAmount}
              onChange={(e) => setBetAmount(e.target.value)}
              min="1"
              max="2000"
              className="metawin-input text-center font-mono text-xl h-14"
            />
          </div>
        </div>
      </div>

      {/* Bet Summary & Placement */}
      {selectedNumber && betAmount && (
        <div className="metawin-card p-6 border-casino-gold">
          <h3 className="text-lg font-semibold gold-text mb-4 flex items-center">
            <i className="fas fa-receipt mr-2"></i>
            Bet Summary
          </h3>
          
          <div className="space-y-3 mb-6">
            <div className="flex justify-between">
              <span className="text-gray-300">Number:</span>
              <Badge className="bg-casino-gold text-casino-dark font-mono text-lg px-3 py-1">
                {selectedNumber.padStart(3, '0')}
              </Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-300">Bet Type:</span>
              <span className="text-white font-semibold">{betTypeInfo[betType].label}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-300">Amount:</span>
              <span className="text-casino-gold font-bold">₹{betAmount}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-300">Potential Win:</span>
              <span className="text-casino-green font-bold text-lg">₹{calculatePotentialWin().toLocaleString()}</span>
            </div>
          </div>
          
          <Button
            onClick={handlePlaceBet}
            disabled={placeBetMutation.isPending || !currentDraw}
            className="metawin-button-primary w-full h-14 text-lg font-bold"
          >
            {placeBetMutation.isPending ? (
              <>
                <i className="fas fa-spinner fa-spin mr-2"></i>
                Placing Bet...
              </>
            ) : (
              <>
                <i className="fas fa-dice mr-2"></i>
                Place Bet
              </>
            )}
          </Button>
          
          <p className="text-xs text-gray-400 text-center mt-3">
            Your Balance: ₹{user?.balance || '0'} • Draw closes in 6h 23m
          </p>
        </div>
      )}
    </div>
  );
}