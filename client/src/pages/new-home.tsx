import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import Navigation from "@/components/navigation";
import ModernBettingInterface from "@/components/modern-betting-interface";

export default function NewHome() {
  const { user, isLoading, isAuthenticated } = useAuth();

  const { data: currentDraw } = useQuery({
    queryKey: ["/api/draws/current"],
    enabled: isAuthenticated,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-blue-400 text-lg">Loading Casino...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Navigation />
      
      {/* Clean Casino Interface */}
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-violet-900 to-indigo-900 relative overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_80%,rgba(168,85,247,0.15),transparent_50%)] pointer-events-none"></div>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(139,92,246,0.15),transparent_50%)] pointer-events-none"></div>
        
        {/* Main Gaming Area */}
        <div className="flex justify-center items-start min-h-[calc(100vh-80px)] py-8 px-4">
          <ModernBettingInterface />
        </div>
      </div>
    </>
  );
}