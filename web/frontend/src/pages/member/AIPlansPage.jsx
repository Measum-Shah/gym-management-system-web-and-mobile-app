import { useEffect, useState } from 'react';
import { Printer, RefreshCw, UserCheck, CheckSquare, Square } from 'lucide-react';
import api from '../../api/client';
import Card from '../../components/Card';

export default function AIPlansPage() {
  const [plans, setPlans] = useState({ latestDiet: null, latestWorkout: null });
  const [completedMeals, setCompletedMeals] = useState([]);
  const [completedExercises, setCompletedExercises] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [adherencePct, setAdherencePct] = useState(0);
  const [error, setError] = useState('');

  const todayKey = new Date().toISOString().slice(0, 10);

  const loadData = async () => {
    try {
      const [planRes, adhRes] = await Promise.all([api.get('/ai/plans'), api.get('/adherence')]);
      setPlans(planRes.data);
      const todayLog = (adhRes.data.logs || []).find((l) => l.dateKey === todayKey);
      if (todayLog) {
        setCompletedMeals(todayLog.completedMeals || []);
        setCompletedExercises(todayLog.completedExercises || []);
        setAdherencePct(todayLog.adherencePercent || 0);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRegenerate = async () => {
    setError('');
    setGenerating(true);
    try {
      await api.post('/ai/recommend', {});
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not generate plans');
    } finally {
      setGenerating(false);
    }
  };

  const syncAdherence = async (nextMeals, nextExercises) => {
    const totalMeals = plans.latestDiet?.details?.meals?.length || 0;
    const totalExercises = plans.latestWorkout?.details?.days?.[0]?.exercises?.length || 0;
    const totalPlannedItems = Math.max(1, totalMeals + totalExercises);

    const res = await api.post('/adherence', {
      dateKey: todayKey,
      completedMeals: nextMeals,
      completedExercises: nextExercises,
      totalPlannedItems,
    });
    setAdherencePct(res.data.adherence.adherencePercent);
  };

  const toggleMeal = async (slot) => {
    const next = completedMeals.includes(slot)
      ? completedMeals.filter((m) => m !== slot)
      : [...completedMeals, slot];
    setCompletedMeals(next);
    await syncAdherence(next, completedExercises);
  };

  const toggleExercise = async (ex) => {
    const exists = completedExercises.some((e) => e.name === ex.name);
    const next = exists
      ? completedExercises.filter((e) => e.name !== ex.name)
      : [...completedExercises, { name: ex.name, setsDone: ex.sets, repsDone: 10, weightUsedKg: 0 }];
    setCompletedExercises(next);
    await syncAdherence(completedMeals, next);
  };

  if (loading) return <p className="text-sm font-mono text-[#A1A1AA]">Loading AI plans...</p>;

  const { latestDiet, latestWorkout } = plans;

  return (
    <div className="space-y-6">
      <div className="bg-[#1A1A1E] border-[1.5px] border-[#2E2E35] rounded-lg p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 no-print">
        <div>
          <h2 className="text-base font-bold font-display text-[#F4F4F5]">PERSONALIZED AI DIET & WORKOUT PLANS</h2>
          <p className="text-xs font-mono text-[#A1A1AA] mt-0.5">
            TODAY'S ADHERENCE: <span className="font-bold text-[#4ADE80] tabular-nums">{adherencePct}%</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleRegenerate}
            disabled={generating}
            className="px-3.5 py-2 bg-[#16A34A] hover:bg-[#22C55E] text-[#121214] text-xs font-bold rounded-md flex items-center gap-1.5 disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${generating ? 'animate-spin' : ''}`} />
            <span>{generating ? 'Generating...' : 'Regenerate AI Plans'}</span>
          </button>
          <button
            onClick={() => window.print()}
            className="px-3.5 py-2 bg-[#121214] hover:bg-[#222228] text-[#F4F4F5] border border-[#2E2E35] text-xs font-semibold rounded-md flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Plan Sheet</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-md bg-[#450A0A] border border-[#991B1B] text-xs font-medium text-[#F87171]">
          {error}
        </div>
      )}

      <Card
        title={latestDiet ? `DIET PLAN: ${latestDiet.title}` : 'DIET PLAN'}
        subtitle={
          latestDiet
            ? `Target: ${latestDiet.calorieTarget} kcal/day | Protein ${latestDiet.macros?.proteinGrams}g | Carbs ${latestDiet.macros?.carbsGrams}g | Fat ${latestDiet.macros?.fatGrams}g`
            : 'No diet plan generated yet'
        }
      >
        {latestDiet ? (
          <div className="space-y-4">
            {latestDiet.trainerReviewed && (
              <div className="p-3 rounded-md bg-[#14532D] border border-[#166534] text-xs text-[#4ADE80] flex items-start gap-2">
                <UserCheck className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">
                    Reviewed by {latestDiet.overriddenBy?.name || 'Trainer'}
                  </p>
                  {latestDiet.trainerNotes && <p className="mt-0.5 text-[#DCFCE7]">{latestDiet.trainerNotes}</p>}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(latestDiet.details?.meals || []).map((meal) => {
                const done = completedMeals.includes(meal.slot);
                return (
                  <div
                    key={meal.slot}
                    onClick={() => toggleMeal(meal.slot)}
                    className={`p-4 rounded-md border-[1.5px] cursor-pointer transition-colors ${
                      done ? 'bg-[#14532D]/30 border-[#16A34A]' : 'bg-[#121214] border-[#2E2E35] hover:border-[#3F3F46]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {done ? (
                          <CheckSquare className="w-4 h-4 text-[#4ADE80]" />
                        ) : (
                          <Square className="w-4 h-4 text-[#A1A1AA]" />
                        )}
                        <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#FB923C]">
                          {meal.slot}
                        </span>
                      </div>
                      <span className="text-xs font-mono font-bold text-[#F4F4F5] tabular-nums">{meal.calories} kcal</span>
                    </div>
                    <p className="text-sm font-bold text-[#F4F4F5] mt-1.5">{meal.name}</p>
                    <ul className="mt-2 space-y-1 text-xs text-[#A1A1AA] list-disc list-inside">
                      {(meal.items || []).map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                    <p className="mt-2.5 text-[11px] font-mono text-[#A1A1AA] tabular-nums">
                      P:{meal.protein}g | C:{meal.carbs}g | F:{meal.fat}g
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <p className="text-xs text-[#A1A1AA]">Click "Regenerate AI Plans" after saving your Health Profile.</p>
        )}
      </Card>

      <Card
        title={latestWorkout ? `WORKOUT ROUTINE: ${latestWorkout.title}` : 'WORKOUT ROUTINE'}
        subtitle={latestWorkout ? `BMI at generation: ${latestWorkout.bmiAtGeneration} (${latestWorkout.bmiCategory})` : 'No workout plan yet'}
      >
        {latestWorkout ? (
          <div className="space-y-4">
            {latestWorkout.trainerReviewed && (
              <div className="p-3 rounded-md bg-[#14532D] border border-[#166534] text-xs text-[#4ADE80] flex items-start gap-2">
                <UserCheck className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Reviewed by {latestWorkout.overriddenBy?.name || 'Trainer'}</p>
                  {latestWorkout.trainerNotes && <p className="mt-0.5 text-[#DCFCE7]">{latestWorkout.trainerNotes}</p>}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(latestWorkout.details?.days || []).map((dayObj) => (
                <div key={dayObj.day} className="p-4 rounded-md bg-[#121214] border-[1.5px] border-[#2E2E35]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-bold font-display text-[#F4F4F5]">{dayObj.day}</span>
                    <span className="text-xs font-mono font-semibold text-[#4ADE80]">{dayObj.focus}</span>
                  </div>
                  <div className="divide-y divide-[#2E2E35]">
                    {(dayObj.exercises || []).map((ex) => {
                      const done = completedExercises.some((c) => c.name === ex.name);
                      return (
                        <div
                          key={ex.name}
                          onClick={() => toggleExercise(ex)}
                          className="py-2 flex items-center justify-between text-xs cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            {done ? (
                              <CheckSquare className="w-3.5 h-3.5 text-[#4ADE80]" />
                            ) : (
                              <Square className="w-3.5 h-3.5 text-[#A1A1AA]" />
                            )}
                            <span className={done ? 'line-through text-[#71717A]' : 'text-[#F4F4F5] font-medium'}>
                              {ex.name}
                            </span>
                          </div>
                          <span className="font-mono text-[#A1A1AA] tabular-nums">
                            {ex.sets} x {ex.reps}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <p className="text-[11px] text-[#71717A] pt-2 border-t border-[#2E2E35]">
              {latestWorkout.advisoryNote}
            </p>
          </div>
        ) : (
          <p className="text-xs text-[#A1A1AA]">No workout routine generated yet.</p>
        )}
      </Card>
    </div>
  );
}
