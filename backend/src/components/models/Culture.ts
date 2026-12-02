import mongoose, { Schema } from 'mongoose';
import type { CultureItemDTO } from '@shared/types';

export type CultureDocument = CultureItemDTO;

const CultureSchema = new Schema<CultureDocument>(
  {
    nombre: { type: String, required: true },
    categoria: { type: String, required: true },
    etiqueta: { type: String, required: true },
    desc: { type: String, required: true },
    imagen: { type: String, default: '' },
    orden: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Culture = mongoose.model<CultureDocument>('Culture', CultureSchema);
