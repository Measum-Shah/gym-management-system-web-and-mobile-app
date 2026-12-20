import { Router } from 'express';
import {
  checkIn,
  checkOut,
  qrScanCheckInOut,
  listAttendance,
  upsertAdherence,
  getAdherence,
  addProgressLog,
  listProgressLogs,
  addProgressFeedback,
  listClasses,
  createClass,
  toggleEnrollClass,
  listNotifications,
  markNotificationRead,
  runAutomatedAlerts,
  getAdminReports,
} from '../controllers/activityController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.post('/attendance/checkin', checkIn);
router.post('/attendance/checkout', checkOut);
router.post('/attendance/qr-scan', authorize('admin', 'trainer'), qrScanCheckInOut);
router.get('/attendance', listAttendance);

router.post('/adherence', upsertAdherence);
router.get('/adherence', getAdherence);

router.post('/progress', addProgressLog);
router.get('/progress', listProgressLogs);
router.patch('/progress/:id/feedback', authorize('trainer', 'admin'), addProgressFeedback);

router.get('/classes', listClasses);
router.post('/classes', authorize('admin', 'trainer'), createClass);
router.post('/classes/:id/enroll', toggleEnrollClass);

router.get('/notifications', listNotifications);
router.patch('/notifications/:id/read', markNotificationRead);
router.post('/notifications/run-alerts', authorize('admin'), runAutomatedAlerts);

router.get('/reports', authorize('admin'), getAdminReports);

export default router;
