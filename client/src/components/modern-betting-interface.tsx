import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import { formatTimeIST, formatDateIST } from "@/lib/timezone";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLocation } from "wouter";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

function AllBetsModal({ recentBets }: { recentBets: any[] }) {
  const { data: currentDraw } = useQuery({
    queryKey: ["/api/draws/current"],
  });

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button className="w-full luckylottery-glass p-3 rounded-lg text-center text-yellow-400 hover:text-yellow-300 transition-colors duration-200">
          <div className="flex items-center justify-center gap-2">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
            </svg>
            View All Bets ({recentBets.length})
          </div>
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto bg-black border border-gray-700">
        <DialogHeader>
          <DialogTitle className="text-white text-xl font-bold flex items-center gap-2">
            <svg className="w-6 h-6 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
            </svg>
            All Recent Draws ({recentBets.length})
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-3 mt-4">
          {recentBets.map((draw: any, index: number) => {
            // Check if bet has been processed (isWinner is not null)
            const isWinner = draw.isWinner === true;
            const isLoser = draw.isWinner === false;
            
            return (
              <div key={index} className={`luckylottery-glass p-3 rounded-lg border-2 ${
                draw.drawId === 41 ? 'border-blue-500 bg-blue-900/20' : 'border-green-500 bg-green-900/20'
              }`}>
                <div className="flex justify-between items-center">
                  <div className="flex items-start gap-3">
                    <div className="bg-yellow-500 text-black rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold mt-0.5 flex-shrink-0">
                      {index + 1}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <div className="text-white font-bold">{draw.betNumber} • {draw.betType === "exact" ? "Exact" : draw.betType === "box" ? "Box" : draw.betType === "sequence" ? "OC Sequence" : "Last Digit"}</div>
                        <div className={`px-2 py-1 rounded text-xs font-bold ${
                          draw.drawId === 41 ? 'bg-blue-600 text-white' : 'bg-green-600 text-white'
                        }`}>
                          {draw.drawId === 41 ? 'KERALA' : 'NAGALAND'}
                        </div>
                      </div>
                      <div className="text-slate-400 text-sm">
                        {draw.betRegion === "Nagaland" && draw.betTimeSlot 
                          ? `${draw.betRegion} ${
                              draw.betTimeSlot === "13:00" ? "1PM" : 
                              draw.betTimeSlot === "18:00" || draw.betTimeSlot === "16:00" ? "6PM" : 
                              draw.betTimeSlot === "20:00" ? "8PM" : draw.betTimeSlot
                            }`
                          : draw.betRegion || 'Kerala'
                        } • ₹{draw.amount}
                      </div>
                      <div className="text-yellow-400 text-xs mt-1">
                        <strong>Bet ID #{draw.id}</strong> • <strong>Draw #{draw.drawId}</strong> • {formatDateIST(draw.drawDate)} • Entry: {formatTimeIST(draw.createdAt)} IST
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    {isWinner ? (
                      <div className="text-green-400 font-bold">+₹{draw.actualWin}</div>
                    ) : isLoser ? (
                      <div className="text-red-400 font-bold">-₹{draw.amount}</div>
                    ) : (
                      <div className="text-slate-400">Pending</div>
                    )}
                    <div className="text-slate-400 text-sm">
                      {isWinner ? 'Won' : isLoser ? 'Lost' : 'Waiting'}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function AllActiveBetsModal({ activeBets }: { activeBets: any[] }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button className="w-full luckylottery-glass p-3 rounded-lg text-center text-yellow-400 hover:text-yellow-300 transition-colors duration-200">
          <div className="flex items-center justify-center gap-2">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
            </svg>
            View All Current Draws ({activeBets.length})
          </div>
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto bg-black border border-gray-700">
        <DialogHeader>
          <DialogTitle className="text-white text-xl font-bold flex items-center gap-2">
            <svg className="w-6 h-6 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            All Current Draws ({activeBets.length})
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-3 mt-4">
          {activeBets.map((draw: any, index: number) => (
            <div key={index} className={`luckylottery-glass p-3 rounded-lg border-2 ${
              draw.drawId === 41 ? 'border-blue-500 bg-blue-900/20' : 'border-green-500 bg-green-900/20'
            }`}>
              <div className="flex justify-between items-center">
                <div className="flex items-start gap-3">
                  <div className="bg-yellow-500 text-black rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold mt-0.5 flex-shrink-0">
                    {index + 1}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <div className="text-white font-bold">{draw.betNumber} • {draw.betType === "exact" ? "Exact" : draw.betType === "box" ? "Box" : draw.betType === "sequence" ? "OC Sequence" : "Last Digit"}</div>
                      <div className={`px-2 py-1 rounded text-xs font-bold ${
                        draw.drawId === 41 ? 'bg-blue-600 text-white' : 'bg-green-600 text-white'
                      }`}>
                        {draw.drawId === 41 ? 'KERALA' : 'NAGALAND'}
                      </div>
                    </div>
                    <div className="text-slate-400 text-sm">
                      {draw.betRegion === "Nagaland" && draw.betTimeSlot 
                        ? `${draw.betRegion} ${
                            draw.betTimeSlot === "13:00" ? "1PM" : 
                            draw.betTimeSlot === "18:00" || draw.betTimeSlot === "16:00" ? "6PM" : 
                            draw.betTimeSlot === "20:00" ? "8PM" : draw.betTimeSlot
                          }`
                        : draw.betRegion || 'Kerala'
                      } • ₹{draw.amount}
                    </div>
                    <div className="text-yellow-400 text-xs mt-1">
                      <strong>Bet ID #{draw.id}</strong> • <strong>Draw #{draw.drawId}</strong> • {formatDateIST(draw.drawDate)} • Entry: {formatTimeIST(draw.createdAt)} IST
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="gold-text font-bold">₹{draw.potentialWin}</div>
                  <div className="text-slate-400 text-sm">Potential</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function ModernBettingInterface() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  
  // FORCE CACHE REFRESH on component mount
  useEffect(() => {
    queryClient.invalidateQueries({ queryKey: ["/api/bets/active"] });
    queryClient.invalidateQueries({ queryKey: ["/api/bets/recent"] });
    queryClient.refetchQueries({ queryKey: ["/api/bets/active"] });
    queryClient.refetchQueries({ queryKey: ["/api/bets/recent"] });
  }, [queryClient]);
  
  const [betRegion, setBetRegion] = useState("Kerala");
  const [betTimeSlot, setBetTimeSlot] = useState(""); // For Nagaland time slots
  const [manualInput, setManualInput] = useState("");
  const [currentBetType, setCurrentBetType] = useState("exact");
  const [currentBetAmount, setCurrentBetAmount] = useState("");
  
  // Step-by-step workflow states
  const [currentStep, setCurrentStep] = useState<"number" | "betType" | "amount">("number");
  const [selectedNumber, setSelectedNumber] = useState("");
  const [selectedBetType, setSelectedBetType] = useState<"exact" | "box" | "sequence" | "lastDigit">("exact");
  const [selectedAmount, setSelectedAmount] = useState("");
  
  // OC Sequence position selector states
  const [showSequencePopup, setShowSequencePopup] = useState(false);
  const [sequenceBaseNumber, setSequenceBaseNumber] = useState("");
  
  const [betSlips, setBetSlips] = useState<Array<{
    number: string;
    amount: string;
    betType: string;
    region: string;
    timeSlot?: string; // For Nagaland time slots
  }>>([]);
  const [timeLeft, setTimeLeft] = useState({ hours: 0, minutes: 0, seconds: 0 });
  const [bettingStatus, setBettingStatus] = useState<"open" | "closed" | "results">("open");
  const [timerMessage, setTimerMessage] = useState("Loading...");
  const [refreshTimers, setRefreshTimers] = useState(0); // Force re-render for all timers

  const betMultipliers = {
    exact: 600,
    box: 100,
    sequence: 100,
    lastDigit: 8
  };

  // Current draw query - refresh every 30 seconds to get latest results
  const { data: currentDraw } = useQuery({
    queryKey: ["/api/draws/current"],
    refetchInterval: 5000, // Refresh every 5 seconds for testing
    retry: 3,
    staleTime: 0, // Always fetch fresh data
  });

  // Get all recent draws to find Kerala results
  const { data: allDraws = [] } = useQuery({
    queryKey: ["/api/draws/by-date"],
    select: (data) => Array.isArray(data) ? data : [],
  });

  // Active bets query - CLEANED (ONLY ACTIVE DRAWS)
  const { data: activeBets = [] } = useQuery({
    queryKey: ["/api/bets/active"],
    staleTime: 0, // Always fetch fresh data
    refetchInterval: 5000, // Refresh every 5 seconds
    retry: false,
  });
  


  // Recent bets query - CLEANED (ONLY ACTIVE DRAWS)
  const { data: recentBets = [] } = useQuery({
    queryKey: ["/api/bets/recent"],
    staleTime: 0, // Always fetch fresh data
    refetchInterval: 5000, // Refresh every 5 seconds
    retry: false,
  });


  // Function to get the appropriate result to display for Nagaland
  const getDisplayResult = (drawTime: string, resultField: string) => {
    if (shouldShowNagalandResult(drawTime)) {
      // Check current draw first (should be today's draw)
      let result = currentDraw && (currentDraw as any)[resultField];
      
      // If not found in current draw, search ONLY TODAY'S draws
      if (!result && Array.isArray(allDraws) && allDraws.length > 0) {
        // Get today's date in IST
        const now = new Date();
        const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
        const indiaTime = new Date(utcTime + (5.5 * 60 * 60 * 1000));
        const today = indiaTime.toISOString().split('T')[0];
        
        // ONLY search for today's draw with the result - NO historical fallback
        const todayDrawWithResult = allDraws.find((draw: any) => 
          draw.drawDate === today && draw[resultField]
        );
        if (todayDrawWithResult?.[resultField]) {
          result = todayDrawWithResult[resultField];
        }
        // REMOVED: No fallback to historical data - if no today result, show "Coming Soon"
      }
      
      return result || "Coming Soon";
    }
    return "Coming Soon";
  };

  // Function to get appropriate Kerala result
  const getKeralaDisplayResult = () => {
    if (shouldShowKeralaResult()) {
      // Check current draw first
      let result = currentDraw && (currentDraw as any).keralaNumber;
      
      // If not found, search ONLY TODAY'S draws for Kerala result
      if (!result && Array.isArray(allDraws) && allDraws.length > 0) {
        // Get today's date in IST
        const now = new Date();
        const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
        const indiaTime = new Date(utcTime + (5.5 * 60 * 60 * 1000));
        const today = indiaTime.toISOString().split('T')[0];
        
        // ONLY search for today's Kerala result - NO historical fallback
        const todayDrawWithResult = allDraws.find((draw: any) => 
          draw.drawDate === today && draw.keralaNumber
        );
        if (todayDrawWithResult?.keralaNumber) {
          result = todayDrawWithResult.keralaNumber;
        }
        // REMOVED: No fallback to historical data - if no today result, show "Coming Soon"
      }
      
      return result || "Coming Soon";
    }
    return "Coming Soon";
  };

  // Calculate the correct betting date based on region and time slot timing
  const getBettingDate = () => {
    const now = new Date();
    const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
    const indiaTime = new Date(utcTime + (5.5 * 60 * 60 * 1000));
    
    const currentHour = indiaTime.getHours();
    const currentMinute = indiaTime.getMinutes();
    const currentTimeInMinutes = currentHour * 60 + currentMinute;
    
    let targetDate = new Date(indiaTime);
    let cutoffPassed = false;
    
    if (betRegion === "Nagaland" && betTimeSlot) {
      // Nagaland-specific cutoff times
      switch (betTimeSlot) {
        case "13:00": // 1 PM draw - betting closes at 12:30 PM
          cutoffPassed = currentTimeInMinutes >= (12 * 60 + 30); // 12:30 PM
          break;
        case "18:00": // 6 PM draw - betting closes at 5:30 PM  
          cutoffPassed = currentTimeInMinutes >= (17 * 60 + 30); // 5:30 PM
          break;
        case "20:00": // 8 PM draw - betting closes at 7:30 PM
          cutoffPassed = currentTimeInMinutes >= (19 * 60 + 30); // 7:30 PM
          break;
        default:
          cutoffPassed = currentTimeInMinutes >= (12 * 60); // Default to 12:00 PM
      }
    } else {
      // Kerala: After 2:30 PM today = bets for tomorrow's draw
      cutoffPassed = currentTimeInMinutes >= (14 * 60 + 30); // 2:30 PM
    }
    
    if (cutoffPassed) {
      targetDate.setDate(targetDate.getDate() + 1);
    }
    
    return targetDate;
  };

  // Smart countdown timer - shows time until next important event
  useEffect(() => {
    const updateTimer = () => {
      try {
        // Get current time in India timezone (UTC+5:30)
        const now = new Date();
        const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
        const indiaTime = new Date(utcTime + (5.5 * 60 * 60 * 1000));
        
        const currentHour = indiaTime.getHours();
        const currentMinute = indiaTime.getMinutes();
        
        let targetTime = new Date(indiaTime);
        
        // Check if current draw has results announced
        const hasResultsForToday = currentDraw && (currentDraw as any).keralaNumber && (currentDraw as any).nagalandNumber;
        
        // Results are now available immediately when admin sets them (no waiting period)
        
        if (hasResultsForToday) {
          // Results are already available - show countdown to next day
          targetTime.setDate(targetTime.getDate() + 1);
          targetTime.setHours(14, 0, 0, 0);
          setBettingStatus("open");
          setTimerMessage("Next draw betting closes in");
        } else if (currentHour < 14) {
          // Before 2 PM - count down to betting closure (2:00 PM today)
          targetTime.setHours(14, 0, 0, 0);
          setBettingStatus("open");
          setTimerMessage("Betting closes in");
        } else {
          // After betting cutoff but no results yet - show "Coming Soon"
          setBettingStatus("results");
          setTimerMessage("Coming Soon - Results will appear when announced");
          setTimeLeft({ hours: 0, minutes: 0, seconds: 0 });
          return;
        }
        
        const timeDiff = targetTime.getTime() - indiaTime.getTime();
        
        if (timeDiff > 0) {
          setTimeLeft({
            hours: Math.floor(timeDiff / (1000 * 60 * 60)),
            minutes: Math.floor((timeDiff % (1000 * 60 * 60)) / (1000 * 60)),
            seconds: Math.floor((timeDiff % (1000 * 60)) / 1000)
          });
        } else {
          setTimeLeft({ hours: 0, minutes: 0, seconds: 0 });
        }
        
        // Force refresh for all timer displays (Kerala + Nagaland)
        setRefreshTimers(prev => prev + 1);
        
      } catch (error) {
        console.error('Timer calculation error:', error);
        setTimeLeft({ hours: 0, minutes: 0, seconds: 0 });
        setBettingStatus("open");
        setTimerMessage("Loading...");
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [currentDraw]);

  // Helper functions for Nagaland multi-draw timers
  const getNagalandTimeLeft = (drawTime: string) => {
    try {
      const now = new Date();
      const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
      const indiaTime = new Date(utcTime + (5.5 * 60 * 60 * 1000));
      
      // Results are now available immediately when admin sets them
      const [hour, minute] = drawTime.split(':').map(Number);
      const targetTime = new Date(indiaTime);
      targetTime.setHours(hour, minute, 0, 0); // Exact draw time
      
      // If target time has passed today, show next day's time
      if (targetTime.getTime() <= indiaTime.getTime()) {
        targetTime.setDate(targetTime.getDate() + 1);
      }
      
      const timeDiff = targetTime.getTime() - indiaTime.getTime();
      
      if (timeDiff > 0) {
        const hours = Math.floor(timeDiff / (1000 * 60 * 60));
        const minutes = Math.floor((timeDiff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((timeDiff % (1000 * 60)) / 1000);
        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
      }
      
      return "00:00:00";
    } catch (error) {
      return "00:00:00";
    }
  };

  // Helper function for Kerala draw timer
  const getKeralaTimeLeft = () => {
    try {
      const now = new Date();
      const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
      const indiaTime = new Date(utcTime + (5.5 * 60 * 60 * 1000));
      
      // Kerala results are now available immediately when admin sets them
      const targetTime = new Date(indiaTime);
      targetTime.setHours(15, 0, 0, 0); // 3:00 PM draw time
      
      // If target time has passed today, show next day's time
      if (targetTime.getTime() <= indiaTime.getTime()) {
        targetTime.setDate(targetTime.getDate() + 1);
      }
      
      const timeDiff = targetTime.getTime() - indiaTime.getTime();
      
      if (timeDiff > 0) {
        const hours = Math.floor(timeDiff / (1000 * 60 * 60));
        const minutes = Math.floor((timeDiff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((timeDiff % (1000 * 60)) / 1000);
        
        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
      }
      
      return "00:00:00";
    } catch (error) {
      return "00:00:00";
    }
  };

  const getNagalandStatus = (drawTime: string) => {
    try {
      const now = new Date();
      const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
      const indiaTime = new Date(utcTime + (5.5 * 60 * 60 * 1000));
      
      const [hour, minute] = drawTime.split(':').map(Number);
      const targetTime = new Date(indiaTime);
      targetTime.setHours(hour, minute, 0, 0);
      
      // Check if we have results for this time slot AND if it's past the cutoff time
      let hasResult = false;
      let cutoffTime = new Date(indiaTime);
      
      if (drawTime === "13:00") {
        hasResult = !!(currentDraw as any)?.nagaland1PM;
        cutoffTime.setHours(12, 30, 0, 0); // 12:30 PM cutoff time for 1PM draw
      } else if (drawTime === "18:00") {
        hasResult = !!(currentDraw as any)?.nagaland6PM;
        cutoffTime.setHours(17, 30, 0, 0); // 5:30 PM cutoff time for 6PM draw  
      } else if (drawTime === "20:00") {
        hasResult = !!(currentDraw as any)?.nagaland8PM;
        cutoffTime.setHours(19, 30, 0, 0); // 7:30 PM cutoff time for 8PM draw
      }
      
      // Show results immediately if we have them
      if (hasResult) {
        return "Next Draw";
      }
      
      // If results exist but it's before cutoff time, show countdown
      if (hasResult && indiaTime.getTime() < cutoffTime.getTime()) {
        return "Until results";
      }
      
      if (targetTime.getTime() <= indiaTime.getTime()) {
        return "Next Draw";
      }
      
      return "Until results";
    } catch (error) {
      return "Loading...";
    }
  };

  // Kerala timer uses the same 1 PM countdown as Nagaland 1PM

  // Helper function to determine if Kerala results should be displayed
  const shouldShowKeralaResult = () => {
    const now = new Date();
    const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
    const indiaTime = new Date(utcTime + (5.5 * 60 * 60 * 1000));
    
    // Only show Kerala results after 3 PM (15:00)
    if (indiaTime.getHours() >= 15) {
      // Check current draw first
      let hasResult = !!(currentDraw as any)?.keralaNumber;
      
      // If not found, search through all draws for the most recent Kerala result BY DATE
      if (!hasResult && Array.isArray(allDraws) && allDraws.length > 0) {
        const sortedDraws = [...allDraws]
          .filter((draw: any) => draw.keralaNumber)
          .sort((a: any, b: any) => {
            if (a.drawDate !== b.drawDate) {
              return new Date(b.drawDate).getTime() - new Date(a.drawDate).getTime();
            }
            return b.id - a.id;
          });
        hasResult = sortedDraws.length > 0;
      }
      
      return hasResult;
    }
    return false; // Before 3 PM, always show "Coming Soon"
  };

  const getKeralaStatus = () => {
    try {
      // Check if we have results for Kerala
      const hasResult = !!(currentDraw as any)?.keralaNumber;
      
      if (hasResult && shouldShowKeralaResult()) {
        return "Next Draw";
      }
      
      return "Until results";
    } catch (error) {
      return "Loading...";
    }
  };

  // Helper function to determine if Nagaland results should be displayed
  const shouldShowNagalandResult = (drawTime: string) => {
    const now = new Date();
    const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
    const indiaTime = new Date(utcTime + (5.5 * 60 * 60 * 1000));
    
    if (drawTime === "13:00") {
      // Show Nagaland 1PM results only after 1 PM (13:00)
      if (indiaTime.getHours() >= 13) {
        // Check current draw first, then search through all draws
        if ((currentDraw as any)?.nagaland1PM) {
          return true;
        }
        // Search through all draws for the most recent Nagaland 1PM result BY DATE
        if (Array.isArray(allDraws) && allDraws.length > 0) {
          const sortedDraws = [...allDraws]
            .filter((draw: any) => draw.nagaland1PM)
            .sort((a: any, b: any) => {
              if (a.drawDate !== b.drawDate) {
                return new Date(b.drawDate).getTime() - new Date(a.drawDate).getTime();
              }
              return b.id - a.id;
            });
          return sortedDraws.length > 0;
        }
      }
    } else if (drawTime === "18:00") {
      // Show Nagaland 6PM results only after 6 PM (18:00)
      if (indiaTime.getHours() >= 18) {
        // Check current draw first, then search through all draws
        if ((currentDraw as any)?.nagaland6PM) {
          return true;
        }
        // Search through all draws for the most recent Nagaland 6PM result
        if (Array.isArray(allDraws) && allDraws.length > 0) {
          // Get today's date in IST
          const now = new Date();
          const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
          const indiaTime = new Date(utcTime + (5.5 * 60 * 60 * 1000));
          const today = indiaTime.toISOString().split('T')[0];
          
          // First, try to find today's draw with 6PM result
          const todayDrawWithResult = allDraws.find((draw: any) => 
            draw.drawDate === today && draw.nagaland6PM
          );
          if (todayDrawWithResult?.nagaland6PM) {
            return true;
          }
          
          // If no today's result, fall back to most recent historical result BY DATE, not by ID
          const sortedDraws = [...allDraws]
            .filter((draw: any) => draw.nagaland6PM) // Only draws with 6PM results
            .sort((a: any, b: any) => {
              // Sort by date DESC, then by ID DESC for same dates
              if (a.drawDate !== b.drawDate) {
                return new Date(b.drawDate).getTime() - new Date(a.drawDate).getTime();
              }
              return b.id - a.id;
            });
          return sortedDraws.length > 0;
        }
      }
    } else if (drawTime === "20:00") {
      // Show Nagaland 8PM results only after 8 PM (20:00)
      if (indiaTime.getHours() >= 20) {
        // Check current draw first, then search through all draws
        if ((currentDraw as any)?.nagaland8PM) {
          return true;
        }
        // Search through all draws for the most recent Nagaland 8PM result BY DATE
        if (Array.isArray(allDraws) && allDraws.length > 0) {
          const sortedDraws = [...allDraws]
            .filter((draw: any) => draw.nagaland8PM)
            .sort((a: any, b: any) => {
              if (a.drawDate !== b.drawDate) {
                return new Date(b.drawDate).getTime() - new Date(a.drawDate).getTime();
              }
              return b.id - a.id;
            });
          return sortedDraws.length > 0;
        }
      }
    }
    return false; // Before draw time, always show "Coming Soon"
  };

  // Step-by-step workflow functions
  const selectNumber = (number: string) => {
    // Check if Nagaland is selected but no time slot chosen
    if (betRegion === "Nagaland" && !betTimeSlot) {
      toast({
        title: "Time Slot Required",
        description: "Please select a draw time (1 PM, 4 PM, or 8 PM) for Nagaland bets",
        variant: "destructive"
      });
      return;
    }
    
    setSelectedNumber(number.padStart(3, '0'));
    setCurrentStep("betType");
  };

  const selectBetType = (betType: "exact" | "box" | "sequence" | "lastDigit") => {
    setSelectedBetType(betType);
    
    // If sequence type is selected, show position popup
    if (betType === "sequence") {
      setSequenceBaseNumber(selectedNumber);
      setShowSequencePopup(true);
    } else {
      setCurrentStep("amount");
    }
  };

  // Handle OC Sequence position selection
  const selectSequencePosition = (positionNumber: string) => {
    setSelectedNumber(positionNumber);
    setShowSequencePopup(false);
    setCurrentStep("amount");
  };

  const addNumberFromInput = () => {
    if (manualInput && parseInt(manualInput) >= 0 && parseInt(manualInput) <= 999) {
      // Check if Nagaland is selected but no time slot chosen
      if (betRegion === "Nagaland" && !betTimeSlot) {
        toast({
          title: "Time Slot Required",
          description: "Please select a draw time (1 PM, 4 PM, or 8 PM) for Nagaland bets",
          variant: "destructive"
        });
        return;
      }
      selectNumber(manualInput);
      setManualInput("");
    } else {
      toast({
        title: "Invalid Number",
        description: "Please enter a number between 0-999",
        variant: "destructive",
      });
    }
  };

  const addCompleteBet = () => {
    if (!selectedAmount || parseFloat(selectedAmount) < 10) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid draw amount (minimum ₹10)",
        variant: "destructive",
      });
      return;
    }

    if (parseFloat(selectedAmount) > 2000) {
      toast({
        title: "Amount Too High",
        description: "Maximum draw amount is ₹2000",
        variant: "destructive",
      });
      return;
    }

    // Add to draw slips
    const newBet = {
      number: selectedNumber,
      amount: selectedAmount,
      betType: selectedBetType,
      region: betRegion,
      timeSlot: betRegion === "Nagaland" ? betTimeSlot : "" // Include time slot for Nagaland
    };

    setBetSlips([...betSlips, newBet]);
    
    // Reset for next bet
    setCurrentStep("number");
    setSelectedNumber("");
    setSelectedBetType("exact");
    setSelectedAmount("");

    toast({
      title: "Draw Added!",
      description: `Number ${selectedNumber} (${selectedBetType === "exact" ? "Exact" : selectedBetType === "box" ? "Box" : selectedBetType === "sequence" ? "Sequence" : "Last Digit"}) for ₹${selectedAmount} added to your draw slip.`,
    });
  };



  // Add draw slip
  const addBetSlip = (number: string) => {
    if (!currentBetAmount || parseFloat(currentBetAmount) < 10) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid draw amount (minimum ₹10)",
        variant: "destructive",
      });
      return;
    }

    const existingSlipIndex = betSlips.findIndex(slip => slip.number === number.padStart(3, '0'));
    
    if (existingSlipIndex >= 0) {
      // Update existing draw slip
      const updatedSlips = [...betSlips];
      updatedSlips[existingSlipIndex] = {
        number: number.padStart(3, '0'),
        amount: currentBetAmount,
        betType: currentBetType,
        region: betRegion,
        timeSlot: betRegion === "Nagaland" ? betTimeSlot : ""
      };
      setBetSlips(updatedSlips);
    } else {
      // Add new draw slip
      setBetSlips([...betSlips, {
        number: number.padStart(3, '0'),
        amount: currentBetAmount,
        betType: currentBetType,
        region: betRegion,
        timeSlot: betRegion === "Nagaland" ? betTimeSlot : ""
      }]);
    }
  };

  // Remove draw slip
  const removeBetSlip = (index: number) => {
    setBetSlips(betSlips.filter((_, i) => i !== index));
  };

  // Place draw mutation
  const placeBetMutation = useMutation({
    mutationFn: async () => {
      if (!betSlips.length) return;
      
      // Place draw for each draw slip
      for (const slip of betSlips) {
        await apiRequest("POST", "/api/draws/place", {
          drawId: (currentDraw as any)?.id,
          betNumber: slip.number,
          betType: slip.betType,
          betRegion: slip.region,
          betTimeSlot: slip.timeSlot || "", // Include time slot for Nagaland
          amount: slip.amount
        });
      }
    },
    onSuccess: () => {
      toast({
        title: "Draws Placed Successfully!",
        description: `${betSlips.length} draw${betSlips.length !== 1 ? 's' : ''} placed successfully across ${betRegion === "Nagaland" && betTimeSlot ? `${betRegion} ${betTimeSlot === "13:00" ? "1PM" : betTimeSlot === "18:00" ? "6PM" : betTimeSlot === "20:00" ? "8PM" : betTimeSlot}` : betRegion || 'Kerala'}.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      queryClient.invalidateQueries({ queryKey: ["/api/bets/active"] });
      setBetSlips([]);
      setCurrentBetAmount("");
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/";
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

  // Individual draw placement mutation for step-by-step workflow
  const placeIndividualBetMutation = useMutation({
    mutationFn: async () => {
      // Validate amount before sending
      const amount = parseFloat(selectedAmount);
      if (!selectedAmount || isNaN(amount) || amount < 1 || amount > 2000) {
        throw new Error("Amount must be between ₹1 and ₹2,000");
      }
      
      await apiRequest("POST", "/api/draws/place", {
        drawId: (currentDraw as any)?.id,
        betNumber: selectedNumber,
        betType: selectedBetType,
        betRegion: betRegion,
        betTimeSlot: betRegion === "Nagaland" ? betTimeSlot : "", // Include time slot for Nagaland
        amount: selectedAmount
      });
    },
    onSuccess: () => {
      const timeSlotText = betRegion === "Nagaland" && betTimeSlot 
        ? ` - ${betTimeSlot === "13:00" ? "1PM" : betTimeSlot === "18:00" ? "6PM" : betTimeSlot === "20:00" ? "8PM" : betTimeSlot}`
        : "";
      toast({
        title: "Draw Placed Successfully!",
        description: `Your ${selectedBetType === "exact" ? "Exact Match" : selectedBetType === "box" ? "Box Match" : "Last Digit"} draw on ${selectedNumber} for ₹${selectedAmount} has been placed for ${betRegion || 'Kerala'}${timeSlotText}.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      queryClient.invalidateQueries({ queryKey: ["/api/bets/active"] });
      
      // Reset to start
      setCurrentStep("number");
      setSelectedNumber("");
      setSelectedBetType("exact");
      setSelectedAmount("");
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/";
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

  const calculateTotalBetAmount = () => {
    return betSlips.reduce((total, slip) => total + parseFloat(slip.amount), 0);
  };

  const calculateTotalPotentialWin = () => {
    return betSlips.reduce((total, slip) => {
      const amount = parseFloat(slip.amount);
      let multiplier = 1;
      switch (slip.betType) {
        case "exact": multiplier = 600; break;
        case "box": multiplier = 100; break;
        case "sequence": multiplier = 100; break;
        case "lastDigit": multiplier = 8; break;
      }
      return total + (amount * multiplier);
    }, 0);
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
      {/* Header Section - Logo, Wallet, Menu */}
      <div className="luckylottery-card p-3 animate-slide-up mb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 casino-chip rounded-xl flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
              </svg>
            </div>
            <div>
              <h1 className="text-white font-bold text-xl">LuckyLottery365</h1>
              <p className="text-slate-400 text-sm">Daily Lottery</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-3">
            <div className="luckylottery-glass px-3 py-2 rounded-xl">
              <div className="gold-text text-lg font-bold">
                ₹{(user as any)?.balance ? parseFloat((user as any).balance).toLocaleString() : "0"}
              </div>
              <div className="text-xs text-slate-400">Balance</div>
            </div>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="luckylottery-button-secondary p-3 rounded-xl text-white hover:scale-105 transition-transform">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M3 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 15a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
                  </svg>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 dropdown-menu-modern border-0">
                <DropdownMenuItem 
                  className="text-white hover:bg-white/10 cursor-pointer p-3 transition-colors"
                  onClick={() => {
                    queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
                    queryClient.invalidateQueries({ queryKey: ["/api/bets/active"] });
                    queryClient.invalidateQueries({ queryKey: ["/api/bets/recent"] });
                    queryClient.invalidateQueries({ queryKey: ["/api/draws/current"] });
                    queryClient.refetchQueries({ queryKey: ["/api/bets/recent"] });
                    queryClient.refetchQueries({ queryKey: ["/api/bets/active"] });
                    toast({ title: "Refreshed", description: "All data updated from server" });
                  }}
                >
                  <svg className="w-4 h-4 mr-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
                  </svg>
                  Refresh Data
                </DropdownMenuItem>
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
        {/* Daily Lottery Status */}
        <div className="luckylottery-card p-4 text-center animate-slide-up">
          <div className="text-center mb-4">
            <h3 className="text-white font-bold text-lg">
              Today's Draw Results
            </h3>
            <div className="text-yellow-400 text-sm mt-1">
              {new Date().toLocaleDateString('en-IN', { 
                weekday: 'long',
                day: '2-digit', 
                month: 'short', 
                year: 'numeric' 
              })}
            </div>
            <div className="text-slate-400 text-xs mt-1">
              {(() => {
                const now = new Date();
                const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
                const indiaTime = new Date(utcTime + (5.5 * 60 * 60 * 1000));
                const currentHour = indiaTime.getHours();
                const currentMinute = indiaTime.getMinutes();
                
                // Check if any of today's results should be visible
                const showsAnyTodayResults = shouldShowKeralaResult() || 
                  shouldShowNagalandResult("13:00") || 
                  shouldShowNagalandResult("18:00") || 
                  shouldShowNagalandResult("20:00");
                
                if (!showsAnyTodayResults) {
                  return "Showing previous results until cutoff times";
                }
                return "";
              })()}
            </div>
          </div>

          {/* Two Main Regions: Kerala (top) and Nagaland (bottom) */}
          <div className="space-y-3">
            {/* Kerala - Enhanced to match Nagaland size */}
            <div className="bg-gradient-to-br from-yellow-600/30 via-yellow-500/20 to-orange-500/30 p-4 rounded-2xl border border-yellow-500/40 shadow-lg">
              <div className="text-center mb-3">
                <div className="flex items-center justify-center gap-2">
                  <div className="w-3 h-3 bg-yellow-400 rounded-full animate-pulse"></div>
                  <div className="flex items-center gap-2 text-yellow-400 font-bold text-base">
                    Kerala State Lottery
                    <a 
                      href="https://statelottery.kerala.gov.in/English/index.php/" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-blue-400 hover:text-blue-300 transition-colors"
                      title="Verify on official Kerala state lottery website"
                    >
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                      </svg>
                    </a>
                  </div>
                  <div className="w-3 h-3 bg-yellow-400 rounded-full animate-pulse"></div>
                </div>
              </div>
              
              {/* Main Kerala Draw - Same structure as Nagaland draws */}
              <div className="bg-gradient-to-r from-yellow-500/20 to-orange-500/20 p-4 rounded-xl border border-yellow-400/30 mb-3">
                <div className="flex justify-between items-center">
                  <div className="text-left">
                    <div className="text-yellow-300 font-bold text-base mb-2">
                      3:00 PM • {currentDraw?.drawDate ? new Date(currentDraw.drawDate).toLocaleDateString('en-IN') : 'Today'}
                    </div>
                    <div className="gold-text text-2xl font-black">
                      {getKeralaDisplayResult()}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-yellow-200 text-sm font-bold">
                      {getKeralaTimeLeft()}
                    </div>
                    <div className="text-yellow-300 text-sm">
                      {getKeralaStatus()}
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Kerala Draw Info Cards */}
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-gradient-to-r from-yellow-500/10 to-orange-500/10 p-2 rounded-lg border border-yellow-400/20 text-center">
                  <div className="text-yellow-300 font-semibold text-xs">Betting Closes</div>
                  <div className="text-yellow-400 font-bold text-sm">2:00 PM</div>
                </div>
                <div className="bg-gradient-to-r from-yellow-500/10 to-orange-500/10 p-2 rounded-lg border border-yellow-400/20 text-center">
                  <div className="text-yellow-300 font-semibold text-xs">Next Draw After</div>
                  <div className="text-yellow-400 font-bold text-sm">3:00 PM</div>
                </div>
              </div>
            </div>

            {/* Nagaland - Contains 3 draws */}
            <div className="bg-gradient-to-br from-green-600/30 via-green-500/20 to-teal-500/30 p-4 rounded-2xl border border-green-500/40 shadow-lg">
              <div className="text-center mb-3">
                <div className="flex items-center justify-center gap-2">
                  <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
                  <div className="flex items-center gap-2 text-green-400 font-bold text-base">
                    Nagaland
                    <a 
                      href="https://lotterysambadresult.in/" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-blue-400 hover:text-blue-300 transition-colors"
                      title="Verify on official Nagaland lottery results website"
                    >
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                      </svg>
                    </a>
                  </div>
                  <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
                </div>
              </div>
              <div className="space-y-2">
                {/* Nagaland 1PM */}
                <div className="bg-gradient-to-r from-green-500/20 to-teal-500/20 p-3 rounded-xl border border-green-400/30">
                  <div className="flex justify-between items-center">
                    <div className="text-left">
                      <div className="text-green-300 font-bold text-sm mb-1">
                        1:00 PM • {currentDraw?.drawDate ? new Date(currentDraw.drawDate).toLocaleDateString('en-IN') : 'Today'}
                      </div>
                      <div className="gold-text text-xl font-black">
                        {getDisplayResult("13:00", "nagaland1PM")}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-green-300 text-xs">
                        {getNagalandStatus("13:00")}
                      </div>
                      <div className="text-green-200 text-xs font-bold">
                        {getNagalandTimeLeft("13:00")}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Nagaland 6PM */}
                <div className="bg-gradient-to-r from-green-500/20 to-teal-500/20 p-3 rounded-xl border border-green-400/30">
                  <div className="flex justify-between items-center">
                    <div className="text-left">
                      <div className="text-green-300 font-bold text-sm mb-1">
                        6:00 PM • {currentDraw?.drawDate ? new Date(currentDraw.drawDate).toLocaleDateString('en-IN') : 'Today'}
                      </div>
                      <div className="gold-text text-xl font-black">
                        {getDisplayResult("18:00", "nagaland6PM")}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-green-300 text-xs">
                        {getNagalandStatus("18:00")}
                      </div>
                      <div className="text-green-200 text-xs font-bold">
                        {getNagalandTimeLeft("18:00")}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Nagaland 8PM */}
                <div className="bg-gradient-to-r from-green-500/20 to-teal-500/20 p-3 rounded-xl border border-green-400/30">
                  <div className="flex justify-between items-center">
                    <div className="text-left">
                      <div className="text-green-300 font-bold text-sm mb-1">
                        8:00 PM • {currentDraw?.drawDate ? new Date(currentDraw.drawDate).toLocaleDateString('en-IN') : 'Today'}
                      </div>
                      <div className="gold-text text-xl font-black">
                        {getDisplayResult("20:00", "nagaland8PM")}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-green-300 text-xs">
                        {getNagalandStatus("20:00")}
                      </div>
                      <div className="text-green-200 text-xs font-bold">
                        {getNagalandTimeLeft("20:00")}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 text-slate-400 text-sm">
            Kerala: 1 daily draw (3PM) • Nagaland: 3 daily draws (1PM, 6PM, 8PM)
          </div>
          
          <div className="mt-2">
            <PreviousResultsModal />
          </div>
        </div>

        {/* Compact Betting Selection */}
        <div className="luckylottery-card p-3 animate-slide-up">
          <div className="flex items-center justify-center gap-2 mb-3">
            <svg className="w-5 h-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
            </svg>
            <h3 className="text-white font-bold text-base">Select Region & Time</h3>
          </div>

          {/* Draw Date Display - Shows actual betting date based on timing */}
          <div className="bg-blue-500/20 border border-blue-500/50 rounded-lg p-2 mb-3 text-center">
            <div className="text-blue-300 text-xs font-medium">DRAWING FOR</div>
            <div className="text-white font-bold text-sm">
              {getBettingDate().toLocaleDateString('en-IN', {
                weekday: 'short',
                day: '2-digit',
                month: 'short',
                year: 'numeric'
              })} Draw
            </div>
            <div className="text-blue-200 text-xs">
              {betRegion === "Nagaland" && betTimeSlot 
                ? `${betRegion} ${betTimeSlot === "13:00" ? "1 PM" : betTimeSlot === "18:00" ? "6 PM" : "8 PM"}`
                : betRegion || "Kerala"
              }
            </div>
          </div>
          
          {/* Region Selection */}
          <div className="grid grid-cols-2 gap-2 mb-3">
            {["Kerala", "Nagaland"].map((region) => (
              <button
                key={region}
                onClick={() => {
                  setBetRegion(region);
                  if (region === "Kerala") {
                    setBetTimeSlot(""); // Kerala doesn't need time slots
                  } else {
                    setBetTimeSlot(""); // Reset Nagaland time slot selection
                  }
                }}
                className={`p-3 rounded-lg font-bold text-sm transition-all duration-300 ${
                  betRegion === region
                    ? 'luckylottery-button-primary text-white'
                    : 'luckylottery-button-secondary text-white hover:scale-105'
                }`}
              >
                {region}
              </button>
            ))}
          </div>

          {/* Nagaland Time Slot Selection */}
          {betRegion === "Nagaland" && (
            <div className="grid grid-cols-3 gap-2">
              {[
                { slot: "13:00", label: "1PM", cutoff: "12:30" },
                { slot: "18:00", label: "6PM", cutoff: "5:30" },
                { slot: "20:00", label: "8PM", cutoff: "7:30" }
              ].map((timeSlot) => (
                <button
                  key={timeSlot.slot}
                  onClick={() => setBetTimeSlot(timeSlot.slot)}
                  className={`p-2 rounded-lg font-bold text-xs transition-all duration-300 ${
                    betTimeSlot === timeSlot.slot
                      ? 'bg-gradient-to-r from-green-500 to-teal-500 text-black'
                      : 'luckylottery-button-secondary text-white hover:scale-105'
                  }`}
                >
                  <div>{timeSlot.label}</div>
                  <div className="text-xs opacity-80">Closes {timeSlot.cutoff}</div>
                </button>
              ))}
            </div>
          )}
          
          {betRegion === "Nagaland" && !betTimeSlot && (
            <div className="text-center text-yellow-400 text-xs mt-2">
              ⚠️ Select a draw time to continue
            </div>
          )}
        </div>

        {/* Compact Number Selection */}
        <div className="luckylottery-card p-3 animate-slide-up">
          <div className="flex items-center justify-center gap-2 mb-3">
            <svg className="w-5 h-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
            </svg>
            <h3 className="text-white font-bold text-base">Enter Lucky Number</h3>
          </div>
          
          {/* Manual Input */}
          <div className="flex gap-2 mb-3">
            <input
              type="text"
              placeholder="000-999"
              value={manualInput}
              onChange={(e) => {
                const value = e.target.value.replace(/\D/g, '').slice(0, 3);
                setManualInput(value);
              }}
              className="luckylottery-input flex-1 h-12 text-center text-white placeholder-slate-400 rounded-lg text-lg font-mono"
              maxLength={3}
              onKeyPress={(e) => {
                if (e.key === 'Enter' && manualInput) {
                  addNumberFromInput();
                }
              }}
            />
            <button
              onClick={addNumberFromInput}
              disabled={!manualInput}
              className="luckylottery-button-primary px-4 h-12 rounded-lg font-bold text-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Select
            </button>
          </div>

          {/* Compact Number Scroll */}
          <div>
            <h4 className="text-slate-300 text-xs mb-2">Or pick from 000-999:</h4>
            <div className="flex gap-1 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-yellow-500 scrollbar-track-black/20">
              {Array.from({length: 1000}, (_, i) => String(i).padStart(3, '0')).map((number) => (
                <button
                  key={number}
                  onClick={() => selectNumber(number)}
                  className="number-button min-w-[50px] h-10 rounded-lg font-bold text-xs flex-shrink-0"
                >
                  {number}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Compact Draw Type Selection */}
        {currentStep === "betType" && (
          <div className="luckylottery-card p-3 animate-slide-up">
            <div className="flex items-center justify-center gap-2 mb-3">
              <svg className="w-5 h-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <h3 className="text-white font-bold text-base">Choose Draw Type for {selectedNumber}</h3>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: "exact", name: "Exact", payout: "600x", icon: "🎯" },
                { id: "box", name: "Box", payout: "100x", icon: "📦" },
                { id: "sequence", name: "OC Sequence", payout: "100x", icon: "🔗" },
                { id: "lastDigit", name: "Last Digit", payout: "8x", icon: "🔢" }
              ].map((type) => (
                <button
                  key={type.id}
                  onClick={() => selectBetType(type.id as "exact" | "box" | "sequence" | "lastDigit")}
                  className="p-3 rounded-lg text-center transition-all duration-300 luckylottery-button-secondary hover:scale-[1.02]"
                >
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-lg">{type.icon}</span>
                    <div className="font-semibold text-white text-sm">{type.name}</div>
                    <div className="font-bold text-xs gold-text">{type.payout}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Compact Amount Selection */}
        {currentStep === "amount" && (
          <div className="luckylottery-card p-3 animate-slide-up">
            <div className="flex items-center justify-center gap-2 mb-3">
              <svg className="w-5 h-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clipRule="evenodd" />
              </svg>
              <h3 className="text-white font-bold text-base">Enter Amount for {selectedNumber}</h3>
            </div>
            
            <div className="space-y-3">
              <input
                type="number"
                placeholder="Enter amount (Max: ₹2000)"
                value={selectedAmount}
                onChange={(e) => setSelectedAmount(e.target.value)}
                max="2000"
                min="1"
                className="luckylottery-input w-full h-12 text-center text-white placeholder-slate-400 rounded-lg text-lg"
              />
              
              {/* Quick amount buttons */}
              <div className="grid grid-cols-4 gap-2">
                {[10, 50, 100, 500].map((amount) => (
                  <button
                    key={amount}
                    onClick={() => setSelectedAmount(amount.toString())}
                    className="luckylottery-button-secondary h-10 rounded-lg font-bold text-xs text-white"
                  >
                    ₹{amount}
                  </button>
                ))}
              </div>

              {/* Compact potential win display */}
              {selectedAmount && parseInt(selectedAmount) > 0 && (
                <div className="bg-green-500/20 p-2 rounded-lg border border-green-500/50 text-center">
                  <p className="text-green-400 font-semibold text-sm">Potential Win:</p>
                  <p className="text-green-400 font-bold text-lg">
                    ₹{(parseInt(selectedAmount) * betMultipliers[selectedBetType]).toLocaleString()}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={addCompleteBet}
                  className="luckylottery-button-secondary h-12 rounded-lg font-bold text-sm"
                >
                  Add to Slip
                </button>
                <button
                  onClick={() => placeIndividualBetMutation.mutate()}
                  disabled={placeIndividualBetMutation.isPending || !selectedAmount || parseFloat(selectedAmount) < 1}
                  className="luckylottery-button-primary h-12 rounded-lg font-bold text-sm"
                >
                  {placeIndividualBetMutation.isPending ? "Placing..." : "Place Now"}
                </button>
              </div>
            </div>
          </div>
        )}



        {/* Draw Slips Display */}
        {betSlips.length > 0 && (
          <div className="luckylottery-card p-4 animate-slide-up">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-white font-bold text-lg">Your Draw Slips</h3>
              <span className="text-slate-400 text-sm">{betSlips.length} bets</span>
            </div>
            <div className="space-y-3 max-h-60 overflow-y-auto">
              {betSlips.map((slip, index) => (
                <div key={index} className="luckylottery-glass p-3 rounded-lg">
                  <div className="flex justify-between items-center">
                    <div>
                      <div className="text-white font-bold">#{slip.number}</div>
                      <div className="text-slate-400 text-sm">
                        {slip.betType === "exact" ? "Exact" : slip.betType === "box" ? "Box" : slip.betType === "sequence" ? "OC Sequence" : "Last Digit"} • 
                        {slip.region}{slip.timeSlot ? ` (${slip.timeSlot === "13:00" ? "1 PM" : slip.timeSlot === "18:00" ? "6 PM" : "8 PM"})` : ""} • ₹{slip.amount}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="text-right">
                        <div className="gold-text font-bold">
                          ₹{(parseFloat(slip.amount) * (slip.betType === "exact" ? 600 : slip.betType === "box" ? 100 : slip.betType === "sequence" ? 100 : 8)).toLocaleString()}
                        </div>
                        <div className="text-slate-400 text-sm">Potential</div>
                      </div>
                      <button
                        onClick={() => removeBetSlip(index)}
                        className="text-red-400 hover:text-red-300 p-1"
                      >
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 pt-4 border-t border-slate-700">
              <div className="flex justify-between text-white">
                <span>Total Draw Amount:</span>
                <span className="font-bold">₹{calculateTotalBetAmount().toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-yellow-400">
                <span>Total Potential Win:</span>
                <span className="font-bold">₹{calculateTotalPotentialWin().toLocaleString()}</span>
              </div>
            </div>
          </div>
        )}

        {/* Place Draw Button */}
        <button
          onClick={() => placeBetMutation.mutate()}
          disabled={
            betSlips.length === 0 || 
            placeBetMutation.isPending
          }
          className="w-full luckylottery-button-primary h-16 rounded-xl font-bold text-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 hover:scale-[1.02]"
        >
          {placeBetMutation.isPending ? (
            <div className="flex items-center justify-center">
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-3"></div>
              Placing Bets...
            </div>
          ) : (
            <div className="flex items-center justify-center gap-2">
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-8.293l-3-3a1 1 0 00-1.414 0l-3 3a1 1 0 001.414 1.414L9 9.414V13a1 1 0 102 0V9.414l1.293 1.293a1 1 0 001.414-1.414z" clipRule="evenodd" />
              </svg>
              {betSlips.length > 0 ? `Place ${betSlips.length} Draw${betSlips.length !== 1 ? 's' : ''}` : 'Add Numbers to Draw'}
            </div>
          )}
        </button>

        {/* Current Draws Section */}
        {activeBets && (activeBets as any[]).length > 0 && (
          <div className="luckylottery-card p-4 animate-slide-up">
            <div className="flex items-center justify-center gap-2 mb-4">
              <svg className="w-6 h-6 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <h3 className="text-white font-bold text-lg">Current Draws</h3>
            </div>
            <div className="space-y-3">
              {(activeBets as any[]).slice(0, 5).map((draw: any, index: number) => {
                const formatDrawDate = (dateStr: string) => {
                  const date = new Date(dateStr);
                  return date.toLocaleDateString('en-IN', { 
                    day: '2-digit', 
                    month: 'short', 
                    year: 'numeric' 
                  });
                };
                
                const formatDrawTime = (dateStr: string) => {
                  const date = new Date(dateStr);
                  return date.toLocaleTimeString('en-IN', { 
                    hour: '2-digit', 
                    minute: '2-digit' 
                  });
                };
                
                return (
                  <div key={index} className={`luckylottery-glass p-3 rounded-lg border-2 ${
                    draw.drawId === 41 ? 'border-blue-500 bg-blue-900/20' : 'border-green-500 bg-green-900/20'
                  }`}>
                    <div className="flex justify-between items-center">
                      <div className="flex items-start gap-3">
                        <div className="bg-yellow-500 text-black rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold mt-0.5 flex-shrink-0">
                          {index + 1}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <div className="text-white font-bold">{draw.betNumber} • {draw.betType === "exact" ? "Exact" : draw.betType === "box" ? "Box" : draw.betType === "sequence" ? "OC Sequence" : "Last Digit"}</div>
                            <div className={`px-2 py-1 rounded text-xs font-bold ${
                              draw.drawId === 41 ? 'bg-blue-600 text-white' : 'bg-green-600 text-white'
                            }`}>
                              {draw.drawId === 41 ? 'KERALA' : 'NAGALAND'}
                            </div>
                          </div>
                          <div className="text-slate-400 text-sm">
                            {draw.betRegion === "Nagaland" && draw.betTimeSlot 
                              ? `${draw.betRegion} ${
                                  draw.betTimeSlot === "13:00" ? "1PM" : 
                                  draw.betTimeSlot === "18:00" || draw.betTimeSlot === "16:00" ? "6PM" : 
                                  draw.betTimeSlot === "20:00" ? "8PM" : draw.betTimeSlot
                                }`
                              : draw.betRegion || 'Kerala'
                            } • ₹{draw.amount}
                          </div>
                          <div className="text-yellow-400 text-xs mt-1">
                            <strong>Bet ID #{draw.id}</strong> • <strong>Draw #{draw.drawId}</strong> • {formatDateIST(draw.drawDate)} • Entry: {formatTimeIST(draw.createdAt)} IST
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="gold-text font-bold">₹{draw.potentialWin}</div>
                        <div className="text-slate-400 text-sm">Potential</div>
                      </div>
                    </div>
                  </div>
                );
              })}
              {(activeBets as any[]).length > 5 && (
                <AllActiveBetsModal activeBets={activeBets as any} />
              )}
            </div>
          </div>
        )}

        {/* Recent Draws Section */}
        {recentBets && (recentBets as any[]).length > 0 && (
          <div className="luckylottery-card p-4 animate-slide-up">
            <div className="flex items-center justify-center gap-2 mb-4">
              <svg className="w-6 h-6 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
              </svg>
              <h3 className="text-white font-bold text-lg">Recent Draws</h3>
            </div>
            <div className="space-y-3">
              {(recentBets as any[]).slice(0, 10).map((draw: any, index: number) => {
                // Check if bet has been processed (isWinner is not null)
                const hasResult = draw.isWinner !== null;
                const isWinner = draw.isWinner === true;
                const isLoser = draw.isWinner === false;
                

                
                const formatDrawDate = (dateStr: string) => {
                  const date = new Date(dateStr);
                  return date.toLocaleDateString('en-IN', { 
                    day: '2-digit', 
                    month: 'short', 
                    year: 'numeric' 
                  });
                };
                
                const formatDrawTime = (dateStr: string) => {
                  const date = new Date(dateStr);
                  return date.toLocaleTimeString('en-IN', { 
                    hour: '2-digit', 
                    minute: '2-digit' 
                  });
                };
                
                return (
                  <div key={index} className={`luckylottery-glass p-3 rounded-lg border-2 ${
                    draw.drawId === 41 ? 'border-blue-500 bg-blue-900/20' : 'border-green-500 bg-green-900/20'
                  }`}>
                    <div className="flex justify-between items-center">
                      <div className="flex items-start gap-3">
                        <div className="bg-yellow-500 text-black rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold mt-0.5 flex-shrink-0">
                          {index + 1}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <div className="text-white font-bold">{draw.betNumber} • {draw.betType === "exact" ? "Exact" : draw.betType === "box" ? "Box" : draw.betType === "sequence" ? "OC Sequence" : "Last Digit"}</div>
                            <div className={`px-2 py-1 rounded text-xs font-bold ${
                              draw.drawId === 41 ? 'bg-blue-600 text-white' : 'bg-green-600 text-white'
                            }`}>
                              {draw.drawId === 41 ? 'KERALA' : 'NAGALAND'}
                            </div>
                          </div>
                          <div className="text-slate-400 text-sm">
                            {draw.betRegion === "Nagaland" && draw.betTimeSlot 
                              ? `${draw.betRegion} ${
                                  draw.betTimeSlot === "13:00" ? "1PM" : 
                                  draw.betTimeSlot === "18:00" || draw.betTimeSlot === "16:00" ? "6PM" : 
                                  draw.betTimeSlot === "20:00" ? "8PM" : draw.betTimeSlot
                                }`
                              : draw.betRegion || 'Kerala'
                            } • ₹{draw.amount}
                          </div>
                          <div className="text-yellow-400 text-xs mt-1">
                            <strong>Bet ID #{draw.id}</strong> • <strong>Draw #{draw.drawId}</strong> • {formatDateIST(draw.drawDate)} • Entry: {formatTimeIST(draw.createdAt)} IST
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        {isWinner ? (
                          <div className="text-green-400 font-bold">+₹{draw.actualWin}</div>
                        ) : isLoser ? (
                          <div className="text-red-400 font-bold">-₹{draw.amount}</div>
                        ) : (
                          <div className="text-slate-400">Pending</div>
                        )}
                        <div className="text-slate-400 text-sm">
                          {isWinner ? 'Won' : isLoser ? 'Lost' : 'Waiting'}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
              {recentBets && (recentBets as any[]).length > 10 && (
                <AllBetsModal recentBets={recentBets as any} />
              )}
            </div>
          </div>
        )}
      </div>

      {/* OC Sequence Position Selector Popup */}
      {showSequencePopup && typeof document !== 'undefined' && createPortal(
        <div 
          className="fixed inset-0 bg-black/80 flex items-center justify-center p-4"
          style={{ 
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 999999999
          }}
          onClick={() => setShowSequencePopup(false)}
        >
          <div 
            className="luckylottery-card p-6 rounded-xl max-w-sm w-full border border-yellow-500/30"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-center mb-6">
              <h3 className="text-white text-xl font-bold mb-2">Choose OC Sequence Position</h3>
              <div className="text-slate-400 text-sm mb-4">
                Your number: <span className="text-white font-bold">{sequenceBaseNumber}</span>
              </div>
              <p className="text-slate-400 text-xs">
                Select which digits to match (x = wildcard)
              </p>
            </div>

            <div className="space-y-3">
              {sequenceBaseNumber && sequenceBaseNumber.length === 3 && [
                {
                  display: `x${sequenceBaseNumber.slice(1)}`,
                  value: `x${sequenceBaseNumber.slice(1)}`,
                  description: `Match positions 2,3: ${sequenceBaseNumber[1]}${sequenceBaseNumber[2]}`
                },
                {
                  display: `${sequenceBaseNumber[0]}x${sequenceBaseNumber[2]}`,
                  value: `${sequenceBaseNumber[0]}x${sequenceBaseNumber[2]}`,
                  description: `Match positions 1,3: ${sequenceBaseNumber[0]}_${sequenceBaseNumber[2]}`
                },
                {
                  display: `${sequenceBaseNumber.slice(0, 2)}x`,
                  value: `${sequenceBaseNumber.slice(0, 2)}x`,
                  description: `Match positions 1,2: ${sequenceBaseNumber[0]}${sequenceBaseNumber[1]}_`
                }
              ].map((option, index) => (
                <button
                  key={index}
                  onClick={() => selectSequencePosition(option.value)}
                  className="w-full luckylottery-button-secondary p-4 rounded-lg hover:scale-[1.02] transition-all duration-200"
                >
                  <div className="text-center">
                    <div className="text-white font-bold text-lg mb-1">
                      {option.display}
                    </div>
                    <div className="text-slate-400 text-xs">
                      {option.description}
                    </div>
                  </div>
                </button>
              ))}
              
              <button
                onClick={() => selectSequencePosition(sequenceBaseNumber)}
                className="w-full luckylottery-button-primary p-4 rounded-lg hover:scale-[1.02] transition-all duration-200"
              >
                <div className="text-center">
                  <div className="text-white font-bold text-lg mb-1">
                    {sequenceBaseNumber}
                  </div>
                  <div className="text-slate-400 text-xs">
                    Full number match (all 3 digits)
                  </div>
                </div>
              </button>
            </div>

            <div className="mt-4 pt-4 border-t border-gray-700">
              <button
                onClick={() => setShowSequencePopup(false)}
                className="w-full text-slate-400 hover:text-white transition-colors text-sm py-2"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

// Modal to show all previous results with win/loss stats
function PreviousResultsModal() {
  const [isOpen, setIsOpen] = useState(false);
  
  // Fetch historical draws using public endpoint
  const { data: historicalDraws, isLoading } = useQuery({
    queryKey: ["/api/draws/history"],
    enabled: isOpen,
  });

  const modalContent = isOpen ? (
    <div
      className="fixed inset-0 bg-black/95 flex items-center justify-center p-4"
      style={{ 
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 999999999
      }}
      onClick={() => setIsOpen(false)}
    >
      <div 
        className="bg-gray-900 rounded-xl max-w-2xl w-full max-h-[80vh] overflow-hidden shadow-2xl border border-gray-600"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <div>
            <h3 className="text-white font-bold text-xl">Previous Results History</h3>
            <p className="text-slate-400 text-sm mt-1">Complete history with winning numbers</p>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <div className="p-6 overflow-y-auto max-h-[60vh]">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-8 h-8 border-2 border-yellow-400 border-t-transparent rounded-full animate-spin"></div>
              <span className="text-white ml-3">Loading results...</span>
            </div>
          ) : historicalDraws && Array.isArray(historicalDraws) && historicalDraws.length > 0 ? (
            <div className="space-y-4">
              {(historicalDraws as any[]).map((draw: any) => {
                const formatDate = (dateStr: string) => {
                  const date = new Date(dateStr);
                  return date.toLocaleDateString('en-IN', { 
                    weekday: 'short',
                    day: '2-digit', 
                    month: 'short', 
                    year: 'numeric' 
                  });
                };

                return (
                  <div key={draw.id} className="luckylottery-glass p-4 rounded-xl border border-gray-700">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h4 className="text-white font-bold text-lg">
                          {formatDate(draw.drawDate)}
                        </h4>
                        <p className="text-slate-400 text-sm">Draw #{draw.id}</p>
                      </div>
                      <div className="text-right">
                        <div className="text-slate-400 text-sm">Status</div>
                        <div className={`font-bold text-sm ${draw.isCompleted ? 'text-green-400' : 'text-yellow-400'}`}>
                          {draw.isCompleted ? 'Completed' : 'Pending'}
                        </div>
                      </div>
                    </div>

                    {/* Winning Numbers */}
                    <div className="space-y-3">
                      <div className="bg-gradient-to-r from-yellow-500 to-orange-500 p-4 rounded-lg text-center">
                        <div className="text-black text-sm font-medium mb-1">Kerala</div>
                        <div className="text-black text-2xl font-bold">
                          {draw.keralaNumber || "---"}
                        </div>
                      </div>
                      
                      {/* Nagaland Time Slots */}
                      <div className="bg-gradient-to-r from-green-500 to-teal-500 p-4 rounded-lg">
                        <div className="text-black text-sm font-medium mb-3 text-center">Nagaland</div>
                        <div className="grid grid-cols-3 gap-2">
                          <div className="text-center">
                            <div className="text-black text-xs font-medium">1:00 PM</div>
                            <div className="text-black text-lg font-bold">
                              {draw.nagaland1PM || "---"}
                            </div>
                          </div>
                          <div className="text-center">
                            <div className="text-black text-xs font-medium">6:00 PM</div>
                            <div className="text-black text-lg font-bold">
                              {draw.nagaland6PM || "---"}
                            </div>
                          </div>
                          <div className="text-center">
                            <div className="text-black text-xs font-medium">8:00 PM</div>
                            <div className="text-black text-lg font-bold">
                              {draw.nagaland8PM || "---"}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="text-gray-400 text-lg">No previous results found</div>
              <p className="text-slate-500 mt-2">Historical draws will appear here once completed</p>
            </div>
          )}
        </div>
      </div>
    </div>
  ) : null;

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="luckylottery-button-primary px-4 py-2 rounded-lg font-bold text-sm text-white"
      >
        View All
      </button>
      {typeof document !== 'undefined' && createPortal(modalContent, document.body)}
    </>
  );
}