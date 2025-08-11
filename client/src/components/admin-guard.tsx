import { useAuth } from "@/hooks/useAuth";
import NotFound from "@/pages/not-found";

interface AdminGuardProps {
  children: React.ReactNode;
}

export function AdminGuard({ children }: AdminGuardProps) {
  const { user, isLoading } = useAuth();

  // Show loading while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-yellow-400 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  // Show 404 for non-admin users (hide admin panel existence)
  if (!user?.isAdmin) {
    return <NotFound />;
  }

  // Show admin panel for admin users
  return <>{children}</>;
}