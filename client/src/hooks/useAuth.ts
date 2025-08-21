import { useQuery } from "@tanstack/react-query";
import type { User } from "@shared/schema";

export function useAuth() {
  const { data: user, isLoading, refetch, error } = useQuery<User>({
    queryKey: ["/api/auth/user"],
    retry: false,
    refetchInterval: false,
    refetchIntervalInBackground: false,
    refetchOnMount: "always",
    staleTime: 10000, // Cache for 10 seconds to prevent excessive requests
  });

  return {
    user,
    isLoading,
    isAuthenticated: !!user && !error,
    refreshUser: refetch,
  };
}
