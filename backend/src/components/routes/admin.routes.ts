import { Router } from 'express';
import * as authController from '../controllers/auth.controller';
import { requireAdmin } from '../middlewares/requireAdmin';

const router = Router();

router.use(requireAdmin);
router.get('/stats', authController.getStats);

export default router;
