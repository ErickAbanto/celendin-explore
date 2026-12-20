import { Router } from 'express';
import * as profileController from '../controllers/profile.controller';
import { rateLimit } from '../middlewares/rateLimit';

const router = Router();

router.get('/:deviceId', profileController.getProfile);
router.put(
  '/:deviceId',
  rateLimit(
    (req) => `profile:${req.params.deviceId}`,
    'Demasiadas actualizaciones de perfil seguidas. Intenta en unos segundos.'
  ),
  profileController.updateProfile
);

export default router;
