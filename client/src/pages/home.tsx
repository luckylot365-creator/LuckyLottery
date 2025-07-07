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
        {/* Game Status Banner */}
        <div className="casino-card rounded-xl p-6 mb-8 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-casino-red/20 via-casino-gold/20 to-casino-purple/20"></div>
          <div className="relative">
            <div className="flex flex-col md:flex-row md:items-center justify-between">
              <div>
                <h2 className="text-3xl font-playfair font-bold text-casino-gold mb-2">Today's Satta Matka</h2>
                <p className="text-gray-300 mb-4">Place your bets for tomorrow's draw</p>
                <div className="flex items-center space-x-4 text-sm">
                  <div className="flex items-center space-x-2">
                    <i className="fas fa-clock text-casino-gold"></i>
                    <span>Draw Time: 8:00 PM</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <i className="fas fa-calendar text-casino-gold"></i>
                    <span>Next Draw: Tomorrow</span>
                  </div>
                </div>
              </div>
              <div className="mt-4 md:mt-0">
                <div className="text-center">
                  <div className="text-sm text-gray-400 mb-1">Yesterday's Result</div>
                  <div className="text-3xl font-bold text-casino-gold font-mono tracking-wider">
                    <span className="inline-block w-10 h-10 bg-casino-red rounded-full leading-10 text-center mr-1">7</span>
                    <span className="inline-block w-10 h-10 bg-casino-green rounded-full leading-10 text-center mr-1">2</span>
                    <span className="inline-block w-10 h-10 bg-casino-purple rounded-full leading-10 text-center">4</span>
                  </div>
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

      {/* Floating Action Buttons */}
      <div className="fixed bottom-6 right-6 space-y-3">
        <button className="casino-chip w-14 h-14 rounded-full flex items-center justify-center text-casino-dark hover:scale-110 transition-transform shadow-lg">
          <i className="fas fa-plus text-lg"></i>
        </button>
        <button className="bg-casino-red hover:bg-red-600 w-14 h-14 rounded-full flex items-center justify-center text-white hover:scale-110 transition-transform shadow-lg">
          <i className="fas fa-minus text-lg"></i>
        </button>
        <button className="bg-casino-purple hover:bg-purple-600 w-14 h-14 rounded-full flex items-center justify-center text-white hover:scale-110 transition-transform shadow-lg">
          <i className="fas fa-question text-lg"></i>
        </button>
      </div>
    </div>
  );
}
