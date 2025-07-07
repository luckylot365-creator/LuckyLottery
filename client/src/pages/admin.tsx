import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Navigation from "@/components/navigation";

export default function Admin() {
  const { toast } = useToast();
  const { user, isAuthenticated, isLoading } = useAuth();
  const queryClient = useQueryClient();
  const [winningNumber, setWinningNumber] = useState("");
  const [drawDate, setDrawDate] = useState("");

  // Check if user is admin
  useEffect(() => {
    if (!isLoading && (!isAuthenticated || !user?.isAdmin)) {
      toast({
        title: "Access Denied",
        description: "Admin access required",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/";
      }, 1000);
      return;
    }
  }, [isAuthenticated, isLoading, user, toast]);

  // Fetch admin stats
  const { data: adminStats } = useQuery({
    queryKey: ["/api/admin/stats"],
    enabled: !!user?.isAdmin,
  });

  // Fetch current draw
  const { data: currentDraw } = useQuery({
    queryKey: ["/api/draws/current"],
    enabled: !!user?.isAdmin,
  });

  // Set winning number mutation
  const setWinningNumberMutation = useMutation({
    mutationFn: async () => {
      if (!currentDraw?.id || !winningNumber) {
        throw new Error("Draw ID and winning number are required");
      }
      
      await apiRequest("POST", "/api/admin/draw/result", {
        drawId: currentDraw.id,
        winningNumber,
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Winning number set and results processed!",
      });
      setWinningNumber("");
      queryClient.invalidateQueries({ queryKey: ["/api/draws/current"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Create new draw mutation
  const createDrawMutation = useMutation({
    mutationFn: async () => {
      if (!drawDate) {
        throw new Error("Draw date is required");
      }
      
      await apiRequest("POST", "/api/admin/draws", {
        drawDate,
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "New draw created successfully!",
      });
      setDrawDate("");
      queryClient.invalidateQueries({ queryKey: ["/api/draws/current"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-casino-dark flex items-center justify-center">
        <div className="text-center">
          <i className="fas fa-spinner fa-spin text-casino-gold text-4xl mb-4"></i>
          <p className="text-white">Loading admin panel...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-casino-dark font-inter text-white">
      <Navigation />
      
      <div className="max-w-4xl mx-auto px-6 py-8">
        <Card className="casino-card border-casino-gold/30">
          <CardHeader>
            <CardTitle className="text-2xl font-playfair font-bold text-casino-gold flex items-center">
              <i className="fas fa-crown text-casino-gold mr-3"></i>
              Admin Panel - Game Management
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            
            {/* Current Draw Info */}
            {currentDraw && (
              <div className="bg-casino-gray/30 rounded-lg p-4">
                <h3 className="text-lg font-semibold text-casino-gold mb-2">Current Draw</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-400">Draw Date:</span>
                    <span className="ml-2 text-white">{currentDraw.drawDate}</span>
                  </div>
                  <div>
                    <span className="text-gray-400">Status:</span>
                    <span className="ml-2 text-white">
                      {currentDraw.isCompleted ? "Completed" : "Active"}
                    </span>
                  </div>
                  {currentDraw.winningNumber && (
                    <div>
                      <span className="text-gray-400">Winning Number:</span>
                      <span className="ml-2 text-casino-gold font-bold font-mono">
                        {currentDraw.winningNumber}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Set Winning Number */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Set Winning Number
                </label>
                <Input
                  type="text"
                  placeholder="Enter 3-digit number"
                  value={winningNumber}
                  onChange={(e) => setWinningNumber(e.target.value.replace(/\D/g, '').slice(0, 3))}
                  className="bg-casino-gray border-casino-gold/30 text-white font-mono text-center text-2xl"
                  maxLength={3}
                />
                <p className="text-xs text-gray-400 mt-1">Must be between 000-999</p>
                <Button
                  onClick={() => setWinningNumberMutation.mutate()}
                  disabled={!winningNumber || winningNumber.length !== 3 || setWinningNumberMutation.isPending}
                  className="w-full mt-3 bg-gradient-to-r from-casino-red to-red-600 hover:from-red-600 hover:to-casino-red"
                >
                  {setWinningNumberMutation.isPending ? (
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                  ) : (
                    <i className="fas fa-trophy mr-2"></i>
                  )}
                  Announce Winning Number
                </Button>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Create New Draw
                </label>
                <Input
                  type="date"
                  value={drawDate}
                  onChange={(e) => setDrawDate(e.target.value)}
                  className="bg-casino-gray border-casino-gold/30 text-white"
                />
                <Button
                  onClick={() => createDrawMutation.mutate()}
                  disabled={!drawDate || createDrawMutation.isPending}
                  className="w-full mt-3 bg-gradient-to-r from-casino-green to-green-600 hover:from-green-600 hover:to-casino-green"
                >
                  {createDrawMutation.isPending ? (
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                  ) : (
                    <i className="fas fa-plus mr-2"></i>
                  )}
                  Create New Draw
                </Button>
              </div>
            </div>
            
            {/* Admin Stats */}
            {adminStats && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="casino-card border-casino-gold/20">
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl font-bold text-casino-gold mb-1">
                      {adminStats.totalBetsToday}
                    </div>
                    <div className="text-sm text-gray-300">Total Bets Today</div>
                  </CardContent>
                </Card>
                
                <Card className="casino-card border-casino-gold/20">
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl font-bold text-casino-green mb-1">
                      ₹{parseFloat(adminStats.totalAmountToday).toLocaleString()}
                    </div>
                    <div className="text-sm text-gray-300">Total Bet Amount</div>
                  </CardContent>
                </Card>
                
                <Card className="casino-card border-casino-gold/20">
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl font-bold text-casino-red mb-1">
                      ₹{parseFloat(adminStats.potentialPayout).toLocaleString()}
                    </div>
                    <div className="text-sm text-gray-300">Max Potential Payout</div>
                  </CardContent>
                </Card>
              </div>
            )}
            
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
