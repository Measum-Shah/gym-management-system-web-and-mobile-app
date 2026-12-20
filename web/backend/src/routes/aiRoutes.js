import { Router } from 'express';
import {
  generateRecommendations,
  getPlans,
  overridePlan,
  getProgressForecast,
  getAdminInsights,
  fitnessAssistant,
} from '../controllers/aiController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.post('/recommend', generateRecommendations);
router.get('/plans', getPlans);
router.put('/plans/:id', authorize('trainer', 'admin'), overridePlan);
router.get('/progress-forecast/:userId', getProgressForecast);
router.get('/insights', authorize('admin'), getAdminInsights);
router.post('/assistant', fitnessAssistant);

export default router;
