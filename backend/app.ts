import express, { type Express } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { env } from './src/components/config/env';
import apiRoutes from './src/components/routes/api.routes';
import { errorHandler } from './src/components/middlewares/errorHandler';
import { sanitizeRequest } from './src/components/middlewares/sanitizeRequest';
import { HttpError } from './src/components/utils/httpError';
import { renderPrivacyPolicyHtml } from './src/components/services/privacyPolicyHtml';

const LOCAL_ORIGIN_REGEX =
  /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/i;

export function createApp(): Express {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      frameguard: { action: 'deny' },
      referrerPolicy: { policy: 'no-referrer' },
    })
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          callback(null, true);
          return;
        }
        if (env.corsOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        if (!env.isProduction && LOCAL_ORIGIN_REGEX.test(origin)) {
          callback(null, true);
          return;
        }
        callback(new HttpError(403, 'Origen CORS no permitido.'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'X-CSRF-Token', 'Authorization'],
    })
  );

  app.use(cookieParser());
  app.use(express.json({ limit: env.jsonBodyLimit }));
  app.use(sanitizeRequest);

  app.get('/privacy', (_req, res) => {
    res.type('html').send(renderPrivacyPolicyHtml());
  });
  app.use('/api', apiRoutes);
  app.use(errorHandler);

  return app;
}
