import mongoose, { Schema } from 'mongoose';

export interface AppMetaDocument {
  key: string;
  version: number;
}

const AppMetaSchema = new Schema<AppMetaDocument>({
  key: { type: String, required: true, unique: true },
  version: { type: Number, default: 0 },
});

export const AppMeta = mongoose.model<AppMetaDocument>('AppMeta', AppMetaSchema);
