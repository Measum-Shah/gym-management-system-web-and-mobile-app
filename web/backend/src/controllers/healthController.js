import HealthProfile from '../models/HealthProfile.js';
import { computeHealthMetrics } from '../services/healthCalc.js';

export async function upsertHealthProfile(req, res) {
  const targetUserId = req.user.role === 'member' ? req.user._id : (req.body.userId || req.user._id);
  const { age, gender, heightCm, weightKg, goal, activityLevel = 'moderate' } = req.body;

  const metrics = computeHealthMetrics({
    age: Number(age),
    gender,
    heightCm: Number(heightCm),
    weightKg: Number(weightKg),
    goal,
    activityLevel,
  });

  const profile = await HealthProfile.findOneAndUpdate(
    { userId: targetUserId },
    {
      userId: targetUserId,
      age: Number(age),
      gender,
      heightCm: Number(heightCm),
      weightKg: Number(weightKg),
      goal,
      activityLevel,
      bmi: metrics.bmi,
      bmiCategory: metrics.bmiCategory,
      bmr: metrics.bmr,
      tdee: metrics.tdee,
      calorieTarget: metrics.calorieTarget,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  res.json({ profile, macros: metrics.macros });
}

export async function getHealthProfile(req, res) {
  const requestedId = req.params.userId || req.user._id;
  if (req.user.role === 'member' && requestedId.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Members can only view their own health profile' });
  }

  const profile = await HealthProfile.findOne({ userId: requestedId });
  if (!profile) {
    return res.json({ profile: null, macros: null });
  }

  const metrics = computeHealthMetrics(profile);
  res.json({ profile, macros: metrics.macros });
}
