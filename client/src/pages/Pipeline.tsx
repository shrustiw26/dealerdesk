import { useState } from 'react';
import { useGetLeadsQuery, useUpdateLeadMutation } from '../app/api';
import { LeadCard } from '../components/LeadCard';
import { NewLeadForm } from '../components/NewLeadForm';
import { STAGES, LeadStage } from '../types';

export function Pipeline() {
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const { data: leads = [], isLoading, isError } = useGetLeadsQuery(search ? { q: search } : undefined);
  const [updateLead] = useUpdateLeadMutation();

  const moveTo = (stage: LeadStage) => {
    const lead = leads.find((l) => l._id === dragId);
    if (lead && lead.stage !== stage) updateLead({ id: lead._id, stage });
    setDragId(null);
  };

  return (
    <section>
      <div className="row space-between">
        <h2>Lead pipeline</h2>
        <div className="row">
          <input placeholder="Search name or phone" value={search} onChange={(e) => setSearch(e.target.value)} />
          <button onClick={() => setShowForm((v) => !v)}>+ New lead</button>
        </div>
      </div>

      {showForm && <NewLeadForm onDone={() => setShowForm(false)} />}
      {isLoading && <p>Loading leads…</p>}
      {isError && <p className="error">Could not load leads. Is the API running?</p>}

      <div className="board">
        {STAGES.map((stage) => {
          const items = leads.filter((l) => l.stage === stage.key);
          return (
            <div key={stage.key} className="column" onDragOver={(e) => e.preventDefault()} onDrop={() => moveTo(stage.key)}>
              <div className="column-head">
                {stage.label} <span className="count">{items.length}</span>
              </div>
              {items.map((lead) => (
                <LeadCard key={lead._id} lead={lead} onDragStart={setDragId} />
              ))}
            </div>
          );
        })}
      </div>
      <p className="muted small">Drag a card to another column to change its stage.</p>
    </section>
  );
}
