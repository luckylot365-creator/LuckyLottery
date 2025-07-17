import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import PageWrapper from "@/components/page-wrapper";

export default function Deposit() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("upi");

  // Get user transactions
  const { data: transactions } = useQuery({
    queryKey: ['/api/transactions'],
  });

  // Deposit mutation
  const depositMutation = useMutation({
    mutationFn: async () => {
      await apiRequest('POST', '/api/deposit', { amount, method });
    },
    onSuccess: () => {
      toast({
        title: "✅ Deposit Request Submitted Successfully",
        description: "Your deposit request has been submitted and is pending admin approval. You will be notified once it's processed.",
        duration: 5000,
      });
      setAmount("");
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

  const handleDeposit = () => {
    if (!amount || parseFloat(amount) <= 0) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid deposit amount",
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
              <h1 className="text-white font-bold text-xl">Deposit Funds</h1>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {/* Current Balance */}
          <div className="metawin-card p-4">
            <div className="text-center">
              <p className="text-slate-400 mb-2">Current Balance</p>
              <div className="gold-text text-3xl font-bold">
                ₹{user?.balance ? parseFloat(user.balance).toLocaleString() : "0"}
              </div>
            </div>
          </div>

          {/* Deposit Amount */}
          <div className="metawin-card p-4">
            <div className="flex items-center gap-2 mb-4">
              <svg className="w-6 h-6 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clipRule="evenodd" />
              </svg>
              <h3 className="text-white font-bold text-lg">Enter Amount</h3>
            </div>

            <input
              type="number"
              placeholder="Enter deposit amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="metawin-input w-full h-14 text-center text-white placeholder-slate-400 rounded-xl text-xl mb-4"
              min="1"
            />

            <div className="grid grid-cols-4 gap-2">
              {[100, 500, 1000, 5000].map((preset) => (
                <button
                  key={preset}
                  onClick={() => setAmount(preset.toString())}
                  className="metawin-button-secondary p-3 rounded-lg text-white font-semibold hover:scale-105 transition-transform"
                >
                  ₹{preset}
                </button>
              ))}
            </div>
          </div>

          {/* Payment Methods */}
          <div className="metawin-card p-4">
            <div className="flex items-center gap-2 mb-4">
              <svg className="w-6 h-6 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
              </svg>
              <h3 className="text-white font-bold text-lg">Payment Method</h3>
            </div>

            <div className="space-y-3">
              {[
                { id: "upi", name: "UPI Payment", desc: "PhonePe, Google Pay, Paytm" },
                { id: "card", name: "Debit/Credit Card", desc: "Visa, MasterCard, RuPay" },
                { id: "netbanking", name: "Net Banking", desc: "All major banks supported" },
                { id: "wallet", name: "Digital Wallet", desc: "PayTM, Amazon Pay" }
              ].map((paymentMethod) => (
                <button
                  key={paymentMethod.id}
                  onClick={() => setMethod(paymentMethod.id)}
                  className={`w-full p-4 rounded-xl text-left transition-all duration-300 ${
                    method === paymentMethod.id
                      ? 'metawin-button-primary'
                      : 'metawin-button-secondary hover:scale-[1.02]'
                  }`}
                >
                  <div className={`font-semibold ${method === paymentMethod.id ? 'text-white' : 'text-white'}`}>
                    {paymentMethod.name}
                  </div>
                  <div className={`text-sm ${method === paymentMethod.id ? 'text-gray-200' : 'text-slate-400'}`}>
                    {paymentMethod.desc}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Deposit Button */}
          <button
            onClick={handleDeposit}
            disabled={!amount || parseFloat(amount) <= 0 || depositMutation.isPending}
            className="w-full metawin-button-primary h-16 rounded-xl font-bold text-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 hover:scale-[1.02]"
          >
            <div className="flex items-center justify-center gap-2">
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-8.293l-3-3a1 1 0 00-1.414 0l-3 3a1 1 0 001.414 1.414L9 9.414V13a1 1 0 102 0V9.414l1.293 1.293a1 1 0 001.414-1.414z" clipRule="evenodd" />
              </svg>
              {depositMutation.isPending ? "Processing..." : `Deposit ₹${amount || "0"}`}
            </div>
          </button>

          {/* Recent Deposits */}
          {transactions && transactions.length > 0 && (
            <div className="metawin-card p-4">
              <div className="flex items-center gap-2 mb-4">
                <svg className="w-6 h-6 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                </svg>
                <h3 className="text-white font-bold text-lg">Recent Deposits</h3>
              </div>
              
              <div className="space-y-3">
                {transactions.filter(t => t.type === 'deposit').slice(0, 5).map((transaction, index) => (
                  <div key={index} className="bg-black/30 p-3 rounded-lg">
                    <div className="flex justify-between items-center">
                      <div>
                        <div className="text-white font-semibold">₹{transaction.amount}</div>
                        <div className="text-slate-400 text-sm">{transaction.method || 'Deposit'}</div>
                      </div>
                      <div className="text-right">
                        <div className={`text-sm font-medium ${
                          transaction.status === 'completed' ? 'text-green-400' :
                          transaction.status === 'pending' ? 'text-yellow-400' :
                          'text-red-400'
                        }`}>
                          {transaction.status ? transaction.status.charAt(0).toUpperCase() + transaction.status.slice(1) : 'Unknown'}
                        </div>
                        <div className="text-slate-400 text-xs">
                          {transaction.createdAt ? new Date(transaction.createdAt).toLocaleDateString() : 'Unknown date'}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Info */}
          <div className="metawin-card p-4">
            <div className="text-center text-slate-400 text-sm">
              <p className="mb-2">🔒 Secure payments powered by industry standards</p>
              <p>Deposits require admin approval before being added to your balance</p>
            </div>
          </div>
        </div>
        </div>
      </div>
    </PageWrapper>
  );
}