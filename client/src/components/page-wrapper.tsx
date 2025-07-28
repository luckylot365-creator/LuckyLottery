import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useState } from "react";
import LoadingScreen from "./loading-screen";

interface PageWrapperProps {
  children: React.ReactNode;
  requireAuth?: boolean;
}

export default function PageWrapper({ children, requireAuth = true }: PageWrapperProps) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();
  const [showContent, setShowContent] = useState(false);

  useEffect(() => {
    if (!isLoading) {
      // Small delay to prevent flash of content
      setTimeout(() => setShowContent(true), 100);
    }
  }, [isLoading]);

  if (isLoading || (requireAuth && !isAuthenticated) || !showContent) {
    return <LoadingScreen />;
  }

  return <>{children}</>;
}