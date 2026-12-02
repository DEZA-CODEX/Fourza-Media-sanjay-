import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Briefcase,
  Camera,
  ChevronDown,
  Code2,
  Film,
  Instagram,
  Layers,
  Lightbulb,
  Linkedin,
  Mail,
  Megaphone,
  PenTool,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { handleDriveImageError } from '../data/driveMedia';
import {
  getFounderRoles,
  getFounderSkills,
  getFounderSlug,
  type FounderItem,
  type FounderSkill,
} from '../data/siteContent';
import { gsap, prefersReducedMotion, ScrollTrigger } from '../lib/gsap';
import { navigate } from '../lib/router';
import SiteFooter from './SiteFooter';
import SiteNavigation from './SiteNavigation';

type FounderDetailPageProps = {
  founder: FounderItem;
  allFounders: FounderItem[];
};

function renderSkillIcon(iconName: string, className = 'h-5 w-5') {
  switch (iconName) {
    case 'users':
      return <Users className={className} />;
    case 'layers':
      return <Layers className={className} />;
    case 'trending':
      return <TrendingUp className={className} />;
    case 'briefcase':
      return <Briefcase className={className} />;
    case 'pen':
      return <PenTool className={className} />;
    case 'lightbulb':
      return <Lightbulb className={className} />;
    case 'camera':
      return <Camera className={className} />;
    case 'film':
      return <Film className={className} />;
    case 'code':
      return <Code2 className={className} />;
    case 'megaphone':
      return <Megaphone className={className} />;
    case 'award':
      return <Award className={className} />;
    case 'sparkles':
    default:
      return <Sparkles className={className} />;
  }
}

function splitNameHighlight(name: string): { first: string; rest: string } {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return { first: name, rest: '' };
  return { first: parts[0], rest: parts.slice(1).join(' ') };
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'FM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function FounderDetailPage({ founder, allFounders }: FounderDetailPageProps) {
  const skills: FounderSkill[] = useMemo(() => getFounderSkills(founder), [founder]);
  const totalSkills = skills.length;
  // activeStep: 0 = Overview, 1..totalSkills = Skill Focus
  const [activeStep, setActiveStep] = useState(0);
  const activeStepRef = useRef(0);

  const pageRef = useRef<HTMLDivElement | null>(null);
  const pinSectionRef = useRef<HTMLElement | null>(null);
  const orbitRingBgRef = useRef<HTMLDivElement | null>(null);
  const orbitRingRef = useRef<HTMLDivElement | null>(null);
  const nodeInnerRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const detailTextRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);

  const currentSlug = getFounderSlug(founder);
  const otherFounders = useMemo(
    () => allFounders.filter((f) => getFounderSlug(f) !== currentSlug),
    [allFounders, currentSlug],
  );

  // Immediately snap scroll to top BEFORE GSAP ScrollTrigger measures/pins on mount or founder change
  useLayoutEffect(() => {
    activeStepRef.current = 0;
    setActiveStep(0);
    const html = document.documentElement;
    const prevBehavior = html.style.scrollBehavior;
    html.style.scrollBehavior = 'auto';
    window.scrollTo(0, 0);
    html.scrollTop = 0;
    document.body.scrollTop = 0;
    html.style.scrollBehavior = prevBehavior;
  }, [currentSlug]);

  // Apply orbital ring rotation + keep every skill node upright via counter-rotation
  const applyOrbitRotation = useCallback((degrees: number) => {
    const ringBg = orbitRingBgRef.current;
    if (ringBg) {
      gsap.set(ringBg, { rotation: degrees, force3D: true });
    }
    const ring = orbitRingRef.current;
    if (ring) {
      gsap.set(ring, { rotation: degrees, force3D: true });
    }
    nodeInnerRefs.current.forEach((node) => {
      if (node) {
        gsap.set(node, { rotation: -degrees, force3D: true });
      }
    });
  }, []);

  // GSAP Pinned ScrollTrigger: smooth 360° orbital rotation spotlighting each skill one by one
  useEffect(() => {
    if (!pinSectionRef.current || totalSkills === 0) return;

    const stepAngle = 360 / totalSkills;
    const overviewAngle = -(stepAngle / 2);
    const endAngle = -stepAngle * (totalSkills - 1);

    if (prefersReducedMotion()) {
      applyOrbitRotation(0);
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '[data-gsap="founder-intro"]',
        { y: 26, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.8,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        },
      );

      gsap.fromTo(
        '[data-gsap="founder-figure"]',
        { y: 30, scale: 0.96, opacity: 0 },
        {
          y: 0,
          scale: 1,
          opacity: 1,
          duration: 0.85,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        },
      );

      gsap.to('[data-gsap="skills-scroll-cue"]', {
        y: 6,
        duration: 1.4,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });

      applyOrbitRotation(overviewAngle);

      const scrollDistance = Math.max(2200, (totalSkills + 1) * 520);

      triggerRef.current = ScrollTrigger.create({
        trigger: pinSectionRef.current,
        start: 'top top',
        end: `+=${scrollDistance}`,
        pin: true,
        scrub: 0.75,
        anticipatePin: 1,
        onUpdate: (self) => {
          const p = self.progress;
          const introSplit = 0.12;
          let rotationDeg: number;
          let nextStep: number;

          if (p < introSplit * 0.55) {
            const t = p / (introSplit * 0.55);
            rotationDeg = overviewAngle * (1 - t * 0.4);
            nextStep = 0;
          } else if (p < introSplit) {
            const t = (p - introSplit * 0.55) / (introSplit * 0.45);
            rotationDeg = overviewAngle * (0.6 * (1 - t));
            nextStep = 1;
          } else {
            const skillProgress = Math.min(1, (p - introSplit) / (1 - introSplit));
            rotationDeg = endAngle * skillProgress;
            const skillIdx = Math.min(
              totalSkills - 1,
              Math.max(0, Math.round(skillProgress * (totalSkills - 1))),
            );
            nextStep = skillIdx + 1;
          }

          applyOrbitRotation(rotationDeg);

          if (nextStep !== activeStepRef.current) {
            activeStepRef.current = nextStep;
            setActiveStep(nextStep);
          }
        },
      });
    }, pageRef);

    return () => {
      triggerRef.current = null;
      ctx.revert();
    };
  }, [applyOrbitRotation, currentSlug, totalSkills]);

  // Smooth text reveal whenever spotlighted skill changes
  useEffect(() => {
    if (prefersReducedMotion() || !detailTextRef.current) return;
    gsap.fromTo(
      detailTextRef.current,
      { y: 14, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.4, ease: 'power3.out', overwrite: 'auto' },
    );
  }, [activeStep]);

  const jumpToStep = useCallback(
    (targetStep: number) => {
      const clamped = Math.max(0, Math.min(totalSkills, targetStep));
      const st = triggerRef.current;

      if (!st || prefersReducedMotion()) {
        activeStepRef.current = clamped;
        setActiveStep(clamped);
        const stepAngle = 360 / Math.max(1, totalSkills);
        applyOrbitRotation(clamped === 0 ? -(stepAngle / 2) : -stepAngle * (clamped - 1));
        return;
      }

      const introSplit = 0.12;
      let progress = 0;
      if (clamped === 0) {
        progress = 0;
      } else if (totalSkills <= 1) {
        progress = 0.5;
      } else {
        progress = introSplit + ((clamped - 1) / (totalSkills - 1)) * (1 - introSplit);
      }

      const targetScrollY = st.start + (st.end - st.start) * progress;
      window.scrollTo({ top: targetScrollY, behavior: 'smooth' });
    },
    [applyOrbitRotation, totalSkills],
  );

  const snapToTopNow = () => {
    const html = document.documentElement;
    const prevBehavior = html.style.scrollBehavior;
    html.style.scrollBehavior = 'auto';
    window.scrollTo(0, 0);
    html.scrollTop = 0;
    document.body.scrollTop = 0;
    html.style.scrollBehavior = prevBehavior;
  };

  const handleBack = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    triggerRef.current?.kill(true);
    triggerRef.current = null;
    snapToTopNow();
    navigate('/founders');
    window.requestAnimationFrame(snapToTopNow);
  };

  const handleSwitchFounder = (event: MouseEvent<HTMLAnchorElement>, slug: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    triggerRef.current?.kill(true);
    triggerRef.current = null;
    snapToTopNow();
    navigate(`/founders/${slug}`);
    window.requestAnimationFrame(() => {
      snapToTopNow();
      ScrollTrigger.refresh();
    });
  };

  const { first: firstName, rest: restName } = splitNameHighlight(founder.name);
  const activeSkill: FounderSkill | null = activeStep > 0 ? skills[activeStep - 1] ?? null : null;
  const hasStandingPhoto = Boolean(founder.standingImage);
  const fallbackPortrait = founder.image || '';

  return (
    <div ref={pageRef} className="min-h-screen bg-black text-white">
      <SiteNavigation />

      {/* PINNED FULL-VIEWPORT STANDING POSE + ORBITAL SKILLS STAGE (ZERO BOXES AROUND WORDS) */}
      <section
        ref={pinSectionRef}
        aria-label={`${founder.name} standing showcase and orbiting skills`}
        className="relative flex min-h-screen w-full flex-col justify-between overflow-hidden bg-black pt-[76px]"
      >
        {/* Fourza signature noise-layer grid + #FF8A00 & #2C3F42 dual ambient gradients */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 noise-layer opacity-25" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_54%,rgba(255,138,0,0.14),transparent_44%),radial-gradient(circle_at_16%_24%,rgba(44,63,66,0.28),transparent_32%),radial-gradient(circle_at_86%_76%,rgba(44,63,66,0.22),transparent_30%)]"
        />

        {/* Top bar — pure open typography, no box */}
        <div className="relative z-30 mx-auto flex w-full max-w-7xl items-center justify-between px-5 pt-5 sm:px-8 lg:px-10">
          <a
            href="/founders"
            onClick={handleBack}
            data-gsap="founder-intro"
            className="group inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/65 transition-colors hover:text-brand"
          >
            <ArrowLeft className="h-4 w-4 text-brand transition-transform duration-300 group-hover:-translate-x-1" />
            <span>Back to Founders</span>
          </a>

          <span
            data-gsap="founder-intro"
            className="font-mono text-[10px] uppercase tracking-[0.22em] text-brand"
          >
            {activeStep === 0
              ? `${totalSkills} Core Skills`
              : `${String(activeStep).padStart(2, '0')} / ${String(totalSkills).padStart(2, '0')}`}
          </span>
        </div>

        {/* Right-edge vertical scroll progress dots */}
        <div
          aria-label="Skill focus navigation"
          className="fixed right-4 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-center gap-2.5 md:flex lg:right-7"
        >
          <button
            type="button"
            title="Overview"
            aria-label="Overview"
            onClick={() => jumpToStep(0)}
            className={`cursor-pointer rounded-full transition-all duration-300 ${
              activeStep === 0
                ? 'h-6 w-1.5 bg-brand shadow-[0_0_12px_rgba(255,138,0,0.85)]'
                : 'h-1.5 w-1.5 bg-white/30 hover:bg-brand/75'
            }`}
          />
          {skills.map((skill, idx) => {
            const stepNum = idx + 1;
            const isCurrent = activeStep === stepNum;
            return (
              <button
                key={skill.id}
                type="button"
                title={skill.title}
                aria-label={`Focus skill: ${skill.title}`}
                onClick={() => jumpToStep(stepNum)}
                className={`cursor-pointer rounded-full transition-all duration-300 ${
                  isCurrent
                    ? 'h-6 w-1.5 bg-brand shadow-[0_0_12px_rgba(255,138,0,0.9)]'
                    : 'h-1.5 w-1.5 bg-white/25 hover:bg-brand/75'
                }`}
              />
            );
          })}
        </div>

        {/* MAIN 3-COLUMN STAGE: Left Free Typography | Center Standing Pose + Orbit | Right Free Skill Copy */}
        <div className="relative z-20 mx-auto my-auto grid w-full max-w-7xl items-center gap-6 px-5 py-4 sm:px-8 lg:grid-cols-[0.82fr_1.36fr_0.82fr] lg:gap-6 lg:px-10">
          {/* LEFT COLUMN: Founder Name, Role, Bio, Circular Social Icons */}
          <div className="order-2 text-center lg:order-1 lg:text-left">
            <p
              data-gsap="founder-intro"
              className="section-kicker flex-wrap justify-center gap-y-1 lg:justify-start"
            >
              {getFounderRoles(founder).map((roleLabel, roleIdx) => (
                <span key={`${founder.id}-detail-role-${roleIdx}`} className="inline-flex items-center gap-2">
                  {roleIdx > 0 && <span aria-hidden="true" className="text-brand">·</span>}
                  <span>{roleLabel}</span>
                </span>
              ))}
            </p>
            <h1
              data-gsap="founder-intro"
              className="mt-4 font-display text-3xl font-bold uppercase leading-[0.95] tracking-[-0.03em] sm:text-4xl xl:text-5xl"
            >
              <span className="text-white">{firstName}</span>
              {restName && (
                <>
                  {' '}
                  <span className="text-brand">{restName}</span>
                </>
              )}
            </h1>
            <p
              data-gsap="founder-intro"
              className="mx-auto mt-5 max-w-sm text-xs leading-6 text-white/65 sm:text-sm sm:leading-7 lg:mx-0"
            >
              {founder.bio}
            </p>

            {/* Circular Social Icons (No squares) */}
            {(founder.linkedin || founder.instagram || founder.email) && (
              <div
                data-gsap="founder-intro"
                className="mt-6 flex items-center justify-center gap-3 lg:justify-start"
              >
                {founder.linkedin && (
                  <a
                    href={founder.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${founder.name} LinkedIn`}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white/75 transition-colors duration-300 hover:border-brand hover:bg-brand hover:text-black"
                  >
                    <Linkedin className="h-4 w-4" />
                  </a>
                )}
                {founder.instagram && (
                  <a
                    href={founder.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${founder.name} Instagram`}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white/75 transition-colors duration-300 hover:border-brand hover:bg-brand hover:text-black"
                  >
                    <Instagram className="h-4 w-4" />
                  </a>
                )}
                {founder.email && (
                  <a
                    href={`mailto:${founder.email}`}
                    aria-label={`Email ${founder.name}`}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white/75 transition-colors duration-300 hover:border-brand hover:bg-brand hover:text-black"
                  >
                    <Mail className="h-4 w-4" />
                  </a>
                )}
              </div>
            )}
          </div>

          {/* CENTER COLUMN: STANDING POSE + FOURZA BRAND ORANGE ORBITAL RING + FLOOR PEDESTAL */}
          <div className="relative order-1 flex items-center justify-center py-6 lg:order-2 lg:py-2">
            <div className="relative flex h-[370px] w-[340px] items-center justify-center sm:h-[490px] sm:w-[490px] lg:h-[540px] lg:w-[540px]">
              {/* Top 12-o'clock Fourza orange spotlight glow when a skill is focused */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute left-1/2 top-2 h-36 w-36 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,138,0,0.34)_0%,rgba(255,138,0,0.08)_50%,transparent_72%)] transition-opacity duration-500 ${
                  activeStep > 0 ? 'opacity-100' : 'opacity-0'
                }`}
              />

              {/* Glowing Double Elliptical Floor Pedestal Rings in Fourza #FF8A00 */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1 left-1/2 z-10 h-16 w-[250px] -translate-x-1/2 sm:w-[320px]"
              >
                <div className="absolute inset-x-0 bottom-0 h-12 rounded-[100%] border-2 border-brand/85 shadow-[0_0_26px_rgba(255,138,0,0.6),inset_0_0_18px_rgba(255,138,0,0.3)]" />
                <div className="absolute inset-x-6 bottom-1.5 h-8 rounded-[100%] border border-brand/55 shadow-[0_0_14px_rgba(255,138,0,0.4)]" />
                <div className="absolute inset-x-10 bottom-2 h-6 rounded-[100%] bg-[radial-gradient(ellipse_at_center,rgba(255,138,0,0.32),transparent_72%)]" />
              </div>

              {/* Rotating Orbital Ring SVG (sits cleanly BEHIND the standing founder) */}
              <div
                ref={orbitRingBgRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-4 z-10 rounded-full will-change-transform sm:inset-6"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 400 400"
                  className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
                >
                  <defs>
                    <linearGradient id="fourzaOrbitRing" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#FF8A00" stopOpacity="0.95" />
                      <stop offset="38%" stopColor="#2C3F42" stopOpacity="0.65" />
                      <stop offset="72%" stopColor="#FF8A00" stopOpacity="0.85" />
                      <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.22" />
                    </linearGradient>
                  </defs>
                  <circle
                    cx="200"
                    cy="200"
                    r="182"
                    fill="none"
                    stroke="url(#fourzaOrbitRing)"
                    strokeWidth="1.6"
                  />
                  <circle
                    cx="200"
                    cy="200"
                    r="172"
                    fill="none"
                    stroke="rgba(255,255,255,0.14)"
                    strokeWidth="1"
                    strokeDasharray="4 10"
                  />
                </svg>
              </div>

              {/* Rotating Counter-Rotated Upright Skill Nodes (clickable on top) */}
              <div
                ref={orbitRingRef}
                className="pointer-events-none absolute inset-4 z-30 rounded-full will-change-transform sm:inset-6"
              >
                {/* Circular Skill Nodes + Clean Free-Floating Labels (No boxes around words!) */}
                {skills.map((skill, idx) => {
                  const angleDeg = -90 + (idx * 360) / totalSkills;
                  const angleRad = (angleDeg * Math.PI) / 180;
                  const leftPct = 50 + 45.5 * Math.cos(angleRad);
                  const topPct = 50 + 45.5 * Math.sin(angleRad);
                  const isFocused = activeStep === idx + 1;
                  const isDimmed = activeStep > 0 && !isFocused;

                  return (
                    <div
                      key={skill.id}
                      style={{
                        left: `${leftPct}%`,
                        top: `${topPct}%`,
                      }}
                      className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2"
                    >
                      <button
                        ref={(el) => {
                          nodeInnerRefs.current[idx] = el;
                        }}
                        type="button"
                        onClick={() => jumpToStep(idx + 1)}
                        aria-label={`Inspect skill: ${skill.title}`}
                        className={`group flex cursor-pointer flex-col items-center gap-2 will-change-transform transition-opacity duration-300 ${
                          isDimmed ? 'opacity-50 hover:opacity-95' : 'opacity-100'
                        }`}
                      >
                        <span
                          className={`flex items-center justify-center rounded-full border transition-all duration-300 ${
                            isFocused
                              ? 'h-14 w-14 scale-110 border-brand bg-brand text-black shadow-[0_0_28px_rgba(255,138,0,0.85)] sm:h-16 sm:w-16'
                              : 'h-11 w-11 border-white/25 bg-black/90 text-brand shadow-[0_6px_18px_rgba(0,0,0,0.8)] group-hover:scale-105 group-hover:border-brand group-hover:bg-brand/15 group-hover:text-white sm:h-12 sm:w-12'
                          }`}
                        >
                          {renderSkillIcon(skill.icon, isFocused ? 'h-6 w-6' : 'h-4 w-4 sm:h-5 sm:w-5')}
                        </span>
                        <span
                          className={`whitespace-nowrap text-center font-mono text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors duration-300 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] sm:text-[11px] ${
                            isFocused ? 'text-brand' : 'text-white/80 group-hover:text-white'
                          }`}
                        >
                          {skill.title}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* CENTER STANDING POSE IMAGE (No rectangular borders, no CSS transition on GSAP target!) */}
              <div
                data-gsap="founder-figure"
                className="pointer-events-none relative z-20 flex h-[88%] w-[64%] items-end justify-center pb-5"
              >
                {hasStandingPhoto ? (
                  <img
                    src={founder.standingImage}
                    alt={`${founder.name} standing portrait`}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={handleDriveImageError}
                    style={{
                      objectPosition: founder.standingImagePosition || 'center bottom',
                      maskImage:
                        'linear-gradient(to bottom, #000 0%, #000 84%, transparent 100%)',
                      WebkitMaskImage:
                        'linear-gradient(to bottom, #000 0%, #000 84%, transparent 100%)',
                    }}
                    className={`h-full w-full object-contain object-bottom drop-shadow-[0_18px_32px_rgba(0,0,0,0.85)] transition-opacity duration-500 ${
                      activeStep > 0 ? 'opacity-85' : 'opacity-100'
                    }`}
                  />
                ) : fallbackPortrait ? (
                  <div className="relative h-[86%] w-[78%] overflow-hidden rounded-full bg-black shadow-[0_20px_50px_rgba(0,0,0,0.9)]">
                    <img
                      src={fallbackPortrait}
                      alt={`${founder.name} portrait`}
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={handleDriveImageError}
                      style={{ objectPosition: founder.imagePosition || 'center 20%' }}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
                  </div>
                ) : (
                  <div className="relative flex h-[88%] w-[76%] flex-col items-center justify-end">
                    <svg
                      viewBox="0 0 220 420"
                      fill="none"
                      aria-hidden="true"
                      className="h-full w-auto max-w-full drop-shadow-[0_0_24px_rgba(255,138,0,0.18)]"
                    >
                      <defs>
                        <linearGradient id="fourzaSilhouetteFill" x1="50%" y1="0%" x2="50%" y2="100%">
                          <stop offset="0%" stopColor="#1d282a" />
                          <stop offset="48%" stopColor="#101314" />
                          <stop offset="100%" stopColor="#050505" />
                        </linearGradient>
                        <linearGradient id="fourzaSilhouetteStroke" x1="50%" y1="0%" x2="50%" y2="100%">
                          <stop offset="0%" stopColor="#FF8A00" stopOpacity="0.9" />
                          <stop offset="55%" stopColor="#2C3F42" stopOpacity="0.7" />
                          <stop offset="100%" stopColor="#FF8A00" stopOpacity="0.15" />
                        </linearGradient>
                      </defs>
                      <circle
                        cx="110"
                        cy="66"
                        r="32"
                        fill="url(#fourzaSilhouetteFill)"
                        stroke="url(#fourzaSilhouetteStroke)"
                        strokeWidth="1.5"
                      />
                      <path
                        d="M52 146 C 52 118, 76 108, 110 108 C 144 108, 168 118, 168 146 L 178 242 C 178 250, 166 254, 158 248 L 152 212 L 147 398 C 147 406, 126 408, 124 398 L 114 274 L 106 274 L 96 398 C 94 408, 73 406, 73 398 L 68 212 L 62 248 C 54 254, 42 250, 42 242 Z"
                        fill="url(#fourzaSilhouetteFill)"
                        stroke="url(#fourzaSilhouetteStroke)"
                        strokeWidth="1.5"
                      />
                      <path
                        d="M94 112 L 110 156 L 126 112"
                        stroke="#FF8A00"
                        strokeOpacity="0.75"
                        strokeWidth="1.4"
                      />
                    </svg>
                    <span className="absolute top-[42%] flex h-16 w-16 items-center justify-center rounded-full border border-brand/60 bg-black/85 font-display text-xl font-bold uppercase text-brand shadow-[0_0_24px_rgba(255,138,0,0.28)]">
                      {getInitials(founder.name)}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: FREE-FLOATING SKILL SPOTLIGHT TEXT (ZERO BOX / CONTAINER!) */}
          <div className="order-3 flex flex-col items-center text-center lg:items-end lg:text-left">
            <div ref={detailTextRef} className="w-full max-w-xs">
              {activeSkill ? (
                <>
                  <div className="flex items-center justify-center gap-3 lg:justify-start">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full border border-brand/50 bg-brand/15 text-brand">
                      {renderSkillIcon(activeSkill.icon, 'h-5 w-5')}
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-brand">
                      {String(activeStep).padStart(2, '0')} / {String(totalSkills).padStart(2, '0')}
                    </span>
                  </div>

                  <h2 className="mt-5 font-display text-2xl font-bold uppercase tracking-[-0.025em] text-brand sm:text-3xl">
                    {activeSkill.title}
                  </h2>

                  <p className="mt-3 text-xs leading-6 text-white/75 sm:text-sm sm:leading-7">
                    {activeSkill.description}
                  </p>

                  <div className="mt-6 flex items-center justify-center gap-6 lg:justify-start">
                    <button
                      type="button"
                      onClick={() => jumpToStep(activeStep > 1 ? activeStep - 1 : totalSkills)}
                      className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-white/55 transition-colors hover:text-brand"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" /> Prev
                    </button>
                    <button
                      type="button"
                      onClick={() => jumpToStep(activeStep < totalSkills ? activeStep + 1 : 1)}
                      className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-brand transition-colors hover:text-white"
                    >
                      Next Skill <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="section-kicker justify-center lg:justify-start">Interactive orbit</p>
                  <h2 className="mt-4 font-display text-2xl font-bold uppercase tracking-[-0.025em] text-white sm:text-3xl">
                    Core <span className="text-brand">expertise.</span>
                  </h2>
                  <p className="mt-3 text-xs leading-6 text-white/60 sm:text-sm sm:leading-7">
                    Scroll down to orbit all {totalSkills} skills around {firstName} — or click any skill circle on the ring to spotlight it immediately.
                  </p>
                  <button
                    type="button"
                    onClick={() => jumpToStep(1)}
                    className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-full bg-brand px-6 py-3 text-[10px] font-bold uppercase tracking-[0.18em] text-black shadow-[0_6px_22px_rgba(255,138,0,0.28)] transition-colors hover:bg-white"
                  >
                    Explore Skills <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Clean Open Skill Links + Scroll Cue (No rectangular boxes!) */}
        <div className="relative z-20 mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-5 pb-6 sm:px-8 lg:px-10">
          <div className="hidden flex-wrap items-center gap-x-5 gap-y-2 sm:flex">
            {skills.map((skill, idx) => (
              <button
                key={skill.id}
                type="button"
                onClick={() => jumpToStep(idx + 1)}
                className={`cursor-pointer pb-1 font-mono text-[10px] uppercase tracking-[0.16em] transition-colors ${
                  activeStep === idx + 1
                    ? 'border-b-2 border-brand font-semibold text-brand'
                    : 'text-white/45 hover:text-white'
                }`}
              >
                {skill.title}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => jumpToStep(activeStep < totalSkills ? activeStep + 1 : totalSkills)}
            className="ml-auto inline-flex cursor-pointer items-center gap-2 text-white/55 transition-colors hover:text-brand"
          >
            <ChevronDown data-gsap="skills-scroll-cue" className="h-4 w-4 text-brand" />
            <span className="font-mono text-[10px] uppercase tracking-[0.22em]">
              {activeStep < totalSkills ? 'Scroll to Explore Skills' : 'Continue Below'}
            </span>
          </button>
        </div>
      </section>

      {/* OTHER FOUNDERS — Clean Circular Avatars + Open Typography (Zero rectangle boxes!) */}
      {otherFounders.length > 0 && (
        <section className="relative border-t border-white/10 bg-black py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="section-kicker">Continue exploring</p>
                <h2 className="mt-4 font-display text-3xl font-bold uppercase tracking-[-0.03em] text-white sm:text-4xl">
                  Meet the other <span className="text-brand">founders.</span>
                </h2>
              </div>
              <a
                href="/founders"
                onClick={handleBack}
                className="inline-flex items-center gap-2 border-b border-brand/60 pb-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-white/70 transition-colors hover:text-brand"
              >
                All Founders <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>

            <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {otherFounders.map((other) => {
                const slug = getFounderSlug(other);
                const thumb = other.image || other.standingImage || '';
                return (
                  <a
                    key={other.id}
                    href={`/founders/${slug}`}
                    onClick={(e) => handleSwitchFounder(e, slug)}
                    className="group flex items-center gap-4 py-2 transition-transform duration-300 hover:-translate-y-0.5"
                  >
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full border border-white/20 bg-zinc-950 transition-colors duration-300 group-hover:border-brand">
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={other.name}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          onError={handleDriveImageError}
                          style={{ objectPosition: other.imagePosition || 'center 22%' }}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-brand/10 font-display text-sm font-bold text-brand">
                          {getInitials(other.name)}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-base font-bold uppercase text-white transition-colors group-hover:text-brand">
                        {other.name}
                      </p>
                      <p className="mt-0.5 truncate font-mono text-[10px] uppercase tracking-[0.12em] text-white/45">
                        {other.role}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-white/35 transition-transform duration-300 group-hover:translate-x-1 group-hover:text-brand" />
                  </a>
                );
              })}
            </div>
          </div>
        </section>
      )}

      <SiteFooter />
    </div>
  );
}
