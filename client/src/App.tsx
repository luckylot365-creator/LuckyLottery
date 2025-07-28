import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import ModernLanding from "@/pages/modern-landing";
import NewHome from "@/pages/new-home";
import Admin from "@/pages/admin";
import Profile from "@/pages/profile";
import Deposit from "@/pages/deposit";
import Withdraw from "@/pages/withdraw";
import Settings from "@/pages/settings";
import UserRegistration from "@/pages/user-registration";
import NotFound from "@/pages/not-found";

function Router() {
  const { user, isAuthenticated, isLoading } = useAuth();

  return (
    <Switch>
      <>
        {isLoading || !isAuthenticated ? (
          <Route path="/" component={ModernLanding} />
        ) : (
          <>
            {/* Check if user needs to complete registration */}
            {user && !(user as any).isProfileComplete ? (
              <Route path="/" component={UserRegistration} />
            ) : (
              <>
                <Route path="/" component={NewHome} />
                <Route path="/profile" component={Profile} />
                <Route path="/deposit" component={Deposit} />
                <Route path="/withdraw" component={Withdraw} />
                <Route path="/settings" component={Settings} />
              </>
            )}
          </>
        )}
        <Route path="/admin" component={Admin} />
        <Route path="/complete-registration" component={UserRegistration} />
      </>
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
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
