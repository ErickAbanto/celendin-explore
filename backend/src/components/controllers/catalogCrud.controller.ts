import type { NextFunction, Request, Response } from 'express';
import {
  createCatalogCrudService,
  type CatalogCrudOptions,
} from '../services/catalogCrud.service';

export function createCatalogCrudController<
  T extends { id: string; orden?: number; imagen?: string },
  TInput extends Record<string, unknown>,
>(options: CatalogCrudOptions<T, TInput>) {
  const service = createCatalogCrudService<T, TInput>(options);

  return {
    list: async (
      _req: Request,
      res: Response,
      next: NextFunction
    ): Promise<void> => {
      try {
        const list = await service.list();
        res.json(list);
      } catch (e) {
        next(e);
      }
    },

    create: async (
      req: Request<Record<string, string>, unknown, Partial<TInput> & { id?: string }>,
      res: Response,
      next: NextFunction
    ): Promise<void> => {
      try {
        const created = await service.create(req.body);
        res.status(201).json(created);
      } catch (e) {
        next(e);
      }
    },

    update: async (
      req: Request<{ itemId: string }, unknown, Partial<TInput>>,
      res: Response,
      next: NextFunction
    ): Promise<void> => {
      try {
        const updated = await service.update(req.params.itemId, req.body);
        res.json(updated);
      } catch (e) {
        next(e);
      }
    },

    remove: async (
      req: Request<{ itemId: string }>,
      res: Response,
      next: NextFunction
    ): Promise<void> => {
      try {
        const result = await service.remove(req.params.itemId);
        res.json(result);
      } catch (e) {
        next(e);
      }
    },
  };
}
