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

// Recuperación de contraseña exclusiva para el correo autorizado del propietario
router.post('/forgot-password', authRateLimit, authController.forgotPassword);
router.post('/verify-reset-code', authRateLimit, authController.verifyResetCode);
router.post('/reset-password', authRateLimit, authController.resetPassword);

export default router;
