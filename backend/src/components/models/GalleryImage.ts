import mongoose, { Schema } from 'mongoose';
import type { GalleryImageDTO } from '@shared/types';

export type GalleryImageDocument = GalleryImageDTO;

const GalleryImageSchema = new Schema<GalleryImageDocument>(
  {
    clave: { type: String, required: true },
    titulo: { type: String, required: true },
    subtitulo: { type: String, default: '' },
    imagen: { type: String, default: '' },
    orden: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const GalleryImage = mongoose.model<GalleryImageDocument>(
  'GalleryImage',
  GalleryImageSchema
);
