import { Router } from 'express';
import * as authController from '../controllers/auth.controller';
import { requireAdmin } from '../middlewares/requireAdmin';
import * as monetizationService from '../services/monetization.service';

const router = Router();

router.use(requireAdmin);
router.get('/stats', authController.getStats);
router.put('/monetization', async (req, res, next) => {
  try {
    const updated = await monetizationService.updateMonetizationConfig(req.body);
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

export default router;
