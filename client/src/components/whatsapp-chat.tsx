import { MessageCircle } from "lucide-react";

interface WhatsAppChatProps {
  phoneNumber?: string;
  message?: string;
}

export function WhatsAppChat({ 
  phoneNumber = "1234567890", 
  message = "Hello! I need help with LuckyLottery365" 
}: WhatsAppChatProps) {
  const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;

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