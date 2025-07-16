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
    <div className="w-full max-w-6xl mx-auto">
      {/* Professional Casino Header */}
      <div className="bg-gradient-to-r from-casino-gray/20 via-casino-dark/40 to-casino-gray/20 backdrop-blur-sm border border-casino-gold/30 rounded-t-3xl p-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-casino-gold/5 via-transparent to-casino-purple/5"></div>
        <div className="relative z-10 text-center">
          <h2 className="text-3xl font-bold text-casino-gold mb-2 tracking-wide">Royal Matka Betting</h2>
          <p className="text-gray-300 text-lg">Select Numbers • Choose Bet Type • Win Big</p>
        </div>
      </div>

      {/* Main Betting Panel */}
      <div className="bg-gradient-to-br from-green-900/40 via-green-800/60 to-green-900/40 backdrop-blur border-x border-casino-gold/30 p-8 relative">
        {/* Casino Table Pattern */}
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_50%_50%,rgba(212,175,55,0.1),transparent_70%)]"></div>
        
        {/* Number Selection Area */}
        <div className="relative z-10 space-y-6">
          <div className="bg-gradient-to-br from-casino-dark/80 via-casino-gray/60 to-casino-dark/80 rounded-2xl p-6 border border-casino-gold/40 shadow-2xl">
            <h3 className="text-2xl font-bold text-casino-gold mb-6 text-center flex items-center justify-center">
              <span className="w-8 h-8 bg-casino-gold rounded-full flex items-center justify-center text-casino-dark font-bold mr-3">1</span>
              Select Your Lucky Number
            </h3>
            
            {/* Manual Input */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
              <div>
                <label className="block text-casino-gold font-semibold mb-3 text-lg">Enter Number (000-999):</label>
                <div className="flex gap-3">
                  <Input
                    type="number"
                    placeholder="e.g. 123"
                    value={numberInput}
                    onChange={(e) => setNumberInput(e.target.value)}
                    max="999"
                    min="0"
                    className="bg-casino-dark/90 border-2 border-casino-gold/50 text-white placeholder-gray-400 text-xl p-4 rounded-xl focus:border-casino-gold"
                  />
                  <Button
                    onClick={addNumber}
                    className="bg-gradient-to-r from-casino-gold to-yellow-500 hover:from-yellow-400 hover:to-casino-gold text-casino-dark font-bold px-8 py-4 rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200"
                  >
                    Add Number
                  </Button>
                </div>
              </div>
              
              {/* Quick Select */}
              <div>
                <label className="block text-casino-gold font-semibold mb-3 text-lg">Quick Select Popular Numbers:</label>
                <div className="grid grid-cols-3 gap-2">
                  {['000', '123', '456', '789', '999', '777'].map((num) => (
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
                      className="bg-gradient-to-b from-casino-gold to-yellow-600 hover:from-yellow-400 hover:to-casino-gold text-casino-dark font-bold py-3 rounded-lg shadow-md hover:shadow-lg transform hover:scale-105 transition-all duration-200"
                    >
                      {num}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Bet Configuration Cards */}
          {bets.length > 0 && (
            <div className="space-y-6">
              <h3 className="text-2xl font-bold text-casino-gold text-center flex items-center justify-center">
                <span className="w-8 h-8 bg-casino-gold rounded-full flex items-center justify-center text-casino-dark font-bold mr-3">2</span>
                Configure Your Bets
              </h3>
              
              {bets.map((bet) => (
                <div key={bet.id} className="bg-gradient-to-br from-casino-dark/90 via-casino-gray/70 to-casino-dark/90 rounded-2xl p-6 border border-casino-gold/40 shadow-2xl">
                  <div className="flex justify-between items-center mb-6">
                    <div className="flex items-center">
                      <div className="w-16 h-16 bg-gradient-to-br from-casino-gold to-yellow-600 rounded-full flex items-center justify-center mr-4 shadow-lg">
                        <span className="text-casino-dark font-bold text-xl">{bet.number}</span>
                      </div>
                      <div>
                        <h4 className="text-2xl font-bold text-casino-gold">Number {bet.number}</h4>
                        <p className="text-gray-300">Configure bet type and amount</p>
                      </div>
                    </div>
                    <Button
                      onClick={() => removeBet(bet.id)}
                      variant="destructive"
                      size="sm"
                      className="bg-red-600 hover:bg-red-700"
                    >
                      Remove
                    </Button>
                  </div>

                  <div className="space-y-6">
                    {/* Step 1: Choose Bet Type */}
                    <div className="bg-casino-dark/60 rounded-xl p-5 border border-casino-gold/30">
                      <h5 className="text-casino-gold font-bold text-lg mb-4 flex items-center">
                        <span className="w-6 h-6 bg-casino-gold rounded-full flex items-center justify-center text-casino-dark font-bold mr-3 text-sm">1</span>
                        Choose Bet Type
                      </h5>
                      <div className="space-y-3">
                        <label className="flex items-center gap-4 cursor-pointer bg-gradient-to-r from-casino-red/20 to-red-800/20 p-4 rounded-lg border border-casino-red/30 hover:border-casino-red/60 transition-all">
                          <input
                            type="radio"
                            name={`betType-${bet.id}`}
                            checked={bet.betType === "exact"}
                            onChange={() => updateBetType(bet.id, "exact")}
                            className="w-5 h-5"
                          />
                          <div>
                            <span className="text-white font-bold text-lg">Exact Match</span>
                            <p className="text-casino-red font-semibold">Win 500x your bet amount</p>
                          </div>
                        </label>
                        <label className="flex items-center gap-4 cursor-pointer bg-gradient-to-r from-casino-green/20 to-green-800/20 p-4 rounded-lg border border-casino-green/30 hover:border-casino-green/60 transition-all">
                          <input
                            type="radio"
                            name={`betType-${bet.id}`}
                            checked={bet.betType === "box"}
                            onChange={() => updateBetType(bet.id, "box")}
                            className="w-5 h-5"
                          />
                          <div>
                            <span className="text-white font-bold text-lg">Box Match</span>
                            <p className="text-casino-green font-semibold">Win 80x your bet amount</p>
                          </div>
                        </label>
                        <label className="flex items-center gap-4 cursor-pointer bg-gradient-to-r from-casino-purple/20 to-purple-800/20 p-4 rounded-lg border border-casino-purple/30 hover:border-casino-purple/60 transition-all">
                          <input
                            type="radio"
                            name={`betType-${bet.id}`}
                            checked={bet.betType === "digit"}
                            onChange={() => updateBetType(bet.id, "digit")}
                            className="w-5 h-5"
                          />
                          <div>
                            <span className="text-white font-bold text-lg">Last Digit Match</span>
                            <p className="text-casino-purple font-semibold">Win 8x your bet amount</p>
                          </div>
                        </label>
                      </div>
                    </div>

                    {/* Step 2: Enter Amount */}
                    <div className="bg-casino-dark/60 rounded-xl p-5 border border-casino-gold/30">
                      <h5 className="text-casino-gold font-bold text-lg mb-4 flex items-center">
                        <span className="w-6 h-6 bg-casino-gold rounded-full flex items-center justify-center text-casino-dark font-bold mr-3 text-sm">2</span>
                        Enter Bet Amount
                      </h5>
                      <div className="space-y-4">
                        <Input
                          type="number"
                          placeholder="Enter amount (Max ₹2000)"
                          value={bet.amount || ""}
                          onChange={(e) => updateAmount(bet.id, parseInt(e.target.value) || 0)}
                          max="2000"
                          min="1"
                          className="bg-casino-dark/90 border-2 border-casino-gold/50 text-white placeholder-gray-400 text-xl p-4 rounded-xl focus:border-casino-gold"
                        />
                        
                        {/* Quick Amount Buttons */}
                        <div className="grid grid-cols-4 gap-2">
                          {[100, 500, 1000, 2000].map((amount) => (
                            <Button
                              key={amount}
                              onClick={() => updateAmount(bet.id, amount)}
                              className="bg-casino-gold/20 hover:bg-casino-gold/40 text-casino-gold border border-casino-gold/50 hover:border-casino-gold font-semibold"
                            >
                              ₹{amount}
                            </Button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Potential Win Display */}
                    {bet.amount > 0 && (
                      <div className="bg-gradient-to-r from-casino-green/30 to-green-600/30 rounded-xl p-6 border border-casino-green/50 shadow-lg">
                        <div className="text-center">
                          <p className="text-casino-green font-semibold text-lg mb-2">Potential Winnings</p>
                          <p className="text-casino-green font-bold text-4xl mb-2">₹{bet.potentialWin.toLocaleString()}</p>
                          <p className="text-green-200 text-sm">
                            {bet.betType === "exact" ? "500x" : bet.betType === "box" ? "80x" : "8x"} multiplier
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {/* Submit All Bets */}
              <div className="bg-gradient-to-br from-casino-dark/90 via-casino-gray/70 to-casino-dark/90 rounded-2xl p-6 border border-casino-gold/40 shadow-2xl text-center">
                <Button
                  onClick={() => submitBetsMutation.mutate()}
                  disabled={submitBetsMutation.isPending || bets.every(bet => bet.amount === 0)}
                  className="w-full bg-gradient-to-r from-casino-green to-green-600 hover:from-green-500 hover:to-casino-green text-white font-bold text-xl py-6 rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200"
                >
                  {submitBetsMutation.isPending ? "Placing Bets..." : `Place ${bets.filter(bet => bet.amount > 0).length} Bets`}
                </Button>
                {bets.filter(bet => bet.amount > 0).length > 0 && (
                  <p className="text-gray-300 mt-4">
                    Total Investment: ₹{bets.reduce((sum, bet) => sum + bet.amount, 0).toLocaleString()} • 
                    Max Potential Win: ₹{Math.max(...bets.map(bet => bet.potentialWin)).toLocaleString()}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Casino Footer */}
      <div className="bg-gradient-to-r from-casino-gray/20 via-casino-dark/40 to-casino-gray/20 backdrop-blur-sm border border-casino-gold/30 border-t-0 rounded-b-3xl p-4 text-center">
        <p className="text-gray-400 text-sm">
          🎯 Professional Casino Gaming • Licensed & Secure • 24/7 Support
        </p>
      </div>
    </div>
  );
}