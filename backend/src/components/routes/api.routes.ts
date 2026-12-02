import { Router } from 'express';
import {
  EmergencyNumber,
  HomeBanner,
  TransportAgency,
} from '../models/allModels';
import {
  sanitizeBanner,
  sanitizeEmergency,
  sanitizeTransport,
} from '../validators/catalog.validator';
import { createCatalogCrudRouter } from './catalogCrud.routes';
import contentRoutes from './content.routes';
import placesRoutes from './places.routes';
import directoryRoutes from './directory.routes';
import profileRoutes from './profile.routes';
import authRoutes from './auth.routes';
import adminRoutes from './admin.routes';

const apiRouter = Router();

apiRouter.use('/auth', authRoutes);
apiRouter.use('/admin', adminRoutes);
apiRouter.use('/', contentRoutes);
apiRouter.use('/places', placesRoutes);
apiRouter.use('/directory', directoryRoutes);
apiRouter.use('/profile', profileRoutes);
apiRouter.use(
  '/banners',
  createCatalogCrudRouter({
    Model: HomeBanner,
    prefix: 'home',
    sanitize: sanitizeBanner,
    required: ['titulo'],
  })
);
apiRouter.use(
  '/emergencies',
  createCatalogCrudRouter({
    Model: EmergencyNumber,
    prefix: 'sos',
    sanitize: sanitizeEmergency,
    required: ['titulo', 'numero'],
  })
);
apiRouter.use(
  '/transport',
  createCatalogCrudRouter({
    Model: TransportAgency,
    prefix: 'bus',
    sanitize: sanitizeTransport,
    required: ['empresa', 'ruta', 'terminal'],
  })
);

export default apiRouter;
