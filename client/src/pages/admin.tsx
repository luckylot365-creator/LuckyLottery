import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function Admin() {
  const { toast } = useToast();
  const { user, isAuthenticated, isLoading } = useAuth();
  const queryClient = useQueryClient();
  const [winningNumber, setWinningNumber] = useState("");
  const [drawDate, setDrawDate] = useState("");
  const [drawTime, setDrawTime] = useState("");
  const [countdownSettings, setCountdownSettings] = useState({
    nextDrawTime: "",
    description: "Next draw countdown timer"
  });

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

  // Fetch previous draws
  const { data: previousDraws } = useQuery({
    queryKey: ["/api/admin/draws/previous"],
    enabled: !!user?.isAdmin,
  });

  // Fetch current countdown settings
  const { data: currentCountdownSettings } = useQuery({
    queryKey: ["/api/admin/settings/nextDrawTime"],
    enabled: !!user?.isAdmin,
  });

  // Set current countdown settings when data is loaded
  useEffect(() => {
    if (currentCountdownSettings) {
      setCountdownSettings({
        nextDrawTime: currentCountdownSettings.value,
        description: currentCountdownSettings.description || "Next draw countdown timer",
      });
    }
  }, [currentCountdownSettings]);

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
      if (!drawDate || !drawTime) {
        throw new Error("Draw date and time are required");
      }
      
      await apiRequest("POST", "/api/admin/draws", {
        drawDate,
        drawTime: new Date(drawTime).toISOString(),
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "New draw created successfully!",
      });
      setDrawDate("");
      setDrawTime("");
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

  // Update countdown settings mutation
  const updateCountdownMutation = useMutation({
    mutationFn: async () => {
      if (!countdownSettings.nextDrawTime) {
        throw new Error("Next draw time is required");
      }
      
      await apiRequest("POST", "/api/admin/settings", {
        key: "nextDrawTime",
        value: countdownSettings.nextDrawTime,
        description: countdownSettings.description,
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Countdown settings updated successfully!",
      });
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
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-violet-900 to-indigo-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white text-lg">Loading admin panel...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-violet-900 to-indigo-900 relative overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_80%,rgba(168,85,247,0.15),transparent_50%)] pointer-events-none"></div>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(139,92,246,0.15),transparent_50%)] pointer-events-none"></div>
      
      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Admin Panel</h1>
          <p className="text-purple-200">Manage draws, settings, and system configuration</p>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Current Draw Management */}
          <Card className="bg-gradient-to-br from-purple-800/60 to-violet-800/60 backdrop-blur-sm border border-purple-400/30">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <svg className="w-6 h-6 mr-3" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                Current Draw Management
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Current Draw Info */}
              {currentDraw && (
                <div className="bg-purple-700/30 rounded-lg p-4 border border-purple-400/20">
                  <h3 className="text-lg font-semibold text-white mb-3">Current Draw Status</h3>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-purple-200">Draw Date:</span>
                      <span className="ml-2 text-white font-semibold">{currentDraw.drawDate}</span>
                    </div>
                    <div>
                      <span className="text-purple-200">Status:</span>
                      <span className="ml-2 text-white">
                        {currentDraw.isCompleted ? (
                          <span className="text-green-400">✓ Completed</span>
                        ) : (
                          <span className="text-yellow-400">● Active</span>
                        )}
                      </span>
                    </div>
                    {currentDraw.winningNumber && (
                      <div className="col-span-2">
                        <span className="text-purple-200">Winning Number:</span>
                        <span className="ml-2 text-orange-400 font-bold font-mono text-lg">
                          {currentDraw.winningNumber}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Set Winning Number */}
              <div className="space-y-4">
                <div>
                  <Label className="text-white font-medium">Set Winning Number</Label>
                  <Input
                    type="text"
                    placeholder="Enter 3-digit number"
                    value={winningNumber}
                    onChange={(e) => setWinningNumber(e.target.value.replace(/\D/g, '').slice(0, 3))}
                    className="bg-purple-700/50 border-purple-400/40 text-white font-mono text-center text-2xl h-12 mt-2"
                    maxLength={3}
                  />
                  <p className="text-xs text-purple-300 mt-1">Must be between 000-999</p>
                  <Button
                    onClick={() => setWinningNumberMutation.mutate()}
                    disabled={!winningNumber || winningNumber.length !== 3 || setWinningNumberMutation.isPending}
                    className="w-full mt-3 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white"
                  >
                    {setWinningNumberMutation.isPending ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                    ) : (
                      <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                    )}
                    Announce Winning Number
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Draw Creation & Settings */}
          <Card className="bg-gradient-to-br from-purple-800/60 to-violet-800/60 backdrop-blur-sm border border-purple-400/30">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <svg className="w-6 h-6 mr-3" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                </svg>
                Draw Creation & Timer Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Create New Draw */}
              <div className="space-y-4">
                <div>
                  <Label className="text-white font-medium">Create New Draw</Label>
                  <div className="grid grid-cols-2 gap-3 mt-2">
                    <div>
                      <Label className="text-purple-300 text-sm">Draw Date</Label>
                      <Input
                        type="date"
                        value={drawDate}
                        onChange={(e) => setDrawDate(e.target.value)}
                        className="bg-purple-700/50 border-purple-400/40 text-white"
                      />
                    </div>
                    <div>
                      <Label className="text-purple-300 text-sm">Draw Time</Label>
                      <Input
                        type="datetime-local"
                        value={drawTime}
                        onChange={(e) => setDrawTime(e.target.value)}
                        className="bg-purple-700/50 border-purple-400/40 text-white"
                      />
                    </div>
                  </div>
                  <Button
                    onClick={() => createDrawMutation.mutate()}
                    disabled={!drawDate || !drawTime || createDrawMutation.isPending}
                    className="w-full mt-3 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white"
                  >
                    {createDrawMutation.isPending ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                    ) : (
                      <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                      </svg>
                    )}
                    Create New Draw
                  </Button>
                </div>
              </div>

              {/* Countdown Timer Settings */}
              <div className="space-y-4">
                <div>
                  <Label className="text-white font-medium">Countdown Timer Settings</Label>
                  <div className="mt-2">
                    <Label className="text-purple-300 text-sm">Next Draw Time</Label>
                    <Input
                      type="datetime-local"
                      value={countdownSettings.nextDrawTime}
                      onChange={(e) => setCountdownSettings({...countdownSettings, nextDrawTime: e.target.value})}
                      className="bg-purple-700/50 border-purple-400/40 text-white mt-1"
                    />
                  </div>
                  <div className="mt-3">
                    <Label className="text-purple-300 text-sm">Description</Label>
                    <Textarea
                      value={countdownSettings.description}
                      onChange={(e) => setCountdownSettings({...countdownSettings, description: e.target.value})}
                      className="bg-purple-700/50 border-purple-400/40 text-white mt-1"
                      placeholder="Timer description..."
                    />
                  </div>
                  <Button
                    onClick={() => updateCountdownMutation.mutate()}
                    disabled={!countdownSettings.nextDrawTime || updateCountdownMutation.isPending}
                    className="w-full mt-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white"
                  >
                    {updateCountdownMutation.isPending ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                    ) : (
                      <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                    )}
                    Update Timer Settings
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Previous Draws & Stats */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
          {/* Previous Draws */}
          <Card className="bg-gradient-to-br from-purple-800/60 to-violet-800/60 backdrop-blur-sm border border-purple-400/30">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <svg className="w-6 h-6 mr-3" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M9 12a1 1 0 102 0V7a1 1 0 10-2 0v5zm0 4a1 1 0 102 0 1 1 0 00-2 0zm-7-1a8 8 0 1116 0 8 8 0 01-16 0z" clipRule="evenodd" />
                </svg>
                Previous Lucky Numbers
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {previousDraws?.map((draw, index) => (
                  <div key={draw.id} className="flex items-center justify-between p-3 bg-purple-700/30 rounded-lg border border-purple-400/20">
                    <div>
                      <div className="text-purple-300 text-sm">Draw #{draw.id}</div>
                      <div className="text-white font-semibold">{draw.drawDate}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-orange-400 font-bold font-mono text-lg">
                        {draw.winningNumber || 'Pending'}
                      </div>
                      <div className="text-purple-300 text-sm">
                        {draw.isCompleted ? 'Completed' : 'Active'}
                      </div>
                    </div>
                  </div>
                ))}
                {(!previousDraws || previousDraws.length === 0) && (
                  <div className="text-center py-8 text-purple-300">
                    No previous draws found
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Admin Stats */}
          <Card className="bg-gradient-to-br from-purple-800/60 to-violet-800/60 backdrop-blur-sm border border-purple-400/30">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <svg className="w-6 h-6 mr-3" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
                </svg>
                Today's Statistics
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-4">
                <div className="bg-purple-700/30 rounded-lg p-4 border border-purple-400/20">
                  <div className="text-purple-300 text-sm">Total Bets Today</div>
                  <div className="text-white font-bold text-2xl">
                    {adminStats?.totalBetsToday || 0}
                  </div>
                </div>
                <div className="bg-purple-700/30 rounded-lg p-4 border border-purple-400/20">
                  <div className="text-purple-300 text-sm">Total Amount Today</div>
                  <div className="text-green-400 font-bold text-2xl">
                    ₹{adminStats?.totalAmountToday || "0.00"}
                  </div>
                </div>
                <div className="bg-purple-700/30 rounded-lg p-4 border border-purple-400/20">
                  <div className="text-purple-300 text-sm">Potential Payout</div>
                  <div className="text-red-400 font-bold text-2xl">
                    ₹{adminStats?.potentialPayout || "0.00"}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}