import mongoose from 'mongoose';

const attendanceSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    checkIn: { type: Date, required: true, default: Date.now },
    checkOut: { type: Date, default: null },
    durationMinutes: { type: Number, default: 0 },
    method: { type: String, enum: ['manual', 'qr_code'], default: 'manual' },
  },
  { timestamps: true }
);

attendanceSchema.index({ userId: 1, checkIn: -1 });

export default mongoose.model('Attendance', attendanceSchema);
