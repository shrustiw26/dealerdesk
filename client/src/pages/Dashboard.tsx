import { useGetDashboardQuery } from '../app/api';
import { STAGES } from '../types';

export function Dashboard() {
  const { data, isLoading, isError } = useGetDashboardQuery();

  if (isLoading) return <p>Loading…</p>;
  if (isError || !data) return <p className="error">Could not load dashboard.</p>;

  const max = Math.max(1, ...STAGES.map((s) => data.stageCounts[s.key] ?? 0));

  return (
    <section>
      <h2>Manager dashboard</h2>
      <div className="stats">
        <div className="stat"><span>{data.totalLeads}</span>Total leads</div>
        <div className="stat"><span>{data.conversionRate}%</span>Conversion</div>
        <div className="stat"><span>{data.ridesToday}</span>Test rides today</div>
        <div className="stat warn"><span>{data.overdueFollowUps}</span>Overdue follow-ups</div>
      </div>

      <div className="grid">
        <div className="card">
          <h3>Leads by stage</h3>
          {STAGES.map((s) => {
            const count = data.stageCounts[s.key] ?? 0;
            return (
              <div key={s.key} className="bar-row">
                <span className="bar-label">{s.label}</span>
                <div className="bar"><div className="bar-fill" style={{ width: `${(count / max) * 100}%` }} /></div>
                <span className="bar-value">{count}</span>
              </div>
            );
          })}
        </div>

        <div className="card">
          <h3>Team performance</h3>
          <table className="table">
            <thead>
              <tr><th>Salesperson</th><th>Leads</th><th>Won</th></tr>
            </thead>
            <tbody>
              {data.bySalesperson.map((p) => (
                <tr key={p.name}><td>{p.name}</td><td>{p.total}</td><td>{p.won}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
