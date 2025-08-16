import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import { WhatsAppChat } from "@/components/whatsapp-chat";
import { AdminGuard } from "@/components/admin-guard";
import Login from "@/pages/login";
import NewHome from "@/pages/new-home";
import Admin from "@/pages/admin";
import Profile from "@/pages/profile";
import Deposit from "@/pages/deposit";
import Withdraw from "@/pages/withdraw";
import Settings from "@/pages/settings";
import NotFound from "@/pages/not-found";
import ForgotPassword from "@/pages/forgot-password";
import ResetPassword from "@/pages/reset-password";
import Referrals from "@/pages/referrals";
import BetHistory from "@/pages/bet-history";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen luckylottery-bg flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  return (
    <Switch>
      {!isAuthenticated ? (
        <>
          <Route path="/" component={Login} />
          <Route path="/forgot-password" component={ForgotPassword} />
          <Route path="/reset-password" component={ResetPassword} />
        </>
      ) : (
        <>
          <Route path="/" component={NewHome} />
          <Route path="/profile" component={Profile} />
          <Route path="/deposit" component={Deposit} />
          <Route path="/withdraw" component={Withdraw} />
          <Route path="/referrals" component={Referrals} />
          <Route path="/bet-history" component={BetHistory} />
          <Route path="/settings" component={Settings} />
        </>
      )}
      <Route path="/admin">
        <AdminGuard>
          <Admin />
        </AdminGuard>
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
        <WhatsAppChat />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
