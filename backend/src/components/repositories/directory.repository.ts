import type { DirectoryItemDTO } from '@shared/types';
import { DirectoryItem } from '../models/DirectoryItem';
import type { DirectoryUpdateFields } from '../validators/directory.validator';

export const findAllDirectoryItems = () =>
  DirectoryItem.find().sort({ orden: 1, createdAt: 1 });

export const countDirectoryItems = () => DirectoryItem.countDocuments();

export const createDirectoryItem = (data: DirectoryItemDTO) =>
  DirectoryItem.create(data);

export const updateDirectoryItemById = (
  itemId: string,
  updates: DirectoryUpdateFields
) =>
  DirectoryItem.findOneAndUpdate(
    { id: itemId },
    { $set: updates },
    { new: true }
  );

export const deleteDirectoryItemById = (itemId: string) =>
  DirectoryItem.deleteOne({ id: itemId });

export const existsDirectoryItemById = (itemId: string) =>
  DirectoryItem.exists({ id: itemId });

export const pushDirectoryRating = (
  itemId: string,
  maxReviews: number,
  rating: number
) =>
  DirectoryItem.findOneAndUpdate(
    { id: itemId, resenasCount: { $lt: maxReviews } },
    { $inc: { resenasCount: 1, ratingSum: rating } },
    { new: true }
  );

export const clearLegacyDirectoryImages = () =>
  DirectoryItem.updateMany(
    { imagen: { $regex: '^/images/' } },
    { $set: { imagen: '' } }
  );
