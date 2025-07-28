import { useQuery } from "@tanstack/react-query";

export function useAuth() {
  const { data: user, isLoading } = useQuery({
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
