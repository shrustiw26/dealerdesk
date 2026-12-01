import { FormEvent, useState } from 'react';
import { useCreateLeadMutation, useGetUsersQuery } from '../app/api';
import { useAppSelector } from '../app/store';

const empty = { customerName: '', phone: '', email: '', model: '', source: 'walk_in', budget: '', nextFollowUp: '', assignedTo: '' };

export function NewLeadForm({ onDone }: { onDone: () => void }) {
  const [form, setForm] = useState(empty);
  const [createLead, { isLoading, error }] = useCreateLeadMutation();
  const isManager = useAppSelector((s) => s.auth.user?.role === 'manager');
  const { data: users = [] } = useGetUsersQuery(undefined, { skip: !isManager });

  const set = (k: keyof typeof empty) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    await createLead({
      customerName: form.customerName,
      phone: form.phone,
      email: form.email || undefined,
      model: form.model,
      source: form.source as 'walk_in',
      budget: form.budget ? Number(form.budget) : undefined,
      nextFollowUp: form.nextFollowUp || undefined,
      assignedTo: form.assignedTo || undefined,
    }).unwrap();
    setForm(empty);
    onDone();
  };

  return (
    <form className="card form" onSubmit={submit}>
      <h3>New lead</h3>
      <input placeholder="Customer name" value={form.customerName} onChange={set('customerName')} required />
      <input placeholder="Phone" value={form.phone} onChange={set('phone')} required />
      <input placeholder="Email (optional)" type="email" value={form.email} onChange={set('email')} />
      <input placeholder="Model of interest" value={form.model} onChange={set('model')} required />
      <select value={form.source} onChange={set('source')}>
        <option value="walk_in">Walk-in</option>
        <option value="website">Website</option>
        <option value="phone">Phone</option>
        <option value="referral">Referral</option>
      </select>
      <input placeholder="Budget (₹)" type="number" value={form.budget} onChange={set('budget')} />
      <label>
        Next follow-up
        <input type="date" value={form.nextFollowUp} onChange={set('nextFollowUp')} />
      </label>
      {isManager && (
        <select value={form.assignedTo} onChange={set('assignedTo')}>
          <option value="">Assign to me</option>
          {users.map((u) => (
            <option key={u._id} value={u._id}>{u.name}</option>
          ))}
        </select>
      )}
      {error && <p className="error">Could not create lead. Check the fields and try again.</p>}
      <div className="row">
        <button type="submit" disabled={isLoading}>{isLoading ? 'Saving…' : 'Create lead'}</button>
        <button type="button" className="secondary" onClick={onDone}>Cancel</button>
      </div>
    </form>
  );
}
