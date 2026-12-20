import type { NextFunction, Request, Response } from 'express';
import type {
  CreatePlaceDTO,
  CreatePlaceReviewDTO,
  UpdatePlaceDTO,
} from '@shared/types';
import * as placesService from '../services/places.service';
import * as mapsGeocodeService from '../services/mapsGeocode.service';

export async function geocodeGooglePlace(
  req: Request<Record<string, string>, unknown, { query?: string }>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await mapsGeocodeService.geocodePlaceInGoogleMaps(
      req.body?.query || ''
    );
    res.json(result);
  } catch (e) {
    next(e);
  }
}

export async function resolveMapLink(
  req: Request<Record<string, string>, unknown, { url?: string }>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await mapsGeocodeService.resolveMapLink(req.body?.url || '');
    res.json(result);
  } catch (e) {
    next(e);
  }
}

export async function getPlaces(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const list = await placesService.listPlaces();
    res.json(list);
  } catch (e) {
    next(e);
  }
}

export async function createPlace(
  req: Request<Record<string, string>, unknown, Partial<CreatePlaceDTO>>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const created = await placesService.createPlace(req.body);
    res.status(201).json(created);
  } catch (e) {
    next(e);
  }
}

export async function updatePlace(
  req: Request<{ placeId: string }, unknown, UpdatePlaceDTO>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const updated = await placesService.updatePlace(
      req.params.placeId,
      req.body
    );
    res.json(updated);
  } catch (e) {
    next(e);
  }
}

export async function deletePlace(
  req: Request<{ placeId: string }>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await placesService.removePlace(req.params.placeId);
    res.json(result);
  } catch (e) {
    next(e);
  }
}

export async function createPlaceReview(
  req: Request<{ placeId: string }, unknown, Partial<CreatePlaceReviewDTO>>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const updated = await placesService.addPlaceReview(
      req.params.placeId,
      req.body
    );
    res.status(201).json(updated);
  } catch (e) {
    next(e);
  }
}
