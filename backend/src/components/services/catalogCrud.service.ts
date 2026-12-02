import type { Model } from 'mongoose';
import type { DeleteResultDTO } from '@shared/types';
import { createCatalogRepository } from '../repositories/catalog.repository';
import { LIMITS } from '../constants/limits';
import { MESSAGES } from '../constants/messages';
import { HttpError } from '../utils/httpError';
import { cleanText, slugifyId, toPlainObject } from '../utils/helpers';
import { getMissingRequiredFields } from '../validators/catalog.validator';

export interface CatalogCrudOptions<
  T extends { id: string; orden?: number; imagen?: string },
  TInput extends Record<string, unknown>,
> {
  Model: Model<T>;
  prefix: string;
  sanitize: (body: Partial<TInput>) => TInput;
  required: readonly (keyof TInput & string)[];
  max?: number;
}

export function createCatalogCrudService<
  T extends { id: string; orden?: number; imagen?: string },
  TInput extends Record<string, unknown>,
>({
  Model,
  prefix,
  sanitize,
  required,
  max = LIMITS.MAX_CATALOG_ITEMS_DEFAULT,
}: CatalogCrudOptions<T, TInput>) {
  const repo = createCatalogRepository<T>(Model);

  return {
    list: () => repo.findAll(),

    create: async (body: Partial<TInput> & { id?: string } = {}): Promise<T> => {
      const data = sanitize(body);
      const missing = getMissingRequiredFields(data, required);
      if (missing.length > 0) {
        throw new HttpError(
          400,
          `Campos obligatorios: ${missing.join(', ')}`
        );
      }

      const id =
        cleanText(body?.id, 60) || slugifyId(prefix, data[required[0]]);

      const count = await repo.count();
      if (count >= max) {
        throw new HttpError(409, `Límite máximo de ${max} registros alcanzado.`);
      }

      const record = {
        ...(data as Record<string, unknown>),
        id,
        orden: count + 1,
      } as T;

      const created = await repo.create(record);
      const plain = toPlainObject<T>(created);
      if (!plain) {
        throw new HttpError(500, 'No se pudo serializar el registro.');
      }
      return plain;
    },

    update: async (
      itemId: string,
      body: Partial<TInput> = {}
    ): Promise<T> => {
      const data = sanitize(body);
      const missing = getMissingRequiredFields(data, required);
      if (missing.length > 0) {
        throw new HttpError(
          400,
          `Campos obligatorios: ${missing.join(', ')}`
        );
      }
      const updated = await repo.updateById(
        itemId,
        data as unknown as Partial<T>
      );
      const plain = toPlainObject<T>(updated);
      if (!plain) {
        throw new HttpError(404, MESSAGES.CATALOG_NOT_FOUND);
      }
      return plain;
    },

    remove: async (itemId: string): Promise<DeleteResultDTO> => {
      await repo.deleteById(itemId);
      return { ok: true, id: itemId };
    },
  };
}
