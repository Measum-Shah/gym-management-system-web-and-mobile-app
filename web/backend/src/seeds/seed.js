import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Package from '../models/Package.js';
import Membership from '../models/Membership.js';
import Payment from '../models/Payment.js';
import HealthProfile from '../models/HealthProfile.js';
import AIPlan from '../models/AIPlan.js';
import ProgressLog from '../models/ProgressLog.js';
import Attendance from '../models/Attendance.js';
import ClassSchedule from '../models/ClassSchedule.js';
import Notification from '../models/Notification.js';
import { computeHealthMetrics } from '../services/healthCalc.js';
import { getAIRecommendation } from '../services/aiService.js';

async function seed() {
  await connectDB();

  await Promise.all([
    User.deleteMany({}),
    Package.deleteMany({}),
    Membership.deleteMany({}),
    Payment.deleteMany({}),
    HealthProfile.deleteMany({}),
    AIPlan.deleteMany({}),
    ProgressLog.deleteMany({}),
    Attendance.deleteMany({}),
    ClassSchedule.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  const [adminPass, trainerPass, memberPass] = await Promise.all([
    bcrypt.hash('Admin123!', 10),
    bcrypt.hash('Trainer123!', 10),
    bcrypt.hash('Member123!', 10),
  ]);

  const admin = await User.create({
    name: 'Waseem Abbas',
    email: 'admin@smartgym.ai',
    passwordHash: adminPass,
    role: 'admin',
    phone: '+92-300-1112233',
  });

  const trainer = await User.create({
    name: 'Jurair Ahmed',
    email: 'trainer@smartgym.ai',
    passwordHash: trainerPass,
    role: 'trainer',
    specialty: 'Strength & Fat Loss',
    phone: '+92-300-4445566',
  });

  const member1 = await User.create({
    name: 'Ali Raza',
    email: 'member@smartgym.ai',
    passwordHash: memberPass,
    role: 'member',
    phone: '+92-301-7778899',
    assignedTrainerId: trainer._id,
    memberCode: 'SG-1001',
  });

  const member2 = await User.create({
    name: 'Sara Khan',
    email: 'sara@smartgym.ai',
    passwordHash: memberPass,
    role: 'member',
    phone: '+92-302-9990011',
    assignedTrainerId: trainer._id,
    memberCode: 'SG-1002',
  });

  const member3 = await User.create({
    name: 'Bilal Tariq',
    email: 'bilal@smartgym.ai',
    passwordHash: memberPass,
    role: 'member',
    phone: '+92-303-2223344',
    assignedTrainerId: trainer._id,
    memberCode: 'SG-1003',
  });

  const packages = await Package.insertMany([
    {
      name: 'Monthly Basic',
      durationDays: 30,
      price: 35,
      includesTrainer: false,
      description: 'Full gym floor access, digital QR pass, and BMI-based AI plans.',
      features: ['Gym Floor Access', 'Digital QR Pass', 'AI Diet & Workout Plan', 'Attendance History'],
    },
    {
      name: 'Quarterly Pro',
      durationDays: 90,
      price: 90,
      includesTrainer: true,
      description: 'Includes trainer plan reviews, group classes, and progress forecasting.',
      features: ['All Monthly Features', 'Assigned Personal Trainer', 'Group Classes Included', 'AI Weight Forecast'],
    },
    {
      name: 'Annual Elite',
      durationDays: 365,
      price: 320,
      includesTrainer: true,
      description: 'Best value for year-round transformation with priority coaching.',
      features: ['All Quarterly Features', 'Priority Trainer Coaching', '1 Free Freeze Month', 'All Classes Included'],
    },
  ]);

  const now = new Date();
  const daysFromNow = (d) => new Date(now.getTime() + d * 24 * 60 * 60 * 1000);

  const mem1 = await Membership.create({
    userId: member1._id,
    packageId: packages[1]._id,
    planType: packages[1].name,
    startDate: daysFromNow(-20),
    endDate: daysFromNow(70),
    status: 'Active',
  });

  const mem2 = await Membership.create({
    userId: member2._id,
    packageId: packages[0]._id,
    planType: packages[0].name,
    startDate: daysFromNow(-25),
    endDate: daysFromNow(5),
    status: 'Expiring Soon',
  });

  const mem3 = await Membership.create({
    userId: member3._id,
    packageId: packages[0]._id,
    planType: packages[0].name,
    startDate: daysFromNow(-45),
    endDate: daysFromNow(-15),
    status: 'Expired',
  });

  await Payment.insertMany([
    {
      membershipId: mem1._id,
      userId: member1._id,
      amount: 90,
      method: 'card',
      receiptNumber: 'RCP-100201',
      paidAt: daysFromNow(-20),
    },
    {
      membershipId: mem2._id,
      userId: member2._id,
      amount: 35,
      method: 'online',
      receiptNumber: 'RCP-100202',
      paidAt: daysFromNow(-25),
    },
    {
      membershipId: mem3._id,
      userId: member3._id,
      amount: 35,
      method: 'cash',
      receiptNumber: 'RCP-100180',
      paidAt: daysFromNow(-45),
    },
  ]);

  // Health Profiles & AI Plans
  const m1Data = { age: 26, gender: 'male', heightCm: 175, weightKg: 78, goal: 'fat_loss', activityLevel: 'moderate' };
  const m1Metrics = computeHealthMetrics(m1Data);
  await HealthProfile.create({ userId: member1._id, ...m1Data, ...m1Metrics });

  const m2Data = { age: 24, gender: 'female', heightCm: 165, weightKg: 58, goal: 'muscle_gain', activityLevel: 'active' };
  const m2Metrics = computeHealthMetrics(m2Data);
  await HealthProfile.create({ userId: member2._id, ...m2Data, ...m2Metrics });

  const rec1 = await getAIRecommendation({
    bmiCategory: m1Metrics.bmiCategory,
    goal: m1Data.goal,
    calorieTarget: m1Metrics.calorieTarget,
  });

  await AIPlan.insertMany([
    {
      userId: member1._id,
      type: 'diet',
      title: rec1.diet.title,
      calorieTarget: m1Metrics.calorieTarget,
      macros: m1Metrics.macros,
      bmiAtGeneration: m1Metrics.bmi,
      bmiCategory: m1Metrics.bmiCategory,
      goal: m1Data.goal,
      details: { meals: rec1.diet.meals },
      trainerReviewed: true,
      trainerNotes: 'Keep hydration at 3L daily and hit protein target.',
      overriddenBy: trainer._id,
    },
    {
      userId: member1._id,
      type: 'workout',
      title: rec1.workout.title,
      calorieTarget: m1Metrics.calorieTarget,
      macros: m1Metrics.macros,
      bmiAtGeneration: m1Metrics.bmi,
      bmiCategory: m1Metrics.bmiCategory,
      goal: m1Data.goal,
      details: { days: rec1.workout.days },
      trainerReviewed: true,
      trainerNotes: 'Focus on controlled eccentric tempo on squats.',
      overriddenBy: trainer._id,
    },
  ]);

  // Progress Logs for member1 (for weight forecast)
  await ProgressLog.insertMany([
    { userId: member1._id, weightKg: 81.2, date: daysFromNow(-28), notes: 'Starting weight', recordedBy: 'member' },
    { userId: member1._id, weightKg: 80.1, date: daysFromNow(-21), notes: 'Week 1 check-in', recordedBy: 'trainer', trainerFeedback: 'Good steady drop, keep steps above 8k.' },
    { userId: member1._id, weightKg: 79.3, date: daysFromNow(-14), notes: 'Week 2 check-in', recordedBy: 'member' },
    { userId: member1._id, weightKg: 78.5, date: daysFromNow(-7), notes: 'Week 3 check-in', recordedBy: 'member' },
    { userId: member1._id, weightKg: 78.0, date: now, notes: 'Current weight', recordedBy: 'member' },
  ]);

  // Attendance logs
  const attEntries = [];
  for (let d = 1; d <= 12; d += 2) {
    const ci = new Date(now.getTime() - d * 24 * 60 * 60 * 1000);
    ci.setHours(18, 15, 0, 0);
    const co = new Date(ci.getTime() + 65 * 60 * 1000);
    attEntries.push({ userId: member1._id, checkIn: ci, checkOut: co, durationMinutes: 65, method: 'qr_code' });
  }
  await Attendance.insertMany(attEntries);

  // Class Schedules (package-gated)
  await ClassSchedule.insertMany([
    {
      title: 'Morning HIIT Conditioning',
      description: 'High-energy metabolic intervals for fat loss and stamina.',
      trainerId: trainer._id,
      dayOfWeek: 'Monday',
      startTime: '07:00',
      endTime: '08:00',
      capacity: 18,
      allowedPackageIds: [packages[1]._id, packages[2]._id],
      enrolledMemberIds: [member1._id],
    },
    {
      title: 'Strength Foundations',
      description: 'Compound barbell and dumbbell technique coaching.',
      trainerId: trainer._id,
      dayOfWeek: 'Wednesday',
      startTime: '18:00',
      endTime: '19:00',
      capacity: 15,
      allowedPackageIds: [packages[1]._id, packages[2]._id],
      enrolledMemberIds: [member1._id],
    },
    {
      title: 'Mobility & Core Recovery',
      description: 'Guided stretching, posture alignment, and core stability.',
      trainerId: trainer._id,
      dayOfWeek: 'Saturday',
      startTime: '10:00',
      endTime: '11:00',
      capacity: 20,
      allowedPackageIds: [packages[0]._id, packages[1]._id, packages[2]._id],
      enrolledMemberIds: [member2._id],
    },
  ]);

  await Notification.insertMany([
    {
      userId: member1._id,
      title: 'Trainer Reviewed Your Plan',
      message: 'Jurair Ahmed reviewed your diet & workout plan and added coaching notes.',
      type: 'plan_update',
    },
    {
      userId: member2._id,
      title: 'Renewal Reminder',
      message: 'Your Monthly Basic membership expires in 5 days. Renew to keep access.',
      type: 'renewal',
    },
    {
      userId: admin._id,
      title: 'System Seeded',
      message: 'SmartGym AI demo data loaded successfully.',
      type: 'system',
    },
  ]);

  console.log('Seed complete:');
  console.log('  Admin:   admin@smartgym.ai / Admin123!');
  console.log('  Trainer: trainer@smartgym.ai / Trainer123!');
  console.log('  Member:  member@smartgym.ai / Member123!');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
