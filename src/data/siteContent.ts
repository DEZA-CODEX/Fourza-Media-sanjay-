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

export type FounderSkillIcon =
  | 'users'
  | 'layers'
  | 'trending'
  | 'briefcase'
  | 'pen'
  | 'lightbulb'
  | 'camera'
  | 'film'
  | 'code'
  | 'megaphone'
  | 'award'
  | 'sparkles';

export const FOUNDER_SKILL_ICONS: { value: FounderSkillIcon; label: string }[] = [
  { value: 'users', label: 'Leadership / Team' },
  { value: 'layers', label: 'Strategy / Systems' },
  { value: 'trending', label: 'Business / Growth' },
  { value: 'briefcase', label: 'Operations / Management' },
  { value: 'pen', label: 'Design / UI-UX' },
  { value: 'lightbulb', label: 'Problem Solving / Ideas' },
  { value: 'camera', label: 'Photography' },
  { value: 'film', label: 'Cinema / Production' },
  { value: 'code', label: 'Engineering / Web' },
  { value: 'megaphone', label: 'Marketing / Campaigns' },
  { value: 'award', label: 'Quality / Brand' },
  { value: 'sparkles', label: 'Creative / Motion' },
];

export type FounderSkill = {
  id: string;
  title: string;
  description: string;
  icon: FounderSkillIcon | string;
};

export const FOUNDER_ROLE_PRESETS: string[] = [
  'Founder',
  'Co-Founder',
  'CEO',
  'Managing Director',
  'Creative Director',
  'Operations Lead',
  'Strategy Officer',
  'Partner',
  'Full Stack Web Developer',
  'Cinematographer',
  'Lead Photographer',
  'Video Editor',
  'Art Director',
  'Marketing Head',
];

export type FounderItem = {
  id: string;
  slug?: string;
  name: string;
  role: string;
  roles?: string[];
  bio: string;
  image: string;
  imagePosition?: string;
  standingImage?: string;
  standingImagePosition?: string;
  skills?: FounderSkill[];
  instagram?: string;
  linkedin?: string;
  email?: string;
};

export function getFounderRoles(founder: Pick<FounderItem, 'role' | 'roles'>): string[] {
  if (Array.isArray(founder.roles)) {
    const cleaned = founder.roles.map((r) => String(r ?? '').trim()).filter(Boolean);
    if (cleaned.length > 0) return cleaned;
  }
  const raw = (founder.role || '').trim();
  if (!raw) return ['Co-Founder'];
  const parts = raw
    .split(/\s*[·|]\s*/)
    .map((p) => p.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [raw];
}

export function formatFounderRoles(roles: string[]): string {
  const cleaned = roles.map((r) => r.trim()).filter(Boolean);
  return cleaned.length > 0 ? cleaned.join(' · ') : 'Co-Founder';
}

export function getFounderSlug(founder: Pick<FounderItem, 'slug' | 'name' | 'id'>): string {
  const raw = (founder.slug || founder.name || founder.id).trim().toLowerCase();
  const slug = raw.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return slug || founder.id;
}

export const defaultFounderSkillsFallback: FounderSkill[] = [
  {
    id: 'skill-leadership',
    title: 'Leadership',
    description: 'Guiding creative and production teams with clarity, decisive direction, and accountability.',
    icon: 'users',
  },
  {
    id: 'skill-strategy',
    title: 'Product Strategy',
    description: 'Translating brand ambitions into structured roadmaps and memorable audience experiences.',
    icon: 'layers',
  },
  {
    id: 'skill-growth',
    title: 'Business Development',
    description: 'Building lasting partnerships across institutions, brands, and large-scale productions.',
    icon: 'trending',
  },
  {
    id: 'skill-management',
    title: 'Team Management',
    description: 'Coordinating multi-disciplinary crews so every shoot and campaign delivers on schedule.',
    icon: 'briefcase',
  },
  {
    id: 'skill-vision',
    title: 'Creative Vision',
    description: 'Shaping cohesive visual identities, cinematic aesthetics, and unmistakable storytelling.',
    icon: 'pen',
  },
  {
    id: 'skill-problem-solving',
    title: 'Problem Solving',
    description: 'Turning live-event and digital challenges into fast, reliable real-world solutions.',
    icon: 'lightbulb',
  },
];

export function getFounderSkills(founder: FounderItem): FounderSkill[] {
  if (Array.isArray(founder.skills) && founder.skills.length > 0) {
    return founder.skills;
  }
  const match = defaultFounders.find((d) => d.id === founder.id || getFounderSlug(d) === getFounderSlug(founder));
  return match?.skills && match.skills.length > 0 ? match.skills : defaultFounderSkillsFallback;
}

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
  | 'gallery-bottom'
  | 'founders-bottom';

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
  founders: FounderItem[];
  customContainers: CustomContainer[];
};

export const CONTAINER_PLACEMENTS: { value: CustomContainerPlacement; label: string }[] = [
  { value: 'home-after-hero', label: 'Homepage — Below Hero Intro' },
  { value: 'home-after-clients', label: 'Homepage — Below Clients Marquee' },
  { value: 'home-after-featured', label: 'Homepage — Below Featured Work' },
  { value: 'home-before-contact', label: 'Homepage — Above Contact Section' },
  { value: 'portfolio-bottom', label: 'Portfolio Page — Below Services Grid' },
  { value: 'gallery-bottom', label: 'Gallery Page — Below Photo Grid' },
  { value: 'founders-bottom', label: 'Founders Page — Below Founders Grid' },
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

export const defaultFounders: FounderItem[] = [
  {
    id: 'founder-gowtham',
    slug: 'gowtham-radha-shanmugaraja',
    name: 'Gowtham Radha Shanmugaraja',
    role: 'Co-Founder & Creative Director',
    bio: 'Master of visual storytelling, art direction, and cinematic brand production across every shoot and stage.',
    image: '',
    imagePosition: 'center 10%',
    standingImage: '/founders/gowtham-standing.png',
    standingImagePosition: 'center bottom',
    skills: [
      {
        id: 'gowtham-1',
        title: 'Creative Direction',
        description: 'Leading visual language, lighting mood, and storytelling rhythm from concept board to final cut.',
        icon: 'sparkles',
      },
      {
        id: 'gowtham-2',
        title: 'Visual Storytelling',
        description: 'Crafting emotional wedding films, campus aftermovies, and commercials people remember.',
        icon: 'film',
      },
      {
        id: 'gowtham-3',
        title: 'Editorial Photography',
        description: 'Directing high-fashion model shoots, celebrity portraits, and signature frame compositions.',
        icon: 'camera',
      },
      {
        id: 'gowtham-4',
        title: 'Art Direction',
        description: 'Designing cohesive color palettes, stage aesthetics, and visual consistency across deliverables.',
        icon: 'pen',
      },
      {
        id: 'gowtham-5',
        title: 'Brand Identity',
        description: 'Shaping memorable visual identities that separate ambitious brands from the noise.',
        icon: 'award',
      },
      {
        id: 'gowtham-6',
        title: 'Campaign Concepts',
        description: 'Originating fresh ad concepts that stop the scroll and spark genuine audience emotion.',
        icon: 'lightbulb',
      },
    ],
  },
  {
    id: 'founder-sanjay',
    slug: 'sanjay-ragavendra',
    name: 'Sanjay Ragavendra',
    role: 'Partner & Full Stack Web Developer',
    bio: 'Crafting fast, cinematic web platforms and scalable digital experiences powering Fourza Media and client brands.',
    image: '',
    imagePosition: 'center 12%',
    standingImage: '/founders/sanjay-standing.png',
    standingImagePosition: 'center bottom',
    email: 'sanjayraga1610vino@gmail.com',
    skills: [
      {
        id: 'sanjay-1',
        title: 'Full Stack Engineering',
        description: 'Architecting end-to-end React, TypeScript, Node.js, and Supabase web applications built to scale.',
        icon: 'code',
      },
      {
        id: 'sanjay-2',
        title: 'UI / UX Vision',
        description: 'Designing dark editorial interfaces with intuitive flows, clean typography, and luxury feel.',
        icon: 'pen',
      },
      {
        id: 'sanjay-3',
        title: 'Motion & GSAP',
        description: 'Engineering silky 60fps scroll choreography, 3D coverflows, and responsive micro-interactions.',
        icon: 'sparkles',
      },
      {
        id: 'sanjay-4',
        title: 'Cloud & Databases',
        description: 'Building secure Auth, RLS policies, Storage pipelines, and automated Vercel deployments.',
        icon: 'layers',
      },
      {
        id: 'sanjay-5',
        title: 'Performance Tuning',
        description: 'Optimizing GPU compositing, image delivery, and Core Web Vitals for instant load times.',
        icon: 'trending',
      },
      {
        id: 'sanjay-6',
        title: 'Problem Solving',
        description: 'Transforming bold creative ideas into rock-solid, maintainable production software.',
        icon: 'lightbulb',
      },
    ],
  },
  {
    id: 'founder-arjun',
    slug: 'arjun-selvam',
    name: 'Arjun Selvam',
    role: 'Co-Founder & CEO',
    bio: "Strategic visionary leading Fourza Media's growth across live events, creative campaigns, and digital innovation.",
    image: '',
    imagePosition: 'center 10%',
    standingImage: '/founders/arjun-standing.png',
    standingImagePosition: 'center bottom',
    skills: [
      {
        id: 'arjun-1',
        title: 'Leadership',
        description: 'Guiding creative and production teams, making clear decisions, and driving results across every project.',
        icon: 'users',
      },
      {
        id: 'arjun-2',
        title: 'Brand Strategy',
        description: 'Positioning colleges, institutions, and emerging businesses with distinctive long-term creative roadmaps.',
        icon: 'layers',
      },
      {
        id: 'arjun-3',
        title: 'Business Development',
        description: 'Forging enduring partnerships and expanding Fourza Media across South India.',
        icon: 'trending',
      },
      {
        id: 'arjun-4',
        title: 'Team Management',
        description: 'Aligning directors, cinematographers, marketers, and engineers around unified production standards.',
        icon: 'briefcase',
      },
      {
        id: 'arjun-5',
        title: 'Creative Vision',
        description: 'Elevating every campaign from initial brief to cinema-grade brand presence.',
        icon: 'pen',
      },
      {
        id: 'arjun-6',
        title: 'Problem Solving',
        description: 'Turning tight timelines and complex client briefs into seamless, real-world execution.',
        icon: 'lightbulb',
      },
    ],
  },
  {
    id: 'founder-vengat',
    slug: 'vengat-ganesh',
    name: 'Vengat Ganesh',
    role: 'Co-Founder & Operations Lead',
    bio: 'Orchestrating large-scale event production, crew logistics, and seamless delivery across 400+ events.',
    image: '',
    imagePosition: 'center 10%',
    standingImage: '/founders/vengat-standing.png',
    standingImagePosition: 'center bottom',
    skills: [
      {
        id: 'vengat-1',
        title: 'Event Operations',
        description: 'Running multi-camera mega events, celebrity concerts, and institutional festivals without a hitch.',
        icon: 'briefcase',
      },
      {
        id: 'vengat-2',
        title: 'Production Logistics',
        description: 'Coordinating rigs, gear, venue timing, and multi-day shoots across Coimbatore and beyond.',
        icon: 'layers',
      },
      {
        id: 'vengat-3',
        title: 'Crew Leadership',
        description: 'Directing on-ground photographers, videographers, and coordinators under live stage pressure.',
        icon: 'users',
      },
      {
        id: 'vengat-4',
        title: 'Live Execution',
        description: 'Keeping 400+ college, school, wedding, and government events punctual and stress-free.',
        icon: 'film',
      },
      {
        id: 'vengat-5',
        title: 'Quality Assurance',
        description: 'Ensuring every gallery, edit, and deliverable meets Fourza Media standards before handover.',
        icon: 'award',
      },
      {
        id: 'vengat-6',
        title: 'Rapid Problem Solving',
        description: 'Resolving live venue, schedule, and production challenges in real time without missing a beat.',
        icon: 'lightbulb',
      },
    ],
  },
  {
    id: 'founder-johnson',
    slug: 'johnson',
    name: 'Johnson',
    role: 'Co-Founder & Strategy Officer',
    bio: 'Data-driven strategist turning brand goals and audience insights into measurable digital campaigns.',
    image: '',
    imagePosition: 'center 10%',
    standingImage: '/founders/johnson-standing.png?v=3',
    standingImagePosition: 'center bottom',
    skills: [
      {
        id: 'johnson-1',
        title: 'Digital Strategy',
        description: 'Designing full-funnel growth plans that align creative output with clear business outcomes.',
        icon: 'layers',
      },
      {
        id: 'johnson-2',
        title: 'Growth Analytics',
        description: 'Measuring reach, conversions, and engagement metrics to continually sharpen performance.',
        icon: 'trending',
      },
      {
        id: 'johnson-3',
        title: 'Social Media Growth',
        description: 'Building consistent, high-retention content calendars and communities across Instagram and YouTube.',
        icon: 'megaphone',
      },
      {
        id: 'johnson-4',
        title: 'Ad Campaigns',
        description: 'Structuring targeted promotional launches that maximize ROI for brands and institutions.',
        icon: 'sparkles',
      },
      {
        id: 'johnson-5',
        title: 'Audience Insights',
        description: 'Decoding what drives attention so every campaign lands with the right demographic.',
        icon: 'lightbulb',
      },
      {
        id: 'johnson-6',
        title: 'Brand Positioning',
        description: 'Clarifying brand voice, competitive edge, and market messaging for sustainable growth.',
        icon: 'award',
      },
    ],
  },
  {
    id: 'founder-surya',
    slug: 'surya',
    name: 'Surya',
    role: 'Executive Director · Operational Management',
    roles: ['Executive Director', 'Operational Management'],
    bio: 'Driving executive strategy, operational excellence, and scalable client delivery across Fourza Media Private Limited.',
    image: '',
    imagePosition: 'center 10%',
    standingImage: '/founders/surya-standing.png',
    standingImagePosition: 'center bottom',
    skills: [
      {
        id: 'surya-1',
        title: 'Executive Leadership',
        description: 'Steering company vision, partnerships, and cross-functional teams with clarity and decisiveness.',
        icon: 'users',
      },
      {
        id: 'surya-2',
        title: 'Operational Management',
        description: 'Building streamlined workflows and disciplined production schedules across every division.',
        icon: 'briefcase',
      },
      {
        id: 'surya-3',
        title: 'Client Relations',
        description: 'Fostering trusted, long-term collaborations with institutions, brands, and event partners.',
        icon: 'trending',
      },
      {
        id: 'surya-4',
        title: 'Resource Planning',
        description: 'Optimizing crews, budgets, and logistics so large-scale productions deliver smoothly.',
        icon: 'layers',
      },
      {
        id: 'surya-5',
        title: 'Quality Standards',
        description: 'Holding every campaign, live event, and deliverable to Fourza Media excellence.',
        icon: 'award',
      },
      {
        id: 'surya-6',
        title: 'Strategic Execution',
        description: 'Turning ambitious business goals into reliable, measurable real-world outcomes.',
        icon: 'lightbulb',
      },
    ],
  },
];

export const defaultSiteContent: SiteContent = {
  heroSlides: defaultHeroSlides,
  galleryItems: defaultGalleryItems,
  services: defaultServices,
  clientLogos: defaultClientLogos,
  founders: defaultFounders,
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
    founders:
      Array.isArray(override.founders) && override.founders.length > 0
        ? override.founders
        : defaultSiteContent.founders,
    customContainers: Array.isArray(override.customContainers)
      ? override.customContainers
      : defaultSiteContent.customContainers,
  };
}
