import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Search, Calendar, DollarSign, Hash, Filter } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/hooks/useAuth';
import { Link } from 'wouter';
import { ArrowLeft } from 'lucide-react';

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
  draw: {
    drawDate: string;
    keralaNumber?: string;
    nagaland1PM?: string;
    nagaland6PM?: string;
    nagaland8PM?: string;
  };
}

export default function BetHistory() {
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [searchBy, setSearchBy] = useState<'betId' | 'date' | 'amount'>('betId');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'won' | 'lost'>('all');

  const { data: bets, isLoading } = useQuery({
    queryKey: ['/api/bets'],
    enabled: !!user,
  });

  const filteredBets = (bets || []).filter((bet: Bet) => {
    // Status filter
    if (statusFilter === 'pending' && bet.isWinner !== null) return false;
    if (statusFilter === 'won' && bet.isWinner !== true) return false;
    if (statusFilter === 'lost' && bet.isWinner !== false) return false;

    // Search filter
    if (!searchTerm) return true;
    
    switch (searchBy) {
      case 'betId':
        return bet.id.toString().includes(searchTerm);
      case 'date':
        return new Date(bet.createdAt).toLocaleDateString().includes(searchTerm) ||
               (bet.draw?.drawDate && bet.draw.drawDate.includes(searchTerm));
      case 'amount':
        return bet.amount.includes(searchTerm) || bet.actualWin.includes(searchTerm);
      default:
        return true;
    }
  }) || [];

  const getWinningNumber = (bet: Bet) => {
    if (!bet.draw) return null;
    
    if (bet.betRegion === 'kerala') {
      return bet.draw.keralaNumber;
    } else if (bet.betRegion === 'nagaland') {
      if (bet.betTimeSlot === '13:00') return bet.draw.nagaland1PM;
      if (bet.betTimeSlot === '18:00') return bet.draw.nagaland6PM;
      if (bet.betTimeSlot === '20:00') return bet.draw.nagaland8PM;
    }
    return null;
  };

  const getBetStatus = (bet: Bet) => {
    if (bet.isWinner === null) return { text: 'Pending', color: 'bg-yellow-500' };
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
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-violet-900">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Link href="/home">
            <Button variant="outline" size="sm" className="bg-white/10 border-white/20 text-white hover:bg-white/20">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Home
            </Button>
          </Link>
          <div>
            <h1 className="text-4xl font-bold text-white mb-2">My Bet History</h1>
            <p className="text-gray-300">View and search all your betting activity</p>
          </div>
        </div>

        {/* Search and Filters */}
        <Card className="bg-white/10 border-white/20 backdrop-blur-sm mb-8">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Search className="w-5 h-5" />
              Search & Filter
            </CardTitle>
            <CardDescription className="text-gray-300">
              Find specific bets by ID, date, or amount
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {/* Search By */}
              <div>
                <label className="text-white text-sm font-medium mb-2 block">Search By</label>
                <Select value={searchBy} onValueChange={(value: 'betId' | 'date' | 'amount') => setSearchBy(value)}>
                  <SelectTrigger className="bg-white/10 border-white/20 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="betId">
                      <div className="flex items-center gap-2">
                        <Hash className="w-4 h-4" />
                        Bet ID
                      </div>
                    </SelectItem>
                    <SelectItem value="date">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        Date
                      </div>
                    </SelectItem>
                    <SelectItem value="amount">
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
                <label className="text-white text-sm font-medium mb-2 block">Search Term</label>
                <Input
                  placeholder={`Enter ${searchBy === 'betId' ? 'bet ID' : searchBy === 'date' ? 'date (MM/DD/YYYY)' : 'amount'}`}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="bg-white/10 border-white/20 text-white placeholder-gray-400"
                />
              </div>

              {/* Status Filter */}
              <div>
                <label className="text-white text-sm font-medium mb-2 block">Status</label>
                <Select value={statusFilter} onValueChange={(value: 'all' | 'pending' | 'won' | 'lost') => setStatusFilter(value)}>
                  <SelectTrigger className="bg-white/10 border-white/20 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Bets</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="won">Won</SelectItem>
                    <SelectItem value="lost">Lost</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Clear Filters */}
              <div className="flex items-end">
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearchTerm('');
                    setStatusFilter('all');
                    setSearchBy('betId');
                  }}
                  className="bg-white/10 border-white/20 text-white hover:bg-white/20 w-full"
                >
                  <Filter className="w-4 h-4 mr-2" />
                  Clear
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Results Summary */}
        <div className="mb-6">
          <p className="text-gray-300">
            Showing {filteredBets.length} of {(bets || []).length} bets
          </p>
        </div>

        {/* Bets Table */}
        <Card className="bg-white/10 border-white/20 backdrop-blur-sm">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-white/20">
                    <TableHead className="text-gray-300">Bet ID</TableHead>
                    <TableHead className="text-gray-300">Date</TableHead>
                    <TableHead className="text-gray-300">Draw Date</TableHead>
                    <TableHead className="text-gray-300">Region</TableHead>
                    <TableHead className="text-gray-300">My Number</TableHead>
                    <TableHead className="text-gray-300">Winning Number</TableHead>
                    <TableHead className="text-gray-300">Bet Type</TableHead>
                    <TableHead className="text-gray-300">Amount</TableHead>
                    <TableHead className="text-gray-300">Win Amount</TableHead>
                    <TableHead className="text-gray-300">Status</TableHead>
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
                          {bet.draw?.drawDate ? new Date(bet.draw.drawDate).toLocaleDateString() : '-'}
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
          </CardContent>
        </Card>
      </div>
    </div>
  );
}