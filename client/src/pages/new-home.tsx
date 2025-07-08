import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import Navigation from "@/components/navigation";
import ModernBettingInterface from "@/components/modern-betting-interface";

export default function NewHome() {
  const { user, isLoading, isAuthenticated } = useAuth();

  const { data: currentDraw } = useQuery({
    queryKey: ["/api/draws/current"],
    enabled: isAuthenticated,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-blue-400 text-lg">Loading Casino...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Navigation />
      
      {/* Professional Casino Interface - Inspired by modern gaming apps */}
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        {/* Status Bar */}
        <div className="bg-gradient-to-r from-emerald-600 to-teal-600 shadow-lg">
          <div className="max-w-7xl mx-auto px-4 py-3">
            <div className="flex items-center justify-center space-x-8 text-white text-sm">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                <span className="font-medium">Live Game</span>
              </div>
              <div className="flex items-center space-x-2">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                </svg>
                <span>Next Draw: 6h 23m</span>
              </div>
              <div className="flex items-center space-x-2">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3z" />
                </svg>
                <span>1,247 Online</span>
              </div>
            </div>
          </div>
        </div>

        {/* Main Gaming Area */}
        <div className="flex justify-center items-start min-h-[calc(100vh-140px)] py-8 px-4">
          <ModernBettingInterface />
        </div>

        {/* Stats Footer */}
        <div className="bg-slate-800/90 backdrop-blur border-t border-slate-700">
          <div className="max-w-7xl mx-auto px-4 py-4">
            <div className="grid grid-cols-3 gap-6 text-center">
              <div className="space-y-1">
                <div className="text-slate-400 text-xs uppercase tracking-wider">Prize Pool</div>
                <div className="text-amber-400 font-bold text-lg">₹2,45,000</div>
              </div>
              <div className="space-y-1">
                <div className="text-slate-400 text-xs uppercase tracking-wider">Last Result</div>
                <div className="text-emerald-400 font-mono font-bold text-lg">724</div>
              </div>
              <div className="space-y-1">
                <div className="text-slate-400 text-xs uppercase tracking-wider">Jackpot</div>
                <div className="text-purple-400 font-bold text-lg">₹50L+</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}