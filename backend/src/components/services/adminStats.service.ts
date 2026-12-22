import type { AdminStatsDTO } from '@shared/types';
import { env } from '../config/env';
import {
  DirectoryItem,
  EmergencyNumber,
  HomeBanner,
  Place,
  TransportAgency,
} from '../models/allModels';
import * as authRepo from '../repositories/auth.repository';
import { hashPassword } from '../utils/password';
import { bootstrapAdminSchema } from '../validators/auth.validator';

export async function getAdminStats(): Promise<AdminStatsDTO> {
  const [
    places,
    directoryItems,
    bannersCount,
    emergenciesCount,
    transportCount,
  ] = await Promise.all([
    Place.find({}, { reviews: 1 }).lean<{ reviews?: unknown[] }[]>(),
    DirectoryItem.find({}, { reviews: 1 }).lean<{ reviews?: unknown[] }[]>(),
    HomeBanner.countDocuments(),
    EmergencyNumber.countDocuments(),
    TransportAgency.countDocuments(),
  ]);

  const countReviews = (items: { reviews?: unknown[] }[]) =>
    items.reduce(
      (sum, item) => sum + (Array.isArray(item.reviews) ? item.reviews.length : 0),
      0
    );

  return {
    placesCount: places.length,
    directoryCount: directoryItems.length,
    bannersCount,
    emergenciesCount,
    transportCount,
    totalReviews: countReviews(places) + countReviews(directoryItems),
  };
}

export async function bootstrapInitialAdminFromEnv(): Promise<void> {
  const email = env.adminBootstrapEmail;
  const password = env.adminBootstrapPassword;
  if (!email || !password) return;
  if ((await authRepo.countAdmins()) > 0) return;

  const parsed = bootstrapAdminSchema.safeParse({ email, password });
  if (!parsed.success) {
    console.warn(
      'ADMIN_EMAIL/ADMIN_PASSWORD no cumplen los requisitos de seguridad; no se creó el admin inicial.'
    );
    return;
  }

  const passwordHash = await hashPassword(parsed.data.password);
  await authRepo.createAdminUser({
    email: parsed.data.email,
    passwordHash,
  });
  console.log(`Administrador inicial creado desde entorno: ${parsed.data.email}`);
}
