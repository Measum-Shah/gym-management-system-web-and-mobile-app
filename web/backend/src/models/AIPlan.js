import mongoose from 'mongoose';

const aiPlanSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['diet', 'workout'], required: true },
    title: { type: String, default: '' },
    calorieTarget: { type: Number, default: 2000 },
    macros: {
      proteinGrams: { type: Number, default: 0 },
      carbsGrams: { type: Number, default: 0 },
      fatGrams: { type: Number, default: 0 },
    },
    bmiAtGeneration: { type: Number, default: 0 },
    bmiCategory: { type: String, default: '' },
    goal: { type: String, default: '' },
    details: { type: mongoose.Schema.Types.Mixed, required: true },
    advisoryNote: {
      type: String,
      default: 'BMI and AI plans are advisory fitness guides, not medical diagnoses. Consult a trainer for personalized adjustments.',
    },
    trainerReviewed: { type: Boolean, default: false },
    trainerNotes: { type: String, default: '' },
    overriddenBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    generatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

aiPlanSchema.index({ userId: 1, type: 1, generatedAt: -1 });

export default mongoose.model('AIPlan', aiPlanSchema);
