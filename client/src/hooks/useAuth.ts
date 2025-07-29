import { useQuery } from "@tanstack/react-query";
import type { User } from "@shared/schema";

export function useAuth() {
  const { data: user, isLoading } = useQuery<User>({
    queryKey: ["/api/auth/user"],
    retry: false,
    refetchInterval: false, // Disable automatic refetch to prevent redirect loops
    refetchIntervalInBackground: false,
  });

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
  };
}
