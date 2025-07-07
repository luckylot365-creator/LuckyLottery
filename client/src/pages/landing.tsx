import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function Landing() {
  return (
    <div className="min-h-screen bg-casino-dark text-white flex items-center justify-center px-6">
      <div className="max-w-4xl mx-auto text-center">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-center space-x-4 mb-4">
            <i className="fas fa-crown text-casino-gold text-6xl"></i>
            <h1 className="text-6xl font-playfair font-bold text-casino-gold">Royal Casino</h1>
          </div>
          <p className="text-2xl text-gray-300 font-playfair">Premium Satta Matka Experience</p>
        </div>

        {/* Main Content */}
        <Card className="casino-card border-casino-gold/30 mb-8">
          <CardContent className="p-12">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
              <div className="text-center">
                <div className="w-20 h-20 bg-casino-red rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="fas fa-bullseye text-white text-2xl"></i>
                </div>
                <h3 className="text-xl font-semibold text-casino-gold mb-2">Exact Match</h3>
                <p className="text-gray-300 mb-2">Match the exact 3-digit sequence</p>
                <div className="text-3xl font-bold text-casino-gold">500x</div>
                <div className="text-sm text-gray-400">Payout</div>
              </div>
              
              <div className="text-center">
                <div className="w-20 h-20 bg-casino-green rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="fas fa-cubes text-white text-2xl"></i>
                </div>
                <h3 className="text-xl font-semibold text-casino-gold mb-2">Box Match</h3>
                <p className="text-gray-300 mb-2">Any arrangement of digits</p>
                <div className="text-3xl font-bold text-casino-gold">80x</div>
                <div className="text-sm text-gray-400">Payout</div>
              </div>
              
              <div className="text-center">
                <div className="w-20 h-20 bg-casino-purple rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="fas fa-hashtag text-white text-2xl"></i>
                </div>
                <h3 className="text-xl font-semibold text-casino-gold mb-2">Last Digit</h3>
                <p className="text-gray-300 mb-2">Match the final digit</p>
                <div className="text-3xl font-bold text-casino-gold">8x</div>
                <div className="text-sm text-gray-400">Payout</div>
              </div>
            </div>

            <div className="text-center mb-8">
              <h2 className="text-3xl font-playfair font-bold text-casino-gold mb-4">
                Start Your Gaming Journey
              </h2>
              <p className="text-lg text-gray-300 mb-6">
                Join thousands of players in the most exciting Satta Matka experience online.
                <br />
                Daily draws with massive payouts and secure play money system.
              </p>
            </div>

            <div className="flex justify-center">
              <Button 
                onClick={() => window.location.href = '/api/login'}
                className="bg-gradient-to-r from-casino-gold to-yellow-500 hover:from-yellow-500 hover:to-casino-gold text-casino-dark font-semibold py-4 px-8 text-lg rounded-lg transition-all transform hover:scale-105"
              >
                <i className="fas fa-sign-in-alt mr-2"></i>
                Enter Casino
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Features */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
          <div className="casino-card p-6 rounded-lg">
            <i className="fas fa-shield-alt text-casino-gold text-3xl mb-4"></i>
            <h3 className="text-lg font-semibold text-white mb-2">Secure & Safe</h3>
            <p className="text-gray-400 text-sm">Play money system with secure authentication</p>
          </div>
          
          <div className="casino-card p-6 rounded-lg">
            <i className="fas fa-clock text-casino-gold text-3xl mb-4"></i>
            <h3 className="text-lg font-semibold text-white mb-2">Daily Draws</h3>
            <p className="text-gray-400 text-sm">Regular draws with exciting opportunities to win</p>
          </div>
          
          <div className="casino-card p-6 rounded-lg">
            <i className="fas fa-trophy text-casino-gold text-3xl mb-4"></i>
            <h3 className="text-lg font-semibold text-white mb-2">Big Payouts</h3>
            <p className="text-gray-400 text-sm">Up to 500x multiplier on your bets</p>
          </div>
        </div>
      </div>
    </div>
  );
}
