import { z } from 'zod';
import { AppMeta } from '../models/AppMeta';
import { cleanText } from '../utils/helpers';

export interface RemoteMonetizationConfig {
  enableSponsorBanner: boolean;
  badgeEs: string;
  badgeEn: string;
  titleEs: string;
  titleEn: string;
  subtitleEs: string;
  subtitleEn: string;
  whatsappPhone: string;
}

const DEFAULT_CONFIG: RemoteMonetizationConfig = {
  enableSponsorBanner: false,
  badgeEs: 'ESPACIO AUSPICIADO',
  badgeEn: 'SPONSORED',
  titleEs: 'Destaca tu negocio en Celendín Explore',
  titleEn: 'Feature your business on Celendín Explore',
  subtitleEs: 'Llega a turistas y visitantes en el directorio y rutas.',
  subtitleEn: 'Reach travelers and visitors across directory and routes.',
  whatsappPhone: '51976579996',
};

const monetizationUpdateSchema = z
  .object({
    enableSponsorBanner: z.boolean().optional(),
    titleEs: z.string().max(90).optional(),
    subtitleEs: z.string().max(130).optional(),
    whatsappPhone: z.string().max(25).optional(),
  })
  .passthrough();

const META_KEY = 'monetization_config';

export async function getMonetizationConfig(): Promise<RemoteMonetizationConfig> {
  const doc = await AppMeta.findOne({ key: META_KEY }).lean<{
    value?: Partial<RemoteMonetizationConfig>;
  } | null>();
  return {
    ...DEFAULT_CONFIG,
    ...(doc?.value || {}),
    enableSponsorBanner: doc?.value?.enableSponsorBanner === true,
  };
}

export async function updateMonetizationConfig(
  rawBody: unknown
): Promise<RemoteMonetizationConfig> {
  const parsed = monetizationUpdateSchema.safeParse(rawBody);
  const current = await getMonetizationConfig();
  if (!parsed.success) return current;

  const d = parsed.data;
  const next: RemoteMonetizationConfig = {
    ...current,
    enableSponsorBanner:
      typeof d.enableSponsorBanner === 'boolean'
        ? d.enableSponsorBanner
        : current.enableSponsorBanner,
    titleEs: d.titleEs ? cleanText(d.titleEs, 90) || current.titleEs : current.titleEs,
    subtitleEs: d.subtitleEs
      ? cleanText(d.subtitleEs, 130) || current.subtitleEs
      : current.subtitleEs,
    whatsappPhone: d.whatsappPhone
      ? d.whatsappPhone.replace(/[^\d]/g, '').slice(0, 15) || current.whatsappPhone
      : current.whatsappPhone,
  };

  await AppMeta.updateOne(
    { key: META_KEY },
    { $set: { key: META_KEY, value: next }, $inc: { version: 1 } },
    { upsert: true }
  );

  return next;
}
