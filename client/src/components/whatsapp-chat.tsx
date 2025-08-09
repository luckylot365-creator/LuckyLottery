import { MessageCircle } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

interface WhatsAppChatProps {
  message?: string;
}

export function WhatsAppChat({ 
  message = "Hello! I need help with LuckyLottery365" 
}: WhatsAppChatProps) {
  // Fetch WhatsApp number from admin settings
  const { data: whatsappData } = useQuery({
    queryKey: ["/api/admin/whatsapp"],
    retry: false, // Don't retry if fails (not critical functionality)
    refetchOnWindowFocus: false, // Don't refetch too often
  });

  const phoneNumber = whatsappData?.phoneNumber || "1234567890"; // Fallback to placeholder
  const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;

  // Don't show if no phone number is configured
  if (!whatsappData?.phoneNumber) {
    return null;
  }

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center w-14 h-14 bg-green-500 hover:bg-green-600 text-white rounded-full shadow-lg transition-all duration-300 hover:scale-110 hover:shadow-xl"
        title="Chat with us on WhatsApp"
      >
        <MessageCircle className="w-7 h-7" />
      </a>
    </div>
  );
}