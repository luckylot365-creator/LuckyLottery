import { useState } from "react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

export default function ForgotPassword() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [username, setUsername] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);

  const forgotPasswordMutation = useMutation({
    mutationFn: async () => {
      if (!username.trim()) {
        throw new Error("Please enter your username");
      }
      const response = await apiRequest("POST", "/api/auth/forgot-password", { username });
      return response.json();
    },
    onSuccess: (data) => {
      setIsSubmitted(true);
      toast({
        title: "Reset Code Generated!",
        description: "Your reset code has been generated. Contact admin to get your code.",
        variant: "default",
      });
      
      // For development - show the reset code
      if (data.resetCode) {
        console.log("Reset code:", data.resetCode);
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Request Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    forgotPasswordMutation.mutate();
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 p-4 flex items-center justify-center">
        <div className="w-full max-w-md">
          <div className="luckylottery-card p-8 text-center">
            <div className="w-20 h-20 bg-gradient-to-br from-green-400 to-green-500 rounded-3xl flex items-center justify-center mx-auto mb-6">
              <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-white mb-4">Reset Code Generated</h1>
            <p className="text-slate-400 mb-6">
              Your password reset code has been generated. Contact your administrator to get the code and reset your password.
            </p>
            <button
              onClick={() => setLocation("/")}
              className="luckylottery-button-secondary w-full h-12 rounded-xl font-medium"
            >
              Back to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 p-4 flex items-center justify-center">
      <div className="w-full max-w-md">
        <form onSubmit={handleSubmit}>
          {/* Header */}
          <div className="luckylottery-card p-6 mb-6 text-center">
            <div className="mb-4">
              <div className="w-20 h-20 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-3xl flex items-center justify-center mx-auto mb-4">
                <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 8a6 6 0 01-7.743 5.743L10 14l-4.243-.257A6 6 0 1118 8zM10 4a1 1 0 011 1v3a1 1 0 01-2 0V6H8a1 1 0 010-2h1a1 1 0 01.001-.001L10 4z" clipRule="evenodd" />
                </svg>
              </div>
              <h1 className="text-3xl font-bold text-white mb-2">Forgot Password</h1>
              <p className="text-slate-400">
                Enter your username and we'll generate a reset code for you
              </p>
            </div>
          </div>

          {/* Username Input */}
          <div className="luckylottery-card p-6 mb-6">
            <div>
              <label className="block text-white font-medium mb-2">Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username"
                required
                className="luckylottery-input w-full h-12 px-4 text-white placeholder-slate-400 rounded-lg"
              />
            </div>
          </div>

          {/* Submit Button */}
          <div className="luckylottery-card p-6 mb-4">
            <button
              type="submit"
              disabled={forgotPasswordMutation.isPending}
              className="luckylottery-button-primary w-full h-14 rounded-xl font-bold text-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {forgotPasswordMutation.isPending ? (
                <div className="flex items-center justify-center gap-2">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Generating Code...
                </div>
              ) : (
                "Generate Reset Code"
              )}
            </button>
          </div>

          {/* Back to Login */}
          <div className="text-center">
            <button
              type="button"
              onClick={() => setLocation("/")}
              className="text-yellow-400 hover:text-yellow-300 font-medium"
            >
              ← Back to Login
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}