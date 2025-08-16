import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Search, Calendar, DollarSign, Hash, Filter, CalendarIcon } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { useAuth } from '@/hooks/useAuth';
import { Link } from 'wouter';
import { ArrowLeft } from 'lucide-react';
import { format } from 'date-fns';

interface Bet {
  id: number;
  betNumber: string;
  betType: string;
  betRegion: string;
  betTimeSlot?: string;
  amount: string;
  potentialWin: string;
  isWinner: boolean | null;
  actualWin: string;
  createdAt: string;
  drawDate: string;
  drawCompleted: boolean;
}

export default function BetHistory() {
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [searchBy, setSearchBy] = useState<'betId' | 'date' | 'amount'>('betId');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'won' | 'lost' | 'refunded'>('all');
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);

  const { data: bets, isLoading } = useQuery({
    queryKey: ['/api/bets'],
    enabled: !!user,
  });

  // Fetch draw data to get winning numbers
  const { data: draws } = useQuery({
    queryKey: ['/api/draws/by-date'],
    enabled: !!user,
  });

  const filteredBets = (bets || []).filter((bet: Bet) => {
    // Status filter
    if (statusFilter === 'pending') {
      // Show only truly pending bets (not refunded)
      const betAmount = parseFloat(bet.amount);
      const actualWin = parseFloat(bet.actualWin);
      return bet.isWinner === null && actualWin !== betAmount;
    }
    if (statusFilter === 'refunded') {
      // Show only refunded bets (is_winner null but actual_win equals amount)
      const betAmount = parseFloat(bet.amount);
      const actualWin = parseFloat(bet.actualWin);
      return bet.isWinner === null && actualWin === betAmount;
    }
    if (statusFilter === 'won' && bet.isWinner !== true) return false;
    if (statusFilter === 'lost' && bet.isWinner !== false) return false;

    // Search filter
    if (!searchTerm && !selectedDate) return true;
    
    switch (searchBy) {
      case 'betId':
        return bet.id.toString().includes(searchTerm);
      case 'date':
        if (selectedDate) {
          const selectedDateStr = format(selectedDate, 'yyyy-MM-dd');
          return bet.drawDate === selectedDateStr || 
                 format(new Date(bet.createdAt), 'yyyy-MM-dd') === selectedDateStr;
        }
        return new Date(bet.createdAt).toLocaleDateString().includes(searchTerm) ||
               bet.drawDate.includes(searchTerm);
      case 'amount':
        return bet.amount.includes(searchTerm) || bet.actualWin.includes(searchTerm);
      default:
        return true;
    }
  }) || [];

  // Helper function to get winning number for a bet
  const getWinningNumber = (bet: Bet) => {
    if (!draws) return '-';
    
    // Find the draw by date (matching the bet's draw date)
    const draw = draws.find((d: any) => d.drawDate === bet.drawDate);
    if (!draw) return '-';
    
    // Get the winning number based on region and time slot
    if (bet.betRegion.toLowerCase() === 'kerala') {
      return draw.keralaNumber || '-';
    } else if (bet.betRegion.toLowerCase() === 'nagaland') {
      switch (bet.betTimeSlot) {
        case '13:00':
          return draw.nagaland1PM || '-';
        case '18:00':
          return draw.nagaland6PM || '-';
        case '20:00':
          return draw.nagaland8PM || '-';
        default:
          return '-';
      }
    }
    
    return '-';
  };

  const getBetStatus = (bet: Bet) => {
    // Check if bet was refunded (is_winner is null but actual_win equals original amount)
    if (bet.isWinner === null) {
      const betAmount = parseFloat(bet.amount);
      const actualWin = parseFloat(bet.actualWin);
      if (actualWin === betAmount) {
        return { text: 'Refunded', color: 'bg-blue-500' };
      }
      return { text: 'Pending', color: 'bg-yellow-500' };
    }
    if (bet.isWinner === true) return { text: 'Won', color: 'bg-green-500' };
    return { text: 'Lost', color: 'bg-red-500' };
  };

  const getBetTypeDisplay = (betType: string) => {
    switch (betType) {
      case 'exact': return 'Exact Match (600x)';
      case 'box': return 'Box Match (100x)';
      case 'oc': return 'OC Sequence (100x)';
      case 'lastDigit': return 'Last Digit (8x)';
      default: return betType;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-violet-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading your bet history...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen luckylottery-bg">
      <div className="w-full max-w-6xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="luckylottery-card p-6 mb-6 animate-slide-up">
          <div className="flex items-center gap-4">
            <Link href="/">
              <button className="luckylottery-button-secondary px-4 py-2 rounded-xl text-white hover:scale-105 transition-transform">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Home
              </button>
            </Link>
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 casino-chip rounded-xl flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zm0 4a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1V8zm8 0a1 1 0 011-1h4a1 1 0 011 1v2a1 1 0 01-1 1h-4a1 1 0 01-1-1V8zm0 4a1 1 0 011-1h4a1 1 0 011 1v2a1 1 0 01-1 1h-4a1 1 0 01-1-1v-2z" clipRule="evenodd" />
                </svg>
              </div>
              <div>
                <h1 className="text-3xl font-bold text-white">My Bet History</h1>
                <p className="text-yellow-400">LuckyLottery365 - Track Your Wins</p>
              </div>
            </div>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="luckylottery-card p-6 mb-6 animate-slide-up">
          <h3 className="text-xl font-bold text-white mb-2 flex items-center">
            <Search className="w-5 h-5 mr-2 text-yellow-400" />
            Search & Filter
          </h3>
          <p className="text-yellow-400 text-sm mb-4">Find specific bets by ID, date, or amount</p>
          <div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {/* Search By */}
              <div>
                <label className="text-yellow-400 text-sm font-medium mb-2 block">Search By</label>
                <Select value={searchBy} onValueChange={(value: 'betId' | 'date' | 'amount') => setSearchBy(value)}>
                  <SelectTrigger className="luckylottery-glass border border-yellow-500/30 text-white h-[50px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-800 border-yellow-500/30 text-white">
                    <SelectItem value="betId" className="text-white hover:bg-gray-700 focus:bg-gray-700">
                      <div className="flex items-center gap-2">
                        <Hash className="w-4 h-4" />
                        Bet ID
                      </div>
                    </SelectItem>
                    <SelectItem value="date" className="text-white hover:bg-gray-700 focus:bg-gray-700">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        Date
                      </div>
                    </SelectItem>
                    <SelectItem value="amount" className="text-white hover:bg-gray-700 focus:bg-gray-700">
                      <div className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4" />
                        Amount
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Search Input */}
              <div>
                <label className="text-yellow-400 text-sm font-medium mb-2 block">Search Term</label>
                {searchBy === 'date' ? (
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal bg-black/30 border border-yellow-500/30 text-white hover:bg-black/40 hover:border-yellow-500 px-4 py-3 h-[50px] rounded-xl"
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {selectedDate ? format(selectedDate, "MMM dd, yyyy") : "Pick a date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0 bg-gray-800 border-yellow-500/30" align="start">
                      <CalendarComponent
                        mode="single"
                        selected={selectedDate}
                        onSelect={setSelectedDate}
                        disabled={(date) => date > new Date() || date < new Date("2024-01-01")}
                        initialFocus
                        className="bg-gray-800 text-white"
                      />
                    </PopoverContent>
                  </Popover>
                ) : (
                  <input
                    type="text"
                    placeholder={`Enter ${searchBy === 'betId' ? 'bet ID' : 'amount'}`}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full px-4 py-3 h-[50px] bg-black/30 border border-yellow-500/30 rounded-xl text-white placeholder:text-gray-400 focus:border-yellow-500 focus:outline-none transition-colors"
                  />
                )}
              </div>

              {/* Status Filter */}
              <div>
                <label className="text-yellow-400 text-sm font-medium mb-2 block">Status</label>
                <Select value={statusFilter} onValueChange={(value: 'all' | 'pending' | 'won' | 'lost' | 'refunded') => setStatusFilter(value)}>
                  <SelectTrigger className="luckylottery-glass border border-yellow-500/30 text-white h-[50px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-800 border-yellow-500/30 text-white">
                    <SelectItem value="all" className="text-white hover:bg-gray-700 focus:bg-gray-700">All Bets</SelectItem>
                    <SelectItem value="pending" className="text-white hover:bg-gray-700 focus:bg-gray-700">Pending</SelectItem>
                    <SelectItem value="won" className="text-white hover:bg-gray-700 focus:bg-gray-700">Won</SelectItem>
                    <SelectItem value="lost" className="text-white hover:bg-gray-700 focus:bg-gray-700">Lost</SelectItem>
                    <SelectItem value="refunded" className="text-white hover:bg-gray-700 focus:bg-gray-700">Refunded</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Clear Filters */}
              <div className="flex items-end">
                <button
                  onClick={() => {
                    setSearchTerm('');
                    setSelectedDate(undefined);
                    setStatusFilter('all');
                    setSearchBy('betId');
                  }}
                  className="luckylottery-button-secondary w-full px-4 py-3 h-[50px] rounded-xl text-white hover:scale-105 transition-transform flex items-center justify-center"
                >
                  <Filter className="w-4 h-4 mr-2" />
                  Clear
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Statistics Summary */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
          <div className="luckylottery-card p-4 text-center">
            <div className="text-2xl font-bold text-white">{(bets || []).length}</div>
            <div className="text-yellow-400 text-sm">Total Bets</div>
          </div>
          <div className="luckylottery-card p-4 text-center">
            <div className="text-2xl font-bold text-white">
              ₹{(bets || []).reduce((sum, bet) => sum + parseFloat(bet.amount), 0).toLocaleString()}
            </div>
            <div className="text-yellow-400 text-sm">Total Amount</div>
          </div>
          <div className="luckylottery-card p-4 text-center">
            <div className="text-2xl font-bold text-green-400">
              {(bets || []).filter(bet => bet.isWinner === true).length}
            </div>
            <div className="text-yellow-400 text-sm">Wins</div>
          </div>
          <div className="luckylottery-card p-4 text-center">
            <div className="text-2xl font-bold text-red-400">
              {(bets || []).filter(bet => bet.isWinner === false).length}
            </div>
            <div className="text-yellow-400 text-sm">Losses</div>
          </div>
          <div className="luckylottery-card p-4 text-center">
            <div className="text-2xl font-bold text-yellow-400">
              {(bets || []).filter(bet => bet.isWinner === null).length}
            </div>
            <div className="text-yellow-400 text-sm">Pending</div>
          </div>
        </div>

        {/* Results Summary */}
        <div className="mb-6">
          <p className="text-yellow-400">
            Showing {filteredBets.length} of {(bets || []).length} bets
          </p>
        </div>

        {/* Bets Table */}
        <div className="luckylottery-card p-0 animate-slide-up">
          <div className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-yellow-500/30">
                    <TableHead className="text-yellow-400 font-semibold">Bet ID</TableHead>
                    <TableHead className="text-yellow-400 font-semibold">Date</TableHead>
                    <TableHead className="text-yellow-400 font-semibold">Draw Date</TableHead>
                    <TableHead className="text-yellow-400 font-semibold">Region</TableHead>
                    <TableHead className="text-yellow-400 font-semibold">My Number</TableHead>
                    <TableHead className="text-yellow-400 font-semibold">Winning Number</TableHead>
                    <TableHead className="text-yellow-400 font-semibold">Bet Type</TableHead>
                    <TableHead className="text-yellow-400 font-semibold">Amount</TableHead>
                    <TableHead className="text-yellow-400 font-semibold">Win Amount</TableHead>
                    <TableHead className="text-yellow-400 font-semibold">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredBets.map((bet: Bet) => {
                    const status = getBetStatus(bet);
                    const winningNumber = getWinningNumber(bet);
                    
                    return (
                      <TableRow key={bet.id} className="border-white/20 hover:bg-white/5">
                        <TableCell className="text-white font-mono">#{bet.id}</TableCell>
                        <TableCell className="text-gray-300">
                          {new Date(bet.createdAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="text-gray-300">
                          {new Date(bet.drawDate).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <Badge className="bg-blue-600 text-white">
                            {bet.betRegion.charAt(0).toUpperCase() + bet.betRegion.slice(1)}
                            {bet.betTimeSlot && ` ${bet.betTimeSlot}`}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-white font-mono text-lg font-bold">
                          {bet.betNumber}
                        </TableCell>
                        <TableCell className="text-white font-mono text-lg font-bold">
                          {winningNumber || '-'}
                        </TableCell>
                        <TableCell className="text-gray-300 text-sm">
                          {getBetTypeDisplay(bet.betType)}
                        </TableCell>
                        <TableCell className="text-white font-semibold">
                          ₹{bet.amount}
                        </TableCell>
                        <TableCell className="text-white font-semibold">
                          {parseFloat(bet.actualWin) > 0 ? `₹${bet.actualWin}` : '-'}
                        </TableCell>
                        <TableCell>
                          <Badge className={`${status.color} text-white`}>
                            {status.text}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {filteredBets.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={10} className="text-center py-8">
                        <div className="text-gray-400">
                          {searchTerm || statusFilter !== 'all' ? 
                            'No bets found matching your search criteria' : 
                            'No betting history found'
                          }
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}