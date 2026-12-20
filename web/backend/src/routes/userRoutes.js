import { Router } from 'express';
import { listUsers, createUser, updateUser, deleteUser, assignTrainer } from '../controllers/userController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.use(protect);
router.get('/', authorize('admin', 'trainer'), listUsers);
router.post('/', authorize('admin'), createUser);
router.patch('/:id', authorize('admin'), updateUser);
router.delete('/:id', authorize('admin'), deleteUser);
router.patch('/:id/assign-trainer', authorize('admin'), assignTrainer);

export default router;
