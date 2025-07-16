import { useState, useEffect } from "react";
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
import { useLocation } from "wouter";

export default function ModernBettingInterface() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  
  const [selectedNumbers, setSelectedNumbers] = useState<string[]>([]);
  const [betType, setBetType] = useState("exact");
  const [betAmount, setBetAmount] = useState("");
  const [betRegion, setBetRegion] = useState("K");
  const [manualInput, setManualInput] = useState("");
  const [timeLeft, setTimeLeft] = useState({ hours: 0, minutes: 0, seconds: 0 });

  // Current draw query with refetch interval
  const { data: currentDraw } = useQuery({
    queryKey: ["/api/draws/current"],
    refetchInterval: 1000, // Refetch every second for real-time updates
  });

  // Update countdown timer
  useEffect(() => {
    const interval = setInterval(() => {
      if (currentDraw?.timeUntilDeadline) {
        const timeRemaining = Math.max(0, currentDraw.timeUntilDeadline);
        const hours = Math.floor(timeRemaining / (1000 * 60 * 60));
        const minutes = Math.floor((timeRemaining % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((timeRemaining % (1000 * 60)) / 1000);
        
        setTimeLeft({ hours, minutes, seconds });
        
        if (timeRemaining <= 0) {
          queryClient.invalidateQueries({ queryKey: ["/api/draws/current"] });
        }
      } else {
        setTimeLeft({ hours: 0, minutes: 0, seconds: 0 });
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [currentDraw, queryClient]);

  // User bets queries
  const { data: activeBets } = useQuery({
    queryKey: ["/api/bets/active"],
  });

  const { data: recentBets } = useQuery({
    queryKey: ["/api/bets/recent"],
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
        await apiRequest("POST", "/api/bets", {
          drawId: currentDraw?.id,
          betNumber: number.padStart(3, '0'),
          betType: betType,
          amount: betAmount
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
                <DropdownMenuItem 
                  className="text-white hover:bg-white/10 cursor-pointer p-3 transition-colors"
                  onClick={() => setLocation('/profile')}
                >
                  <svg className="w-4 h-4 mr-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                  </svg>
                  Profile
                </DropdownMenuItem>
                <DropdownMenuItem 
                  className="text-white hover:bg-white/10 cursor-pointer p-3 transition-colors"
                  onClick={() => setLocation('/deposit')}
                >
                  <svg className="w-4 h-4 mr-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                  </svg>
                  Deposit
                </DropdownMenuItem>
                <DropdownMenuItem 
                  className="text-white hover:bg-white/10 cursor-pointer p-3 transition-colors"
                  onClick={() => setLocation('/withdraw')}
                >
                  <svg className="w-4 h-4 mr-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                  Withdraw
                </DropdownMenuItem>
                <DropdownMenuItem 
                  className="text-white hover:bg-white/10 cursor-pointer p-3 transition-colors"
                  onClick={() => setLocation('/settings')}
                >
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
          <div className="flex items-center justify-center gap-2 mb-4">
            <svg className="w-6 h-6 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
            </svg>
            <h3 className="text-white font-bold text-lg">
              {currentDraw?.isResultPeriod ? "Results Coming Soon" : "Next Draw In"}
            </h3>
          </div>
          <div className="countdown-display p-4 rounded-xl">
            <div className="neon-glow font-black text-4xl">
              {currentDraw?.isResultPeriod 
                ? `${Math.floor((currentDraw.timeUntilResult || 0) / (1000 * 60))}:${String(Math.floor(((currentDraw.timeUntilResult || 0) % (1000 * 60)) / 1000)).padStart(2, '0')}`
                : `${timeLeft.hours}:${String(timeLeft.minutes).padStart(2, '0')}:${String(timeLeft.seconds).padStart(2, '0')}`
              }
            </div>
          </div>
          {!currentDraw?.canPlaceBets && (
            <div className="mt-2 text-red-400 text-sm">
              {currentDraw?.isResultPeriod ? "Results coming soon..." : "Betting is closed"}
            </div>
          )}
        </div>

        {/* Previous Lucky Numbers */}
        <div className="metawin-card p-4 animate-slide-up">
          <div className="flex items-center justify-center gap-2 mb-3">
            <svg className="w-6 h-6 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
            <h3 className="text-white font-bold text-lg">Previous Winners</h3>
          </div>
          <div className="grid grid-cols-3 gap-4">
            {[
              { region: "K", number: currentDraw?.winningNumber || "---" },
              { region: "L", number: currentDraw?.winningNumber || "---" },
              { region: "M", number: currentDraw?.winningNumber || "---" }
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
          <div className="flex items-center justify-center gap-2 mb-3">
            <svg className="w-6 h-6 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
            </svg>
            <h3 className="text-white font-bold text-lg">Select Region</h3>
          </div>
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
          <div className="flex items-center justify-center gap-2 mb-3">
            <svg className="w-6 h-6 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
            </svg>
            <h3 className="text-white font-bold text-lg">Enter Lucky Number</h3>
          </div>
          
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
                className="w-full p-2 text-red-400 hover:bg-red-500/10 rounded-lg transition-colors text-sm flex items-center justify-center gap-2"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" clipRule="evenodd" />
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
                Clear All
              </button>
            </div>
          )}
        </div>

        {/* Bet Type Selection */}
        <div className="metawin-card p-4 animate-slide-up">
          <div className="flex items-center justify-center gap-2 mb-4">
            <svg className="w-6 h-6 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            <h3 className="text-white font-bold text-lg">Bet Type</h3>
          </div>
          <div className="space-y-3">
            {[
              { id: "exact", name: "Exact Match", payout: "500x", desc: "Number must match exactly", icon: "🎯" },
              { id: "box", name: "Box Match", payout: "80x", desc: "Digits in any order", icon: "📦" },
              { id: "lastDigit", name: "Last Digit", payout: "8x", desc: "Last digit must match", icon: "🔢" }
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
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{type.icon}</span>
                    <div>
                      <div className={`font-semibold ${betType === type.id ? 'text-black' : 'text-white'}`}>{type.name}</div>
                      <div className={`text-sm ${betType === type.id ? 'text-black' : 'text-slate-400'}`}>{type.desc}</div>
                    </div>
                  </div>
                  <div className={`font-bold text-lg ${betType === type.id ? 'text-black' : 'gold-text'}`}>{type.payout}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Bet Amount */}
        <div className="metawin-card p-4 animate-slide-up">
          <div className="flex items-center justify-center gap-2 mb-4">
            <svg className="w-6 h-6 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
              <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clipRule="evenodd" />
            </svg>
            <h3 className="text-white font-bold text-lg">Bet Amount</h3>
          </div>
          <input
            type="number"
            placeholder="Enter amount (Max: ₹2000)"
            value={betAmount}
            onChange={(e) => {
              const value = parseFloat(e.target.value) || 0;
              if (value <= 2000) {
                setBetAmount(e.target.value);
              }
            }}
            className="metawin-input w-full h-14 text-center text-white placeholder-slate-400 rounded-xl text-xl"
            min="1"
            max="2000"
          />
          <div className="grid grid-cols-4 gap-2 mt-4">
            {[10, 50, 100, 2000].map((amount) => (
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
              <div className="flex items-center justify-center gap-2 mb-2">
                <svg className="w-5 h-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div className="text-slate-400">Potential Win</div>
              </div>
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
          disabled={
            !selectedNumbers.length || 
            !betAmount || 
            parseFloat(betAmount) < 1 || 
            parseFloat(betAmount) > 2000 || 
            placeBetMutation.isPending ||
            !currentDraw?.canPlaceBets
          }
          className="w-full metawin-button-primary h-16 rounded-xl font-bold text-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 hover:scale-[1.02]"
        >
          {placeBetMutation.isPending ? (
            <div className="flex items-center justify-center">
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-3"></div>
              Placing Bets...
            </div>
          ) : !currentDraw?.canPlaceBets ? (
            <div className="flex items-center justify-center gap-2">
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              Betting Closed
            </div>
          ) : (
            <div className="flex items-center justify-center gap-2">
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-8.293l-3-3a1 1 0 00-1.414 0l-3 3a1 1 0 001.414 1.414L9 9.414V13a1 1 0 102 0V9.414l1.293 1.293a1 1 0 001.414-1.414z" clipRule="evenodd" />
              </svg>
              {`Place ${selectedNumbers.length} Bet${selectedNumbers.length !== 1 ? 's' : ''}`}
            </div>
          )}
        </button>

        {/* Current Bets Section */}
        {activeBets && activeBets.length > 0 && (
          <div className="metawin-card p-4 animate-slide-up">
            <div className="flex items-center justify-center gap-2 mb-4">
              <svg className="w-6 h-6 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <h3 className="text-white font-bold text-lg">Current Bets</h3>
            </div>
            <div className="space-y-3 max-h-60 overflow-y-auto">
              {activeBets.slice(0, 10).map((bet: any, index: number) => (
                <div key={index} className="metawin-glass p-3 rounded-lg">
                  <div className="flex justify-between items-center">
                    <div>
                      <div className="text-white font-bold">#{bet.number}</div>
                      <div className="text-slate-400 text-sm capitalize">{bet.type} • ₹{bet.amount}</div>
                    </div>
                    <div className="text-right">
                      <div className="gold-text font-bold">₹{bet.potentialWin}</div>
                      <div className="text-slate-400 text-sm">Potential</div>
                    </div>
                  </div>
                </div>
              ))}
              {activeBets.length > 10 && (
                <div className="text-center text-slate-400 text-sm">
                  +{activeBets.length - 10} more bets
                </div>
              )}
            </div>
          </div>
        )}

        {/* Recent Bets Section */}
        {recentBets && recentBets.length > 0 && (
          <div className="metawin-card p-4 animate-slide-up">
            <div className="flex items-center justify-center gap-2 mb-4">
              <svg className="w-6 h-6 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
              </svg>
              <h3 className="text-white font-bold text-lg">Recent Bets</h3>
            </div>
            <div className="space-y-3 max-h-60 overflow-y-auto">
              {recentBets.slice(0, 10).map((bet: any, index: number) => (
                <div key={index} className="metawin-glass p-3 rounded-lg">
                  <div className="flex justify-between items-center">
                    <div>
                      <div className="text-white font-bold">#{bet.number}</div>
                      <div className="text-slate-400 text-sm capitalize">{bet.type} • ₹{bet.amount}</div>
                    </div>
                    <div className="text-right">
                      {bet.result === 'win' ? (
                        <div className="text-green-400 font-bold">+₹{bet.payout}</div>
                      ) : bet.result === 'loss' ? (
                        <div className="text-red-400 font-bold">-₹{bet.amount}</div>
                      ) : (
                        <div className="text-slate-400">Pending</div>
                      )}
                      <div className="text-slate-400 text-sm">
                        {bet.result === 'win' ? 'Won' : bet.result === 'loss' ? 'Lost' : 'Waiting'}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              {recentBets.length > 10 && (
                <div className="text-center text-slate-400 text-sm">
                  +{recentBets.length - 10} more bets
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}