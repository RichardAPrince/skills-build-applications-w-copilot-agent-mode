import { CapabilityCard } from './CapabilityCard.js';
import { useApiData } from '../hooks/useApiData.js';

type LeaderboardEntry = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const { data, error, loading } = useApiData<{ leaderboard: LeaderboardEntry[] }>('/api/leaderboard');
  const leaderboard = data?.leaderboard ?? [];
  return (
    <CapabilityCard
      title="Leaderboard"
      description="Compare team point totals."
      loading={loading}
      error={error}
      emptyText="No leaderboard rankings found."
      empty={leaderboard.length === 0}
    >
      <ol>
        {leaderboard.map((entry) => (
          <li key={entry.rank}>{entry.teamName}: {entry.totalPoints}</li>
        ))}
      </ol>
    </CapabilityCard>
  );
}
