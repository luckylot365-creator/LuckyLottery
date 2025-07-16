import { useQuery } from "@tanstack/react-query";

export function useAuth() {
  const { data: user, isLoading } = useQuery({
    queryKey: ["/api/auth/user"],
    retry: false,
    refetchInterval: 30000, // Refetch every 30 seconds to keep balance updated
    refetchIntervalInBackground: true,
  });

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
  };
}
