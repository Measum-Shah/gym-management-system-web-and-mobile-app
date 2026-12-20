import { Router } from 'express';
import { body } from 'express-validator';
import { upsertHealthProfile, getHealthProfile } from '../controllers/healthController.js';
import { protect } from '../middleware/auth.js';
import { handleValidation } from '../middleware/validate.js';

const router = Router();

router.use(protect);

router.post(
  '/',
  [
    body('age').isInt({ min: 13, max: 100 }).withMessage('Age must be between 13 and 100'),
    body('gender').isIn(['male', 'female']).withMessage('Gender must be male or female'),
    body('heightCm').isFloat({ min: 100, max: 250 }).withMessage('Height must be 100-250 cm'),
    body('weightKg').isFloat({ min: 25, max: 300 }).withMessage('Weight must be 25-300 kg'),
    body('goal').isIn(['fat_loss', 'muscle_gain', 'maintenance', 'endurance']).withMessage('Invalid fitness goal'),
    handleValidation,
  ],
  upsertHealthProfile
);

router.get('/', getHealthProfile);
router.get('/:userId', getHealthProfile);

export default router;
