import axios from 'axios';

const AI_URL = process.env.AI_ENGINE_URL || 'http://127.0.0.1:8001';

/**
 * Fallback deterministic plan generator when Python AI engine is offline.
 */
function fallbackRecommend({ bmiCategory, goal, calorieTarget }) {
  const isGain = goal === 'muscle_gain' || bmiCategory === 'Underweight';
  const isLoss = goal === 'fat_loss' || bmiCategory === 'Overweight' || bmiCategory === 'Obese';

  const dietTitle = isLoss
    ? 'High-Protein Calorie Deficit Plan'
    : isGain
      ? 'Clean Lean Muscle Surplus Plan'
      : 'Balanced Performance Maintenance';

  const meals = [
    {
      slot: 'Breakfast',
      name: isGain ? 'Protein Oats & Peanut Butter' : 'Egg White Omelette & Oats',
      items: isGain
        ? ['80g rolled oats', '1 banana', '1 tbsp peanut butter', '3 eggs']
        : ['3 egg whites + 1 whole egg', '45g rolled oats', 'Berries'],
      calories: Math.round(calorieTarget * 0.25),
      protein: Math.round((calorieTarget * 0.25 * 0.3) / 4),
      carbs: Math.round((calorieTarget * 0.25 * 0.45) / 4),
      fat: Math.round((calorieTarget * 0.25 * 0.25) / 9),
    },
    {
      slot: 'Lunch',
      name: 'Grilled Chicken, Rice & Greens',
      items: ['170g grilled chicken breast', '150g cooked rice', 'Mixed salad + olive oil'],
      calories: Math.round(calorieTarget * 0.33),
      protein: Math.round((calorieTarget * 0.33 * 0.35) / 4),
      carbs: Math.round((calorieTarget * 0.33 * 0.4) / 4),
      fat: Math.round((calorieTarget * 0.33 * 0.25) / 9),
    },
    {
      slot: 'Snack',
      name: 'Greek Yogurt & Nuts',
      items: ['170g Greek yogurt', '15g almonds', '1 apple'],
      calories: Math.round(calorieTarget * 0.14),
      protein: Math.round((calorieTarget * 0.14 * 0.3) / 4),
      carbs: Math.round((calorieTarget * 0.14 * 0.4) / 4),
      fat: Math.round((calorieTarget * 0.14 * 0.3) / 9),
    },
    {
      slot: 'Dinner',
      name: 'Baked Fish & Sweet Potato',
      items: ['170g white fish or salmon', '150g sweet potato', 'Steamed broccoli'],
      calories: Math.round(calorieTarget * 0.28),
      protein: Math.round((calorieTarget * 0.28 * 0.35) / 4),
      carbs: Math.round((calorieTarget * 0.28 * 0.4) / 4),
      fat: Math.round((calorieTarget * 0.28 * 0.25) / 9),
    },
  ];

  const workoutTitle = isLoss
    ? 'Fat Loss & Metabolic Conditioning'
    : isGain
      ? '4-Day Hypertrophy & Strength Split'
      : 'Balanced Athletic Fitness';

  const days = [
    {
      day: 'Monday',
      focus: 'Upper Body Strength',
      exercises: [
        { name: 'Dumbbell Bench Press', sets: 3, reps: '10-12' },
        { name: 'Lat Pulldown', sets: 3, reps: '10-12' },
        { name: 'Overhead Press', sets: 3, reps: '10' },
      ],
    },
    {
      day: 'Wednesday',
      focus: 'Lower Body & Core',
      exercises: [
        { name: 'Goblet Squat', sets: 4, reps: '10' },
        { name: 'Romanian Deadlift', sets: 3, reps: '10' },
        { name: 'Plank Hold', sets: 3, reps: '45s' },
      ],
    },
    {
      day: 'Friday',
      focus: isLoss ? 'HIIT & Conditioning' : 'Full Body Hypertrophy',
      exercises: [
        { name: 'Incline Treadmill / Row', sets: 1, reps: '20 min' },
        { name: 'Seated Cable Row', sets: 3, reps: '12' },
        { name: 'Walking Lunges', sets: 3, reps: '12/leg' },
      ],
    },
  ];

  return {
    diet: { title: dietTitle, similarityScore: 0.92, meals },
    workout: { title: workoutTitle, similarityScore: 0.91, days },
  };
}

/**
 * Call Python AI Engine for diet & workout recommendation, with Node fallback.
 */
export async function getAIRecommendation(payload) {
  try {
    const { data } = await axios.post(`${AI_URL}/recommend`, payload, { timeout: 2500 });
    return { ...data, source: 'python-sklearn' };
  } catch {
    return { ...fallbackRecommend(payload), source: 'node-fallback' };
  }
}

/**
 * Call Python AI Engine for linear regression weight trend forecast.
 */
export async function getWeightForecast(logs) {
  if (logs.length < 2) {
    return { hasEnoughData: false, weeklyRateKg: 0, forecast: [] };
  }
  const firstTime = new Date(logs[0].date).getTime();
  const formatted = logs.map((l) => ({
    dayOffset: (new Date(l.date).getTime() - firstTime) / (1000 * 60 * 60 * 24),
    weightKg: l.weightKg,
  }));

  try {
    const { data } = await axios.post(`${AI_URL}/forecast-weight`, { logs: formatted }, { timeout: 2500 });
    return data;
  } catch {
    const n = formatted.length;
    const sumX = formatted.reduce((s, p) => s + p.dayOffset, 0);
    const sumY = formatted.reduce((s, p) => s + p.weightKg, 0);
    const sumXY = formatted.reduce((s, p) => s + p.dayOffset * p.weightKg, 0);
    const sumXX = formatted.reduce((s, p) => s + p.dayOffset * p.dayOffset, 0);
    const denom = n * sumXX - sumX * sumX || 1;
    const slope = (n * sumXY - sumX * sumY) / denom;
    const intercept = (sumY - slope * sumX) / n;
    const lastDay = formatted[formatted.length - 1].dayOffset;
    const forecast = [1, 2, 3, 4].map((w) => ({
      week: w,
      dayOffset: lastDay + w * 7,
      predictedWeightKg: Number((slope * (lastDay + w * 7) + intercept).toFixed(1)),
    }));
    return {
      hasEnoughData: true,
      weeklyRateKg: Number((slope * 7).toFixed(2)),
      forecast,
    };
  }
}

/**
 * Call Python AI Engine for churn risk prediction.
 */
export async function getChurnPredictions(members) {
  try {
    const { data } = await axios.post(`${AI_URL}/churn-score`, { members }, { timeout: 2500 });
    return data.predictions;
  } catch {
    return members
      .map((m) => {
        let score = 0;
        const reasons = [];
        let pattern = 'Regular';

        if ((m.accountAgeDays ?? 30) < 7) {
          pattern = 'New';
          reasons.push('New member (establishing 7-day routine)');
          return {
            userId: m.userId,
            name: m.name,
            riskScore: 0,
            riskLevel: 'Low',
            pattern,
            checkinsLast7Days: m.checkinsLast7Days ?? 0,
            checkinsLast15Days: m.checkinsLast15Days ?? 0,
            reasons,
          };
        }

        const c7 = m.checkinsLast7Days ?? 0;
        const c15 = m.checkinsLast15Days ?? 0;
        const p15 = m.checkinsPrev15Days ?? 0;

        if (c7 >= 3) {
          pattern = 'Regular';
        } else if (c7 >= 1) {
          pattern = 'Light';
          score += 15;
          reasons.push(`Light attendance (${c7} check-in${c7 > 1 ? 's' : ''} in last 7 days)`);
        } else if (c15 >= 1) {
          pattern = 'Irregular';
          score += 35;
          reasons.push(`Irregular pattern (0 in last 7 days, ${c15} in last 15 days)`);
        } else if ((m.accountAgeDays ?? 30) >= 15) {
          pattern = 'Inactive';
          score += 55;
          reasons.push('No check-ins in the last 15 days');
        }

        if (p15 >= 4 && c15 < p15 * 0.4) {
          score += 20;
          reasons.push('15-day attendance dropped compared to prior 15 days');
        }

        if (m.membershipStatus === 'Expired') {
          score += 25;
          reasons.push('Membership expired');
        } else if (m.daysUntilExpiry > 0 && m.daysUntilExpiry <= 7) {
          score += 10;
          reasons.push(`Membership expires in ${m.daysUntilExpiry} days`);
        }

        score = Math.min(100, score);
        const riskLevel = score >= 65 ? 'High' : score >= 35 ? 'Medium' : 'Low';
        return {
          userId: m.userId,
          name: m.name,
          riskScore: score,
          riskLevel,
          pattern,
          checkinsLast7Days: c7,
          checkinsLast15Days: c15,
          reasons,
        };
      })
      .sort((a, b) => b.riskScore - a.riskScore);
  }
}
