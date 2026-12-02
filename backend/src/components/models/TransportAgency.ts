import mongoose, { Schema } from 'mongoose';
import type { TransportAgencyDTO } from '@shared/types';
import { TRANSPORT_TYPES } from '../constants/enums';

export type TransportAgencyDocument = TransportAgencyDTO;

const TransportAgencySchema = new Schema<TransportAgencyDocument>(
  {
    id: { type: String, index: true, required: true },
    tipo: {
      type: String,
      enum: [...TRANSPORT_TYPES],
      default: 'buses',
    },
    empresa: { type: String, required: true, maxlength: 80 },
    ruta: { type: String, required: true, maxlength: 140 },
    terminal: { type: String, required: true, maxlength: 140 },
    orden: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const TransportAgency = mongoose.model<TransportAgencyDocument>(
  'TransportAgency',
  TransportAgencySchema
);
