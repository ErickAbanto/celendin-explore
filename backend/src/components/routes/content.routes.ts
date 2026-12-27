import { Router } from 'express';
import * as contentController from '../controllers/content.controller';

const router = Router();

router.get('/health', contentController.getHealth);
router.get('/culture', contentController.getCulture);
router.get('/images', contentController.getImages);
router.get('/monetization', contentController.getMonetization);

export default router;
