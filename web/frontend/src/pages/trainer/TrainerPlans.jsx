import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../../api/client';
import Card from '../../components/Card';

export default function TrainerPlans() {
  const [searchParams] = useSearchParams();
  const [members, setMembers] = useState([]);
  const [selectedId, setSelectedId] = useState(searchParams.get('memberId') || '');
  const [plans, setPlans] = useState({ latestDiet: null, latestWorkout: null });
  const [dietForm, setDietForm] = useState({ title: '', calorieTarget: 2000, trainerNotes: '' });
  const [woForm, setWoForm] = useState({ title: '', trainerNotes: '' });
  const [msg, setMsg] = useState('');

  useEffect(() => {
    api.get('/users').then((res) => {
      const list = res.data.users || [];
      setMembers(list);
      if (!selectedId && list.length > 0) setSelectedId(list[0]._id);
    });
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    api.get(`/ai/plans?userId=${selectedId}`).then((res) => {
      setPlans(res.data);
      if (res.data.latestDiet) {
        setDietForm({
          title: res.data.latestDiet.title,
          calorieTarget: res.data.latestDiet.calorieTarget,
          trainerNotes: res.data.latestDiet.trainerNotes || '',
        });
      }
      if (res.data.latestWorkout) {
        setWoForm({
          title: res.data.latestWorkout.title,
          trainerNotes: res.data.latestWorkout.trainerNotes || '',
        });
      }
    });
  }, [selectedId]);

  const handleSaveDiet = async (e) => {
    e.preventDefault();
    if (!plans.latestDiet) return;
    await api.put(`/ai/plans/${plans.latestDiet._id}`, dietForm);
    setMsg('Diet plan updated and member notified.');
  };

  const handleSaveWorkout = async (e) => {
    e.preventDefault();
    if (!plans.latestWorkout) return;
    await api.put(`/ai/plans/${plans.latestWorkout._id}`, woForm);
    setMsg('Workout plan updated and member notified.');
  };

  return (
    <div className="space-y-6">
      <Card title="SELECT ASSIGNED MEMBER">
        <div className="flex flex-wrap items-center gap-4">
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md min-w-[260px]"
          >
            {members.map((m) => (
              <option key={m._id} value={m._id}>
                {m.name} ({m.memberCode || m.email})
              </option>
            ))}
          </select>
          {msg && <span className="text-xs font-medium text-[#4ADE80]">{msg}</span>}
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="REVIEW & ADJUST AI DIET PLAN">
          {plans.latestDiet ? (
            <form onSubmit={handleSaveDiet} className="space-y-3.5">
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">Plan Title</label>
                <input
                  type="text"
                  value={dietForm.title}
                  onChange={(e) => setDietForm({ ...dietForm, title: e.target.value })}
                  className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">Daily Calorie Target (kcal)</label>
                <input
                  type="number"
                  value={dietForm.calorieTarget}
                  onChange={(e) => setDietForm({ ...dietForm, calorieTarget: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">Trainer Coaching Notes</label>
                <textarea
                  rows={3}
                  value={dietForm.trainerNotes}
                  onChange={(e) => setDietForm({ ...dietForm, trainerNotes: e.target.value })}
                  className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
                />
              </div>
              <button type="submit" className="px-4 py-2 bg-[#16A34A] hover:bg-[#22C55E] text-[#121214] text-xs font-bold rounded-md">
                Approve & Save Diet Override
              </button>
            </form>
          ) : (
            <p className="text-xs text-[#A1A1AA]">No diet plan generated for this member yet.</p>
          )}
        </Card>

        <Card title="REVIEW & ADJUST AI WORKOUT PLAN">
          {plans.latestWorkout ? (
            <form onSubmit={handleSaveWorkout} className="space-y-3.5">
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">Routine Title</label>
                <input
                  type="text"
                  value={woForm.title}
                  onChange={(e) => setWoForm({ ...woForm, title: e.target.value })}
                  className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">Trainer Coaching Notes</label>
                <textarea
                  rows={4}
                  value={woForm.trainerNotes}
                  onChange={(e) => setWoForm({ ...woForm, trainerNotes: e.target.value })}
                  className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
                />
              </div>
              <button type="submit" className="px-4 py-2 bg-[#16A34A] hover:bg-[#22C55E] text-[#121214] text-xs font-bold rounded-md">
                Approve & Save Workout Override
              </button>
            </form>
          ) : (
            <p className="text-xs text-[#A1A1AA]">No workout plan generated for this member yet.</p>
          )}
        </Card>
      </div>
    </div>
  );
}
