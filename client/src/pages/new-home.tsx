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
      
      {/* Modern Minimal Interface */}
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black">
        {/* Game Status Banner */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3">
          <div className="container mx-auto px-4 flex items-center justify-center space-x-6 text-sm">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <span>Betting Open</span>
            </div>
            <div className="flex items-center space-x-2">
              <i className="fas fa-clock"></i>
              <span>Next Draw: 6h 23m</span>
            </div>
            <div className="flex items-center space-x-2">
              <i className="fas fa-users"></i>
              <span>1,247 Players Online</span>
            </div>
          </div>
        </div>

        {/* Main Game Interface */}
        <div className="container mx-auto px-4 py-8 flex justify-center">
          <ModernBettingInterface />
        </div>

        {/* Quick Stats Footer */}
        <div className="fixed bottom-0 left-0 right-0 bg-gray-900/95 backdrop-blur border-t border-gray-700 py-3">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-3 gap-4 text-center text-sm">
              <div>
                <div className="text-gray-400">Today's Prize</div>
                <div className="text-yellow-400 font-bold">₹2,45,000</div>
              </div>
              <div>
                <div className="text-gray-400">Last Winner</div>
                <div className="text-green-400 font-bold font-mono">724</div>
              </div>
              <div>
                <div className="text-gray-400">Jackpot</div>
                <div className="text-purple-400 font-bold">₹50L+</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}