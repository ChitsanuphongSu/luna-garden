import React, { useId } from 'react';
import {
  ArtProps,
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
 * 11. RAINBOW CARROT — แครอทสายรุ้ง
 * ========================================================================= */

const RainbowCarrotSeed: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    <ellipse cx="25" cy="48.5" rx="3.3" ry="1.4" transform="rotate(-18 25 48.5)" fill="#f7a8b8" {...THIN_STROKE_PROPS} />
    <ellipse cx="32.5" cy="46.5" rx="3.5" ry="1.4" transform="rotate(12 32.5 46.5)" fill="#ffe599" {...THIN_STROKE_PROPS} />
    <ellipse cx="39.5" cy="49" rx="3.2" ry="1.3" transform="rotate(-10 39.5 49)" fill="#a8d8f0" {...THIN_STROKE_PROPS} />
    <SparkleStar x={33} y={38} r={2.2} />
  </CropSvgShell>
);

const RainbowCarrotSprout: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    <path d="M32 49 Q29 38 22 30" fill="none" stroke="#5ea89b" strokeWidth={2} strokeLinecap="round" />
    <path d="M32 49 Q35 38 42 30" fill="none" stroke="#4f998d" strokeWidth={2} strokeLinecap="round" />
    <path d="M32 49 Q32 36 32 25" fill="none" stroke="#6db9ab" strokeWidth={2} strokeLinecap="round" />
    <ellipse cx="22" cy="30" rx="3.5" ry="1.8" transform="rotate(-35 22 30)" fill="#7ec9bc" {...THIN_STROKE_PROPS} />
    <ellipse cx="42" cy="30" rx="3.5" ry="1.8" transform="rotate(35 42 30)" fill="#6cb9ab" {...THIN_STROKE_PROPS} />
    <ellipse cx="32" cy="25" rx="2.3" ry="4" fill="#92dad0" {...THIN_STROKE_PROPS} />
    <SparkleStar x={43} y={22} r={2.3} />
  </CropSvgShell>
);

const RainbowCarrotGrowing: React.FC<ArtProps> = ({ size, className, label }) => {
  const id = useId();
  return (
    <CropSvgShell size={size} className={className} label={label}>
      <defs>
        <linearGradient id={`${id}-rb`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f9a3b5" />
          <stop offset="50%" stopColor="#ffe58f" />
          <stop offset="100%" stopColor="#9ce0d2" />
        </linearGradient>
      </defs>
      <GrowingSparkle />
      {/* Teal-green feathery fronds */}
      <path d="M32 38 C25 30, 14 26, 15 19 C17 15, 26 22, 31 35 Z" fill="#70bdb1" {...STROKE_PROPS} />
      <path d="M32 38 C39 30, 50 26, 49 19 C47 15, 38 22, 33 35 Z" fill="#5da99d" {...STROKE_PROPS} />
      <path d="M32 37 C24 24, 20 12, 25 10 C29 9, 31 21, 32 34 Z" fill="#88d1c5" {...STROKE_PROPS} />
      <path d="M32 37 C40 24, 44 12, 39 10 C35 9, 33 21, 32 34 Z" fill="#75c2b5" {...STROKE_PROPS} />
      <path d="M32 36 C29 23, 29 9, 32 7 C35 9, 35 23, 32 36 Z" fill="#9be0d5" {...STROKE_PROPS} />
      {/* Peeking striped rainbow crown */}
      <path d="M23 50 C23 41, 26 36, 32 36 C38 36, 41 41, 41 50 Z" fill={`url(#${id}-rb)`} {...STROKE_PROPS} />
      <SoilMound y={51} rx={19} ry={6.2} />
    </CropSvgShell>
  );
};

const RainbowCarrotMature: React.FC<ArtProps> = ({ size, silhouette, className, label }) => {
  const id = useId();
  const f1 = 'M32 24 C25 18, 13 18, 14 12 C16 8, 25 13, 31 22 Z';
  const f2 = 'M32 24 C39 18, 51 18, 50 12 C48 8, 39 13, 33 22 Z';
  const f3 = 'M32 23 C24 14, 20 6, 25 5 C29 5, 31 14, 32 22 Z';
  const f4 = 'M32 23 C40 14, 44 6, 39 5 C35 5, 33 14, 32 22 Z';
  const f5 = 'M32 23 C29 14, 29 4, 32 3 C35 4, 35 14, 32 23 Z';
  const body = 'M21 25 C21 21, 26 20, 32 20 C38 20, 43 21, 43 25 C43 34, 37 52, 32 59 C27 52, 21 34, 21 25 Z';

  if (silhouette) {
    return (
      <CropSvgShell size={size} className={className} label={label}>
        <path d={f1} {...SILHOUETTE_PROPS} />
        <path d={f2} {...SILHOUETTE_PROPS} />
        <path d={f3} {...SILHOUETTE_PROPS} />
        <path d={f4} {...SILHOUETTE_PROPS} />
        <path d={f5} {...SILHOUETTE_PROPS} />
        <path d={body} {...SILHOUETTE_PROPS} />
      </CropSvgShell>
    );
  }

  return (
    <CropSvgShell size={size} className={className} label={label}>
      <defs>
        <clipPath id={`${id}-clip`}>
          <path d={body} />
        </clipPath>
      </defs>
      <HybridAura tint="#ffeaf2" ringColor="#f0bfd2" />
      {/* Faint pastel rainbow arc behind */}
      <g opacity="0.52" fill="none" strokeLinecap="round">
        <path d="M10 38 A22 22 0 0 1 54 38" stroke="#f9a7b8" strokeWidth={2.4} />
        <path d="M12.6 38 A19.4 19.4 0 0 1 51.4 38" stroke="#ffe194" strokeWidth={2.4} />
        <path d="M15.2 38 A16.8 16.8 0 0 1 48.8 38" stroke="#a6e0cf" strokeWidth={2.4} />
        <path d="M17.8 38 A14.2 14.2 0 0 1 46.2 38" stroke="#b9c6f5" strokeWidth={2.4} />
      </g>
      {/* Teal-green feathery leaves */}
      <path d={f1} fill="#6ebcb0" {...STROKE_PROPS} />
      <path d={f2} fill="#5ca99d" {...STROKE_PROPS} />
      <path d={f3} fill="#86d1c5" {...STROKE_PROPS} />
      <path d={f4} fill="#74c2b5" {...STROKE_PROPS} />
      <path d={f5} fill="#9ce0d5" {...STROKE_PROPS} />
      {/* 5-color pastel spectrum bands inside carrot */}
      <g clipPath={`url(#${id}-clip)`}>
        <rect x="19" y="19" width="26" height="9" fill="#fba2b5" />
        <rect x="19" y="28" width="26" height="7.5" fill="#ffc58f" />
        <rect x="19" y="35.5" width="26" height="7.5" fill="#ffe999" />
        <rect x="19" y="43" width="26" height="7.5" fill="#9ee0cf" />
        <rect x="19" y="50.5" width="26" height="10" fill="#c3b4f0" />
      </g>
      <path d={body} fill="none" {...STROKE_PROPS} />
      <ellipse cx="26.5" cy="28" rx="2.1" ry="5" transform="rotate(-12 26.5 28)" fill="#ffffff" opacity="0.52" />
    </CropSvgShell>
  );
};

export const RAINBOW_CARROT_ART: CropArtSet = {
  Seed: RainbowCarrotSeed,
  Sprout: RainbowCarrotSprout,
  Growing: RainbowCarrotGrowing,
  Mature: RainbowCarrotMature,
};

/* =========================================================================
 * 12. CRYSTAL RADISH — หัวไชเท้าคริสตัล
 * ========================================================================= */

const CrystalRadishSeed: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound frosty />
    <polygon points="26,46 28.5,48.5 26,51 23.5,48.5" fill="#bce8fc" {...THIN_STROKE_PROPS} />
    <polygon points="32.5,43.5 35.5,46.5 32.5,49.5 29.5,46.5" fill="#e1f6ff" {...THIN_STROKE_PROPS} />
    <polygon points="39,46.5 41.5,49 39,51.2 36.5,49" fill="#9bd8f6" {...THIN_STROKE_PROPS} />
    <SparkleStar x={33} y={37} r={2.2} fill="#e8f9ff" stroke="#85bce0" />
  </CropSvgShell>
);

const CrystalRadishSprout: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound frosty />
    <path d="M32 49 V35" fill="none" stroke="#82c4d9" strokeWidth={2.2} strokeLinecap="round" />
    {/* Faceted diamond-shaped crystal sprout leaves */}
    <polygon points="32,37 22,35 19,29 28,31" fill="#a8e2ef" {...STROKE_PROPS} />
    <polygon points="32,37 42,35 45,29 36,31" fill="#8dd2e6" {...STROKE_PROPS} />
    <polygon points="32,35 28,28 32,22 36,28" fill="#d4f4fc" {...STROKE_PROPS} />
  </CropSvgShell>
);

const CrystalRadishGrowing: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <GrowingSparkle color="#e9faff" stroke="#7eb8dc" />
    {/* Crystalline pointed leaves */}
    <polygon points="32,34 18,27 16,16 26,20" fill="#9cdbe8" {...STROKE_PROPS} />
    <polygon points="32,34 46,27 48,16 38,20" fill="#82cadc" {...STROKE_PROPS} />
    <polygon points="32,33 27,20 32,9 37,20" fill="#c7f0f9" {...STROKE_PROPS} />
    {/* Peeking faceted gemstone crown */}
    <polygon points="20,50 23,36 32,31 41,36 44,50" fill="#d5f2ff" {...STROKE_PROPS} />
    <polygon points="32,31 28,42 36,42" fill="#ffffff" opacity="0.65" />
    <SoilMound y={51} rx={19} ry={6.2} frosty />
  </CropSvgShell>
);

const CrystalRadishMature: React.FC<ArtProps> = ({ size, silhouette, className, label }) => {
  const id = useId();
  const leafL = 'M31 24 L17 20 L14 10 L25 14 Z';
  const leafR = 'M33 24 L47 20 L50 10 L39 14 Z';
  const leafC = 'M32 23 L26 12 L32 4 L38 12 Z';
  // Distinct polygonal faceted gemstone/diamond-cut silhouette
  const gem = 'M22 23 L42 23 L50 35 L32 58 L14 35 Z';

  if (silhouette) {
    return (
      <CropSvgShell size={size} className={className} label={label}>
        <path d={leafL} {...SILHOUETTE_PROPS} />
        <path d={leafR} {...SILHOUETTE_PROPS} />
        <path d={leafC} {...SILHOUETTE_PROPS} />
        <path d={gem} {...SILHOUETTE_PROPS} />
      </CropSvgShell>
    );
  }

  return (
    <CropSvgShell size={size} className={className} label={label}>
      <defs>
        <linearGradient id={`${id}-gem`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#effbff" />
          <stop offset="48%" stopColor="#bfe9fc" />
          <stop offset="100%" stopColor="#89c9ee" />
        </linearGradient>
      </defs>
      <HybridAura tint="#d6f4ff" ringColor="#8cc8e8" starColor="#ffffff" starStroke="#7cb6dc" />
      {/* Pointed crystalline leaves */}
      <path d={leafL} fill="#9de0ea" {...STROKE_PROPS} />
      <path d={leafR} fill="#84cedc" {...STROKE_PROPS} />
      <path d={leafC} fill="#cbf3fa" {...STROKE_PROPS} />
      {/* Diamond-cut crystal root */}
      <path d={gem} fill={`url(#${id}-gem)`} {...STROKE_PROPS} />
      {/* Facet planes & bright reflections */}
      <polygon points="22,23 42,23 39,35 25,35" fill="#ffffff" opacity="0.5" />
      <polygon points="25,35 39,35 32,58" fill="#a2daf7" opacity="0.45" />
      <polygon points="14,35 25,35 32,58" fill="#ffffff" opacity="0.32" />
      <polygon points="39,35 50,35 32,58" fill="#70b3de" opacity="0.35" />
      <g stroke="#8A6A55" strokeWidth={1.1} opacity="0.65" fill="none">
        <path d="M14 35 H50" />
        <path d="M22 23 L25 35 L32 58" />
        <path d="M42 23 L39 35 L32 58" />
      </g>
      <SparkleStar x={24} y={29} r={3.6} fill="#ffffff" stroke="#7cb6dc" />
    </CropSvgShell>
  );
};

export const CRYSTAL_RADISH_ART: CropArtSet = {
  Seed: CrystalRadishSeed,
  Sprout: CrystalRadishSprout,
  Growing: CrystalRadishGrowing,
  Mature: CrystalRadishMature,
};

/* =========================================================================
 * 13. HEART TOMATO — มะเขือเทศหัวใจชมพู
 * ========================================================================= */

const HeartTomatoSeed: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    <path d="M26 49.5 C24 47.5, 24.5 45.5, 26 46.8 C27.5 45.5, 28 47.5, 26 49.5 Z" fill="#f7a6bb" {...THIN_STROKE_PROPS} />
    <path d="M33 48 C30.5 45.8, 31 43.5, 33 45 C35 43.5, 35.5 45.8, 33 48 Z" fill="#ffbfd0" {...THIN_STROKE_PROPS} />
    <path d="M39 49.8 C37 47.8, 37.5 46, 39 47.2 C40.5 46, 41 47.8, 39 49.8 Z" fill="#f292ac" {...THIN_STROKE_PROPS} />
    <SparkleStar x={33} y={37} r={2.2} fill="#ffe8f0" stroke="#e48ea6" />
  </CropSvgShell>
);

const HeartTomatoSprout: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    <path d="M32 49 V34" fill="none" stroke="#6aa960" strokeWidth={2.2} strokeLinecap="round" />
    {/* Heart-shaped twin sprout leaves */}
    <path d="M32 36 C26 29, 17 29, 19 36 C21 41, 29 39, 32 36 Z" fill="#89c979" {...STROKE_PROPS} />
    <path d="M32 36 C38 29, 47 29, 45 36 C43 41, 35 39, 32 36 Z" fill="#77b867" {...STROKE_PROPS} />
    {/* Tiny pink heart bud */}
    <path d="M32 31 C29.5 28.5, 30 25.5, 32 27.5 C34 25.5, 34.5 28.5, 32 31 Z" fill="#f9a4bc" {...THIN_STROKE_PROPS} />
  </CropSvgShell>
);

const HeartTomatoGrowing: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <GrowingSparkle color="#ffe8f0" stroke="#de84a0" />
    <path d="M31 49 C29 36, 31 22, 37 16 C41 13, 45 16, 42 19" fill="none" stroke="#68a75d" strokeWidth={2.2} strokeLinecap="round" />
    <path d="M30 34 C22 29, 15 30, 16 36 C20 40, 26 39, 30 35 Z" fill="#88c778" {...STROKE_PROPS} />
    {/* Small blush-pink heart tomato */}
    <path
      d="M37 47 C30 43, 28 36, 32 33 C34.5 31.5, 36.2 33, 37 34.8 C37.8 33, 39.5 31.5, 42 33 C46 36, 44 43, 37 47 Z"
      fill="#f8a9be"
      {...STROKE_PROPS}
    />
    <SoilMound y={52} rx={19} ry={5.8} />
  </CropSvgShell>
);

const HeartTomatoMature: React.FC<ArtProps> = ({ size, silhouette, className, label }) => {
  const id = useId();
  // Unmistakable plump heart silhouette
  const heart =
    'M32 56 C18 48, 10 38, 12 28 C14 20, 23 18, 29 23 C30.8 24.5, 31.5 26, 32 27 C32.5 26, 33.2 24.5, 35 23 C41 18, 50 20, 52 28 C54 38, 46 48, 32 56 Z';
  const calyxL = 'M32 24 C27 18, 20 17, 21 22 C22 25, 28 26, 32 25 Z';
  const calyxR = 'M32 24 C37 18, 44 17, 43 22 C42 25, 36 26, 32 25 Z';
  const stem = 'M32 24 C32 16, 35 11, 39 11';

  if (silhouette) {
    return (
      <CropSvgShell size={size} className={className} label={label}>
        <path d={stem} fill="none" stroke={SILHOUETTE_PROPS.stroke} strokeWidth={2.6} strokeLinecap="round" />
        <path d={heart} {...SILHOUETTE_PROPS} />
        <path d={calyxL} {...SILHOUETTE_PROPS} />
        <path d={calyxR} {...SILHOUETTE_PROPS} />
      </CropSvgShell>
    );
  }

  return (
    <CropSvgShell size={size} className={className} label={label}>
      <defs>
        <linearGradient id={`${id}-heart`} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#ff9db5" />
          <stop offset="55%" stopColor="#f26b8b" />
          <stop offset="100%" stopColor="#d94e6f" />
        </linearGradient>
      </defs>
      <HybridAura tint="#ffd9e6" ringColor="#f2a2bc" starColor="#fff0f6" starStroke="#de7d9e" />
      <path d={stem} fill="none" stroke="#74b565" strokeWidth={2.3} strokeLinecap="round" />
      {/* Glossy pink-red heart fruit */}
      <path d={heart} fill={`url(#${id}-heart)`} {...STROKE_PROPS} />
      <path d="M49 30 C49 40, 41 48, 32 54 C39 50, 47 41, 48 31 Z" fill="#c43b5c" opacity="0.2" />
      {/* Tiny heart-shaped white highlight */}
      <path
        d="M21 34.5 C18.5 32.5, 18.2 29.5, 20.2 29.2 C21.2 29, 21.8 29.8, 22 30.6 C22.5 29.8, 23.4 29.3, 24.3 29.8 C25.7 30.7, 24.4 33.4, 21 34.5 Z"
        fill="#ffffff"
        opacity="0.62"
      />
      {/* Heart-shaped calyx leaves */}
      <path d={calyxL} fill="#88c978" {...STROKE_PROPS} />
      <path d={calyxR} fill="#76b867" {...STROKE_PROPS} />
    </CropSvgShell>
  );
};

export const HEART_TOMATO_ART: CropArtSet = {
  Seed: HeartTomatoSeed,
  Sprout: HeartTomatoSprout,
  Growing: HeartTomatoGrowing,
  Mature: HeartTomatoMature,
};

/* =========================================================================
 * 14. STARLIGHT CABBAGE — กะหล่ำปลีดวงดาว
 * ========================================================================= */

const StarlightCabbageSeed: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    <circle cx="25.5" cy="48.5" r="2.3" fill="#8274be" {...THIN_STROKE_PROPS} />
    <circle cx="32" cy="46.5" r="2.6" fill="#9a8bd4" {...THIN_STROKE_PROPS} />
    <circle cx="38.5" cy="48.8" r="2.2" fill="#6f61ab" {...THIN_STROKE_PROPS} />
    <SparkleStar x={32} y={37} r={2.3} />
  </CropSvgShell>
);

const StarlightCabbageSprout: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    <path d="M32 49 C23 48, 17 41, 20 34 C23 29, 30 33, 32 43 Z" fill="#897bc4" {...STROKE_PROPS} />
    <path d="M32 49 C41 48, 47 41, 44 34 C41 29, 34 33, 32 43 Z" fill="#7365b0" {...STROKE_PROPS} />
    <path d="M32 47 C27 40, 28 32, 32 30 C36 32, 37 40, 32 47 Z" fill="#b4a6e8" {...STROKE_PROPS} />
    <circle cx="32" cy="36" r="1.4" fill="#fff2a8" />
  </CropSvgShell>
);

const StarlightCabbageGrowing: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <GrowingSparkle />
    <path d="M32 51 C16 50, 10 38, 15 28 C19 22, 27 28, 32 38 Z" fill="#796bb5" {...STROKE_PROPS} />
    <path d="M32 51 C48 50, 54 38, 49 28 C45 22, 37 28, 32 38 Z" fill="#6658a3" {...STROKE_PROPS} />
    <circle cx="32" cy="39" r="11.5" fill="#9f91db" {...STROKE_PROPS} />
    {/* Tiny 5-point star glint inside */}
    <path d="M32 33 L33.4 36.8 L37.3 37 L34.2 39.2 L35.2 43 L32 40.8 L28.8 43 L29.8 39.2 L26.7 37 L30.6 36.8 Z" fill="#fff3b0" opacity="0.85" />
    <SoilMound y={52} rx={19} ry={5.8} />
  </CropSvgShell>
);

const StarlightCabbageMature: React.FC<ArtProps> = ({ size, silhouette, className, label }) => {
  const id = useId();
  const outerL = 'M31 53 C14 53, 7 40, 11 26 C14 18, 22 17, 29 26 C24 36, 25 46, 31 53 Z';
  const outerR = 'M33 53 C50 53, 57 40, 53 26 C50 18, 42 17, 35 26 C40 36, 39 46, 33 53 Z';
  const outerB = 'M17 48 C22 57, 42 57, 47 48 C42 42, 22 42, 17 48 Z';
  const head = 'M16 34 C16 21, 23 13, 32 13 C41 13, 48 21, 48 34 C48 45, 41 52, 32 52 C23 52, 16 45, 16 34 Z';

  if (silhouette) {
    return (
      <CropSvgShell size={size} className={className} label={label}>
        <path d={outerL} {...SILHOUETTE_PROPS} />
        <path d={outerR} {...SILHOUETTE_PROPS} />
        <path d={outerB} {...SILHOUETTE_PROPS} />
        <path d={head} {...SILHOUETTE_PROPS} />
      </CropSvgShell>
    );
  }

  return (
    <CropSvgShell size={size} className={className} label={label}>
      <defs>
        <linearGradient id={`${id}-night`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#aea0e8" />
          <stop offset="52%" stopColor="#8171c2" />
          <stop offset="100%" stopColor="#5e509b" />
        </linearGradient>
      </defs>
      <HybridAura tint="#e2dbff" ringColor="#a89be0" />
      <path d={outerL} fill="#7162ad" {...STROKE_PROPS} />
      <path d={outerR} fill="#60529b" {...STROKE_PROPS} />
      <path d={outerB} fill="#6759a3" {...STROKE_PROPS} />
      <path d={head} fill={`url(#${id}-night)`} {...STROKE_PROPS} />
      {/* 5-pointed star leaf vein emblem on the cabbage head */}
      <path
        d="M32 19 L34.8 27.6 L43.8 27.8 L36.6 33.1 L39.2 41.8 L32 36.6 L24.8 41.8 L27.4 33.1 L20.2 27.8 L29.2 27.6 Z"
        fill="#fff3b5"
        opacity="0.32"
        stroke="#fff3b5"
        strokeWidth={1.3}
        strokeLinejoin="round"
      />
      {/* Twinkling star dots on outer petals */}
      <circle cx="15" cy="31" r="1.4" fill="#fff5be" className="animate-sparkle" />
      <circle cx="49" cy="30" r="1.4" fill="#fff5be" className="animate-sparkle" style={{ animationDelay: '0.5s' }} />
      <circle cx="24" cy="46" r="1.2" fill="#fff5be" opacity="0.9" />
      <circle cx="40" cy="46" r="1.2" fill="#fff5be" opacity="0.9" />
      <circle cx="32" cy="31.5" r="2" fill="#fff6c4" />
    </CropSvgShell>
  );
};

export const STARLIGHT_CABBAGE_ART: CropArtSet = {
  Seed: StarlightCabbageSeed,
  Sprout: StarlightCabbageSprout,
  Growing: StarlightCabbageGrowing,
  Mature: StarlightCabbageMature,
};

/* =========================================================================
 * 15. MOON PUMPKIN — ฟักทองแสงจันทร์
 * ========================================================================= */

const MoonPumpkinSeed: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    <ellipse cx="26.5" cy="48.5" rx="4.3" ry="2.2" transform="rotate(-18 26.5 48.5)" fill="#fff7d4" {...THIN_STROKE_PROPS} />
    <ellipse cx="36.5" cy="47.5" rx="4.3" ry="2.2" transform="rotate(14 36.5 47.5)" fill="#f9eab0" {...THIN_STROKE_PROPS} />
    <SparkleStar x={32} y={37} r={2.3} />
  </CropSvgShell>
);

const MoonPumpkinSprout: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    <path d="M32 49 V35" fill="none" stroke="#85a694" strokeWidth={2.5} strokeLinecap="round" />
    <ellipse cx="23.5" cy="34" rx="8" ry="5.2" transform="rotate(-18 23.5 34)" fill="#a8cbb8" {...STROKE_PROPS} />
    <ellipse cx="40.5" cy="34" rx="8" ry="5.2" transform="rotate(18 40.5 34)" fill="#94baa5" {...STROKE_PROPS} />
    <path d="M32 34 C34 26, 40 24, 41 27 C42 29, 39 30, 38 28" fill="none" stroke="#e4c36e" strokeWidth={1.6} strokeLinecap="round" />
  </CropSvgShell>
);

const MoonPumpkinGrowing: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <GrowingSparkle />
    <path d="M22 45 C11 42, 9 30, 16 24 C22 20, 29 25, 30 35 Z" fill="#9bc2ae" {...STROKE_PROPS} />
    <path d="M35 34 C39 24, 48 23, 49 28 C50 32, 45 34, 44 31" fill="none" stroke="#e2be67" strokeWidth={1.8} strokeLinecap="round" />
    <ellipse cx="35" cy="44" rx="12" ry="8.5" fill="#f9ebc0" {...STROKE_PROPS} />
    <ellipse cx="35" cy="44" rx="6.5" ry="8.5" fill="#fff6d6" {...THIN_STROKE_PROPS} />
    {/* Mini moon mark */}
    <path d="M36.5 41.5 A3.2 3.2 0 1 0 36.5 46.8 A2.4 2.4 0 1 1 36.5 41.5 Z" fill="#e5b84b" />
    <SoilMound y={52.5} rx={19} ry={5.5} />
  </CropSvgShell>
);

const MoonPumpkinMature: React.FC<ArtProps> = ({ size, silhouette, className, label }) => {
  const id = useId();
  const bodyOuter = 'M9 39 C9 26, 19 21, 32 21 C45 21, 55 26, 55 39 C55 51, 45 55, 32 55 C19 55, 9 51, 9 39 Z';
  const leaf = 'M25 25 C16 25, 9 19, 13 12 C16 8, 24 11, 27 19 Z';
  const stem = 'M29 23 C28 15, 31 9, 36 9 C39 9, 39 13, 36 14 C34 15, 34 19, 35 23 Z';
  const tendril = 'M36 17 C43 13, 51 15, 51 20 C51 24, 46 25, 45 22 C44 20, 46 19, 48 20';

  if (silhouette) {
    return (
      <CropSvgShell size={size} className={className} label={label}>
        <path d={leaf} {...SILHOUETTE_PROPS} />
        <path d={stem} {...SILHOUETTE_PROPS} />
        <path d={tendril} fill="none" stroke={SILHOUETTE_PROPS.stroke} strokeWidth={2.4} strokeLinecap="round" />
        <path d={bodyOuter} {...SILHOUETTE_PROPS} />
      </CropSvgShell>
    );
  }

  return (
    <CropSvgShell size={size} className={className} label={label}>
      <defs>
        <linearGradient id={`${id}-moon`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#fffbe4" />
          <stop offset="55%" stopColor="#fae9b4" />
          <stop offset="100%" stopColor="#e5c879" />
        </linearGradient>
      </defs>
      {/* Soft lunar halo */}
      <circle cx="32" cy="36" r="27" fill="#fff5c4" opacity="0.34" />
      <HybridAura tint="#fff6c7" ringColor="#e8c768" />
      <path d={leaf} fill="#9bc2ae" {...STROKE_PROPS} />
      <path d={tendril} fill="none" stroke="#dfb95b" strokeWidth={2} strokeLinecap="round" />
      <path d={stem} fill="#c8b37b" {...STROKE_PROPS} />
      {/* Creamy pale-gold ribbed pumpkin */}
      <ellipse cx="20" cy="39" rx="11" ry="15.5" fill="#f3dfa3" {...STROKE_PROPS} />
      <ellipse cx="44" cy="39" rx="11" ry="15.5" fill="#f3dfa3" {...STROKE_PROPS} />
      <ellipse cx="25.5" cy="39.5" rx="10" ry="16" fill={`url(#${id}-moon)`} {...STROKE_PROPS} />
      <ellipse cx="38.5" cy="39.5" rx="10" ry="16" fill={`url(#${id}-moon)`} {...STROKE_PROPS} />
      <ellipse cx="32" cy="39.5" rx="9" ry="16.5" fill={`url(#${id}-moon)`} {...STROKE_PROPS} />
      {/* Glowing golden crescent moon mark */}
      <path
        d="M35.5 32.5 A7 7 0 1 0 35.5 46 A5.3 5.3 0 1 1 35.5 32.5 Z"
        fill="#f2c44c"
        stroke="#c89432"
        strokeWidth={1.1}
        strokeLinejoin="round"
      />
      <circle cx="35.8" cy="39.2" r="1.3" fill="#fff8d6" />
    </CropSvgShell>
  );
};

export const MOON_PUMPKIN_ART: CropArtSet = {
  Seed: MoonPumpkinSeed,
  Sprout: MoonPumpkinSprout,
  Growing: MoonPumpkinGrowing,
  Mature: MoonPumpkinMature,
};

/* =========================================================================
 * 16. CLOUD BERRY — สตรอว์เบอร์รีเมฆนุ่ม
 * ========================================================================= */

const CloudBerrySeed: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    <ellipse cx="25.5" cy="48.5" rx="2.1" ry="1.5" fill="#b4def7" {...THIN_STROKE_PROPS} />
    <ellipse cx="32" cy="46.5" rx="2.3" ry="1.6" fill="#ffd2e0" {...THIN_STROKE_PROPS} />
    <ellipse cx="38.5" cy="49" rx="2.1" ry="1.5" fill="#b4def7" {...THIN_STROKE_PROPS} />
    <SparkleStar x={33} y={37} r={2.2} fill="#eef8ff" stroke="#8ebde0" />
  </CropSvgShell>
);

const CloudBerrySprout: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    <path d="M32 49 V37" fill="none" stroke="#9ec5d8" strokeWidth={2.2} strokeLinecap="round" />
    {/* Fluffy mini cloud puff on sprout */}
    <path
      d="M23 37 C20 37, 19 32, 23 31 C24 27, 29 25, 32 28 C35 25, 40 27, 41 31 C45 32, 44 37, 41 37 Z"
      fill="#ffffff"
      {...STROKE_PROPS}
    />
  </CropSvgShell>
);

const CloudBerryGrowing: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <GrowingSparkle color="#eef9ff" stroke="#8ebde0" />
    {/* Fluffy cloud canopy */}
    <path
      d="M17 34 C12 34, 11 27, 16 25 C17 19, 25 17, 30 21 C34 16, 44 18, 45 25 C50 26, 49 34, 44 34 Z"
      fill="#ffffff"
      {...STROKE_PROPS}
    />
    {/* Pale-pink budding cloud berry peeking underneath */}
    <path d="M24 34 C24 31, 40 31, 40 34 C40 42, 35 49, 32 50 C29 49, 24 42, 24 34 Z" fill="#ffd2e2" {...STROKE_PROPS} />
    <circle cx="29" cy="40" r="1.2" fill="#9cd3f5" />
    <circle cx="35" cy="41" r="1.2" fill="#9cd3f5" />
    <SoilMound y={52} rx={19} ry={5.8} />
  </CropSvgShell>
);

const CloudBerryMature: React.FC<ArtProps> = ({ size, silhouette, className, label }) => {
  const id = useId();
  const berry = 'M17 29 C17 21, 24 19, 32 20 C40 19, 47 21, 47 29 C47 42, 38 56, 32 57.5 C26 56, 17 42, 17 29 Z';
  // Fluffy white cloud replacing leaves!
  const cloud =
    'M16 26 C11 26, 10 19, 15 17 C16 11, 23 9, 28 13 C32 8, 41 9, 44 15 C50 15, 52 22, 47 26 C44 28, 39 27, 36 25 C33 28, 28 28, 25 25 C22 27, 18 27, 16 26 Z';

  if (silhouette) {
    return (
      <CropSvgShell size={size} className={className} label={label}>
        <path d={berry} {...SILHOUETTE_PROPS} />
        <path d={cloud} {...SILHOUETTE_PROPS} />
      </CropSvgShell>
    );
  }

  return (
    <CropSvgShell size={size} className={className} label={label}>
      <defs>
        <linearGradient id={`${id}-cberry`} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#ffe1eb" />
          <stop offset="55%" stopColor="#fcb8cf" />
          <stop offset="100%" stopColor="#f095b4" />
        </linearGradient>
      </defs>
      <HybridAura tint="#e6f5ff" ringColor="#a8d4f0" starColor="#ffffff" starStroke="#8abce0" />
      {/* Pale-pink strawberry body */}
      <path d={berry} fill={`url(#${id}-cberry)`} {...STROKE_PROPS} />
      {/* Pastel-blue seeds */}
      <ellipse cx="25" cy="34" rx="1.2" ry="1.8" fill="#8ecbf2" />
      <ellipse cx="32" cy="36" rx="1.2" ry="1.8" fill="#8ecbf2" />
      <ellipse cx="39" cy="34" rx="1.2" ry="1.8" fill="#8ecbf2" />
      <ellipse cx="27.5" cy="44" rx="1.2" ry="1.8" fill="#8ecbf2" />
      <ellipse cx="36" cy="44" rx="1.2" ry="1.8" fill="#8ecbf2" />
      <ellipse cx="32" cy="51" rx="1.2" ry="1.8" fill="#8ecbf2" />
      <ellipse cx="23.5" cy="30" rx="2.6" ry="1.5" transform="rotate(-30 23.5 30)" fill="#ffffff" opacity="0.58" />
      {/* Fluffy white cloud top instead of leaves */}
      <path d={cloud} fill="#ffffff" {...STROKE_PROPS} />
      <path d="M19 22 C23 24, 28 23, 31 22 C35 24, 41 24, 45 22" fill="none" stroke="#d8ecfa" strokeWidth={2} strokeLinecap="round" opacity="0.7" />
    </CropSvgShell>
  );
};

export const CLOUD_BERRY_ART: CropArtSet = {
  Seed: CloudBerrySeed,
  Sprout: CloudBerrySprout,
  Growing: CloudBerryGrowing,
  Mature: CloudBerryMature,
};
