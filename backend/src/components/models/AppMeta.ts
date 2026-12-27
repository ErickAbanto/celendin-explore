import mongoose, { Schema } from 'mongoose';

export interface AppMetaDocument {
  key: string;
  version: number;
  value?: Record<string, unknown>;
}

const AppMetaSchema = new Schema<AppMetaDocument>({
  key: { type: String, required: true, unique: true },
  version: { type: Number, default: 0 },
  value: { type: Schema.Types.Mixed, default: undefined },
});

export const AppMeta = mongoose.model<AppMetaDocument>('AppMeta', AppMetaSchema);
