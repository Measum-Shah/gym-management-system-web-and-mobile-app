import mongoose from 'mongoose';

const adherenceLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    dateKey: { type: String, required: true }, // YYYY-MM-DD
    completedMeals: [{ type: String }],
    completedExercises: [
      {
        name: { type: String, required: true },
        setsDone: { type: Number, default: 0 },
        repsDone: { type: Number, default: 0 },
        weightUsedKg: { type: Number, default: 0 },
      },
    ],
    totalPlannedItems: { type: Number, default: 1 },
    adherencePercent: { type: Number, default: 0, min: 0, max: 100 },
  },
  { timestamps: true }
);

adherenceLogSchema.index({ userId: 1, dateKey: 1 }, { unique: true });

export default mongoose.model('AdherenceLog', adherenceLogSchema);
