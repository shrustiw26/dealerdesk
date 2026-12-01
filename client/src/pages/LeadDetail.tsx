import { FormEvent, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  useAddActivityMutation,
  useGetInsightMutation,
  useGetLeadQuery,
  useScheduleTestRideMutation,
  useUpdateLeadMutation,
} from '../app/api';
import { STAGES, LeadStage } from '../types';

export function LeadDetail() {
  const { id = '' } = useParams();
  const { data: lead, isLoading } = useGetLeadQuery(id);
  const [updateLead] = useUpdateLeadMutation();
  const [addActivity] = useAddActivityMutation();
  const [scheduleRide, { isSuccess: rideBooked }] = useScheduleTestRideMutation();
  const [getInsight, { data: insight, isLoading: thinking }] = useGetInsightMutation();
  const [note, setNote] = useState('');
  const [rideAt, setRideAt] = useState('');

  if (isLoading) return <p>Loading…</p>;
  if (!lead) return <p>Lead not found. <Link to="/">Back</Link></p>;

  const saveNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;
    await addActivity({ id, note });
    setNote('');
  };

  const bookRide = async (e: FormEvent) => {
    e.preventDefault();
    if (!rideAt) return;
    await scheduleRide({ lead: id, model: lead.model, scheduledAt: new Date(rideAt).toISOString() });
    setRideAt('');
  };

  return (
    <section className="detail">
      <Link to="/">← Back to pipeline</Link>
      <h2>{lead.customerName}</h2>
      <p className="muted">
        {lead.model} · {lead.phone}
        {lead.email ? ` · ${lead.email}` : ''}
        {lead.budget ? ` · Budget ₹${lead.budget.toLocaleString('en-IN')}` : ''}
      </p>

      <div className="grid">
        <div className="card">
          <h3>Stage &amp; follow-up</h3>
          <select value={lead.stage} onChange={(e) => updateLead({ id, stage: e.target.value as LeadStage })}>
            {STAGES.map((s) => (
              <option key={s.key} value={s.key}>{s.label}</option>
            ))}
          </select>
          <label>
            Next follow-up
            <input
              type="date"
              value={lead.nextFollowUp ? lead.nextFollowUp.slice(0, 10) : ''}
              onChange={(e) => updateLead({ id, nextFollowUp: e.target.value })}
            />
          </label>
        </div>

        <div className="card">
          <h3>AI lead summary</h3>
          <button onClick={() => getInsight(id)} disabled={thinking}>{thinking ? 'Thinking…' : 'Generate summary'}</button>
          {insight && (
            <div className="insight">
              <p>{insight.summary}</p>
              <p><strong>Next best action:</strong> {insight.nextBestAction}</p>
              <span className={`badge badge-${insight.priority === 'high' ? 'red' : 'grey'}`}>{insight.priority} priority</span>
              <span className="muted small"> · source: {insight.source === 'llm' ? 'LLM' : 'rule engine'}</span>
            </div>
          )}
        </div>

        <div className="card">
          <h3>Schedule test ride</h3>
          <form onSubmit={bookRide} className="form">
            <input type="datetime-local" value={rideAt} onChange={(e) => setRideAt(e.target.value)} required />
            <button type="submit">Book test ride</button>
          </form>
          {rideBooked && <p className="success">Test ride booked.</p>}
        </div>
      </div>

      <div className="card">
        <h3>Activity</h3>
        <form onSubmit={saveNote} className="row">
          <input placeholder="Log a call, visit or note…" value={note} onChange={(e) => setNote(e.target.value)} />
          <button type="submit">Add</button>
        </form>
        <ul className="timeline">
          {[...lead.activities].reverse().map((a, i) => (
            <li key={i}>
              <span className="muted small">{new Date(a.at).toLocaleString('en-IN')}</span> — {a.note}
              {typeof a.by === 'object' && a.by?.name ? <span className="muted small"> ({a.by.name})</span> : null}
            </li>
          ))}
          {lead.activities.length === 0 && <li className="muted">No activity yet.</li>}
        </ul>
      </div>
    </section>
  );
}
