import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckSquare, Square } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/client';
import Card from '../../components/Card';
import StatusBadge from '../../components/StatusBadge';

export default function MemberOverview() {
  const { user } = useAuth();
  const [data, setData] = useState({
    membership: null,
    profile: null,
    macros: null,
    plans: null,
    attendance: [],
    adherenceAvg: 0,
  });
  const [loading, setLoading] = useState(true);
  const [checkinMsg, setCheckinMsg] = useState({ text: '', isError: false });

  const loadOverview = async () => {
    try {
      const [memRes, profRes, planRes, attRes, adhRes] = await Promise.all([
        api.get(`/memberships/${user.id || user._id}`),
        api.get('/health-profile'),
        api.get('/ai/plans'),
        api.get('/attendance'),
        api.get('/adherence'),
      ]);
      setData({
        membership: memRes.data.current,
        profile: profRes.data.profile,
        macros: profRes.data.macros,
        plans: planRes.data,
        attendance: attRes.data.attendance || [],
        adherenceAvg: adhRes.data.averageAdherence || 0,
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) loadOverview();
  }, [user]);

  const openSession = data.attendance.find((a) => !a.checkOut);

  const handleQuickCheck = async () => {
    setCheckinMsg({ text: '', isError: false });
    try {
      if (openSession) {
        await api.post('/attendance/checkout', {});
        setCheckinMsg({ text: 'Checked out successfully.', isError: false });
      } else {
        await api.post('/attendance/checkin', {});
        setCheckinMsg({ text: 'Checked in successfully.', isError: false });
      }
      await loadOverview();
    } catch (err) {
      setCheckinMsg({ text: err.response?.data?.message || 'Action failed', isError: true });
    }
  };

  if (loading) return <p className="text-sm font-mono text-[#A1A1AA]">Loading your workspace...</p>;

  const daysLeft = data.membership?.endDate
    ? Math.max(0, Math.ceil((new Date(data.membership.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : null;

  const filledBlocks = Math.round((data.adherenceAvg / 100) * 6);
  const workoutDays = data.plans?.latestWorkout?.details?.days || [];
  const todayExercises = workoutDays[0]?.exercises || [];

  return (
    <div className="space-y-6">
      {/* Hero Heading Row matching mockup */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pt-1">
        <div>
          <h2 className="text-4xl sm:text-5xl font-extrabold font-display uppercase tracking-tight text-[#F4F4F5] leading-none">
            YOUR FITNESS.{' '}
            <span className="inline-block px-3.5 py-0.5 bg-[#22C55E] text-[#121214] rounded-full">
              OPTIMIZED
            </span>{' '}
            DAILY.
          </h2>
          <p className="text-xs font-mono text-[#A1A1AA] mt-2">
            WELCOME, {user?.name?.toUpperCase()}
            {user?.assignedTrainerId?.name ? ` · TRAINER: ${user.assignedTrainerId.name.toUpperCase()}` : ''}
          </p>
        </div>
        <div className="flex flex-col sm:items-end gap-1.5">
          <button
            onClick={handleQuickCheck}
            className={`px-5 py-2.5 rounded-md text-xs font-mono font-bold uppercase tracking-wider transition-colors ${
              openSession
                ? 'bg-[#EA580C] hover:bg-[#F97316] text-[#121214]'
                : 'bg-[#22C55E] hover:bg-[#4ADE80] text-[#121214]'
            }`}
          >
            {openSession ? 'Check Out Now' : 'Quick Check-In'}
          </button>
          {checkinMsg.text && (
            <span className={`text-xs font-mono ${checkinMsg.isError ? 'text-[#F87171]' : 'text-[#4ADE80]'}`}>
              {checkinMsg.text}
            </span>
          )}
        </div>
      </div>

      {/* 4 KPI Cards matching mockup */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#A1A1AA]">BMI</span>
          <div className="mt-2">
            <span className="text-3xl font-bold font-mono text-[#F4F4F5] tabular-nums">
              {data.profile ? data.profile.bmi : '--'}
            </span>
          </div>
          <div className="mt-2.5">
            {data.profile ? (
              <StatusBadge label={data.profile.bmiCategory} />
            ) : (
              <span className="text-xs font-mono text-[#71717A]">COMPLETE PROFILE</span>
            )}
          </div>
        </Card>

        <Card>
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#A1A1AA]">DAILY TARGET</span>
          <div className="mt-2">
            <span className="text-3xl font-bold font-mono text-[#F4F4F5] tabular-nums">
              {data.profile ? `${data.profile.calorieTarget} kcal` : '--'}
            </span>
          </div>
          <p className="text-xs font-mono text-[#A1A1AA] mt-2.5 tabular-nums">
            {data.macros
              ? `${data.macros.proteinGrams}g P · ${data.macros.carbsGrams}g C · ${data.macros.fatGrams}g F`
              : 'CALCULATED FROM BMR'}
          </p>
        </Card>

        <Card>
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#A1A1AA]">PLAN TIER</span>
          <div className="mt-2">
            <span className="text-2xl font-bold font-display text-[#F4F4F5] truncate block">
              {data.membership?.planType || 'No Plan'}
            </span>
          </div>
          <div className="mt-2.5">
            {daysLeft !== null ? (
              <span className="inline-block px-2.5 py-0.5 rounded bg-[#16A34A] text-[#121214] text-[11px] font-mono font-bold uppercase">
                {daysLeft} DAYS LEFT
              </span>
            ) : (
              <StatusBadge label={data.membership?.status || 'Pending'} />
            )}
          </div>
        </Card>

        <Card>
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#A1A1AA]">WEEKLY ADHERENCE</span>
          <div className="mt-2">
            <span className="text-3xl font-bold font-mono text-[#F4F4F5] tabular-nums">{data.adherenceAvg}%</span>
          </div>
          {/* 6-segment adherence bar matching mockup */}
          <div className="mt-3 grid grid-cols-6 gap-1.5">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <div
                key={idx}
                className={`h-3.5 rounded-sm ${idx < filledBlocks ? 'bg-[#22C55E]' : 'bg-[#14532D]/50 border border-[#166534]'}`}
              />
            ))}
          </div>
        </Card>
      </div>

      {/* Diet Plan & Workout Routine Grid matching mockup */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card
          title="DIET PLAN"
          action={
            <Link to="/member/plans" className="text-xs font-mono font-semibold text-[#4ADE80] hover:underline">
              FULL PLAN →
            </Link>
          }
        >
          {data.plans?.latestDiet ? (
            <div className="space-y-2.5">
              {(data.plans.latestDiet.details?.meals || []).map((m, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between px-4 py-3 rounded-lg bg-[#222228]/60 border border-[#2E2E35]"
                >
                  <span className="text-sm font-semibold text-[#F4F4F5]">{m.slot}</span>
                  <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                    <span className="px-2.5 py-1 rounded bg-[#16A34A] text-[#121214] font-bold">
                      {m.calories} kcal
                    </span>
                    <span className="px-2.5 py-1 rounded bg-[#EA580C] text-[#121214] font-bold">
                      {m.protein}g PRO
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#A1A1AA]">
              Update your <Link to="/member/health" className="text-[#4ADE80] underline">Health Profile</Link> to generate your personalized diet plan.
            </p>
          )}
        </Card>

        <Card
          title="WORKOUT ROUTINE"
          action={
            <Link to="/member/plans" className="text-xs font-mono font-semibold text-[#4ADE80] hover:underline">
              LOG SESSION →
            </Link>
          }
        >
          {todayExercises.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#2E2E35] text-[#A1A1AA] font-mono uppercase">
                  <tr>
                    <th className="py-2 font-medium">EXERCISE</th>
                    <th className="py-2 font-medium text-center">SETS</th>
                    <th className="py-2 font-medium text-center">REPS</th>
                    <th className="py-2 font-medium text-right">DONE</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2E2E35]">
                  {todayExercises.map((ex, i) => (
                    <tr key={i}>
                      <td className="py-2.5 font-medium text-[#F4F4F5]">{ex.name}</td>
                      <td className="py-2.5 font-mono text-center tabular-nums text-[#F4F4F5]">{ex.sets}</td>
                      <td className="py-2.5 font-mono text-center tabular-nums text-[#F4F4F5]">{ex.reps}</td>
                      <td className="py-2.5 text-right">
                        <Link to="/member/plans" className="inline-block text-[#A1A1AA] hover:text-[#22C55E]">
                          {i < 2 ? <CheckSquare className="w-4 h-4 text-[#22C55E]" /> : <Square className="w-4 h-4" />}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-[#A1A1AA]">Generate your workout routine from the AI Plans page.</p>
          )}
        </Card>
      </div>
    </div>
  );
}
