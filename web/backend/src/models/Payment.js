import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    membershipId: { type: mongoose.Schema.Types.ObjectId, ref: 'Membership', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true, min: 0 },
    method: {
      type: String,
      enum: ['card', 'cash', 'bank_transfer', 'online'],
      default: 'card',
    },
    receiptNumber: { type: String, required: true, unique: true },
    proofImage: { type: String, default: '' },
    status: {
      type: String,
      enum: ['pending_verification', 'paid', 'rejected', 'refunded'],
      default: 'paid',
    },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    verifiedAt: { type: Date, default: null },
    notes: { type: String, default: '' },
    paidAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

paymentSchema.index({ userId: 1, paidAt: -1 });

export default mongoose.model('Payment', paymentSchema);
