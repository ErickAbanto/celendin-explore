import { Router } from 'express';
import * as directoryController from '../controllers/directory.controller';
import { requireAdmin } from '../middlewares/requireAdmin';
import { rateLimit } from '../middlewares/rateLimit';
import { MESSAGES } from '../constants/messages';

const router = Router();

router.get('/', directoryController.getDirectory);
router.post(
  '/',
  requireAdmin,
  rateLimit('create:directory', MESSAGES.DIRECTORY_RATE_LIMIT),
  directoryController.createDirectoryItem
);
router.put('/:itemId', requireAdmin, directoryController.updateDirectoryItem);
router.delete('/:itemId', requireAdmin, directoryController.deleteDirectoryItem);
router.post(
  '/:itemId/reviews',
  rateLimit(
    (req) => `dir:${req.params.itemId}`,
    MESSAGES.DIRECTORY_REVIEW_RATE_LIMIT
  ),
  directoryController.createDirectoryRating
);

export default router;
