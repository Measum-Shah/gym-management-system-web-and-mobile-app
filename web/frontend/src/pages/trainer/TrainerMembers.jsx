import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client';
import Card from '../../components/Card';
import StatusBadge from '../../components/StatusBadge';

export default function TrainerMembers() {
  const [members, setMembers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [weightForm, setWeightForm] = useState({ weightKg: '', notes: '' });
  const [feedbackMap, setFeedbackMap] = useState({});
  const [progressLogs, setProgressLogs] = useState([]);
  const [adherenceData, setAdherenceData] = useState({ logs: [], averageAdherence: 0 });
  const [msg, setMsg] = useState('');

  useEffect(() => {
    api.get('/users').then((res) => setMembers(res.data.users || []));
  }, []);

  const openMember = async (m) => {
    setSelected(m);
    setMsg('');
    const [progRes, adhRes] = await Promise.all([
      api.get(`/progress?userId=${m._id}`),
      api.get(`/adherence?userId=${m._id}`),
    ]);
    setProgressLogs(progRes.data.logs || []);
    setAdherenceData({
      logs: adhRes.data.logs || [],
      averageAdherence: adhRes.data.averageAdherence || 0,
    });
  };

  const handleRecordProgress = async (e) => {
    e.preventDefault();
    if (!selected) return;
    await api.post('/progress', { userId: selected._id, ...weightForm });
    setWeightForm({ weightKg: '', notes: '' });
    setMsg('Progress recorded.');
    await openMember(selected);
  };

  const handleSaveFeedback = async (logId) => {
    await api.patch(`/progress/${logId}/feedback`, { trainerFeedback: feedbackMap[logId] || '' });
    setMsg('Feedback saved.');
    await openMember(selected);
  };

  return (
    <div className="space-y-6">
      <Card title="ASSIGNED MEMBERS" subtitle="View member health metrics, daily logs, and record progress">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#121214] border-b border-[#2E2E35] text-[#A1A1AA] font-mono uppercase">
              <tr>
                <th className="py-2.5 px-3 font-medium">Member</th>
                <th className="py-2.5 px-3 font-medium">Code</th>
                <th className="py-2.5 px-3 font-medium">BMI</th>
                <th className="py-2.5 px-3 font-medium">Goal</th>
                <th className="py-2.5 px-3 font-medium">Membership</th>
                <th className="py-2.5 px-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2E2E35]">
              {members.map((m) => (
                <tr key={m._id} className={selected?._id === m._id ? 'bg-[#14532D]/25' : ''}>
                  <td className="py-2.5 px-3 font-semibold text-[#F4F4F5]">{m.name}</td>
                  <td className="py-2.5 px-3 font-mono text-[#A1A1AA]">{m.memberCode || '-'}</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums">
                    {m.healthProfile ? `${m.healthProfile.bmi} (${m.healthProfile.bmiCategory})` : 'Not set'}
                  </td>
                  <td className="py-2.5 px-3 capitalize text-[#A1A1AA]">{m.healthProfile?.goal?.replace('_', ' ') || '-'}</td>
                  <td className="py-2.5 px-3">
                    <StatusBadge label={m.membership?.status || 'Pending'} />
                  </td>
                  <td className="py-2.5 px-3 flex items-center gap-3">
                    <button onClick={() => openMember(m)} className="text-[#4ADE80] font-semibold hover:underline">
                      Profile & Logs
                    </button>
                    <Link to={`/trainer/plans?memberId=${m._id}`} className="text-[#F4F4F5] font-semibold hover:underline">
                      Review Plans
                    </Link>
                  </td>
                </tr>
              ))}
              {members.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-[#A1A1AA]">No members assigned to you yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {selected && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card
            title={`MEMBER HEALTH PROFILE: ${selected.name}`}
            subtitle="Body metrics, calorie target, and fitness goal"
            action={selected.healthProfile && <StatusBadge label={selected.healthProfile.bmiCategory} />}
            className="lg:col-span-3"
          >
            {selected.healthProfile ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 text-xs">
                <div>
                  <p className="text-[#A1A1AA] font-mono uppercase text-[10px]">BMI</p>
                  <p className="text-base font-bold font-mono text-[#F4F4F5] tabular-nums mt-0.5">
                    {selected.healthProfile.bmi}
                  </p>
                </div>
                <div>
                  <p className="text-[#A1A1AA] font-mono uppercase text-[10px]">Height / Weight</p>
                  <p className="text-sm font-mono font-semibold text-[#F4F4F5] tabular-nums mt-0.5">
                    {selected.healthProfile.heightCm} cm / {selected.healthProfile.weightKg} kg
                  </p>
                </div>
                <div>
                  <p className="text-[#A1A1AA] font-mono uppercase text-[10px]">Age / Gender</p>
                  <p className="text-sm font-semibold text-[#F4F4F5] capitalize mt-0.5">
                    {selected.healthProfile.age} yrs / {selected.healthProfile.gender}
                  </p>
                </div>
                <div>
                  <p className="text-[#A1A1AA] font-mono uppercase text-[10px]">Goal</p>
                  <p className="text-sm font-semibold text-[#F4F4F5] capitalize mt-0.5">
                    {selected.healthProfile.goal?.replace('_', ' ')}
                  </p>
                </div>
                <div>
                  <p className="text-[#A1A1AA] font-mono uppercase text-[10px]">Activity Level</p>
                  <p className="text-sm font-semibold text-[#F4F4F5] capitalize mt-0.5">
                    {selected.healthProfile.activityLevel?.replace('_', ' ')}
                  </p>
                </div>
                <div>
                  <p className="text-[#A1A1AA] font-mono uppercase text-[10px]">Calorie Target</p>
                  <p className="text-sm font-mono font-bold text-[#4ADE80] tabular-nums mt-0.5">
                    {selected.healthProfile.calorieTarget} kcal ({selected.healthProfile.tdee} TDEE)
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#A1A1AA]">This member has not completed their health profile yet.</p>
            )}
          </Card>

          <Card title={`RECORD PROGRESS: ${selected.name}`}>
            <form onSubmit={handleRecordProgress} className="space-y-3">
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">Weight (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={weightForm.weightKg}
                  onChange={(e) => setWeightForm({ ...weightForm, weightKg: e.target.value })}
                  className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">Session Notes</label>
                <input
                  type="text"
                  value={weightForm.notes}
                  onChange={(e) => setWeightForm({ ...weightForm, notes: e.target.value })}
                  className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
                />
              </div>
              <button type="submit" className="w-full py-2 bg-[#16A34A] hover:bg-[#22C55E] text-[#121214] text-xs font-bold rounded-md">
                Log Member Weight
              </button>
              {msg && <p className="text-xs font-medium text-[#4ADE80]">{msg}</p>}
            </form>
          </Card>

          <Card title="PROGRESS LOGS & COACHING FEEDBACK" className="lg:col-span-2">
            <div className="space-y-3">
              {progressLogs.map((l) => (
                <div key={l._id} className="p-3 rounded-md bg-[#121214] border border-[#2E2E35] text-xs space-y-2">
                  <div className="flex justify-between">
                    <span className="font-mono font-bold text-[#F4F4F5] tabular-nums">{l.weightKg} kg</span>
                    <span className="font-mono text-[#A1A1AA] tabular-nums">{new Date(l.date).toLocaleDateString()}</span>
                  </div>
                  {l.notes && <p className="text-[#A1A1AA]">Note: {l.notes}</p>}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder={l.trainerFeedback || 'Add trainer feedback...'}
                      value={feedbackMap[l._id] ?? l.trainerFeedback ?? ''}
                      onChange={(e) => setFeedbackMap({ ...feedbackMap, [l._id]: e.target.value })}
                      className="flex-1 px-2.5 py-1.5 bg-[#1A1A1E] border border-[#2E2E35] rounded-md text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveFeedback(l._id)}
                      className="px-3 py-1.5 bg-[#F4F4F5] text-[#121214] rounded-md text-xs font-bold"
                    >
                      Save
                    </button>
                  </div>
                </div>
              ))}
              {progressLogs.length === 0 && <p className="text-xs text-[#A1A1AA]">No progress entries yet.</p>}
            </div>
          </Card>

          <Card
            title={`DAILY MEAL & WORKOUT LOGS: ${selected.name}`}
            subtitle={`14-day average adherence: ${adherenceData.averageAdherence}%`}
            className="lg:col-span-3"
          >
            {adherenceData.logs.length === 0 ? (
              <p className="text-xs text-[#A1A1AA]">No daily meal or workout check-offs logged by this member yet.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {adherenceData.logs.map((log) => (
                  <div key={log._id} className="p-3 rounded-md bg-[#121214] border border-[#2E2E35] text-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-semibold text-[#F4F4F5] tabular-nums">{log.dateKey}</span>
                      <span className="font-mono font-bold text-[#4ADE80] tabular-nums">{log.adherencePercent}%</span>
                    </div>
                    <p className="text-[#A1A1AA]">
                      <span className="font-medium text-[#F4F4F5]">Meals:</span>{' '}
                      {log.completedMeals?.length ? log.completedMeals.join(', ') : 'None'}
                    </p>
                    <p className="text-[#A1A1AA]">
                      <span className="font-medium text-[#F4F4F5]">Exercises:</span>{' '}
                      {log.completedExercises?.length
                        ? log.completedExercises.map((e) => e.name).join(', ')
                        : 'None'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
