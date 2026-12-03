import type { UpdateQuery } from 'mongoose';
import type { PlaceDTO } from '@shared/types';
import { Place, type PlaceDocument } from '../models/Place';
import type { PlaceUpdateFields } from '../validators/places.validator';

export const findAllPlaces = () =>
  Place.find().sort({ orden: 1, createdAt: 1 });

export const countPlaces = () => Place.countDocuments();

export const createPlace = (data: PlaceDTO) => Place.create(data);

export const updatePlaceById = (
  placeId: string,
  updates: PlaceUpdateFields
) => Place.findOneAndUpdate({ id: placeId }, { $set: updates }, { new: true });

export const deletePlaceById = (placeId: string) =>
  Place.deleteOne({ id: placeId });

export const existsPlaceById = (placeId: string) =>
  Place.exists({ id: placeId });

export const findPlaceById = (placeId: string) =>
  Place.findOne({ id: placeId });

export const pushPlaceReview = (
  placeId: string,
  maxReviews: number,
  updateOps: UpdateQuery<PlaceDocument>
) =>
  Place.findOneAndUpdate(
    { id: placeId, resenasCount: { $lt: maxReviews } },
    updateOps,
    { new: true }
  );

export const clearLegacyPlaceImages = () =>
  Place.updateMany(
    { imagen: { $regex: '^/images/' } },
    { $set: { imagen: '' } }
  );
