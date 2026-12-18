import { CapabilityCard } from './CapabilityCard.js';
import { useApiData } from '../hooks/useApiData.js';

type Team = { name: string; members: string[] };

export default function Teams() {
  const { data, error, loading } = useApiData<{ teams: Team[] }>('/api/teams');
  const teams = data?.teams ?? [];
  return (
    <CapabilityCard
      title="Teams"
      description="Manage teams and members."
      loading={loading}
      error={error}
      emptyText="No teams found."
      empty={teams.length === 0}
    >
      <ul>
        {teams.map((team, index) => (
          <li key={index}>{team.name} ({team.members.length} members)</li>
        ))}
      </ul>
    </CapabilityCard>
  );
}
