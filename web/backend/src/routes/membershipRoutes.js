import { Router } from 'express';
import {
  listPackages,
  createPackage,
  updatePackage,
  getMembershipByUser,
  createOrRenewMembership,
  updateMembershipStatus,
  recordPayment,
  verifyPayment,
  listPayments,
  getPaymentReceipt,
} from '../controllers/membershipController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.get('/packages', listPackages);
router.post('/packages', protect, authorize('admin'), createPackage);
router.put('/packages/:id', protect, authorize('admin'), updatePackage);

router.get('/memberships/:id', protect, getMembershipByUser);
router.post('/memberships', protect, createOrRenewMembership);
router.patch('/memberships/:id/status', protect, authorize('admin'), updateMembershipStatus);

router.post('/payments', protect, recordPayment);
router.patch('/payments/:id/verify', protect, authorize('admin'), verifyPayment);
router.get('/payments', protect, listPayments);
router.get('/payments/:id/receipt', protect, getPaymentReceipt);

export default router;
