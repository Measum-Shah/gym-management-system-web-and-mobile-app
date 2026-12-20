const ACTIVITY_MULTIPLIERS = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

const GOAL_CALORIE_DELTAS = {
  fat_loss: -450,
  muscle_gain: 350,
  maintenance: 0,
  endurance: 150,
};

const MACRO_RATIOS = {
  fat_loss: { protein: 0.35, carbs: 0.35, fat: 0.30 },
  muscle_gain: { protein: 0.30, carbs: 0.45, fat: 0.25 },
  maintenance: { protein: 0.30, carbs: 0.40, fat: 0.30 },
  endurance: { protein: 0.25, carbs: 0.50, fat: 0.25 },
};

/**
 * Compute BMI, category, Mifflin-St Jeor BMR, TDEE, calorie target, and macros.
 */
export function computeHealthMetrics({ age, gender, heightCm, weightKg, activityLevel = 'moderate', goal = 'maintenance' }) {
  const heightM = heightCm / 100;
  const bmi = Number((weightKg / (heightM * heightM)).toFixed(1));

  let bmiCategory = 'Normal';
  if (bmi < 18.5) bmiCategory = 'Underweight';
  else if (bmi < 25) bmiCategory = 'Normal';
  else if (bmi < 30) bmiCategory = 'Overweight';
  else bmiCategory = 'Obese';

  const baseBmr = 10 * weightKg + 6.25 * heightCm - 5 * age;
  const bmr = Math.round(gender === 'female' ? baseBmr - 161 : baseBmr + 5);
  const multiplier = ACTIVITY_MULTIPLIERS[activityLevel] || 1.55;
  const tdee = Math.round(bmr * multiplier);
  const delta = GOAL_CALORIE_DELTAS[goal] ?? 0;
  const calorieTarget = Math.max(1200, tdee + delta);

  const ratio = MACRO_RATIOS[goal] || MACRO_RATIOS.maintenance;
  const macros = {
    proteinGrams: Math.round((calorieTarget * ratio.protein) / 4),
    carbsGrams: Math.round((calorieTarget * ratio.carbs) / 4),
    fatGrams: Math.round((calorieTarget * ratio.fat) / 9),
  };

  return { bmi, bmiCategory, bmr, tdee, calorieTarget, macros };
}
