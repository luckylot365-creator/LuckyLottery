import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function RecentResults() {
  // Fetch user's betting history
  const { data: bets } = useQuery({
    queryKey: ["/api/bets/recent"],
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
        return "Exact";
      case "box":
        return "Box";
      case "lastDigit":
        return "Last Digit";
      default:
        return betType;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  return (
    <div className="mt-8">
      <Card className="lottery-card border-casino-gold/30">
        <CardHeader>
          <CardTitle className="text-xl font-playfair font-semibold text-casino-gold flex items-center">
            <i className="fas fa-history text-casino-gold mr-2"></i>
            Recent Results
          </CardTitle>
        </CardHeader>
        <CardContent>
          {bets && bets.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-casino-gold/30">
                    <th className="text-left py-3 px-4 text-gray-300 font-medium">Date</th>
                    <th className="text-left py-3 px-4 text-gray-300 font-medium">Your Bet</th>
                    <th className="text-left py-3 px-4 text-gray-300 font-medium">Type</th>
                    <th className="text-left py-3 px-4 text-gray-300 font-medium">Result</th>
                    <th className="text-right py-3 px-4 text-gray-300 font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {bets.slice(0, 10).map((bet: any) => (
                    <tr key={bet.id} className="border-b border-gray-700 hover:bg-casino-gray/10 transition-colors">
                      <td className="py-3 px-4 text-gray-300">
                        {formatDate(bet.createdAt)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-col">
                          <span className="font-mono font-semibold text-casino-gold">
                            {bet.betNumber}
                          </span>
                          <span className="text-xs text-gray-400 mt-1">
                            {bet.betRegion === "Nagaland" && bet.betTimeSlot 
                              ? `${bet.betRegion} ${
                                  bet.betTimeSlot === "13:00" ? "1PM" : 
                                  bet.betTimeSlot === "18:00" || bet.betTimeSlot === "16:00" ? "6PM" : 
                                  bet.betTimeSlot === "20:00" ? "8PM" : bet.betTimeSlot
                                }`
                              : bet.betRegion || "Kerala"
                            }
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`text-sm ${getBetTypeColor(bet.betType)}`}>
                          {getBetTypeLabel(bet.betType)}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {bet.isWinner === null ? (
                          // Check if this is a refunded bet (actual_win equals original amount)
                          bet.actualWin && parseFloat(bet.actualWin) === parseFloat(bet.amount) ? (
                            <span className="bg-blue-500/20 text-blue-400 px-2 py-1 rounded text-xs">
                              Refunded ({bet.id})
                            </span>
                          ) : (
                            <span className="bg-yellow-500/20 text-yellow-400 px-2 py-1 rounded text-xs">
                              Pending ({bet.id})
                            </span>
                          )
                        ) : bet.isWinner ? (
                          <span className="bg-green-500/20 text-green-400 px-2 py-1 rounded text-xs">
                            Win ({bet.id})
                          </span>
                        ) : (
                          <span className="bg-red-500/20 text-red-400 px-2 py-1 rounded text-xs">
                            Loss ({bet.id})
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {bet.isWinner === null ? (
                          // Check if this is a refunded bet
                          bet.actualWin && parseFloat(bet.actualWin) === parseFloat(bet.amount) ? (
                            <span className="text-blue-400">₹{parseFloat(bet.amount).toLocaleString()}</span>
                          ) : (
                            <span className="text-gray-400">-₹{parseFloat(bet.amount).toLocaleString()}</span>
                          )
                        ) : bet.isWinner ? (
                          <span className="text-casino-green">+₹{parseFloat(bet.actualWin).toLocaleString()}</span>
                        ) : (
                          <span className="text-red-400">-₹{parseFloat(bet.amount).toLocaleString()}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-400">
              <i className="fas fa-history text-4xl mb-4 opacity-50"></i>
              <p>No betting history yet</p>
              <p className="text-sm">Place your first bet to see results here</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
