import * as placesRepo from '../repositories/places.repository';
import * as directoryRepo from '../repositories/directory.repository';

// Limpia cualquier referencia antigua a /images/ en la nube
export async function runCleanupLegacyImagesJob(): Promise<void> {
  await Promise.all([
    placesRepo.clearLegacyPlaceImages(),
    directoryRepo.clearLegacyDirectoryImages(),
  ]);
}
