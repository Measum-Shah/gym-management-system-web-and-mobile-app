import { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/client';
import Card from '../../components/Card';

export default function ProgressPage() {
  const { user } = useAuth();
  const [logs, setLogs] = useState([]);
  const [forecast, setForecast] = useState(null);
  const [form, setForm] = useState({ weightKg: '', bodyFatPercent: '', notes: '' });
  const [saving, setSaving] = useState(false);

  const loadProgress = async () => {
    const uid = user.id || user._id;
    const res = await api.get(`/ai/progress-forecast/${uid}`);
    setLogs(res.data.logs || []);
    setForecast(res.data.forecast);
  };

  useEffect(() => {
    if (user) loadProgress();
  }, [user]);

  const handleAdd = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/progress', form);
      setForm({ weightKg: '', bodyFatPercent: '', notes: '' });
      await loadProgress();
    } finally {
      setSaving(false);
    }
  };

  const chartData = [
    ...logs.map((l) => ({
      label: new Date(l.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      actual: l.weightKg,
      projected: null,
    })),
    ...(forecast?.hasEnoughData
      ? forecast.forecast.map((f) => ({
          label: `+${f.week}w`,
          actual: null,
          projected: f.predictedWeightKg,
        }))
      : []),
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="LOG BODY WEIGHT" subtitle="Track progress and update AI predictions">
          <form onSubmit={handleAdd} className="space-y-3.5">
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                required
                value={form.weightKg}
                onChange={(e) => setForm({ ...form, weightKg: e.target.value })}
                placeholder="e.g. 77.4"
                className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">Body Fat % (optional)</label>
              <input
                type="number"
                step="0.1"
                value={form.bodyFatPercent}
                onChange={(e) => setForm({ ...form, bodyFatPercent: e.target.value })}
                placeholder="e.g. 18.5"
                className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">Notes</label>
              <input
                type="text"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Morning fasted weigh-in"
                className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full py-2 px-4 bg-[#16A34A] hover:bg-[#22C55E] text-[#121214] text-xs font-bold rounded-md disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Progress Entry'}
            </button>
          </form>
        </Card>

        <Card
          title="WEIGHT TREND & AI 4-WEEK FORECAST"
          subtitle={
            forecast?.hasEnoughData
              ? `Estimated rate: ${forecast.weeklyRateKg > 0 ? '+' : ''}${forecast.weeklyRateKg} kg/week`
              : 'Log at least 2 entries to enable AI weight forecasting'
          }
          className="lg:col-span-2"
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2E2E35" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#A1A1AA' }} />
                <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: '#A1A1AA' }} />
                <Tooltip contentStyle={{ backgroundColor: '#1A1A1E', borderColor: '#3F3F46', color: '#F4F4F5' }} />
                <Line type="monotone" dataKey="actual" name="Actual Weight (kg)" stroke="#22C55E" strokeWidth={2} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="projected" name="AI Forecast (kg)" stroke="#EA580C" strokeWidth={2} strokeDasharray="5 5" dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card title="PROGRESS HISTORY & TRAINER FEEDBACK">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#121214] border-b border-[#2E2E35] text-[#A1A1AA] font-mono uppercase">
              <tr>
                <th className="py-2.5 px-3 font-medium">Date</th>
                <th className="py-2.5 px-3 font-medium">Weight</th>
                <th className="py-2.5 px-3 font-medium">Logged By</th>
                <th className="py-2.5 px-3 font-medium">Notes</th>
                <th className="py-2.5 px-3 font-medium">Trainer Feedback</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2E2E35]">
              {logs.map((l) => (
                <tr key={l._id}>
                  <td className="py-2.5 px-3 font-mono tabular-nums">{new Date(l.date).toLocaleDateString()}</td>
                  <td className="py-2.5 px-3 font-mono font-bold tabular-nums">{l.weightKg} kg</td>
                  <td className="py-2.5 px-3 capitalize">{l.recordedBy}</td>
                  <td className="py-2.5 px-3 text-[#A1A1AA]">{l.notes || '-'}</td>
                  <td className="py-2.5 px-3 text-[#4ADE80]">{l.trainerFeedback || '-'}</td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-[#A1A1AA]">No progress entries yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
