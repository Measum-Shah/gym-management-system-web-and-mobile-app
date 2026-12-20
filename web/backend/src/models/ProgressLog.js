import mongoose from 'mongoose';

const progressLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    weightKg: { type: Number, required: true, min: 25, max: 300 },
    bodyFatPercent: { type: Number, min: 3, max: 60, default: null },
    date: { type: Date, default: Date.now },
    notes: { type: String, default: '' },
    trainerFeedback: { type: String, default: '' },
    recordedBy: { type: String, enum: ['member', 'trainer'], default: 'member' },
  },
  { timestamps: true }
);

progressLogSchema.index({ userId: 1, date: 1 });

export default mongoose.model('ProgressLog', progressLogSchema);
