import { Router } from 'express';
import * as placesController from '../controllers/places.controller';
import { requireAdmin } from '../middlewares/requireAdmin';
import { rateLimit } from '../middlewares/rateLimit';
import { MESSAGES } from '../constants/messages';

const router = Router();

router.get('/', placesController.getPlaces);
router.post(
  '/geocode-google',
  requireAdmin,
  placesController.geocodeGooglePlace
);
router.post(
  '/resolve-map-link',
  requireAdmin,
  placesController.resolveMapLink
);
router.post(
  '/',
  requireAdmin,
  rateLimit('create:place', MESSAGES.PLACE_RATE_LIMIT),
  placesController.createPlace
);
router.put('/:placeId', requireAdmin, placesController.updatePlace);
router.delete('/:placeId', requireAdmin, placesController.deletePlace);
router.post(
  '/:placeId/reviews',
  rateLimit((req) => `place:${req.params.placeId}`, MESSAGES.REVIEW_RATE_LIMIT),
  placesController.createPlaceReview
);

export default router;
