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
      
      {/* MetaWin Style Casino Interface */}
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-violet-900 to-indigo-900 relative overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_80%,rgba(168,85,247,0.15),transparent_50%)] pointer-events-none"></div>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(139,92,246,0.15),transparent_50%)] pointer-events-none"></div>
        
        {/* Status Bar - MetaWin Style */}
        <div className="bg-gradient-to-r from-purple-600 via-violet-600 to-purple-700 shadow-2xl border-b border-purple-400/30">
          <div className="max-w-7xl mx-auto px-4 py-4">
            <div className="flex items-center justify-center space-x-8 text-white text-sm">
              <div className="flex items-center space-x-2 bg-white/10 px-4 py-2 rounded-full backdrop-blur-sm">
                <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse shadow-lg"></div>
                <span className="font-semibold">LIVE GAME</span>
              </div>
              <div className="flex items-center space-x-2 bg-white/10 px-4 py-2 rounded-full backdrop-blur-sm">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                </svg>
                <span className="font-semibold">Next: 6h 23m</span>
              </div>
              <div className="flex items-center space-x-2 bg-white/10 px-4 py-2 rounded-full backdrop-blur-sm">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3z" />
                </svg>
                <span className="font-semibold">1,247 Players</span>
              </div>
            </div>
          </div>
        </div>

        {/* Main Gaming Area - MetaWin Style */}
        <div className="flex justify-center items-start min-h-[calc(100vh-140px)] py-8 px-4">
          <ModernBettingInterface />
        </div>

        {/* Stats Footer - MetaWin Style */}
        <div className="bg-purple-900/80 backdrop-blur-xl border-t border-purple-400/30">
          <div className="max-w-7xl mx-auto px-4 py-5">
            <div className="grid grid-cols-3 gap-6 text-center">
              <div className="space-y-2">
                <div className="text-purple-200/80 text-xs uppercase tracking-wider font-semibold">Prize Pool</div>
                <div className="text-yellow-400 font-black text-xl">₹2,45,000</div>
              </div>
              <div className="space-y-2">
                <div className="text-purple-200/80 text-xs uppercase tracking-wider font-semibold">Last Winner</div>
                <div className="text-emerald-400 font-mono font-black text-xl">724</div>
              </div>
              <div className="space-y-2">
                <div className="text-purple-200/80 text-xs uppercase tracking-wider font-semibold">Mega Jackpot</div>
                <div className="text-orange-400 font-black text-xl">₹50L+</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}