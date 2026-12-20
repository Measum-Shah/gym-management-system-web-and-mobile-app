import Attendance from '../models/Attendance.js';
import AdherenceLog from '../models/AdherenceLog.js';
import ProgressLog from '../models/ProgressLog.js';
import ClassSchedule from '../models/ClassSchedule.js';
import Notification from '../models/Notification.js';
import Membership from '../models/Membership.js';
import Payment from '../models/Payment.js';
import User from '../models/User.js';
import { syncMembershipStatuses } from '../services/membershipService.js';

export async function checkIn(req, res) {
  const body = req.body || {};
  const targetUserId = req.user.role === 'member' ? req.user._id : (body.userId || req.user._id);
  await syncMembershipStatuses(targetUserId);

  const mem = await Membership.findOne({ userId: targetUserId }).sort({ createdAt: -1 });
  if (!mem || !['Active', 'Expiring Soon'].includes(mem.status)) {
    return res.status(403).json({ message: `Check-in blocked: membership is ${mem ? mem.status : 'Pending'}` });
  }

  const openSession = await Attendance.findOne({ userId: targetUserId, checkOut: null });
  if (openSession) {
    return res.status(400).json({ message: 'Already checked in. Please check out first.', attendance: openSession });
  }

  const record = await Attendance.create({
    userId: targetUserId,
    checkIn: new Date(),
    method: body.method || 'manual',
  });
  res.status(201).json({ attendance: record });
}

export async function checkOut(req, res) {
  const body = req.body || {};
  const targetUserId = req.user.role === 'member' ? req.user._id : (body.userId || req.user._id);
  const openSession = await Attendance.findOne({ userId: targetUserId, checkOut: null }).sort({ checkIn: -1 });
  if (!openSession) {
    return res.status(404).json({ message: 'No active check-in session found' });
  }

  const now = new Date();
  openSession.checkOut = now;
  openSession.durationMinutes = Math.max(1, Math.round((now - new Date(openSession.checkIn)) / 60000));
  await openSession.save();
  res.json({ attendance: openSession });
}

export async function qrScanCheckInOut(req, res) {
  const { memberCode } = req.body;
  const member = await User.findOne({ memberCode: (memberCode || '').trim().toUpperCase(), role: 'member' });
  if (!member) {
    return res.status(404).json({ message: 'Invalid member QR code' });
  }

  await syncMembershipStatuses(member._id);
  const mem = await Membership.findOne({ userId: member._id }).sort({ createdAt: -1 });
  if (!mem || !['Active', 'Expiring Soon'].includes(mem.status)) {
    return res.status(403).json({
      message: `Access denied for ${member.name}: membership is ${mem ? mem.status : 'Pending'}`,
      member: { name: member.name, memberCode: member.memberCode, status: mem?.status || 'Pending' },
    });
  }

  const openSession = await Attendance.findOne({ userId: member._id, checkOut: null });
  if (openSession) {
    const now = new Date();
    openSession.checkOut = now;
    openSession.durationMinutes = Math.max(1, Math.round((now - new Date(openSession.checkIn)) / 60000));
    await openSession.save();
    return res.json({ action: 'checkout', member: { name: member.name, memberCode: member.memberCode }, attendance: openSession });
  }

  const record = await Attendance.create({
    userId: member._id,
    checkIn: new Date(),
    method: 'qr_code',
  });
  return res.status(201).json({ action: 'checkin', member: { name: member.name, memberCode: member.memberCode }, attendance: record });
}

export async function listAttendance(req, res) {
  const filter = req.user.role === 'member' ? { userId: req.user._id } : {};
  if (req.user.role !== 'member' && req.query.userId) {
    filter.userId = req.query.userId;
  }
  const records = await Attendance.find(filter)
    .populate('userId', 'name email memberCode')
    .sort({ checkIn: -1 })
    .limit(100);
  res.json({ attendance: records });
}

export async function upsertAdherence(req, res) {
  const todayKey = req.body.dateKey || new Date().toISOString().slice(0, 10);
  const { completedMeals = [], completedExercises = [], totalPlannedItems = 4 } = req.body;

  const doneCount = completedMeals.length + completedExercises.length;
  const pct = Math.min(100, Math.round((doneCount / Math.max(1, totalPlannedItems)) * 100));

  const log = await AdherenceLog.findOneAndUpdate(
    { userId: req.user._id, dateKey: todayKey },
    {
      userId: req.user._id,
      dateKey: todayKey,
      completedMeals,
      completedExercises,
      totalPlannedItems,
      adherencePercent: pct,
    },
    { upsert: true, new: true }
  );

  res.json({ adherence: log });
}

export async function getAdherence(req, res) {
  const targetId = req.query.userId || req.user._id;
  if (req.user.role === 'member' && targetId.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Access denied' });
  }
  const logs = await AdherenceLog.find({ userId: targetId }).sort({ dateKey: -1 }).limit(14);
  const avg = logs.length
    ? Math.round(logs.reduce((s, l) => s + l.adherencePercent, 0) / logs.length)
    : 0;
  res.json({ logs, averageAdherence: avg });
}

export async function addProgressLog(req, res) {
  const targetUserId = req.user.role === 'member' ? req.user._id : (req.body.userId || req.user._id);
  const { weightKg, bodyFatPercent = null, notes = '', date = new Date() } = req.body;

  const log = await ProgressLog.create({
    userId: targetUserId,
    weightKg: Number(weightKg),
    bodyFatPercent: bodyFatPercent ? Number(bodyFatPercent) : null,
    notes,
    date,
    recordedBy: req.user.role === 'trainer' ? 'trainer' : 'member',
  });
  res.status(201).json({ progress: log });
}

export async function listProgressLogs(req, res) {
  const targetId = req.query.userId || req.user._id;
  if (req.user.role === 'member' && targetId.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Access denied' });
  }
  const logs = await ProgressLog.find({ userId: targetId }).sort({ date: 1 });
  res.json({ logs });
}

export async function addProgressFeedback(req, res) {
  const log = await ProgressLog.findByIdAndUpdate(
    req.params.id,
    { trainerFeedback: req.body.trainerFeedback || '' },
    { new: true }
  );
  if (!log) return res.status(404).json({ message: 'Progress log not found' });
  res.json({ progress: log });
}

export async function listClasses(_req, res) {
  const classes = await ClassSchedule.find({})
    .populate('trainerId', 'name specialty')
    .populate('allowedPackageIds', 'name')
    .sort({ dayOfWeek: 1, startTime: 1 });
  res.json({ classes });
}

export async function createClass(req, res) {
  const cls = await ClassSchedule.create({
    ...req.body,
    trainerId: req.body.trainerId || req.user._id,
    allowedPackageIds: req.body.allowedPackageIds || [],
  });
  const populated = await ClassSchedule.findById(cls._id)
    .populate('trainerId', 'name specialty')
    .populate('allowedPackageIds', 'name');
  res.status(201).json({ classItem: populated });
}

export async function toggleEnrollClass(req, res) {
  const cls = await ClassSchedule.findById(req.params.id);
  if (!cls) return res.status(404).json({ message: 'Class not found' });

  const uid = req.user._id.toString();
  const idx = cls.enrolledMemberIds.findIndex((id) => id.toString() === uid);
  if (idx >= 0) {
    cls.enrolledMemberIds.splice(idx, 1);
  } else {
    // Enforce active membership & package eligibility
    await syncMembershipStatuses(req.user._id);
    const activeMem = await Membership.findOne({
      userId: req.user._id,
      status: { $in: ['Active', 'Expiring Soon'] },
    }).sort({ createdAt: -1 });

    if (!activeMem) {
      return res.status(403).json({ message: 'Active membership required to enroll in classes.' });
    }
    if (cls.allowedPackageIds && cls.allowedPackageIds.length > 0) {
      const memPkgId = activeMem.packageId ? activeMem.packageId.toString() : '';
      const allowed = cls.allowedPackageIds.some((pid) => pid.toString() === memPkgId);
      if (!allowed) {
        return res.status(403).json({
          message: `Your ${activeMem.planType} package does not include this class. Upgrade to enroll.`,
        });
      }
    }

    if (cls.enrolledMemberIds.length >= cls.capacity) {
      return res.status(400).json({ message: 'Class is at full capacity' });
    }
    cls.enrolledMemberIds.push(req.user._id);
  }
  await cls.save();
  const populated = await ClassSchedule.findById(cls._id)
    .populate('trainerId', 'name specialty')
    .populate('allowedPackageIds', 'name');
  res.json({ classItem: populated });
}

export async function listNotifications(req, res) {
  const notifications = await Notification.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .limit(30);
  res.json({ notifications });
}

export async function markNotificationRead(req, res) {
  const n = await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { isRead: true },
    { new: true }
  );
  if (!n) return res.status(404).json({ message: 'Notification not found' });
  res.json({ notification: n });
}

export async function runAutomatedAlerts(_req, res) {
  await syncMembershipStatuses();
  const expiring = await Membership.find({ status: { $in: ['Expiring Soon', 'Expired'] } }).populate('userId', 'name');
  let createdCount = 0;

  for (const m of expiring) {
    if (!m.userId) continue;
    const msg = m.status === 'Expired'
      ? `Your ${m.planType} membership has expired. Renew now to restore gym access.`
      : `Your ${m.planType} membership is expiring soon on ${new Date(m.endDate).toLocaleDateString()}.`;
    await Notification.create({
      userId: m.userId._id,
      title: m.status === 'Expired' ? 'Membership Expired' : 'Renewal Reminder',
      message: msg,
      type: 'renewal',
    });
    createdCount += 1;
  }

  res.json({ message: `Generated ${createdCount} renewal notifications`, count: createdCount });
}

export async function getAdminReports(_req, res) {
  await syncMembershipStatuses();
  const [totalMembers, totalTrainers, memberships, payments, recentAttendance] = await Promise.all([
    User.countDocuments({ role: 'member' }),
    User.countDocuments({ role: 'trainer' }),
    Membership.find({}).lean(),
    Payment.find({ status: 'paid' }).lean(),
    Attendance.find({ checkIn: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } }).lean(),
  ]);

  const statusCounts = { Active: 0, 'Expiring Soon': 0, Expired: 0, Frozen: 0, Pending: 0 };
  for (const m of memberships) {
    statusCounts[m.status] = (statusCounts[m.status] || 0) + 1;
  }

  const totalRevenue = payments.reduce((sum, p) => sum + p.amount, 0);
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayCheckins = recentAttendance.filter((a) => new Date(a.checkIn).toISOString().slice(0, 10) === todayStr).length;

  // Group revenue by month (last 6 months)
  const revenueByMonthMap = new Map();
  for (const p of payments) {
    const d = new Date(p.paidAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    revenueByMonthMap.set(key, (revenueByMonthMap.get(key) || 0) + p.amount);
  }
  const revenueTrend = Array.from(revenueByMonthMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([month, revenue]) => ({ month, revenue }));

  res.json({
    kpis: {
      totalMembers,
      totalTrainers,
      activeMemberships: statusCounts.Active + statusCounts['Expiring Soon'],
      expiringSoon: statusCounts['Expiring Soon'],
      expiredMemberships: statusCounts.Expired,
      totalRevenue,
      todayCheckins,
    },
    membershipBreakdown: Object.entries(statusCounts).map(([name, value]) => ({ name, value })),
    revenueTrend,
  });
}
