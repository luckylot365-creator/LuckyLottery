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
  const [currentStep, setCurrentStep] = useState<"number" | "betType" | "amount">("number");
  const [selectedNumber, setSelectedNumber] = useState("");
  const [selectedBetType, setSelectedBetType] = useState<"exact" | "box" | "digit">("exact");
  const [selectedAmount, setSelectedAmount] = useState("");
  const [numberInput, setNumberInput] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const betMultipliers = {
    exact: 500,
    box: 80,
    digit: 8
  };

  // Step 1: Select number
  const selectNumber = (number: string) => {
    setSelectedNumber(number);
    setCurrentStep("betType");
  };

  // Step 2: Select bet type  
  const selectBetType = (betType: "exact" | "box" | "digit") => {
    setSelectedBetType(betType);
    setCurrentStep("amount");
  };

  // Step 3: Add complete bet
  const addCompleteBet = () => {
    const amount = parseInt(selectedAmount);
    if (!amount || amount <= 0 || amount > 2000) {
      toast({
        title: "Invalid Amount",
        description: "Enter amount between 1-2000",
        variant: "destructive",
      });
      return;
    }

    if (bets.some(bet => bet.number === selectedNumber)) {
      toast({
        title: "Number Already Added",
        description: `Number ${selectedNumber} is already in your bet list`,
        variant: "destructive",
      });
      return;
    }

    const newBet: BetConfig = {
      id: Date.now().toString(),
      number: selectedNumber,
      betType: selectedBetType,
      amount: amount,
      potentialWin: amount * betMultipliers[selectedBetType]
    };

    setBets([...bets, newBet]);
    
    // Reset for next bet
    setCurrentStep("number");
    setSelectedNumber("");
    setSelectedBetType("exact");
    setSelectedAmount("");
    setNumberInput("");

    toast({
      title: "Bet Added",
      description: `Number ${selectedNumber} added to your bets`,
    });
  };

  // Add number from input
  const addNumberFromInput = () => {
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
    selectNumber(number);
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
        Enter Your Lucky Number
      </h2>
      
      {/* Step 1: Number Selection - Always visible */}
      <div className="bg-casino-dark/60 p-4 rounded-lg border border-casino-gold/20">
        <h3 className="text-lg font-semibold text-casino-gold mb-4">
          Step 1: Choose Your Lucky Number (0-999)
        </h3>
        
        {/* Manual Input */}
        <div className="flex gap-3 mb-4">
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
            onClick={addNumberFromInput}
            className="bg-gradient-to-r from-casino-gold to-yellow-600 hover:from-yellow-400 hover:to-casino-gold text-casino-dark font-bold px-6"
          >
            Select
          </Button>
        </div>

        {/* Quick Popular Numbers */}
        <div>
          <p className="text-casino-gold mb-3">Or click a popular number:</p>
          <div className="grid grid-cols-6 gap-2">
            {['000', '001', '123', '456', '789', '999'].map((num) => (
              <Button
                key={num}
                onClick={() => selectNumber(num)}
                className="bg-gradient-to-b from-casino-gold to-yellow-600 hover:from-yellow-400 hover:to-casino-gold text-casino-dark font-bold"
              >
                {num}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* Step 2: Bet Type Selection - Only shows after number selected */}
      {currentStep === "betType" && (
        <div className="bg-casino-dark/60 p-4 rounded-lg border border-casino-gold/20">
          <h3 className="text-lg font-semibold text-casino-gold mb-4">
            Step 2: Choose Bet Type for Number {selectedNumber}
          </h3>
          <div className="space-y-3">
            <Button
              onClick={() => selectBetType("exact")}
              className="w-full p-4 text-left bg-casino-dark/40 hover:bg-casino-gold/20 border border-casino-gold/30 text-white"
            >
              <div className="flex justify-between items-center">
                <div>
                  <div className="font-semibold">Exact Match</div>
                  <div className="text-sm text-gray-400">Number must match exactly</div>
                </div>
                <div className="font-bold text-casino-gold text-lg">500x</div>
              </div>
            </Button>
            
            <Button
              onClick={() => selectBetType("box")}
              className="w-full p-4 text-left bg-casino-dark/40 hover:bg-casino-gold/20 border border-casino-gold/30 text-white"
            >
              <div className="flex justify-between items-center">
                <div>
                  <div className="font-semibold">Box Match</div>
                  <div className="text-sm text-gray-400">Digits in any order</div>
                </div>
                <div className="font-bold text-casino-gold text-lg">80x</div>
              </div>
            </Button>
            
            <Button
              onClick={() => selectBetType("digit")}
              className="w-full p-4 text-left bg-casino-dark/40 hover:bg-casino-gold/20 border border-casino-gold/30 text-white"
            >
              <div className="flex justify-between items-center">
                <div>
                  <div className="font-semibold">Last Digit Match</div>
                  <div className="text-sm text-gray-400">Last digit must match</div>
                </div>
                <div className="font-bold text-casino-gold text-lg">8x</div>
              </div>
            </Button>
          </div>
        </div>
      )}

      {/* Step 3: Amount Selection - Only shows after bet type selected */}
      {currentStep === "amount" && (
        <div className="bg-casino-dark/60 p-4 rounded-lg border border-casino-gold/20">
          <h3 className="text-lg font-semibold text-casino-gold mb-4">
            Step 3: Enter Bet Amount for {selectedNumber} ({selectedBetType === "exact" ? "Exact" : selectedBetType === "box" ? "Box" : "Last Digit"} Match)
          </h3>
          <div className="space-y-4">
            <Input
              type="number"
              placeholder="Enter amount (Max ₹2000)"
              value={selectedAmount}
              onChange={(e) => setSelectedAmount(e.target.value)}
              max="2000"
              min="1"
              className="bg-casino-dark/80 border-casino-gold/50 text-white placeholder-gray-400 text-lg p-4"
            />
            
            {/* Quick amount buttons */}
            <div className="grid grid-cols-4 gap-2">
              {[10, 50, 100, 500].map((amount) => (
                <Button
                  key={amount}
                  onClick={() => setSelectedAmount(amount.toString())}
                  className="bg-casino-dark/40 hover:bg-casino-gold/20 border border-casino-gold/30 text-white"
                >
                  ₹{amount}
                </Button>
              ))}
            </div>

            {/* Potential win display */}
            {selectedAmount && parseInt(selectedAmount) > 0 && (
              <div className="bg-casino-green/20 p-4 rounded border border-casino-green/50 text-center">
                <p className="text-casino-green font-semibold">Potential Win:</p>
                <p className="text-casino-green font-bold text-2xl">
                  ₹{(parseInt(selectedAmount) * betMultipliers[selectedBetType]).toLocaleString()}
                </p>
              </div>
            )}

            <Button
              onClick={addCompleteBet}
              className="w-full bg-gradient-to-r from-casino-green to-green-600 hover:from-green-500 hover:to-casino-green text-white font-bold text-lg py-4"
            >
              Add This Bet
            </Button>
          </div>
        </div>
      )}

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