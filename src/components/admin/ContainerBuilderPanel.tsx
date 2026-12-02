import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  EyeOff,
  LayoutGrid,
  LayoutPanelTop,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { handleDriveImageError, normalizeImageInput } from '../../data/driveMedia';
import {
  CONTAINER_LAYOUTS,
  CONTAINER_PLACEMENTS,
  type CustomContainer,
  type CustomContainerCard,
  type CustomContainerLayout,
  type CustomContainerPlacement,
} from '../../data/siteContent';
import type { UploadedMediaFile } from '../../lib/mediaUpload';
import { computeFocalPositionFromClick, FocalBadge, FocalPositionControl } from './FocalPositionControl';
import { ImageDropZone, ImageUploadButton } from './ImageUploadButton';

type ContainerBuilderPanelProps = {
  containers: CustomContainer[];
  onChange: (next: CustomContainer[]) => void;
  canManageFounders?: boolean;
};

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

function makePresetContainer(layout: CustomContainerLayout): CustomContainer {
  const id = `container-${Date.now()}`;
  if (layout === 'banner') {
    return {
      id,
      visible: true,
      kicker: 'Featured highlight',
      title: 'Signature visual',
      accentTitle: 'storytelling.',
      description: 'Introduce a special campaign, seasonal package, or upcoming Fourza Media showcase with a featured visual and call-to-action.',
      layout: 'banner',
      placement: 'home-after-clients',
      image: '',
      ctaLabel: 'Book a shoot',
      ctaHref: '/#contact',
      cards: [],
    };
  }
  if (layout === 'gallery') {
    return {
      id,
      visible: true,
      kicker: 'Curated drop',
      title: 'Fresh frames',
      accentTitle: 'from set.',
      description: 'An extra photo showcase container powered directly by Google Drive or image links.',
      layout: 'gallery',
      placement: 'home-before-contact',
      image: '',
      ctaLabel: 'Explore gallery',
      ctaHref: '/gallery',
      cards: [
        { id: `card-${Date.now()}-1`, tag: 'Highlight', title: 'Frame 01', description: '', image: '' },
        { id: `card-${Date.now()}-2`, tag: 'Highlight', title: 'Frame 02', description: '', image: '' },
      ],
    };
  }
  return {
    id,
    visible: true,
    kicker: 'Custom showcase',
    title: 'New spotlight',
    accentTitle: 'section.',
    description: 'Add cards with images, tags, descriptions, and links anywhere on the site.',
    layout: 'cards',
    placement: 'home-before-contact',
    image: '',
    ctaLabel: 'Start a project',
    ctaHref: '/#contact',
    cards: [
      {
        id: `card-${Date.now()}-1`,
        tag: 'Featured',
        title: 'Card Title',
        description: 'Describe this highlight, package, event, or project.',
        image: '',
        link: '/#contact',
      },
    ],
  };
}

export default function ContainerBuilderPanel({
  containers,
  onChange,
  canManageFounders = true,
}: ContainerBuilderPanelProps) {
  const visibleContainers = canManageFounders
    ? containers
    : containers.filter((c) => c.placement !== 'founders-bottom');
  const availablePlacements = canManageFounders
    ? CONTAINER_PLACEMENTS
    : CONTAINER_PLACEMENTS.filter((p) => p.value !== 'founders-bottom');
  const [expandedId, setExpandedId] = useState<string | null>(visibleContainers[0]?.id ?? null);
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

  const addContainer = (layout: CustomContainerLayout) => {
    const created = makePresetContainer(layout);
    onChange([...containers, created]);
    setExpandedId(created.id);
  };

  const updateContainer = (id: string, patch: Partial<CustomContainer>) => {
    onChange(containers.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const duplicateContainer = (item: CustomContainer) => {
    const copy: CustomContainer = {
      ...item,
      id: `container-${Date.now()}`,
      title: `${item.title} (Copy)`.trim(),
      cards: item.cards.map((card, i) => ({ ...card, id: `card-${Date.now()}-${i}` })),
    };
    onChange([...containers, copy]);
    setExpandedId(copy.id);
  };

  const addCardToContainer = (container: CustomContainer) => {
    const newCard: CustomContainerCard = {
      id: `card-${Date.now()}`,
      tag: 'Highlight',
      title: `Item ${container.cards.length + 1}`,
      description: '',
      image: '',
      link: '',
    };
    updateContainer(container.id, { cards: [...container.cards, newCard] });
  };

  const addUploadedCardsToContainer = (container: CustomContainer, files: UploadedMediaFile[]) => {
    const now = Date.now();
    const added: CustomContainerCard[] = files.map((file, index) => ({
      id: `card-${now}-${index}`,
      tag: container.layout === 'gallery' ? 'Highlight' : 'Featured',
      title: file.alt || `Item ${container.cards.length + index + 1}`,
      description: '',
      image: file.url,
      link: container.layout === 'cards' ? '/#contact' : '',
    }));
    updateContainer(container.id, { cards: [...container.cards, ...added] });
    announceUpload(
      `Uploaded ${files.length} image${files.length > 1 ? 's' : ''} into "${container.title || 'Container'}". Click "Save & Publish" above to make live.`,
    );
  };

  const updateCard = (container: CustomContainer, cardId: string, patch: Partial<CustomContainerCard>) => {
    updateContainer(container.id, {
      cards: container.cards.map((card) => (card.id === cardId ? { ...card, ...patch } : card)),
    });
  };

  return (
    <div className="space-y-6">
      <div className="border border-white/10 bg-white/[0.03] p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="section-kicker">Dynamic page builder</p>
            <h3 className="mt-2 font-display text-2xl font-bold uppercase text-white">
              Extra <span className="text-brand">Containers</span>
            </h3>
            <p className="mt-2 max-w-2xl text-xs leading-6 text-white/55">
              Create extra banners, card grids, or photo containers with <span className="text-brand">direct image uploads</span> or links, and choose exactly where they appear on the Homepage, Portfolio, or Gallery. Click <strong className="text-white">Save &amp; Publish</strong> above when ready.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => addContainer('cards')}
              className="inline-flex cursor-pointer items-center gap-2 bg-brand px-4 py-3 text-[10px] font-bold uppercase tracking-[0.16em] text-black transition-colors hover:bg-white"
            >
              <Plus className="h-4 w-4" /> Cards Container
            </button>
            <button
              type="button"
              onClick={() => addContainer('banner')}
              className="inline-flex cursor-pointer items-center gap-2 border border-brand/60 bg-brand/10 px-4 py-3 text-[10px] font-bold uppercase tracking-[0.16em] text-brand transition-colors hover:bg-brand hover:text-black"
            >
              <LayoutPanelTop className="h-4 w-4" /> Banner Container
            </button>
            <button
              type="button"
              onClick={() => addContainer('gallery')}
              className="inline-flex cursor-pointer items-center gap-2 border border-white/20 px-4 py-3 text-[10px] font-bold uppercase tracking-[0.16em] text-white/80 transition-colors hover:border-brand hover:text-brand"
            >
              <LayoutGrid className="h-4 w-4" /> Photo Grid
            </button>
          </div>
        </div>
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

      {visibleContainers.length === 0 ? (
        <div className="border border-dashed border-white/15 bg-white/[0.015] px-6 py-16 text-center">
          <p className="font-display text-xl font-bold uppercase text-white/80">No extra containers yet</p>
          <p className="mx-auto mt-2 max-w-md text-xs leading-6 text-white/45">
            Use the buttons above to add a custom Banner, Cards Container, or Extra Photo Grid anywhere on your site.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleContainers.map((container, idx) => {
            const isExpanded = expandedId === container.id;
            const placementLabel =
              CONTAINER_PLACEMENTS.find((p) => p.value === container.placement)?.label ?? container.placement;

            return (
              <div
                key={container.id}
                className={`border transition-colors ${
                  container.visible ? 'border-white/15 bg-white/[0.03]' : 'border-white/10 bg-white/[0.015] opacity-75'
                }`}
              >
                {/* Header bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : container.id)}
                    className="flex flex-1 cursor-pointer items-center gap-3 text-left"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center border border-white/15 bg-black font-mono text-[10px] text-brand">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-base font-bold uppercase text-white">
                          {container.title || 'Untitled Container'}{' '}
                          {container.accentTitle && <span className="text-brand">{container.accentTitle}</span>}
                        </span>
                        <span
                          className={`px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.14em] ${
                            container.visible
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-white/10 text-white/45'
                          }`}
                        >
                          {container.visible ? 'Live' : 'Hidden'}
                        </span>
                        <span className="border border-white/15 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-white/55">
                          {container.layout}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-white/45">Placement: {placementLabel}</p>
                    </div>
                  </button>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateContainer(container.id, { visible: !container.visible })}
                      title={container.visible ? 'Hide from live site' : 'Show on live site'}
                      className="inline-flex cursor-pointer items-center gap-1.5 border border-white/15 px-2.5 py-1.5 text-[9px] uppercase tracking-[0.14em] text-white/70 hover:border-brand hover:text-brand"
                    >
                      {container.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      {container.visible ? 'Visible' : 'Hidden'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onChange(moveItem(containers, idx, -1))}
                      disabled={idx === 0}
                      aria-label="Move container up"
                      className="cursor-pointer border border-white/15 p-1.5 text-white/60 hover:border-brand hover:text-brand disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onChange(moveItem(containers, idx, 1))}
                      disabled={idx === containers.length - 1}
                      aria-label="Move container down"
                      className="cursor-pointer border border-white/15 p-1.5 text-white/60 hover:border-brand hover:text-brand disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateContainer(container)}
                      title="Duplicate container"
                      className="cursor-pointer border border-white/15 p-1.5 text-white/60 hover:border-brand hover:text-brand"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onChange(containers.filter((c) => c.id !== container.id))}
                      title="Delete container"
                      className="cursor-pointer border border-red-400/25 p-1.5 text-red-300 hover:bg-red-500/15"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : container.id)}
                      aria-label={isExpanded ? 'Collapse editor' : 'Expand editor'}
                      className="cursor-pointer border border-white/15 p-1.5 text-white/70 hover:border-brand hover:text-brand"
                    >
                      {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* Expanded Editor */}
                {isExpanded && (
                  <div className="space-y-5 border-t border-white/10 bg-black/40 p-5">
                    <div className="grid gap-4 md:grid-cols-2">
                      <label className={labelCls}>
                        Container Layout
                        <select
                          value={container.layout}
                          onChange={(e) =>
                            updateContainer(container.id, { layout: e.target.value as CustomContainerLayout })
                          }
                          className={inputCls}
                        >
                          {CONTAINER_LAYOUTS.map((opt) => (
                            <option key={opt.value} value={opt.value} className="bg-zinc-950">
                              {opt.label} — {opt.hint}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className={labelCls}>
                        Where to Show on Site
                        <select
                          value={container.placement}
                          onChange={(e) =>
                            updateContainer(container.id, {
                              placement: e.target.value as CustomContainerPlacement,
                            })
                          }
                          className={inputCls}
                        >
                          {availablePlacements.map((opt) => (
                            <option key={opt.value} value={opt.value} className="bg-zinc-950">
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <div className="grid gap-4 md:grid-cols-3">
                      <label className={labelCls}>
                        Small Kicker Label
                        <input
                          value={container.kicker}
                          onChange={(e) => updateContainer(container.id, { kicker: e.target.value })}
                          placeholder="e.g. Special Showcase · 04"
                          className={inputCls}
                        />
                      </label>
                      <label className={labelCls}>
                        Heading (White Text)
                        <input
                          value={container.title}
                          onChange={(e) => updateContainer(container.id, { title: e.target.value })}
                          placeholder="e.g. Upcoming"
                          className={inputCls}
                        />
                      </label>
                      <label className={labelCls}>
                        Accent Heading (Orange Text)
                        <input
                          value={container.accentTitle}
                          onChange={(e) => updateContainer(container.id, { accentTitle: e.target.value })}
                          placeholder="e.g. Packages."
                          className={inputCls}
                        />
                      </label>
                    </div>

                    <label className={labelCls}>
                      Description
                      <textarea
                        rows={3}
                        value={container.description}
                        onChange={(e) => updateContainer(container.id, { description: e.target.value })}
                        placeholder="Add supporting text for this section..."
                        className={inputCls}
                      />
                    </label>

                    <div className="grid gap-4 md:grid-cols-2">
                      <label className={labelCls}>
                        Button Label (Optional)
                        <input
                          value={container.ctaLabel}
                          onChange={(e) => updateContainer(container.id, { ctaLabel: e.target.value })}
                          placeholder="e.g. Book Now"
                          className={inputCls}
                        />
                      </label>
                      <label className={labelCls}>
                        Button Link (Optional)
                        <input
                          value={container.ctaHref}
                          onChange={(e) => updateContainer(container.id, { ctaHref: e.target.value })}
                          placeholder="e.g. /#contact or /portfolio"
                          className={inputCls}
                        />
                      </label>
                    </div>

                    {container.layout === 'banner' ? (
                      <div className="grid items-start gap-4 border-t border-white/10 pt-5 md:grid-cols-[220px_1fr]">
                        <div
                          onClick={(e) => {
                            if (!container.image) return;
                            const pos = computeFocalPositionFromClick(e);
                            if (pos) updateContainer(container.id, { imagePosition: pos });
                          }}
                          title={container.image ? 'Click anywhere on the banner to set its focal point' : undefined}
                          className={`group relative aspect-[16/10] overflow-hidden border border-white/15 bg-zinc-950 ${
                            container.image ? 'cursor-crosshair' : ''
                          }`}
                        >
                          {container.image ? (
                            <>
                              <img
                                src={container.image}
                                alt="Banner preview"
                                referrerPolicy="no-referrer"
                                onError={handleDriveImageError}
                                style={{ objectPosition: container.imagePosition || 'center center' }}
                                className="h-full w-full object-cover"
                              />
                              <FocalBadge position={container.imagePosition} />
                            </>
                          ) : (
                            <div className="flex h-full items-center justify-center text-[10px] uppercase tracking-[0.15em] text-white/30">
                              No image set
                            </div>
                          )}
                        </div>
                        <div className="grid gap-3">
                          <div className="grid gap-1.5">
                            <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/45">
                              Banner Image — Upload or Paste Link
                            </span>
                            <div className="flex flex-col gap-2 sm:flex-row">
                              <input
                                value={container.image}
                                onChange={(e) =>
                                  updateContainer(container.id, { image: normalizeImageInput(e.target.value, 1600) })
                                }
                                placeholder="https://drive.google.com/file/d/.../view or https://..."
                                className={inputCls}
                              />
                              <ImageUploadButton
                                folder="containers"
                                label="Upload Image"
                                onUploaded={([uploaded]) => {
                                  if (!uploaded) return;
                                  updateContainer(container.id, { image: uploaded.url });
                                  announceUpload('Uploaded banner image. Click "Save & Publish" above to make live.');
                                }}
                                onError={reportUploadError}
                              />
                            </div>
                          </div>
                          <FocalPositionControl
                            label="Banner Focal Position (or click preview)"
                            value={container.imagePosition}
                            onChange={(imagePosition) => updateContainer(container.id, { imagePosition })}
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4 border-t border-white/10 pt-5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <h4 className="font-display text-sm font-bold uppercase text-white">
                            {container.layout === 'gallery' ? 'Photos' : 'Cards'} inside this Container (
                            {container.cards.length})
                          </h4>
                          <div className="flex flex-wrap items-center gap-2">
                            <ImageUploadButton
                              folder="containers"
                              multiple
                              label={container.layout === 'gallery' ? 'Upload Photos' : 'Upload Cards'}
                              onUploaded={(files) => addUploadedCardsToContainer(container, files)}
                              onError={reportUploadError}
                            />
                            <button
                              type="button"
                              onClick={() => addCardToContainer(container)}
                              className="inline-flex cursor-pointer items-center gap-1.5 bg-brand px-3.5 py-2.5 text-[9px] font-bold uppercase tracking-[0.16em] text-black hover:bg-white"
                            >
                              <Plus className="h-3.5 w-3.5" /> Add Empty {container.layout === 'gallery' ? 'Photo' : 'Card'}
                            </button>
                          </div>
                        </div>

                        <ImageDropZone
                          folder="containers"
                          multiple
                          title={`Drop ${container.layout === 'gallery' ? 'photos' : 'card images'} here to add them directly`}
                          hint="Each uploaded file automatically creates a new item in this container (max 20 MB each)."
                          onUploaded={(files) => addUploadedCardsToContainer(container, files)}
                          onError={reportUploadError}
                        />

                        <div className="grid gap-4 md:grid-cols-2">
                          {container.cards.map((card, cIdx) => (
                            <div key={card.id} className="space-y-3 border border-white/12 bg-white/[0.025] p-4">
                              <div className="flex items-center justify-between">
                                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-brand">
                                  Item {cIdx + 1}
                                </span>
                                <div className="flex gap-1">
                                  <button
                                    type="button"
                                    disabled={cIdx === 0}
                                    onClick={() =>
                                      updateContainer(container.id, {
                                        cards: moveItem(container.cards, cIdx, -1),
                                      })
                                    }
                                    className="cursor-pointer border border-white/15 p-1 text-white/60 hover:border-brand hover:text-brand disabled:opacity-30"
                                  >
                                    <ArrowUp className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={cIdx === container.cards.length - 1}
                                    onClick={() =>
                                      updateContainer(container.id, {
                                        cards: moveItem(container.cards, cIdx, 1),
                                      })
                                    }
                                    className="cursor-pointer border border-white/15 p-1 text-white/60 hover:border-brand hover:text-brand disabled:opacity-30"
                                  >
                                    <ArrowDown className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateContainer(container.id, {
                                        cards: container.cards.filter((c) => c.id !== card.id),
                                      })
                                    }
                                    className="cursor-pointer border border-red-400/25 p-1 text-red-300 hover:bg-red-500/15"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                </div>
                              </div>

                              {card.image && (
                                <div
                                  onClick={(e) => {
                                    const pos = computeFocalPositionFromClick(e);
                                    if (pos) updateCard(container, card.id, { imagePosition: pos });
                                  }}
                                  title="Click anywhere on the image to set its focal point"
                                  className="group relative aspect-[16/9] cursor-crosshair overflow-hidden border border-white/10 bg-zinc-950"
                                >
                                  <img
                                    src={card.image}
                                    alt={card.title || 'Card preview'}
                                    referrerPolicy="no-referrer"
                                    onError={handleDriveImageError}
                                    style={{ objectPosition: card.imagePosition || 'center center' }}
                                    className="h-full w-full object-cover"
                                  />
                                  <FocalBadge position={card.imagePosition} />
                                </div>
                              )}

                              <div className="grid gap-1.5">
                                <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/45">
                                  Image File or Link
                                </span>
                                <div className="flex gap-1.5">
                                  <input
                                    value={card.image}
                                    onChange={(e) =>
                                      updateCard(container, card.id, {
                                        image: normalizeImageInput(e.target.value, 1400),
                                      })
                                    }
                                    placeholder="https://drive.google.com/file/d/.../view"
                                    className={inputCls}
                                  />
                                  <ImageUploadButton
                                    folder="containers"
                                    variant="compact"
                                    label={card.image ? 'Replace' : 'Upload'}
                                    onUploaded={([uploaded]) => {
                                      if (!uploaded) return;
                                      updateCard(container, card.id, { image: uploaded.url });
                                      announceUpload(
                                        `Uploaded image for Item ${cIdx + 1}. Click "Save & Publish" above to make live.`,
                                      );
                                    }}
                                    onError={reportUploadError}
                                  />
                                </div>
                              </div>
                              <FocalPositionControl
                                compact
                                value={card.imagePosition}
                                onChange={(imagePosition) => updateCard(container, card.id, { imagePosition })}
                              />
                              <div className="grid grid-cols-2 gap-2.5">
                                <label className={labelCls}>
                                  Tag
                                  <input
                                    value={card.tag}
                                    onChange={(e) => updateCard(container, card.id, { tag: e.target.value })}
                                    placeholder="e.g. Package"
                                    className={inputCls}
                                  />
                                </label>
                                <label className={labelCls}>
                                  Title
                                  <input
                                    value={card.title}
                                    onChange={(e) => updateCard(container, card.id, { title: e.target.value })}
                                    placeholder="Card heading"
                                    className={inputCls}
                                  />
                                </label>
                              </div>
                              <label className={labelCls}>
                                Description
                                <textarea
                                  rows={2}
                                  value={card.description}
                                  onChange={(e) => updateCard(container, card.id, { description: e.target.value })}
                                  placeholder="Short caption or description"
                                  className={inputCls}
                                />
                              </label>
                              {container.layout === 'cards' && (
                                <label className={labelCls}>
                                  Link (Optional)
                                  <input
                                    value={card.link ?? ''}
                                    onChange={(e) => updateCard(container, card.id, { link: e.target.value })}
                                    placeholder="/#contact or /portfolio/wedding-events"
                                    className={inputCls}
                                  />
                                </label>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
