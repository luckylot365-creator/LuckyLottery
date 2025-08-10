import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";

export default function Sidebar() {
  const { user } = useAuth();
  
  // Fetch user stats
  const { data: stats } = useQuery({
    queryKey: ["/api/stats"],
  });

  // Fetch active draws
  const { data: activeBets } = useQuery({
    queryKey: ["/api/bets/active"],
  });

  const getBetTypeColor = (betType: string) => {
    switch (betType) {
      case "exact":
        return "text-casino-red";
      case "box":
        return "text-casino-green";
      case "lastDigit":
        return "text-casino-purple";
      default:
        return "text-gray-400";
    }
  };

  const getBetTypeLabel = (betType: string) => {
    switch (betType) {
      case "exact":
        return "Exact Match";
      case "box":
        return "Box Match";
      case "lastDigit":
        return "Last Digit";
      default:
        return betType;
    }
  };

  return (
    <div className="space-y-4">
      {/* Betting Tools */}
      <div className="bg-casino-dark/60 rounded-lg p-4 border border-casino-gold/20">
        <h3 className="text-sm font-semibold text-casino-gold mb-3 flex items-center">
          <i className="fas fa-tools mr-2"></i>
          Betting Tools
        </h3>
        <div className="space-y-3">
          <button className="w-full p-3 bg-casino-gold/20 hover:bg-casino-gold/30 rounded-lg text-casino-gold font-semibold transition-colors duration-300 flex items-center justify-center">
            <i className="fas fa-random mr-2"></i>
            Lucky Pick
          </button>
          <button className="w-full p-3 bg-casino-purple/20 hover:bg-casino-purple/30 rounded-lg text-casino-purple font-semibold transition-colors duration-300 flex items-center justify-center">
            <i className="fas fa-star mr-2"></i>
            Favorite Numbers
          </button>
          <button className="w-full p-3 bg-casino-green/20 hover:bg-casino-green/30 rounded-lg text-casino-green font-semibold transition-colors duration-300 flex items-center justify-center">
            <i className="fas fa-sync mr-2"></i>
            Auto Bet
          </button>
        </div>
      </div>

      {/* Active Bets */}
      <div className="bg-casino-dark/60 rounded-lg p-4 border border-casino-gold/20">
        <h3 className="text-sm font-semibold text-casino-gold mb-3 flex items-center">
          <i className="fas fa-dice mr-2"></i>
          Active Draws ({activeBets?.length || 0})
        </h3>
        <div className="space-y-3 max-h-64 overflow-y-auto">
          {activeBets && activeBets.length > 0 ? (
            activeBets.map((draw: any, index: number) => (
              <div key={draw.id} className="bg-casino-gray/20 rounded-lg p-3 border border-casino-gold/10">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="bg-yellow-500 text-black rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">
                      {index + 1}
                    </div>
                    <span className="font-mono font-bold text-casino-gold">
                      {draw.betNumber}
                    </span>
                  </div>
                  <span className="text-casino-green font-semibold">
                    ₹{draw.amount}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className={getBetTypeColor(draw.betType)}>
                    {getBetTypeLabel(draw.betType)}
                  </span>
                  <span className="text-gray-400">
                    Potential: ₹{draw.potentialWin}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-6 text-gray-400">
              <i className="fas fa-dice text-2xl mb-2 block"></i>
              <p className="text-sm">No active bets</p>
              <p className="text-xs">Place a bet to get started</p>
            </div>
          )}
        </div>
      </div>

      {/* Quick Bet Options */}
      <div className="bg-casino-dark/60 rounded-lg p-4 border border-casino-gold/20">
        <h3 className="text-sm font-semibold text-casino-gold mb-3 flex items-center">
          <i className="fas fa-bolt mr-2"></i>
          Quick Bets
        </h3>
        <div className="grid grid-cols-3 gap-2">
          {[10, 50, 100, 500, 1000, 5000].map((amount) => (
            <button
              key={amount}
              className="p-2 bg-casino-gray/20 hover:bg-casino-gold/20 rounded-lg text-xs font-semibold text-casino-gold border border-casino-gold/30 hover:border-casino-gold/60 transition-all duration-300"
            >
              ₹{amount}
            </button>
          ))}
        </div>
      </div>

      {/* Game Settings */}
      <div className="bg-casino-dark/60 rounded-lg p-4 border border-casino-gold/20">
        <h3 className="text-sm font-semibold text-casino-gold mb-3 flex items-center">
          <i className="fas fa-cog mr-2"></i>
          Settings
        </h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-300">Sound Effects</span>
            <button className="w-10 h-6 bg-casino-green rounded-full relative">
              <div className="w-4 h-4 bg-white rounded-full absolute top-1 right-1 transition-transform"></div>
            </button>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-300">Auto Confirm</span>
            <button className="w-10 h-6 bg-casino-gray rounded-full relative">
              <div className="w-4 h-4 bg-white rounded-full absolute top-1 left-1 transition-transform"></div>
            </button>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-300">Notifications</span>
            <button className="w-10 h-6 bg-casino-green rounded-full relative">
              <div className="w-4 h-4 bg-white rounded-full absolute top-1 right-1 transition-transform"></div>
            </button>
          </div>
        </div>
      </div>

      {/* Support */}
      <div className="bg-gradient-to-r from-casino-green/20 to-casino-blue/20 rounded-lg p-4 border border-casino-green/30">
        <h3 className="text-sm font-semibold text-casino-green mb-3 flex items-center">
          <i className="fas fa-headset mr-2"></i>
          Need Help?
        </h3>
        <div className="space-y-2">
          <button className="w-full p-2 bg-casino-green/20 hover:bg-casino-green/30 rounded-lg text-casino-green text-sm font-semibold transition-colors duration-300 flex items-center justify-center">
            <i className="fas fa-comments mr-2"></i>
            Live Chat
          </button>
          <button className="w-full p-2 bg-casino-blue/20 hover:bg-casino-blue/30 rounded-lg text-casino-blue text-sm font-semibold transition-colors duration-300 flex items-center justify-center">
            <i className="fas fa-book mr-2"></i>
            Game Rules
          </button>
        </div>
      </div>
    </div>
  );
}