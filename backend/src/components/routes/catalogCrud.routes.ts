import { Router } from 'express';
import { createCatalogCrudController } from '../controllers/catalogCrud.controller';
import { requireAdmin } from '../middlewares/requireAdmin';
import type { CatalogCrudOptions } from '../services/catalogCrud.service';

export function createCatalogCrudRouter<
  T extends { id: string; orden?: number; imagen?: string },
  TInput extends Record<string, unknown>,
>(options: CatalogCrudOptions<T, TInput>): Router {
  const router = Router();
  const controller = createCatalogCrudController<T, TInput>(options);

  router.get('/', controller.list);
  router.post('/', requireAdmin, controller.create);
  router.put('/:itemId', requireAdmin, controller.update);
  router.delete('/:itemId', requireAdmin, controller.remove);

  return router;
}
