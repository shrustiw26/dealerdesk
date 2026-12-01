import { useGetTestRidesQuery, useUpdateTestRideMutation } from '../app/api';
import type { TestRide } from '../types';

const STATUS_LABELS: Record<TestRide['status'], string> = {
  scheduled: 'Scheduled',
  completed: 'Completed',
  no_show: 'No-show',
  cancelled: 'Cancelled',
};

export function TestRides() {
  const { data: rides = [], isLoading } = useGetTestRidesQuery();
  const [updateRide] = useUpdateTestRideMutation();

  return (
    <section>
      <h2>Test rides</h2>
      {isLoading && <p>Loading…</p>}
      {!isLoading && rides.length === 0 && <p className="muted">No test rides yet. Book one from a lead's page.</p>}
      {rides.length > 0 && (
        <table className="table">
          <thead>
            <tr>
              <th>When</th>
              <th>Customer</th>
              <th>Model</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {rides.map((r) => (
              <tr key={r._id}>
                <td>{new Date(r.scheduledAt).toLocaleString('en-IN')}</td>
                <td>{typeof r.lead === 'object' ? `${r.lead.customerName} (${r.lead.phone})` : r.lead}</td>
                <td>{r.model}</td>
                <td>
                  <select value={r.status} onChange={(e) => updateRide({ id: r._id, status: e.target.value as TestRide['status'] })}>
                    {Object.entries(STATUS_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
