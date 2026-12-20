import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Membership from '../models/Membership.js';
import HealthProfile from '../models/HealthProfile.js';
import { syncMembershipStatuses } from '../services/membershipService.js';

export async function listUsers(req, res) {
  const { role, search } = req.query;
  const filter = {};

  if (req.user.role === 'trainer') {
    filter.role = 'member';
    filter.assignedTrainerId = req.user._id;
  } else if (role) {
    filter.role = role;
  }

  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { memberCode: { $regex: search, $options: 'i' } },
    ];
  }

  await syncMembershipStatuses();
  const users = await User.find(filter)
    .populate('assignedTrainerId', 'name email specialty')
    .sort({ createdAt: -1 })
    .lean();

  const userIds = users.map((u) => u._id);
  const [memberships, profiles] = await Promise.all([
    Membership.find({ userId: { $in: userIds } }).populate('packageId').sort({ createdAt: -1 }).lean(),
    HealthProfile.find({ userId: { $in: userIds } }).lean(),
  ]);

  const latestMembershipByUser = new Map();
  for (const m of memberships) {
    const key = m.userId.toString();
    if (!latestMembershipByUser.has(key)) latestMembershipByUser.set(key, m);
  }
  const profileByUser = new Map(profiles.map((p) => [p.userId.toString(), p]));

  const enriched = users.map((u) => ({
    ...u,
    membership: latestMembershipByUser.get(u._id.toString()) || null,
    healthProfile: profileByUser.get(u._id.toString()) || null,
  }));

  res.json({ users: enriched });
}

export async function createUser(req, res) {
  const { name, email, password, role = 'member', phone = '', specialty = '', assignedTrainerId = null } = req.body;
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    return res.status(409).json({ message: 'Email already exists' });
  }

  const passwordHash = await bcrypt.hash(password || 'SmartGym123!', 10);
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    role,
    phone,
    specialty,
    assignedTrainerId: assignedTrainerId || null,
  });

  res.status(201).json({ user });
}

export async function updateUser(req, res) {
  const { id } = req.params;
  const { name, phone, status, specialty, assignedTrainerId } = req.body;
  const updates = {};
  if (name !== undefined) updates.name = name;
  if (phone !== undefined) updates.phone = phone;
  if (status !== undefined) updates.status = status;
  if (specialty !== undefined) updates.specialty = specialty;
  if (assignedTrainerId !== undefined) updates.assignedTrainerId = assignedTrainerId || null;

  const user = await User.findByIdAndUpdate(id, updates, { new: true }).populate('assignedTrainerId', 'name email specialty');
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json({ user });
}

export async function deleteUser(req, res) {
  const { id } = req.params;
  const user = await User.findByIdAndDelete(id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json({ message: 'User removed' });
}

export async function assignTrainer(req, res) {
  const { id } = req.params;
  const { trainerId } = req.body;

  if (trainerId) {
    const activeMem = await Membership.findOne({
      userId: id,
      status: { $in: ['Active', 'Expiring Soon'] },
    })
      .populate('packageId')
      .sort({ createdAt: -1 });

    if (!activeMem) {
      return res.status(400).json({ message: 'Member must have an active membership to assign a trainer.' });
    }
    if (activeMem.packageId && !activeMem.packageId.includesTrainer) {
      return res.status(400).json({ message: `The ${activeMem.planType} package does not include a trainer.` });
    }
  }

  const user = await User.findByIdAndUpdate(
    id,
    { assignedTrainerId: trainerId || null },
    { new: true }
  ).populate('assignedTrainerId', 'name email specialty');
  if (!user) return res.status(404).json({ message: 'Member not found' });
  res.json({ user });
}
