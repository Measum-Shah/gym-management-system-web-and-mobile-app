import { useEffect, useState } from 'react';
import api from '../../api/client';
import Card from '../../components/Card';
import StatusBadge from '../../components/StatusBadge';

export default function AdminMembers() {
  const [members, setMembers] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'member', phone: '', specialty: '' });
  const [msg, setMsg] = useState('');

  const loadUsers = async () => {
    const [mRes, tRes] = await Promise.all([
      api.get(`/users?role=member&search=${encodeURIComponent(search)}`),
      api.get('/users?role=trainer'),
    ]);
    setMembers(mRes.data.users || []);
    setTrainers(tRes.data.users || []);
  };

  useEffect(() => {
    loadUsers();
  }, [search]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setMsg('');
    try {
      await api.post('/users', form);
      setForm({ name: '', email: '', password: '', role: 'member', phone: '', specialty: '' });
      setMsg('User created successfully.');
      await loadUsers();
    } catch (err) {
      setMsg(err.response?.data?.message || 'Error creating user');
    }
  };

  const handleAssignTrainer = async (memberId, trainerId) => {
    setMsg('');
    try {
      await api.patch(`/users/${memberId}/assign-trainer`, { trainerId });
      await loadUsers();
    } catch (err) {
      setMsg(err.response?.data?.message || 'Unable to assign trainer');
    }
  };

  const handleMembershipAction = async (membershipId, action) => {
    await api.patch(`/memberships/${membershipId}/status`, { action });
    await loadUsers();
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="ADD MEMBER OR TRAINER">
          <form onSubmit={handleCreate} className="space-y-3">
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">Role</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
              >
                <option value="member">Member</option>
                <option value="trainer">Trainer</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">Full Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">Initial Password</label>
              <input
                type="password"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="SmartGym123!"
                className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
              />
            </div>
            {form.role === 'trainer' && (
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">Specialty</label>
                <input
                  type="text"
                  value={form.specialty}
                  onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                  placeholder="e.g. Strength & Mobility"
                  className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
                />
              </div>
            )}
            <button type="submit" className="w-full py-2 bg-[#16A34A] hover:bg-[#22C55E] text-[#121214] text-xs font-bold rounded-md">
              Create {form.role}
            </button>
            {msg && <p className="text-xs font-medium text-[#4ADE80]">{msg}</p>}
          </form>
        </Card>

        <Card title="TRAINERS DIRECTORY" className="lg:col-span-2">
          <div className="divide-y divide-[#2E2E35]">
            {trainers.map((t) => (
              <div key={t._id} className="py-3 flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold text-[#F4F4F5]">{t.name}</p>
                  <p className="text-[#A1A1AA] font-mono">{t.email} | {t.specialty || 'General Fitness'}</p>
                </div>
                <StatusBadge label={t.status} />
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card
        title="MEMBERS DIRECTORY"
        action={
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, or code..."
            className="px-3 py-1.5 text-xs border-[1.5px] border-[#2E2E35] rounded-md w-56"
          />
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#121214] border-b border-[#2E2E35] text-[#A1A1AA] font-mono uppercase">
              <tr>
                <th className="py-2.5 px-3 font-medium">Name</th>
                <th className="py-2.5 px-3 font-medium">Code</th>
                <th className="py-2.5 px-3 font-medium">Membership</th>
                <th className="py-2.5 px-3 font-medium">Assigned Trainer</th>
                <th className="py-2.5 px-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2E2E35]">
              {members.map((m) => (
                <tr key={m._id}>
                  <td className="py-2.5 px-3">
                    <p className="font-semibold text-[#F4F4F5]">{m.name}</p>
                    <p className="text-[11px] font-mono text-[#A1A1AA]">{m.email}</p>
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[#A1A1AA]">{m.memberCode || '-'}</td>
                  <td className="py-2.5 px-3">
                    <StatusBadge label={m.membership?.status || 'Pending'} />
                  </td>
                  <td className="py-2.5 px-3">
                    {m.membership?.packageId?.includesTrainer === false ? (
                      <span className="text-[11px] font-mono text-[#71717A]">No Trainer ({m.membership.planType})</span>
                    ) : (
                      <select
                        value={m.assignedTrainerId?._id || ''}
                        onChange={(e) => handleAssignTrainer(m._id, e.target.value)}
                        className="px-2 py-1 border border-[#2E2E35] rounded-md text-xs"
                      >
                        <option value="">Unassigned</option>
                        {trainers.map((t) => (
                          <option key={t._id} value={t._id}>{t.name}</option>
                        ))}
                      </select>
                    )}
                  </td>
                  <td className="py-2.5 px-3 space-x-2">
                    {m.membership && (
                      m.membership.status === 'Frozen' ? (
                        <button
                          onClick={() => handleMembershipAction(m.membership._id, 'unfreeze')}
                          className="text-[#4ADE80] font-semibold hover:underline"
                        >
                          Unfreeze
                        </button>
                      ) : (
                        <button
                          onClick={() => handleMembershipAction(m.membership._id, 'freeze')}
                          className="text-[#FB923C] font-semibold hover:underline"
                        >
                          Freeze
                        </button>
                      )
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
