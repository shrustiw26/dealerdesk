import { useGetDueFollowUpsQuery } from '../app/api';
import { LeadCard } from '../components/LeadCard';

export function FollowUps() {
  const { data: leads = [], isLoading } = useGetDueFollowUpsQuery();

  return (
    <section>
      <h2>Follow-ups due</h2>
      {isLoading && <p>Loading…</p>}
      {!isLoading && leads.length === 0 && <p className="muted">You're all caught up. No follow-ups due.</p>}
      <div className="list">
        {leads.map((lead) => (
          <LeadCard key={lead._id} lead={lead} />
        ))}
      </div>
    </section>
  );
}
