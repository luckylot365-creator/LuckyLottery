import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

export default function Login() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [isRegister, setIsRegister] = useState(false);
  const [referralCode, setReferralCode] = useState("");
  const [formData, setFormData] = useState({
    username: "",
    password: "",
    fullName: "",
    dateOfBirth: "",
    mobileNumber: "",
    manualReferralCode: ""
  });

  // Check for referral code in URL parameters
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const refParam = urlParams.get('ref');
    if (refParam) {
      setReferralCode(refParam);
      setIsRegister(true); // Switch to registration mode
      toast({
        title: "Referral Code Applied!",
        description: `Using referral code: ${refParam}`,
        variant: "default",
      });
    }
  }, [toast]);

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateRegisterForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.username.trim() || formData.username.length < 3) {
      newErrors.username = "Username must be at least 3 characters";
    }



    if (!formData.password.trim() || formData.password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }

    if (!formData.fullName.trim()) {
      newErrors.fullName = "Full name is required";
    }

    if (!formData.dateOfBirth) {
      newErrors.dateOfBirth = "Date of birth is required";
    } else {
      const birthDate = new Date(formData.dateOfBirth);
      const today = new Date();
      const age = today.getFullYear() - birthDate.getFullYear();
      if (age < 18) {
        newErrors.dateOfBirth = "You must be at least 18 years old";
      }
    }

    if (!formData.mobileNumber.trim() || !/^[6-9]\d{9}$/.test(formData.mobileNumber)) {
      newErrors.mobileNumber = "Enter valid 10-digit Indian mobile number";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const loginMutation = useMutation({
    mutationFn: async () => {
      const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
      let data;
      
      if (isRegister) {
        data = { ...formData };
        // Add referral code if it exists (URL param takes priority over manual input)
        const finalReferralCode = referralCode || formData.manualReferralCode;
        if (finalReferralCode) {
          data.referralCode = finalReferralCode;
        }
      } else {
        data = { username: formData.username, password: formData.password };
      }
      
      if (isRegister && !validateRegisterForm()) {
        throw new Error("Please fix all validation errors");
      }
      
      return await apiRequest("POST", endpoint, data);
    },
    onSuccess: () => {
      toast({
        title: isRegister ? "Registration Successful!" : "Login Successful!",
        description: isRegister ? "Welcome to LuckyLottery365!" : "Welcome back!",
        variant: "default",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      setLocation("/");
    },
    onError: (error: Error) => {
      toast({
        title: isRegister ? "Registration Failed" : "Login Failed",
        description: error.message || "Please check your credentials and try again",
        variant: "destructive",
      });
    },
  });

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: "" }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loginMutation.mutate();
  };



  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 p-4">
      <div className="w-full max-w-2xl mx-auto">
          {/* Header */}
          <div className="luckylottery-card p-6 mb-6 text-center">
            <div className="mb-4">
              <div className="w-20 h-20 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-3xl flex items-center justify-center mx-auto mb-4">
                <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
                </svg>
              </div>
              <h1 className="text-3xl font-bold text-white mb-2">LuckyLottery365</h1>
              <p className="text-slate-400">
                {isRegister ? "Create your account to start playing" : "Welcome back! Sign in to your account"}
              </p>
            </div>
            
            {/* Tab Switch */}
            <div className="flex rounded-lg p-1 bg-gray-800/50">
              <button
                type="button"
                onClick={() => setIsRegister(false)}
                className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-all ${
                  !isRegister 
                    ? 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white shadow-lg' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => setIsRegister(true)}
                className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-all ${
                  isRegister 
                    ? 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white shadow-lg' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Register
              </button>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Login Form */}
            {!isRegister && (
              <div className="luckylottery-card p-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-white font-medium mb-2">Username</label>
                    <input
                      type="text"
                      value={formData.username}
                      onChange={(e) => handleInputChange("username", e.target.value)}
                      placeholder="Enter your username"
                      className="luckylottery-input w-full h-12 px-4 text-white placeholder-slate-400 rounded-lg"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-white font-medium mb-2">Password</label>
                    <input
                      type="password"
                      value={formData.password}
                      onChange={(e) => handleInputChange("password", e.target.value)}
                      placeholder="Enter your password"
                      className="luckylottery-input w-full h-12 px-4 text-white placeholder-slate-400 rounded-lg"
                      required
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Registration Form */}
            {isRegister && (
              <div className="luckylottery-card p-6">
                <h2 className="text-xl font-bold text-white mb-4">Create Account</h2>
                
                {/* Referral Code Indicator */}
                {referralCode && (
                  <div className="mb-4 p-3 bg-gradient-to-r from-green-600/20 to-emerald-600/20 border border-green-500/30 rounded-lg">
                    <div className="flex items-center space-x-2">
                      <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span className="text-green-400 font-medium">
                        Referral Code Applied: <span className="text-white font-bold">{referralCode}</span>
                      </span>
                    </div>
                    <p className="text-green-300 text-sm mt-1">You'll receive bonus credits after registration!</p>
                  </div>
                )}
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-white font-medium mb-2">Full Name *</label>
                    <input
                      type="text"
                      value={formData.fullName}
                      onChange={(e) => handleInputChange("fullName", e.target.value)}
                      placeholder="Enter your full name"
                      className={`luckylottery-input w-full h-12 px-4 text-white placeholder-slate-400 rounded-lg ${errors.fullName ? 'border-red-500' : ''}`}
                    />
                    {errors.fullName && <p className="text-red-400 text-sm mt-1">{errors.fullName}</p>}
                  </div>

                  <div>
                    <label className="block text-white font-medium mb-2">Username *</label>
                    <input
                      type="text"
                      value={formData.username}
                      onChange={(e) => handleInputChange("username", e.target.value)}
                      placeholder="Choose a username"
                      className={`luckylottery-input w-full h-12 px-4 text-white placeholder-slate-400 rounded-lg ${errors.username ? 'border-red-500' : ''}`}
                    />
                    {errors.username && <p className="text-red-400 text-sm mt-1">{errors.username}</p>}
                  </div>

                  <div>
                    <label className="block text-white font-medium mb-2">Password *</label>
                    <input
                      type="password"
                      value={formData.password}
                      onChange={(e) => handleInputChange("password", e.target.value)}
                      placeholder="Min 6 characters"
                      className={`luckylottery-input w-full h-12 px-4 text-white placeholder-slate-400 rounded-lg ${errors.password ? 'border-red-500' : ''}`}
                    />
                    {errors.password && <p className="text-red-400 text-sm mt-1">{errors.password}</p>}
                  </div>

                  <div>
                    <label className="block text-white font-medium mb-2">Mobile Number *</label>
                    <input
                      type="tel"
                      value={formData.mobileNumber}
                      onChange={(e) => handleInputChange("mobileNumber", e.target.value)}
                      placeholder="10-digit mobile number"
                      className={`luckylottery-input w-full h-12 px-4 text-white placeholder-slate-400 rounded-lg ${errors.mobileNumber ? 'border-red-500' : ''}`}
                    />
                    {errors.mobileNumber && <p className="text-red-400 text-sm mt-1">{errors.mobileNumber}</p>}
                  </div>

                  <div>
                    <label className="block text-white font-medium mb-2">Date of Birth *</label>
                    <input
                      type="date"
                      value={formData.dateOfBirth}
                      onChange={(e) => handleInputChange("dateOfBirth", e.target.value)}
                      className={`luckylottery-input w-full h-12 px-4 text-white rounded-lg ${errors.dateOfBirth ? 'border-red-500' : ''}`}
                    />
                    {errors.dateOfBirth && <p className="text-red-400 text-sm mt-1">{errors.dateOfBirth}</p>}
                  </div>

                  {/* Manual Referral Code Input - only show if no URL referral code */}
                  {!referralCode && (
                    <div className="md:col-span-2">
                      <label className="block text-white font-medium mb-2">Referral Code (Optional)</label>
                      <input
                        type="text"
                        value={formData.manualReferralCode || ""}
                        onChange={(e) => handleInputChange("manualReferralCode", e.target.value.toUpperCase())}
                        placeholder="Enter referral code (optional)"
                        className="luckylottery-input w-full h-12 px-4 text-white placeholder-slate-400 rounded-lg"
                        maxLength={10}
                      />
                      <p className="text-slate-400 text-sm mt-1">Enter a friend's referral code to get bonus credits!</p>
                    </div>
                  )}

                </div>
              </div>
            )}

            {/* Submit Button */}
            <div className="luckylottery-card p-6">
              <button
                type="submit"
                disabled={loginMutation.isPending}
                className="luckylottery-button-primary w-full h-14 rounded-xl font-bold text-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loginMutation.isPending ? (
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    {isRegister ? "Creating Account..." : "Signing In..."}
                  </div>
                ) : (
                  isRegister ? "Create Account" : "Sign In"
                )}
              </button>
              
              {isRegister && (
                <p className="text-slate-400 text-sm text-center mt-4">
                  By creating an account, you confirm that you are 18+ years old and agree to our terms of service.
                </p>
              )}
              
              {!isRegister && (
                <div className="text-center mt-4 space-y-2">
                  <button
                    type="button"
                    onClick={() => setLocation("/forgot-password")}
                    className="block w-full text-yellow-400 hover:text-yellow-300 text-sm font-medium"
                  >
                    Forgot Password?
                  </button>
                  <button
                    type="button"
                    onClick={() => setLocation("/reset-password")}
                    className="block w-full text-green-400 hover:text-green-300 text-sm font-medium"
                  >
                    Have a Reset Code?
                  </button>
                </div>
              )}
            </div>
          </form>
        </div>
    </div>
  );
}