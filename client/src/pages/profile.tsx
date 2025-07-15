import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { useEffect } from "react";
import { useToast } from "@/hooks/use-toast";

export default function Profile() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();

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
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-yellow-400 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!isAuthenticated) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 p-4">
      <div className="w-full max-w-md mx-auto">
        {/* Header */}
        <div className="metawin-card p-4 mb-4 sticky top-0 z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button 
                onClick={() => window.history.back()}
                className="metawin-button-secondary p-2 rounded-lg"
              >
                <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
                </svg>
              </button>
              <h1 className="text-white font-bold text-xl">Profile</h1>
            </div>
          </div>
        </div>

        {/* Profile Information */}
        <div className="space-y-4">
          <div className="metawin-card p-6">
            <div className="text-center mb-6">
              <div className="w-20 h-20 mx-auto bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-full flex items-center justify-center mb-4">
                <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                </svg>
              </div>
              <h2 className="text-white text-xl font-bold">
                {user?.firstName || user?.lastName ? 
                  `${user.firstName || ''} ${user.lastName || ''}`.trim() : 
                  'User'
                }
              </h2>
              <p className="text-slate-400">{user?.email || 'No email'}</p>
            </div>

            <div className="space-y-4">
              <div className="metawin-glass p-4 rounded-lg">
                <div className="flex justify-between items-center">
                  <span className="text-slate-300">Account Balance</span>
                  <span className="gold-text text-2xl font-bold">
                    ₹{user?.balance ? parseFloat(user.balance).toLocaleString() : "0"}
                  </span>
                </div>
              </div>

              <div className="metawin-glass p-4 rounded-lg">
                <div className="flex justify-between items-center">
                  <span className="text-slate-300">Account Status</span>
                  <span className="text-green-400 font-semibold">Active</span>
                </div>
              </div>

              <div className="metawin-glass p-4 rounded-lg">
                <div className="flex justify-between items-center">
                  <span className="text-slate-300">Member Since</span>
                  <span className="text-slate-300">
                    {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="metawin-card p-4">
            <h3 className="text-white font-bold text-lg mb-4 text-center">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => window.location.href = "/deposit"}
                className="metawin-button-secondary p-4 rounded-xl text-white font-semibold hover:scale-105 transition-transform"
              >
                <div className="flex flex-col items-center gap-2">
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                  </svg>
                  Deposit
                </div>
              </button>
              
              <button
                onClick={() => window.location.href = "/withdraw"}
                className="metawin-button-secondary p-4 rounded-xl text-white font-semibold hover:scale-105 transition-transform"
              >
                <div className="flex flex-col items-center gap-2">
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                  Withdraw
                </div>
              </button>
            </div>
          </div>

          {/* Logout */}
          <button
            onClick={() => window.location.href = "/api/logout"}
            className="w-full metawin-button-secondary p-4 rounded-xl text-red-400 font-semibold hover:bg-red-500/10 transition-colors"
          >
            <div className="flex items-center justify-center gap-2">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M3 3a1 1 0 00-1 1v12a1 1 0 102 0V4a1 1 0 00-1-1zm10.293 9.293a1 1 0 001.414 1.414l3-3a1 1 0 000-1.414l-3-3a1 1 0 10-1.414 1.414L14.586 9H7a1 1 0 100 2h7.586l-1.293 1.293z" clipRule="evenodd" />
              </svg>
              Logout
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}