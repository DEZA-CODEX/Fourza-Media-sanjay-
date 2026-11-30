import {
  driveCelebrityEvents,
  driveCollegeEvents,
  driveCreativeModelShoots,
  driveImageUrl,
  driveSchoolEvents,
  driveWeddings,
  type DriveMediaEntry,
} from './driveMedia';

export type GalleryCategory =
  | 'Celebrity Events'
  | 'College Events'
  | 'Weddings'
  | 'School Events'
  | 'Model Shoots'
  | 'Official Events'
  | 'Advertisements'
  | 'Branding'
  | 'Photography';

export type GalleryItem = {
  src: string;
  thumbnail?: string;
  alt: string;
  category: GalleryCategory | string;
  position?: string;
};

function toDriveGalleryItems(entries: DriveMediaEntry[], category: GalleryCategory): GalleryItem[] {
  return entries.map(({ id, alt }) => ({
    src: driveImageUrl(id, 1800),
    thumbnail: driveImageUrl(id, 900),
    alt,
    category,
  }));
}

function interleaveGroups(groups: GalleryItem[][]): GalleryItem[] {
  const result: GalleryItem[] = [];
  const maxLength = Math.max(...groups.map((group) => group.length), 0);
  for (let i = 0; i < maxLength; i += 1) {
    for (const group of groups) {
      if (group[i]) result.push(group[i]);
    }
  }
  return result;
}

const driveGalleryItems = interleaveGroups([
  toDriveGalleryItems(driveCelebrityEvents, 'Celebrity Events'),
  toDriveGalleryItems(driveWeddings, 'Weddings'),
  toDriveGalleryItems(driveCollegeEvents, 'College Events'),
  toDriveGalleryItems(driveCreativeModelShoots, 'Model Shoots'),
  toDriveGalleryItems(driveSchoolEvents, 'School Events'),
]);

const supplementalGalleryItems: GalleryItem[] = [
  {
    src: '/services/photo-shoot-images/IMG_5790.JPG.jpeg',
    thumbnail: '/gallery-preview/IMG_5790.jpg',
    alt: 'Bridal portrait in traditional wedding attire',
    category: 'Weddings',
  },
  {
    src: '/services/photo-shoot-images/DSC01993-Edited.png',
    thumbnail: '/gallery-preview/DSC01993-Edited.jpg',
    alt: 'Fashion portrait from a creative model shoot',
    category: 'Model Shoots',
  },
  {
    src: 'https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=1800&q=85',
    alt: 'People gathered together at a public event',
    category: 'Official Events',
  },
  {
    src: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1400&q=85',
    alt: 'Fashion campaign imagery for advertising',
    category: 'Advertisements',
  },
  {
    src: '/services/photo-shoot-images/IMG_5791.JPG.jpeg',
    thumbnail: '/gallery-preview/IMG_5791.jpg',
    alt: 'Wedding portrait captured in natural light',
    category: 'Weddings',
  },
  {
    src: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1400&q=85',
    alt: 'Thoughtful workspace and brand environment',
    category: 'Branding',
  },
  {
    src: '/services/photo-shoot-images/DSC01671-Edited.png',
    thumbnail: '/gallery-preview/DSC01671-Edited.jpg',
    alt: 'Studio fashion portrait in monochrome',
    category: 'Photography',
  },
];

export const galleryItems: GalleryItem[] = [...driveGalleryItems, ...supplementalGalleryItems];
