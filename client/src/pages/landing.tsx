import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";

export default function Landing() {
  const [currentNumber, setCurrentNumber] = useState("724");
  const [isAnimating, setIsAnimating] = useState(false);

  // Animate winning numbers
  useEffect(() => {
    const interval = setInterval(() => {
      setIsAnimating(true);
      setTimeout(() => {
        const numbers = ["724", "123", "456", "789", "000", "111", "555"];
        setCurrentNumber(numbers[Math.floor(Math.random() * numbers.length)]);
        setIsAnimating(false);
      }, 300);
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-casino-dark text-white relative overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-20 left-10 w-32 h-32 border-4 border-casino-gold rounded-full animate-pulse"></div>
        <div className="absolute top-40 right-20 w-24 h-24 border-2 border-casino-red rounded-full animate-bounce"></div>
        <div className="absolute bottom-20 left-20 w-28 h-28 border-3 border-casino-green rounded-full animate-spin"></div>
        <div className="absolute bottom-40 right-10 w-36 h-36 border-2 border-casino-purple rounded-full animate-pulse"></div>
      </div>

      <div className="relative z-10 flex items-center justify-center min-h-screen px-6">
        <div className="max-w-6xl mx-auto text-center">
          {/* Header */}
          <div className="mb-12">
            <div className="flex items-center justify-center space-x-4 mb-6 animate-glow">
              <i className="fas fa-crown text-casino-gold text-8xl drop-shadow-lg"></i>
              <h1 className="text-8xl font-playfair font-bold text-casino-gold drop-shadow-2xl">Royal Casino</h1>
            </div>
            <p className="text-3xl text-gray-300 font-playfair mb-4">Premium LuckyLottery365 Experience</p>
            <div className="flex items-center justify-center space-x-2 text-casino-gold">
              <i className="fas fa-star"></i>
              <span className="text-lg">India's Most Trusted Gaming Platform</span>
              <i className="fas fa-star"></i>
            </div>
          </div>

          {/* Live Demo Section */}
          <div className="mb-12">
            <Card className="lottery-card border-casino-gold/50 bg-gradient-to-br from-casino-gray/40 to-casino-dark/60 backdrop-blur">
              <CardContent className="p-8">
                <h3 className="text-2xl font-playfair font-bold text-casino-gold mb-6 text-center">
                  🎰 Live Demo - Yesterday's Winning Number
                </h3>
                <div className="flex items-center justify-center space-x-4 mb-6">
                  <div className="text-center">
                    <div className="text-sm text-gray-400 mb-2">Winning Number</div>
                    <div className="flex space-x-2">
                      {currentNumber.split('').map((digit, index) => (
                        <div
                          key={index}
                          className={`w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold font-mono transition-all duration-300 ${
                            isAnimating ? 'scale-110 rotate-12' : 'scale-100 rotate-0'
                          }`}
                          style={{
                            background: index === 0 ? 'linear-gradient(135deg, #dc2626, #991b1b)' :
                                      index === 1 ? 'linear-gradient(135deg, #059669, #047857)' :
                                      'linear-gradient(135deg, #7c3aed, #5b21b6)',
                            boxShadow: '0 4px 15px rgba(0,0,0,0.3), inset 0 1px 2px rgba(255,255,255,0.1)'
                          }}
                        >
                          {digit}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="text-center">
                  <div className="inline-flex items-center space-x-2 bg-casino-green/20 px-4 py-2 rounded-full">
                    <i className="fas fa-trophy text-casino-gold"></i>
                    <span className="text-casino-green font-semibold">Winners Paid: ₹2,45,000</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Game Types */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
            <Card className="lottery-card border-casino-red/50 bg-gradient-to-br from-casino-red/10 to-transparent hover:scale-105 transition-transform duration-300">
              <CardContent className="p-8 text-center">
                <div className="w-24 h-24 bg-gradient-to-br from-casino-red to-red-800 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
                  <i className="fas fa-bullseye text-white text-3xl"></i>
                </div>
                <h3 className="text-2xl font-semibold text-casino-red mb-3">Exact Match</h3>
                <p className="text-gray-300 mb-4">Match the exact 3-digit sequence in order</p>
                <div className="bg-casino-red/20 rounded-lg p-4 mb-4">
                  <div className="text-4xl font-bold text-casino-gold">500x</div>
                  <div className="text-sm text-gray-300">Maximum Payout</div>
                </div>
                <div className="text-xs text-gray-400">Example: Bet 123, Win Number 123 ✓</div>
              </CardContent>
            </Card>
            
            <Card className="lottery-card border-casino-green/50 bg-gradient-to-br from-casino-green/10 to-transparent hover:scale-105 transition-transform duration-300">
              <CardContent className="p-8 text-center">
                <div className="w-24 h-24 bg-gradient-to-br from-casino-green to-green-800 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
                  <i className="fas fa-cubes text-white text-3xl"></i>
                </div>
                <h3 className="text-2xl font-semibold text-casino-green mb-3">Box Match</h3>
                <p className="text-gray-300 mb-4">Any arrangement of your 3 digits</p>
                <div className="bg-casino-green/20 rounded-lg p-4 mb-4">
                  <div className="text-4xl font-bold text-casino-gold">80x</div>
                  <div className="text-sm text-gray-300">Flexible Payout</div>
                </div>
                <div className="text-xs text-gray-400">Example: Bet 123, Win Number 321 ✓</div>
              </CardContent>
            </Card>
            
            <Card className="lottery-card border-casino-purple/50 bg-gradient-to-br from-casino-purple/10 to-transparent hover:scale-105 transition-transform duration-300">
              <CardContent className="p-8 text-center">
                <div className="w-24 h-24 bg-gradient-to-br from-casino-purple to-purple-800 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
                  <i className="fas fa-hashtag text-white text-3xl"></i>
                </div>
                <h3 className="text-2xl font-semibold text-casino-purple mb-3">Last Digit</h3>
                <p className="text-gray-300 mb-4">Match only the final digit</p>
                <div className="bg-casino-purple/20 rounded-lg p-4 mb-4">
                  <div className="text-4xl font-bold text-casino-gold">8x</div>
                  <div className="text-sm text-gray-300">Easy Win</div>
                </div>
                <div className="text-xs text-gray-400">Example: Bet 3, Win Number 123 ✓</div>
              </CardContent>
            </Card>
          </div>

          {/* Call to Action */}
          <div className="text-center mb-12">
            <h2 className="text-4xl font-playfair font-bold text-casino-gold mb-6">
              Ready to Win Big?
            </h2>
            <p className="text-xl text-gray-300 mb-8 max-w-3xl mx-auto">
              Join thousands of players in India's most exciting LuckyLottery365 experience. 
              Start with ₹25,000 play money and test your luck today!
            </p>
            
            <div className="space-y-4">
              <Button 
                onClick={() => window.location.href = '/api/login'}
                className="bg-gradient-to-r from-casino-gold via-yellow-500 to-casino-gold hover:from-yellow-500 hover:via-casino-gold hover:to-yellow-500 text-casino-dark font-bold py-6 px-12 text-xl rounded-xl transition-all transform hover:scale-110 shadow-2xl animate-pulse"
                style={{
                  boxShadow: '0 0 30px rgba(234, 179, 8, 0.6), inset 0 1px 2px rgba(255,255,255,0.2)'
                }}
              >
                <i className="fas fa-crown mr-3 text-2xl"></i>
                ENTER ROYAL CASINO
                <i className="fas fa-crown ml-3 text-2xl"></i>
              </Button>
              
              <div className="flex items-center justify-center space-x-6 text-sm text-gray-400">
                <div className="flex items-center space-x-1">
                  <i className="fas fa-shield-alt text-casino-green"></i>
                  <span>100% Secure</span>
                </div>
                <div className="flex items-center space-x-1">
                  <i className="fas fa-gift text-casino-gold"></i>
                  <span>₹25,000 Bonus</span>
                </div>
                <div className="flex items-center space-x-1">
                  <i className="fas fa-clock text-casino-purple"></i>
                  <span>24/7 Gaming</span>
                </div>
              </div>
            </div>
          </div>

          {/* Enhanced Features */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Card className="lottery-card border-casino-gold/30 hover:border-casino-gold/60 transition-all duration-300 hover:scale-105">
              <CardContent className="p-8 text-center">
                <i className="fas fa-shield-alt text-casino-gold text-4xl mb-4"></i>
                <h3 className="text-xl font-semibold text-white mb-3">Secure & Safe</h3>
                <p className="text-gray-400">Play money system with secure authentication and encrypted transactions</p>
              </CardContent>
            </Card>
            
            <Card className="lottery-card border-casino-gold/30 hover:border-casino-gold/60 transition-all duration-300 hover:scale-105">
              <CardContent className="p-8 text-center">
                <i className="fas fa-clock text-casino-gold text-4xl mb-4"></i>
                <h3 className="text-xl font-semibold text-white mb-3">Daily Draws</h3>
                <p className="text-gray-400">Regular draws every day with exciting opportunities to win big prizes</p>
              </CardContent>
            </Card>
            
            <Card className="lottery-card border-casino-gold/30 hover:border-casino-gold/60 transition-all duration-300 hover:scale-105">
              <CardContent className="p-8 text-center">
                <i className="fas fa-trophy text-casino-gold text-4xl mb-4"></i>
                <h3 className="text-xl font-semibold text-white mb-3">Big Payouts</h3>
                <p className="text-gray-400">Up to 500x multiplier on your bets with instant payouts</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
