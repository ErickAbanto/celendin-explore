import mongoose, { Schema } from 'mongoose';
import type { HomeBannerDTO } from '@shared/types';

export type HomeBannerDocument = HomeBannerDTO;

const HomeBannerSchema = new Schema<HomeBannerDocument>(
  {
    id: { type: String, index: true, required: true },
    etiqueta: { type: String, default: 'DESTACADO', maxlength: 40 },
    titulo: { type: String, required: true, maxlength: 80 },
    subtitulo: { type: String, default: '', maxlength: 200 },
    destino: { type: String, default: 'Directorio', maxlength: 30 },
    orden: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const HomeBanner = mongoose.model<HomeBannerDocument>(
  'HomeBanner',
  HomeBannerSchema
);
