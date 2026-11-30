import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, CheckCircle2, ImagePlus, Images, Layers, Plus, Sparkles, Star, Trash2, X } from 'lucide-react';
import { handleDriveImageError, normalizeImageInput } from '../../data/driveMedia';
import type { ClientLogoItem, HeroSlideItem, SiteContent } from '../../data/siteContent';
import type { GalleryItem } from '../../data/gallery';
import type { Service } from '../../data/services';
import type { UploadedMediaFile } from '../../lib/mediaUpload';
import { ImageDropZone, ImageUploadButton } from './ImageUploadButton';

type MediaManagerPanelProps = {
  content: SiteContent;
  onChange: (next: SiteContent) => void;
};

type SubTab = 'hero' | 'gallery' | 'services' | 'clients';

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

export default function MediaManagerPanel({ content, onChange }: MediaManagerPanelProps) {
  const [subTab, setSubTab] = useState<SubTab>('gallery');

  // Gallery filter + quick-add state
  const [galleryFilter, setGalleryFilter] = useState('All');
  const [newGalleryUrl, setNewGalleryUrl] = useState('');
  const [newGalleryAlt, setNewGalleryAlt] = useState('');
  const [newGalleryCat, setNewGalleryCat] = useState('Celebrity Events');
  const [customCategory, setCustomCategory] = useState('');

  // Hero quick-add state
  const [newHeroUrl, setNewHeroUrl] = useState('');
  const [newHeroCat, setNewHeroCat] = useState('Featured');
  const [newHeroAlt, setNewHeroAlt] = useState('');

  // Services sub-editor state
  const [selectedSlug, setSelectedSlug] = useState(content.services[0]?.slug ?? '');
  const [newServiceImg, setNewServiceImg] = useState('');

  // Client logos quick-add state
  const [newClientUrl, setNewClientUrl] = useState('');
  const [newClientAlt, setNewClientAlt] = useState('');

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
        position: 'center center',
        orientation: 'landscape',
      },
    ]);
    setNewHeroUrl('');
    setNewHeroAlt('');
  };

  const addGalleryPhoto = () => {
    const src = normalizeImageInput(newGalleryUrl, 1800);
    if (!src) return;
    const category = (customCategory.trim() || newGalleryCat).trim() || 'Photography';
    const thumb = src.startsWith('https://lh3.googleusercontent.com/d/')
      ? src.replace(/=w\d+$/, '=w900')
      : undefined;
    updateGallery([
      {
        src,
        ...(thumb ? { thumbnail: thumb } : {}),
        alt: newGalleryAlt.trim() || `${category} photo by Fourza Media`,
        category,
      },
      ...content.galleryItems,
    ]);
    setNewGalleryUrl('');
    setNewGalleryAlt('');
    setCustomCategory('');
  };

  const patchActiveService = (patch: Partial<Service>) => {
    if (!activeService) return;
    const next = content.services.map((svc, idx) =>
      idx === selectedServiceIndex ? { ...svc, ...patch } : svc,
    );
    updateServices(next);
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
    const nextItems: GalleryItem[] = files.map((file) => ({
      src: file.url,
      alt: (files.length === 1 && newGalleryAlt.trim()) || file.alt || `${category} photo by Fourza Media`,
      category,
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
    const nextSlides: HeroSlideItem[] = files.map((file, i) => ({
      id: `hero-${now}-${i}`,
      src: file.url,
      alt: (files.length === 1 && newHeroAlt.trim()) || file.alt || 'Fourza Media hero visual',
      category: newHeroCat.trim() || 'Featured',
      position: 'center center',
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
              <label className={`${labelCls} md:col-span-9`}>
                Caption / Alt Text
                <input
                  value={newGalleryAlt}
                  onChange={(e) => setNewGalleryAlt(e.target.value)}
                  placeholder="Short description of this photo"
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
                  className="h-16 w-24 border border-white/15 bg-black object-cover"
                />
                <p className="text-[11px] text-white/50">Live preview of the link you pasted.</p>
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
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-zinc-950">
                  <img
                    src={item.thumbnail ?? item.src}
                    alt={item.alt}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={handleDriveImageError}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute left-2.5 top-2.5 bg-black/75 px-2 py-1 font-mono text-[9px] uppercase tracking-[0.16em] text-brand">
                    #{idx + 1} · {item.category}
                  </span>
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
              <label className={`${labelCls} md:col-span-5`}>
                Image URL or Drive Link
                <input
                  value={newHeroUrl}
                  onChange={(e) => setNewHeroUrl(e.target.value)}
                  placeholder="https://drive.google.com/file/d/... or /hero/hero-01.jpg"
                  className={inputCls}
                />
              </label>
              <label className={`${labelCls} md:col-span-3`}>
                Category Tag
                <input
                  value={newHeroCat}
                  onChange={(e) => setNewHeroCat(e.target.value)}
                  placeholder="Live Events"
                  className={inputCls}
                />
              </label>
              <label className={`${labelCls} md:col-span-4`}>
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
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-zinc-950">
                  <img
                    src={slide.src}
                    alt={slide.alt}
                    referrerPolicy="no-referrer"
                    onError={handleDriveImageError}
                    style={{ objectPosition: slide.position }}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute left-3 top-3 bg-black/75 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.16em] text-brand">
                    Slide {idx + 1} · {slide.category}
                  </span>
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
                  <div className="grid grid-cols-3 gap-2.5">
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
                      Focal Position
                      <input
                        value={slide.position}
                        onChange={(e) =>
                          updateHero(
                            content.heroSlides.map((row, i) =>
                              i === idx ? { ...row, position: e.target.value } : row,
                            ),
                          )
                        }
                        placeholder="center 30%"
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
            <div className="grid items-center gap-4 border-y border-white/10 py-4 md:grid-cols-[160px_1fr]">
              <img
                src={activeService.image}
                alt={activeService.title}
                referrerPolicy="no-referrer"
                onError={handleDriveImageError}
                className="aspect-[16/10] w-full border border-white/15 bg-black object-cover"
              />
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
                {activeService.images.map((imgUrl, idx) => (
                  <div key={`${imgUrl}-${idx}`} className="border border-white/10 bg-black/50 p-2.5">
                    <div className="relative aspect-[16/10] overflow-hidden bg-zinc-950">
                      <img
                        src={imgUrl}
                        alt={`${activeService.title} ${idx + 1}`}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={handleDriveImageError}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="mt-2 flex gap-1.5">
                      <input
                        value={imgUrl}
                        onChange={(e) => {
                          const normalized = normalizeImageInput(e.target.value, 1600);
                          patchActiveService({
                            images: activeService.images.map((u, i) => (i === idx ? normalized : u)),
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
                    <div className="mt-2 flex items-center justify-between gap-1">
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
                          onClick={() => patchActiveService({ image: imgUrl })}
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
                ))}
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
                <div className="flex h-20 items-center justify-center rounded-lg bg-white/95 px-4 py-2">
                  <img
                    src={logo.src}
                    alt={logo.alt}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={handleDriveImageError}
                    className="max-h-12 max-w-full object-contain"
                  />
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
    </div>
  );
}
