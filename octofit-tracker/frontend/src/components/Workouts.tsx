import { CapabilityCard } from './CapabilityCard.js';
import { useApiData } from '../hooks/useApiData.js';

type WorkoutSuggestion = { title: string; reason: string };

export default function Workouts() {
  const { data, error, loading } = useApiData<{ suggestions: WorkoutSuggestion[] }>(
    '/api/workouts/suggestions/mona%40example.com',
  );
  const suggestions = data?.suggestions ?? [];
  return (
    <CapabilityCard
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
      loading={loading}
      error={error}
      emptyText="No workout suggestions found."
      empty={suggestions.length === 0}
    >
      <ul>
        {suggestions.map((suggestion, index) => (
          <li key={index}>{suggestion.title}: {suggestion.reason}</li>
        ))}
      </ul>
    </CapabilityCard>
  );
}
