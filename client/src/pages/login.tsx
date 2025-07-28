import { useState } from "react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import PageWrapper from "@/components/page-wrapper";

export default function Login() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [isRegister, setIsRegister] = useState(false);
  const [formData, setFormData] = useState({
    username: "",
    password: "",
    email: "",
    fullName: "",
    dateOfBirth: "",
    mobileNumber: "",
    address: "",
    city: "",
    state: "",
    pincode: ""
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateRegisterForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.username.trim() || formData.username.length < 3) {
      newErrors.username = "Username must be at least 3 characters";
    }

    if (!formData.email.trim() || !/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = "Valid email is required";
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

    if (!formData.address.trim()) {
      newErrors.address = "Address is required";
    }

    if (!formData.city.trim()) {
      newErrors.city = "City is required";
    }

    if (!formData.state.trim()) {
      newErrors.state = "State is required";
    }

    if (!formData.pincode.trim() || !/^\d{6}$/.test(formData.pincode)) {
      newErrors.pincode = "Enter valid 6-digit pincode";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const loginMutation = useMutation({
    mutationFn: async () => {
      const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
      const data = isRegister ? formData : { username: formData.username, password: formData.password };
      
      if (isRegister && !validateRegisterForm()) {
        throw new Error("Please fix all validation errors");
      }
      
      return await apiRequest({
        url: endpoint,
        method: "POST",
        body: data,
      });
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
        description: error.message,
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

  const indianStates = [
    "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
    "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
    "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
    "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
    "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal"
  ];

  return (
    <PageWrapper>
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
              <>
                <div className="luckylottery-card p-6">
                  <h2 className="text-xl font-bold text-white mb-4">Account Details</h2>
                  <div className="space-y-4">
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
                      <label className="block text-white font-medium mb-2">Email *</label>
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => handleInputChange("email", e.target.value)}
                        placeholder="Enter your email"
                        className={`luckylottery-input w-full h-12 px-4 text-white placeholder-slate-400 rounded-lg ${errors.email ? 'border-red-500' : ''}`}
                      />
                      {errors.email && <p className="text-red-400 text-sm mt-1">{errors.email}</p>}
                    </div>

                    <div>
                      <label className="block text-white font-medium mb-2">Password *</label>
                      <input
                        type="password"
                        value={formData.password}
                        onChange={(e) => handleInputChange("password", e.target.value)}
                        placeholder="Create a password"
                        className={`luckylottery-input w-full h-12 px-4 text-white placeholder-slate-400 rounded-lg ${errors.password ? 'border-red-500' : ''}`}
                      />
                      {errors.password && <p className="text-red-400 text-sm mt-1">{errors.password}</p>}
                    </div>
                  </div>
                </div>

                <div className="luckylottery-card p-6">
                  <h2 className="text-xl font-bold text-white mb-4">Personal Information</h2>
                  <div className="space-y-4">
                    <div>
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
                      <label className="block text-white font-medium mb-2">Date of Birth *</label>
                      <input
                        type="date"
                        value={formData.dateOfBirth}
                        onChange={(e) => handleInputChange("dateOfBirth", e.target.value)}
                        max={new Date(Date.now() - 18 * 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]}
                        className={`luckylottery-input w-full h-12 px-4 text-white rounded-lg ${errors.dateOfBirth ? 'border-red-500' : ''}`}
                      />
                      {errors.dateOfBirth && <p className="text-red-400 text-sm mt-1">{errors.dateOfBirth}</p>}
                    </div>

                    <div>
                      <label className="block text-white font-medium mb-2">Mobile Number *</label>
                      <input
                        type="tel"
                        value={formData.mobileNumber}
                        onChange={(e) => handleInputChange("mobileNumber", e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="Enter 10-digit mobile number"
                        className={`luckylottery-input w-full h-12 px-4 text-white placeholder-slate-400 rounded-lg ${errors.mobileNumber ? 'border-red-500' : ''}`}
                      />
                      {errors.mobileNumber && <p className="text-red-400 text-sm mt-1">{errors.mobileNumber}</p>}
                    </div>
                  </div>
                </div>

                <div className="luckylottery-card p-6">
                  <h2 className="text-xl font-bold text-white mb-4">Address Information</h2>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-white font-medium mb-2">Address *</label>
                      <textarea
                        value={formData.address}
                        onChange={(e) => handleInputChange("address", e.target.value)}
                        placeholder="Enter your complete address"
                        rows={3}
                        className={`luckylottery-input w-full px-4 py-3 text-white placeholder-slate-400 rounded-lg resize-none ${errors.address ? 'border-red-500' : ''}`}
                      />
                      {errors.address && <p className="text-red-400 text-sm mt-1">{errors.address}</p>}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-white font-medium mb-2">City *</label>
                        <input
                          type="text"
                          value={formData.city}
                          onChange={(e) => handleInputChange("city", e.target.value)}
                          placeholder="Enter your city"
                          className={`luckylottery-input w-full h-12 px-4 text-white placeholder-slate-400 rounded-lg ${errors.city ? 'border-red-500' : ''}`}
                        />
                        {errors.city && <p className="text-red-400 text-sm mt-1">{errors.city}</p>}
                      </div>

                      <div>
                        <label className="block text-white font-medium mb-2">State *</label>
                        <select
                          value={formData.state}
                          onChange={(e) => handleInputChange("state", e.target.value)}
                          className={`luckylottery-input w-full h-12 px-4 text-white rounded-lg ${errors.state ? 'border-red-500' : ''}`}
                        >
                          <option value="">Select State</option>
                          {indianStates.map(state => (
                            <option key={state} value={state} className="bg-gray-800">{state}</option>
                          ))}
                        </select>
                        {errors.state && <p className="text-red-400 text-sm mt-1">{errors.state}</p>}
                      </div>
                    </div>

                    <div className="md:w-1/2">
                      <label className="block text-white font-medium mb-2">Pincode *</label>
                      <input
                        type="text"
                        value={formData.pincode}
                        onChange={(e) => handleInputChange("pincode", e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="Enter 6-digit pincode"
                        className={`luckylottery-input w-full h-12 px-4 text-white placeholder-slate-400 rounded-lg ${errors.pincode ? 'border-red-500' : ''}`}
                      />
                      {errors.pincode && <p className="text-red-400 text-sm mt-1">{errors.pincode}</p>}
                    </div>
                  </div>
                </div>
              </>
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
            </div>
          </form>
        </div>
      </div>
    </PageWrapper>
  );
}