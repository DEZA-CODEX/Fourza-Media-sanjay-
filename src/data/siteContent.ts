import { driveClientLogos, driveImageUrl } from './driveMedia';
import { galleryItems as defaultGalleryItems, type GalleryItem } from './gallery';
import { services as defaultServices, type Service } from './services';

export type HeroSlideItem = {
  id: string;
  src: string;
  alt: string;
  category: string;
  position: string;
  orientation: 'landscape' | 'portrait';
};

export type ClientLogoItem = {
  id: string;
  src: string;
  alt: string;
  position?: string;
};

export type CustomContainerCard = {
  id: string;
  title: string;
  tag: string;
  description: string;
  image: string;
  imagePosition?: string;
  link?: string;
};

export type CustomContainerLayout = 'banner' | 'cards' | 'gallery';

export type CustomContainerPlacement =
  | 'home-after-hero'
  | 'home-after-clients'
  | 'home-after-featured'
  | 'home-before-contact'
  | 'portfolio-bottom'
  | 'gallery-bottom';

export type CustomContainer = {
  id: string;
  visible: boolean;
  kicker: string;
  title: string;
  accentTitle: string;
  description: string;
  layout: CustomContainerLayout;
  placement: CustomContainerPlacement;
  image: string;
  imagePosition?: string;
  ctaLabel: string;
  ctaHref: string;
  cards: CustomContainerCard[];
};

export type SiteContent = {
  heroSlides: HeroSlideItem[];
  galleryItems: GalleryItem[];
  services: Service[];
  clientLogos: ClientLogoItem[];
  customContainers: CustomContainer[];
};

export const CONTAINER_PLACEMENTS: { value: CustomContainerPlacement; label: string }[] = [
  { value: 'home-after-hero', label: 'Homepage — Below Hero Intro' },
  { value: 'home-after-clients', label: 'Homepage — Below Clients Marquee' },
  { value: 'home-after-featured', label: 'Homepage — Below Featured Work' },
  { value: 'home-before-contact', label: 'Homepage — Above Contact Section' },
  { value: 'portfolio-bottom', label: 'Portfolio Page — Below Services Grid' },
  { value: 'gallery-bottom', label: 'Gallery Page — Below Photo Grid' },
];

export const CONTAINER_LAYOUTS: { value: CustomContainerLayout; label: string; hint: string }[] = [
  { value: 'banner', label: 'Split Banner Showcase', hint: 'Large editorial text + featured image + optional CTA button' },
  { value: 'cards', label: 'Image Cards Container', hint: 'Responsive multi-card grid with image, tag, title & text' },
  { value: 'gallery', label: 'Extra Photo Grid', hint: 'Clean 3-column visual photo grid with hover captions' },
];

export const defaultHeroSlides: HeroSlideItem[] = [
  {
    id: 'hero-01',
    src: '/hero/hero-01.jpg?v=4k',
    alt: 'Live stage concert performance beneath purple and blue spotlights',
    category: 'Live Events',
    position: 'center 25%',
    orientation: 'landscape',
  },
  {
    id: 'hero-02',
    src: '/hero/hero-02.jpg?v=4k',
    alt: 'Traditional Tamil wedding ceremony showered in rose petals',
    category: 'Wedding Cinema',
    position: 'center 30%',
    orientation: 'landscape',
  },
  {
    id: 'hero-03',
    src: '/hero/hero-03.jpg?v=4k',
    alt: 'Couple walking along the shoreline — Every step we take feels like a story written by the waves',
    category: 'Pre-Wedding',
    position: 'center 35%',
    orientation: 'portrait',
  },
  {
    id: 'hero-04',
    src: '/hero/hero-04.jpg?v=4k',
    alt: 'Golden editorial bridal portrait in soft natural light',
    category: 'Editorial Portraits',
    position: 'center 45%',
    orientation: 'landscape',
  },
  {
    id: 'hero-05',
    src: '/hero/hero-05.jpg?v=4k',
    alt: 'Couple seated together on the beach beside the ocean waves',
    category: 'Couple Stories',
    position: 'center 45%',
    orientation: 'portrait',
  },
];

export const defaultClientLogos: ClientLogoItem[] = driveClientLogos.map((logo) => ({
  id: logo.id,
  src: driveImageUrl(logo.id, 480),
  alt: logo.alt,
}));

export const defaultSiteContent: SiteContent = {
  heroSlides: defaultHeroSlides,
  galleryItems: defaultGalleryItems,
  services: defaultServices,
  clientLogos: defaultClientLogos,
  customContainers: [],
};

export function mergeSiteContent(override?: Partial<SiteContent> | null): SiteContent {
  if (!override || typeof override !== 'object') {
    return defaultSiteContent;
  }

  return {
    heroSlides:
      Array.isArray(override.heroSlides) && override.heroSlides.length > 0
        ? override.heroSlides
        : defaultSiteContent.heroSlides,
    galleryItems: Array.isArray(override.galleryItems)
      ? override.galleryItems
      : defaultSiteContent.galleryItems,
    services:
      Array.isArray(override.services) && override.services.length > 0
        ? override.services
        : defaultSiteContent.services,
    clientLogos: Array.isArray(override.clientLogos)
      ? override.clientLogos
      : defaultSiteContent.clientLogos,
    customContainers: Array.isArray(override.customContainers)
      ? override.customContainers
      : defaultSiteContent.customContainers,
  };
}
