import HealthProfile from '../models/HealthProfile.js';
import AIPlan from '../models/AIPlan.js';
import ProgressLog from '../models/ProgressLog.js';
import Attendance from '../models/Attendance.js';
import Membership from '../models/Membership.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import { computeHealthMetrics } from '../services/healthCalc.js';
import { getAIRecommendation, getWeightForecast, getChurnPredictions } from '../services/aiService.js';

export async function generateRecommendations(req, res) {
  const body = req.body || {};
  const targetUserId = req.user.role === 'member' ? req.user._id : (body.userId || req.user._id);
  const profile = await HealthProfile.findOne({ userId: targetUserId });
  if (!profile) {
    return res.status(400).json({ message: 'Please save your health profile first before generating AI plans.' });
  }

  const metrics = computeHealthMetrics(profile);
  const aiResult = await getAIRecommendation({
    bmiCategory: profile.bmiCategory,
    goal: profile.goal,
    calorieTarget: profile.calorieTarget,
  });

  const [dietPlan, workoutPlan] = await Promise.all([
    AIPlan.create({
      userId: targetUserId,
      type: 'diet',
      title: aiResult.diet.title,
      calorieTarget: profile.calorieTarget,
      macros: metrics.macros,
      bmiAtGeneration: profile.bmi,
      bmiCategory: profile.bmiCategory,
      goal: profile.goal,
      details: { meals: aiResult.diet.meals, similarityScore: aiResult.diet.similarityScore },
    }),
    AIPlan.create({
      userId: targetUserId,
      type: 'workout',
      title: aiResult.workout.title,
      calorieTarget: profile.calorieTarget,
      macros: metrics.macros,
      bmiAtGeneration: profile.bmi,
      bmiCategory: profile.bmiCategory,
      goal: profile.goal,
      details: { days: aiResult.workout.days, similarityScore: aiResult.workout.similarityScore },
    }),
  ]);

  res.status(201).json({
    source: aiResult.source,
    dietPlan,
    workoutPlan,
  });
}

export async function getPlans(req, res) {
  const requestedId = req.query.userId || req.user._id;
  if (req.user.role === 'member' && requestedId.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Access denied' });
  }

  const plans = await AIPlan.find({ userId: requestedId })
    .populate('overriddenBy', 'name specialty')
    .sort({ generatedAt: -1 })
    .limit(20);

  const latestDiet = plans.find((p) => p.type === 'diet') || null;
  const latestWorkout = plans.find((p) => p.type === 'workout') || null;

  res.json({ latestDiet, latestWorkout, history: plans });
}

export async function overridePlan(req, res) {
  const { id } = req.params;
  const { title, calorieTarget, macros, details, trainerNotes } = req.body;

  const plan = await AIPlan.findById(id);
  if (!plan) return res.status(404).json({ message: 'AI Plan not found' });

  if (title !== undefined) plan.title = title;
  if (calorieTarget !== undefined) plan.calorieTarget = Number(calorieTarget);
  if (macros !== undefined) plan.macros = macros;
  if (details !== undefined) plan.details = details;
  if (trainerNotes !== undefined) plan.trainerNotes = trainerNotes;
  plan.trainerReviewed = true;
  plan.overriddenBy = req.user._id;

  await plan.save();
  await Notification.create({
    userId: plan.userId,
    title: 'Plan Updated by Trainer',
    message: `Your ${plan.type} plan was reviewed and customized by ${req.user.name}.`,
    type: 'plan_update',
  });

  const updated = await AIPlan.findById(plan._id).populate('overriddenBy', 'name specialty');
  res.json({ plan: updated });
}

export async function getProgressForecast(req, res) {
  const requestedId = req.params.userId || req.user._id;
  if (req.user.role === 'member' && requestedId.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Access denied' });
  }

  const logs = await ProgressLog.find({ userId: requestedId }).sort({ date: 1 }).lean();
  const forecast = await getWeightForecast(logs);
  res.json({ logs, forecast });
}

export async function getAdminInsights(req, res) {
  const now = new Date();
  const day7 = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const day15 = new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000);
  const day30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [members, attendances, memberships] = await Promise.all([
    User.find({ role: 'member', status: 'active' }).lean(),
    Attendance.find({ checkIn: { $gte: day30 } }).lean(),
    Membership.find({}).sort({ createdAt: -1 }).lean(),
  ]);

  const latestMembership = new Map();
  for (const m of memberships) {
    const k = m.userId.toString();
    if (!latestMembership.has(k)) latestMembership.set(k, m);
  }

  const memberInputs = members.map((u) => {
    const uid = u._id.toString();
    const userAtt = attendances.filter((a) => a.userId.toString() === uid);
    const last7 = userAtt.filter((a) => new Date(a.checkIn) >= day7).length;
    const last15 = userAtt.filter((a) => new Date(a.checkIn) >= day15).length;
    const prev15 = userAtt.filter((a) => new Date(a.checkIn) < day15).length;
    const accountAgeDays = Math.floor((now.getTime() - new Date(u.createdAt).getTime()) / (1000 * 60 * 60 * 24));

    const lastCheckin = userAtt.length
      ? Math.max(...userAtt.map((a) => new Date(a.checkIn).getTime()))
      : new Date(u.createdAt).getTime();
    const daysSinceLastCheckin = Math.floor((now.getTime() - lastCheckin) / (1000 * 60 * 60 * 24));
    const mem = latestMembership.get(uid);
    const daysUntilExpiry = mem && mem.endDate
      ? Math.ceil((new Date(mem.endDate).getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
      : 0;

    return {
      userId: uid,
      name: u.name,
      accountAgeDays,
      daysSinceLastCheckin,
      checkinsLast7Days: last7,
      checkinsLast15Days: last15,
      checkinsPrev15Days: prev15,
      daysUntilExpiry,
      membershipStatus: mem ? mem.status : 'Pending',
    };
  });

  const churnPredictions = await getChurnPredictions(memberInputs);

  // Peak hours calculation (0-23)
  const hourCounts = Array.from({ length: 24 }, (_, hour) => ({
    hour: `${String(hour).padStart(2, '0')}:00`,
    checkins: 0,
  }));
  for (const a of attendances) {
    const h = new Date(a.checkIn).getHours();
    if (hourCounts[h]) hourCounts[h].checkins += 1;
  }

  res.json({
    churnPredictions,
    peakHours: hourCounts.filter((_, i) => i >= 5 && i <= 22),
  });
}

export async function fitnessAssistant(req, res) {
  const { question = '' } = req.body;
  const q = question.toLowerCase();
  const [profile, plans, membership] = await Promise.all([
    HealthProfile.findOne({ userId: req.user._id }).lean(),
    AIPlan.find({ userId: req.user._id }).sort({ generatedAt: -1 }).limit(4).lean(),
    Membership.findOne({ userId: req.user._id }).sort({ createdAt: -1 }).lean(),
  ]);

  const diet = plans.find((p) => p.type === 'diet');
  const workout = plans.find((p) => p.type === 'workout');

  let answer = '';
  if (q.includes('calorie') || q.includes('bmi') || q.includes('macro') || q.includes('protein')) {
    if (profile) {
      const m = computeHealthMetrics(profile).macros;
      answer = `Your current BMI is ${profile.bmi} (${profile.bmiCategory}). Your daily target is ${profile.calorieTarget} kcal (Protein: ${m.proteinGrams}g, Carbs: ${m.carbsGrams}g, Fat: ${m.fatGrams}g) aligned with your ${profile.goal.replace('_', ' ')} goal.`;
    } else {
      answer = 'Please complete your Health Profile first so I can calculate your BMI, daily calorie target, and macros.';
    }
  } else if (q.includes('diet') || q.includes('meal') || q.includes('eat') || q.includes('food')) {
    if (diet && diet.details?.meals) {
      const mealSummary = diet.details.meals.map((m) => `${m.slot}: ${m.name} (${m.calories} kcal)`).join('; ');
      answer = `Your active diet plan (${diet.title}) includes: ${mealSummary}.`;
    } else {
      answer = 'No diet plan has been generated yet. Visit the AI Plans page and click Generate AI Plans.';
    }
  } else if (q.includes('workout') || q.includes('exercise') || q.includes('routine') || q.includes('train')) {
    if (workout && workout.details?.days) {
      const daySummary = workout.details.days.map((d) => `${d.day} (${d.focus})`).join(', ');
      answer = `Your active workout plan (${workout.title}) covers: ${daySummary}. Remember to log completed sets in the Adherence Tracker.`;
    } else {
      answer = 'No workout plan found yet. Generate your personalized routine from the AI Plans section.';
    }
  } else if (q.includes('membership') || q.includes('expire') || q.includes('renew') || q.includes('fee')) {
    if (membership) {
      const end = membership.endDate ? new Date(membership.endDate).toLocaleDateString() : 'N/A';
      answer = `Your ${membership.planType} membership is currently ${membership.status} (valid until ${end}).`;
    } else {
      answer = 'You do not have an active membership yet. Go to Membership & Fees to choose a package.';
    }
  } else {
    answer = 'I can help with your BMI, calorie & macro targets, active diet meals, workout split, and membership status. Ask me about any of these.';
  }

  res.json({ answer });
}
