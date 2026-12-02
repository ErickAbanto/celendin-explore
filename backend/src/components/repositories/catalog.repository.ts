import type { Model } from 'mongoose';

export function createCatalogRepository<T extends { id: string; orden?: number }>(
  model: Model<T>
) {
  return {
    findAll: () => model.find().sort({ orden: 1, createdAt: 1 }).lean(),
    count: () => model.countDocuments(),
    create: (data: T) => model.create(data),
    updateById: (itemId: string, data: Partial<T>) =>
      model.findOneAndUpdate({ id: itemId }, { $set: data }, { new: true }),
    deleteById: (itemId: string) => model.deleteOne({ id: itemId }),
  };
}
