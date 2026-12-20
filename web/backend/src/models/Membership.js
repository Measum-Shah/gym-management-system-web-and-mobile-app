import mongoose from 'mongoose';

const membershipSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    packageId: { type: mongoose.Schema.Types.ObjectId, ref: 'Package', default: null },
    planType: { type: String, required: true, trim: true },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    status: {
      type: String,
      enum: ['Pending', 'Active', 'Expiring Soon', 'Expired', 'Frozen'],
      default: 'Pending',
    },
    frozenAt: { type: Date, default: null },
  },
  { timestamps: true }
);

membershipSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model('Membership', membershipSchema);
