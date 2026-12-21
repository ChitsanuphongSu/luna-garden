import React, { useId } from 'react';
import {
  ArtProps,
  CropArtSet,
  CropSvgShell,
  CuteFace,
  SILHOUETTE_PROPS,
  SoilMound,
  STROKE_PROPS,
  THIN_STROKE_PROPS,
} from './shared';

/* =========================================================================
 * 6. CORN — ข้าวโพดแสงแดด
 * ========================================================================= */

const CornSeed: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    <path d="M25 49 C24 45, 29 44, 30 48 C30 50, 26 50.5, 25 49 Z" fill="#f9d872" {...THIN_STROKE_PROPS} />
    <path d="M33 48 C33 44, 38 44, 39 48 C38.5 50.5, 34 50.5, 33 48 Z" fill="#f2c453" {...THIN_STROKE_PROPS} />
    <circle cx="27" cy="46.6" r="0.8" fill="#ffffff" opacity="0.6" />
  </CropSvgShell>
);

const CornSprout: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    {/* Tall slender arching grass-like corn blades */}
    <path d="M32 49 C30 37, 24 27, 17 24 C23 23, 30 30, 32 43 Z" fill="#9bd684" {...STROKE_PROPS} />
    <path d="M32 49 C34 36, 39 24, 47 21 C41 21, 35 28, 32 43 Z" fill="#82c370" {...STROKE_PROPS} />
    <path d="M32 48 C31 35, 31 20, 32 14 C34 20, 34 35, 32 48 Z" fill="#aee396" {...STROKE_PROPS} />
  </CropSvgShell>
);

const CornGrowing: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    {/* Long curved corn leaves */}
    <path d="M31 48 C20 42, 11 32, 11 22 C16 26, 24 34, 31 44 Z" fill="#86c675" {...STROKE_PROPS} />
    <path d="M33 48 C44 42, 53 32, 53 22 C48 26, 40 34, 33 44 Z" fill="#73b464" {...STROKE_PROPS} />
    {/* Wrapped young green cob sheath + peeking silk */}
    <path d="M30 16 C28 11, 31 8, 32 12 C33 8, 36 11, 34 16" fill="none" stroke="#e4b770" strokeWidth={1.6} strokeLinecap="round" />
    <path d="M25 49 C24 35, 27 20, 32 15 C37 20, 40 35, 39 49 Z" fill="#a2dc8c" {...STROKE_PROPS} />
    <path d="M28 46 C28 34, 30 22, 32 18 C34 22, 36 34, 36 46 Z" fill="#f7de88" opacity="0.55" />
    <SoilMound y={52} rx={19} ry={5.8} />
  </CropSvgShell>
);

const CornMature: React.FC<ArtProps> = ({ size, silhouette, className, label }) => {
  const id = useId();
  const cob = 'M24 38 C23 24, 26 11, 32 10 C38 11, 41 24, 40 38 C39 49, 36 55, 32 56 C28 55, 25 49, 24 38 Z';
  const huskL = 'M31 56 C20 53, 13 42, 15 28 C20 33, 24 41, 29 50 Z';
  const huskR = 'M33 56 C44 53, 51 42, 49 28 C44 33, 40 41, 35 50 Z';
  const leafL = 'M25 50 C14 44, 7 33, 9 20 C14 27, 19 36, 26 45 Z';
  const leafR = 'M39 50 C50 44, 57 33, 55 20 C50 27, 45 36, 38 45 Z';
  const silk = 'M29 11 C27 6, 30 4, 32 8 C34 4, 37 6, 35 11';

  if (silhouette) {
    return (
      <CropSvgShell size={size} className={className} label={label}>
        <path d={leafL} {...SILHOUETTE_PROPS} />
        <path d={leafR} {...SILHOUETTE_PROPS} />
        <path d={cob} {...SILHOUETTE_PROPS} />
        <path d={huskL} {...SILHOUETTE_PROPS} />
        <path d={huskR} {...SILHOUETTE_PROPS} />
        <path d={silk} fill="none" stroke={SILHOUETTE_PROPS.stroke} strokeWidth={2.2} strokeLinecap="round" />
      </CropSvgShell>
    );
  }

  return (
    <CropSvgShell size={size} className={className} label={label}>
      <defs>
        <linearGradient id={`${id}-cob`} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#ffea94" />
          <stop offset="55%" stopColor="#fbd062" />
          <stop offset="100%" stopColor="#ebb042" />
        </linearGradient>
      </defs>
      {/* Long curved side leaves */}
      <path d={leafL} fill="#80c070" {...STROKE_PROPS} />
      <path d={leafR} fill="#71b161" {...STROKE_PROPS} />
      {/* Light-brown silk tuft */}
      <path d={silk} fill="none" stroke="#c89a64" strokeWidth={1.8} strokeLinecap="round" />
      <path d="M32 10 V5.5" fill="none" stroke="#d8ae78" strokeWidth={1.6} strokeLinecap="round" />
      {/* Slender golden cob */}
      <path d={cob} fill={`url(#${id}-cob)`} {...STROKE_PROPS} />
      {/* Crisp grid of yellow kernels */}
      <g stroke="#d29638" strokeWidth={1.1} strokeLinecap="round" opacity="0.72">
        <path d="M29 13 V46" />
        <path d="M35 13 V46" />
        <path d="M25.5 19 H38.5" />
        <path d="M24.8 25.5 H39.2" />
        <path d="M24.8 32 H39.2" />
        <path d="M25.5 38.5 H38.5" />
      </g>
      <ellipse cx="28" cy="21" rx="1.6" ry="5" fill="#ffffff" opacity="0.45" />
      {/* Peeled-back husks */}
      <path d={huskL} fill="#a3dc8d" {...STROKE_PROPS} />
      <path d={huskR} fill="#90cb7c" {...STROKE_PROPS} />
    </CropSvgShell>
  );
};

export const CORN_ART: CropArtSet = {
  Seed: CornSeed,
  Sprout: CornSprout,
  Growing: CornGrowing,
  Mature: CornMature,
};

/* =========================================================================
 * 7. SWEET POTATO — มันหวานสีม่วง
 * ========================================================================= */

const SweetPotatoSeed: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    <path
      d="M24 49 C24 44, 30 42, 36 44 C41 45.5, 41 49.5, 37 51 C31 52, 24 51, 24 49 Z"
      fill="#aa7ec2"
      {...STROKE_PROPS}
    />
    <ellipse cx="30" cy="46.2" rx="2.4" ry="1.1" fill="#ffffff" opacity="0.35" />
  </CropSvgShell>
);

const SweetPotatoSprout: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    <path d="M32 49 C32 41, 35 35, 39 31" fill="none" stroke="#9b72a8" strokeWidth={2.2} strokeLinecap="round" />
    {/* Heart-shaped baby yam leaf */}
    <path
      d="M36 33 C30 25, 20 27, 21 34 C22 40, 31 42, 36 38 C40 42, 47 39, 46 33 C45 27, 38 27, 36 33 Z"
      fill="#8cc97b"
      {...STROKE_PROPS}
    />
    <path d="M35 34 L31 38" fill="none" stroke="#6aa55b" strokeWidth={1.1} strokeLinecap="round" />
  </CropSvgShell>
);

const SweetPotatoGrowing: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    {/* Trailing vine + 2 heart-shaped leaves */}
    <path d="M32 46 C26 36, 22 25, 29 21 C36 18, 44 25, 42 35" fill="none" stroke="#8e6c9c" strokeWidth={2} strokeLinecap="round" />
    <path d="M23 30 C16 25, 11 29, 14 35 C16 39, 22 40, 25 36 C28 32, 26 27, 23 30 Z" fill="#95d283" {...STROKE_PROPS} />
    <path d="M41 25 C47 20, 53 24, 50 30 C48 34, 42 35, 39 31 C36 27, 38 22, 41 25 Z" fill="#7ec06e" {...STROKE_PROPS} />
    {/* Peeking purple yam shoulder */}
    <path d="M21 50 C21 41, 27 37, 35 39 C41 40.5, 44 45, 43 50 Z" fill="#a275ba" {...STROKE_PROPS} />
    <SoilMound y={52} rx={19} ry={5.8} />
  </CropSvgShell>
);

const SweetPotatoMature: React.FC<ArtProps> = ({ size, silhouette, className, label }) => {
  const id = useId();
  // Diagonal spindle tapered at both ends
  const body =
    'M11 49 C12 41, 21 29, 34 22 C43 17, 51 17, 54 19 C55 24, 50 36, 38 45 C27 53, 16 54, 11 49 Z';
  const heartLeaf =
    'M25 26 C18 22, 12 16, 15 11 C18 7, 24 10, 26 15 C28 10, 34 8, 36 12 C38 17, 32 23, 25 26 Z';
  const vine = 'M25 26 C26 29, 29 30, 31 28';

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
        <linearGradient id={`${id}-skin`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#bc8fd1" />
          <stop offset="55%" stopColor="#9d6db8" />
          <stop offset="100%" stopColor="#81529c" />
        </linearGradient>
        <linearGradient id={`${id}-flesh`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffd98a" />
          <stop offset="100%" stopColor="#f3a65b" />
        </linearGradient>
      </defs>
      {/* Heart-shaped leaf on vine */}
      <path d={vine} fill="none" stroke="#76b766" strokeWidth={2} strokeLinecap="round" />
      <path d={heartLeaf} fill="#8ecd7c" {...STROKE_PROPS} />
      <path d="M25 23 L25 14" fill="none" stroke="#68a65a" strokeWidth={1.1} strokeLinecap="round" />
      {/* Purple spindle body */}
      <path d={body} fill={`url(#${id}-skin)`} {...STROKE_PROPS} />
      {/* Cut/notch revealing warm yellow-orange flesh */}
      <path
        d="M36 22 C43 18, 49 18, 52 21 C53 26, 48 33, 42 36 C37 33, 34 27, 36 22 Z"
        fill={`url(#${id}-flesh)`}
        {...STROKE_PROPS}
      />
      <ellipse cx="44" cy="26.5" rx="3.2" ry="1.8" transform="rotate(-28 44 26.5)" fill="#fff5d4" opacity="0.65" />
      {/* Soft skin dots & highlight */}
      <ellipse cx="25" cy="34" rx="4.5" ry="2" transform="rotate(-34 25 34)" fill="#ffffff" opacity="0.34" />
      <circle cx="24" cy="44" r="1.1" fill="#704489" opacity="0.5" />
      <circle cx="31" cy="40" r="1.2" fill="#704489" opacity="0.45" />
    </CropSvgShell>
  );
};

export const SWEET_POTATO_ART: CropArtSet = {
  Seed: SweetPotatoSeed,
  Sprout: SweetPotatoSprout,
  Growing: SweetPotatoGrowing,
  Mature: SweetPotatoMature,
};

/* =========================================================================
 * 8. PUMPKIN — ฟักทองอบอุ่น
 * ========================================================================= */

const PumpkinSeed: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    <ellipse cx="26.5" cy="48.5" rx="4.3" ry="2.2" transform="rotate(-18 26.5 48.5)" fill="#f9ecc8" {...THIN_STROKE_PROPS} />
    <ellipse cx="36.5" cy="47.5" rx="4.3" ry="2.2" transform="rotate(14 36.5 47.5)" fill="#f3e1b4" {...THIN_STROKE_PROPS} />
    <ellipse cx="26.5" cy="48.5" rx="2.6" ry="1.1" transform="rotate(-18 26.5 48.5)" fill="none" stroke="#d5be8e" strokeWidth={0.9} />
  </CropSvgShell>
);

const PumpkinSprout: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    <path d="M32 49 V35" fill="none" stroke="#6aa85e" strokeWidth={2.6} strokeLinecap="round" />
    {/* Broad round pumpkin cotyledons + mini tendril */}
    <ellipse cx="23.5" cy="34" rx="8" ry="5.2" transform="rotate(-18 23.5 34)" fill="#89c977" {...STROKE_PROPS} />
    <ellipse cx="40.5" cy="34" rx="8" ry="5.2" transform="rotate(18 40.5 34)" fill="#77b867" {...STROKE_PROPS} />
    <path d="M32 34 C34 26, 40 24, 41 27 C42 29, 39 30, 38 28" fill="none" stroke="#6aa85e" strokeWidth={1.6} strokeLinecap="round" />
  </CropSvgShell>
);

const PumpkinGrowing: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    {/* Broad pumpkin leaf + curling tendril */}
    <path d="M22 45 C11 42, 9 30, 16 24 C22 20, 29 25, 30 35 Z" fill="#81c271" {...STROKE_PROPS} />
    <path d="M35 34 C39 24, 48 23, 49 28 C50 32, 45 34, 44 31" fill="none" stroke="#6ca85f" strokeWidth={1.8} strokeLinecap="round" />
    {/* Small pale-sage/apricot ribbed baby pumpkin */}
    <ellipse cx="35" cy="44" rx="12" ry="8.5" fill="#e8c88c" {...STROKE_PROPS} />
    <ellipse cx="35" cy="44" rx="6.5" ry="8.5" fill="#f3d69c" {...THIN_STROKE_PROPS} />
    <path d="M35 35.5 C35 31, 38 29, 40 30" fill="none" stroke="#85a862" strokeWidth={2.4} strokeLinecap="round" />
    <SoilMound y={52.5} rx={19} ry={5.5} />
  </CropSvgShell>
);

const PumpkinMature: React.FC<ArtProps> = ({ size, silhouette, className, label }) => {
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
        <linearGradient id={`${id}-side`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f9b065" />
          <stop offset="100%" stopColor="#e2813d" />
        </linearGradient>
        <linearGradient id={`${id}-center`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#ffc57d" />
          <stop offset="55%" stopColor="#f69f50" />
          <stop offset="100%" stopColor="#df7e3a" />
        </linearGradient>
      </defs>
      {/* Big pumpkin leaf + spiral tendril + sturdy stem */}
      <path d={leaf} fill="#81c271" {...STROKE_PROPS} />
      <path d="M17 15 Q21 18 24 21" fill="none" stroke="#629f54" strokeWidth={1.1} strokeLinecap="round" />
      <path d={tendril} fill="none" stroke="#75b566" strokeWidth={2} strokeLinecap="round" />
      <path d={stem} fill="#89a867" {...STROKE_PROPS} />
      {/* Squat 5-lobed ribbed pumpkin */}
      <ellipse cx="20" cy="39" rx="11" ry="15.5" fill={`url(#${id}-side)`} {...STROKE_PROPS} />
      <ellipse cx="44" cy="39" rx="11" ry="15.5" fill={`url(#${id}-side)`} {...STROKE_PROPS} />
      <ellipse cx="25.5" cy="39.5" rx="10" ry="16" fill={`url(#${id}-center)`} {...STROKE_PROPS} />
      <ellipse cx="38.5" cy="39.5" rx="10" ry="16" fill={`url(#${id}-center)`} {...STROKE_PROPS} />
      <ellipse cx="32" cy="39.5" rx="8.8" ry="16.5" fill={`url(#${id}-center)`} {...STROKE_PROPS} />
      {/* Glossy highlight */}
      <ellipse cx="29" cy="30" rx="2.6" ry="5.2" transform="rotate(-12 29 30)" fill="#ffffff" opacity="0.45" />
    </CropSvgShell>
  );
};

export const PUMPKIN_ART: CropArtSet = {
  Seed: PumpkinSeed,
  Sprout: PumpkinSprout,
  Growing: PumpkinGrowing,
  Mature: PumpkinMature,
};

/* =========================================================================
 * 9. SNOW TURNIP — หัวผักกาดหิมะ
 * ========================================================================= */

const SnowTurnipSeed: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound frosty />
    <circle cx="25.5" cy="48.5" r="2.4" fill="#d9cbf2" {...THIN_STROKE_PROPS} />
    <circle cx="32" cy="46.5" r="2.6" fill="#edf4fc" {...THIN_STROKE_PROPS} />
    <circle cx="38.5" cy="49" r="2.3" fill="#c9b6ea" {...THIN_STROKE_PROPS} />
  </CropSvgShell>
);

const SnowTurnipSprout: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound frosty />
    <path d="M32 49 V36" fill="none" stroke="#85b5b2" strokeWidth={2.2} strokeLinecap="round" />
    <ellipse cx="25" cy="35" rx="6.5" ry="3.8" transform="rotate(-24 25 35)" fill="#a2d4cf" {...STROKE_PROPS} />
    <ellipse cx="39" cy="35" rx="6.5" ry="3.8" transform="rotate(24 39 35)" fill="#8fc4bf" {...STROKE_PROPS} />
    {/* Frost tips */}
    <circle cx="20.5" cy="33" r="1.4" fill="#ffffff" opacity="0.8" />
    <circle cx="43.5" cy="33" r="1.4" fill="#ffffff" opacity="0.8" />
  </CropSvgShell>
);

const SnowTurnipGrowing: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    {/* 2 short frost-dusted leaves */}
    <path d="M31 35 C22 29, 16 21, 21 16 C25 13, 30 21, 32 32 Z" fill="#9bd0cc" {...STROKE_PROPS} />
    <path d="M33 35 C42 29, 48 21, 43 16 C39 13, 34 21, 32 32 Z" fill="#86beb9" {...STROKE_PROPS} />
    {/* Peeking lavender shoulder with snow dusting */}
    <path d="M20 50 C20 38, 25 33, 32 33 C39 33, 44 38, 44 50 Z" fill="#cbb6ec" {...STROKE_PROPS} />
    <path d="M23 36 C26 33, 34 32, 39 35 C37 38, 26 39, 23 36 Z" fill="#ffffff" opacity="0.85" />
    <SoilMound y={51.5} rx={19} ry={6} frosty />
  </CropSvgShell>
);

const SnowTurnipMature: React.FC<ArtProps> = ({ size, silhouette, className, label }) => {
  const id = useId();
  const leafL = 'M31 26 C21 22, 15 14, 19 9 C23 6, 30 14, 32 24 Z';
  const leafR = 'M33 26 C43 22, 49 14, 45 9 C41 6, 34 14, 32 24 Z';
  const body = 'M15 39 C15 28, 22 23, 32 23 C42 23, 49 28, 49 39 C49 49, 40 54, 32 58 C24 54, 15 49, 15 39 Z';

  if (silhouette) {
    return (
      <CropSvgShell size={size} className={className} label={label}>
        <path d={leafL} {...SILHOUETTE_PROPS} />
        <path d={leafR} {...SILHOUETTE_PROPS} />
        <path d={body} {...SILHOUETTE_PROPS} />
      </CropSvgShell>
    );
  }

  return (
    <CropSvgShell size={size} className={className} label={label}>
      <defs>
        <linearGradient id={`${id}-turnip`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#c6afe8" />
          <stop offset="44%" stopColor="#dfd3f5" />
          <stop offset="72%" stopColor="#f5f8fc" />
          <stop offset="100%" stopColor="#ffffff" />
        </linearGradient>
      </defs>
      {/* 2 short snow-dusted leaves */}
      <path d={leafL} fill="#9bd1cc" {...STROKE_PROPS} />
      <path d={leafR} fill="#84beb9" {...STROKE_PROPS} />
      <path d="M19 11 C21 10, 24 11, 25 14" fill="none" stroke="#ffffff" strokeWidth={2.2} strokeLinecap="round" opacity="0.8" />
      <path d="M45 11 C43 10, 40 11, 39 14" fill="none" stroke="#ffffff" strokeWidth={2.2} strokeLinecap="round" opacity="0.8" />
      {/* Round lavender-to-white root body */}
      <path d={body} fill={`url(#${id}-turnip)`} {...STROKE_PROPS} />
      {/* Soft snow cap resting on the shoulder */}
      <path
        d="M19 29 C22 23.5, 29 22, 36 23.5 C41 24.5, 45 27, 45 29.5 C42 32, 38 29.5, 34 31.5 C30 33, 25 29.5, 21 31.5 C19.5 32, 18.5 30.5, 19 29 Z"
        fill="#ffffff"
        stroke="#c5d4e8"
        strokeWidth={1.1}
        strokeLinejoin="round"
      />
      <CuteFace cx={32} cy={40} spread={5.2} cheekColor="#c8a8eb" />
    </CropSvgShell>
  );
};

export const SNOW_TURNIP_ART: CropArtSet = {
  Seed: SnowTurnipSeed,
  Sprout: SnowTurnipSprout,
  Growing: SnowTurnipGrowing,
  Mature: SnowTurnipMature,
};

/* =========================================================================
 * 10. WINTER BERRY — เบอร์รีน้ำแข็งใส
 * ========================================================================= */

const WinterBerrySeed: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound frosty />
    <circle cx="25.5" cy="48.5" r="2.3" fill="#9fd7f4" {...THIN_STROKE_PROPS} />
    <circle cx="32" cy="46.5" r="2.5" fill="#bfe8fc" {...THIN_STROKE_PROPS} />
    <circle cx="38.5" cy="48.8" r="2.2" fill="#8ac9ec" {...THIN_STROKE_PROPS} />
  </CropSvgShell>
);

const WinterBerrySprout: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound frosty />
    <path d="M32 49 V37" fill="none" stroke="#629c8e" strokeWidth={2} strokeLinecap="round" />
    {/* Spiky baby holly sprig */}
    <path
      d="M32 39 L23 36 L25 32 L19 28 L27 28 L32 22 L37 28 L45 28 L39 32 L41 36 Z"
      fill="#7ec0b1"
      {...STROKE_PROPS}
    />
    <path d="M32 37 V26" fill="none" stroke="#579486" strokeWidth={1.1} strokeLinecap="round" />
  </CropSvgShell>
);

const WinterBerryGrowing: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    {/* 2 spiky holly leaves */}
    <path d="M31 44 L17 42 L20 35 L13 28 L23 28 L27 21 L32 31 Z" fill="#82c2b3" {...STROKE_PROPS} />
    <path d="M33 44 L47 42 L44 35 L51 28 L41 28 L37 21 L32 31 Z" fill="#6db0a1" {...STROKE_PROPS} />
    {/* 3 budding icy berries */}
    <circle cx="27.5" cy="39" r="5" fill="#bce6fa" {...STROKE_PROPS} />
    <circle cx="36.5" cy="39" r="5" fill="#a2d7f3" {...STROKE_PROPS} />
    <circle cx="32" cy="34" r="5.3" fill="#d2f0fd" {...STROKE_PROPS} />
    <circle cx="30.5" cy="32.5" r="1.4" fill="#ffffff" opacity="0.8" />
    <SoilMound y={52} rx={19} ry={5.8} frosty />
  </CropSvgShell>
);

const WinterBerryMature: React.FC<ArtProps> = ({ size, silhouette, className, label }) => {
  const id = useId();
  const hollyL = 'M28 32 L13 33 L16 25 L9 19 L19 19 L22 11 L30 22 Z';
  const hollyR = 'M36 32 L51 33 L48 25 L55 19 L45 19 L42 11 L34 22 Z';
  const hollyT = 'M32 27 L25 18 L29 14 L32 6 L35 14 L39 18 Z';

  if (silhouette) {
    return (
      <CropSvgShell size={size} className={className} label={label}>
        <path d={hollyT} {...SILHOUETTE_PROPS} />
        <path d={hollyL} {...SILHOUETTE_PROPS} />
        <path d={hollyR} {...SILHOUETTE_PROPS} />
        <circle cx="21.5" cy="39.5" r="8.2" {...SILHOUETTE_PROPS} />
        <circle cx="42.5" cy="39.5" r="8.2" {...SILHOUETTE_PROPS} />
        <circle cx="27" cy="48.5" r="8" {...SILHOUETTE_PROPS} />
        <circle cx="37" cy="48.5" r="8" {...SILHOUETTE_PROPS} />
        <circle cx="32" cy="38.5" r="8.6" {...SILHOUETTE_PROPS} />
      </CropSvgShell>
    );
  }

  return (
    <CropSvgShell size={size} className={className} label={label}>
      <defs>
        <linearGradient id={`${id}-ice`} x1="0.2" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#d9f4ff" />
          <stop offset="50%" stopColor="#9ed9f6" />
          <stop offset="100%" stopColor="#6eb6e3" />
        </linearGradient>
      </defs>
      {/* Spiky holly leaves */}
      <path d={hollyT} fill="#88c9ba" {...STROKE_PROPS} />
      <path d={hollyL} fill="#7bbcae" {...STROKE_PROPS} />
      <path d={hollyR} fill="#6aaea0" {...STROKE_PROPS} />
      {/* Cluster of 5 round icy-blue berries with frosty white rime */}
      {[
        { cx: 21.5, cy: 39.5, r: 8.2 },
        { cx: 42.5, cy: 39.5, r: 8.2 },
        { cx: 27, cy: 48.5, r: 8 },
        { cx: 37, cy: 48.5, r: 8 },
        { cx: 32, cy: 38.5, r: 8.6 },
      ].map((b, idx) => (
        <g key={idx}>
          <circle cx={b.cx} cy={b.cy} r={b.r} fill={`url(#${id}-ice)`} {...STROKE_PROPS} />
          <path
            d={`M${b.cx - b.r * 0.45} ${b.cy - b.r * 0.28} Q${b.cx - b.r * 0.1} ${b.cy - b.r * 0.62} ${b.cx + b.r * 0.25} ${b.cy - b.r * 0.35}`}
            fill="none"
            stroke="#ffffff"
            strokeWidth={2}
            strokeLinecap="round"
            opacity="0.82"
          />
          <circle cx={b.cx + b.r * 0.32} cy={b.cy + b.r * 0.32} r="1.2" fill="#ffffff" opacity="0.65" />
        </g>
      ))}
    </CropSvgShell>
  );
};

export const WINTER_BERRY_ART: CropArtSet = {
  Seed: WinterBerrySeed,
  Sprout: WinterBerrySprout,
  Growing: WinterBerryGrowing,
  Mature: WinterBerryMature,
};
