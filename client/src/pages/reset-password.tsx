import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

export default function ResetPassword() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [username, setUsername] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  const resetPasswordMutation = useMutation({
    mutationFn: async () => {
      if (!username.trim()) {
        throw new Error("Username is required");
      }
      if (!resetCode.trim()) {
        throw new Error("Reset code is required");
      }
      if (!password.trim() || password.length < 6) {
        throw new Error("Password must be at least 6 characters");
      }
      if (password !== confirmPassword) {
        throw new Error("Passwords do not match");
      }
      console.log("Sending reset password request:", { username, resetCode, password: "***" });
      const response = await apiRequest("POST", "/api/auth/reset-password", { 
        username, 
        resetCode, 
        password 
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        console.error("Reset password error:", errorData);
        throw new Error(errorData.message || "Password reset failed");
      }
      
      return response.json();
    },
    onSuccess: () => {
      setIsSuccess(true);
      toast({
        title: "Password Reset Successful!",
        description: "Your password has been updated successfully",
        variant: "default",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Reset Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    resetPasswordMutation.mutate();
  };

  if (isSuccess) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 p-4 flex items-center justify-center">
        <div className="w-full max-w-md">
          <div className="luckylottery-card p-8 text-center">
            <div className="w-20 h-20 bg-gradient-to-br from-green-400 to-green-500 rounded-3xl flex items-center justify-center mx-auto mb-6">
              <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-white mb-4">Password Reset Complete</h1>
            <p className="text-slate-400 mb-6">
              Your password has been successfully updated. You can now log in with your new password.
            </p>
            <button
              onClick={() => setLocation("/")}
              className="luckylottery-button-primary w-full h-12 rounded-xl font-medium"
            >
              Go to Login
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
                  <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                </svg>
              </div>
              <h1 className="text-3xl font-bold text-white mb-2">Reset Password</h1>
              <p className="text-slate-400">
                Enter your username, reset code, and new password below
              </p>
            </div>
          </div>

          {/* User Inputs */}
          <div className="luckylottery-card p-6 mb-6">
            <div className="space-y-4">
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
              
              <div>
                <label className="block text-white font-medium mb-2">Reset Code</label>
                <input
                  type="text"
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  placeholder="Enter your 6-digit reset code"
                  required
                  maxLength={6}
                  className="luckylottery-input w-full h-12 px-4 text-white placeholder-slate-400 rounded-lg text-center text-xl tracking-wider"
                />
              </div>
              
              <div>
                <label className="block text-white font-medium mb-2">New Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter new password (min 6 characters)"
                  required
                  minLength={6}
                  className="luckylottery-input w-full h-12 px-4 text-white placeholder-slate-400 rounded-lg"
                />
              </div>
              
              <div>
                <label className="block text-white font-medium mb-2">Confirm Password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm your new password"
                  required
                  minLength={6}
                  className="luckylottery-input w-full h-12 px-4 text-white placeholder-slate-400 rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="luckylottery-card p-6 mb-4">
            <button
              type="submit"
              disabled={resetPasswordMutation.isPending}
              className="luckylottery-button-primary w-full h-14 rounded-xl font-bold text-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {resetPasswordMutation.isPending ? (
                <div className="flex items-center justify-center gap-2">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Resetting Password...
                </div>
              ) : (
                "Reset Password"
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