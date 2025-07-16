import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trash2, Plus, X } from "lucide-react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";

interface IndividualBet {
  id: string;
  number: string;
  betType: "exact" | "box" | "digit";
  amount: number;
  potentialWin: number;
}

export default function IndividualBettingInterface() {
  const [selectedBets, setSelectedBets] = useState<IndividualBet[]>([]);
  const [manualNumber, setManualNumber] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: user } = useQuery({ queryKey: ["/api/auth/user"] });
  const { data: currentDraw } = useQuery({ queryKey: ["/api/current-draw"] });

  const betMultipliers = {
    exact: 500,
    box: 80, 
    digit: 8
  };

  // Generate sample numbers for quick selection
  const getPopularNumbers = () => {
    return ['000', '001', '002', '123', '456', '789', '999', '100', '200', '300', '555', '777'];
  };

  // Add a new bet for a selected number
  const addNewBet = (number: string) => {
    // Check if number already exists
    if (selectedBets.some(bet => bet.number === number)) {
      toast({
        title: "Number Already Selected",
        description: `Number ${number} is already in your bet list`,
        variant: "destructive",
      });
      return;
    }

    const newBet: IndividualBet = {
      id: Date.now().toString() + Math.random(),
      number,
      betType: "exact",
      amount: 0,
      potentialWin: 0
    };
    setSelectedBets([...selectedBets, newBet]);
  };

  // Add bet from manual input
  const addManualNumber = () => {
    const number = manualNumber.padStart(3, '0');
    
    if (!manualNumber || isNaN(parseInt(manualNumber)) || parseInt(manualNumber) < 0 || parseInt(manualNumber) > 999) {
      toast({
        title: "Invalid Number",
        description: "Please enter a number between 0-999",
        variant: "destructive",
      });
      return;
    }

    addNewBet(number);
    setManualNumber("");
  };

  // Update bet type for a specific bet
  const updateBetType = (betId: string, betType: "exact" | "box" | "digit") => {
    setSelectedBets(bets => bets.map(bet => {
      if (bet.id === betId) {
        const potentialWin = bet.amount * betMultipliers[betType];
        return { ...bet, betType, potentialWin };
      }
      return bet;
    }));
  };

  // Update amount for a specific bet
  const updateBetAmount = (betId: string, amount: number) => {
    setSelectedBets(bets => bets.map(bet => {
      if (bet.id === betId) {
        const potentialWin = amount * betMultipliers[bet.betType];
        return { ...bet, amount, potentialWin };
      }
      return bet;
    }));
  };

  // Remove a bet
  const removeBet = (betId: string) => {
    setSelectedBets(bets => bets.filter(bet => bet.id !== betId));
  };

  // Place all bets
  const placeBetsMutation = useMutation({
    mutationFn: async () => {
      const validBets = selectedBets.filter(bet => bet.amount > 0 && bet.amount <= 2000);
      
      if (validBets.length === 0) {
        throw new Error("No valid bets to place");
      }

      const promises = validBets.map(bet =>
        apiRequest("/api/bets", "POST", {
          number: bet.number,
          betType: bet.betType,
          amount: bet.amount.toString()
        })
      );

      await Promise.all(promises);
    },
    onSuccess: () => {
      toast({
        title: "Bets Placed Successfully!",
        description: `Placed ${selectedBets.length} individual bets`,
      });
      setSelectedBets([]);
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      queryClient.invalidateQueries({ queryKey: ["/api/bets/active"] });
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

  const totalBetAmount = selectedBets.reduce((sum, bet) => sum + bet.amount, 0);
  const totalPotentialWin = selectedBets.reduce((sum, bet) => sum + bet.potentialWin, 0);

  // Check if betting is closed (12:00-12:30 PM IST)
  const now = new Date();
  const istTime = new Date(now.getTime() + (5.5 * 60 * 60 * 1000));
  const hour = istTime.getUTCHours();
  const minute = istTime.getUTCMinutes();
  const isBettingClosed = hour === 12 && minute >= 0 && minute < 30;

  if (isBettingClosed) {
    return (
      <Card className="border-red-500 bg-red-50 dark:bg-red-950">
        <CardContent className="p-6 text-center">
          <h3 className="text-xl font-bold text-red-600 dark:text-red-400 mb-2">
            Betting Closed
          </h3>
          <p className="text-red-600 dark:text-red-400">
            Betting is closed during result announcement (12:00 PM - 12:30 PM IST)
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Number Selection Section */}
      <div className="bg-gradient-to-br from-casino-gray/40 via-casino-dark/60 to-casino-gray/40 rounded-xl border border-casino-gold/30 p-6">
        <h3 className="text-xl font-bold text-casino-gold mb-4 text-center">
          Select Number to Bet On
        </h3>
        
        {/* Manual Number Input */}
        <div className="mb-6">
          <label className="block text-casino-gold font-semibold mb-2">
            Enter Number (0-999):
          </label>
          <div className="flex gap-2">
            <Input
              type="number"
              placeholder="Enter number (e.g. 123)"
              value={manualNumber}
              onChange={(e) => setManualNumber(e.target.value)}
              max="999"
              min="0"
              className="bg-casino-dark/80 border-casino-gold/50 text-white placeholder-gray-400 flex-1"
            />
            <Button
              onClick={addManualNumber}
              className="bg-gradient-to-r from-casino-gold to-yellow-600 hover:from-yellow-400 hover:to-casino-gold text-casino-dark font-bold px-6"
            >
              Add Number
            </Button>
          </div>
        </div>

        {/* Quick Select Popular Numbers */}
        <div>
          <label className="block text-casino-gold font-semibold mb-2">
            Or Select Popular Numbers:
          </label>
          <div className="grid grid-cols-6 gap-2">
            {getPopularNumbers().map((number) => (
              <Button
                key={number}
                onClick={() => addNewBet(number)}
                className="h-10 bg-gradient-to-b from-casino-gold to-yellow-600 hover:from-yellow-400 hover:to-casino-gold text-casino-dark font-bold border border-casino-gold/50 shadow-md hover:shadow-lg transform hover:scale-105 transition-all duration-200"
              >
                {number}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* Individual Bet Configurations */}
      {selectedBets.length > 0 && (
        <div className="bg-gradient-to-br from-casino-gray/40 via-casino-dark/60 to-casino-gray/40 rounded-xl border border-casino-gold/30 p-6">
          <h3 className="text-xl font-bold text-casino-gold mb-4 text-center">
            Step 2 & 3: Configure Each Bet
          </h3>
          
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {selectedBets.map((bet) => (
              <div
                key={bet.id}
                className="bg-casino-dark/60 p-4 rounded-lg border border-casino-gold/20"
              >
                <div className="flex items-center justify-between mb-3">
                  <Badge className="bg-casino-gold text-casino-dark font-bold text-lg px-3 py-1">
                    Number: {bet.number}
                  </Badge>
                  <Button
                    onClick={() => removeBet(bet.id)}
                    size="sm"
                    variant="destructive"
                    className="h-8 w-8 p-0"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>

                {/* Step 1: Choose Bet Type */}
                <div className="mb-4">
                  <label className="block text-casino-gold font-semibold mb-3">
                    Step 1: Choose Bet Type for Number {bet.number}:
                  </label>
                  <div className="grid grid-cols-1 gap-3">
                    <label className="flex items-center gap-3 cursor-pointer bg-casino-dark/40 p-3 rounded border hover:border-casino-gold/50">
                      <input
                        type="radio"
                        name={`betType-${bet.id}`}
                        value="exact"
                        checked={bet.betType === "exact"}
                        onChange={() => updateBetType(bet.id, "exact")}
                        className="text-casino-gold"
                      />
                      <span className="text-white font-semibold">Exact Match - Win 500x your bet amount</span>
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer bg-casino-dark/40 p-3 rounded border hover:border-casino-gold/50">
                      <input
                        type="radio"
                        name={`betType-${bet.id}`}
                        value="box"
                        checked={bet.betType === "box"}
                        onChange={() => updateBetType(bet.id, "box")}
                        className="text-casino-gold"
                      />
                      <span className="text-white font-semibold">Box Match - Win 80x your bet amount</span>
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer bg-casino-dark/40 p-3 rounded border hover:border-casino-gold/50">
                      <input
                        type="radio"
                        name={`betType-${bet.id}`}
                        value="digit"
                        checked={bet.betType === "digit"}
                        onChange={() => updateBetType(bet.id, "digit")}
                        className="text-casino-gold"
                      />
                      <span className="text-white font-semibold">Last Digit Match - Win 8x your bet amount</span>
                    </label>
                  </div>
                </div>

                {/* Step 2: Enter Amount */}
                <div className="mb-4">
                  <label className="block text-casino-gold font-semibold mb-3">
                    Step 2: Enter Bet Amount (Max ₹2000):
                  </label>
                  <Input
                    type="number"
                    placeholder="Enter your bet amount"
                    value={bet.amount || ""}
                    onChange={(e) => updateBetAmount(bet.id, parseInt(e.target.value) || 0)}
                    max="2000"
                    min="1"
                    className="bg-casino-dark/80 border-casino-gold/50 text-white placeholder-gray-400 text-lg p-4"
                  />
                </div>

                {/* Potential Win Display */}
                {bet.amount > 0 && (
                  <div className="bg-casino-green/20 p-4 rounded-lg border border-casino-green/50">
                    <div className="text-center">
                      <p className="text-casino-green font-semibold">Potential Win:</p>
                      <p className="text-casino-green font-bold text-2xl">₹{bet.potentialWin.toLocaleString()}</p>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Summary and Place Bets */}
          <div className="mt-6 p-4 bg-casino-dark/60 rounded-lg border border-casino-gold/30">
            <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-4">
              <div className="text-white">
                <p className="text-lg">Total Bet Amount: <span className="text-casino-gold font-bold">₹{totalBetAmount.toLocaleString()}</span></p>
                <p className="text-lg">Total Potential Win: <span className="text-casino-green font-bold">₹{totalPotentialWin.toLocaleString()}</span></p>
                <p className="text-sm text-gray-400">Your Balance: ₹{user?.balance || '0'}</p>
              </div>
              <Button
                onClick={() => placeBetsMutation.mutate()}
                disabled={placeBetsMutation.isPending || selectedBets.length === 0 || totalBetAmount > parseFloat(user?.balance || '0')}
                className="bg-gradient-to-r from-casino-green to-green-700 hover:from-green-600 hover:to-casino-green text-white font-bold px-8 py-3 text-lg shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200"
              >
                {placeBetsMutation.isPending ? "Placing Bets..." : `Place ${selectedBets.length} Individual Bets`}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Instructions when no bets selected */}
      {selectedBets.length === 0 && (
        <div className="bg-gradient-to-br from-casino-gray/40 via-casino-dark/60 to-casino-gray/40 rounded-xl border border-casino-gold/30 p-6 text-center">
          <div className="text-casino-gold mb-4">
            <Plus className="h-12 w-12 mx-auto mb-2" />
            <h3 className="text-xl font-bold">Individual Betting System</h3>
            <p className="text-white mt-2">Click any number above to create individual bets with different amounts and bet types</p>
            <p className="text-gray-400 text-sm mt-2">Each number can have its own bet type and amount</p>
          </div>
        </div>
      )}
    </div>
  );
}