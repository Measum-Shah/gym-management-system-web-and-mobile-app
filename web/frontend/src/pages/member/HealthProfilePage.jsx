import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/client';
import Card from '../../components/Card';
import StatusBadge from '../../components/StatusBadge';

export default function HealthProfilePage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    age: 25,
    gender: 'male',
    heightCm: 175,
    weightKg: 75,
    goal: 'fat_loss',
    activityLevel: 'moderate',
  });
  const [result, setResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    api.get('/health-profile').then((res) => {
      if (res.data.profile) {
        const p = res.data.profile;
        setForm({
          age: p.age,
          gender: p.gender,
          heightCm: p.heightCm,
          weightKg: p.weightKg,
          goal: p.goal,
          activityLevel: p.activityLevel,
        });
        setResult({ profile: p, macros: res.data.macros });
      }
    });
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      const res = await api.post('/health-profile', form);
      setResult(res.data);
      setMessage('Health profile saved and metrics recalculated.');
    } catch (err) {
      setMessage(err.response?.data?.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const handleGeneratePlans = async () => {
    setGenerating(true);
    try {
      await api.post('/ai/recommend', {});
      navigate('/member/plans');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <Card title="BODY METRICS & FITNESS GOAL" subtitle="Used by the AI engine for BMI, BMR, and plan matching" className="lg:col-span-2">
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1.5">Age (years)</label>
            <input
              type="number"
              min={13}
              max={100}
              required
              value={form.age}
              onChange={(e) => setForm({ ...form, age: Number(e.target.value) })}
              className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1.5">Gender</label>
            <select
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value })}
              className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1.5">Height (cm)</label>
            <input
              type="number"
              min={100}
              max={250}
              step="0.5"
              required
              value={form.heightCm}
              onChange={(e) => setForm({ ...form, heightCm: Number(e.target.value) })}
              className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1.5">Weight (kg)</label>
            <input
              type="number"
              min={25}
              max={300}
              step="0.1"
              required
              value={form.weightKg}
              onChange={(e) => setForm({ ...form, weightKg: Number(e.target.value) })}
              className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1.5">Primary Goal</label>
            <select
              value={form.goal}
              onChange={(e) => setForm({ ...form, goal: e.target.value })}
              className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
            >
              <option value="fat_loss">Fat Loss</option>
              <option value="muscle_gain">Muscle Gain</option>
              <option value="maintenance">Maintenance</option>
              <option value="endurance">Endurance & Conditioning</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1.5">Activity Level</label>
            <select
              value={form.activityLevel}
              onChange={(e) => setForm({ ...form, activityLevel: e.target.value })}
              className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
            >
              <option value="sedentary">Sedentary (desk job)</option>
              <option value="light">Light (1-2 days/week)</option>
              <option value="moderate">Moderate (3-4 days/week)</option>
              <option value="active">Active (5-6 days/week)</option>
              <option value="very_active">Very Active (daily intense)</option>
            </select>
          </div>

          <div className="sm:col-span-2 flex flex-wrap items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-[#16A34A] hover:bg-[#22C55E] text-[#121214] text-xs font-bold rounded-md disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save & Calculate Metrics'}
            </button>
            {result?.profile && (
              <button
                type="button"
                onClick={handleGeneratePlans}
                disabled={generating}
                className="px-4 py-2 bg-[#F4F4F5] hover:bg-white text-[#121214] text-xs font-bold rounded-md disabled:opacity-60"
              >
                {generating ? 'Generating...' : 'Generate AI Diet & Workout Plans'}
              </button>
            )}
            {message && <span className="text-xs font-medium text-[#4ADE80]">{message}</span>}
          </div>
        </form>
      </Card>

      <Card title="HEALTH SUMMARY" subtitle="Mifflin-St Jeor & BMI Screening">
        {result?.profile ? (
          <div className="space-y-4">
            <div className="p-4 rounded-md bg-[#121214] border border-[#2E2E35] flex items-center justify-between">
              <div>
                <p className="text-[11px] font-mono uppercase text-[#A1A1AA]">Body Mass Index</p>
                <p className="text-2xl font-bold font-mono text-[#F4F4F5] tabular-nums">{result.profile.bmi}</p>
              </div>
              <StatusBadge label={result.profile.bmiCategory} />
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between py-1.5 border-b border-[#2E2E35]">
                <span className="text-[#A1A1AA]">Basal Metabolic Rate (BMR)</span>
                <span className="font-mono font-semibold text-[#F4F4F5] tabular-nums">{result.profile.bmr} kcal</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#2E2E35]">
                <span className="text-[#A1A1AA]">Maintenance (TDEE)</span>
                <span className="font-mono font-semibold text-[#F4F4F5] tabular-nums">{result.profile.tdee} kcal</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#2E2E35]">
                <span className="text-[#A1A1AA]">Daily Calorie Target</span>
                <span className="font-mono font-bold text-[#4ADE80] tabular-nums">{result.profile.calorieTarget} kcal</span>
              </div>
            </div>

            {result.macros && (
              <div className="pt-2">
                <p className="text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-2">Recommended Daily Macros</p>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2.5 rounded-md bg-[#121214] border border-[#2E2E35]">
                    <p className="text-[11px] text-[#A1A1AA]">Protein</p>
                    <p className="text-sm font-mono font-bold text-[#F4F4F5] tabular-nums">{result.macros.proteinGrams}g</p>
                  </div>
                  <div className="p-2.5 rounded-md bg-[#121214] border border-[#2E2E35]">
                    <p className="text-[11px] text-[#A1A1AA]">Carbs</p>
                    <p className="text-sm font-mono font-bold text-[#F4F4F5] tabular-nums">{result.macros.carbsGrams}g</p>
                  </div>
                  <div className="p-2.5 rounded-md bg-[#121214] border border-[#2E2E35]">
                    <p className="text-[11px] text-[#A1A1AA]">Fats</p>
                    <p className="text-sm font-mono font-bold text-[#F4F4F5] tabular-nums">{result.macros.fatGrams}g</p>
                  </div>
                </div>
              </div>
            )}

            <p className="text-[11px] text-[#71717A] leading-relaxed pt-2 border-t border-[#2E2E35]">
              Note: BMI is a screening guide, not a medical diagnosis. Trainer review is recommended.
            </p>
          </div>
        ) : (
          <p className="text-xs text-[#A1A1AA]">Save your body metrics to view your BMI, BMR, TDEE, and daily macro targets.</p>
        )}
      </Card>
    </div>
  );
}
