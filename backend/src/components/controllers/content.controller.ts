import type { NextFunction, Request, Response } from 'express';
import * as contentService from '../services/content.service';
import * as monetizationService from '../services/monetization.service';

export function getHealth(_req: Request, res: Response): void {
  res.json(contentService.getHealthStatus());
}

export async function getMonetization(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const config = await monetizationService.getMonetizationConfig();
    res.json(config);
  } catch (e) {
    next(e);
  }
}

export async function getCulture(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const list = await contentService.listCulture();
    res.json(list);
  } catch (e) {
    next(e);
  }
}

export async function getImages(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const list = await contentService.listGalleryImages();
    res.json(list);
  } catch (e) {
    next(e);
  }
}
