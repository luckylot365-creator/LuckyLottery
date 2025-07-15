export default function LoadingScreen() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center">
      <div className="text-center">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-yellow-400/20 border-t-yellow-400 rounded-full animate-spin mx-auto mb-4"></div>
          <div className="absolute inset-0 w-16 h-16 border-2 border-yellow-400/10 rounded-full animate-pulse mx-auto"></div>
        </div>
        <div className="gold-text font-bold text-lg">Loading...</div>
      </div>
    </div>
  );
}