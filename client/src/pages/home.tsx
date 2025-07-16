import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import Navigation from "@/components/navigation";
import IndividualBettingInterface from "@/components/individual-betting-interface";
import Sidebar from "@/components/sidebar";
import RecentResults from "@/components/recent-results";

export default function Home() {
  const { user, isLoading, isAuthenticated } = useAuth();

  const { data: userStats } = useQuery({
    queryKey: ["/api/stats"],
    enabled: isAuthenticated,
  });

  const { data: currentDraw } = useQuery({
    queryKey: ["/api/draws/current"],
    enabled: isAuthenticated,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-casino-dark flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-casino-gold border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-casino-gold">Loading Royal Casino...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-casino-dark flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-casino-gold mb-4">Access Denied</h1>
          <p className="text-gray-300 mb-6">Please log in to access the casino.</p>
          <Link href="/api/login" className="bg-casino-gold text-casino-dark px-6 py-2 rounded-lg font-semibold hover:bg-yellow-500 transition-colors">
            Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-casino-dark font-inter text-white">
      <Navigation />
      
      {/* Live Stats Ticker */}
      <div className="fixed top-20 left-0 right-0 z-40 bg-gradient-to-r from-casino-red/20 via-casino-gold/20 to-casino-purple/20 backdrop-blur border-y border-casino-gold/30 py-2 overflow-hidden">
        <div className="animate-marquee whitespace-nowrap text-sm text-casino-gold font-semibold">
          <span className="mx-8">🔥 Latest Win: Player ****2341 won ₹85,000 on number 456 (Box Match)</span>
          <span className="mx-8">💰 Today's Biggest Win: ₹2,50,000 on Exact Match</span>
          <span className="mx-8">🎯 Most Popular Number Today: 123 (147 bets)</span>
          <span className="mx-8">⚡ Live Players: 1,247 • Total Bets Today: 8,934</span>
          <span className="mx-8">🏆 Yesterday Winners: 147 players won ₹18.7L total</span>
        </div>
      </div>

      {/* Professional Roulette-Style Interface */}
      <div className="pt-24 px-4 max-w-[1920px] mx-auto">
        {/* Top Section: Game Status & Controls - Mobile Responsive */}
        <div className="bg-gradient-to-br from-casino-gray/40 via-casino-dark/60 to-casino-gray/40 rounded-t-2xl border border-casino-gold/30 p-4 lg:p-6 mb-0">
          <div className="flex flex-col space-y-4 lg:flex-row lg:justify-between lg:items-center lg:space-y-0 lg:gap-6">
            {/* Game Info */}
            <div className="flex flex-col space-y-4 lg:flex-row lg:items-center lg:space-y-0 lg:space-x-6">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 lg:w-12 lg:h-12 bg-gradient-to-br from-casino-gold to-yellow-600 rounded-full flex items-center justify-center">
                  <i className="fas fa-crown text-casino-dark text-lg lg:text-xl"></i>
                </div>
                <div>
                  <h1 className="text-xl lg:text-2xl font-bold text-casino-gold">Royal Matka</h1>
                  <p className="text-gray-300 text-xs lg:text-sm">Live Game • Table ID: RM001</p>
                </div>
              </div>
              
              <div className="hidden lg:block h-8 w-px bg-casino-gold/30"></div>
              
              <div className="flex flex-col space-y-2 lg:flex-row lg:items-center lg:space-y-0 lg:space-x-4 text-sm">
                <div className="flex items-center space-x-2 bg-casino-green/20 px-3 py-1 rounded-full">
                  <div className="w-2 h-2 bg-casino-green rounded-full animate-pulse"></div>
                  <span className="text-casino-green font-semibold text-xs lg:text-sm">BETTING OPEN</span>
                </div>
                <div className="text-gray-300 text-xs lg:text-sm">
                  <i className="fas fa-clock mr-1"></i>
                  Next Draw: 6h 23m
                </div>
              </div>
            </div>

            {/* Dealer & Stats */}
            <div className="grid grid-cols-3 gap-3 lg:flex lg:items-center lg:space-x-6 lg:gap-0">
              <div className="text-center lg:text-right">
                <div className="text-xs text-gray-400">Prize Pool</div>
                <div className="text-sm lg:text-xl font-bold text-casino-gold">₹2,45,000</div>
              </div>
              <div className="text-center lg:text-right">
                <div className="text-xs text-gray-400">Players</div>
                <div className="text-sm lg:text-xl font-bold text-casino-green">1,247</div>
              </div>
              <div className="text-center lg:text-right">
                <div className="text-xs text-gray-400">Last Result</div>
                <div className="text-sm lg:text-xl font-bold text-casino-purple font-mono">724</div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Gaming Interface - Mobile Responsive */}
        <div className="bg-gradient-to-br from-casino-gray/20 via-casino-dark/80 to-casino-gray/20 border-x border-casino-gold/30">
          {/* Desktop Layout */}
          <div className="hidden lg:grid lg:grid-cols-12 gap-0 min-h-[600px]">
            {/* Left Sidebar: Statistics & History */}
            <div className="col-span-3 bg-casino-gray/10 border-r border-casino-gold/20 p-4">
              <div className="space-y-4">
                {/* Recent Results */}
                <div className="bg-casino-dark/60 rounded-lg p-4 border border-casino-gold/20">
                  <h3 className="text-sm font-semibold text-casino-gold mb-3 flex items-center">
                    <i className="fas fa-history mr-2"></i>
                    Last 10 Results
                  </h3>
                  <div className="space-y-2">
                    {[724, 156, 892, 347, 691, 285, 739, 461, 528, 74].map((num, idx) => (
                      <div key={idx} className="flex items-center justify-between text-sm">
                        <span className="text-gray-300">#{idx + 1}</span>
                        <span className="font-mono font-bold text-casino-gold">{num.toString().padStart(3, '0')}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Hot Numbers */}
                <div className="bg-casino-dark/60 rounded-lg p-4 border border-casino-gold/20">
                  <h3 className="text-sm font-semibold text-casino-red mb-3 flex items-center">
                    <i className="fas fa-fire mr-2"></i>
                    Hot Numbers
                  </h3>
                  <div className="grid grid-cols-3 gap-2">
                    {[123, 456, 789, 234, 567, 890].map((num) => (
                      <div key={num} className="bg-casino-red/20 rounded-lg p-2 text-center">
                        <div className="text-xs font-mono font-bold text-casino-red">{num}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Player Stats */}
                <div className="bg-casino-dark/60 rounded-lg p-4 border border-casino-gold/20">
                  <h3 className="text-sm font-semibold text-casino-purple mb-3 flex items-center">
                    <i className="fas fa-user mr-2"></i>
                    Your Stats
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Balance:</span>
                      <span className="font-bold text-casino-green">₹{user?.balance || '10,000'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Total Bets:</span>
                      <span className="text-white">{userStats?.totalBets || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Wins:</span>
                      <span className="text-white">{userStats?.wins || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Win Rate:</span>
                      <span className="text-white">{userStats?.winRate ? userStats.winRate.toFixed(1) : 0}%</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Center: Main Betting Area */}
            <div className="col-span-6 p-6">
              <IndividualBettingInterface />
            </div>

            {/* Right Sidebar: Betting Controls */}
            <div className="col-span-3 bg-casino-gray/10 border-l border-casino-gold/20 p-4">
              <Sidebar />
            </div>
          </div>

          {/* Mobile Layout */}
          <div className="lg:hidden p-4 space-y-4">
            {/* Mobile Betting Panel */}
            <IndividualBettingInterface />
            
            {/* Mobile Stats Summary */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-casino-dark/60 rounded-lg p-3 border border-casino-gold/20">
                <h4 className="text-xs font-semibold text-casino-gold mb-2">Your Balance</h4>
                <div className="text-lg font-bold text-casino-green">₹{user?.balance || '10,000'}</div>
              </div>
              <div className="bg-casino-dark/60 rounded-lg p-3 border border-casino-gold/20">
                <h4 className="text-xs font-semibold text-casino-purple mb-2">Total Bets</h4>
                <div className="text-lg font-bold text-white">{userStats?.totalBets || 0}</div>
              </div>
            </div>
            
            {/* Mobile Sidebar */}
            <Sidebar />
          </div>
        </div>

        {/* Bottom Section: Recent Activity */}
        <div className="bg-gradient-to-br from-casino-gray/40 via-casino-dark/60 to-casino-gray/40 rounded-b-2xl border border-casino-gold/30 border-t-0 p-6">
          <RecentResults />
        </div>
      </div>

      {/* Professional Floating Controls */}
      <div className="fixed bottom-6 right-6 space-y-3 z-50">
        <div className="relative group">
          <button className="w-14 h-14 bg-gradient-to-br from-casino-gold to-yellow-600 hover:from-yellow-500 hover:to-casino-gold rounded-full flex items-center justify-center shadow-lg hover:shadow-2xl transition-all duration-300 hover:scale-105">
            <i className="fas fa-bolt text-casino-dark text-lg"></i>
          </button>
          <div className="absolute right-16 top-1/2 transform -translate-y-1/2 bg-casino-dark/90 text-white px-3 py-1 rounded-lg text-xs opacity-0 group-hover:opacity-100 transition-all duration-300 whitespace-nowrap backdrop-blur">
            Quick Bet
          </div>
        </div>
        
        <div className="relative group">
          <button className="w-14 h-14 bg-gradient-to-br from-casino-purple to-purple-700 hover:from-purple-600 hover:to-casino-purple rounded-full flex items-center justify-center shadow-lg hover:shadow-2xl transition-all duration-300 hover:scale-105">
            <i className="fas fa-chart-line text-white text-lg"></i>
          </button>
          <div className="absolute right-16 top-1/2 transform -translate-y-1/2 bg-casino-dark/90 text-white px-3 py-1 rounded-lg text-xs opacity-0 group-hover:opacity-100 transition-all duration-300 whitespace-nowrap backdrop-blur">
            Statistics
          </div>
        </div>
        
        <div className="relative group">
          <button className="w-14 h-14 bg-gradient-to-br from-casino-green to-green-700 hover:from-green-600 hover:to-casino-green rounded-full flex items-center justify-center shadow-lg hover:shadow-2xl transition-all duration-300 hover:scale-105">
            <i className="fas fa-headset text-white text-lg"></i>
          </button>
          <div className="absolute right-16 top-1/2 transform -translate-y-1/2 bg-casino-dark/90 text-white px-3 py-1 rounded-lg text-xs opacity-0 group-hover:opacity-100 transition-all duration-300 whitespace-nowrap backdrop-blur">
            Support
          </div>
        </div>
      </div>
    </div>
  );
}