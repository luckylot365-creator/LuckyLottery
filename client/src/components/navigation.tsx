import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

export default function Navigation() {
  const { user } = useAuth();

  return (
    <nav className="bg-casino-dark border-b border-casino-gold/30 px-4 lg:px-6 py-3 lg:py-4">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <div className="flex items-center space-x-2 lg:space-x-4">
          <Link href="/" className="flex items-center space-x-2">
            <i className="fas fa-crown text-casino-gold text-xl lg:text-2xl"></i>
            <h1 className="text-lg lg:text-2xl font-playfair font-bold text-casino-gold">Royal Casino</h1>
          </Link>
          <span className="text-xs lg:text-sm text-gray-400 hidden md:block">Satta Matka Premium</span>
        </div>
        
        <div className="flex items-center space-x-2 lg:space-x-6">
          {/* User Balance - Mobile Responsive */}
          <div className="casino-card px-2 py-1 lg:px-4 lg:py-2 rounded-lg">
            <div className="flex items-center space-x-1 lg:space-x-2">
              <i className="fas fa-coins text-casino-gold text-sm lg:text-base"></i>
              <span className="text-xs lg:text-sm text-gray-300 hidden sm:inline">Balance:</span>
              <span className="font-semibold text-casino-gold text-xs lg:text-sm">
                ₹{user?.balance ? parseFloat(user.balance).toLocaleString() : "0"}
              </span>
            </div>
          </div>
          
          {/* User Menu - Mobile Responsive */}
          <div className="flex items-center space-x-1 lg:space-x-3">
            {user?.profileImageUrl ? (
              <img 
                src={user.profileImageUrl} 
                alt="User Avatar" 
                className="w-6 h-6 lg:w-8 lg:h-8 rounded-full object-cover"
              />
            ) : (
              <div className="w-6 h-6 lg:w-8 lg:h-8 rounded-full bg-casino-gold/20 flex items-center justify-center">
                <i className="fas fa-user text-casino-gold text-xs lg:text-sm"></i>
              </div>
            )}
            <span className="text-xs lg:text-sm font-medium hidden sm:inline">
              {user?.firstName || user?.email || "Player"}
            </span>
            
            {/* Admin Button */}
            {user?.isAdmin && (
              <Link href="/admin">
                <Button variant="outline" size="sm" className="border-casino-gold/30 text-casino-gold hover:bg-casino-gold/10">
                  <i className="fas fa-cog mr-1"></i>
                  Admin
                </Button>
              </Link>
            )}
            
            {/* Logout Button */}
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => window.location.href = '/api/logout'}
              className="border-casino-gold/30 text-casino-gold hover:bg-casino-gold/10"
            >
              <i className="fas fa-sign-out-alt mr-1"></i>
              Logout
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
}
