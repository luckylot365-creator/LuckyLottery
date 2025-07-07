import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Sidebar() {
  // Fetch user stats
  const { data: stats } = useQuery({
    queryKey: ["/api/stats"],
  });

  // Fetch active bets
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
    <div className="space-y-6">
      
      {/* Quick Stats */}
      <Card className="casino-card border-casino-gold/30">
        <CardHeader>
          <CardTitle className="text-lg font-playfair font-semibold text-casino-gold flex items-center">
            <i className="fas fa-chart-line text-casino-gold mr-2"></i>
            Your Stats
          </CardTitle>
        </CardHeader>
        <CardContent>
          {stats ? (
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-300">Total Bets</span>
                <span className="font-semibold text-casino-gold">{stats.totalBets}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-300">Wins</span>
                <span className="font-semibold text-casino-green">{stats.wins}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-300">Win Rate</span>
                <span className="font-semibold text-casino-gold">{stats.winRate}%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-300">Total Winnings</span>
                <span className="font-semibold text-casino-green">
                  ₹{parseFloat(stats.totalWinnings).toLocaleString()}
                </span>
              </div>
            </div>
          ) : (
            <div className="text-center text-gray-400">
              <i className="fas fa-spinner fa-spin mb-2"></i>
              <p>Loading stats...</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Active Bets */}
      <Card className="casino-card border-casino-gold/30">
        <CardHeader>
          <CardTitle className="text-lg font-playfair font-semibold text-casino-gold flex items-center">
            <i className="fas fa-clock text-casino-gold mr-2"></i>
            Active Bets
          </CardTitle>
        </CardHeader>
        <CardContent>
          {activeBets && activeBets.length > 0 ? (
            <div className="space-y-3">
              {activeBets.slice(0, 5).map((bet: any) => (
                <div key={bet.id} className="bg-casino-gray/30 rounded-lg p-3">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-mono font-semibold text-casino-gold">
                      {bet.betNumber}
                    </span>
                    <span className="text-sm text-gray-300">
                      ₹{parseFloat(bet.amount).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className={getBetTypeColor(bet.betType)}>
                      {getBetTypeLabel(bet.betType)}
                    </span>
                    <span className="text-gray-400">Pending</span>
                  </div>
                  <div className="text-xs text-gray-400 mt-1">
                    Potential: ₹{parseFloat(bet.potentialWin).toLocaleString()}
                  </div>
                </div>
              ))}
              {activeBets.length > 5 && (
                <div className="text-center text-sm text-gray-400">
                  +{activeBets.length - 5} more bets
                </div>
              )}
            </div>
          ) : (
            <div className="text-center text-gray-400">
              <i className="fas fa-clock text-2xl mb-2 opacity-50"></i>
              <p className="text-sm">No active bets</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Lucky Numbers */}
      <Card className="casino-card border-casino-gold/30">
        <CardHeader>
          <CardTitle className="text-lg font-playfair font-semibold text-casino-gold flex items-center">
            <i className="fas fa-star text-casino-gold mr-2"></i>
            Lucky Numbers
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <div className="casino-chip w-12 h-12 rounded-full flex items-center justify-center font-bold text-casino-dark text-sm">
                7
              </div>
              <div className="casino-chip w-12 h-12 rounded-full flex items-center justify-center font-bold text-casino-dark text-sm">
                3
              </div>
              <div className="casino-chip w-12 h-12 rounded-full flex items-center justify-center font-bold text-casino-dark text-sm">
                9
              </div>
            </div>
            <p className="text-xs text-gray-400">Popular winning digits</p>
          </div>
        </CardContent>
      </Card>

    </div>
  );
}
