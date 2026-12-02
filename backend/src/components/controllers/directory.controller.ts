import type { NextFunction, Request, Response } from 'express';
import type {
  CreateDirectoryItemDTO,
  RateDirectoryItemDTO,
  UpdateDirectoryItemDTO,
} from '@shared/types';
import * as directoryService from '../services/directory.service';

export async function getDirectory(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const list = await directoryService.listDirectory();
    res.json(list);
  } catch (e) {
    next(e);
  }
}

export async function createDirectoryItem(
  req: Request<
    Record<string, string>,
    unknown,
    Partial<CreateDirectoryItemDTO>
  >,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const created = await directoryService.createDirectoryItem(req.body);
    res.status(201).json(created);
  } catch (e) {
    next(e);
  }
}

export async function updateDirectoryItem(
  req: Request<{ itemId: string }, unknown, UpdateDirectoryItemDTO>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const updated = await directoryService.updateDirectoryItem(
      req.params.itemId,
      req.body
    );
    res.json(updated);
  } catch (e) {
    next(e);
  }
}

export async function deleteDirectoryItem(
  req: Request<{ itemId: string }>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await directoryService.removeDirectoryItem(
      req.params.itemId
    );
    res.json(result);
  } catch (e) {
    next(e);
  }
}

export async function createDirectoryRating(
  req: Request<{ itemId: string }, unknown, Partial<RateDirectoryItemDTO>>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const updated = await directoryService.addDirectoryRating(
      req.params.itemId,
      req.body
    );
    res.status(201).json(updated);
  } catch (e) {
    next(e);
  }
}
