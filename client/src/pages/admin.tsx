import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { 
  Users, 
  DollarSign, 
  TrendingUp, 
  TrendingDown, 
  CheckCircle
} from "lucide-react";
import { isUnauthorizedError } from "@/lib/authUtils";
import PageWrapper from "@/components/page-wrapper";

export default function Admin() {
  const { toast } = useToast();
  const { user, isAuthenticated, isLoading } = useAuth();
  const queryClient = useQueryClient();
  
  // K L M number states
  const [kNumber, setKNumber] = useState("");
  const [lNumber, setLNumber] = useState("");
  const [mNumber, setMNumber] = useState("");

  // Fetch current draw
  const { data: currentDraw } = useQuery({
    queryKey: ["/api/draws/current"],
    enabled: !!user?.isAdmin,
  });

  // Set K L M numbers mutation
  const setNumbersMutation = useMutation({
    mutationFn: async () => {
      if (!currentDraw?.id || !kNumber || !lNumber || !mNumber) {
        throw new Error("Draw ID and all K, L, M numbers are required");
      }
      
      await apiRequest("POST", "/api/admin/draw/result", {
        drawId: currentDraw.id,
        kNumber,
        lNumber,
        mNumber,
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "K L M numbers updated successfully!",
      });
      setKNumber("");
      setLNumber("");
      setMNumber("");
      queryClient.invalidateQueries({ queryKey: ["/api/draws/current"] });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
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
      toast({
        title: "Error",
        description: error.message || "Failed to set K L M numbers",
        variant: "destructive",
      });
    },
  });

  return (
    <PageWrapper requireAuth={true}>
      <div className="min-h-screen bg-black text-white p-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-black text-white mb-2">Admin Panel</h1>
            <p className="text-slate-400">Manage the casino operations</p>
          </div>

          <Tabs defaultValue="draws" className="w-full">
            <TabsList className="grid w-full grid-cols-2 bg-black/40 rounded-xl p-1 mb-8">
              <TabsTrigger value="draws" className="text-white data-[state=active]:bg-gold-500 data-[state=active]:text-black">
                Set K L M Numbers
              </TabsTrigger>
              <TabsTrigger value="stats" className="text-white data-[state=active]:bg-gold-500 data-[state=active]:text-black">
                Statistics
              </TabsTrigger>
            </TabsList>

            <TabsContent value="draws">
              <div className="max-w-4xl mx-auto">
                {/* Set K L M Numbers */}
                <div className="metawin-card p-6 animate-slide-up">
                  <div className="mb-6">
                    <h2 className="text-white text-2xl font-bold flex items-center">
                      <div className="w-8 h-8 casino-chip rounded-lg flex items-center justify-center mr-3">
                        <CheckCircle className="w-4 h-4 text-white" />
                      </div>
                      Set K L M Numbers
                    </h2>
                  </div>

                  {currentDraw ? (
                    <div className="space-y-6">
                      <div className="bg-gray-800/60 border border-gray-600 p-4 rounded-xl">
                        <h3 className="text-lg font-semibold text-white mb-2">Today's Draw</h3>
                        <p className="text-slate-400 text-sm">
                          Date: {new Date().toLocaleDateString()}
                        </p>
                        {(currentDraw.kNumber || currentDraw.lNumber || currentDraw.mNumber) && (
                          <div className="mt-3 grid grid-cols-3 gap-4">
                            <div className="text-center">
                              <div className="text-slate-400 text-sm">K</div>
                              <div className="text-green-400 text-xl font-bold">{currentDraw.kNumber || "---"}</div>
                            </div>
                            <div className="text-center">
                              <div className="text-slate-400 text-sm">L</div>
                              <div className="text-green-400 text-xl font-bold">{currentDraw.lNumber || "---"}</div>
                            </div>
                            <div className="text-center">
                              <div className="text-slate-400 text-sm">M</div>
                              <div className="text-green-400 text-xl font-bold">{currentDraw.mNumber || "---"}</div>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="space-y-4">
                        <div className="grid grid-cols-3 gap-4">
                          <div>
                            <Label htmlFor="kNumber" className="text-white text-sm font-medium mb-2 block">K Number</Label>
                            <Input
                              id="kNumber"
                              type="text"
                              value={kNumber}
                              onChange={(e) => {
                                const value = e.target.value.replace(/\D/g, '').slice(0, 3);
                                setKNumber(value);
                              }}
                              className="bg-gray-800/80 border-gray-600 text-white text-center text-xl font-mono"
                              placeholder="000"
                              maxLength={3}
                            />
                          </div>
                          <div>
                            <Label htmlFor="lNumber" className="text-white text-sm font-medium mb-2 block">L Number</Label>
                            <Input
                              id="lNumber"
                              type="text"
                              value={lNumber}
                              onChange={(e) => {
                                const value = e.target.value.replace(/\D/g, '').slice(0, 3);
                                setLNumber(value);
                              }}
                              className="bg-gray-800/80 border-gray-600 text-white text-center text-xl font-mono"
                              placeholder="000"
                              maxLength={3}
                            />
                          </div>
                          <div>
                            <Label htmlFor="mNumber" className="text-white text-sm font-medium mb-2 block">M Number</Label>
                            <Input
                              id="mNumber"
                              type="text"
                              value={mNumber}
                              onChange={(e) => {
                                const value = e.target.value.replace(/\D/g, '').slice(0, 3);
                                setMNumber(value);
                              }}
                              className="bg-gray-800/80 border-gray-600 text-white text-center text-xl font-mono"
                              placeholder="000"
                              maxLength={3}
                            />
                          </div>
                        </div>
                        
                        <Button
                          onClick={() => setNumbersMutation.mutate()}
                          disabled={kNumber.length !== 3 || lNumber.length !== 3 || mNumber.length !== 3 || setNumbersMutation.isPending}
                          className="w-full metawin-button-primary"
                        >
                          {setNumbersMutation.isPending ? "Updating..." : "Set K L M Numbers"}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center text-slate-400 py-8">
                      No active draw found.
                    </div>
                  )}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="stats">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="metawin-card p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-slate-400 text-sm">Total Users</p>
                      <p className="text-2xl font-bold text-white">0</p>
                    </div>
                    <Users className="w-8 h-8 text-blue-400" />
                  </div>
                </div>
                
                <div className="metawin-card p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-slate-400 text-sm">Total Deposits</p>
                      <p className="text-2xl font-bold text-green-400">₹0</p>
                    </div>
                    <TrendingUp className="w-8 h-8 text-green-400" />
                  </div>
                </div>
                
                <div className="metawin-card p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-slate-400 text-sm">Total Withdrawals</p>
                      <p className="text-2xl font-bold text-red-400">₹0</p>
                    </div>
                    <TrendingDown className="w-8 h-8 text-red-400" />
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </PageWrapper>
  );
}