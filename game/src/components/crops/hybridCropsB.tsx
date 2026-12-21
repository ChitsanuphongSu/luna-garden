import React, { useId } from 'react';
import {
  ArtProps,
  CROP_DETAIL,
  CropArtSet,
  CropSvgShell,
  GrowingSparkle,
  HybridAura,
  SILHOUETTE_PROPS,
  SoilMound,
  SparkleStar,
  STROKE_PROPS,
  THIN_STROKE_PROPS,
} from './shared';

/* =========================================================================
 * 17. HONEY CORN — ข้าวโพดน้ำผึ้งทอง
 * ========================================================================= */

const HoneyCornSeed: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    <path d="M25 49 C24 45, 29 44, 30 48 C30 50, 26 50.5, 25 49 Z" fill="#ffd966" {...THIN_STROKE_PROPS} />
    <path d="M33 48 C33 44, 38 44, 39 48 C38.5 50.5, 34 50.5, 33 48 Z" fill="#f7b938" {...THIN_STROKE_PROPS} />
    <SparkleStar x={33} y={38} r={2.2} />
  </CropSvgShell>
);

const HoneyCornSprout: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    <path d="M32 49 C30 37, 24 27, 17 24 C23 23, 30 30, 32 43 Z" fill="#b7dc7c" {...STROKE_PROPS} />
    <path d="M32 49 C34 36, 39 24, 47 21 C41 21, 35 28, 32 43 Z" fill="#9bc764" {...STROKE_PROPS} />
    <path d="M32 48 C31 35, 31 20, 32 14 C34 20, 34 35, 32 48 Z" fill="#d9e88c" {...STROKE_PROPS} />
  </CropSvgShell>
);

const HoneyCornGrowing: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <GrowingSparkle />
    <path d="M31 48 C20 42, 11 32, 11 22 C16 26, 24 34, 31 44 Z" fill="#9dc96a" {...STROKE_PROPS} />
    <path d="M33 48 C44 42, 53 32, 53 22 C48 26, 40 34, 33 44 Z" fill="#89b85a" {...STROKE_PROPS} />
    <path d="M25 49 C24 35, 27 20, 32 15 C37 20, 40 35, 39 49 Z" fill="#c3df84" {...STROKE_PROPS} />
    {/* Glossy golden honey drop peeking from sheath */}
    <path d="M32 23 C35 26, 36 30, 32 32 C28 30, 29 26, 32 23 Z" fill="#ffca45" {...THIN_STROKE_PROPS} />
    <SoilMound y={52} rx={19} ry={5.8} />
  </CropSvgShell>
);

const HoneyCornMature: React.FC<ArtProps> = ({ size, silhouette, className, label }) => {
  const id = useId();
  const cob = 'M23 38 C22 24, 25 11, 31 10 C37 11, 40 24, 39 38 C38 49, 35 55, 31 56 C27 55, 24 49, 23 38 Z';
  const huskL = 'M30 56 C19 53, 12 42, 14 28 C19 33, 23 41, 28 50 Z';
  const huskR = 'M32 56 C43 53, 50 42, 48 28 C43 33, 39 41, 34 50 Z';
  const leafL = 'M24 50 C13 44, 7 33, 9 21 C14 27, 19 36, 25 45 Z';
  const leafR = 'M38 50 C49 44, 55 33, 53 21 C48 27, 43 36, 37 45 Z';

  if (silhouette) {
    return (
      <CropSvgShell size={size} className={className} label={label}>
        <path d={leafL} {...SILHOUETTE_PROPS} />
        <path d={leafR} {...SILHOUETTE_PROPS} />
        <path d={cob} {...SILHOUETTE_PROPS} />
        <path d={huskL} {...SILHOUETTE_PROPS} />
        <path d={huskR} {...SILHOUETTE_PROPS} />
        {/* Tiny bee perched silhouette */}
        <ellipse cx="47.5" cy="18" rx="5.5" ry="4" {...SILHOUETTE_PROPS} />
      </CropSvgShell>
    );
  }

  return (
    <CropSvgShell size={size} className={className} label={label}>
      <defs>
        <linearGradient id={`${id}-hcob`} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#fff09c" />
          <stop offset="50%" stopColor="#ffd154" />
          <stop offset="100%" stopColor="#eea82e" />
        </linearGradient>
        <linearGradient id={`${id}-drip`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffe270" />
          <stop offset="100%" stopColor="#f09e24" />
        </linearGradient>
      </defs>
      <HybridAura tint="#fff1b5" ringColor="#ebc150" />
      <path d={leafL} fill="#98c86a" {...STROKE_PROPS} />
      <path d={leafR} fill="#84b859" {...STROKE_PROPS} />
      <path d={cob} fill={`url(#${id}-hcob)`} {...STROKE_PROPS} />
      {/* Golden kernel grid */}
      <g stroke="#d18b24" strokeWidth={1.05} opacity="0.65">
        <path d="M28 13 V46" />
        <path d="M34 13 V46" />
        <path d="M24.5 20 H37.5" />
        <path d="M24 27 H38" />
        <path d="M24 34 H38" />
      </g>
      {/* Dripping glossy honey globs cascading from crown */}
      <path
        d="M24 19 C24 12, 28 10, 31 10 C34 10, 38 12, 38 19 C38 22, 36.5 22, 36.5 27 C36.5 30, 34 30, 34 26 C34 22, 32 22, 31.5 24 C31 28, 28.5 34, 27 34 C25.5 34, 25.5 26, 25.5 23 C25.5 21, 24 21, 24 19 Z"
        fill={`url(#${id}-drip)`}
        {...STROKE_PROPS}
      />
      <circle cx="27" cy="39" r="2.1" fill="#f7b234" {...THIN_STROKE_PROPS} />
      <ellipse cx="28" cy="14.5" rx="2" ry="1.1" fill="#ffffff" opacity="0.6" />
      <path d={huskL} fill="#b2dc84" {...STROKE_PROPS} />
      <path d={huskR} fill="#9bc96f" {...STROKE_PROPS} />
      {/* Tiny cute bee perched on the upper right */}
      <g transform="translate(46.5 18.5)">
        <ellipse cx="-1.5" cy="-3.8" rx="3.2" ry="2" transform="rotate(-20 -1.5 -3.8)" fill="#f0f9ff" {...THIN_STROKE_PROPS} />
        <ellipse cx="2" cy="-3.5" rx="2.8" ry="1.8" transform="rotate(20 2 -3.5)" fill="#e3f4ff" {...THIN_STROKE_PROPS} />
        <ellipse cx="0" cy="0" rx="4.6" ry="3.4" fill="#ffe066" {...THIN_STROKE_PROPS} />
        <path d="M-1 -3.1 V3.1 M2 -2.7 V2.7" stroke={CROP_DETAIL} strokeWidth={1.3} strokeLinecap="round" />
        <circle cx="-2.6" cy="-0.4" r="0.7" fill={CROP_DETAIL} />
      </g>
    </CropSvgShell>
  );
};

export const HONEY_CORN_ART: CropArtSet = {
  Seed: HoneyCornSeed,
  Sprout: HoneyCornSprout,
  Growing: HoneyCornGrowing,
  Mature: HoneyCornMature,
};

/* =========================================================================
 * 18. VELVET YAM — มันหวานทับทิม
 * ========================================================================= */

const VelvetYamSeed: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    <path d="M24 49 C24 44, 30 42, 36 44 C41 45.5, 41 49.5, 37 51 C31 52, 24 51, 24 49 Z" fill="#b84c6c" {...STROKE_PROPS} />
    <SparkleStar x={33} y={38} r={2.2} fill="#ffe4ef" stroke="#c96484" />
  </CropSvgShell>
);

const VelvetYamSprout: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    <path d="M32 49 C32 41, 35 35, 39 31" fill="none" stroke="#a64c6a" strokeWidth={2.2} strokeLinecap="round" />
    <path
      d="M36 33 C30 25, 20 27, 21 34 C22 40, 31 42, 36 38 C40 42, 47 39, 46 33 C45 27, 38 27, 36 33 Z"
      fill="#b86c8a"
      {...STROKE_PROPS}
    />
    <path d="M35 34 L31 38" fill="none" stroke="#f0a8c4" strokeWidth={1.1} strokeLinecap="round" />
  </CropSvgShell>
);

const VelvetYamGrowing: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <GrowingSparkle color="#ffe4f0" stroke="#c85e82" />
    <path d="M32 46 C26 36, 22 25, 29 21 C36 18, 44 25, 42 35" fill="none" stroke="#9b4865" strokeWidth={2} strokeLinecap="round" />
    <path d="M23 30 C16 25, 11 29, 14 35 C16 39, 22 40, 25 36 C28 32, 26 27, 23 30 Z" fill="#92c27e" {...STROKE_PROPS} />
    <path d="M41 25 C47 20, 53 24, 50 30 C48 34, 42 35, 39 31 C36 27, 38 22, 41 25 Z" fill="#be6b8b" {...STROKE_PROPS} />
    <path d="M21 50 C21 41, 27 37, 35 39 C41 40.5, 44 45, 43 50 Z" fill="#b44666" {...STROKE_PROPS} />
    <SoilMound y={52} rx={19} ry={5.8} />
  </CropSvgShell>
);

const VelvetYamMature: React.FC<ArtProps> = ({ size, silhouette, className, label }) => {
  const id = useId();
  const body =
    'M11 49 C12 40, 21 28, 34 21 C43 16, 51 17, 54 20 C55 26, 49 38, 37 46 C26 54, 15 54, 11 49 Z';
  const heartLeaf =
    'M24 25 C17 21, 11 15, 14 10 C17 6, 23 9, 25 14 C27 9, 33 7, 35 11 C37 16, 31 22, 24 25 Z';

  if (silhouette) {
    return (
      <CropSvgShell size={size} className={className} label={label}>
        <path d={heartLeaf} {...SILHOUETTE_PROPS} />
        <path d={body} {...SILHOUETTE_PROPS} />
      </CropSvgShell>
    );
  }

  return (
    <CropSvgShell size={size} className={className} label={label}>
      <defs>
        <linearGradient id={`${id}-wine`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#cf5c7e" />
          <stop offset="50%" stopColor="#a83b5d" />
          <stop offset="100%" stopColor="#7f2644" />
        </linearGradient>
        <linearGradient id={`${id}-magenta`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffa3c8" />
          <stop offset="100%" stopColor="#e55a92" />
        </linearGradient>
      </defs>
      <HybridAura tint="#ffd9e8" ringColor="#d97a9e" starColor="#fff0f6" starStroke="#c95d84" />
      <path d={heartLeaf} fill="#b56c89" {...STROKE_PROPS} />
      <path d="M24 22 L24 13" fill="none" stroke="#efb4cc" strokeWidth={1.1} strokeLinecap="round" />
      {/* Plump wine-red yam */}
      <path d={body} fill={`url(#${id}-wine)`} {...STROKE_PROPS} />
      {/* Soft velvet sheen band */}
      <path
        d="M17 44 C22 37, 29 31, 36 28"
        fill="none"
        stroke="#f5a8c5"
        strokeWidth={4.2}
        strokeLinecap="round"
        opacity="0.34"
      />
      {/* Cut/notch revealing bright magenta flesh */}
      <path
        d="M36 21 C43 17, 50 18, 53 21 C53 27, 48 34, 42 37 C37 34, 34 27, 36 21 Z"
        fill={`url(#${id}-magenta)`}
        {...STROKE_PROPS}
      />
      <ellipse cx="44" cy="26.5" rx="3.5" ry="1.8" transform="rotate(-28 44 26.5)" fill="#ffe0ee" opacity="0.65" />
    </CropSvgShell>
  );
};

export const VELVET_YAM_ART: CropArtSet = {
  Seed: VelvetYamSeed,
  Sprout: VelvetYamSprout,
  Growing: VelvetYamGrowing,
  Mature: VelvetYamMature,
};

/* =========================================================================
 * 19. AURORA TURNIP — หัวผักกาดแสงเหนือ
 * ========================================================================= */

const AuroraTurnipSeed: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound frosty />
    <circle cx="25.5" cy="48.5" r="2.4" fill="#9ce8cf" {...THIN_STROKE_PROPS} />
    <circle cx="32" cy="46.5" r="2.6" fill="#9fd6f7" {...THIN_STROKE_PROPS} />
    <circle cx="38.5" cy="49" r="2.3" fill="#c7a9f2" {...THIN_STROKE_PROPS} />
    <SparkleStar x={33} y={37} r={2.2} fill="#e8fff8" stroke="#75c7b8" />
  </CropSvgShell>
);

const AuroraTurnipSprout: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound frosty />
    <path d="M32 49 V36" fill="none" stroke="#6ec2b8" strokeWidth={2.2} strokeLinecap="round" />
    <ellipse cx="25" cy="35" rx="6.5" ry="3.8" transform="rotate(-24 25 35)" fill="#94e4cc" {...STROKE_PROPS} />
    <ellipse cx="39" cy="35" rx="6.5" ry="3.8" transform="rotate(24 39 35)" fill="#98cef2" {...STROKE_PROPS} />
    <path d="M22 25 Q32 20 42 25" fill="none" stroke="#b9a0f0" strokeWidth={2} strokeLinecap="round" opacity="0.7" />
  </CropSvgShell>
);

const AuroraTurnipGrowing: React.FC<ArtProps> = ({ size, className, label }) => {
  const id = useId();
  return (
    <CropSvgShell size={size} className={className} label={label}>
      <defs>
        <linearGradient id={`${id}-au`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#94ebce" />
          <stop offset="50%" stopColor="#94d0f5" />
          <stop offset="100%" stopColor="#c5a4f2" />
        </linearGradient>
      </defs>
      <GrowingSparkle color="#e8fff9" stroke="#72c2b6" />
      {/* Mini aurora ribbon */}
      <path d="M16 18 Q26 10 34 16 T49 14" fill="none" stroke={`url(#${id}-au)`} strokeWidth={3.5} strokeLinecap="round" opacity="0.8" />
      <path d="M31 35 C22 29, 16 22, 21 17 C25 14, 30 21, 32 32 Z" fill="#8de0ca" {...STROKE_PROPS} />
      <path d="M33 35 C42 29, 48 22, 43 17 C39 14, 34 21, 32 32 Z" fill="#8bc9eb" {...STROKE_PROPS} />
      <path d="M20 50 C20 38, 25 33, 32 33 C39 33, 44 38, 44 50 Z" fill={`url(#${id}-au)`} {...STROKE_PROPS} />
      <SoilMound y={51.5} rx={19} ry={6} frosty />
    </CropSvgShell>
  );
};

const AuroraTurnipMature: React.FC<ArtProps> = ({ size, silhouette, className, label }) => {
  const id = useId();
  // Flowing aurora ribbon waving above the turnip
  const ribbon = 'M10 17 C18 7, 29 7, 36 13 C42 18, 49 16, 54 10 C53 18, 44 23, 35 18 C27 14, 18 15, 10 21 Z';
  const leafL = 'M31 28 C22 24, 17 17, 21 13 C25 11, 30 18, 32 26 Z';
  const leafR = 'M33 28 C42 24, 47 17, 43 13 C39 11, 34 18, 32 26 Z';
  const body = 'M16 40 C16 30, 23 25, 32 25 C41 25, 48 30, 48 40 C48 49, 40 54, 32 58 C24 54, 16 49, 16 40 Z';

  if (silhouette) {
    return (
      <CropSvgShell size={size} className={className} label={label}>
        <path d={ribbon} {...SILHOUETTE_PROPS} />
        <path d={leafL} {...SILHOUETTE_PROPS} />
        <path d={leafR} {...SILHOUETTE_PROPS} />
        <path d={body} {...SILHOUETTE_PROPS} />
      </CropSvgShell>
    );
  }

  return (
    <CropSvgShell size={size} className={className} label={label}>
      <defs>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#94edd0" />
          <stop offset="48%" stopColor="#8ed0f7" />
          <stop offset="100%" stopColor="#c4a2f2" />
        </linearGradient>
        <linearGradient id={`${id}-rib`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#8ef0cf" />
          <stop offset="50%" stopColor="#8fd4fb" />
          <stop offset="100%" stopColor="#cfaaf7" />
        </linearGradient>
      </defs>
      <HybridAura tint="#dffcf4" ringColor="#94d8d4" starColor="#f0fffb" starStroke="#76bfb8" />
      {/* Flowing aurora ribbon */}
      <path d={ribbon} fill={`url(#${id}-rib)`} {...THIN_STROKE_PROPS} opacity="0.92" />
      {/* Leaves & luminous gradient turnip */}
      <path d={leafL} fill="#89dec8" {...STROKE_PROPS} />
      <path d={leafR} fill="#88c9eb" {...STROKE_PROPS} />
      <path d={body} fill={`url(#${id}-body)`} {...STROKE_PROPS} />
      {/* Soft aurora shimmer wave across body */}
      <path d="M21 38 Q32 33 43 39" fill="none" stroke="#ffffff" strokeWidth={2.4} strokeLinecap="round" opacity="0.5" />
      <ellipse cx="25" cy="32" rx="3.6" ry="1.9" transform="rotate(-24 25 32)" fill="#ffffff" opacity="0.55" />
    </CropSvgShell>
  );
};

export const AURORA_TURNIP_ART: CropArtSet = {
  Seed: AuroraTurnipSeed,
  Sprout: AuroraTurnipSprout,
  Growing: AuroraTurnipGrowing,
  Mature: AuroraTurnipMature,
};

/* =========================================================================
 * 20. ROSE RADISH — หัวไชเท้ากุหลาบ
 * ========================================================================= */

const RoseRadishSeed: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    <circle cx="25.5" cy="48.5" r="2.5" fill="#f497b0" {...THIN_STROKE_PROPS} />
    <circle cx="32.5" cy="46.5" r="2.7" fill="#ffb3c7" {...THIN_STROKE_PROPS} />
    <circle cx="39" cy="49" r="2.4" fill="#e67f9c" {...THIN_STROKE_PROPS} />
    <SparkleStar x={33} y={37} r={2.2} fill="#fff0f5" stroke="#d97c98" />
  </CropSvgShell>
);

const RoseRadishSprout: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    <path d="M32 49 V33" fill="none" stroke="#6aa55d" strokeWidth={2.2} strokeLinecap="round" />
    {/* Tiny thorn */}
    <path d="M32 43 L35 41.5" fill="none" stroke="#6aa55d" strokeWidth={1.6} strokeLinecap="round" />
    <path d="M32 36 C25 29, 17 31, 19 37 C22 41, 29 39, 32 36 Z" fill="#89c878" {...STROKE_PROPS} />
    <path d="M32 36 C39 29, 47 31, 45 37 C42 41, 35 39, 32 36 Z" fill="#77b767" {...STROKE_PROPS} />
    {/* Mini pink rosebud tip */}
    <circle cx="32" cy="31" r="3.2" fill="#f79bb4" {...THIN_STROKE_PROPS} />
  </CropSvgShell>
);

const RoseRadishGrowing: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <GrowingSparkle color="#fff0f5" stroke="#d97896" />
    {/* Thorny side stems + leaves */}
    <path d="M29 40 L17 29" fill="none" stroke="#68a65b" strokeWidth={2} strokeLinecap="round" />
    <path d="M23 35 L20 36" fill="none" stroke="#68a65b" strokeWidth={1.5} strokeLinecap="round" />
    <path d="M35 40 L47 29" fill="none" stroke="#68a65b" strokeWidth={2} strokeLinecap="round" />
    <path d="M41 35 L44 36" fill="none" stroke="#68a65b" strokeWidth={1.5} strokeLinecap="round" />
    <ellipse cx="17" cy="27" rx="5.5" ry="3.2" transform="rotate(-35 17 27)" fill="#89c978" {...STROKE_PROPS} />
    <ellipse cx="47" cy="27" rx="5.5" ry="3.2" transform="rotate(35 47 27)" fill="#77b867" {...STROKE_PROPS} />
    {/* Peeking radish root + blooming rosebud */}
    <path d="M22 50 C22 40, 26 35, 32 35 C38 35, 42 40, 42 50 Z" fill="#f8a7be" {...STROKE_PROPS} />
    <circle cx="32" cy="29" r="7.5" fill="#f583a2" {...STROKE_PROPS} />
    <path d="M29 29 C29 26.5, 33.5 26, 34.5 28.5 C35 30.5, 31 32, 29.5 30" fill="none" stroke="#fff0f4" strokeWidth={1.3} strokeLinecap="round" />
    <SoilMound y={51} rx={19} ry={6.2} />
  </CropSvgShell>
);

const RoseRadishMature: React.FC<ArtProps> = ({ size, silhouette, className, label }) => {
  const id = useId();
  const leafL = 'M25 32 C16 32, 9 27, 11 20 C14 16, 22 20, 25 27 Z';
  const leafR = 'M39 32 C48 32, 55 27, 53 20 C50 16, 42 20, 39 27 Z';
  // Rose-petal crown curving right into the plump radish root
  const roseCrown =
    'M18 25 C16 17, 22 11, 28 13 C30 9, 36 9, 38 13 C44 11, 49 17, 46 25 C49 30, 46 37, 41 39 L23 39 C18 37, 15 30, 18 25 Z';
  const rootBody = 'M19 35 C19 46, 26 53, 32 57 C38 53, 45 46, 45 35 Z';

  if (silhouette) {
    return (
      <CropSvgShell size={size} className={className} label={label}>
        <path d={leafL} {...SILHOUETTE_PROPS} />
        <path d={leafR} {...SILHOUETTE_PROPS} />
        <path d={rootBody} {...SILHOUETTE_PROPS} />
        <path d={roseCrown} {...SILHOUETTE_PROPS} />
      </CropSvgShell>
    );
  }

  return (
    <CropSvgShell size={size} className={className} label={label}>
      <defs>
        <linearGradient id={`${id}-root`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f68ca8" />
          <stop offset="70%" stopColor="#fbc7d6" />
          <stop offset="100%" stopColor="#fff7f9" />
        </linearGradient>
        <linearGradient id={`${id}-rose`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#ffb4c8" />
          <stop offset="55%" stopColor="#f37c9d" />
          <stop offset="100%" stopColor="#dc5e82" />
        </linearGradient>
      </defs>
      <HybridAura tint="#ffe0eb" ringColor="#efa0b9" starColor="#fff2f6" starStroke="#d97595" />
      {/* Leaves with tiny thorns */}
      <path d={leafL} fill="#88c977" {...STROKE_PROPS} />
      <path d={leafR} fill="#76b866" {...STROKE_PROPS} />
      <path d="M16 32 L14 35 M48 32 L50 35" fill="none" stroke="#6aa55b" strokeWidth={1.6} strokeLinecap="round" />
      {/* Plump pink radish lower root */}
      <path d="M32 56.5 C32 59, 34 60, 35.5 60.5" fill="none" {...STROKE_PROPS} />
      <path d={rootBody} fill={`url(#${id}-root)`} {...STROKE_PROPS} />
      {/* Layered blooming rose petals at upper body */}
      <path d={roseCrown} fill={`url(#${id}-rose)`} {...STROKE_PROPS} />
      {/* Swirled inner rose petals */}
      <path
        d="M23 23 C23 16, 30 14, 35 16 C40 18, 41 25, 36 29 C31 32, 24 30, 24 24 C24 20, 29 18, 33 20 C36 21.5, 35 26, 31 26 C29 26, 28 23.5, 30 22.5"
        fill="none"
        stroke="#ffe8ef"
        strokeWidth={1.6}
        strokeLinecap="round"
      />
      <path d="M22 33 C27 36, 37 36, 42 33" fill="none" {...THIN_STROKE_PROPS} opacity="0.6" />
    </CropSvgShell>
  );
};

export const ROSE_RADISH_ART: CropArtSet = {
  Seed: RoseRadishSeed,
  Sprout: RoseRadishSprout,
  Growing: RoseRadishGrowing,
  Mature: RoseRadishMature,
};

/* =========================================================================
 * 21. DEW MELON — ฟักทองหยาดน้ำค้าง (Striped light-green melon — NOT pumpkin!)
 * ========================================================================= */

const DewMelonSeed: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    <ellipse cx="26" cy="48.5" rx="3.8" ry="1.8" transform="rotate(-16 26 48.5)" fill="#dff4d4" {...THIN_STROKE_PROPS} />
    <ellipse cx="36" cy="47.5" rx="3.8" ry="1.8" transform="rotate(14 36 47.5)" fill="#cdebb8" {...THIN_STROKE_PROPS} />
    <circle cx="32" cy="42" r="2" fill="#d9f4ff" stroke="#7cbce0" strokeWidth={1.1} />
  </CropSvgShell>
);

const DewMelonSprout: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    <path d="M32 49 C32 40, 33 34, 38 30 C41 28, 43 31, 41 33" fill="none" stroke="#74b86a" strokeWidth={2.1} strokeLinecap="round" />
    <ellipse cx="24.5" cy="36" rx="7" ry="4.2" transform="rotate(-20 24.5 36)" fill="#a8e298" {...STROKE_PROPS} />
    <ellipse cx="38.5" cy="37" rx="6.5" ry="4" transform="rotate(18 38.5 37)" fill="#92d183" {...STROKE_PROPS} />
    <circle cx="22.5" cy="34.5" r="1.8" fill="#e6f8ff" stroke="#7abce0" strokeWidth={0.9} />
  </CropSvgShell>
);

const DewMelonGrowing: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <GrowingSparkle color="#e8faff" stroke="#77bad9" />
    <path d="M28 36 C21 30, 14 23, 18 19 C22 16, 26 22, 23 25" fill="none" stroke="#71b467" strokeWidth={1.9} strokeLinecap="round" />
    {/* Small striped oval baby melon */}
    <ellipse cx="34" cy="42" rx="10.5" ry="11.5" fill="#c7efb2" {...STROKE_PROPS} />
    <path d="M34 30.8 V53.2" fill="none" stroke="#7bb96c" strokeWidth={1.6} opacity="0.65" />
    <path d="M28 32.5 C26 39, 26 45, 28 51.5" fill="none" stroke="#7bb96c" strokeWidth={1.4} opacity="0.6" />
    <path d="M40 32.5 C42 39, 42 45, 40 51.5" fill="none" stroke="#7bb96c" strokeWidth={1.4} opacity="0.6" />
    <SoilMound y={52.5} rx={19} ry={5.5} />
  </CropSvgShell>
);

const DewMelonMature: React.FC<ArtProps> = ({ size, silhouette, className, label }) => {
  const id = useId();
  // Distinct smooth round-oval melon silhouette (NOT wide ribbed pumpkin!)
  const melon = 'M15 38 C15 24, 22 17, 32 17 C42 17, 49 24, 49 38 C49 50, 42 56, 32 56 C22 56, 15 50, 15 38 Z';
  const stem = 'M32 17 V10 M28 11 H36';
  const vine = 'M33 13 C41 8, 51 11, 51 18 C51 22, 46 23, 45 20 C44 18, 47 17, 48 18';

  if (silhouette) {
    return (
      <CropSvgShell size={size} className={className} label={label}>
        <path d={stem} fill="none" stroke={SILHOUETTE_PROPS.stroke} strokeWidth={2.8} strokeLinecap="round" />
        <path d={vine} fill="none" stroke={SILHOUETTE_PROPS.stroke} strokeWidth={2.2} strokeLinecap="round" />
        <path d={melon} {...SILHOUETTE_PROPS} />
      </CropSvgShell>
    );
  }

  return (
    <CropSvgShell size={size} className={className} label={label}>
      <defs>
        <linearGradient id={`${id}-melon`} x1="0.2" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#def8ce" />
          <stop offset="55%" stopColor="#b9e6a4" />
          <stop offset="100%" stopColor="#8fca7c" />
        </linearGradient>
        <clipPath id={`${id}-mclip`}>
          <path d={melon} />
        </clipPath>
      </defs>
      <HybridAura tint="#e2fbef" ringColor="#93d6b4" starColor="#f0fdff" starStroke="#76bcd4" />
      {/* T-shaped melon stem + curling vine */}
      <path d={vine} fill="none" stroke="#74b668" strokeWidth={2} strokeLinecap="round" />
      <path d={stem} fill="none" stroke="#7ea862" strokeWidth={2.8} strokeLinecap="round" />
      <path d={stem} fill="none" {...THIN_STROKE_PROPS} opacity="0.5" />
      {/* Smooth round-oval striped light-green melon */}
      <path d={melon} fill={`url(#${id}-melon)`} {...STROKE_PROPS} />
      <g clipPath={`url(#${id}-mclip)`} fill="none" stroke="#78b66b" strokeLinecap="round" opacity="0.58">
        <path d="M32 16 V57" strokeWidth={2.6} />
        <path d="M23 18 C19 28, 19 45, 23 55" strokeWidth={2.4} />
        <path d="M41 18 C45 28, 45 45, 41 55" strokeWidth={2.4} />
      </g>
      <path d={melon} fill="none" {...STROKE_PROPS} />
      {/* Glossy highlight */}
      <ellipse cx="24" cy="27" rx="3" ry="5.5" transform="rotate(-18 24 27)" fill="#ffffff" opacity="0.45" />
      {/* Glistening clear dewdrop resting on the melon skin */}
      <path
        d="M41 31 C44.2 35.5, 45 38.5, 41 41 C37 38.5, 37.8 35.5, 41 31 Z"
        fill="#ddf6ff"
        stroke="#6eb3d6"
        strokeWidth={1.3}
        strokeLinejoin="round"
      />
      <circle cx="39.8" cy="36.8" r="1.2" fill="#ffffff" opacity="0.9" />
    </CropSvgShell>
  );
};

export const DEW_MELON_ART: CropArtSet = {
  Seed: DewMelonSeed,
  Sprout: DewMelonSprout,
  Growing: DewMelonGrowing,
  Mature: DewMelonMature,
};

/* =========================================================================
 * 22. LUNA BLOSSOM — บุปผาผักลูน่า (Largest & grandest centerpiece!)
 * ========================================================================= */

const LunaBlossomSeed: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    <ellipse cx="32" cy="46.5" rx="4.2" ry="3" fill="#d9bef5" {...STROKE_PROPS} />
    <path d="M33.2 44.8 A2 2 0 1 0 33.2 48.2 A1.5 1.5 0 1 1 33.2 44.8 Z" fill="#ffe785" />
    <SparkleStar x={32} y={36} r={3} />
    <SparkleStar x={22} y={41} r={2} delay="0.6s" />
  </CropSvgShell>
);

const LunaBlossomSprout: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    <path d="M32 49 V33" fill="none" stroke="#85a69d" strokeWidth={2.3} strokeLinecap="round" />
    {/* Graceful crescent-curved moonlit sprout leaves */}
    <path d="M32 38 C23 36, 17 29, 20 24 C23 28, 28 32, 32 35 Z" fill="#9bc9bd" {...STROKE_PROPS} />
    <path d="M32 38 C41 36, 47 29, 44 24 C41 28, 36 32, 32 35 Z" fill="#88b8ab" {...STROKE_PROPS} />
    <circle cx="32" cy="29" r="3.4" fill="#f2c4ea" {...THIN_STROKE_PROPS} />
    <SparkleStar x={32} y={20} r={2.5} />
  </CropSvgShell>
);

const LunaBlossomGrowing: React.FC<ArtProps> = ({ size, className, label }) => {
  const id = useId();
  return (
    <CropSvgShell size={size} className={className} label={label}>
      <defs>
        <linearGradient id={`${id}-bud`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffd1eb" />
          <stop offset="100%" stopColor="#b891eb" />
        </linearGradient>
      </defs>
      <GrowingSparkle />
      <path d="M32 47 C19 44, 13 33, 18 24 C22 29, 27 36, 32 41 Z" fill="#92c2b6" {...STROKE_PROPS} />
      <path d="M32 47 C45 44, 51 33, 46 24 C42 29, 37 36, 32 41 Z" fill="#7eb0a3" {...STROKE_PROPS} />
      {/* Luminous closed purple-pink luna bud */}
      <path d="M32 16 C39 22, 41 34, 32 43 C23 34, 25 22, 32 16 Z" fill={`url(#${id}-bud)`} {...STROKE_PROPS} />
      <circle cx="32" cy="24" r="2.2" fill="#fff2a8" opacity="0.85" />
      <SoilMound y={52} rx={19} ry={5.8} />
    </CropSvgShell>
  );
};

const LunaBlossomMature: React.FC<ArtProps> = ({ size, silhouette, className, label }) => {
  const id = useId();
  // 5 generous, luminous royal petals filling the frame cleanly
  const petals = [0, 72, 144, 216, 288];
  const petalPath = 'M32 32 C23 22, 23 8, 32 5 C41 8, 41 22, 32 32 Z';
  const leafL = 'M27 48 C15 53, 6 48, 8 40 C13 42, 20 44, 27 44 Z';
  const leafR = 'M37 48 C49 53, 58 48, 56 40 C51 42, 44 44, 37 44 Z';

  if (silhouette) {
    return (
      <CropSvgShell size={size} className={className} label={label}>
        <path d={leafL} {...SILHOUETTE_PROPS} />
        <path d={leafR} {...SILHOUETTE_PROPS} />
        {petals.map((deg) => (
          <path key={deg} d={petalPath} transform={`rotate(${deg} 32 32)`} {...SILHOUETTE_PROPS} />
        ))}
        <circle cx="32" cy="32" r="10.5" {...SILHOUETTE_PROPS} />
      </CropSvgShell>
    );
  }

  return (
    <CropSvgShell size={size} className={className} label={label}>
      <defs>
        <linearGradient id={`${id}-petal`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#ffd7ee" />
          <stop offset="50%" stopColor="#e5a6e8" />
          <stop offset="100%" stopColor="#ae82e3" />
        </linearGradient>
        <radialGradient id={`${id}-core`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff9d1" />
          <stop offset="65%" stopColor="#f8df89" />
          <stop offset="100%" stopColor="#e5b855" />
        </radialGradient>
      </defs>
      {/* Radiant lunar aura */}
      <circle cx="32" cy="32" r="29" fill="#f7ddff" opacity="0.32" />
      <circle cx="32" cy="32" r="27" fill="none" stroke="#e8c36c" strokeWidth={1.1} strokeDasharray="3 4" opacity="0.6" />
      {/* Royal sage lower leaves */}
      <path d={leafL} fill="#8dc0b2" {...STROKE_PROPS} />
      <path d={leafR} fill="#7bb0a2" {...STROKE_PROPS} />
      {/* 5 luminous purple-pink petals */}
      {petals.map((deg) => (
        <g key={deg} transform={`rotate(${deg} 32 32)`}>
          <path d={petalPath} fill={`url(#${id}-petal)`} {...STROKE_PROPS} />
          <path d="M32 27 V12" fill="none" stroke="#ffffff" strokeWidth={1.4} strokeLinecap="round" opacity="0.48" />
        </g>
      ))}
      {/* Glowing center medallion */}
      <circle cx="32" cy="32" r="10.5" fill={`url(#${id}-core)`} {...STROKE_PROPS} />
      {/* Golden crescent moon inside center */}
      <path
        d="M35.5 26.2 A6.2 6.2 0 1 0 35.5 37.8 A4.7 4.7 0 1 1 35.5 26.2 Z"
        fill="#fff8d6"
        stroke="#c99432"
        strokeWidth={1.1}
        strokeLinejoin="round"
      />
      <circle cx="35.6" cy="32" r="1.2" fill="#ffffff" />
      {/* Floating twinkling stars around blossom */}
      <SparkleStar x={9} y={13} r={4.2} />
      <SparkleStar x={55} y={13} r={3.6} delay="0.45s" />
      <SparkleStar x={55} y={53} r={3.2} delay="0.9s" />
      <SparkleStar x={10} y={53} r={2.8} delay="1.25s" />
    </CropSvgShell>
  );
};

export const LUNA_BLOSSOM_ART: CropArtSet = {
  Seed: LunaBlossomSeed,
  Sprout: LunaBlossomSprout,
  Growing: LunaBlossomGrowing,
  Mature: LunaBlossomMature,
};
