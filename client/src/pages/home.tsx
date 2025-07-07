import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import Navigation from "@/components/navigation";
import BettingPanel from "@/components/betting-panel";
import Sidebar from "@/components/sidebar";
import RecentResults from "@/components/recent-results";

export default function Home() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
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
  }, [isAuthenticated, isLoading, toast]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-casino-dark flex items-center justify-center">
        <div className="text-center">
          <i className="fas fa-spinner fa-spin text-casino-gold text-4xl mb-4"></i>
          <p className="text-white">Loading your casino experience...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-casino-dark font-inter text-white">
      <Navigation />
      
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Enhanced Game Status Banner */}
        <div className="casino-card rounded-xl p-8 mb-8 relative overflow-hidden animate-slide-in-up">
          <div className="absolute inset-0 bg-gradient-to-r from-casino-red/20 via-casino-gold/20 to-casino-purple/20"></div>
          <div className="absolute top-0 right-0 w-32 h-32 bg-casino-gold/10 rounded-full -translate-y-16 translate-x-16 animate-pulse"></div>
          <div className="relative z-10">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center space-x-3 mb-4">
                  <i className="fas fa-crown text-casino-gold text-4xl animate-sparkle"></i>
                  <div>
                    <h2 className="text-4xl font-playfair font-bold text-casino-gold animate-neon-glow">Royal Draw</h2>
                    <p className="text-lg text-gray-300">Today's Premium Satta Matka</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                  <div className="bg-casino-gray/30 rounded-lg p-3 text-center">
                    <div className="text-casino-gold font-bold text-xl">₹2,45,000</div>
                    <div className="text-xs text-gray-400">Total Prize Pool</div>
                  </div>
                  <div className="bg-casino-gray/30 rounded-lg p-3 text-center">
                    <div className="text-casino-green font-bold text-xl">1,247</div>
                    <div className="text-xs text-gray-400">Active Players</div>
                  </div>
                  <div className="bg-casino-gray/30 rounded-lg p-3 text-center">
                    <div className="text-casino-purple font-bold text-xl">₹156</div>
                    <div className="text-xs text-gray-400">Avg Bet Amount</div>
                  </div>
                  <div className="bg-casino-gray/30 rounded-lg p-3 text-center">
                    <div className="text-casino-red font-bold text-xl">8:00 PM</div>
                    <div className="text-xs text-gray-400">Draw Time</div>
                  </div>
                </div>
                <div className="flex items-center space-x-6 text-sm">
                  <div className="flex items-center space-x-2 bg-casino-green/20 px-3 py-1 rounded-full">
                    <i className="fas fa-circle text-casino-green text-xs animate-pulse"></i>
                    <span className="text-casino-green font-semibold">LIVE BETTING</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <i className="fas fa-users text-casino-gold"></i>
                    <span>1,247 players online</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <i className="fas fa-clock text-casino-purple"></i>
                    <span>Next draw in 6h 23m</span>
                  </div>
                </div>
              </div>
              <div className="mt-6 lg:mt-0 lg:ml-8">
                <div className="text-center bg-casino-gray/40 rounded-xl p-6">
                  <div className="text-sm text-gray-400 mb-3">🏆 Yesterday's Winning Number</div>
                  <div className="flex space-x-3 justify-center mb-4">
                    <div className="w-16 h-16 bg-gradient-to-br from-casino-red to-red-800 rounded-full flex items-center justify-center text-2xl font-bold font-mono shadow-lg animate-float">
                      7
                    </div>
                    <div className="w-16 h-16 bg-gradient-to-br from-casino-green to-green-800 rounded-full flex items-center justify-center text-2xl font-bold font-mono shadow-lg animate-float" style={{animationDelay: '0.2s'}}>
                      2
                    </div>
                    <div className="w-16 h-16 bg-gradient-to-br from-casino-purple to-purple-800 rounded-full flex items-center justify-center text-2xl font-bold font-mono shadow-lg animate-float" style={{animationDelay: '0.4s'}}>
                      4
                    </div>
                  </div>
                  <div className="text-casino-gold font-semibold">47 Winners • ₹18.7L Paid</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <BettingPanel />
          </div>
          <div>
            <Sidebar />
          </div>
        </div>

        <RecentResults />
      </div>

      {/* Live Stats Ticker */}
      <div className="fixed top-20 left-0 right-0 z-40 bg-casino-dark/90 backdrop-blur border-y border-casino-gold/30 py-2 overflow-hidden">
        <div className="animate-marquee whitespace-nowrap text-sm text-casino-gold">
          <span className="mx-8">🔥 Latest Win: Player ****2341 won ₹85,000 on number 456 (Box Match)</span>
          <span className="mx-8">💰 Today's Biggest Win: ₹2,50,000 on Exact Match</span>
          <span className="mx-8">🎯 Most Popular Number Today: 123 (147 bets)</span>
          <span className="mx-8">⚡ Live Players: 1,247 • Total Bets Today: 8,934</span>
          <span className="mx-8">🏆 Yesterday Winners: 147 players won ₹18.7L total</span>
        </div>
      </div>

      {/* Enhanced Floating Action Buttons */}
      <div className="fixed bottom-6 right-6 space-y-4 z-50">
        <div className="relative group">
          <button className="casino-chip w-16 h-16 rounded-full flex items-center justify-center text-casino-dark hover:scale-110 transition-all duration-300 shadow-2xl animate-pulse">
            <i className="fas fa-bolt text-xl"></i>
          </button>
          <div className="absolute right-20 top-1/2 transform -translate-y-1/2 bg-casino-dark text-white px-3 py-1 rounded-lg text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap">
            Quick Bet ₹100
          </div>
        </div>
        
        <div className="relative group">
          <button className="bg-gradient-to-r from-casino-red to-red-700 hover:from-red-600 hover:to-casino-red w-16 h-16 rounded-full flex items-center justify-center text-white hover:scale-110 transition-all duration-300 shadow-2xl">
            <i className="fas fa-history text-xl"></i>
          </button>
          <div className="absolute right-20 top-1/2 transform -translate-y-1/2 bg-casino-dark text-white px-3 py-1 rounded-lg text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap">
            Bet History
          </div>
        </div>
        
        <div className="relative group">
          <button className="bg-gradient-to-r from-casino-purple to-purple-700 hover:from-purple-600 hover:to-casino-purple w-16 h-16 rounded-full flex items-center justify-center text-white hover:scale-110 transition-all duration-300 shadow-2xl">
            <i className="fas fa-chart-line text-xl"></i>
          </button>
          <div className="absolute right-20 top-1/2 transform -translate-y-1/2 bg-casino-dark text-white px-3 py-1 rounded-lg text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap">
            Statistics
          </div>
        </div>
        
        <div className="relative group">
          <button className="bg-gradient-to-r from-casino-green to-green-700 hover:from-green-600 hover:to-casino-green w-16 h-16 rounded-full flex items-center justify-center text-white hover:scale-110 transition-all duration-300 shadow-2xl">
            <i className="fas fa-headset text-xl"></i>
          </button>
          <div className="absolute right-20 top-1/2 transform -translate-y-1/2 bg-casino-dark text-white px-3 py-1 rounded-lg text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap">
            Support 24/7
          </div>
        </div>
      </div>
    </div>
  );
}
