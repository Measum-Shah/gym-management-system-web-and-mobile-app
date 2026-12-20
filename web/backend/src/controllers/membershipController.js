import crypto from 'crypto';
import Package from '../models/Package.js';
import Membership from '../models/Membership.js';
import Payment from '../models/Payment.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { syncMembershipStatuses } from '../services/membershipService.js';

export async function listPackages(_req, res) {
  const packages = await Package.find({ isActive: true }).sort({ price: 1 });
  res.json({ packages });
}

export async function createPackage(req, res) {
  const pkg = await Package.create(req.body);
  res.status(201).json({ package: pkg });
}

export async function updatePackage(req, res) {
  const pkg = await Package.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!pkg) return res.status(404).json({ message: 'Package not found' });
  res.json({ package: pkg });
}

export async function getMembershipByUser(req, res) {
  const requestedId = req.params.id;
  if (req.user.role === 'member' && requestedId !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Access denied' });
  }
  await syncMembershipStatuses(requestedId);
  const memberships = await Membership.find({ userId: requestedId })
    .populate('packageId')
    .sort({ createdAt: -1 });
  res.json({ current: memberships[0] || null, history: memberships });
}

export async function createOrRenewMembership(req, res) {
  const targetUserId = req.user.role === 'member' ? req.user._id : (req.body.userId || req.user._id);
  const { packageId, planType } = req.body;

  let pkg = null;
  if (packageId) {
    pkg = await Package.findById(packageId);
    if (!pkg) return res.status(404).json({ message: 'Selected package not found' });
  }

  const membership = await Membership.create({
    userId: targetUserId,
    packageId: pkg ? pkg._id : null,
    planType: pkg ? pkg.name : (planType || 'Monthly Standard'),
    status: 'Pending',
    startDate: null,
    endDate: null,
  });

  res.status(201).json({ membership });
}

export async function updateMembershipStatus(req, res) {
  const { id } = req.params;
  const { action } = req.body;
  const membership = await Membership.findById(id).populate('packageId');
  if (!membership) return res.status(404).json({ message: 'Membership not found' });

  if (action === 'freeze') {
    membership.status = 'Frozen';
    membership.frozenAt = new Date();
  } else if (action === 'unfreeze') {
    membership.status = 'Active';
    membership.frozenAt = null;
  } else if (action === 'activate') {
    const days = membership.packageId?.durationDays || 30;
    const start = new Date();
    const end = new Date(start.getTime() + days * 24 * 60 * 60 * 1000);
    membership.startDate = start;
    membership.endDate = end;
    membership.status = 'Active';
  }

  await membership.save();
  res.json({ membership });
}

export async function recordPayment(req, res) {
  const isMember = req.user.role === 'member';
  const targetUserId = isMember ? req.user._id : (req.body.userId || req.user._id);
  const { membershipId, packageId, amount, method = 'card', proofImage = '', notes = '' } = req.body;

  let membership = membershipId ? await Membership.findById(membershipId).populate('packageId') : null;
  let pkg = packageId ? await Package.findById(packageId) : membership?.packageId;

  if (isMember && !proofImage) {
    return res.status(400).json({ message: 'Please attach a transaction receipt image.' });
  }

  // For member submissions, create a fresh pending membership record if needed or reuse pending
  if (!membership && pkg) {
    membership = await Membership.create({
      userId: targetUserId,
      packageId: pkg._id,
      planType: pkg.name,
      status: 'Pending',
    });
  } else if (isMember && pkg && membership) {
    membership = await Membership.create({
      userId: targetUserId,
      packageId: pkg._id,
      planType: pkg.name,
      status: 'Pending',
    });
  }

  if (!membership) {
    return res.status(400).json({ message: 'Membership or packageId is required' });
  }

  const now = new Date();
  const receiptNumber = `RCP-${Date.now().toString().slice(-6)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

  if (isMember) {
    const payment = await Payment.create({
      membershipId: membership._id,
      userId: targetUserId,
      amount: Number(amount ?? pkg?.price ?? 0),
      method,
      proofImage,
      status: 'pending_verification',
      receiptNumber,
      notes,
      paidAt: now,
    });
    return res.status(201).json({ payment, membership, pendingVerification: true });
  }

  // Admin front-desk payment activates immediately
  const days = pkg?.durationDays || 30;
  const baseDate = membership.endDate && new Date(membership.endDate) > now ? new Date(membership.endDate) : now;
  const newEndDate = new Date(baseDate.getTime() + days * 24 * 60 * 60 * 1000);

  if (!membership.startDate) membership.startDate = now;
  membership.endDate = newEndDate;
  membership.status = 'Active';
  membership.frozenAt = null;
  await membership.save();

  if (pkg && !pkg.includesTrainer) {
    await User.findByIdAndUpdate(targetUserId, { assignedTrainerId: null });
  }

  const payment = await Payment.create({
    membershipId: membership._id,
    userId: targetUserId,
    amount: Number(amount ?? pkg?.price ?? 0),
    method,
    proofImage,
    status: 'paid',
    verifiedBy: req.user._id,
    verifiedAt: now,
    receiptNumber,
    notes,
    paidAt: now,
  });

  res.status(201).json({ payment, membership, pendingVerification: false });
}

export async function verifyPayment(req, res) {
  const { id } = req.params;
  const { action = 'approve', notes = '' } = req.body;

  const payment = await Payment.findById(id);
  if (!payment) return res.status(404).json({ message: 'Payment not found' });
  if (payment.status !== 'pending_verification') {
    return res.status(400).json({ message: `Payment is already ${payment.status}` });
  }

  const membership = await Membership.findById(payment.membershipId).populate('packageId');
  const now = new Date();

  if (action === 'approve') {
    payment.status = 'paid';
    payment.verifiedBy = req.user._id;
    payment.verifiedAt = now;
    if (notes) payment.notes = notes;
    await payment.save();

    if (membership) {
      const pkg = membership.packageId || (await Package.findOne({ name: membership.planType }));
      const days = pkg?.durationDays || 30;
      membership.startDate = now;
      membership.endDate = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
      membership.status = 'Active';
      membership.frozenAt = null;
      await membership.save();

      if (pkg && !pkg.includesTrainer) {
        await User.findByIdAndUpdate(payment.userId, { assignedTrainerId: null });
      }
    }

    await Notification.create({
      userId: payment.userId,
      title: 'Membership Approved',
      message: `Your payment (${payment.receiptNumber}) has been verified and your ${membership?.planType || ''} membership is now active.`,
      type: 'renewal',
    });

    return res.json({ payment, membership, message: 'Payment verified and membership approved.' });
  }

  payment.status = 'rejected';
  payment.verifiedBy = req.user._id;
  payment.verifiedAt = now;
  if (notes) payment.notes = notes;
  await payment.save();

  await Notification.create({
    userId: payment.userId,
    title: 'Payment Rejected',
    message: `Your payment (${payment.receiptNumber}) could not be verified. ${notes || 'Please re-submit a clear transaction image.'}`,
    type: 'renewal',
  });

  return res.json({ payment, membership, message: 'Payment rejected.' });
}

export async function listPayments(req, res) {
  const filter = req.user.role === 'member' ? { userId: req.user._id } : {};
  if (req.user.role !== 'member' && req.query.userId) {
    filter.userId = req.query.userId;
  }
  if (req.query.status) {
    filter.status = req.query.status;
  }

  const payments = await Payment.find(filter)
    .populate('userId', 'name email memberCode')
    .populate('membershipId', 'planType startDate endDate status')
    .sort({ paidAt: -1 });
  res.json({ payments });
}

export async function getPaymentReceipt(req, res) {
  const payment = await Payment.findById(req.params.id)
    .populate('userId', 'name email phone memberCode')
    .populate('membershipId', 'planType startDate endDate status');
  if (!payment) return res.status(404).json({ message: 'Receipt not found' });

  if (req.user.role === 'member' && payment.userId._id.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Access denied' });
  }
  res.json({ receipt: payment });
}
