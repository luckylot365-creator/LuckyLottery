import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";

interface BetConfig {
  id: string;
  number: string;
  betType: "exact" | "box" | "digit";
  amount: number;
  potentialWin: number;
}

export default function SimpleBetting() {
  const [bets, setBets] = useState<BetConfig[]>([]);
  const [numberInput, setNumberInput] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const betMultipliers = {
    exact: 500,
    box: 80,
    digit: 8
  };

  // Add a number to bet on
  const addNumber = () => {
    const num = parseInt(numberInput);
    if (!numberInput || isNaN(num) || num < 0 || num > 999) {
      toast({
        title: "Invalid Number",
        description: "Enter a number between 0-999",
        variant: "destructive",
      });
      return;
    }

    const number = num.toString().padStart(3, '0');
    
    if (bets.some(bet => bet.number === number)) {
      toast({
        title: "Number Already Added",
        description: `Number ${number} is already in your list`,
        variant: "destructive",
      });
      return;
    }

    const newBet: BetConfig = {
      id: Date.now().toString(),
      number,
      betType: "exact",
      amount: 0,
      potentialWin: 0
    };

    setBets([...bets, newBet]);
    setNumberInput("");
  };

  // Update bet type
  const updateBetType = (id: string, betType: "exact" | "box" | "digit") => {
    setBets(bets.map(bet => {
      if (bet.id === id) {
        const potentialWin = bet.amount * betMultipliers[betType];
        return { ...bet, betType, potentialWin };
      }
      return bet;
    }));
  };

  // Update bet amount
  const updateAmount = (id: string, amount: number) => {
    setBets(bets.map(bet => {
      if (bet.id === id) {
        const potentialWin = amount * betMultipliers[bet.betType];
        return { ...bet, amount, potentialWin };
      }
      return bet;
    }));
  };

  // Remove bet
  const removeBet = (id: string) => {
    setBets(bets.filter(bet => bet.id !== id));
  };

  // Submit all bets
  const submitBetsMutation = useMutation({
    mutationFn: async () => {
      const validBets = bets.filter(bet => bet.amount > 0);
      if (validBets.length === 0) {
        throw new Error("No valid bets to submit");
      }

      for (const bet of validBets) {
        await apiRequest({
          url: "/api/bets",
          method: "POST",
          body: {
            betNumber: bet.number,
            betType: bet.betType,
            amount: bet.amount.toString(),
            potentialWin: bet.potentialWin.toString()
          }
        });
      }
    },
    onSuccess: () => {
      toast({
        title: "Bets Placed Successfully",
        description: `${bets.filter(bet => bet.amount > 0).length} bets placed`,
      });
      setBets([]);
      queryClient.invalidateQueries({ queryKey: ["/api/bets/active"] });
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
        title: "Error",
        description: error.message || "Failed to place bets",
        variant: "destructive",
      });
    },
  });

  return (
    <div className="space-y-6 p-6 bg-gradient-to-br from-casino-gray/40 via-casino-dark/60 to-casino-gray/40 rounded-xl border border-casino-gold/30">
      <h2 className="text-2xl font-bold text-casino-gold text-center">
        Place Your Bets
      </h2>
      
      {/* Add Number Section */}
      <div className="bg-casino-dark/60 p-4 rounded-lg border border-casino-gold/20">
        <h3 className="text-lg font-semibold text-casino-gold mb-4">
          1. Select Number (0-999)
        </h3>
        <div className="flex gap-3">
          <Input
            type="number"
            placeholder="Enter number (e.g. 123)"
            value={numberInput}
            onChange={(e) => setNumberInput(e.target.value)}
            max="999"
            min="0"
            className="bg-casino-dark/80 border-casino-gold/50 text-white placeholder-gray-400"
          />
          <Button
            onClick={addNumber}
            className="bg-gradient-to-r from-casino-gold to-yellow-600 hover:from-yellow-400 hover:to-casino-gold text-casino-dark font-bold px-6"
          >
            Add Number
          </Button>
        </div>
      </div>

      {/* Quick Popular Numbers */}
      <div className="bg-casino-dark/60 p-4 rounded-lg border border-casino-gold/20">
        <h3 className="text-lg font-semibold text-casino-gold mb-4">
          Or Choose Popular Numbers:
        </h3>
        <div className="grid grid-cols-6 gap-2">
          {['000', '001', '123', '456', '789', '999'].map((num) => (
            <Button
              key={num}
              onClick={() => {
                const number = num;
                
                if (bets.some(bet => bet.number === number)) {
                  toast({
                    title: "Number Already Added",
                    description: `Number ${number} is already in your list`,
                    variant: "destructive",
                  });
                  return;
                }

                const newBet: BetConfig = {
                  id: Date.now().toString(),
                  number,
                  betType: "exact",
                  amount: 0,
                  potentialWin: 0
                };

                setBets([...bets, newBet]);
              }}
              className="bg-gradient-to-b from-casino-gold to-yellow-600 hover:from-yellow-400 hover:to-casino-gold text-casino-dark font-bold"
            >
              {num}
            </Button>
          ))}
        </div>
      </div>

      {/* Bet Configuration */}
      {bets.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-casino-gold">
            2. Configure Your Bets:
          </h3>
          
          {bets.map((bet) => (
            <div key={bet.id} className="bg-casino-dark/60 p-4 rounded-lg border border-casino-gold/20">
              <div className="flex justify-between items-center mb-4">
                <h4 className="text-xl font-bold text-casino-gold">
                  Number: {bet.number}
                </h4>
                <Button
                  onClick={() => removeBet(bet.id)}
                  variant="destructive"
                  size="sm"
                >
                  Remove
                </Button>
              </div>

              {/* Step 1: Choose Bet Type */}
              <div className="mb-4">
                <p className="text-casino-gold font-semibold mb-3">
                  Step 1: Choose Bet Type
                </p>
                <div className="space-y-2">
                  <label className="flex items-center gap-3 cursor-pointer bg-casino-dark/40 p-3 rounded">
                    <input
                      type="radio"
                      name={`betType-${bet.id}`}
                      checked={bet.betType === "exact"}
                      onChange={() => updateBetType(bet.id, "exact")}
                    />
                    <span className="text-white font-semibold">Exact Match - Win 500x your bet</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer bg-casino-dark/40 p-3 rounded">
                    <input
                      type="radio"
                      name={`betType-${bet.id}`}
                      checked={bet.betType === "box"}
                      onChange={() => updateBetType(bet.id, "box")}
                    />
                    <span className="text-white font-semibold">Box Match - Win 80x your bet</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer bg-casino-dark/40 p-3 rounded">
                    <input
                      type="radio"
                      name={`betType-${bet.id}`}
                      checked={bet.betType === "digit"}
                      onChange={() => updateBetType(bet.id, "digit")}
                    />
                    <span className="text-white font-semibold">Last Digit - Win 8x your bet</span>
                  </label>
                </div>
              </div>

              {/* Step 2: Enter Amount */}
              <div className="mb-4">
                <p className="text-casino-gold font-semibold mb-3">
                  Step 2: Enter Bet Amount (Max ₹2000)
                </p>
                <Input
                  type="number"
                  placeholder="Enter amount"
                  value={bet.amount || ""}
                  onChange={(e) => updateAmount(bet.id, parseInt(e.target.value) || 0)}
                  max="2000"
                  min="1"
                  className="bg-casino-dark/80 border-casino-gold/50 text-white placeholder-gray-400 text-lg p-4"
                />
              </div>

              {/* Potential Win */}
              {bet.amount > 0 && (
                <div className="bg-casino-green/20 p-4 rounded border border-casino-green/50 text-center">
                  <p className="text-casino-green font-semibold">Potential Win:</p>
                  <p className="text-casino-green font-bold text-2xl">₹{bet.potentialWin.toLocaleString()}</p>
                </div>
              )}
            </div>
          ))}

          {/* Submit Button */}
          <Button
            onClick={() => submitBetsMutation.mutate()}
            disabled={submitBetsMutation.isPending || bets.every(bet => bet.amount === 0)}
            className="w-full bg-gradient-to-r from-casino-green to-green-600 hover:from-green-500 hover:to-casino-green text-white font-bold text-lg py-4"
          >
            {submitBetsMutation.isPending ? "Placing Bets..." : "Place All Bets"}
          </Button>
        </div>
      )}
    </div>
  );
}