import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, CheckCircle2, ChevronDown, ChevronUp, ImagePlus, Images, Layers, Plus, Sparkles, Star, Trash2, Users, X } from 'lucide-react';
import { handleDriveImageError, normalizeImageInput } from '../../data/driveMedia';
import {
  formatFounderRoles,
  FOUNDER_ROLE_PRESETS,
  FOUNDER_SKILL_ICONS,
  getFounderRoles,
  getFounderSkills,
  type ClientLogoItem,
  type FounderItem,
  type FounderSkill,
  type HeroSlideItem,
  type SiteContent,
} from '../../data/siteContent';
import type { GalleryItem } from '../../data/gallery';
import type { Service } from '../../data/services';
import type { UploadedMediaFile } from '../../lib/mediaUpload';
import { computeFocalPositionFromClick, FocalBadge, FocalPositionControl } from './FocalPositionControl';
import { ImageDropZone, ImageUploadButton } from './ImageUploadButton';

type MediaManagerPanelProps = {
  content: SiteContent;
  onChange: (next: SiteContent) => void;
  canManageFounders?: boolean;
};

type SubTab = 'hero' | 'gallery' | 'services' | 'clients' | 'founders';

const inputCls =
  'w-full border border-white/15 bg-black px-3.5 py-2.5 text-xs text-white outline-none transition-colors placeholder:text-white/25 focus:border-brand';
const labelCls = 'grid gap-1.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-white/45';

function moveItem<T>(list: T[], index: number, delta: -1 | 1): T[] {
  const target = index + delta;
  if (target < 0 || target >= list.length) return list;
  const copy = [...list];
  const [picked] = copy.splice(index, 1);
  copy.splice(target, 0, picked);
  return copy;
}

export default function MediaManagerPanel({
  content,
  onChange,
  canManageFounders = true,
}: MediaManagerPanelProps) {
  const [subTab, setSubTab] = useState<SubTab>('gallery');

  // Gallery filter + quick-add state
  const [galleryFilter, setGalleryFilter] = useState('All');
  const [newGalleryUrl, setNewGalleryUrl] = useState('');
  const [newGalleryAlt, setNewGalleryAlt] = useState('');
  const [newGalleryCat, setNewGalleryCat] = useState('Celebrity Events');
  const [customCategory, setCustomCategory] = useState('');
  const [newGalleryPos, setNewGalleryPos] = useState('center center');

  // Hero quick-add state
  const [newHeroUrl, setNewHeroUrl] = useState('');
  const [newHeroCat, setNewHeroCat] = useState('Featured');
  const [newHeroAlt, setNewHeroAlt] = useState('');
  const [newHeroPos, setNewHeroPos] = useState('center center');

  // Services sub-editor state
  const [selectedSlug, setSelectedSlug] = useState(content.services[0]?.slug ?? '');
  const [newServiceImg, setNewServiceImg] = useState('');

  // Client logos quick-add state
  const [newClientUrl, setNewClientUrl] = useState('');
  const [newClientAlt, setNewClientAlt] = useState('');

  // Founders quick-add state
  const [newFounderName, setNewFounderName] = useState('');
  const [newFounderRole, setNewFounderRole] = useState('');
  const [newFounderRoles, setNewFounderRoles] = useState<string[]>([]);
  const [newFounderBio, setNewFounderBio] = useState('');
  const [newFounderImg, setNewFounderImg] = useState('');
  const [newFounderStandingImg, setNewFounderStandingImg] = useState('');
  const [newFounderPos, setNewFounderPos] = useState('center 25%');
  const [newFounderInstagram, setNewFounderInstagram] = useState('');
  const [newFounderLinkedin, setNewFounderLinkedin] = useState('');
  const [newFounderEmail, setNewFounderEmail] = useState('');
  const [roleDrafts, setRoleDrafts] = useState<Record<string, string>>({});
  const [expandedSkillsFounderId, setExpandedSkillsFounderId] = useState<string | null>(null);

  // Upload feedback state
  const [uploadNotice, setUploadNotice] = useState('');
  const [uploadError, setUploadError] = useState('');

  const announceUpload = (message: string) => {
    setUploadError('');
    setUploadNotice(message);
  };

  const reportUploadError = (message: string) => {
    setUploadNotice('');
    setUploadError(message);
  };

  const galleryCategories = useMemo(
    () => Array.from(new Set(['Celebrity Events', 'College Events', 'Weddings', 'School Events', 'Model Shoots', 'Official Events', 'Advertisements', 'Branding', 'Photography', ...content.galleryItems.map((i) => i.category)])),
    [content.galleryItems],
  );

  const visibleGallery = useMemo(
    () =>
      content.galleryItems
        .map((item, idx) => ({ item, idx }))
        .filter(({ item }) => galleryFilter === 'All' || item.category === galleryFilter),
    [content.galleryItems, galleryFilter],
  );

  const selectedServiceIndex = useMemo(() => {
    const found = content.services.findIndex((svc) => svc.slug === selectedSlug);
    return found >= 0 ? found : 0;
  }, [content.services, selectedSlug]);

  const activeService: Service | undefined = content.services[selectedServiceIndex];

  const updateHero = (slides: HeroSlideItem[]) => onChange({ ...content, heroSlides: slides });
  const updateGallery = (items: GalleryItem[]) => onChange({ ...content, galleryItems: items });
  const updateServices = (services: Service[]) => onChange({ ...content, services });
  const updateClients = (clientLogos: ClientLogoItem[]) => onChange({ ...content, clientLogos });
  const updateFounders = (founders: FounderItem[]) => onChange({ ...content, founders });

  const addNewFounderRoleChip = (rawRole?: string) => {
    const label = (rawRole ?? newFounderRole).trim();
    if (!label) return;
    if (!newFounderRoles.some((r) => r.toLowerCase() === label.toLowerCase())) {
      setNewFounderRoles((prev) => [...prev, label]);
    }
    if (!rawRole) setNewFounderRole('');
  };

  const addFounder = () => {
    if (!newFounderName.trim()) return;
    const image = newFounderImg.trim() ? normalizeImageInput(newFounderImg, 1200) : '';
    const standingImage = newFounderStandingImg.trim() ? normalizeImageInput(newFounderStandingImg, 1600) : '';
    const combinedRoles = [...newFounderRoles];
    if (
      newFounderRole.trim() &&
      !combinedRoles.some((r) => r.toLowerCase() === newFounderRole.trim().toLowerCase())
    ) {
      combinedRoles.push(newFounderRole.trim());
    }
    const finalRoles = combinedRoles.length > 0 ? combinedRoles : ['Co-Founder'];
    updateFounders([
      ...content.founders,
      {
        id: `founder-${Date.now()}`,
        name: newFounderName.trim(),
        role: formatFounderRoles(finalRoles),
        roles: finalRoles,
        bio: newFounderBio.trim() || 'Leadership & creative direction at Fourza Media Private Limited.',
        image,
        imagePosition: newFounderPos.trim() || 'center 12%',
        standingImage,
        standingImagePosition: 'center bottom',
        ...(newFounderInstagram.trim() ? { instagram: newFounderInstagram.trim() } : {}),
        ...(newFounderLinkedin.trim() ? { linkedin: newFounderLinkedin.trim() } : {}),
        ...(newFounderEmail.trim() ? { email: newFounderEmail.trim() } : {}),
      },
    ]);
    setNewFounderName('');
    setNewFounderRole('');
    setNewFounderRoles([]);
    setNewFounderBio('');
    setNewFounderImg('');
    setNewFounderStandingImg('');
    setNewFounderPos('center 25%');
    setNewFounderInstagram('');
    setNewFounderLinkedin('');
    setNewFounderEmail('');
  };

  const updateFounderRoles = (founderIdx: number, nextRoles: string[]) => {
    const cleaned = nextRoles.map((r) => r.trim());
    const nonEmpty = cleaned.filter(Boolean);
    updateFounders(
      content.founders.map((row, i) =>
        i === founderIdx
          ? {
              ...row,
              roles: cleaned,
              role: formatFounderRoles(nonEmpty),
            }
          : row,
      ),
    );
  };

  const appendFounderRole = (founderIdx: number, founderId: string, rawRole?: string) => {
    const candidate = (rawRole ?? roleDrafts[founderId] ?? '').trim();
    if (!candidate) return;
    const founder = content.founders[founderIdx];
    if (!founder) return;
    const existing = getFounderRoles(founder);
    if (existing.some((r) => r.toLowerCase() === candidate.toLowerCase())) {
      if (!rawRole) setRoleDrafts((prev) => ({ ...prev, [founderId]: '' }));
      return;
    }
    updateFounderRoles(founderIdx, [...existing, candidate]);
    if (!rawRole) setRoleDrafts((prev) => ({ ...prev, [founderId]: '' }));
  };

  const updateFounderSkills = (founderIdx: number, nextSkills: FounderSkill[]) => {
    updateFounders(
      content.founders.map((row, i) => (i === founderIdx ? { ...row, skills: nextSkills } : row)),
    );
  };

  const addHeroSlide = () => {
    const normalized = normalizeImageInput(newHeroUrl, 3840);
    if (!normalized) return;
    updateHero([
      ...content.heroSlides,
      {
        id: `hero-${Date.now()}`,
        src: normalized,
        alt: newHeroAlt.trim() || 'Fourza Media hero visual',
        category: newHeroCat.trim() || 'Featured',
        position: newHeroPos.trim() || 'center center',
        orientation: 'landscape',
      },
    ]);
    setNewHeroUrl('');
    setNewHeroAlt('');
    setNewHeroPos('center center');
  };

  const addGalleryPhoto = () => {
    const src = normalizeImageInput(newGalleryUrl, 1800);
    if (!src) return;
    const category = (customCategory.trim() || newGalleryCat).trim() || 'Photography';
    const thumb = src.startsWith('https://lh3.googleusercontent.com/d/')
      ? src.replace(/=w\d+$/, '=w900')
      : undefined;
    const pos = newGalleryPos.trim() || 'center center';
    updateGallery([
      {
        src,
        ...(thumb ? { thumbnail: thumb } : {}),
        alt: newGalleryAlt.trim() || `${category} photo by Fourza Media`,
        category,
        position: pos,
      },
      ...content.galleryItems,
    ]);
    setNewGalleryUrl('');
    setNewGalleryAlt('');
    setCustomCategory('');
    setNewGalleryPos('center center');
  };

  const patchActiveService = (patch: Partial<Service>) => {
    if (!activeService) return;
    const next = content.services.map((svc, idx) =>
      idx === selectedServiceIndex ? { ...svc, ...patch } : svc,
    );
    updateServices(next);
  };

  const setServiceDetailImagePosition = (imgUrl: string, position: string) => {
    if (!activeService) return;
    patchActiveService({
      imagePositions: {
        ...(activeService.imagePositions ?? {}),
        [imgUrl]: position,
      },
    });
  };

  const addImageToActiveService = () => {
    if (!activeService) return;
    const normalized = normalizeImageInput(newServiceImg, 1600);
    if (!normalized) return;
    patchActiveService({ images: [...activeService.images, normalized] });
    setNewServiceImg('');
  };

  const addClientLogo = () => {
    const normalized = normalizeImageInput(newClientUrl, 480);
    if (!normalized) return;
    updateClients([
      ...content.clientLogos,
      {
        id: `client-${Date.now()}`,
        src: normalized,
        alt: newClientAlt.trim() || `Client logo ${content.clientLogos.length + 1}`,
      },
    ]);
    setNewClientUrl('');
    setNewClientAlt('');
  };

  const handleUploadGalleryFiles = (files: UploadedMediaFile[]) => {
    const category = (customCategory.trim() || newGalleryCat).trim() || 'Photography';
    const pos = newGalleryPos.trim() || 'center center';
    const nextItems: GalleryItem[] = files.map((file) => ({
      src: file.url,
      alt: (files.length === 1 && newGalleryAlt.trim()) || file.alt || `${category} photo by Fourza Media`,
      category,
      position: pos,
    }));
    updateGallery([...nextItems, ...content.galleryItems]);
    setNewGalleryAlt('');
    setCustomCategory('');
    announceUpload(
      `Uploaded ${files.length} photo${files.length > 1 ? 's' : ''} to Gallery (${category}). Click "Save & Publish" above to make live.`,
    );
  };

  const handleUploadHeroFiles = (files: UploadedMediaFile[]) => {
    const now = Date.now();
    const pos = newHeroPos.trim() || 'center center';
    const nextSlides: HeroSlideItem[] = files.map((file, i) => ({
      id: `hero-${now}-${i}`,
      src: file.url,
      alt: (files.length === 1 && newHeroAlt.trim()) || file.alt || 'Fourza Media hero visual',
      category: newHeroCat.trim() || 'Featured',
      position: pos,
      orientation: file.orientation,
    }));
    updateHero([...content.heroSlides, ...nextSlides]);
    setNewHeroAlt('');
    announceUpload(
      `Uploaded ${files.length} hero slide${files.length > 1 ? 's' : ''}. Click "Save & Publish" above to make live.`,
    );
  };

  const handleUploadServiceFiles = (files: UploadedMediaFile[]) => {
    if (!activeService) return;
    patchActiveService({ images: [...activeService.images, ...files.map((file) => file.url)] });
    announceUpload(
      `Uploaded ${files.length} photo${files.length > 1 ? 's' : ''} to ${activeService.title}. Click "Save & Publish" above to make live.`,
    );
  };

  const handleUploadClientFiles = (files: UploadedMediaFile[]) => {
    const now = Date.now();
    const nextLogos: ClientLogoItem[] = files.map((file, i) => ({
      id: `client-${now}-${i}`,
      src: file.url,
      alt:
        (files.length === 1 && newClientAlt.trim()) ||
        file.alt ||
        `Client logo ${content.clientLogos.length + i + 1}`,
    }));
    updateClients([...content.clientLogos, ...nextLogos]);
    setNewClientAlt('');
    announceUpload(
      `Uploaded ${files.length} client logo${files.length > 1 ? 's' : ''}. Click "Save & Publish" above to make live.`,
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border border-white/10 bg-white/[0.03] p-4 sm:p-5">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['gallery', `Gallery (${content.galleryItems.length})`, Images],
              ['hero', `Hero Slider (${content.heroSlides.length})`, Sparkles],
              ['services', `Portfolio & Services (${content.services.length})`, Layers],
              ['clients', `Client Logos (${content.clientLogos.length})`, Star],
              ...(canManageFounders ? ([['founders', `Founders (${content.founders.length})`, Users]] as const) : []),
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSubTab(key)}
              className={`inline-flex cursor-pointer items-center gap-2 border px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] transition-colors ${
                subTab === key
                  ? 'border-brand bg-brand text-black'
                  : 'border-white/15 bg-black/50 text-white/65 hover:border-brand/50 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-white/45">
          <span className="text-brand">Upload images directly</span> from your device (up to 20 MB) or paste any Google Drive / image link.
        </p>
      </div>

      {uploadNotice && (
        <div className="flex items-center justify-between gap-3 border border-emerald-400/35 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
            {uploadNotice}
          </span>
          <button
            type="button"
            onClick={() => setUploadNotice('')}
            aria-label="Dismiss upload notice"
            className="cursor-pointer text-emerald-200/70 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {uploadError && (
        <div className="flex items-center justify-between gap-3 border border-red-400/35 bg-red-500/10 px-4 py-3 text-xs text-red-200">
          <span>{uploadError}</span>
          <button
            type="button"
            onClick={() => setUploadError('')}
            aria-label="Dismiss upload error"
            className="cursor-pointer text-red-200/70 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* GALLERY MANAGER */}
      {subTab === 'gallery' && (
        <div className="space-y-6">
          <div className="border border-white/10 bg-white/[0.03] p-5">
            <h3 className="flex items-center gap-2 font-display text-lg font-bold uppercase text-white">
              <ImagePlus className="h-4 w-4 text-brand" /> Add Gallery Image
            </h3>
            <div className="mt-4">
              <ImageDropZone
                folder="gallery"
                multiple
                title="Upload gallery photo(s) directly"
                hint={`Adds directly under "${(customCategory.trim() || newGalleryCat).trim() || 'Photography'}". Drag & drop or pick multiple JPG, PNG, WebP, AVIF, GIF files (max 20 MB each).`}
                onUploaded={handleUploadGalleryFiles}
                onError={reportUploadError}
              />
            </div>
            <div className="mt-4 flex items-center gap-3 text-[9px] font-semibold uppercase tracking-[0.18em] text-white/35">
              <span className="h-px flex-1 bg-white/10" />
              <span>Category / Caption &amp; Optional Link</span>
              <span className="h-px flex-1 bg-white/10" />
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-12">
              <label className={`${labelCls} md:col-span-5`}>
                Image URL or Google Drive Link
                <input
                  value={newGalleryUrl}
                  onChange={(e) => setNewGalleryUrl(e.target.value)}
                  placeholder="https://drive.google.com/file/d/.../view or https://..."
                  className={inputCls}
                />
              </label>
              <label className={`${labelCls} md:col-span-3`}>
                Category
                <select
                  value={newGalleryCat}
                  onChange={(e) => setNewGalleryCat(e.target.value)}
                  className={inputCls}
                >
                  {galleryCategories.map((cat) => (
                    <option key={cat} value={cat} className="bg-zinc-950">
                      {cat}
                    </option>
                  ))}
                </select>
              </label>
              <label className={`${labelCls} md:col-span-4`}>
                Or New Category (optional)
                <input
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  placeholder="e.g. Corporate Events"
                  className={inputCls}
                />
              </label>
              <label className={`${labelCls} md:col-span-6`}>
                Caption / Alt Text
                <input
                  value={newGalleryAlt}
                  onChange={(e) => setNewGalleryAlt(e.target.value)}
                  placeholder="Short description of this photo"
                  className={inputCls}
                />
              </label>
              <label className={`${labelCls} md:col-span-3`}>
                Focal Position
                <input
                  value={newGalleryPos}
                  onChange={(e) => setNewGalleryPos(e.target.value)}
                  placeholder="center 30%"
                  className={inputCls}
                />
              </label>
              <div className="flex items-end md:col-span-3">
                <button
                  type="button"
                  onClick={addGalleryPhoto}
                  disabled={!newGalleryUrl.trim()}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 bg-brand px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.18em] text-black transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" /> Add Link
                </button>
              </div>
            </div>
            {newGalleryUrl.trim() && (
              <div className="mt-4 flex items-center gap-4 border-t border-white/10 pt-4">
                <img
                  src={normalizeImageInput(newGalleryUrl, 600)}
                  alt="Preview"
                  referrerPolicy="no-referrer"
                  onError={handleDriveImageError}
                  style={{ objectPosition: newGalleryPos || 'center center' }}
                  className="h-16 w-24 border border-white/15 bg-black object-cover"
                />
                <p className="text-[11px] text-white/50">Live preview with focal position ({newGalleryPos || 'center center'}).</p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {['All', ...Array.from(new Set(content.galleryItems.map((i) => i.category)))].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setGalleryFilter(cat)}
                className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-[10px] uppercase tracking-[0.16em] transition-colors ${
                  galleryFilter === cat
                    ? 'border-brand bg-brand text-black font-semibold'
                    : 'border-white/15 text-white/55 hover:border-brand/50 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleGallery.map(({ item, idx }) => (
              <div key={`${item.src}-${idx}`} className="flex flex-col border border-white/10 bg-white/[0.025]">
                <div
                  onClick={(e) => {
                    const pos = computeFocalPositionFromClick(e);
                    if (!pos) return;
                    updateGallery(content.galleryItems.map((row, i) => (i === idx ? { ...row, position: pos } : row)));
                  }}
                  title="Click anywhere on the image to set its focal point"
                  className="group relative aspect-[16/10] w-full cursor-crosshair overflow-hidden bg-zinc-950"
                >
                  <img
                    src={item.thumbnail ?? item.src}
                    alt={item.alt}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={handleDriveImageError}
                    style={{ objectPosition: item.position || 'center center' }}
                    className="h-full w-full object-cover"
                  />
                  <span className="pointer-events-none absolute left-2.5 top-2.5 bg-black/75 px-2 py-1 font-mono text-[9px] uppercase tracking-[0.16em] text-brand">
                    #{idx + 1} · {item.category}
                  </span>
                  <FocalBadge position={item.position} />
                </div>
                <div className="flex flex-1 flex-col gap-3 p-4">
                  <div className="grid gap-1.5">
                    <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/45">
                      Image File or Link
                    </span>
                    <div className="flex gap-1.5">
                      <input
                        value={item.src}
                        onChange={(e) => {
                          const normalized = normalizeImageInput(e.target.value, 1800);
                          const thumb = normalized.startsWith('https://lh3.googleusercontent.com/d/')
                            ? normalized.replace(/=w\d+$/, '=w900')
                            : undefined;
                          updateGallery(
                            content.galleryItems.map((row, i) =>
                              i === idx ? { ...row, src: normalized, thumbnail: thumb } : row,
                            ),
                          );
                        }}
                        className={inputCls}
                      />
                      <ImageUploadButton
                        folder="gallery"
                        variant="compact"
                        label="Replace"
                        onUploaded={([uploaded]) => {
                          if (!uploaded) return;
                          updateGallery(
                            content.galleryItems.map((row, i) =>
                              i === idx ? { ...row, src: uploaded.url, thumbnail: undefined } : row,
                            ),
                          );
                          announceUpload('Replaced gallery image. Click "Save & Publish" above to make live.');
                        }}
                        onError={reportUploadError}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className={labelCls}>
                      Category
                      <input
                        value={item.category}
                        onChange={(e) =>
                          updateGallery(
                            content.galleryItems.map((row, i) =>
                              i === idx ? { ...row, category: e.target.value } : row,
                            ),
                          )
                        }
                        className={inputCls}
                      />
                    </label>
                    <label className={labelCls}>
                      Caption
                      <input
                        value={item.alt}
                        onChange={(e) =>
                          updateGallery(
                            content.galleryItems.map((row, i) =>
                              i === idx ? { ...row, alt: e.target.value } : row,
                            ),
                          )
                        }
                        className={inputCls}
                      />
                    </label>
                  </div>
                  <FocalPositionControl
                    value={item.position}
                    onChange={(position) =>
                      updateGallery(
                        content.galleryItems.map((row, i) => (i === idx ? { ...row, position } : row)),
                      )
                    }
                  />
                  <div className="mt-auto flex items-center justify-between border-t border-white/10 pt-3">
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateGallery(moveItem(content.galleryItems, idx, -1))}
                        disabled={idx === 0}
                        aria-label="Move earlier"
                        className="cursor-pointer border border-white/15 p-1.5 text-white/60 hover:border-brand hover:text-brand disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateGallery(moveItem(content.galleryItems, idx, 1))}
                        disabled={idx === content.galleryItems.length - 1}
                        aria-label="Move later"
                        className="cursor-pointer border border-white/15 p-1.5 text-white/60 hover:border-brand hover:text-brand disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => updateGallery(content.galleryItems.filter((_, i) => i !== idx))}
                      className="inline-flex cursor-pointer items-center gap-1.5 border border-red-400/25 px-2.5 py-1.5 text-[9px] uppercase tracking-[0.14em] text-red-300 hover:bg-red-500/15"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* HERO SLIDER MANAGER */}
      {subTab === 'hero' && (
        <div className="space-y-6">
          <div className="border border-white/10 bg-white/[0.03] p-5">
            <h3 className="flex items-center gap-2 font-display text-lg font-bold uppercase text-white">
              <ImagePlus className="h-4 w-4 text-brand" /> Add Hero Slide
            </h3>
            <div className="mt-4">
              <ImageDropZone
                folder="hero"
                multiple
                title="Upload 4K hero slide image(s)"
                hint="Orientation (landscape/portrait) is detected automatically. Drag & drop or pick images up to 20 MB."
                onUploaded={handleUploadHeroFiles}
                onError={reportUploadError}
              />
            </div>
            <div className="mt-4 flex items-center gap-3 text-[9px] font-semibold uppercase tracking-[0.18em] text-white/35">
              <span className="h-px flex-1 bg-white/10" />
              <span>Or Add via Link / Set Tag &amp; Alt</span>
              <span className="h-px flex-1 bg-white/10" />
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-12">
              <label className={`${labelCls} md:col-span-4`}>
                Image URL or Drive Link
                <input
                  value={newHeroUrl}
                  onChange={(e) => setNewHeroUrl(e.target.value)}
                  placeholder="https://drive.google.com/file/d/... or /hero/hero-01.jpg"
                  className={inputCls}
                />
              </label>
              <label className={`${labelCls} md:col-span-2`}>
                Category Tag
                <input
                  value={newHeroCat}
                  onChange={(e) => setNewHeroCat(e.target.value)}
                  placeholder="Live Events"
                  className={inputCls}
                />
              </label>
              <label className={`${labelCls} md:col-span-3`}>
                Focal Position
                <input
                  value={newHeroPos}
                  onChange={(e) => setNewHeroPos(e.target.value)}
                  placeholder="center 30%"
                  className={inputCls}
                />
              </label>
              <label className={`${labelCls} md:col-span-3`}>
                Alt Description
                <input
                  value={newHeroAlt}
                  onChange={(e) => setNewHeroAlt(e.target.value)}
                  placeholder="Describe the hero frame"
                  className={inputCls}
                />
              </label>
            </div>
            <button
              type="button"
              onClick={addHeroSlide}
              disabled={!newHeroUrl.trim()}
              className="mt-4 inline-flex cursor-pointer items-center gap-2 bg-brand px-5 py-2.5 text-[10px] font-bold uppercase tracking-[0.18em] text-black hover:bg-white disabled:opacity-40"
            >
              <Plus className="h-4 w-4" /> Add Link Slide
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {content.heroSlides.map((slide, idx) => (
              <div key={slide.id} className="border border-white/10 bg-white/[0.025] p-4">
                <div
                  onClick={(e) => {
                    const pos = computeFocalPositionFromClick(e);
                    if (!pos) return;
                    updateHero(content.heroSlides.map((row, i) => (i === idx ? { ...row, position: pos } : row)));
                  }}
                  title="Click anywhere on the slide to set its focal point"
                  className="group relative aspect-[16/9] w-full cursor-crosshair overflow-hidden bg-zinc-950"
                >
                  <img
                    src={slide.src}
                    alt={slide.alt}
                    referrerPolicy="no-referrer"
                    onError={handleDriveImageError}
                    style={{ objectPosition: slide.position || 'center center' }}
                    className="h-full w-full object-cover"
                  />
                  <span className="pointer-events-none absolute left-3 top-3 bg-black/75 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.16em] text-brand">
                    Slide {idx + 1} · {slide.category}
                  </span>
                  <FocalBadge position={slide.position} />
                </div>
                <div className="mt-4 grid gap-3">
                  <div className="grid gap-1.5">
                    <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/45">
                      Image File or Link
                    </span>
                    <div className="flex gap-1.5">
                      <input
                        value={slide.src}
                        onChange={(e) =>
                          updateHero(
                            content.heroSlides.map((row, i) =>
                              i === idx ? { ...row, src: normalizeImageInput(e.target.value, 3840) } : row,
                            ),
                          )
                        }
                        className={inputCls}
                      />
                      <ImageUploadButton
                        folder="hero"
                        variant="compact"
                        label="Replace"
                        onUploaded={([uploaded]) => {
                          if (!uploaded) return;
                          updateHero(
                            content.heroSlides.map((row, i) =>
                              i === idx ? { ...row, src: uploaded.url, orientation: uploaded.orientation } : row,
                            ),
                          );
                          announceUpload(`Replaced Slide ${idx + 1}. Click "Save & Publish" above to make live.`);
                        }}
                        onError={reportUploadError}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className={labelCls}>
                      Category
                      <input
                        value={slide.category}
                        onChange={(e) =>
                          updateHero(
                            content.heroSlides.map((row, i) =>
                              i === idx ? { ...row, category: e.target.value } : row,
                            ),
                          )
                        }
                        className={inputCls}
                      />
                    </label>
                    <label className={labelCls}>
                      Orientation
                      <select
                        value={slide.orientation}
                        onChange={(e) =>
                          updateHero(
                            content.heroSlides.map((row, i) =>
                              i === idx
                                ? { ...row, orientation: e.target.value === 'portrait' ? 'portrait' : 'landscape' }
                                : row,
                            ),
                          )
                        }
                        className={inputCls}
                      >
                        <option value="landscape" className="bg-zinc-950">Landscape</option>
                        <option value="portrait" className="bg-zinc-950">Portrait</option>
                      </select>
                    </label>
                  </div>
                  <FocalPositionControl
                    value={slide.position}
                    onChange={(position) =>
                      updateHero(
                        content.heroSlides.map((row, i) => (i === idx ? { ...row, position } : row)),
                      )
                    }
                  />
                  <label className={labelCls}>
                    Alt Text
                    <input
                      value={slide.alt}
                      onChange={(e) =>
                        updateHero(
                          content.heroSlides.map((row, i) => (i === idx ? { ...row, alt: e.target.value } : row)),
                        )
                      }
                      className={inputCls}
                    />
                  </label>
                  <div className="flex items-center justify-between border-t border-white/10 pt-3">
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateHero(moveItem(content.heroSlides, idx, -1))}
                        disabled={idx === 0}
                        className="cursor-pointer border border-white/15 p-1.5 text-white/60 hover:border-brand hover:text-brand disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateHero(moveItem(content.heroSlides, idx, 1))}
                        disabled={idx === content.heroSlides.length - 1}
                        className="cursor-pointer border border-white/15 p-1.5 text-white/60 hover:border-brand hover:text-brand disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      disabled={content.heroSlides.length <= 1}
                      onClick={() => updateHero(content.heroSlides.filter((_, i) => i !== idx))}
                      className="inline-flex cursor-pointer items-center gap-1.5 border border-red-400/25 px-2.5 py-1.5 text-[9px] uppercase tracking-[0.14em] text-red-300 hover:bg-red-500/15 disabled:opacity-30"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PORTFOLIO / SERVICES MANAGER */}
      {subTab === 'services' && activeService && (
        <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
          <div className="flex flex-row gap-2 overflow-x-auto border border-white/10 bg-white/[0.025] p-3 lg:flex-col">
            {content.services.map((svc) => (
              <button
                key={svc.slug}
                type="button"
                onClick={() => setSelectedSlug(svc.slug)}
                className={`shrink-0 cursor-pointer border px-3.5 py-2.5 text-left text-xs transition-colors ${
                  svc.slug === activeService.slug
                    ? 'border-brand bg-brand/15 font-semibold text-brand'
                    : 'border-white/10 text-white/65 hover:border-white/30 hover:text-white'
                }`}
              >
                <span className="block">{svc.title}</span>
                <span className="mt-0.5 block font-mono text-[9px] text-white/40">{svc.images.length} images</span>
              </button>
            ))}
          </div>

          <div className="space-y-5 border border-white/10 bg-white/[0.03] p-5">
            <div className="grid gap-4 md:grid-cols-2">
              <label className={labelCls}>
                Service Title
                <input
                  value={activeService.title}
                  onChange={(e) => patchActiveService({ title: e.target.value })}
                  className={inputCls}
                />
              </label>
              <label className={labelCls}>
                Category Label
                <input
                  value={activeService.category}
                  onChange={(e) => patchActiveService({ category: e.target.value })}
                  className={inputCls}
                />
              </label>
            </div>
            <label className={labelCls}>
              Summary
              <textarea
                rows={2}
                value={activeService.summary}
                onChange={(e) => patchActiveService({ summary: e.target.value })}
                className={inputCls}
              />
            </label>
            <div className="grid items-start gap-4 border-y border-white/10 py-4 md:grid-cols-[200px_1fr]">
              <div
                onClick={(e) => {
                  const pos = computeFocalPositionFromClick(e);
                  if (pos) patchActiveService({ imagePosition: pos });
                }}
                title="Click anywhere on the cover image to set its focal point"
                className="group relative aspect-[16/10] w-full cursor-crosshair overflow-hidden border border-white/15 bg-black"
              >
                <img
                  src={activeService.image}
                  alt={activeService.title}
                  referrerPolicy="no-referrer"
                  onError={handleDriveImageError}
                  style={{ objectPosition: activeService.imagePosition || 'center center' }}
                  className="h-full w-full object-cover"
                />
                <FocalBadge position={activeService.imagePosition} />
              </div>
              <div className="grid gap-3">
                <div className="grid gap-1.5">
                  <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/45">
                    Cover Image — Upload or Paste Link
                  </span>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      value={activeService.image}
                      onChange={(e) => patchActiveService({ image: normalizeImageInput(e.target.value, 1600) })}
                      className={inputCls}
                    />
                    <ImageUploadButton
                      folder="services"
                      label="Upload Cover"
                      onUploaded={([uploaded]) => {
                        if (!uploaded) return;
                        patchActiveService({ image: uploaded.url });
                        announceUpload(
                          `Updated cover image for ${activeService.title}. Click "Save & Publish" above to make live.`,
                        );
                      }}
                      onError={reportUploadError}
                    />
                  </div>
                </div>
                <FocalPositionControl
                  label="Cover Focal Position (or click preview)"
                  value={activeService.imagePosition}
                  onChange={(imagePosition) => patchActiveService({ imagePosition })}
                />
              </div>
            </div>

            <div>
              <h4 className="font-display text-sm font-bold uppercase tracking-[0.04em] text-white">
                Detail Page Images ({activeService.images.length})
              </h4>
              <div className="mt-3">
                <ImageDropZone
                  folder="services"
                  multiple
                  title={`Upload photo(s) for ${activeService.title}`}
                  hint="Drag & drop or choose multiple photos from your device (up to 20 MB each)."
                  onUploaded={handleUploadServiceFiles}
                  onError={reportUploadError}
                />
              </div>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input
                  value={newServiceImg}
                  onChange={(e) => setNewServiceImg(e.target.value)}
                  placeholder="Or paste Drive link / image URL to add to this service..."
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={addImageToActiveService}
                  disabled={!newServiceImg.trim()}
                  className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 bg-brand px-5 py-2.5 text-[10px] font-bold uppercase tracking-[0.16em] text-black hover:bg-white disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" /> Add Link
                </button>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {activeService.images.map((imgUrl, idx) => {
                  const imgPos = activeService.imagePositions?.[imgUrl];
                  return (
                    <div key={`${imgUrl}-${idx}`} className="flex flex-col gap-2 border border-white/10 bg-black/50 p-2.5">
                      <div
                        onClick={(e) => {
                          const pos = computeFocalPositionFromClick(e);
                          if (pos) setServiceDetailImagePosition(imgUrl, pos);
                        }}
                        title="Click anywhere on the image to set its focal point"
                        className="group relative aspect-[16/10] cursor-crosshair overflow-hidden bg-zinc-950"
                      >
                        <img
                          src={imgUrl}
                          alt={`${activeService.title} ${idx + 1}`}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={handleDriveImageError}
                          style={{ objectPosition: imgPos || 'center center' }}
                          className="h-full w-full object-cover"
                        />
                        <FocalBadge position={imgPos} />
                      </div>
                      <div className="flex gap-1.5">
                        <input
                          value={imgUrl}
                          onChange={(e) => {
                            const normalized = normalizeImageInput(e.target.value, 1600);
                            const nextPositions = { ...(activeService.imagePositions ?? {}) };
                            if (imgPos && normalized && normalized !== imgUrl) {
                              nextPositions[normalized] = imgPos;
                            }
                            patchActiveService({
                              images: activeService.images.map((u, i) => (i === idx ? normalized : u)),
                              imagePositions: nextPositions,
                            });
                          }}
                          className={inputCls}
                        />
                        <ImageUploadButton
                          folder="services"
                          variant="compact"
                          label="Replace"
                          onUploaded={([uploaded]) => {
                            if (!uploaded) return;
                            patchActiveService({
                              images: activeService.images.map((u, i) => (i === idx ? uploaded.url : u)),
                            });
                            announceUpload(
                              `Replaced image #${idx + 1} in ${activeService.title}. Click "Save & Publish" above to make live.`,
                            );
                          }}
                          onError={reportUploadError}
                        />
                      </div>
                      <FocalPositionControl
                        compact
                        label="Focal Position"
                        value={imgPos}
                        onChange={(pos) => setServiceDetailImagePosition(imgUrl, pos)}
                      />
                      <div className="mt-auto flex items-center justify-between gap-1 pt-1">
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => patchActiveService({ images: moveItem(activeService.images, idx, -1) })}
                            disabled={idx === 0}
                            className="cursor-pointer border border-white/15 p-1 text-white/60 hover:border-brand hover:text-brand disabled:opacity-30"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => patchActiveService({ images: moveItem(activeService.images, idx, 1) })}
                            disabled={idx === activeService.images.length - 1}
                            className="cursor-pointer border border-white/15 p-1 text-white/60 hover:border-brand hover:text-brand disabled:opacity-30"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              patchActiveService({
                                image: imgUrl,
                                ...(imgPos ? { imagePosition: imgPos } : {}),
                              })
                            }
                            className="cursor-pointer border border-white/15 px-2 py-1 text-[9px] uppercase tracking-[0.12em] text-white/65 hover:border-brand hover:text-brand"
                          >
                            Set Cover
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            patchActiveService({ images: activeService.images.filter((_, i) => i !== idx) })
                          }
                          className="cursor-pointer border border-red-400/25 p-1 text-red-300 hover:bg-red-500/15"
                          aria-label="Delete service image"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CLIENT LOGOS MANAGER */}
      {subTab === 'clients' && (
        <div className="space-y-6">
          <div className="border border-white/10 bg-white/[0.03] p-5">
            <h3 className="flex items-center gap-2 font-display text-lg font-bold uppercase text-white">
              <ImagePlus className="h-4 w-4 text-brand" /> Add Client Logo
            </h3>
            <div className="mt-4">
              <ImageDropZone
                folder="clients"
                multiple
                title="Upload client logo(s) from device"
                hint="PNG or WebP with transparent background works best. Select one or multiple files."
                onUploaded={handleUploadClientFiles}
                onError={reportUploadError}
              />
            </div>
            <div className="mt-4 flex items-center gap-3 text-[9px] font-semibold uppercase tracking-[0.18em] text-white/35">
              <span className="h-px flex-1 bg-white/10" />
              <span>Or Add via Link</span>
              <span className="h-px flex-1 bg-white/10" />
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-12">
              <label className={`${labelCls} md:col-span-6`}>
                Logo URL or Drive Link
                <input
                  value={newClientUrl}
                  onChange={(e) => setNewClientUrl(e.target.value)}
                  placeholder="https://drive.google.com/file/d/.../view"
                  className={inputCls}
                />
              </label>
              <label className={`${labelCls} md:col-span-4`}>
                Client Name / Alt
                <input
                  value={newClientAlt}
                  onChange={(e) => setNewClientAlt(e.target.value)}
                  placeholder="e.g. Rathinam Group Logo"
                  className={inputCls}
                />
              </label>
              <div className="flex items-end md:col-span-2">
                <button
                  type="button"
                  onClick={addClientLogo}
                  disabled={!newClientUrl.trim()}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 bg-brand px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.16em] text-black hover:bg-white disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" /> Add Link
                </button>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {content.clientLogos.map((logo, idx) => (
              <div key={`${logo.id}-${idx}`} className="border border-white/10 bg-white/[0.025] p-4">
                <div
                  onClick={(e) => {
                    const pos = computeFocalPositionFromClick(e);
                    if (!pos) return;
                    updateClients(
                      content.clientLogos.map((row, i) => (i === idx ? { ...row, position: pos } : row)),
                    );
                  }}
                  title="Click anywhere on the logo box to set its focal point"
                  className="group relative flex h-24 cursor-crosshair items-center justify-center overflow-hidden rounded-lg bg-white/95 px-4 py-2"
                >
                  <img
                    src={logo.src}
                    alt={logo.alt}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={handleDriveImageError}
                    style={{ objectPosition: logo.position || 'center center' }}
                    className="max-h-14 max-w-full object-contain"
                  />
                  <FocalBadge position={logo.position} />
                </div>
                <div className="mt-3 grid gap-2.5">
                  <div className="grid gap-1.5">
                    <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/45">
                      Logo File or Link
                    </span>
                    <div className="flex gap-1.5">
                      <input
                        value={logo.src}
                        onChange={(e) =>
                          updateClients(
                            content.clientLogos.map((row, i) =>
                              i === idx ? { ...row, src: normalizeImageInput(e.target.value, 480) } : row,
                            ),
                          )
                        }
                        className={inputCls}
                      />
                      <ImageUploadButton
                        folder="clients"
                        variant="compact"
                        label="Replace"
                        onUploaded={([uploaded]) => {
                          if (!uploaded) return;
                          updateClients(
                            content.clientLogos.map((row, i) =>
                              i === idx ? { ...row, src: uploaded.url } : row,
                            ),
                          );
                          announceUpload('Replaced client logo. Click "Save & Publish" above to make live.');
                        }}
                        onError={reportUploadError}
                      />
                    </div>
                  </div>
                  <label className={labelCls}>
                    Label
                    <input
                      value={logo.alt}
                      onChange={(e) =>
                        updateClients(
                          content.clientLogos.map((row, i) => (i === idx ? { ...row, alt: e.target.value } : row)),
                        )
                      }
                      className={inputCls}
                    />
                  </label>
                  <FocalPositionControl
                    compact
                    value={logo.position}
                    onChange={(position) =>
                      updateClients(
                        content.clientLogos.map((row, i) => (i === idx ? { ...row, position } : row)),
                      )
                    }
                  />
                  <div className="flex items-center justify-between border-t border-white/10 pt-2.5">
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateClients(moveItem(content.clientLogos, idx, -1))}
                        disabled={idx === 0}
                        className="cursor-pointer border border-white/15 p-1 text-white/60 hover:border-brand hover:text-brand disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateClients(moveItem(content.clientLogos, idx, 1))}
                        disabled={idx === content.clientLogos.length - 1}
                        className="cursor-pointer border border-white/15 p-1 text-white/60 hover:border-brand hover:text-brand disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => updateClients(content.clientLogos.filter((_, i) => i !== idx))}
                      className="inline-flex cursor-pointer items-center gap-1 border border-red-400/25 px-2 py-1 text-[9px] uppercase tracking-[0.14em] text-red-300 hover:bg-red-500/15"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* FOUNDERS MANAGER (SUPER ADMIN ONLY) */}
      {canManageFounders && subTab === 'founders' && (
        <div className="space-y-6">
          <div className="border border-white/10 bg-white/[0.03] p-5">
            <h3 className="flex items-center gap-2 font-display text-lg font-bold uppercase text-white">
              <Users className="h-4 w-4 text-brand" /> Add Founder / Leader
            </h3>
            <div className="mt-4 grid gap-4 md:grid-cols-12">
              <label className={`${labelCls} md:col-span-4`}>
                Full Name
                <input
                  value={newFounderName}
                  onChange={(e) => setNewFounderName(e.target.value)}
                  placeholder="e.g. Arjun Selvam"
                  className={inputCls}
                />
              </label>
              <div className="grid gap-1.5 md:col-span-4">
                <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/45">
                  Role(s) / Designation
                </span>
                <div className="flex gap-1.5">
                  <input
                    value={newFounderRole}
                    onChange={(e) => setNewFounderRole(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addNewFounderRoleChip();
                      }
                    }}
                    placeholder="e.g. Co-Founder & CEO"
                    className={inputCls}
                  />
                  <button
                    type="button"
                    onClick={() => addNewFounderRoleChip()}
                    disabled={!newFounderRole.trim()}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 border border-brand/50 bg-brand/15 px-3 py-2 text-[9px] font-bold uppercase tracking-[0.14em] text-brand hover:bg-brand hover:text-black disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </div>
                {newFounderRoles.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {newFounderRoles.map((roleItem, rIdx) => (
                      <span
                        key={`${roleItem}-${rIdx}`}
                        className="inline-flex items-center gap-1 border border-brand/40 bg-brand/10 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-brand"
                      >
                        {roleItem}
                        <button
                          type="button"
                          onClick={() =>
                            setNewFounderRoles((prev) => prev.filter((_, i) => i !== rIdx))
                          }
                          aria-label={`Remove role ${roleItem}`}
                          className="cursor-pointer text-brand/80 hover:text-white"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <label className={`${labelCls} md:col-span-4`}>
                Email (Optional)
                <input
                  value={newFounderEmail}
                  onChange={(e) => setNewFounderEmail(e.target.value)}
                  placeholder="name@fourzamedia.com"
                  className={inputCls}
                />
              </label>
              <div className="grid gap-1.5 md:col-span-6">
                <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/45">
                  Card Portrait Photo — Upload or Link (Optional)
                </span>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    value={newFounderImg}
                    onChange={(e) => setNewFounderImg(e.target.value)}
                    placeholder="Upload card photo or paste URL"
                    className={inputCls}
                  />
                  <ImageUploadButton
                    folder="founders"
                    label="Upload Card"
                    onUploaded={([uploaded]) => {
                      if (!uploaded) return;
                      setNewFounderImg(uploaded.url);
                      announceUpload('Uploaded card portrait. Fill in details and click "Add Founder".');
                    }}
                    onError={reportUploadError}
                  />
                </div>
              </div>
              <div className="grid gap-1.5 md:col-span-6">
                <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/45">
                  Standing Pose Image (Detail Page — PNG cutout works best!)
                </span>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    value={newFounderStandingImg}
                    onChange={(e) => setNewFounderStandingImg(e.target.value)}
                    placeholder="Upload full-body standing photo or paste URL"
                    className={inputCls}
                  />
                  <ImageUploadButton
                    folder="founders"
                    label="Upload Standing"
                    onUploaded={([uploaded]) => {
                      if (!uploaded) return;
                      setNewFounderStandingImg(uploaded.url);
                      announceUpload('Uploaded standing pose image. Click "Add Founder" when ready.');
                    }}
                    onError={reportUploadError}
                  />
                </div>
              </div>
              <label className={`${labelCls} md:col-span-4`}>
                Focal Position
                <input
                  value={newFounderPos}
                  onChange={(e) => setNewFounderPos(e.target.value)}
                  placeholder="center 25%"
                  className={inputCls}
                />
              </label>
              <label className={`${labelCls} md:col-span-4`}>
                Instagram URL (Optional)
                <input
                  value={newFounderInstagram}
                  onChange={(e) => setNewFounderInstagram(e.target.value)}
                  placeholder="https://www.instagram.com/..."
                  className={inputCls}
                />
              </label>
              <label className={`${labelCls} md:col-span-4`}>
                LinkedIn URL (Optional)
                <input
                  value={newFounderLinkedin}
                  onChange={(e) => setNewFounderLinkedin(e.target.value)}
                  placeholder="https://www.linkedin.com/in/..."
                  className={inputCls}
                />
              </label>
              <label className={`${labelCls} md:col-span-9`}>
                Short Bio
                <textarea
                  rows={2}
                  value={newFounderBio}
                  onChange={(e) => setNewFounderBio(e.target.value)}
                  placeholder="Short editorial bio for the Founders page..."
                  className={inputCls}
                />
              </label>
              <div className="flex items-end md:col-span-3">
                <button
                  type="button"
                  onClick={addFounder}
                  disabled={!newFounderName.trim()}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 bg-brand px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.18em] text-black transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" /> Add Founder
                </button>
              </div>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {content.founders.map((founder, idx) => {
              const previewPortrait = founder.image || founder.standingImage || '';
              const usingStandingFallback = !founder.image && Boolean(founder.standingImage);
              const founderRoles = Array.isArray(founder.roles) && founder.roles.length > 0
                ? founder.roles
                : getFounderRoles(founder);
              const roleDraft = roleDrafts[founder.id] ?? '';
              const unusedPresets = FOUNDER_ROLE_PRESETS.filter(
                (preset) => !founderRoles.some((r) => r.trim().toLowerCase() === preset.toLowerCase()),
              );

              return (
              <div key={founder.id} className="flex flex-col border border-white/10 bg-white/[0.025]">
                <div
                  onClick={(e) => {
                    if (!previewPortrait) return;
                    const pos = computeFocalPositionFromClick(e);
                    if (!pos) return;
                    updateFounders(
                      content.founders.map((row, i) => (i === idx ? { ...row, imagePosition: pos } : row)),
                    );
                  }}
                  title={previewPortrait ? 'Click anywhere on the portrait to set its card focal point' : undefined}
                  className={`group relative aspect-[4/5] w-full overflow-hidden bg-zinc-950 ${
                    previewPortrait ? 'cursor-crosshair' : ''
                  }`}
                >
                  {previewPortrait ? (
                    <>
                      <img
                        src={previewPortrait}
                        alt={founder.name}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={handleDriveImageError}
                        style={{ objectPosition: founder.imagePosition || 'center 12%' }}
                        className="h-full w-full object-cover"
                      />
                      <FocalBadge position={founder.imagePosition || 'center 12%'} />
                    </>
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-2 bg-[radial-gradient(circle_at_50%_40%,rgba(255,138,0,0.14),transparent_65%)] p-6 text-center">
                      <span className="flex h-16 w-16 items-center justify-center rounded-full border border-brand/40 bg-black/70 font-display text-2xl font-bold uppercase text-brand">
                        {founder.name
                          .trim()
                          .split(/\s+/)
                          .map((p) => p[0] ?? '')
                          .join('')
                          .slice(0, 2)
                          .toUpperCase() || 'FM'}
                      </span>
                      <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-white/40">
                        No photo yet — upload below
                      </span>
                    </div>
                  )}
                  <span className="pointer-events-none absolute left-2.5 top-2.5 bg-black/75 px-2 py-1 font-mono text-[9px] uppercase tracking-[0.16em] text-brand">
                    #{idx + 1} · Founder
                  </span>
                  {usingStandingFallback && (
                    <span className="pointer-events-none absolute right-2.5 top-2.5 border border-white/15 bg-black/75 px-2 py-1 font-mono text-[8px] uppercase tracking-[0.14em] text-white/75">
                      Standing Cutout
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col gap-3 p-4">
                  <div className="grid gap-1.5">
                    <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/45">
                      Portrait File or Link
                    </span>
                    <div className="flex gap-1.5">
                      <input
                        value={founder.image}
                        onChange={(e) =>
                          updateFounders(
                            content.founders.map((row, i) =>
                              i === idx ? { ...row, image: normalizeImageInput(e.target.value, 1200) } : row,
                            ),
                          )
                        }
                        placeholder="Upload or paste image URL..."
                        className={inputCls}
                      />
                      <ImageUploadButton
                        folder="founders"
                        variant="compact"
                        label={founder.image ? 'Replace' : 'Upload'}
                        onUploaded={([uploaded]) => {
                          if (!uploaded) return;
                          updateFounders(
                            content.founders.map((row, i) =>
                              i === idx ? { ...row, image: uploaded.url } : row,
                            ),
                          );
                          announceUpload(
                            `Uploaded portrait for ${founder.name}. Click "Save & Publish" above to make live.`,
                          );
                        }}
                        onError={reportUploadError}
                      />
                    </div>
                  </div>

                  <FocalPositionControl
                    compact
                    value={founder.imagePosition}
                    onChange={(imagePosition) =>
                      updateFounders(
                        content.founders.map((row, i) => (i === idx ? { ...row, imagePosition } : row)),
                      )
                    }
                  />

                  {/* Standing Pose Image for Detail Page (Orbital Skills Showcase) */}
                  <div className="space-y-2 border-y border-white/10 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-brand">
                        Standing Pose Image (Detail Page)
                      </span>
                      {founder.standingImage && (
                        <button
                          type="button"
                          onClick={() =>
                            updateFounders(
                              content.founders.map((row, i) => (i === idx ? { ...row, standingImage: '' } : row)),
                            )
                          }
                          className="cursor-pointer font-mono text-[8px] uppercase tracking-[0.14em] text-red-300/80 hover:text-red-200"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    {founder.standingImage && (
                      <div
                        onClick={(e) => {
                          const pos = computeFocalPositionFromClick(e);
                          if (!pos) return;
                          updateFounders(
                            content.founders.map((row, i) =>
                              i === idx ? { ...row, standingImagePosition: pos } : row,
                            ),
                          );
                        }}
                        title="Click anywhere on standing pose preview to set focal point"
                        className="group relative flex h-44 cursor-crosshair items-end justify-center overflow-hidden border border-brand/30 bg-[radial-gradient(circle_at_50%_70%,rgba(255,148,36,0.16),#060607_70%)] p-2"
                      >
                        <img
                          src={founder.standingImage}
                          alt={`${founder.name} standing pose`}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={handleDriveImageError}
                          style={{ objectPosition: founder.standingImagePosition || 'center bottom' }}
                          className="max-h-full w-full object-contain object-bottom"
                        />
                        <FocalBadge position={founder.standingImagePosition || 'center bottom'} />
                      </div>
                    )}
                    <div className="flex gap-1.5">
                      <input
                        value={founder.standingImage ?? ''}
                        onChange={(e) =>
                          updateFounders(
                            content.founders.map((row, i) =>
                              i === idx
                                ? { ...row, standingImage: normalizeImageInput(e.target.value, 1600) }
                                : row,
                            ),
                          )
                        }
                        placeholder="Upload PNG cutout / standing photo..."
                        className={inputCls}
                      />
                      <ImageUploadButton
                        folder="founders"
                        variant="compact"
                        label={founder.standingImage ? 'Replace' : 'Upload'}
                        onUploaded={([uploaded]) => {
                          if (!uploaded) return;
                          updateFounders(
                            content.founders.map((row, i) =>
                              i === idx ? { ...row, standingImage: uploaded.url } : row,
                            ),
                          );
                          announceUpload(
                            `Uploaded standing pose for ${founder.name}. Click "Save & Publish" above to make live.`,
                          );
                        }}
                        onError={reportUploadError}
                      />
                    </div>
                  </div>

                  <div className="grid gap-2.5">
                    <label className={labelCls}>
                      Name
                      <input
                        value={founder.name}
                        onChange={(e) =>
                          updateFounders(
                            content.founders.map((row, i) => (i === idx ? { ...row, name: e.target.value } : row)),
                          )
                        }
                        className={inputCls}
                      />
                    </label>
                    {/* Roles / Designations Manager — Edit existing roles & add extra roles */}
                    <div className="space-y-2 border border-white/10 bg-black/40 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-brand">
                          Roles / Designations ({founderRoles.filter((r) => r.trim()).length})
                        </span>
                        <span className="font-mono text-[8px] uppercase tracking-[0.14em] text-white/40">
                          Edit or add more
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        {founderRoles.map((roleLabel, rIdx) => (
                          <div key={`${founder.id}-role-${rIdx}`} className="flex items-center gap-1.5">
                            <input
                              value={roleLabel}
                              onChange={(e) => {
                                const next = founderRoles.map((r, i) => (i === rIdx ? e.target.value : r));
                                updateFounders(
                                  content.founders.map((row, i) =>
                                    i === idx
                                      ? {
                                          ...row,
                                          roles: next,
                                          role: formatFounderRoles(next),
                                        }
                                      : row,
                                  ),
                                );
                              }}
                              placeholder={`Role ${rIdx + 1}`}
                              className={`${inputCls} !py-1.5`}
                            />
                            {founderRoles.length > 1 && (
                              <>
                                <button
                                  type="button"
                                  disabled={rIdx === 0}
                                  onClick={() => updateFounderRoles(idx, moveItem(founderRoles, rIdx, -1))}
                                  aria-label="Move role up"
                                  className="cursor-pointer border border-white/15 p-1.5 text-white/55 hover:border-brand hover:text-brand disabled:opacity-30"
                                >
                                  <ArrowUp className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={rIdx === founderRoles.length - 1}
                                  onClick={() => updateFounderRoles(idx, moveItem(founderRoles, rIdx, 1))}
                                  aria-label="Move role down"
                                  className="cursor-pointer border border-white/15 p-1.5 text-white/55 hover:border-brand hover:text-brand disabled:opacity-30"
                                >
                                  <ArrowDown className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateFounderRoles(
                                      idx,
                                      founderRoles.filter((_, i) => i !== rIdx),
                                    )
                                  }
                                  aria-label={`Remove role ${roleLabel}`}
                                  className="cursor-pointer border border-red-400/25 p-1.5 text-red-300 hover:bg-red-500/15"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Add New Role input */}
                      <div className="flex gap-1.5 pt-1">
                        <input
                          value={roleDraft}
                          onChange={(e) =>
                            setRoleDrafts((prev) => ({ ...prev, [founder.id]: e.target.value }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              appendFounderRole(idx, founder.id);
                            }
                          }}
                          placeholder="Add another role (e.g. Cinematographer)..."
                          className={`${inputCls} !py-1.5`}
                        />
                        <button
                          type="button"
                          onClick={() => appendFounderRole(idx, founder.id)}
                          disabled={!roleDraft.trim()}
                          className="inline-flex shrink-0 cursor-pointer items-center gap-1 border border-brand/50 bg-brand/15 px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-brand transition-colors hover:bg-brand hover:text-black disabled:opacity-35"
                        >
                          <Plus className="h-3.5 w-3.5" /> Add Role
                        </button>
                      </div>

                      {/* 1-click quick role chips */}
                      {unusedPresets.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {unusedPresets.slice(0, 7).map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => appendFounderRole(idx, founder.id, preset)}
                              className="cursor-pointer border border-white/12 bg-white/[0.03] px-2 py-0.5 font-mono text-[8px] uppercase tracking-[0.12em] text-white/60 transition-colors hover:border-brand/60 hover:bg-brand/10 hover:text-brand"
                            >
                              + {preset}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <label className={labelCls}>
                      Bio
                      <textarea
                        rows={2}
                        value={founder.bio}
                        onChange={(e) =>
                          updateFounders(
                            content.founders.map((row, i) => (i === idx ? { ...row, bio: e.target.value } : row)),
                          )
                        }
                        className={inputCls}
                      />
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <label className={labelCls}>
                        Instagram URL
                        <input
                          value={founder.instagram ?? ''}
                          onChange={(e) =>
                            updateFounders(
                              content.founders.map((row, i) =>
                                i === idx ? { ...row, instagram: e.target.value } : row,
                              ),
                            )
                          }
                          placeholder="https://instagram.com/..."
                          className={inputCls}
                        />
                      </label>
                      <label className={labelCls}>
                        LinkedIn URL
                        <input
                          value={founder.linkedin ?? ''}
                          onChange={(e) =>
                            updateFounders(
                              content.founders.map((row, i) =>
                                i === idx ? { ...row, linkedin: e.target.value } : row,
                              ),
                            )
                          }
                          placeholder="https://linkedin.com/in/..."
                          className={inputCls}
                        />
                      </label>
                    </div>
                    <label className={labelCls}>
                      Email (Optional)
                      <input
                        value={founder.email ?? ''}
                        onChange={(e) =>
                          updateFounders(
                            content.founders.map((row, i) => (i === idx ? { ...row, email: e.target.value } : row)),
                          )
                        }
                        placeholder="email@example.com"
                        className={inputCls}
                      />
                    </label>
                  </div>

                  {/* Expandable Orbiting Skills Editor for Detail Page */}
                  {(() => {
                    const founderSkills = getFounderSkills(founder);
                    const isOpen = expandedSkillsFounderId === founder.id;
                    return (
                      <div className="border-t border-white/10 pt-3">
                        <button
                          type="button"
                          onClick={() => setExpandedSkillsFounderId(isOpen ? null : founder.id)}
                          className="flex w-full cursor-pointer items-center justify-between border border-brand/30 bg-brand/[0.06] px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-brand transition-colors hover:bg-brand/15"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Sparkles className="h-3.5 w-3.5" /> Orbiting Skills ({founderSkills.length})
                          </span>
                          {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                        </button>

                        {isOpen && (
                          <div className="mt-3 space-y-2.5">
                            {founderSkills.map((skill, sIdx) => (
                              <div key={skill.id} className="space-y-2 border border-white/10 bg-black/60 p-2.5">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-brand">
                                    Skill {sIdx + 1}
                                  </span>
                                  <div className="flex gap-1">
                                    <button
                                      type="button"
                                      disabled={sIdx === 0}
                                      onClick={() => updateFounderSkills(idx, moveItem(founderSkills, sIdx, -1))}
                                      className="cursor-pointer border border-white/15 p-1 text-white/60 hover:border-brand hover:text-brand disabled:opacity-30"
                                    >
                                      <ArrowUp className="h-3 w-3" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={sIdx === founderSkills.length - 1}
                                      onClick={() => updateFounderSkills(idx, moveItem(founderSkills, sIdx, 1))}
                                      className="cursor-pointer border border-white/15 p-1 text-white/60 hover:border-brand hover:text-brand disabled:opacity-30"
                                    >
                                      <ArrowDown className="h-3 w-3" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={founderSkills.length <= 1}
                                      onClick={() =>
                                        updateFounderSkills(
                                          idx,
                                          founderSkills.filter((_, i) => i !== sIdx),
                                        )
                                      }
                                      className="cursor-pointer border border-red-400/25 p-1 text-red-300 hover:bg-red-500/15 disabled:opacity-30"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </button>
                                  </div>
                                </div>
                                <div className="grid grid-cols-2 gap-1.5">
                                  <input
                                    value={skill.title}
                                    onChange={(e) =>
                                      updateFounderSkills(
                                        idx,
                                        founderSkills.map((s, i) =>
                                          i === sIdx ? { ...s, title: e.target.value } : s,
                                        ),
                                      )
                                    }
                                    placeholder="Skill title"
                                    className={`${inputCls} !py-1.5`}
                                  />
                                  <select
                                    value={skill.icon}
                                    onChange={(e) =>
                                      updateFounderSkills(
                                        idx,
                                        founderSkills.map((s, i) =>
                                          i === sIdx ? { ...s, icon: e.target.value } : s,
                                        ),
                                      )
                                    }
                                    className={`${inputCls} !py-1.5`}
                                  >
                                    {FOUNDER_SKILL_ICONS.map((opt) => (
                                      <option key={opt.value} value={opt.value} className="bg-zinc-950">
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <textarea
                                  rows={2}
                                  value={skill.description}
                                  onChange={(e) =>
                                    updateFounderSkills(
                                      idx,
                                      founderSkills.map((s, i) =>
                                        i === sIdx ? { ...s, description: e.target.value } : s,
                                      ),
                                    )
                                  }
                                  placeholder="Short description shown when this skill comes into focus..."
                                  className={`${inputCls} !py-1.5`}
                                />
                              </div>
                            ))}

                            <button
                              type="button"
                              onClick={() =>
                                updateFounderSkills(idx, [
                                  ...founderSkills,
                                  {
                                    id: `skill-${Date.now()}`,
                                    title: `Skill ${founderSkills.length + 1}`,
                                    description: 'Describe this core capability and impact.',
                                    icon: 'sparkles',
                                  },
                                ])
                              }
                              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 border border-dashed border-brand/50 py-2 text-[9px] font-semibold uppercase tracking-[0.16em] text-brand hover:bg-brand/10"
                            >
                              <Plus className="h-3.5 w-3.5" /> Add Skill
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  <div className="mt-auto flex items-center justify-between border-t border-white/10 pt-3">
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateFounders(moveItem(content.founders, idx, -1))}
                        disabled={idx === 0}
                        aria-label="Move earlier"
                        className="cursor-pointer border border-white/15 p-1.5 text-white/60 hover:border-brand hover:text-brand disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateFounders(moveItem(content.founders, idx, 1))}
                        disabled={idx === content.founders.length - 1}
                        aria-label="Move later"
                        className="cursor-pointer border border-white/15 p-1.5 text-white/60 hover:border-brand hover:text-brand disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => updateFounders(content.founders.filter((_, i) => i !== idx))}
                      className="inline-flex cursor-pointer items-center gap-1.5 border border-red-400/25 px-2.5 py-1.5 text-[9px] uppercase tracking-[0.14em] text-red-300 hover:bg-red-500/15"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                </div>
              </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
