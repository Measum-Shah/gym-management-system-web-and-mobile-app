import mongoose from 'mongoose';
import crypto from 'crypto';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['member', 'trainer', 'admin'], default: 'member' },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    phone: { type: String, trim: true, default: '' },
    specialty: { type: String, trim: true, default: '' },
    assignedTrainerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    memberCode: { type: String, unique: true, sparse: true },
  },
  { timestamps: true }
);

userSchema.pre('save', function () {
  if (!this.memberCode && this.role === 'member') {
    const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
    this.memberCode = `SG-${suffix}`;
  }
});

export default mongoose.model('User', userSchema);
