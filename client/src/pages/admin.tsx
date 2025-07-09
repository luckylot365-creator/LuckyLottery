import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
      <div className="min-h-screen admin-panel-bg flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white text-lg">Loading admin panel...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen admin-panel-bg relative overflow-hidden">
      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="mb-8 text-center">
          <h1 className="gold-text text-5xl font-black mb-3">MetaWin Admin</h1>
          <p className="text-slate-400 text-lg">Advanced Casino Management System</p>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Current Draw Management */}
          <div className="metawin-card p-6 animate-slide-up">
            <div className="mb-6">
              <h2 className="text-white text-2xl font-bold flex items-center">
                <div className="w-8 h-8 casino-chip rounded-lg flex items-center justify-center mr-3">
                  <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                </div>
                Draw Management
              </h2>
            </div>

            {/* Current Draw Info */}
            {currentDraw && (
              <div className="stats-card p-4 rounded-xl mb-6">
                <h3 className="text-lg font-semibold text-white mb-3">Current Draw Status</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-slate-400">Draw Date:</span>
                    <span className="ml-2 text-white font-semibold">{currentDraw.drawDate}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">Status:</span>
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
                      <span className="text-slate-400">Winning Number:</span>
                      <span className="ml-2 gold-text text-lg font-bold">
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
                <Label className="text-white font-medium text-lg">Set Winning Number</Label>
                <input
                  type="text"
                  placeholder="Enter 3-digit number"
                  value={winningNumber}
                  onChange={(e) => setWinningNumber(e.target.value.replace(/\D/g, '').slice(0, 3))}
                  className="metawin-input w-full h-14 text-center text-white font-mono text-2xl rounded-xl mt-2"
                  maxLength={3}
                />
                <p className="text-xs text-slate-400 mt-1">Must be between 000-999</p>
                <button
                  onClick={() => setWinningNumberMutation.mutate()}
                  disabled={!winningNumber || winningNumber.length !== 3 || setWinningNumberMutation.isPending}
                  className="w-full mt-4 h-12 metawin-button-primary rounded-xl font-bold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {setWinningNumberMutation.isPending ? (
                    <div className="flex items-center justify-center">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                      Processing...
                    </div>
                  ) : (
                    "Announce Winning Number"
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Draw Creation & Settings */}
          <div className="metawin-card p-6 animate-slide-up">
            <div className="mb-6">
              <h2 className="text-white text-2xl font-bold flex items-center">
                <div className="w-8 h-8 casino-chip rounded-lg flex items-center justify-center mr-3">
                  <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                  </svg>
                </div>
                Create Draw & Timer
              </h2>
            </div>

            {/* Create New Draw */}
            <div className="space-y-4 mb-8">
              <div>
                <Label className="text-white font-medium text-lg">Create New Draw</Label>
                <div className="grid grid-cols-2 gap-3 mt-3">
                  <div>
                    <Label className="text-slate-400 text-sm">Draw Date</Label>
                    <input
                      type="date"
                      value={drawDate}
                      onChange={(e) => setDrawDate(e.target.value)}
                      className="metawin-input w-full h-12 text-white rounded-xl"
                    />
                  </div>
                  <div>
                    <Label className="text-slate-400 text-sm">Draw Time</Label>
                    <input
                      type="datetime-local"
                      value={drawTime}
                      onChange={(e) => setDrawTime(e.target.value)}
                      className="metawin-input w-full h-12 text-white rounded-xl"
                    />
                  </div>
                </div>
                <button
                  onClick={() => createDrawMutation.mutate()}
                  disabled={!drawDate || !drawTime || createDrawMutation.isPending}
                  className="w-full mt-4 h-12 metawin-button-secondary rounded-xl font-bold disabled:opacity-50 disabled:cursor-not-allowed text-white"
                >
                  {createDrawMutation.isPending ? (
                    <div className="flex items-center justify-center">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                      Creating...
                    </div>
                  ) : (
                    "Create New Draw"
                  )}
                </button>
              </div>
            </div>

            {/* Countdown Timer Settings */}
            <div className="space-y-4">
              <div>
                <Label className="text-white font-medium text-lg">Countdown Timer Settings</Label>
                <div className="mt-3">
                  <Label className="text-slate-400 text-sm">Next Draw Time</Label>
                  <input
                    type="datetime-local"
                    value={countdownSettings.nextDrawTime}
                    onChange={(e) => setCountdownSettings({...countdownSettings, nextDrawTime: e.target.value})}
                    className="metawin-input w-full h-12 text-white rounded-xl mt-1"
                  />
                </div>
                <div className="mt-3">
                  <Label className="text-slate-400 text-sm">Description</Label>
                  <textarea
                    value={countdownSettings.description}
                    onChange={(e) => setCountdownSettings({...countdownSettings, description: e.target.value})}
                    className="metawin-input w-full h-20 text-white rounded-xl mt-1 resize-none"
                    placeholder="Timer description..."
                  />
                </div>
                <button
                  onClick={() => updateCountdownMutation.mutate()}
                  disabled={!countdownSettings.nextDrawTime || updateCountdownMutation.isPending}
                  className="w-full mt-4 h-12 metawin-button-secondary rounded-xl font-bold disabled:opacity-50 disabled:cursor-not-allowed text-white"
                >
                  {updateCountdownMutation.isPending ? (
                    <div className="flex items-center justify-center">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                      Updating...
                    </div>
                  ) : (
                    "Update Timer Settings"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Previous Draws & Stats */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
          {/* Previous Draws */}
          <div className="metawin-card p-6 animate-slide-up">
            <div className="mb-6">
              <h2 className="text-white text-2xl font-bold flex items-center">
                <div className="w-8 h-8 casino-chip rounded-lg flex items-center justify-center mr-3">
                  <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M9 12a1 1 0 102 0V7a1 1 0 10-2 0v5zm0 4a1 1 0 102 0 1 1 0 00-2 0zm-7-1a8 8 0 1116 0 8 8 0 01-16 0z" clipRule="evenodd" />
                  </svg>
                </div>
                Previous Lucky Numbers
              </h2>
            </div>
            <div className="space-y-3">
              {previousDraws?.map((draw, index) => (
                <div key={draw.id} className="stats-card p-4 rounded-xl">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-slate-400 text-sm">Draw #{draw.id}</div>
                      <div className="text-white font-semibold">{draw.drawDate}</div>
                    </div>
                    <div className="text-right">
                      <div className="gold-text font-bold text-xl">
                        {draw.winningNumber || 'Pending'}
                      </div>
                      <div className="text-slate-400 text-sm">
                        {draw.isCompleted ? 'Completed' : 'Active'}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              {(!previousDraws || previousDraws.length === 0) && (
                <div className="text-center py-8 text-slate-400">
                  No previous draws found
                </div>
              )}
            </div>
          </div>

          {/* Admin Stats */}
          <div className="metawin-card p-6 animate-slide-up">
            <div className="mb-6">
              <h2 className="text-white text-2xl font-bold flex items-center">
                <div className="w-8 h-8 casino-chip rounded-lg flex items-center justify-center mr-3">
                  <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
                  </svg>
                </div>
                Today's Statistics
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-4">
              <div className="stats-card p-4 rounded-xl">
                <div className="text-slate-400 text-sm">Total Bets Today</div>
                <div className="text-white font-bold text-3xl">
                  {adminStats?.totalBetsToday || 0}
                </div>
              </div>
              <div className="stats-card p-4 rounded-xl">
                <div className="text-slate-400 text-sm">Total Amount Today</div>
                <div className="text-green-400 font-bold text-3xl">
                  ₹{adminStats?.totalAmountToday || "0.00"}
                </div>
              </div>
              <div className="stats-card p-4 rounded-xl">
                <div className="text-slate-400 text-sm">Potential Payout</div>
                <div className="text-red-400 font-bold text-3xl">
                  ₹{adminStats?.potentialPayout || "0.00"}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}