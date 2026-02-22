import { useState } from 'react';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabaseClient';
import { toast } from 'sonner';
import { Play, Clock, Vote, RefreshCw, AlertTriangle, CheckCircle2, XCircle, Timer, Loader2 } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';

interface FunctionResult {
  success: boolean;
  message?: string;
  error?: string;
  notificationsSent?: number;
  challengesFailed?: number;
  proofsApproved?: number;
  proofsRejected?: number;
  processedAt?: string;
}

interface VotingPost {
  id: string;
  voting_deadline: string;
  votes_up: number;
  votes_down: number;
  created_at: string;
  user: { full_name: string; username: string } | null;
  challenge: { title: string } | null;
}

interface VotingProposal {
  id: string;
  voting_ends_at: string;
  votes_up: number;
  votes_down: number;
  created_at: string;
  title: string;
  creator: { full_name: string; username: string } | null;
}

type VotingItem = {
  id: string;
  type: 'final_proof' | 'proposal';
  voting_deadline: string;
  votes_up: number;
  votes_down: number;
  created_at: string;
  display_name: string;
  display_title: string;
  table: 'posts' | 'challenges';
};

const TIME_OPTIONS = [
  { value: '1', label: '1 minute' },
  { value: '5', label: '5 minutes' },
  { value: '10', label: '10 minutes' },
  { value: '30', label: '30 minutes' },
  { value: '60', label: '1 hour' },
  { value: '120', label: '2 hours' },
  { value: '360', label: '6 hours' },
  { value: '720', label: '12 hours' },
  { value: '1440', label: '24 hours' },
];

const Admin = () => {
  const { profile, user } = useAuth();
  const queryClient = useQueryClient();
  const [isRunningDeadlines, setIsRunningDeadlines] = useState(false);
  const [isRunningVoting, setIsRunningVoting] = useState(false);
  const [deadlineResult, setDeadlineResult] = useState<FunctionResult | null>(null);
  const [votingResult, setVotingResult] = useState<FunctionResult | null>(null);
  const [selectedPostId, setSelectedPostId] = useState<string>('');
  const [selectedTime, setSelectedTime] = useState<string>('5');
  const [isUpdatingDeadline, setIsUpdatingDeadline] = useState(false);

  // Check if current user is admin via user_roles table (server-side validated)
  const { data: userRoles, isLoading: isLoadingRoles } = useQuery({
    queryKey: ['user-roles', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user?.id);
      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
  });

  const isAdmin = userRoles?.some(r => r.role === 'admin') ?? false;

  // Fetch some stats for context
  const { data: stats, refetch: refetchStats } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      const [threadsResult, progressResult, postsResult] = await Promise.all([
        supabase.from('threads').select('id, status, type').eq('type', 'commitment'),
        supabase.from('user_progress').select('id, status'),
        supabase.from('posts').select('id, post_type, post_status').eq('post_type', 'final_proof'),
      ]);

      const threads = threadsResult.data || [];
      const progress = progressResult.data || [];
      const proofs = postsResult.data || [];

      return {
        activeThreads: threads.filter(t => t.status === 'in_progress').length,
        votingThreads: threads.filter(t => t.status === 'voting').length,
        completedThreads: threads.filter(t => t.status === 'completed').length,
        failedThreads: threads.filter(t => t.status === 'failed').length,
        startedProgress: progress.filter(p => p.status === 'started').length,
        pendingReviewProgress: progress.filter(p => p.status === 'pending_review').length,
        pendingProofs: proofs.filter(p => p.post_status === 'pending_review').length,
        approvedProofs: proofs.filter(p => p.post_status === 'approved').length,
        rejectedProofs: proofs.filter(p => p.post_status === 'rejected').length,
      };
    },
    enabled: !!isAdmin,
  });

  // Fetch posts currently in voting (final proofs)
  const { data: votingPosts, refetch: refetchVotingPosts } = useQuery({
    queryKey: ['admin-voting-posts'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('posts')
        .select(`
          id,
          voting_deadline,
          votes_up,
          votes_down,
          created_at,
          user:profiles!posts_user_id_fkey(full_name, username),
          challenge:challenges!posts_challenge_id_fkey(title)
        `)
        .eq('post_type', 'final_proof')
        .eq('post_status', 'pending_review')
        .not('voting_deadline', 'is', null)
        .order('voting_deadline', { ascending: true });

      if (error) throw error;
      return (data || []) as unknown as VotingPost[];
    },
    enabled: !!isAdmin,
  });

  // Fetch challenge proposals currently in voting
  const { data: votingProposals, refetch: refetchVotingProposals } = useQuery({
    queryKey: ['admin-voting-proposals'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('challenges')
        .select(`
          id,
          voting_ends_at,
          votes_up,
          votes_down,
          created_at,
          title,
          creator:profiles!challenges_creator_id_fkey(full_name, username)
        `)
        .eq('status', 'pending')
        .order('voting_ends_at', { ascending: true });

      if (error) throw error;
      return (data || []) as unknown as VotingProposal[];
    },
    enabled: !!isAdmin,
  });

  // Combine both voting types into a single list
  const allVotingItems: VotingItem[] = [
    ...(votingPosts || []).map((post): VotingItem => ({
      id: post.id,
      type: 'final_proof',
      voting_deadline: post.voting_deadline,
      votes_up: post.votes_up,
      votes_down: post.votes_down,
      created_at: post.created_at,
      display_name: post.user?.full_name || 'Unknown',
      display_title: post.challenge?.title || 'Unknown Challenge',
      table: 'posts',
    })),
    ...(votingProposals || []).map((proposal): VotingItem => ({
      id: proposal.id,
      type: 'proposal',
      voting_deadline: proposal.voting_ends_at,
      votes_up: proposal.votes_up,
      votes_down: proposal.votes_down,
      created_at: proposal.created_at,
      display_name: proposal.creator?.full_name || 'Unknown',
      display_title: proposal.title,
      table: 'challenges',
    })),
  ].sort((a, b) => new Date(a.voting_deadline).getTime() - new Date(b.voting_deadline).getTime());

  const runDeadlineProcessing = async () => {
    setIsRunningDeadlines(true);
    setDeadlineResult(null);
    
    try {
      // supabase.functions.invoke automatically includes the user's auth token
      const { data, error } = await supabase.functions.invoke('process-deadlines');

      if (error) throw error;
      
      setDeadlineResult(data as FunctionResult);
      toast.success('Deadline processing completed!');
      refetchStats();
    } catch (error: any) {
      console.error('Error running deadline processing:', error);
      setDeadlineResult({ success: false, error: error.message });
      toast.error('Failed to run deadline processing');
    } finally {
      setIsRunningDeadlines(false);
    }
  };

  const runVotingProcessing = async () => {
    setIsRunningVoting(true);
    setVotingResult(null);
    
    try {
      // supabase.functions.invoke automatically includes the user's auth token
      const { data, error } = await supabase.functions.invoke('process-voting');

      if (error) throw error;
      
      setVotingResult(data as FunctionResult);
      toast.success('Voting processing completed!');
      refetchStats();
      refetchVotingPosts();
    } catch (error: any) {
      console.error('Error running voting processing:', error);
      setVotingResult({ success: false, error: error.message });
      toast.error('Failed to run voting processing');
    } finally {
      setIsRunningVoting(false);
    }
  };

  const updateVotingDeadline = async () => {
    if (!selectedPostId || !selectedTime) {
      toast.error('Please select an item and time');
      return;
    }

    setIsUpdatingDeadline(true);
    
    try {
      const newDeadline = new Date(Date.now() + parseInt(selectedTime) * 60 * 1000);
      
      // Find the selected item to determine which table to update
      const selectedItem = allVotingItems.find(item => item.id === selectedPostId);
      
      if (!selectedItem) {
        throw new Error('Selected item not found');
      }

      if (selectedItem.table === 'posts') {
        const { error } = await supabase
          .from('posts')
          .update({ voting_deadline: newDeadline.toISOString() })
          .eq('id', selectedPostId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('challenges')
          .update({ voting_ends_at: newDeadline.toISOString() })
          .eq('id', selectedPostId);
        if (error) throw error;
      }
      
      toast.success(`Voting deadline updated to ${selectedTime} minutes from now`);
      refetchVotingPosts();
      refetchVotingProposals();
      setSelectedPostId('');
      
      // If the new deadline is in the past or very soon (< 5 seconds), auto-trigger processing
      const timeUntilDeadline = newDeadline.getTime() - Date.now();
      if (timeUntilDeadline <= 5000) {
        toast.info('Deadline is immediate - triggering vote processing...');
        // Small delay to ensure DB update is committed
        setTimeout(async () => {
          try {
            const { error: processError } = await supabase.functions.invoke('process-voting');
            if (processError) throw processError;
            toast.success('Vote processing completed!');
            refetchStats();
            refetchVotingPosts();
            refetchVotingProposals();
          } catch (err: any) {
            console.error('Auto-processing failed:', err);
            toast.error('Vote processing failed - try manual trigger');
          }
        }, 1000);
      }
    } catch (error: any) {
      console.error('Error updating voting deadline:', error);
      toast.error('Failed to update voting deadline');
    } finally {
      setIsUpdatingDeadline(false);
    }
  };

  const getTimeRemaining = (deadline: string) => {
    const now = new Date();
    const deadlineDate = new Date(deadline);
    const diff = deadlineDate.getTime() - now.getTime();
    
    if (diff <= 0) return 'Expired';
    
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes % 60}m left`;
    }
    return `${minutes}m left`;
  };

  // Show loading state while checking roles
  if (isLoadingRoles) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
          <Loader2 className="h-16 w-16 text-muted-foreground mb-4 animate-spin" />
          <h1 className="text-2xl font-bold text-foreground mb-2">Checking Access...</h1>
          <p className="text-muted-foreground">Verifying your permissions.</p>
        </div>
      </Layout>
    );
  }

  if (!isAdmin) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
          <AlertTriangle className="h-16 w-16 text-destructive mb-4" />
          <h1 className="text-2xl font-bold text-foreground mb-2">Access Denied</h1>
          <p className="text-muted-foreground">You don't have permission to access this page.</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-4xl mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Admin Panel</h1>
            <p className="text-muted-foreground mt-1">Manual controls for testing and debugging</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => { refetchStats(); refetchVotingPosts(); refetchVotingProposals(); }}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh Stats
          </Button>
        </div>

        {/* Current Stats */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Current System State</CardTitle>
            <CardDescription>Overview of threads, progress, and proofs</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-3 bg-muted rounded-lg">
                <div className="text-2xl font-bold text-foreground">{stats?.activeThreads || 0}</div>
                <div className="text-sm text-muted-foreground">Active Threads</div>
              </div>
              <div className="p-3 bg-muted rounded-lg">
                <div className="text-2xl font-bold text-amber-500">{stats?.votingThreads || 0}</div>
                <div className="text-sm text-muted-foreground">Voting Threads</div>
              </div>
              <div className="p-3 bg-muted rounded-lg">
                <div className="text-2xl font-bold text-green-500">{stats?.completedThreads || 0}</div>
                <div className="text-sm text-muted-foreground">Completed</div>
              </div>
              <div className="p-3 bg-muted rounded-lg">
                <div className="text-2xl font-bold text-red-500">{stats?.failedThreads || 0}</div>
                <div className="text-sm text-muted-foreground">Failed</div>
              </div>
              <div className="p-3 bg-muted rounded-lg">
                <div className="text-2xl font-bold text-foreground">{stats?.startedProgress || 0}</div>
                <div className="text-sm text-muted-foreground">Started Progress</div>
              </div>
              <div className="p-3 bg-muted rounded-lg">
                <div className="text-2xl font-bold text-amber-500">{stats?.pendingReviewProgress || 0}</div>
                <div className="text-sm text-muted-foreground">Pending Review</div>
              </div>
              <div className="p-3 bg-muted rounded-lg">
                <div className="text-2xl font-bold text-amber-500">{stats?.pendingProofs || 0}</div>
                <div className="text-sm text-muted-foreground">Pending Proofs</div>
              </div>
              <div className="p-3 bg-muted rounded-lg">
                <div className="text-2xl font-bold text-green-500">{stats?.approvedProofs || 0}</div>
                <div className="text-sm text-muted-foreground">Approved Proofs</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Voting Deadline Override Tool */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Timer className="h-5 w-5" />
              Voting Deadline Override
            </CardTitle>
            <CardDescription>
              Manually change the voting deadline for challenge proposals or final proofs currently in voting. Useful for testing.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {allVotingItems.length > 0 ? (
              <>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Select Voting Item</label>
                  <Select value={selectedPostId} onValueChange={setSelectedPostId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select an item in voting..." />
                    </SelectTrigger>
                    <SelectContent>
                      {allVotingItems.map((item) => (
                        <SelectItem key={item.id} value={item.id}>
                          <div className="flex flex-col items-start">
                            <span className="font-medium">
                              [{item.type === 'proposal' ? '📋 Proposal' : '✅ Final Proof'}] {item.display_name} - {item.display_title}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {getTimeRemaining(item.voting_deadline)} | ↑{item.votes_up} ↓{item.votes_down}
                            </span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Set Time Remaining</label>
                  <Select value={selectedTime} onValueChange={setSelectedTime}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select time..." />
                    </SelectTrigger>
                    <SelectContent>
                      {TIME_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Button 
                  onClick={updateVotingDeadline} 
                  disabled={isUpdatingDeadline || !selectedPostId}
                  className="w-full"
                  variant="secondary"
                >
                  {isUpdatingDeadline ? (
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Timer className="h-4 w-4 mr-2" />
                  )}
                  {isUpdatingDeadline ? 'Updating...' : 'Update Voting Deadline'}
                </Button>

                {/* List of all current voting items */}
                <div className="mt-4 space-y-2">
                  <h4 className="text-sm font-medium text-foreground">Current Voting Items:</h4>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {allVotingItems.map((item) => (
                      <div key={item.id} className="p-3 bg-muted rounded-lg text-sm">
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className={`text-xs px-2 py-0.5 rounded ${item.type === 'proposal' ? 'bg-blue-500/20 text-blue-400' : 'bg-green-500/20 text-green-400'}`}>
                                {item.type === 'proposal' ? 'Proposal' : 'Final Proof'}
                              </span>
                            </div>
                            <p className="font-medium text-foreground mt-1">
                              {item.display_name}
                            </p>
                            <p className="text-muted-foreground text-xs">
                              {item.display_title}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className={`font-medium ${getTimeRemaining(item.voting_deadline) === 'Expired' ? 'text-destructive' : 'text-amber-500'}`}>
                              {getTimeRemaining(item.voting_deadline)}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              ↑{item.votes_up} ↓{item.votes_down}
                            </p>
                          </div>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          Ends: {format(new Date(item.voting_deadline), 'MMM d, yyyy HH:mm')}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Vote className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No items currently in voting</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Manual Triggers */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Deadline Processing */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Deadline Processing
              </CardTitle>
              <CardDescription>
                Sends reminder notifications (24h, 12h, 6h, 2h) and auto-fails expired challenges
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button 
                onClick={runDeadlineProcessing} 
                disabled={isRunningDeadlines}
                className="w-full"
              >
                {isRunningDeadlines ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Play className="h-4 w-4 mr-2" />
                )}
                {isRunningDeadlines ? 'Running...' : 'Run Deadline Processing'}
              </Button>

              {deadlineResult && (
                <div className={`p-4 rounded-lg ${deadlineResult.success ? 'bg-green-500/10 border border-green-500/20' : 'bg-red-500/10 border border-red-500/20'}`}>
                  <div className="flex items-center gap-2 mb-2">
                    {deadlineResult.success ? (
                      <CheckCircle2 className="h-5 w-5 text-green-500" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-500" />
                    )}
                    <span className="font-medium">{deadlineResult.success ? 'Success' : 'Failed'}</span>
                  </div>
                  {deadlineResult.error ? (
                    <p className="text-sm text-red-400">{deadlineResult.error}</p>
                  ) : (
                    <div className="text-sm text-muted-foreground space-y-1">
                      <p>Notifications sent: <strong>{deadlineResult.notificationsSent || 0}</strong></p>
                      <p>Challenges failed: <strong>{deadlineResult.challengesFailed || 0}</strong></p>
                      {deadlineResult.processedAt && (
                        <p className="text-xs">Processed at: {new Date(deadlineResult.processedAt).toLocaleString()}</p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Voting Processing */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Vote className="h-5 w-5" />
                Voting Processing
              </CardTitle>
              <CardDescription>
                Processes challenge proposals and final proof voting results
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button 
                onClick={runVotingProcessing} 
                disabled={isRunningVoting}
                className="w-full"
              >
                {isRunningVoting ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Play className="h-4 w-4 mr-2" />
                )}
                {isRunningVoting ? 'Running...' : 'Run Voting Processing'}
              </Button>

              {votingResult && (
                <div className={`p-4 rounded-lg ${votingResult.success ? 'bg-green-500/10 border border-green-500/20' : 'bg-red-500/10 border border-red-500/20'}`}>
                  <div className="flex items-center gap-2 mb-2">
                    {votingResult.success ? (
                      <CheckCircle2 className="h-5 w-5 text-green-500" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-500" />
                    )}
                    <span className="font-medium">{votingResult.success ? 'Success' : 'Failed'}</span>
                  </div>
                  {votingResult.error ? (
                    <p className="text-sm text-red-400">{votingResult.error}</p>
                  ) : (
                    <div className="text-sm text-muted-foreground space-y-1">
                      <p>Proofs approved: <strong className="text-green-500">{votingResult.proofsApproved || 0}</strong></p>
                      <p>Proofs rejected: <strong className="text-red-500">{votingResult.proofsRejected || 0}</strong></p>
                      {votingResult.processedAt && (
                        <p className="text-xs">Processed at: {new Date(votingResult.processedAt).toLocaleString()}</p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Instructions */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">How It Works</CardTitle>
          </CardHeader>
          <CardContent className="prose prose-sm dark:prose-invert max-w-none">
            <ul className="text-muted-foreground space-y-2">
              <li><strong>Voting Deadline Override:</strong> Select any post in voting and change its deadline to expire sooner for testing.</li>
              <li><strong>Deadline Processing:</strong> Checks all active commitment threads and sends reminder notifications at 24h, 12h, 6h, and 2h before deadline. If deadline has passed without a final proof, marks the challenge as failed.</li>
              <li><strong>Voting Processing:</strong> Processes all final proofs where the 24h voting period has ended. Approves or rejects based on vote count, updates karma, and posts system notifications.</li>
              <li><strong>Automatic Cron:</strong> Both functions run automatically every 5 minutes via cron jobs.</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default Admin;
