import mongoose from 'mongoose';

const healthProfileSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    age: { type: Number, required: true, min: 13, max: 100 },
    gender: { type: String, enum: ['male', 'female'], required: true },
    heightCm: { type: Number, required: true, min: 100, max: 250 },
    weightKg: { type: Number, required: true, min: 25, max: 300 },
    bmi: { type: Number, required: true },
    bmiCategory: {
      type: String,
      enum: ['Underweight', 'Normal', 'Overweight', 'Obese'],
      required: true,
    },
    bmr: { type: Number, required: true },
    tdee: { type: Number, required: true },
    calorieTarget: { type: Number, required: true },
    goal: {
      type: String,
      enum: ['fat_loss', 'muscle_gain', 'maintenance', 'endurance'],
      required: true,
    },
    activityLevel: {
      type: String,
      enum: ['sedentary', 'light', 'moderate', 'active', 'very_active'],
      default: 'moderate',
    },
  },
  { timestamps: true }
);

export default mongoose.model('HealthProfile', healthProfileSchema);
