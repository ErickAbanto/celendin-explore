import mongoose from 'mongoose';
import { env } from './env';
import { runCleanupLegacyImagesJob } from '../jobs/cleanupLegacyImages.job';

export async function connectDatabase(): Promise<void> {
  await mongoose.connect(env.mongodbUri, {
    serverSelectionTimeoutMS: 8000,
  });
  console.log('MongoDB Atlas conectado en la nube (Celendín Explore)');
  await runCleanupLegacyImagesJob();
}
