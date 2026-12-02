import { Culture } from '../models/Culture';
import { GalleryImage } from '../models/GalleryImage';

export const findAllCulture = () => Culture.find().sort({ orden: 1 });
export const findAllGalleryImages = () => GalleryImage.find().sort({ orden: 1 });
