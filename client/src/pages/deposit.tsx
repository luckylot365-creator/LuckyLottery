import { useState, useEffect, useRef } from "react";
import { Transaction } from "@shared/schema";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import PageWrapper from "@/components/page-wrapper";
import { ImageUpload } from "@/components/ImageUpload";


export default function Deposit() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<string | null>(null);
  const [showAllDeposits, setShowAllDeposits] = useState(false);
  const [showAllWithdrawals, setShowAllWithdrawals] = useState(false);
  const [paymentScreenshot, setPaymentScreenshot] = useState<File | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(null);
  const previousApprovedDeposits = useRef<number>(0);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default');

  // Request notification permission on component mount
  useEffect(() => {
    if ('Notification' in window) {
      setNotificationPermission(Notification.permission);
      if (Notification.permission === 'default') {
        Notification.requestPermission().then(permission => {
          setNotificationPermission(permission);
        });
      }
    }
  }, []);

  // Comprehensive notification function
  const sendDepositNotification = () => {
    // 1. Browser Notification (works across tabs)
    if (notificationPermission === 'granted') {
      const notification = new Notification('💰 Deposit Approved!', {
        body: 'Your deposit has been approved and added to your balance!',
        icon: '/favicon.ico',
        tag: 'deposit-approval',
        requireInteraction: true
      });
      
      notification.onclick = () => {
        window.focus();
        notification.close();
      };
      
      // Auto close after 5 seconds
      setTimeout(() => notification.close(), 5000);
    }
    
    // 2. Audio notification (multiple approaches for better compatibility)
    try {
      // Approach 1: Create audio element (works better in background)
      const audio = new Audio();
      audio.volume = 0.3;
      
      // Create a simple notification sound using data URI
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
      oscillator.frequency.setValueAtTime(1000, audioContext.currentTime + 0.1);
      oscillator.frequency.setValueAtTime(1200, audioContext.currentTime + 0.2);
      
      gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.4);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.4);
      
      console.log("Multi-channel deposit notification sent!");
    } catch (error) {
      console.warn("Audio notification failed:", error);
      
      // Fallback: Try simple beep
      try {
        const context = new AudioContext();
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.frequency.value = 800;
        gain.gain.value = 0.1;
        oscillator.start();
        oscillator.stop(context.currentTime + 0.2);
      } catch (fallbackError) {
        console.warn("All audio notification methods failed");
      }
    }
  };

  // Get user deposits specifically  
  const { data: deposits, refetch: refetchDeposits, error: depositsError } = useQuery<Transaction[]>({
    queryKey: ['/api/deposits'],
    staleTime: 0,
    gcTime: 0,
    retry: false,
    refetchInterval: 5000, // Poll every 5 seconds for deposit updates
  });

  // Sound notification effect - detect new approved deposits
  useEffect(() => {
    if (deposits) {
      const currentApprovedCount = deposits.filter(d => d.status === 'approved').length;
      
      // If this is not the first load and we have more approved deposits
      if (previousApprovedDeposits.current > 0 && currentApprovedCount > previousApprovedDeposits.current) {
        const newApprovals = currentApprovedCount - previousApprovedDeposits.current;
        console.log(`🎉 Detected ${newApprovals} new deposit approval(s)!`);
        
        // Send comprehensive notification
        sendDepositNotification();
        
        // Show toast notification
        toast({
          title: "💰 Deposit Approved!",
          description: `Your deposit has been approved and added to your balance!`,
          className: "bg-green-900 border-green-700 text-green-100",
        });
      }
      
      previousApprovedDeposits.current = currentApprovedCount;
    }
  }, [deposits, toast]);

  // Get user transactions for withdrawals
  const { data: allTransactions, refetch: refetchTransactions } = useQuery<Transaction[]>({
    queryKey: ['/api/transactions'],
    staleTime: 0,
    gcTime: 0,
  });

  // Filter withdrawals from all transactions
  const withdrawals = allTransactions?.filter(t => t.type === 'withdrawal') || [];

  // Get payment methods
  const { data: paymentMethodsArray } = useQuery<Array<{
    id: number;
    type: string;
    name: string;
    upiQrCode?: string;
    upiLink?: string;
    bankName?: string;
    accountName?: string;
    accountNumber?: string;
    ifscCode?: string;
    isActive: boolean;
  }>>({
    queryKey: ['/api/payment-methods'],
  });

  // Get system settings
  const { data: systemSettings } = useQuery<{ showBankTransfer: boolean }>({
    queryKey: ['/api/admin/settings'],
    retry: false,
  });

  // Process payment methods - prioritize the newest UPI QR code (highest ID)
  const paymentMethods = paymentMethodsArray ? {
    upiQrCode: paymentMethodsArray
      .filter(pm => pm.type === 'upi' && pm.upiQrCode && pm.upiQrCode !== 'https://via.placeholder.com/300x300/000000/FFFFFF?text=UPI+QR+CODE')
      .sort((a, b) => b.id - a.id)[0]?.upiQrCode || null,
    upiLink: paymentMethodsArray
      .filter(pm => pm.type === 'upi' && pm.upiLink)
      .sort((a, b) => b.id - a.id)[0]?.upiLink || null,
    bankAccounts: paymentMethodsArray.filter(pm => pm.type === 'bank' && pm.isActive).map(pm => ({
      name: pm.bankName || pm.name || 'Bank Account',
      number: pm.accountNumber || '',
      ifsc: pm.ifscCode || '',
      accountName: pm.accountName || ''
    }))
  } : null;

  // Deposit mutation
  const depositMutation = useMutation({
    mutationFn: async () => {
      if (!paymentScreenshot) {
        throw new Error("Payment screenshot is required");
      }
      
      const formData = new FormData();
      formData.append('amount', amount);
      formData.append('method', method || '');
      formData.append('paymentScreenshot', paymentScreenshot);
      
      const response = await fetch('/api/deposit', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Deposit failed');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "✅ Deposit Request Submitted Successfully",
        description: "Your deposit request has been submitted and is pending admin approval. You will be notified once it's processed.",
        duration: 5000,
      });
      setAmount("");
      setMethod(null);
      setPaymentScreenshot(null);
      setScreenshotPreview(null);
      // Force refresh data
      refetchDeposits();
      refetchTransactions();
      queryClient.invalidateQueries({ queryKey: ['/api/deposits'] });
      queryClient.invalidateQueries({ queryKey: ['/api/transactions'] });
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Deposit Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleImageSelect = (file: File) => {
    try {
      console.log('Image selected for deposit:', {
        name: file.name,
        type: file.type,
        size: `${(file.size / (1024 * 1024)).toFixed(2)}MB`
      });

      setPaymentScreenshot(file);
      
      // Enhanced FileReader with better error handling
      const reader = new FileReader();
      
      reader.onload = (e) => {
        try {
          const result = e.target?.result as string;
          if (result) {
            console.log('Image preview generated successfully');
            setScreenshotPreview(result);
          } else {
            console.error('FileReader result is empty');
            toast({
              title: "Preview Error",
              description: "Could not generate image preview, but file was selected",
              variant: "destructive",
            });
          }
        } catch (error) {
          console.error('Error processing FileReader result:', error);
          toast({
            title: "Preview Error", 
            description: "Image selected but preview failed. You can still proceed.",
            variant: "destructive",
          });
        }
      };

      reader.onerror = (error) => {
        console.error('FileReader error:', error);
        toast({
          title: "File Read Error",
          description: "Could not read the selected image. Please try a different image.",
          variant: "destructive",
        });
        setPaymentScreenshot(null);
      };

      reader.onabort = () => {
        console.warn('FileReader aborted');
        toast({
          title: "Upload Cancelled",
          description: "Image upload was cancelled. Please try again.",
          variant: "destructive",
        });
      };

      // Start reading the file
      reader.readAsDataURL(file);
      
    } catch (error) {
      console.error('Error in handleImageSelect:', error);
      toast({
        title: "Selection Error",
        description: "Failed to process selected image. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleImageRemove = () => {
    setPaymentScreenshot(null);
    setScreenshotPreview(null);
  };

  const handleDeposit = () => {
    if (!amount || parseFloat(amount) < 100) {
      toast({
        title: "Invalid Amount",
        description: "Minimum deposit amount is ₹100",
        variant: "destructive",
      });
      return;
    }

    if (!method) {
      toast({
        title: "Payment Method Required",
        description: "Please select a payment method",
        variant: "destructive",
      });
      return;
    }

    if (!paymentScreenshot) {
      toast({
        title: "Payment Screenshot Required",
        description: "Please upload your payment screenshot to proceed",
        variant: "destructive",
      });
      return;
    }

    depositMutation.mutate();
  };

  return (
    <PageWrapper>
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 p-4">
        <div className="w-full max-w-md mx-auto">
          {/* Header */}
        <div className="luckylottery-card p-4 mb-4 sticky top-0 z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button 
                onClick={() => window.history.back()}
                className="luckylottery-button-secondary p-2 rounded-lg"
              >
                <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
                </svg>
              </button>
              <h1 className="text-white font-bold text-xl">Deposit Funds</h1>
            </div>
          </div>
        </div>

        {/* Notification Status Indicator */}
        <div className="luckylottery-card p-3 mb-4 bg-gradient-to-r from-green-900/20 to-blue-900/20 border-green-500/30">
          <div className="flex items-center justify-center gap-2 text-sm">
            {notificationPermission === 'granted' ? (
              <>
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                <span className="text-green-400 font-medium">🔔 Browser notifications enabled</span>
                <span className="text-slate-400">- Works even when in other tabs</span>
              </>
            ) : (
              <>
                <div className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse"></div>
                <span className="text-yellow-400 font-medium">🔔 Notifications available</span>
                <span className="text-slate-400">- Click allow when prompted for better alerts</span>
              </>
            )}
          </div>
          {/* Test Notification Button (dev only) */}
          {import.meta.env.DEV && (
            <button
              onClick={sendDepositNotification}
              className="ml-4 px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded transition-colors"
            >
              Test Sound
            </button>
          )}
        </div>

        <div className="space-y-4">
          {/* Current Balance */}
          <div className="luckylottery-card p-4">
            <div className="text-center">
              <p className="text-slate-400 mb-2">Current Balance</p>
              <div className="gold-text text-3xl font-bold">
                ₹{(user as any)?.balance ? parseFloat((user as any).balance).toLocaleString() : "0"}
              </div>
            </div>
          </div>

          {/* Deposit Amount */}
          <div className="luckylottery-card p-4">
            <div className="flex items-center gap-2 mb-4">
              <svg className="w-6 h-6 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clipRule="evenodd" />
              </svg>
              <h3 className="text-white font-bold text-lg">Enter Amount</h3>
            </div>

            <input
              type="number"
              placeholder="Enter deposit amount (Min: ₹100)"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="luckylottery-input w-full h-14 text-center text-white placeholder-slate-400 rounded-xl text-xl mb-4"
              min="100"
            />

            <div className="grid grid-cols-4 gap-2">
              {[100, 500, 1000, 5000].map((preset) => (
                <button
                  key={preset}
                  onClick={() => setAmount(preset.toString())}
                  className="luckylottery-button-secondary p-3 rounded-lg text-white font-semibold hover:scale-105 transition-transform"
                >
                  ₹{preset}
                </button>
              ))}
            </div>
          </div>

          {/* Payment Methods */}
          <div className="luckylottery-card p-4">
            <div className="flex items-center gap-2 mb-4">
              <svg className="w-6 h-6 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
              </svg>
              <h3 className="text-white font-bold text-lg">Payment Method</h3>
            </div>

            <div className="space-y-3">
              {[
                { id: "upi", name: "UPI Payment", desc: "PhonePe, Google Pay, Paytm" },
                ...(systemSettings?.showBankTransfer === true ? [{ id: "banktransfer", name: "Bank Transfer", desc: "All major banks supported" }] : [])
              ].map((paymentMethod) => (
                <div key={paymentMethod.id}>
                  <button
                    onClick={() => {
                      setMethod(method === paymentMethod.id ? null : paymentMethod.id);
                    }}
                    className={`w-full p-4 rounded-xl text-left transition-all duration-300 ${
                      method === paymentMethod.id
                        ? 'luckylottery-button-primary'
                        : 'luckylottery-button-secondary hover:scale-[1.02]'
                    }`}
                  >
                    <div className={`font-semibold ${method === paymentMethod.id ? 'text-white' : 'text-white'}`}>
                      {paymentMethod.name}
                    </div>
                    <div className={`text-sm ${method === paymentMethod.id ? 'text-gray-200' : 'text-slate-400'}`}>
                      {paymentMethod.desc}
                    </div>
                  </button>

                  {/* Expanded Content */}
                  {method === paymentMethod.id && (
                    <div className="mt-3 bg-black/30 border border-gray-600 rounded-lg p-4 transition-all duration-300">
                      {paymentMethod.id === "upi" && (
                        <div>
                          {paymentMethods?.upiQrCode ? (
                            <div className="space-y-4">
                              <div className="bg-white p-4 rounded-lg mx-auto max-w-xs">
                                <img 
                                  src={paymentMethods.upiQrCode} 
                                  alt="UPI QR Code" 
                                  className="w-full h-auto"
                                  onError={(e) => {
                                    console.error("QR Code failed to load in deposit page");
                                    e.currentTarget.style.display = 'none';
                                  }}
                                  onLoad={() => {
                                    console.log("QR Code loaded successfully in deposit page");
                                  }}
                                />
                              </div>
                              <div className="text-slate-300 text-center">
                                <p className="mb-2">Scan the QR code with any UPI app:</p>
                                <p className="text-sm text-slate-400">PhonePe • Google Pay • Paytm • BHIM</p>
                              </div>

                              {/* UPI Link with Copy Functionality */}
                              {paymentMethods?.upiLink && (
                                <div className="bg-gray-800/50 border border-gray-600 rounded-lg p-4">
                                  <div className="text-slate-300 text-sm mb-2">Or click to pay directly:</div>
                                  <div className="flex items-center gap-2">
                                    <div className="flex-1 bg-black/30 border border-gray-600 rounded-lg p-3">
                                      <div className="text-white text-sm font-mono break-all">
                                        {paymentMethods.upiLink}
                                      </div>
                                    </div>
                                    <button
                                      onClick={() => {
                                        navigator.clipboard.writeText(paymentMethods.upiLink || '');
                                        toast({
                                          title: "Copied!",
                                          description: "UPI payment link copied to clipboard",
                                        });
                                      }}
                                      className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg text-sm transition-colors duration-200 flex items-center gap-2"
                                    >
                                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                        <path d="M8 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z"/>
                                        <path d="M6 3a2 2 0 00-2 2v11a2 2 0 002 2h8a2 2 0 002-2V5a2 2 0 00-2-2 3 3 0 01-3 3H9a3 3 0 01-3-3z"/>
                                      </svg>
                                      Copy
                                    </button>
                                  </div>
                                  <button
                                    onClick={() => {
                                      window.open(paymentMethods.upiLink || '', '_blank');
                                    }}
                                    className="w-full mt-3 bg-green-500 hover:bg-green-600 text-white py-2 px-4 rounded-lg text-sm font-medium transition-colors duration-200"
                                  >
                                    Pay with UPI App
                                  </button>
                                </div>
                              )}

                              <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3">
                                <p className="text-yellow-400 text-sm">
                                  💡 After payment, submit your deposit request with the amount
                                </p>
                              </div>
                            </div>
                          ) : (
                            <div className="text-slate-400 py-8 text-center">
                              <svg className="w-16 h-16 mx-auto mb-4 opacity-50" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                              </svg>
                              <p>UPI QR Code not available</p>
                              <p className="text-sm">Please contact admin</p>
                            </div>
                          )}
                        </div>
                      )}

                      {paymentMethod.id === "banktransfer" && (
                        <div>
                          {paymentMethods?.bankAccounts && paymentMethods.bankAccounts.length > 0 ? (
                            <div className="space-y-4">
                              {paymentMethods.bankAccounts.map((bank: any, index: number) => (
                                <div key={index} className="bg-gray-800/50 border border-gray-600 rounded-lg p-4">
                                  <div className="space-y-3">
                                    <div>
                                      <label className="text-slate-400 text-sm">Bank Name</label>
                                      <div className="text-white font-semibold">{bank.bankName}</div>
                                    </div>
                                    <div>
                                      <label className="text-slate-400 text-sm">Account Name</label>
                                      <div className="text-white font-semibold">{bank.accountName}</div>
                                    </div>
                                    <div>
                                      <label className="text-slate-400 text-sm">Account Number</label>
                                      <div className="text-white font-mono">{bank.accountNumber}</div>
                                    </div>
                                    <div>
                                      <label className="text-slate-400 text-sm">IFSC Code</label>
                                      <div className="text-white font-mono">{bank.ifscCode}</div>
                                    </div>
                                  </div>
                                </div>
                              ))}
                              <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3">
                                <p className="text-blue-400 text-sm">
                                  💡 After transfer, submit your deposit request with the exact amount
                                </p>
                              </div>
                            </div>
                          ) : (
                            <div className="text-slate-400 py-8 text-center">
                              <svg className="w-16 h-16 mx-auto mb-4 opacity-50" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2H4zm0 2h12v8H4V6z" clipRule="evenodd" />
                              </svg>
                              <p>Bank details not available</p>
                              <p className="text-sm">Please contact admin</p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Payment Screenshot Upload */}
          {method && (
            <div className="luckylottery-card p-4">
              <ImageUpload
                label="Upload Payment Screenshot"
                onImageSelect={handleImageSelect}
                onImageRemove={handleImageRemove}
                selectedImage={paymentScreenshot}
                imagePreview={screenshotPreview}
                required={true}
                maxSize={10}
                className="mb-4"
              />
              <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3 mt-4">
                <p className="text-yellow-400 text-sm">
                  📸 Please upload a clear screenshot of your payment confirmation. This helps us process your deposit quickly.
                </p>
              </div>
            </div>
          )}

          {/* Deposit Button */}
          <button
            onClick={handleDeposit}
            disabled={!amount || parseFloat(amount) <= 0 || !method || !paymentScreenshot || depositMutation.isPending}
            className="w-full luckylottery-button-primary h-16 rounded-xl font-bold text-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 hover:scale-[1.02]"
          >
            <div className="flex items-center justify-center gap-2">
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-8.293l-3-3a1 1 0 00-1.414 0l-3 3a1 1 0 001.414 1.414L9 9.414V13a1 1 0 102 0V9.414l1.293 1.293a1 1 0 001.414-1.414z" clipRule="evenodd" />
              </svg>
              {depositMutation.isPending ? "Processing..." : 
               !method ? "Select Payment Method" : 
               !paymentScreenshot ? "Upload Payment Screenshot" :
               `Deposit ₹${amount || "0"}`}
            </div>
          </button>

          {/* Recent Deposits */}
          {depositsError ? (
            <div className="luckylottery-card p-4">
              <div className="text-center text-slate-400">
                <p>Unable to load recent deposits</p>
                <button 
                  onClick={() => refetchDeposits()}
                  className="luckylottery-button-secondary px-4 py-2 rounded-lg mt-2 text-sm"
                >
                  Try Again
                </button>
              </div>
            </div>
          ) : (
            <div className="luckylottery-card p-4">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <svg className="w-6 h-6 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-8.293l-3-3a1 1 0 00-1.414 0l-3 3a1 1 0 001.414 1.414L9 9.414V13a1 1 0 102 0V9.414l1.293 1.293a1 1 0 001.414-1.414z" clipRule="evenodd" />
                  </svg>
                  <h3 className="text-white font-bold text-lg">Recent Deposits</h3>
                </div>
                {deposits && deposits.length > 5 && (
                  <button 
                    onClick={() => setShowAllDeposits(true)}
                    className="text-blue-400 text-sm hover:text-blue-300"
                  >
                    View All ({deposits.length})
                  </button>
                )}
              </div>
              
              {deposits && deposits.length > 0 ? (
                <div className="space-y-3">
                  {deposits.slice(0, 5).map((deposit, index) => (
                    <div key={deposit.id || index} className="bg-black/30 p-3 rounded-lg">
                      <div className="flex justify-between items-center">
                        <div>
                          <div className="text-white font-semibold">₹{deposit.amount}</div>
                          <div className="text-slate-400 text-sm">{deposit.method || 'Deposit'}</div>
                        </div>
                        <div className="text-right">
                          <div className={`text-sm font-medium ${
                            deposit.status === 'approved' ? 'text-green-400' :
                            deposit.status === 'pending' ? 'text-yellow-400' :
                            'text-red-400'
                          }`}>
                            {deposit.status ? deposit.status.charAt(0).toUpperCase() + deposit.status.slice(1) : 'Unknown'}
                          </div>
                          <div className="text-slate-400 text-xs">
                            {deposit.createdAt ? new Date(deposit.createdAt).toLocaleDateString() : 'Unknown date'}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center text-slate-400 py-4">
                  <p>No deposits found</p>
                </div>
              )}
            </div>
          )}

          {/* Recent Withdrawals */}
          <div className="luckylottery-card p-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <svg className="w-6 h-6 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v3.586L7.707 9.293a1 1 0 00-1.414 1.414l3 3a1 1 0 001.414 0l3-3a1 1 0 00-1.414-1.414L11 10.586V7z" clipRule="evenodd" />
                </svg>
                <h3 className="text-white font-bold text-lg">Recent Withdrawals</h3>
              </div>
              {withdrawals.length > 5 && (
                <button 
                  onClick={() => setShowAllWithdrawals(true)}
                  className="text-blue-400 text-sm hover:text-blue-300"
                >
                  View All ({withdrawals.length})
                </button>
              )}
            </div>
            
            {withdrawals.length > 0 ? (
              <div className="space-y-3">
                {withdrawals.slice(0, 5).map((withdrawal, index) => (
                  <div key={withdrawal.id || index} className="bg-black/30 p-3 rounded-lg">
                    <div className="flex justify-between items-center">
                      <div>
                        <div className="text-white font-semibold">₹{withdrawal.amount}</div>
                        <div className="text-slate-400 text-sm">{withdrawal.method || 'Withdrawal'}</div>
                      </div>
                      <div className="text-right">
                        <div className={`text-sm font-medium ${
                          withdrawal.status === 'completed' ? 'text-green-400' :
                          withdrawal.status === 'pending' ? 'text-yellow-400' :
                          'text-red-400'
                        }`}>
                          {withdrawal.status ? withdrawal.status.charAt(0).toUpperCase() + withdrawal.status.slice(1) : 'Unknown'}
                        </div>
                        <div className="text-slate-400 text-xs">
                          {withdrawal.createdAt ? new Date(withdrawal.createdAt).toLocaleDateString() : 'Unknown date'}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center text-slate-400 py-4">
                <p>No withdrawals found</p>
              </div>
            )}
          </div>

          {/* Info */}
          <div className="luckylottery-card p-4">
            <div className="text-center text-slate-400 text-sm">
              <p className="mb-2">🔒 Secure payments powered by industry standards</p>
              <p>Deposits require admin approval before being added to your balance</p>
            </div>
          </div>
        </div>
        </div>

        {/* All Deposits Modal */}
        {showAllDeposits && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-[9999999]">
            <div className="bg-gray-900 rounded-xl max-w-2xl w-full max-h-[80vh] overflow-hidden">
              <div className="p-4 border-b border-gray-700 flex items-center justify-between">
                <h2 className="text-white font-bold text-xl">All Deposits ({deposits?.length || 0})</h2>
                <button 
                  onClick={() => setShowAllDeposits(false)}
                  className="text-gray-400 hover:text-white"
                >
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>
              <div className="p-4 overflow-y-auto max-h-[60vh]">
                <div className="space-y-3">
                  {deposits?.map((deposit, index) => (
                    <div key={deposit.id || index} className="bg-black/30 p-3 rounded-lg">
                      <div className="flex justify-between items-center">
                        <div>
                          <div className="text-white font-semibold">₹{deposit.amount}</div>
                          <div className="text-slate-400 text-sm">{deposit.method || 'Deposit'}</div>
                        </div>
                        <div className="text-right">
                          <div className={`text-sm font-medium ${
                            deposit.status === 'approved' ? 'text-green-400' :
                            deposit.status === 'pending' ? 'text-yellow-400' :
                            'text-red-400'
                          }`}>
                            {deposit.status ? deposit.status.charAt(0).toUpperCase() + deposit.status.slice(1) : 'Unknown'}
                          </div>
                          <div className="text-slate-400 text-xs">
                            {deposit.createdAt ? new Date(deposit.createdAt).toLocaleDateString() : 'Unknown date'}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* All Withdrawals Modal */}
        {showAllWithdrawals && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-[9999999]">
            <div className="bg-gray-900 rounded-xl max-w-2xl w-full max-h-[80vh] overflow-hidden">
              <div className="p-4 border-b border-gray-700 flex items-center justify-between">
                <h2 className="text-white font-bold text-xl">All Withdrawals ({withdrawals.length})</h2>
                <button 
                  onClick={() => setShowAllWithdrawals(false)}
                  className="text-gray-400 hover:text-white"
                >
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>
              <div className="p-4 overflow-y-auto max-h-[60vh]">
                <div className="space-y-3">
                  {withdrawals.map((withdrawal, index) => (
                    <div key={withdrawal.id || index} className="bg-black/30 p-3 rounded-lg">
                      <div className="flex justify-between items-center">
                        <div>
                          <div className="text-white font-semibold">₹{withdrawal.amount}</div>
                          <div className="text-slate-400 text-sm">{withdrawal.method || 'Withdrawal'}</div>
                        </div>
                        <div className="text-right">
                          <div className={`text-sm font-medium ${
                            withdrawal.status === 'completed' ? 'text-green-400' :
                            withdrawal.status === 'pending' ? 'text-yellow-400' :
                            'text-red-400'
                          }`}>
                            {withdrawal.status ? withdrawal.status.charAt(0).toUpperCase() + withdrawal.status.slice(1) : 'Unknown'}
                          </div>
                          <div className="text-slate-400 text-xs">
                            {withdrawal.createdAt ? new Date(withdrawal.createdAt).toLocaleDateString() : 'Unknown date'}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

      </div>
    </PageWrapper>
  );
}