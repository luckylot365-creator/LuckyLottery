import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function ModernBettingInterface() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [selectedNumbers, setSelectedNumbers] = useState<string[]>([]);
  const [betType, setBetType] = useState("exact");
  const [betAmount, setBetAmount] = useState("");
  const [betRegion, setBetRegion] = useState("K");
  const [manualInput, setManualInput] = useState("");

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
    <div className="w-full max-w-md mx-auto">
      {/* Header Section - Logo, Wallet, Menu - Sticky to top */}
      <div className="metawin-card p-3 animate-slide-up sticky top-0 z-10 mb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 casino-chip rounded-xl flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
              </svg>
            </div>
            <div>
              <h1 className="text-white font-bold text-xl">MetaWin</h1>
              <p className="text-slate-400 text-sm">Casino</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="metawin-glass px-4 py-2 rounded-xl">
              <div className="gold-text text-lg font-bold">
                ₹{user?.balance ? parseFloat(user.balance).toLocaleString() : "10,000"}
              </div>
            </div>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="metawin-button-secondary p-3 rounded-xl text-white hover:scale-105 transition-transform">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M3 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 15a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
                  </svg>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 dropdown-menu-modern border-0">
                <DropdownMenuItem className="text-white hover:bg-white/10 cursor-pointer p-3 transition-colors">
                  <svg className="w-4 h-4 mr-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                  </svg>
                  Profile
                </DropdownMenuItem>
                <DropdownMenuItem className="text-white hover:bg-white/10 cursor-pointer p-3 transition-colors">
                  <svg className="w-4 h-4 mr-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                  </svg>
                  Deposit
                </DropdownMenuItem>
                <DropdownMenuItem className="text-white hover:bg-white/10 cursor-pointer p-3 transition-colors">
                  <svg className="w-4 h-4 mr-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                  Withdraw
                </DropdownMenuItem>
                <DropdownMenuItem className="text-white hover:bg-white/10 cursor-pointer p-3 transition-colors">
                  <svg className="w-4 h-4 mr-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
                  </svg>
                  Settings
                </DropdownMenuItem>
                <DropdownMenuItem 
                  className="text-red-400 hover:bg-red-500/10 cursor-pointer p-3 transition-colors"
                  onClick={() => window.location.href = "/api/logout"}
                >
                  <svg className="w-4 h-4 mr-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M3 3a1 1 0 00-1 1v12a1 1 0 102 0V4a1 1 0 00-1-1zm10.293 9.293a1 1 0 001.414 1.414l3-3a1 1 0 000-1.414l-3-3a1 1 0 10-1.414 1.414L14.586 9H7a1 1 0 100 2h7.586l-1.293 1.293z" clipRule="evenodd" />
                  </svg>
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {/* Content area with padding */}
      <div className="px-3 space-y-4 pb-6">
        {/* Next Lucky Number Countdown */}
        <div className="metawin-card p-4 text-center animate-slide-up">
          <h3 className="text-white font-bold text-lg mb-4">Next Draw In</h3>
          <div className="countdown-display p-4 rounded-xl">
            <div className="neon-glow font-black text-4xl">2:45:30</div>
          </div>
        </div>

        {/* Previous Lucky Numbers */}
        <div className="metawin-card p-4 animate-slide-up">
          <h3 className="text-white font-bold text-lg mb-3 text-center">Previous Winners</h3>
          <div className="grid grid-cols-3 gap-4">
            {[
              { region: "K", number: "123" },
              { region: "L", number: "456" },
              { region: "M", number: "789" }
            ].map((item) => (
              <div key={item.region} className="stats-card p-4 rounded-xl text-center">
                <div className="text-slate-400 text-sm mb-1">{item.region}</div>
                <div className="gold-text text-xl font-bold">{item.number}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Bet Region */}
        <div className="metawin-card p-4 animate-slide-up">
          <h3 className="text-white font-bold text-lg mb-3 text-center">Select Region</h3>
          <div className="grid grid-cols-3 gap-3">
            {["K", "L", "M"].map((region) => (
              <button
                key={region}
                onClick={() => setBetRegion(region)}
                className={`p-4 rounded-xl font-bold text-lg transition-all duration-300 ${
                  betRegion === region
                    ? 'metawin-button-primary text-white'
                    : 'metawin-button-secondary text-white hover:scale-105'
                }`}
              >
                {region}
              </button>
            ))}
          </div>
        </div>

        {/* Lucky Number Selection */}
        <div className="metawin-card p-4 animate-slide-up">
          <h3 className="text-white font-bold text-lg mb-3 text-center">Enter Lucky Number</h3>
          
          {/* Manual Input */}
          <div className="flex gap-3 mb-4">
            <input
              type="text"
              placeholder="000-999"
              value={manualInput}
              onChange={(e) => {
                const value = e.target.value.replace(/\D/g, '').slice(0, 3);
                setManualInput(value);
              }}
              className="metawin-input flex-1 h-14 text-center text-white placeholder-slate-400 rounded-xl text-xl font-mono"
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
              className="metawin-button-primary px-6 h-14 rounded-xl font-bold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Add
            </button>
          </div>

          {/* Quick Pick Numbers - Horizontal Scroll */}
          <div className="mb-4">
            <h4 className="text-slate-300 text-sm mb-2">Quick Pick (Scroll to browse all 000-999)</h4>
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-yellow-500 scrollbar-track-black/20">
              {Array.from({length: 1000}, (_, i) => String(i).padStart(3, '0')).map((number) => (
                <button
                  key={number}
                  onClick={() => {
                    if (!selectedNumbers.includes(number) && selectedNumbers.length < 1000) {
                      setSelectedNumbers([...selectedNumbers, number]);
                    }
                  }}
                  className={`number-button min-w-[60px] h-12 rounded-xl font-bold text-sm flex-shrink-0 ${
                    selectedNumbers.includes(number) ? 'selected' : ''
                  }`}
                >
                  {number}
                </button>
              ))}
            </div>
          </div>

          {/* Selected Numbers Display - Inside Same Box */}
          {selectedNumbers.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-slate-300 text-sm">Selected Numbers</h4>
                <span className="text-slate-400 text-sm">{selectedNumbers.length}/1000</span>
              </div>
              <div className="flex flex-wrap gap-2 max-h-20 overflow-y-auto mb-3">
                {selectedNumbers.slice(0, 10).map((number, index) => (
                  <span
                    key={index}
                    className="metawin-glass px-3 py-1 rounded-lg text-white font-mono text-sm"
                  >
                    {number.padStart(3, '0')}
                  </span>
                ))}
                {selectedNumbers.length > 10 && (
                  <span className="text-slate-400 px-3 py-1 text-sm">
                    +{selectedNumbers.length - 10} more
                  </span>
                )}
              </div>
              <button
                onClick={() => setSelectedNumbers([])}
                className="w-full p-2 text-red-400 hover:bg-red-500/10 rounded-lg transition-colors text-sm"
              >
                Clear All
              </button>
            </div>
          )}
        </div>

        {/* Bet Type Selection */}
        <div className="metawin-card p-4 animate-slide-up">
          <h3 className="text-white font-bold text-lg mb-4 text-center">Bet Type</h3>
          <div className="space-y-3">
            {[
              { id: "exact", name: "Exact Match", payout: "500x", desc: "Number must match exactly" },
              { id: "box", name: "Box Match", payout: "80x", desc: "Digits in any order" },
              { id: "lastDigit", name: "Last Digit", payout: "8x", desc: "Last digit must match" }
            ].map((type) => (
              <button
                key={type.id}
                onClick={() => setBetType(type.id)}
                className={`w-full p-4 rounded-xl text-left transition-all duration-300 ${
                  betType === type.id
                    ? 'metawin-button-primary'
                    : 'metawin-button-secondary hover:scale-[1.02]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className={`font-semibold ${betType === type.id ? 'text-black' : 'text-white'}`}>{type.name}</div>
                    <div className={`text-sm ${betType === type.id ? 'text-black' : 'text-slate-400'}`}>{type.desc}</div>
                  </div>
                  <div className={`font-bold text-lg ${betType === type.id ? 'text-black' : 'gold-text'}`}>{type.payout}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Bet Amount */}
        <div className="metawin-card p-4 animate-slide-up">
          <h3 className="text-white font-bold text-lg mb-4 text-center">Bet Amount</h3>
          <input
            type="number"
            placeholder="Enter amount"
            value={betAmount}
            onChange={(e) => setBetAmount(e.target.value)}
            className="metawin-input w-full h-14 text-center text-white placeholder-slate-400 rounded-xl text-xl"
            min="1"
            max="2000"
          />
          <div className="grid grid-cols-4 gap-2 mt-4">
            {[10, 50, 100, 500].map((amount) => (
              <button
                key={amount}
                onClick={() => setBetAmount(amount.toString())}
                className="metawin-button-secondary p-3 rounded-lg text-white font-semibold hover:scale-105 transition-transform"
              >
                ₹{amount}
              </button>
            ))}
          </div>
        </div>

        {/* Potential Win Display */}
        {betAmount && selectedNumbers.length > 0 && (
          <div className="metawin-card p-4 animate-slide-up">
            <div className="text-center">
              <div className="text-slate-400 mb-2">Potential Win</div>
              <div className="gold-text text-3xl font-black">
                ₹{calculatePotentialWin().toLocaleString()}
              </div>
              <div className="text-slate-400 text-sm mt-2">
                {getBetCondition(betType)}
              </div>
            </div>
          </div>
        )}

        {/* Place Bet Button */}
        <button
          onClick={() => placeBetMutation.mutate()}
          disabled={!selectedNumbers.length || !betAmount || placeBetMutation.isPending}
          className="w-full metawin-button-primary h-16 rounded-xl font-bold text-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 hover:scale-[1.02]"
        >
          {placeBetMutation.isPending ? (
            <div className="flex items-center justify-center">
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-3"></div>
              Placing Bets...
            </div>
          ) : (
            `Place ${selectedNumbers.length} Bet${selectedNumbers.length !== 1 ? 's' : ''}`
          )}
        </button>
      </div>
    </div>
  );
}