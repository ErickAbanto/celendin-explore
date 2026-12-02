import { Router } from 'express';
import * as authController from '../controllers/auth.controller';
import { authRateLimit } from '../middlewares/authRateLimit';
import { requireAdmin } from '../middlewares/requireAdmin';

const router = Router();

// Sin ruta de registro público: el administrador se crea únicamente desde el servidor
router.post('/login', authRateLimit, authController.login);
router.get('/session', authController.getSession);
router.post('/logout', requireAdmin, authController.logout);
router.post('/change-password', requireAdmin, authController.changePassword);

export default router;
