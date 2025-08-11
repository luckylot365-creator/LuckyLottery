import { useQuery } from "@tanstack/react-query";
import type { User } from "@shared/schema";

export function useAuth() {
  const { data: user, isLoading, refetch } = useQuery<User>({
    queryKey: ["/api/auth/user"],
    retry: false,
    refetchInterval: false, // Disable automatic refetch to prevent redirect loops
    refetchIntervalInBackground: false,
    staleTime: 0, // Always fetch fresh data
  });

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
    refreshUser: refetch, // Allow manual refresh of user data
  };
}
