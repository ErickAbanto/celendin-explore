export const MESSAGES = {
  APP_NAME: 'Celendín Explore API',
  DB_PROVIDER: 'mongodb-atlas',
  PLACE_REQUIRED: 'Nombre, ubicación y descripción son obligatorios.',
  PLACE_NOT_FOUND: 'Lugar no encontrado en MongoDB Atlas',
  PLACE_NOT_FOUND_SHORT: 'Lugar no encontrado',
  PLACE_RATE_LIMIT: 'Espera unos segundos antes de registrar otro lugar.',
  REVIEW_RATE_LIMIT: 'Espera un momento antes de enviar otra reseña.',
  DIRECTORY_REQUIRED: 'Nombre, especialidad y dirección son obligatorios.',
  DIRECTORY_NOT_FOUND: 'Establecimiento no encontrado en MongoDB Atlas',
  DIRECTORY_NOT_FOUND_SHORT: 'Establecimiento no encontrado',
  DIRECTORY_RATE_LIMIT:
    'Espera unos segundos antes de registrar otro establecimiento.',
  DIRECTORY_REVIEW_RATE_LIMIT:
    'Espera un momento antes de enviar otra calificación.',
  CATALOG_NOT_FOUND: 'Registro no encontrado en MongoDB Atlas',
} as const;
