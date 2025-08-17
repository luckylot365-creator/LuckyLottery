import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import PageWrapper from "@/components/page-wrapper";

export default function Withdraw() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("upi");
  const [upiId, setUpiId] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [ifscCode, setIfscCode] = useState("");

  // Get user transactions
  const { data: transactions } = useQuery({
    queryKey: ['/api/transactions'],
  });

  // Withdrawal mutation
  const withdrawMutation = useMutation({
    mutationFn: async () => {
      await apiRequest('POST', '/api/withdraw', { 
        amount, 
        method: method === "upi" ? `UPI (${upiId})` : `Bank (${accountName} - ${accountNumber} - ${ifscCode})` 
      });
    },
    onSuccess: () => {
      toast({
        title: "✅ Withdrawal Request Submitted Successfully",
        description: "Your withdrawal request has been submitted and is pending admin approval. You will be notified once it's processed.",
        duration: 5000,
      });
      setAmount("");
      setUpiId("");
      setAccountName("");
      setAccountNumber("");
      setIfscCode("");
      queryClient.invalidateQueries({ queryKey: ['/api/transactions'] });
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Withdrawal Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleWithdraw = () => {
    const withdrawAmount = parseFloat(amount);
    const balance = parseFloat(user?.balance || "0");

    if (!amount || withdrawAmount <= 0) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid withdrawal amount",
        variant: "destructive",
      });
      return;
    }

    if (withdrawAmount > balance) {
      toast({
        title: "Insufficient Balance",
        description: "Withdrawal amount exceeds available balance",
        variant: "destructive",
      });
      return;
    }

    if (method === "upi" && !upiId) {
      toast({
        title: "UPI ID Required",
        description: "Please enter your UPI ID",
        variant: "destructive",
      });
      return;
    }

    if (method === "bank" && (!accountName || !accountNumber || !ifscCode)) {
      toast({
        title: "Bank Details Required",
        description: "Please enter account holder name, account number and IFSC code",
        variant: "destructive",
      });
      return;
    }

    withdrawMutation.mutate();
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
                onClick={() => window.location.href = '/'}
                className="luckylottery-button-secondary p-2 rounded-lg"
              >
                <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
                </svg>
              </button>
              <h1 className="text-white font-bold text-xl">Withdraw Funds</h1>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {/* Available Balance */}
          <div className="luckylottery-card p-4">
            <div className="text-center">
              <p className="text-slate-400 mb-2">Available Balance</p>
              <div className="gold-text text-3xl font-bold">
                ₹{user?.balance ? parseFloat(user.balance).toLocaleString() : "0"}
              </div>
            </div>
          </div>

          {/* Withdrawal Amount */}
          <div className="luckylottery-card p-4">
            <div className="flex items-center gap-2 mb-4">
              <svg className="w-6 h-6 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
              <h3 className="text-white font-bold text-lg">Withdrawal Amount</h3>
            </div>

            <input
              type="number"
              placeholder="Enter withdrawal amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="luckylottery-input w-full h-14 text-center text-white placeholder-slate-400 rounded-xl text-xl mb-4"
              min="1"
              max={user?.balance || "0"}
            />

            <div className="grid grid-cols-4 gap-2">
              {[100, 500, 1000, parseFloat(user?.balance || "0")].map((preset, index) => (
                <button
                  key={index}
                  onClick={() => setAmount(preset.toString())}
                  disabled={preset > parseFloat(user?.balance || "0")}
                  className="luckylottery-button-secondary p-3 rounded-lg text-white font-semibold hover:scale-105 transition-transform disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {index === 3 ? "All" : `₹${preset}`}
                </button>
              ))}
            </div>
          </div>

          {/* Withdrawal Methods */}
          <div className="luckylottery-card p-4">
            <div className="flex items-center gap-2 mb-4">
              <svg className="w-6 h-6 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
              </svg>
              <h3 className="text-white font-bold text-lg">Withdrawal Method</h3>
            </div>

            <div className="space-y-3 mb-4">
              {[
                { id: "upi", name: "UPI Transfer", desc: "Instant transfer to UPI ID" },
                { id: "bank", name: "Bank Transfer", desc: "Direct bank account transfer" }
              ].map((withdrawalMethod) => (
                <button
                  key={withdrawalMethod.id}
                  onClick={() => setMethod(withdrawalMethod.id)}
                  className={`w-full p-4 rounded-xl text-left transition-all duration-300 ${
                    method === withdrawalMethod.id
                      ? 'luckylottery-button-primary'
                      : 'luckylottery-button-secondary hover:scale-[1.02]'
                  }`}
                >
                  <div className={`font-semibold ${method === withdrawalMethod.id ? 'text-black' : 'text-white'}`}>
                    {withdrawalMethod.name}
                  </div>
                  <div className={`text-sm ${method === withdrawalMethod.id ? 'text-black' : 'text-slate-400'}`}>
                    {withdrawalMethod.desc}
                  </div>
                </button>
              ))}
            </div>

            {/* Payment Details */}
            {method === "upi" && (
              <div>
                <label className="block text-slate-300 text-sm mb-2">UPI ID</label>
                <input
                  type="text"
                  placeholder="yourname@paytm"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  className="luckylottery-input w-full h-12 text-white placeholder-slate-400 rounded-lg"
                />
              </div>
            )}

            {method === "bank" && (
              <div className="space-y-3">
                <div>
                  <label className="block text-slate-300 text-sm mb-2">Account Holder Name</label>
                  <input
                    type="text"
                    placeholder="Enter account holder name"
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                    className="luckylottery-input w-full h-12 text-white placeholder-slate-400 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 text-sm mb-2">Account Number</label>
                  <input
                    type="text"
                    placeholder="Enter account number"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    className="luckylottery-input w-full h-12 text-white placeholder-slate-400 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 text-sm mb-2">IFSC Code</label>
                  <input
                    type="text"
                    placeholder="Enter IFSC code"
                    value={ifscCode}
                    onChange={(e) => setIfscCode(e.target.value)}
                    className="luckylottery-input w-full h-12 text-white placeholder-slate-400 rounded-lg"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Withdraw Button */}
          <button
            onClick={handleWithdraw}
            disabled={!amount || parseFloat(amount) <= 0 || parseFloat(amount) > parseFloat(user?.balance || "0") || withdrawMutation.isPending}
            className="w-full luckylottery-button-primary h-16 rounded-xl font-bold text-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 hover:scale-[1.02]"
          >
            <div className="flex items-center justify-center gap-2">
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-8.293l-3-3a1 1 0 00-1.414 0l-3 3a1 1 0 001.414 1.414L9 9.414V13a1 1 0 102 0V9.414l1.293 1.293a1 1 0 001.414-1.414z" clipRule="evenodd" />
              </svg>
              {withdrawMutation.isPending ? "Processing..." : `Withdraw ₹${amount || "0"}`}
            </div>
          </button>

          {/* Recent Withdrawals */}
          {transactions && transactions.length > 0 && (
            <div className="luckylottery-card p-4">
              <div className="flex items-center gap-2 mb-4">
                <svg className="w-6 h-6 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                </svg>
                <h3 className="text-white font-bold text-lg">Recent Withdrawals</h3>
              </div>
              
              <div className="space-y-3">
                {transactions.filter(t => t.type === 'withdrawal').slice(0, 5).map((transaction, index) => (
                  <div key={index} className="bg-black/30 p-3 rounded-lg">
                    <div className="flex justify-between items-center">
                      <div>
                        <div className="text-white font-semibold">₹{transaction.amount}</div>
                        <div className="text-slate-400 text-sm">{transaction.method || 'Withdrawal'}</div>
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
          <div className="luckylottery-card p-4">
            <div className="text-center text-slate-400 text-sm">
              <p className="mb-2">🔒 Secure withdrawals with admin approval required</p>
              <p>Withdrawals require admin approval and may take 24-48 hours to process</p>
            </div>
          </div>
        </div>
        </div>
      </div>
    </PageWrapper>
  );
}