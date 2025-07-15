import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

export default function Settings() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();
  const [notifications, setNotifications] = useState(true);
  const [autoPlay, setAutoPlay] = useState(false);
  const [soundEffects, setSoundEffects] = useState(true);
  const [darkMode, setDarkMode] = useState(true);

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

  const handleSaveSettings = () => {
    toast({
      title: "Settings Saved",
      description: "Your preferences have been updated successfully",
    });
  };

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
              <h1 className="text-white font-bold text-xl">Settings</h1>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {/* Account Settings */}
          <div className="metawin-card p-4">
            <div className="flex items-center gap-2 mb-4">
              <svg className="w-6 h-6 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
              </svg>
              <h3 className="text-white font-bold text-lg">Account Settings</h3>
            </div>

            <div className="space-y-3">
              <button className="w-full metawin-button-secondary p-4 rounded-xl text-left">
                <div className="flex justify-between items-center">
                  <div>
                    <div className="text-white font-semibold">Change Password</div>
                    <div className="text-slate-400 text-sm">Update your account password</div>
                  </div>
                  <svg className="w-5 h-5 text-slate-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
              </button>

              <button className="w-full metawin-button-secondary p-4 rounded-xl text-left">
                <div className="flex justify-between items-center">
                  <div>
                    <div className="text-white font-semibold">Email Preferences</div>
                    <div className="text-slate-400 text-sm">Manage email notifications</div>
                  </div>
                  <svg className="w-5 h-5 text-slate-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
              </button>
            </div>
          </div>

          {/* Game Settings */}
          <div className="metawin-card p-4">
            <div className="flex items-center gap-2 mb-4">
              <svg className="w-6 h-6 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
              </svg>
              <h3 className="text-white font-bold text-lg">Game Preferences</h3>
            </div>

            <div className="space-y-4">
              {/* Notifications Toggle */}
              <div className="flex justify-between items-center">
                <div>
                  <div className="text-white font-semibold">Push Notifications</div>
                  <div className="text-slate-400 text-sm">Get notified about draws and results</div>
                </div>
                <button
                  onClick={() => setNotifications(!notifications)}
                  className={`w-12 h-6 rounded-full transition-colors ${
                    notifications ? 'bg-yellow-500' : 'bg-slate-600'
                  }`}
                >
                  <div className={`w-5 h-5 bg-white rounded-full transition-transform ${
                    notifications ? 'translate-x-6' : 'translate-x-0.5'
                  }`} />
                </button>
              </div>

              {/* Auto Play Toggle */}
              <div className="flex justify-between items-center">
                <div>
                  <div className="text-white font-semibold">Auto Play</div>
                  <div className="text-slate-400 text-sm">Automatically repeat last bet</div>
                </div>
                <button
                  onClick={() => setAutoPlay(!autoPlay)}
                  className={`w-12 h-6 rounded-full transition-colors ${
                    autoPlay ? 'bg-yellow-500' : 'bg-slate-600'
                  }`}
                >
                  <div className={`w-5 h-5 bg-white rounded-full transition-transform ${
                    autoPlay ? 'translate-x-6' : 'translate-x-0.5'
                  }`} />
                </button>
              </div>

              {/* Sound Effects Toggle */}
              <div className="flex justify-between items-center">
                <div>
                  <div className="text-white font-semibold">Sound Effects</div>
                  <div className="text-slate-400 text-sm">Play sounds for actions and results</div>
                </div>
                <button
                  onClick={() => setSoundEffects(!soundEffects)}
                  className={`w-12 h-6 rounded-full transition-colors ${
                    soundEffects ? 'bg-yellow-500' : 'bg-slate-600'
                  }`}
                >
                  <div className={`w-5 h-5 bg-white rounded-full transition-transform ${
                    soundEffects ? 'translate-x-6' : 'translate-x-0.5'
                  }`} />
                </button>
              </div>
            </div>
          </div>

          {/* Responsible Gaming */}
          <div className="metawin-card p-4">
            <div className="flex items-center gap-2 mb-4">
              <svg className="w-6 h-6 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
              <h3 className="text-white font-bold text-lg">Responsible Gaming</h3>
            </div>

            <div className="space-y-3">
              <button className="w-full metawin-button-secondary p-4 rounded-xl text-left">
                <div className="flex justify-between items-center">
                  <div>
                    <div className="text-white font-semibold">Daily Limits</div>
                    <div className="text-slate-400 text-sm">Set daily betting limits</div>
                  </div>
                  <svg className="w-5 h-5 text-slate-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
              </button>

              <button className="w-full metawin-button-secondary p-4 rounded-xl text-left">
                <div className="flex justify-between items-center">
                  <div>
                    <div className="text-white font-semibold">Time Limits</div>
                    <div className="text-slate-400 text-sm">Set session time limits</div>
                  </div>
                  <svg className="w-5 h-5 text-slate-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
              </button>
            </div>
          </div>

          {/* Support */}
          <div className="metawin-card p-4">
            <div className="flex items-center gap-2 mb-4">
              <svg className="w-6 h-6 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
              <h3 className="text-white font-bold text-lg">Support & Legal</h3>
            </div>

            <div className="space-y-3">
              <button className="w-full metawin-button-secondary p-4 rounded-xl text-left">
                <div className="flex justify-between items-center">
                  <div>
                    <div className="text-white font-semibold">Help & FAQ</div>
                    <div className="text-slate-400 text-sm">Get help and answers</div>
                  </div>
                  <svg className="w-5 h-5 text-slate-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
              </button>

              <button className="w-full metawin-button-secondary p-4 rounded-xl text-left">
                <div className="flex justify-between items-center">
                  <div>
                    <div className="text-white font-semibold">Terms & Conditions</div>
                    <div className="text-slate-400 text-sm">View terms of service</div>
                  </div>
                  <svg className="w-5 h-5 text-slate-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
              </button>

              <button className="w-full metawin-button-secondary p-4 rounded-xl text-left">
                <div className="flex justify-between items-center">
                  <div>
                    <div className="text-white font-semibold">Privacy Policy</div>
                    <div className="text-slate-400 text-sm">View privacy policy</div>
                  </div>
                  <svg className="w-5 h-5 text-slate-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
              </button>
            </div>
          </div>

          {/* Save Button */}
          <button
            onClick={handleSaveSettings}
            className="w-full metawin-button-primary h-14 rounded-xl font-bold text-lg transition-all duration-300 hover:scale-[1.02]"
          >
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );
}