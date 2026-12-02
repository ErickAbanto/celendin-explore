import { Router } from 'express';
import * as profileController from '../controllers/profile.controller';

const router = Router();

router.get('/:deviceId', profileController.getProfile);
router.put('/:deviceId', profileController.updateProfile);

export default router;
